import { useEffect, useRef, useState } from 'react'
import {
  readPreferences,
  applyMicrophoneInputVolume,
  assertMicrophoneSupport,
  requestMicrophoneStream,
  getMicrophoneErrorMessage
} from '../../settings/preferences'
import { trackPitch } from './pitchTracking'
import { segmentNotes, buildChroma } from './noteSegmentation'
import { estimateKey } from './keyEstimation'
import {
  analysisDurationError,
  analysisFileSizeError
} from '../audioGuards'

const TARGET_SAMPLE_RATE = 16000

function selectMimeType() {
  if (!window.MediaRecorder) return null

  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus'
  ]

  try {
    return candidates.find(type => window.MediaRecorder.isTypeSupported(type)) || null
  } catch {
    return null
  }
}

function createAbortError() {
  const error = new Error('Analysis cancelled')
  error.name = 'AbortError'
  return error
}

async function resampleToMono(audioBuffer, targetSampleRate, isCancelled) {
  const OfflineAudioContextClass =
    window.OfflineAudioContext || window.webkitOfflineAudioContext

  if (OfflineAudioContextClass) {
    const chunkSeconds = 30
    const chunks = []

    for (let offset = 0; offset < audioBuffer.duration; offset += chunkSeconds) {
      if (isCancelled()) throw createAbortError()

      const chunkDuration = Math.min(chunkSeconds, audioBuffer.duration - offset)
      const length = Math.max(1, Math.ceil(chunkDuration * targetSampleRate))
      const offline = new OfflineAudioContextClass(1, length, targetSampleRate)
      const source = offline.createBufferSource()
      source.buffer = audioBuffer
      source.connect(offline.destination)
      source.start(0, offset, chunkDuration)

      const rendered = await offline.startRendering()
      chunks.push(rendered.getChannelData(0))
    }

    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const output = new Float32Array(total)
    let position = 0

    chunks.forEach(chunk => {
      output.set(chunk, position)
      position += chunk.length
    })

    return output
  }

  const ratio = audioBuffer.sampleRate / targetSampleRate
  const length = Math.floor(audioBuffer.duration * targetSampleRate)
  const output = new Float32Array(length)
  const channels = []

  for (let channel = 0; channel < audioBuffer.numberOfChannels; channel += 1) {
    channels.push(audioBuffer.getChannelData(channel))
  }

  for (let i = 0; i < length; i += 1) {
    const position = i * ratio
    const index = Math.floor(position)
    const fraction = position - index
    let sum = 0

    channels.forEach(data => {
      const a = data[index] || 0
      const b = data[index + 1] || 0
      sum += a + (b - a) * fraction
    })

    output[i] = sum / channels.length
  }

  return output
}

// Decode any audio Blob to mono samples at the analysis sample rate,
// reusing the same resampling as full-recording key analysis. Used by
// features that run the existing pitch pipeline on selected recordings
// (e.g. Note Finder). The decode context is always closed.
export async function decodeAudioBlobToMonoSamples(
  blob,
  targetSampleRate = TARGET_SAMPLE_RATE
) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) {
    throw new Error('Audio decoding is not supported by this browser.')
  }

  const sizeError = analysisFileSizeError(blob)
  if (sizeError) throw new Error(sizeError)

  const decodeContext = new AudioContextClass()
  try {
    const audioBuffer = await decodeContext.decodeAudioData(
      await blob.arrayBuffer()
    )

    const durationError = analysisDurationError(audioBuffer)
    if (durationError) throw new Error(durationError)

    return await resampleToMono(audioBuffer, targetSampleRate, () => false)
  } finally {
    decodeContext.close().catch(() => {})
  }
}

export default function useKeyFinder() {
  const [keyListening, setKeyListening] = useState(false)
  const [keyStarting, setKeyStarting] = useState(false)
  const [keyAnalysing, setKeyAnalysing] = useState(false)
  const [keyElapsed, setKeyElapsed] = useState(0)
  const [keyResult, setKeyResult] = useState(null)
  const [keyCandidates, setKeyCandidates] = useState([])
  const [keyStatus, setKeyStatus] = useState('')
  const [keyMessage, setKeyMessage] = useState('')
  const [keyError, setKeyError] = useState('')
  const [keyProgress, setKeyProgress] = useState(0)
  const [audioUrl, setAudioUrl] = useState(null)

  const audioPlaybackRef = useRef(null)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const decodeContextRef = useRef(null)
  const analysisRunIdRef = useRef(0)
  const suppressAnalysisRef = useRef(false)
  const keyListeningRef = useRef(false)
  const audioUrlRef = useRef(null)

  const formatKeyTime = seconds => {
    const minutes = Math.floor(seconds / 60)
    const remaining = seconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
  }

  const clearAudioUrl = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    setAudioUrl(null)
  }

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
  }

  const closeDecodeContext = () => {
    if (decodeContextRef.current && decodeContextRef.current.state !== 'closed') {
      decodeContextRef.current.close().catch(() => {})
    }
    decodeContextRef.current = null
  }

  const cancelKeyAnalysis = () => {
    analysisRunIdRef.current += 1
    setKeyAnalysing(false)
    setKeyProgress(0)
    keyListeningRef.current = false
    closeDecodeContext()
  }

  const analyseRecording = async (blob, runId) => {
    const isCancelled = () => analysisRunIdRef.current !== runId

    try {
      setKeyAnalysing(true)
      setKeyProgress(0)
      setKeyError('')

      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass) {
        throw new Error('Audio analysis is not supported by this browser.')
      }

      const decodeContext = new AudioContextClass()
      decodeContextRef.current = decodeContext

      const arrayBuffer = await blob.arrayBuffer()
      if (isCancelled()) throw createAbortError()

      const audioBuffer = await decodeContext.decodeAudioData(arrayBuffer)
      if (isCancelled()) throw createAbortError()

      const durationError = analysisDurationError(audioBuffer)
      if (durationError) throw new Error(durationError)

      setKeyProgress(15)

      const samples = await resampleToMono(audioBuffer, TARGET_SAMPLE_RATE, isCancelled)
      if (isCancelled()) throw createAbortError()

      setKeyProgress(25)

      const frames = await trackPitch(samples, TARGET_SAMPLE_RATE, {
        onProgress: value => {
          if (!isCancelled()) setKeyProgress(25 + value * 50)
        },
        isCancelled
      })

      if (isCancelled()) throw createAbortError()

      setKeyProgress(75)

      const segmentation = segmentNotes(frames)
      const chromaResult = buildChroma(frames, segmentation)

      setKeyProgress(85)

      const result = estimateKey(
        {
          chroma: chromaResult.chroma,
          frameChroma: chromaResult.frameChroma,
          noteChroma: chromaResult.noteChroma,
          metrics: chromaResult.metrics
        },
        frames,
        segmentation
      )

      if (isCancelled()) throw createAbortError()

      setKeyProgress(100)
      setKeyCandidates(result.candidates || [])
      setKeyResult(result.candidates?.[0] || null)
      setKeyStatus(result.status || '')
      setKeyMessage(result.message || '')
    } catch (err) {
      if (err?.name === 'AbortError' || isCancelled()) return

      setKeyResult(null)
      setKeyCandidates([])
      setKeyStatus('')
      setKeyMessage('')
      setKeyError(
        err?.message || 'Unable to analyse the recording. Please try again.'
      )
    } finally {
      if (!isCancelled()) {
        setKeyAnalysing(false)
        keyListeningRef.current = false
      }
      closeDecodeContext()
    }
  }

  // Analyse an existing audio Blob (e.g. a My Music recording downloaded
  // via its signed URL) through the exact same pipeline as a fresh mic
  // recording: playback URL for the result card, then decode → pitch
  // tracking → segmentation/chroma → key estimation.
  const analyseAudioBlob = blob => {
    if (keyListeningRef.current || keyStarting || keyAnalysing) return

    if (!blob || blob.size === 0) {
      setKeyError('No audio was provided to analyse. Please try again.')
      return
    }

    const sizeError = analysisFileSizeError(blob)
    if (sizeError) {
      setKeyError(sizeError)
      return
    }

    setKeyError('')
    setKeyResult(null)
    setKeyCandidates([])
    setKeyStatus('')
    setKeyMessage('')
    setKeyProgress(0)
    setKeyElapsed(0)
    clearAudioUrl()

    const url = URL.createObjectURL(blob)
    audioUrlRef.current = url
    setAudioUrl(url)

    const runId = analysisRunIdRef.current + 1
    analysisRunIdRef.current = runId
    keyListeningRef.current = true
    analyseRecording(blob, runId)
  }

  const startKeyListening = async () => {
    if (keyListeningRef.current || keyStarting || keyAnalysing) return

    try {
      setKeyError('')
      setKeyResult(null)
      setKeyCandidates([])
      setKeyStatus('')
      setKeyMessage('')
      setKeyProgress(0)
      setKeyElapsed(0)
      setKeyStarting(true)
      suppressAnalysisRef.current = false
      chunksRef.current = []

      assertMicrophoneSupport()

      if (!window.MediaRecorder) {
        throw new Error(
          'Audio recording is not supported by this browser. Try a current version of Chrome, Edge, Firefox, or Safari.'
        )
      }

      clearAudioUrl()

      const savedPreferences = readPreferences()
      const preferredConstraints = {
        audio: {
          ...(savedPreferences.microphoneDeviceId
            ? { deviceId: { exact: savedPreferences.microphoneDeviceId } }
            : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      }

      const stream = await requestMicrophoneStream(preferredConstraints)
      streamRef.current = stream
      await applyMicrophoneInputVolume(stream)

      const mimeType = selectMimeType()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      recorderRef.current = recorder

      recorder.ondataavailable = event => {
        if (event.data?.size > 0) chunksRef.current.push(event.data)
      }

      recorder.onerror = event => {
        setKeyError(event.error?.message || 'Recording failed. Please try again.')
        setKeyListening(false)
        keyListeningRef.current = false
        stopTracks()
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || 'audio/webm'
        })

        stopTracks()
        setKeyListening(false)

        if (suppressAnalysisRef.current) {
          suppressAnalysisRef.current = false
          keyListeningRef.current = false
          return
        }

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob)
          audioUrlRef.current = url
          setAudioUrl(url)

          const runId = analysisRunIdRef.current + 1
          analysisRunIdRef.current = runId
          keyListeningRef.current = true
          analyseRecording(blob, runId)
        } else {
          keyListeningRef.current = false
          setKeyError('No audio was captured. Please try again.')
        }
      }

      recorder.start(250)
      keyListeningRef.current = true
      setKeyStarting(false)
      setKeyListening(true)
    } catch (err) {
      stopTracks()
      setKeyStarting(false)
      keyListeningRef.current = false
      setKeyError(
        getMicrophoneErrorMessage(err, 'Unable to start recording.')
      )
    }
  }

  const stopKeyListening = () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
      return
    }

    if (keyAnalysing) cancelKeyAnalysis()
  }

  const cancelKeyFinder = () => {
    suppressAnalysisRef.current = true
    cancelKeyAnalysis()

    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    }

    stopTracks()
    setKeyListening(false)
    setKeyStarting(false)
    keyListeningRef.current = false
  }

  useEffect(() => {
    if (!keyListening) return

    const timer = setInterval(() => {
      setKeyElapsed(value => value + 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [keyListening])

  useEffect(() => {
    if (audioPlaybackRef.current) {
      audioPlaybackRef.current.volume = readPreferences().playbackVolume / 100
    }
  }, [audioUrl])

  useEffect(() => {
    return () => {
      suppressAnalysisRef.current = true
      analysisRunIdRef.current += 1

      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop()
      }

      stopTracks()
      closeDecodeContext()

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current)
      }
    }
  }, [])

  return {
    keyListening,
    keyStarting,
    keyAnalysing,
    keyElapsed,
    keyResult,
    keyCandidates,
    keyStatus,
    keyMessage,
    keyError,
    keyProgress,
    audioUrl,
    audioPlaybackRef,
    analyseAudioBlob,
    startKeyListening,
    stopKeyListening,
    cancelKeyFinder,
    cancelKeyAnalysis,
    keyListeningRef,
    formatKeyTime
  }
}
