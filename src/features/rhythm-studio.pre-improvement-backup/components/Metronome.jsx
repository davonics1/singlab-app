import { useState } from 'react'
import { clampBpm } from '../utils/rhythmUtils'

export default function Metronome({ bpm, onBpmChange, engine }) {
  const [beats, setBeats] = useState(4)
  const [subdivisions, setSubdivisions] = useState(1)

  const toggle = () => {
    if (engine.isPlaying) {
      engine.stop()
    } else {
      engine.start({ bpm, beats, subdivisions })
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
        <button className="rs-secondary-button" onClick={() => onBpmChange(clampBpm(bpm - 1))}>−</button>
        <button className="rs-secondary-button" onClick={() => onBpmChange(clampBpm(bpm + 1))}>+</button>
        <label className="rs-field">
          Beats per bar
          <select value={beats} onChange={event => setBeats(Number(event.target.value))}>
            {[2, 3, 4, 5, 6, 7, 8].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="rs-field">
          Subdivision
          <select value={subdivisions} onChange={event => setSubdivisions(Number(event.target.value))}>
            <option value="1">Quarter notes</option>
            <option value="2">Eighth notes</option>
            <option value="3">Triplets</option>
            <option value="4">Sixteenth notes</option>
          </select>
        </label>
      </div>

      <div className="rs-beat-indicators">
        {Array.from({ length: beats }, (_, index) => (
          <span key={index} className={engine.currentBeat === index ? 'active' : ''}>{index + 1}</span>
        ))}
      </div>

      <button className="rs-primary-button" onClick={toggle}>
        {engine.isPlaying ? 'Stop metronome' : 'Start metronome'}
      </button>
    </div>
  )
}