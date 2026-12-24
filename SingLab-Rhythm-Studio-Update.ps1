$ErrorActionPreference = 'Stop'

$root = (Get-Location).Path
$featurePath = Join-Path $root 'src\features\rhythm-studio'
if (-not (Test-Path $featurePath)) {
    throw 'Run this script from the SingLab project root. The rhythm-studio folder was not found.'
}

$utf8 = New-Object System.Text.UTF8Encoding($false)

$files = @{}

$files['utils\rhythmUtils.js'] = @'
export function clampBpm(value) {
  return Math.min(240, Math.max(30, Number(value) || 100))
}

export const TIME_SIGNATURES = [
  { id: '2-4', label: '2/4', beats: 2, beatUnit: 4 },
  { id: '3-4', label: '3/4', beats: 3, beatUnit: 4 },
  { id: '4-4', label: '4/4', beats: 4, beatUnit: 4 },
  { id: '5-4', label: '5/4', beats: 5, beatUnit: 4 },
  { id: '6-8', label: '6/8', beats: 6, beatUnit: 8 },
  { id: '7-8', label: '7/8', beats: 7, beatUnit: 8 }
]

export const RHYTHM_PATTERNS = [
  { id: 'steady', name: 'Steady Pulse', beats: 4, beatUnit: 4, timeSignature: '4/4', accents: [1, 0, 0, 0] },
  { id: 'waltz', name: 'Waltz', beats: 3, beatUnit: 4, timeSignature: '3/4', accents: [1, 0, 0] },
  { id: 'march', name: 'March', beats: 4, beatUnit: 4, timeSignature: '4/4', accents: [1, 0, 1, 0] },
  { id: 'six-eight', name: '6/8 Flow', beats: 6, beatUnit: 8, timeSignature: '6/8', accents: [1, 0, 0, 1, 0, 0] }
]
'@

$files['components\Metronome.jsx'] = @'
import { useEffect, useState } from 'react'
import { clampBpm, TIME_SIGNATURES } from '../utils/rhythmUtils'

export default function Metronome({ bpm, onBpmChange, engine }) {
  const [signatureId, setSignatureId] = useState('4-4')
  const [subdivisions, setSubdivisions] = useState(1)
  const [accents, setAccents] = useState([1, 0, 0, 0])
  const { setTempo, setAccents: updateEngineAccents } = engine
  const signature = TIME_SIGNATURES.find(item => item.id === signatureId) || TIME_SIGNATURES[2]

  useEffect(() => {
    setTempo(bpm)
  }, [bpm, setTempo])

  const changeSignature = event => {
    const next = TIME_SIGNATURES.find(item => item.id === event.target.value)
    if (!next) return

    if (engine.isPlaying) engine.stop()
    setSignatureId(next.id)
    const nextAccents = Array.from({ length: next.beats }, (_, index) => index === 0 ? 1 : (accents[index] || 0))
    setAccents(nextAccents)
    updateEngineAccents(nextAccents)
  }

  const toggleAccent = index => {
    const nextAccents = accents.map((value, beatIndex) => beatIndex === index ? (value ? 0 : 1) : value)
    setAccents(nextAccents)
    updateEngineAccents(nextAccents)
  }

  const toggle = () => {
    if (engine.isPlaying) {
      engine.stop()
    } else {
      engine.start({
        bpm,
        beats: signature.beats,
        beatUnit: signature.beatUnit,
        subdivisions,
        accents
      })
    }
  }

  return (
    <div className="rs-tool">
      <div className="rs-tool-heading">
        <div>
          <span className="rs-eyebrow">KEEP THE BEAT</span>
          <h2>Metronome</h2>
          <p>A steady pulse to keep your practice on time.</p>
        </div>
        <span className="rs-live-indicator">{engine.isPlaying ? 'PLAYING' : 'READY'}</span>
      </div>

      <div className="rs-tempo-display">
        <strong>{bpm}</strong>
        <span>BPM</span>
      </div>

      <input
        className="rs-range"
        type="range"
        min="30"
        max="240"
        value={bpm}
        onChange={event => onBpmChange(clampBpm(event.target.value))}
        aria-label="Tempo"
      />

      <div className="rs-control-row">
        <button className="rs-secondary-button" onClick={() => onBpmChange(clampBpm(bpm - 1))} aria-label="Decrease tempo">-</button>
        <button className="rs-secondary-button" onClick={() => onBpmChange(clampBpm(bpm + 1))} aria-label="Increase tempo">+</button>

        <label className="rs-field">
          Time signature
          <select value={signatureId} onChange={changeSignature}>
            {TIME_SIGNATURES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>

        <label className="rs-field">
          Subdivision
          <select value={subdivisions} onChange={event => setSubdivisions(Number(event.target.value))}>
            <option value="1">No subdivision</option>
            <option value="2">2 notes per beat</option>
            <option value="3">Triplets (3 per beat)</option>
            <option value="4">4 notes per beat</option>
          </select>
        </label>
      </div>

      <div className="rs-accent-section">
        <div className="rs-accent-heading">
          <strong>Beat accents</strong>
          <span>Tap a beat to turn its accent on or off.</span>
        </div>
        <div className="rs-beat-indicators rs-clickable-beats">
          {accents.map((accent, index) => (
            <button
              key={`${signature.id}-${index}`}
              type="button"
              className={`rs-beat-button ${accent ? 'accent' : ''} ${engine.currentBeat === index ? 'active' : ''}`}
              onClick={() => toggleAccent(index)}
              aria-pressed={Boolean(accent)}
              aria-label={`Beat ${index + 1}, accent ${accent ? 'on' : 'off'}`}
              title={`Beat ${index + 1}: ${accent ? 'accent on' : 'accent off'}`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>

      <p className="rs-hint">{signature.label} time · {signature.beats} beats per bar · First beat is accented by default.</p>

      <button className="rs-primary-button" onClick={toggle}>
        {engine.isPlaying ? 'Stop metronome' : 'Start metronome'}
      </button>
    </div>
  )
}
'@

$files['components\RhythmPractice.jsx'] = @'
import { useEffect, useState } from 'react'
import { RHYTHM_PATTERNS } from '../utils/rhythmUtils'

export default function RhythmPractice({ bpm, engine }) {
  const [patternId, setPatternId] = useState('steady')
  const pattern = RHYTHM_PATTERNS.find(item => item.id === patternId) || RHYTHM_PATTERNS[0]

  const { setTempo } = engine

  useEffect(() => {
    setTempo(bpm)
  }, [bpm, setTempo])

  const changePattern = event => {
    setPatternId(event.target.value)
    if (engine.isPlaying) engine.stop()
  }

  const togglePractice = () => {
    if (engine.isPlaying) {
      engine.stop()
    } else {
      engine.start({
        bpm,
        beats: pattern.beats,
        beatUnit: pattern.beatUnit,
        subdivisions: 1,
        accents: pattern.accents
      })
    }
  }

  return (
    <div className="rs-tool">
      <div className="rs-tool-heading">
        <div>
          <span className="rs-eyebrow">FEEL THE RHYTHM</span>
          <h2>Rhythm Practice</h2>
          <p>Practise different pulse patterns and time feels.</p>
        </div>
      </div>

      <label className="rs-field rs-pattern-field">
        Choose a rhythm
        <select value={patternId} onChange={changePattern}>
          {RHYTHM_PATTERNS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>

      <div className="rs-beat-indicators">
        {pattern.accents.map((accent, index) => (
          <span key={index} className={`${accent ? 'accent' : ''} ${engine.currentBeat === index ? 'active' : ''}`}>
            {index + 1}
          </span>
        ))}
      </div>

      <div className="rs-pattern-description">
        <strong>{pattern.name}</strong>
        <span>{pattern.timeSignature} time · {pattern.beats} beats per bar · {bpm} BPM</span>
      </div>

      <button className="rs-primary-button" onClick={togglePractice}>
        {engine.isPlaying ? 'Stop practice' : 'Start practice'}
      </button>
    </div>
  )
}
'@

$files['hooks\useRhythmEngine.js'] = @'
import { useCallback, useEffect, useRef, useState } from 'react'

export default function useRhythmEngine() {
  const contextRef = useRef(null)
  const schedulerRef = useRef(null)
  const nextTimeRef = useRef(0)
  const beatRef = useRef(0)
  const subdivisionRef = useRef(0)
  const settingsRef = useRef({})
  const indicatorTimersRef = useRef(new Set())

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(-1)

  const clearIndicatorTimers = useCallback(() => {
    indicatorTimersRef.current.forEach(timer => window.clearTimeout(timer))
    indicatorTimersRef.current.clear()
  }, [])

  const stop = useCallback(() => {
    if (schedulerRef.current) {
      window.clearInterval(schedulerRef.current)
      schedulerRef.current = null
    }

    clearIndicatorTimers()
    setIsPlaying(false)
    setCurrentBeat(-1)
  }, [clearIndicatorTimers])

  const setTempo = useCallback(value => {
    settingsRef.current.bpm = Math.max(30, Math.min(240, Number(value) || 100))
  }, [])

  const setAccents = useCallback(value => {
    settingsRef.current.accents = Array.isArray(value) ? value : []
  }, [])

  const start = useCallback(async ({
    bpm = 100,
    beats = 4,
    beatUnit = 4,
    subdivisions = 1,
    accents = []
  } = {}) => {
    stop()

    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) throw new Error('Your browser does not support Web Audio.')

    if (!contextRef.current || contextRef.current.state === 'closed') {
      contextRef.current = new AudioContextClass()
    }

    const context = contextRef.current
    await context.resume()

    settingsRef.current = {
      bpm: Math.max(30, Math.min(240, Number(bpm) || 100)),
      beats: Math.max(1, Number(beats) || 4),
      beatUnit: Number(beatUnit) === 8 ? 8 : 4,
      subdivisions: Math.max(1, Number(subdivisions) || 1),
      accents: Array.isArray(accents) ? accents : []
    }

    beatRef.current = 0
    subdivisionRef.current = 0
    nextTimeRef.current = context.currentTime + 0.08

    const scheduleClick = (time, beat, subdivision) => {
      const settings = settingsRef.current
      const isAccent = subdivision === 0 && (
        settings.accents.length
          ? settings.accents[beat] === 1
          : beat === 0
      )

      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = isAccent ? 1200 : subdivision === 0 ? 850 : 620

      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.exponentialRampToValueAtTime(isAccent ? 0.65 : 0.35, time + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(time)
      oscillator.stop(time + 0.05)

      if (subdivision === 0) {
        const delay = Math.max(0, (time - context.currentTime) * 1000)
        const timer = window.setTimeout(() => {
          indicatorTimersRef.current.delete(timer)
          setCurrentBeat(beat)
        }, delay)
        indicatorTimersRef.current.add(timer)
      }
    }

    const scheduler = () => {
      while (nextTimeRef.current < context.currentTime + 0.12) {
        const settings = settingsRef.current
        const beat = beatRef.current
        const subdivision = subdivisionRef.current
        scheduleClick(nextTimeRef.current, beat, subdivision)

        subdivisionRef.current += 1
        if (subdivisionRef.current >= settings.subdivisions) {
          subdivisionRef.current = 0
          beatRef.current = (beatRef.current + 1) % settings.beats
        }

        const secondsPerQuarter = 60 / settings.bpm
        const secondsPerBeat = secondsPerQuarter * (4 / settings.beatUnit)
        nextTimeRef.current += secondsPerBeat / settings.subdivisions
      }
    }

    scheduler()
    schedulerRef.current = window.setInterval(scheduler, 25)
    setIsPlaying(true)
  }, [stop])

  useEffect(() => {
    return () => {
      if (schedulerRef.current) window.clearInterval(schedulerRef.current)
      clearIndicatorTimers()
      if (contextRef.current && contextRef.current.state !== 'closed') {
        contextRef.current.close()
      }
    }
  }, [clearIndicatorTimers])

  return { start, stop, setTempo, setAccents, isPlaying, currentBeat }
}
'@

$files['styles\RhythmStudio.css'] = @'
.rs-page {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 28px 24px 56px;
  color: #f1f5ef;
}

.rs-page-header { margin-bottom: 28px; }
.rs-eyebrow {
  color: #c7f36b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.5px;
}
.rs-page-header h1 { margin: 9px 0; font-size: clamp(26px, 4vw, 36px); }
.rs-page-header p, .rs-tool-heading p, .rs-hint { color: #a0ada4; }
.rs-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
.rs-tabs button, .rs-secondary-button {
  border: 1px solid #354239;
  background: #1d2822;
  color: #dce5dc;
  border-radius: 10px;
  padding: 11px 16px;
  cursor: pointer;
}
.rs-tabs button.active {
  background: #c7f36b;
  border-color: #c7f36b;
  color: #111613;
  font-weight: 700;
}
.rs-workspace, .rs-tool {
  background: #171f1b;
  border: 1px solid #29362e;
  border-radius: 18px;
}
.rs-tool { padding: clamp(20px, 4vw, 34px); }
.rs-tool-heading { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
.rs-tool-heading h2 { margin: 7px 0; font-size: 25px; }
.rs-live-indicator { color: #c7f36b; font-size: 11px; letter-spacing: 1px; }
.rs-tempo-display { display: flex; align-items: baseline; gap: 10px; margin: 28px 0 12px; }
.rs-tempo-display strong { font-size: clamp(48px, 9vw, 76px); line-height: 1; }
.rs-tempo-display span { color: #a0ada4; }
.rs-range { width: 100%; accent-color: #c7f36b; margin: 12px 0 24px; }
.rs-control-row { display: flex; align-items: end; flex-wrap: wrap; gap: 14px; margin: 20px 0; }
.rs-field { display: flex; flex-direction: column; gap: 8px; color: #a0ada4; font-size: 13px; min-width: 130px; }
.rs-field select, .rs-field input {
  background: #111613;
  color: #f1f5ef;
  border: 1px solid #354239;
  border-radius: 9px;
  padding: 11px;
  min-height: 42px;
}
.rs-primary-button {
  background: #c7f36b;
  color: #111613;
  border: 0;
  border-radius: 10px;
  padding: 13px 22px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 20px;
}
.rs-primary-button:hover { filter: brightness(1.06); }
.rs-beat-indicators { display: flex; gap: 12px; margin: 26px 0; flex-wrap: wrap; }
.rs-beat-indicators span, .rs-beat-button {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #26332b;
  color: #a0ada4;
  border: 1px solid #354239;
}
.rs-beat-indicators span.accent, .rs-beat-button.accent { border-color: #8eae4c; color: #c7f36b; }
.rs-beat-indicators span.active, .rs-beat-button.active { background: #c7f36b; color: #111613; border-color: #c7f36b; }
.rs-beat-button { font: inherit; cursor: pointer; transition: background 120ms ease, border-color 120ms ease, transform 120ms ease; }
.rs-beat-button:hover { border-color: #c7f36b; transform: translateY(-1px); }
.rs-beat-button:focus-visible { outline: 2px solid #c7f36b; outline-offset: 3px; }
.rs-accent-section { margin-top: 24px; }
.rs-accent-heading { display: flex; flex-direction: column; gap: 5px; }
.rs-accent-heading strong { color: #f1f5ef; font-size: 14px; }
.rs-accent-heading span { color: #a0ada4; font-size: 12px; }
.rs-clickable-beats { margin-top: 14px; }
.rs-hint { font-size: 12px; margin-top: 14px; }
.rs-pattern-field { max-width: 300px; margin-top: 26px; }
.rs-pattern-description { display: flex; flex-direction: column; gap: 6px; color: #a0ada4; }
.rs-pattern-description strong { color: #f1f5ef; }
@media (max-width: 600px) {
  .rs-page { padding: 20px 14px 40px; }
  .rs-tabs { display: grid; grid-template-columns: 1fr 1fr; }
  .rs-tabs button { padding: 10px 8px; }
  .rs-tool-heading { flex-direction: column; }
  .rs-control-row { align-items: stretch; }
  .rs-field { flex: 1 1 130px; }
}
'@

foreach ($relativePath in $files.Keys) {
    $fullPath = Join-Path $featurePath $relativePath
    $parent = Split-Path $fullPath -Parent
    if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
    [System.IO.File]::WriteAllText($fullPath, $files[$relativePath], $utf8)
    Write-Host "Updated: $relativePath" -ForegroundColor Green
}

Write-Host ''
Write-Host 'Rhythm Studio update applied. Your pre-improvement backup was not changed.' -ForegroundColor Cyan
Write-Host 'Next run: npm.cmd run build' -ForegroundColor Yellow
