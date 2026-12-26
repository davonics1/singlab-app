import { useEffect, useRef, useState } from 'react'
import { readPreferences, applyMicrophoneInputVolume } from '../../settings/preferences'

export default function useRecordingStudio(activePage) {
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [audioUrl, setAudioUrl] = useState(null)
  const audioPlaybackRef = useRef(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('READY')

  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])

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
      setElapsed(value => value + 1)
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

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is unavailable in this browser.')
      }

      if (!window.MediaRecorder) {
        throw new Error('Audio recording is not supported by this browser.')
      }

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl)
        setAudioUrl(null)
      }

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

      // Some mobile browsers (notably iOS Safari) refuse the permission prompt
      // when audio processing is forced off. Fall back to the simplest
      // constraints rather than failing outright. The app cannot override an
      // OS/browser permission block — that is surfaced honestly below.
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia(preferredConstraints)
      } catch (constraintError) {
        if (
          constraintError &&
          (constraintError.name === 'OverconstrainedError' ||
            constraintError.name === 'NotReadableError')
        ) {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        } else {
          throw constraintError
        }
      }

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
        err.name === 'NotAllowedError'
          ? 'Microphone access was blocked. Enable microphone permission for this site in your browser settings, then try again.'
          : err.name === 'SecurityError'
            ? 'Microphone access requires a secure (HTTPS) connection.'
            : err.name === 'NotFoundError'
              ? 'No microphone was found.'
              : err.message || 'Unable to start recording.'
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

  useEffect(() => {
    if (audioPlaybackRef.current) {
      audioPlaybackRef.current.volume = readPreferences().playbackVolume / 100
    }
  }, [audioUrl, activePage])


  return {
    recording,
    elapsed,
    audioUrl,
    audioPlaybackRef,
    error,
    status,
    formatTime,
    stopRecording,
    startRecording
  }
}
