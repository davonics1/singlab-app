import { useState } from 'react'
import { RHYTHM_PATTERNS } from '../utils/rhythmUtils'

export default function RhythmPractice({ bpm, engine }) {
  const [patternId, setPatternId] = useState('steady')
  const pattern = RHYTHM_PATTERNS.find(item => item.id === patternId) || RHYTHM_PATTERNS[0]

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
        <select value={patternId} onChange={event => {
          setPatternId(event.target.value)
          if (engine.isPlaying) engine.stop()
        }}>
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
        <span>{pattern.beats} beats per bar · {bpm} BPM</span>
      </div>

      <button className="rs-primary-button" onClick={() => {
        if (engine.isPlaying) engine.stop()
        else engine.start({ bpm, beats: pattern.beats, accents: pattern.accents })
      }}>
        {engine.isPlaying ? 'Stop practice' : 'Start practice'}
      </button>
    </div>
  )
}