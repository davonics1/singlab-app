
import { useState } from 'react'
import {
  getCircleOfFifths,
  getKeyDetails,
  getRelatedKeys,
  getMajorScaleNotes,
  getKeyMidiNotes
} from './circleOfFifthsUtils'
import { playInstrumentNote } from '../../../audio/audioEngine'
import './CircleOfFifths.css'

const KEYS = getCircleOfFifths()

export default function CircleOfFifths() {
  const [selectedKey, setSelectedKey] = useState('C')
  const [octave, setOctave] = useState(4)

  const keyDetails = getKeyDetails(selectedKey)
  const relatedKeys = getRelatedKeys(selectedKey)
  const scaleNotes = getMajorScaleNotes(selectedKey)
  const midiNotes = getKeyMidiNotes(selectedKey, octave)

  const playNote = midi => {
    if (Number.isInteger(midi)) {
      playInstrumentNote(midi, 'piano', null)
    }
  }

  const playScale = descending => {
    const notes = descending ? [...midiNotes].reverse() : midiNotes

    notes.forEach((note, index) => {
      window.setTimeout(() => {
        playNote(note.midi)
      }, index * 450)
    })
  }

  const getKeyPosition = index => {
    const angle = (index * 30 - 90) * (Math.PI / 180)
    const radius = 140

    return {
      left: `${50 + Math.cos(angle) * radius / 300 * 100}%`,
      top: `${50 + Math.sin(angle) * radius / 300 * 100}%`
    }
  }

  return (
    <div className="circle-of-fifths">
      <section className="circle-of-fifths-intro">
        <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
        <h2>Circle of Fifths</h2>
        <p>
          Explore musical keys, discover related keys,
          and understand how they connect.
        </p>
      </section>

      <section className="circle-layout">
        <div className="circle-visual">
          <div className="circle-wheel">
            {KEYS.map((item, index) => {
              const position = getKeyPosition(index)
              const isSelected = item.key === selectedKey

              return (
                <button
                  key={item.key}
                  className={`circle-key ${isSelected ? 'selected' : ''}`}
                  style={position}
                  onClick={() => setSelectedKey(item.key)}
                  title={item.major}
                >
                  <strong>{item.key}</strong>
                  <span>{item.relativeMinor}m</span>
                </button>
              )
            })}

            <div className="circle-centre">
              <span>SELECTED KEY</span>
              <strong>{selectedKey}</strong>
            </div>
          </div>

          <p className="circle-hint">
            Select any key around the circle to explore it.
          </p>
        </div>

        <div className="circle-key-details">
          <span className="eyebrow">YOUR SELECTED KEY</span>
          <h2>{keyDetails?.major}</h2>
          <p className="circle-relative">
            Relative minor: <strong>{keyDetails?.minor}</strong>
          </p>

          <div className="circle-related-keys">
            <div>
              <span>Previous key</span>
              <button onClick={() => setSelectedKey(relatedKeys.previous.key)}>
                {relatedKeys.previous.key} Major
              </button>
            </div>

            <div>
              <span>Next key</span>
              <button onClick={() => setSelectedKey(relatedKeys.next.key)}>
                {relatedKeys.next.key} Major
              </button>
            </div>
          </div>

          <div className="circle-octave-control">
            <label htmlFor="circle-octave">Playback octave</label>
            <select
              id="circle-octave"
              value={octave}
              onChange={event => setOctave(Number(event.target.value))}
            >
              {[2, 3, 4, 5, 6].map(value => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="circle-scale-section">
        <div>
          <h3>{selectedKey} Major Scale</h3>
          <p>These seven notes make up the selected major scale.</p>
        </div>

        <div className="circle-scale-notes">
          {scaleNotes.map((note, index) => (
            <button
              key={`${note.name}-${index}`}
              onClick={() => playNote(midiNotes[index]?.midi)}
              title={`Play ${note.name}`}
            >
              <span>{note.degree}</span>
              <strong>{note.name}</strong>
            </button>
          ))}
        </div>

        <div className="circle-playback-buttons">
          <button onClick={() => playScale(false)}>
            ▶ Play Ascending
          </button>
          <button onClick={() => playScale(true)}>
            ▶ Play Descending
          </button>
        </div>
      </section>
    </div>
  )
}
