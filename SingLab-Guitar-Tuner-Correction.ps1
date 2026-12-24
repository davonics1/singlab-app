$ErrorActionPreference = 'Stop'

$projectRoot = Get-Location
$instrumentFolder = Join-Path $projectRoot 'src\features\instruments'

if (-not (Test-Path $instrumentFolder -PathType Container)) {
    throw "Could not find src\features\instruments. Run this script from your SingLab project root."
}

$jsxPath = Join-Path $instrumentFolder 'GuitarTuner.jsx'
$cssPath = Join-Path $instrumentFolder 'GuitarTuner.css'

if (-not (Test-Path $jsxPath -PathType Leaf)) {
    throw "GuitarTuner.jsx was not found. No files were changed."
}
if (-not (Test-Path $cssPath -PathType Leaf)) {
    throw "GuitarTuner.css was not found. No files were changed."
}

$jsx = @'
import { useCallback, useEffect, useRef, useState } from 'react'
import './GuitarTuner.css'

const GUITAR_STRINGS = [
  { name: 'E', octave: 2, frequency: 82.4069, label: 'Low E' },
  { name: 'A', octave: 2, frequency: 110.0000, label: 'A' },
  { name: 'D', octave: 3, frequency: 146.8324, label: 'D' },
  { name: 'G', octave: 3, frequency: 195.9977, label: 'G' },
  { name: 'B', octave: 3, frequency: 246.9417, label: 'B' },
  { name: 'E', octave: 4, frequency: 329.6276, label: 'High E' }
]

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

function frequencyToNote(frequency) {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440))
  const note = NOTE_NAMES[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  return { note, octave, midi }
}

function detectPitch(buffer, sampleRate) {
  let mean = 0
  for (let i = 0; i < buffer.length; i += 1) mean += buffer[i]
  mean /= buffer.length

  let rms = 0
  for (let i = 0; i < buffer.length; i += 1) {
    const value = buffer[i] - mean
    rms += value * value
  }
  rms = Math.sqrt(rms / buffer.length)
  if (rms < 0.008) return null

  // The guitar's standard open strings sit between roughly 82 and 330 Hz.
  // A little extra range helps detect strings that are noticeably out of tune.
  const minFrequency = 60
  const maxFrequency = 420
  const minLag = Math.floor(sampleRate / maxFrequency)
  const maxLag = Math.min(Math.floor(sampleRate / minFrequency), buffer.length - 2)
  const correlations = new Float32Array(maxLag + 1)
  let bestLag = -1
  let bestCorrelation = 0

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0
    let leftEnergy = 0
    let rightEnergy = 0

    for (let i = 0; i < buffer.length - lag; i += 1) {
      const left = buffer[i] - mean
      const right = buffer[i + lag] - mean
      correlation += left * right
      leftEnergy += left * left
      rightEnergy += right * right
    }

    const normalizer = Math.sqrt(leftEnergy * rightEnergy)
    const normalized = normalizer > 0 ? correlation / normalizer : 0
    correlations[lag] = normalized

    if (normalized > bestCorrelation) {
      bestCorrelation = normalized
      bestLag = lag
    }
  }

  if (bestLag < 0 || bestCorrelation < 0.72) return null

  // Parabolic interpolation estimates the peak between adjacent whole-number lags.
  // This improves frequency and cents accuracy without changing the audio input.
  let refinedLag = bestLag
  if (bestLag > minLag && bestLag < maxLag) {
    const left = correlations[bestLag - 1]
    const centre = correlations[bestLag]
    const right = correlations[bestLag + 1]
    const denominator = left - (2 * centre) + right

    if (Math.abs(denominator) > 1e-9) {
      const offset = 0.5 * (left - right) / denominator
      refinedLag += Math.max(-0.5, Math.min(0.5, offset))
    }
  }

  const frequency = sampleRate / refinedLag
  if (!Number.isFinite(frequency) || frequency < minFrequency || frequency > maxFrequency) return null

  return frequency
}

function getNearestString(frequency) {
  return GUITAR_STRINGS.reduce((closest, string) => {
    const cents = 1200 * Math.log2(frequency / string.frequency)
    if (!closest || Math.abs(cents) < Math.abs(closest.cents)) {
      return { ...string, cents }
    }
    return closest
  }, null)
}

export default function GuitarTuner() {
  const [status, setStatus] = useState('idle')
  const [pitch, setPitch] = useState(null)
  const [error, setError] = useState('')
  const [inputLevel, setInputLevel] = useState(0)

  const streamRef = useRef(null)
  const contextRef = useRef(null)
  const sourceRef = useRef(null)
  const analyserRef = useRef(null)
  const frameRef = useRef(null)
  const bufferRef = useRef(null)
  const lastUpdateRef = useRef(0)

  const stopTuner = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect()
      } catch {
        // The source may already be disconnected.
      }
      sourceRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    if (contextRef.current && contextRef.current.state !== 'closed') {
      contextRef.current.close().catch(() => {})
    }

    contextRef.current = null
    analyserRef.current = null
    bufferRef.current = null
    setInputLevel(0)
    setPitch(null)
    setStatus('idle')
  }, [])

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect()
      } catch {
        // Ignore cleanup errors.
      }
    }
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop())
    if (contextRef.current && contextRef.current.state !== 'closed') {
      contextRef.current.close().catch(() => {})
    }
  }, [])

  const analyse = useCallback(() => {
    const analyser = analyserRef.current
    const context = contextRef.current
    const buffer = bufferRef.current
    if (!analyser || !context || !buffer) return

    analyser.getFloatTimeDomainData(buffer)

    let peak = 0
    for (let i = 0; i < buffer.length; i += 1) {
      peak = Math.max(peak, Math.abs(buffer[i]))
    }

    const now = performance.now()
    if (now - lastUpdateRef.current > 85) {
      const frequency = detectPitch(buffer, context.sampleRate)
      setInputLevel(Math.min(100, Math.round(peak * 180)))
      setPitch(frequency ? { ...frequencyToNote(frequency), frequency } : null)
      lastUpdateRef.current = now
    }

    frameRef.current = requestAnimationFrame(analyse)
  }, [])

  const startTuner = async () => {
    setError('')
    setPitch(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is unavailable. Use a current browser over HTTPS or localhost.')
      return
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) {
      setError('Web Audio is not supported by this browser. Try a current version of Chrome or Edge.')
      return
    }

    setStatus('starting')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      })

      streamRef.current = stream
      const context = new AudioContextClass()
      contextRef.current = context
      await context.resume()

      const source = context.createMediaStreamSource(stream)
      const analyser = context.createAnalyser()
      analyser.fftSize = 8192
      analyser.smoothingTimeConstant = 0
      source.connect(analyser)

      sourceRef.current = source
      analyserRef.current = analyser
      bufferRef.current = new Float32Array(analyser.fftSize)
      lastUpdateRef.current = 0
      setStatus('listening')
      frameRef.current = requestAnimationFrame(analyse)
    } catch (err) {
      stopTuner()
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setError('Microphone permission was blocked. Allow microphone access in your browser settings and try again.')
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setError('No microphone was found. Connect a microphone and try again.')
      } else {
        setError(err?.message || 'The tuner could not start. Check your microphone and try again.')
      }
    }
  }

  const nearestString = pitch ? getNearestString(pitch.frequency) : null
  const cents = nearestString ? nearestString.cents : 0
  const inTune = Boolean(nearestString && Math.abs(cents) <= 5)
  const tuningStatus = !pitch
    ? 'Listening for a clear note…'
    : inTune
      ? 'IN TUNE'
      : cents < 0
        ? 'TOO LOW · TUNE UP'
        : 'TOO HIGH · TUNE DOWN'

  const meterPosition = Math.max(0, Math.min(100, 50 + (cents / 2)))

  return (
    <section className="iw-tuner" aria-label="Guitar tuner">
      <div className="iw-tuner-heading">
        <div>
          <span className="eyebrow">TUNING STUDIO</span>
          <h3>Guitar tuner</h3>
          <p>Play one open string at a time and tune it to the target note.</p>
        </div>
        <span className={`iw-tuner-status ${status}`}>
          <span /> {status === 'listening' ? 'LISTENING' : status === 'starting' ? 'STARTING' : 'STANDBY'}
        </span>
      </div>

      <div className="iw-tuner-strings" aria-label="Standard guitar tuning, low to high">
        {GUITAR_STRINGS.map((string, index) => {
          const selected = nearestString?.label === string.label
          return (
            <div className={`iw-tuner-string ${selected ? 'selected' : ''}`} key={`${string.name}${string.octave}`}>
              <strong>{string.name}</strong>
              <span>{string.octave}</span>
              <small>{index + 1}</small>
            </div>
          )
        })}
      </div>

      <div className="iw-tuner-readout" aria-live="polite">
        <div className="iw-tuner-note">
          <strong>{pitch ? `${pitch.note}${pitch.octave}` : '—'}</strong>
          <span>
            {pitch && nearestString
              ? `${Math.round(cents)} cents from ${nearestString.label}`
              : 'Play a string near your microphone'}
          </span>
        </div>
        <div className={`iw-tuner-verdict ${inTune ? 'in-tune' : ''}`}>
          {tuningStatus}
        </div>
      </div>

      <div className="iw-tuner-meter" aria-label={pitch ? `${Math.round(cents)} cents from ${nearestString.label}` : 'Pitch meter waiting for input'}>
        <div className="iw-tuner-meter-track">
          <span className="iw-tuner-meter-center" />
          <span
            className={`iw-tuner-needle ${inTune ? 'in-tune' : ''}`}
            style={{ left: `${meterPosition}%` }}
          />
        </div>
        <div className="iw-tuner-meter-labels">
          <span>Flat</span><strong>In tune</strong><span>Sharp</span>
        </div>
      </div>

      <div className="iw-tuner-footer">
        <div className="iw-tuner-level">
          <span>Input level</span>
          <div><span style={{ width: `${inputLevel}%` }} /></div>
        </div>
        {status !== 'listening' ? (
          <button type="button" className="iw-tuner-start" onClick={startTuner} disabled={status === 'starting'}>
            {status === 'starting' ? 'Starting…' : 'Start tuner'}
          </button>
        ) : (
          <button type="button" className="iw-tuner-stop" onClick={stopTuner}>
            Stop tuner
          </button>
        )}
      </div>

      {error && <p className="iw-tuner-error" role="alert">{error}</p>}
      <p className="iw-tuner-hint">Use a quiet space where possible. Pluck one string clearly, let it ring, and adjust until the needle reaches the centre.</p>
    </section>
  )
}
'@

$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($jsxPath, $jsx, $utf8)

Write-Host 'Updated: GuitarTuner.jsx'
Write-Host 'GuitarTuner.css was left unchanged.'
Write-Host 'No existing instrument workspace or audio files were modified.'
