$ErrorActionPreference = 'Stop'

$root = Join-Path (Get-Location) 'src\features\instruments'
if (-not (Test-Path $root)) {
  throw "Instrument feature folder not found: $root. Run this script from your SingLab project root."
}

$utf8 = New-Object System.Text.UTF8Encoding($false)

$tunerJsx = @'
import { useCallback, useEffect, useRef, useState } from 'react'
import './GuitarTuner.css'

const GUITAR_STRINGS = [
  { name: 'E', octave: 2, frequency: 82.4069 },
  { name: 'A', octave: 2, frequency: 110.0000 },
  { name: 'D', octave: 3, frequency: 146.8324 },
  { name: 'G', octave: 3, frequency: 195.9977 },
  { name: 'B', octave: 3, frequency: 246.9417 },
  { name: 'E', octave: 4, frequency: 329.6276 }
]

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

function frequencyToNote(frequency) {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440))
  const note = NOTE_NAMES[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  const targetFrequency = 440 * Math.pow(2, (midi - 69) / 12)
  const cents = 1200 * Math.log2(frequency / targetFrequency)

  return { note, octave, cents, midi }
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

  const minFrequency = 65
  const maxFrequency = 400
  const minLag = Math.floor(sampleRate / maxFrequency)
  const maxLag = Math.min(Math.floor(sampleRate / minFrequency), buffer.length - 2)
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

    if (normalized > bestCorrelation) {
      bestCorrelation = normalized
      bestLag = lag
    }
  }

  if (bestLag < 0 || bestCorrelation < 0.72) return null

  const frequency = sampleRate / bestLag
  if (!Number.isFinite(frequency) || frequency < minFrequency || frequency > maxFrequency) return null

  return frequency
}

export default function GuitarTuner() {
  const [status, setStatus] = useState('idle')
  const [pitch, setPitch] = useState(null)
  const [error, setError] = useState('')
  const [inputLevel, setInputLevel] = useState(0)

  const streamRef = useRef(null)
  const contextRef = useRef(null)
  const analyserRef = useRef(null)
  const frameRef = useRef(null)
  const bufferRef = useRef(null)
  const lastUpdateRef = useRef(0)

  const stopTuner = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = null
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
      if (frequency) setPitch(frequencyToNote(frequency))
      else setPitch(null)
      lastUpdateRef.current = now
    }

    frameRef.current = requestAnimationFrame(analyse)
  }, [])

  const startTuner = async () => {
    setError('')
    setPitch(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is not available in this browser. Try a current version of Chrome or Edge over HTTPS or localhost.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      })

      streamRef.current = stream
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass) throw new Error('Web Audio is not supported by this browser.')

      const context = new AudioContextClass()
      contextRef.current = context
      await context.resume()

      const source = context.createMediaStreamSource(stream)
      const analyser = context.createAnalyser()
      analyser.fftSize = 4096
      analyser.smoothingTimeConstant = 0
      source.connect(analyser)

      analyserRef.current = analyser
      bufferRef.current = new Float32Array(analyser.fftSize)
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

  const nearestString = pitch
    ? GUITAR_STRINGS.reduce((closest, string) => {
        const distance = Math.abs(1200 * Math.log2(
          (440 * Math.pow(2, (pitch.midi - 69) / 12)) / string.frequency
        ))
        const closestDistance = Math.abs(1200 * Math.log2(
          (440 * Math.pow(2, (pitch.midi - 69) / 12)) / closest.frequency
        ))
        return distance < closestDistance ? string : closest
      }, GUITAR_STRINGS[0])
    : null

  const cents = pitch ? pitch.cents : 0
  const inTune = Boolean(pitch && Math.abs(cents) <= 5)
  const tuningStatus = !pitch
    ? 'Listening for a clear note…'
    : inTune
      ? 'IN TUNE'
      : cents < 0
        ? 'TOO LOW · TUNE UP'
        : 'TOO HIGH · TUNE DOWN'

  const meterPosition = Math.max(0, Math.min(100, 50 + cents))

  return (
    <section className="iw-tuner" aria-label="Guitar tuner">
      <div className="iw-tuner-heading">
        <div>
          <span className="eyebrow">TUNING STUDIO</span>
          <h3>Guitar tuner</h3>
          <p>Play one open string at a time and tune it to the target note.</p>
        </div>
        <span className={`iw-tuner-status ${status}`}>
          <span /> {status === 'listening' ? 'LISTENING' : 'STANDBY'}
        </span>
      </div>

      <div className="iw-tuner-strings" aria-label="Standard guitar tuning, low to high">
        {GUITAR_STRINGS.map((string, index) => {
          const selected = nearestString === string && pitch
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
          <span>{pitch ? `${Math.round(pitch.cents)} cents` : 'Play a string near your microphone'}</span>
        </div>
        <div className={`iw-tuner-verdict ${inTune ? 'in-tune' : ''}`}>
          {tuningStatus}
        </div>
      </div>

      <div className="iw-tuner-meter" aria-label={pitch ? `${Math.round(cents)} cents from pitch` : 'Pitch meter waiting for input'}>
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
          <button type="button" className="iw-tuner-start" onClick={startTuner}>
            Start tuner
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

$tunerCss = @'
.iw-tuner {
  margin-top: 22px;
  padding: clamp(18px, 3vw, 26px);
  color: #f1f5ef;
  background: #171f1b;
  border: 1px solid #29362e;
  border-radius: 16px;
}

.iw-tuner-heading,
.iw-tuner-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.iw-tuner-heading h3 { margin: 7px 0; font-size: 21px; }
.iw-tuner-heading p,
.iw-tuner-hint { margin: 0; color: #a0ada4; font-size: 13px; line-height: 1.55; }

.iw-tuner-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #a0ada4;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.iw-tuner-status span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #748078;
}

.iw-tuner-status.listening { color: #c7f36b; }
.iw-tuner-status.listening span { background: #c7f36b; box-shadow: 0 0 10px #c7f36b88; }

.iw-tuner-strings {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  margin: 24px 0 20px;
}

.iw-tuner-string {
  min-height: 65px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  background: #111613;
  border: 1px solid #354239;
  border-radius: 10px;
  color: #a0ada4;
}

.iw-tuner-string strong { color: #f1f5ef; font-size: 21px; line-height: 1.1; }
.iw-tuner-string span { font-size: 11px; }
.iw-tuner-string small { font-size: 9px; opacity: .7; }
.iw-tuner-string.selected { border-color: #c7f36b; background: #26332b; }
.iw-tuner-string.selected strong { color: #c7f36b; }

.iw-tuner-readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 18px;
  background: #111613;
  border: 1px solid #29362e;
  border-radius: 12px;
}

.iw-tuner-note { display: flex; flex-direction: column; gap: 4px; }
.iw-tuner-note strong { font-size: clamp(34px, 7vw, 48px); line-height: 1; }
.iw-tuner-note span { color: #a0ada4; font-size: 12px; }
.iw-tuner-verdict { color: #c7f36b; font-size: 12px; font-weight: 800; letter-spacing: .7px; text-align: right; }
.iw-tuner-verdict.in-tune { color: #c7f36b; }

.iw-tuner-meter { margin: 22px 4px 18px; }
.iw-tuner-meter-track {
  position: relative;
  height: 9px;
  border-radius: 99px;
  background: linear-gradient(90deg, #a86b55 0%, #354239 38%, #c7f36b 50%, #354239 62%, #a86b55 100%);
}
.iw-tuner-meter-center {
  position: absolute;
  left: 50%;
  top: -5px;
  width: 2px;
  height: 19px;
  background: #f1f5ef;
  transform: translateX(-50%);
}
.iw-tuner-needle {
  position: absolute;
  top: -5px;
  width: 4px;
  height: 19px;
  border-radius: 4px;
  background: #f1f5ef;
  box-shadow: 0 0 7px #0009;
  transform: translateX(-50%);
  transition: left 80ms linear;
}
.iw-tuner-needle.in-tune { background: #c7f36b; }
.iw-tuner-meter-labels { display: flex; justify-content: space-between; margin-top: 9px; color: #a0ada4; font-size: 11px; }
.iw-tuner-meter-labels strong { color: #c7f36b; }

.iw-tuner-footer { align-items: center; margin-top: 20px; }
.iw-tuner-level { flex: 1; min-width: 100px; display: flex; flex-direction: column; gap: 7px; color: #a0ada4; font-size: 11px; }
.iw-tuner-level > div { height: 5px; overflow: hidden; border-radius: 99px; background: #354239; }
.iw-tuner-level > div > span { display: block; height: 100%; border-radius: inherit; background: #c7f36b; transition: width 100ms linear; }

.iw-tuner-start,
.iw-tuner-stop {
  min-height: 42px;
  padding: 10px 18px;
  border: 0;
  border-radius: 9px;
  font-weight: 700;
  cursor: pointer;
}
.iw-tuner-start { color: #111613; background: #c7f36b; }
.iw-tuner-stop { color: #f1f5ef; background: #354239; border: 1px solid #526154; }
.iw-tuner-start:hover { filter: brightness(1.06); }
.iw-tuner-stop:hover { background: #435247; }
.iw-tuner-error { margin: 14px 0 0; color: #ff9c8c; font-size: 12px; }
.iw-tuner-hint { margin-top: 14px; font-size: 11px; }

@media (max-width: 520px) {
  .iw-tuner-heading,
  .iw-tuner-footer { align-items: stretch; flex-direction: column; }
  .iw-tuner-strings { gap: 5px; }
  .iw-tuner-string { min-height: 58px; }
  .iw-tuner-readout { align-items: flex-start; flex-direction: column; }
  .iw-tuner-verdict { text-align: left; }
  .iw-tuner-start,
  .iw-tuner-stop { width: 100%; }
}
'@

[System.IO.File]::WriteAllText((Join-Path $root 'GuitarTuner.jsx'), $tunerJsx, $utf8)
[System.IO.File]::WriteAllText((Join-Path $root 'GuitarTuner.css'), $tunerCss, $utf8)

Write-Host 'Created: GuitarTuner.jsx'
Write-Host 'Created: GuitarTuner.css'
Write-Host 'Existing instrument files were not modified.'
