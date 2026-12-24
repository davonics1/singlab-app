import { useEffect, useRef, useState } from 'react'
import { readPreferences, applyMicrophoneInputVolume } from '../../settings/preferences'
import { detectPitch, estimateSongKey } from './keyDetection'

export default function useKeyFinder() {
  const [keyListening, setKeyListening] = useState(false)
  const [keyStarting, setKeyStarting] = useState(false)
  const [keyElapsed, setKeyElapsed] = useState(0)
  const [keyResult, setKeyResult] = useState('')
  const [keyError, setKeyError] = useState('')

  const keyStreamRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const animationRef = useRef(null)
  const keyListeningRef = useRef(false)
  const keySamplesRef = useRef([])
  const pendingKeyRef = useRef('')
  const pendingCountRef = useRef(0)
  const lastEstimateRef = useRef(0)

  const stopKeyListening = () => {
    keyListeningRef.current = false

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }

    if (keyStreamRef.current) {
      keyStreamRef.current.getTracks().forEach(track => track.stop())
      keyStreamRef.current = null
    }

    if (audioContextRef.current) {
      const context = audioContextRef.current
      audioContextRef.current = null

      if (context.state !== 'closed') {
        context.close().catch(() => {})
      }
    }

    analyserRef.current = null
    setKeyListening(false)
  }

  useEffect(() => {
    if (!keyListening) return

    const timer = setInterval(() => {
      setKeyElapsed(value => value + 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [keyListening])

  const startKeyListening = async () => {
    if (keyListeningRef.current || keyStarting) return

    try {
      setKeyError('')
      setKeyResult('')
      setKeyElapsed(0)
      setKeyStarting(true)

      keySamplesRef.current = []
      pendingKeyRef.current = ''
      pendingCountRef.current = 0
      lastEstimateRef.current = 0

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is unavailable in this browser.')
      }

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      if (!AudioContextClass) {
        throw new Error('Live audio analysis is not supported by this browser.')
      }

      const savedPreferences = readPreferences()
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(savedPreferences.microphoneDeviceId
            ? { deviceId: { exact: savedPreferences.microphoneDeviceId } }
            : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      })

      keyStreamRef.current = stream
      await applyMicrophoneInputVolume(stream)

      const audioContext = new AudioContextClass()
      audioContextRef.current = audioContext

      await audioContext.resume()

      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 4096
      analyser.smoothingTimeConstant = 0

      const microphone = audioContext.createMediaStreamSource(stream)
      microphone.connect(analyser)

      analyserRef.current = analyser

      const audioBuffer = new Float32Array(analyser.fftSize)

      keyListeningRef.current = true
      setKeyStarting(false)
      setKeyListening(true)

      const analyseAudio = timestamp => {
        if (!keyListeningRef.current || !analyserRef.current) return

        analyserRef.current.getFloatTimeDomainData(audioBuffer)

        const lastSample =
          keySamplesRef.current[keySamplesRef.current.length - 1]

        if (!lastSample || timestamp - lastSample.time >= 150) {
          const detected = detectPitch(
            audioBuffer,
            audioContext.sampleRate
          )

          if (detected) {
            keySamplesRef.current.push({
              pitchClass: detected.pitchClass,
              weight: detected.confidence,
              time: timestamp
            })
          }
        }

        keySamplesRef.current = keySamplesRef.current.filter(
          sample => timestamp - sample.time <= 12000
        )

        if (timestamp - lastEstimateRef.current >= 900) {
          lastEstimateRef.current = timestamp

          const candidate = estimateSongKey(keySamplesRef.current)

          if (candidate) {
            if (candidate === pendingKeyRef.current) {
              pendingCountRef.current += 1
            } else {
              pendingKeyRef.current = candidate
              pendingCountRef.current = 1
            }

            if (pendingCountRef.current >= 2) {
              setKeyResult(candidate)
            }
          } else {
            pendingKeyRef.current = ''
            pendingCountRef.current = 0
          }
        }

        animationRef.current = requestAnimationFrame(analyseAudio)
      }

      animationRef.current = requestAnimationFrame(analyseAudio)
    } catch (err) {
      stopKeyListening()
      setKeyStarting(false)

      setKeyError(
        err.name === 'NotAllowedError'
          ? 'Please allow microphone access to find your key.'
          : err.name === 'NotFoundError'
            ? 'No microphone was found.'
            : err.message || 'Unable to start live key detection.'
      )
    }
  }

  useEffect(() => {
    return () => {
      keyListeningRef.current = false

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }

      if (keyStreamRef.current) {
        keyStreamRef.current.getTracks().forEach(track => track.stop())
      }

      if (
        audioContextRef.current &&
        audioContextRef.current.state !== 'closed'
      ) {
        audioContextRef.current.close().catch(() => {})
      }
    }
  }, [])

  return {
    keyListening,
    keyStarting,
    keyElapsed,
    keyResult,
    keyError,
    startKeyListening,
    stopKeyListening,
    keyListeningRef
  }
}
