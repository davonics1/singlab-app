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
        <span>{pattern.timeSignature} time Â· {pattern.beats} beats per bar Â· {bpm} BPM</span>
      </div>

      <button className="rs-primary-button" onClick={togglePractice}>
        {engine.isPlaying ? 'Stop practice' : 'Start practice'}
      </button>
    </div>
  )
}