import { useEffect, useRef, useState } from 'react'
import {
  readPreferences,
  applyMicrophoneInputVolume,
  assertMicrophoneSupport,
  requestMicrophoneStream,
  getMicrophoneErrorMessage
} from '../../settings/preferences'

export default function useRecordingStudio(activePage) {
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [audioUrl, setAudioUrl] = useState(null)
  const [audioBlob, setAudioBlob] = useState(null)
  const [audioDurationSeconds, setAudioDurationSeconds] = useState(null)
  const [audioSourceLabel, setAudioSourceLabel] = useState(null)
  const audioPlaybackRef = useRef(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('READY')

  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const elapsedRef = useRef(0)

  const formatTime = seconds => {
    const minutes = Math.floor(seconds / 60)
    const remaining = seconds % 60

    return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
  }

  const stopRecording = () => {
    const recorder = recorderRef.current

    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    }

    setRecording(false)
  }

  useEffect(() => {
    if (!recording) return

    const timer = setInterval(() => {
      setElapsed(value => {
        elapsedRef.current = value + 1
        return value + 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [recording])

  const startRecording = async () => {
    if (recording) return

    try {
      setError('')
      setStatus('CONNECTING')
      setElapsed(0)
      chunksRef.current = []

      assertMicrophoneSupport()

      if (!window.MediaRecorder) {
        throw new Error('Audio recording is not supported by this browser.')
      }

      elapsedRef.current = 0

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl)
        setAudioUrl(null)
      }
      setAudioBlob(null)
      setAudioDurationSeconds(null)
      setAudioSourceLabel(null)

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

      // Retry with simple audio constraints for device/constraint errors.
      // Permission and security errors are surfaced, never bypassed.
      const stream = await requestMicrophoneStream(preferredConstraints)

      streamRef.current = stream
      await applyMicrophoneInputVolume(stream)

      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus'
      ]

      const supportedType = mimeTypes.find(type =>
        MediaRecorder.isTypeSupported(type)
      )

      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream)

      recorderRef.current = recorder

      recorder.ondataavailable = event => {
        if (event.data?.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onerror = event => {
        setError(event.error?.message || 'Recording failed. Please try again.')
        setStatus('ERROR')
        setRecording(false)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm'
        })

        if (blob.size > 0) {
          setAudioUrl(URL.createObjectURL(blob))
          setAudioBlob(blob)
          setAudioDurationSeconds(elapsedRef.current || null)
          setStatus('COMPLETED')
        } else {
          setError('No audio was captured. Please try again.')
          setStatus('ERROR')
        }

        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop())
          streamRef.current = null
        }
      }

      recorder.start(250)
      setRecording(true)
      setStatus('RECORDING')
    } catch (err) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }

      setRecording(false)
      setStatus('ERROR')

      setError(
        getMicrophoneErrorMessage(err, 'Unable to start recording.')
      )
    }
  }

  useEffect(() => {
    return () => {
      if (
        recorderRef.current &&
        recorderRef.current.state !== 'inactive'
      ) {
        recorderRef.current.stop()
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  // Import a My Music recording as the studio playback source. The
  // signed URL is used for playback only: audioBlob stays null, so the
  // imported take is never re-saved and the My Music original is never
  // modified or overwritten. Starting a new recording clears the label.
  const importLibraryAudio = ({ item, url }) => {
    if (recording || !url) return

    setError('')
    setAudioUrl(url)
    setAudioBlob(null)
    setAudioDurationSeconds(item?.durationSeconds ?? null)
    setAudioSourceLabel(item?.title || 'My Music recording')
    setStatus('IMPORTED')
  }

  useEffect(() => {
    if (audioPlaybackRef.current) {
      audioPlaybackRef.current.volume = readPreferences().playbackVolume / 100
    }
  }, [audioUrl, activePage])


  return {
    recording,
    elapsed,
    audioUrl,
    audioBlob,
    audioDurationSeconds,
    audioSourceLabel,
    audioPlaybackRef,
    error,
    status,
    formatTime,
    stopRecording,
    startRecording,
    importLibraryAudio
  }
}
