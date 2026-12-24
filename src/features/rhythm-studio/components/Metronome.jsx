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

      <p className="rs-hint">{signature.label} time Â· {signature.beats} beats per bar Â· First beat is accented by default.</p>

      <button className="rs-primary-button" onClick={toggle}>
        {engine.isPlaying ? 'Stop metronome' : 'Start metronome'}
      </button>
    </div>
  )
}