import { useMemo, useState } from 'react'
import { NOTE_NAMES } from './instrumentData'
import { playExpandedInstrumentNote } from '../../audio/audioEngine'

const INSTRUMENTS = {
  bass: {
    title: 'Bass Guitar',
    description: 'Explore the low end. Select a string and fret to hear each note.',
    tuning: [
      { name: 'G', midi: 43, label: 'G2' },
      { name: 'D', midi: 38, label: 'D2' },
      { name: 'A', midi: 33, label: 'A1' },
      { name: 'E', midi: 28, label: 'E1' }
    ],
    frets: 12,
    sound: 'bass'
  },
  ukulele: {
    title: 'Ukulele',
    description: 'Play the four strings, explore fret positions, and build your chord vocabulary.',
    tuning: [
      { name: 'A', midi: 69, label: 'A4' },
      { name: 'E', midi: 64, label: 'E4' },
      { name: 'C', midi: 60, label: 'C4' },
      { name: 'G', midi: 67, label: 'G4' }
    ],
    frets: 12,
    sound: 'ukulele'
  },
  violin: {
    title: 'Violin',
    description: 'Explore the four strings and finger positions. Adjust bow pressure and vibrato as you play.',
    tuning: [
      { name: 'E', midi: 76, label: 'E5' },
      { name: 'A', midi: 69, label: 'A4' },
      { name: 'D', midi: 62, label: 'D4' },
      { name: 'G', midi: 55, label: 'G3' }
    ],
    frets: 12,
    sound: 'violin'
  }
}

function noteLabel(midi) {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
}

export default function InstrumentExpansion({ instrument = 'bass' }) {
  const config = INSTRUMENTS[instrument] || INSTRUMENTS.bass
  const [selectedString, setSelectedString] = useState(0)
  const [selectedFret, setSelectedFret] = useState(0)
  const [bowPressure, setBowPressure] = useState(65)
  const [vibrato, setVibrato] = useState(true)
  const [lastPlayed, setLastPlayed] = useState('')

  const selected = config.tuning[selectedString]
  const currentMidi = selected.midi + selectedFret
  const currentNote = noteLabel(currentMidi)
  const fretNumbers = useMemo(
    () => Array.from({ length: config.frets + 1 }, (_, index) => index),
    [config.frets]
  )

  const playNote = (stringIndex, fret) => {
    const string = config.tuning[stringIndex]
    const midiNote = string.midi + fret
    const note = noteLabel(midiNote)
    setSelectedString(stringIndex)
    setSelectedFret(fret)
    setLastPlayed(`${note} · ${string.name} string · fret ${fret}`)
    playExpandedInstrumentNote(midiNote, config.sound, {
      pressure: bowPressure / 100,
      vibrato
    })
  }

  return (
    <section className={`feature-page expanded-instrument-page instrument-${instrument}`}>
      <div className="page-heading">
        <span className="eyebrow">SINGLAB INSTRUMENTS</span>
        <h1>{config.title}</h1>
        <p className="instrument-intro">{config.description}</p>
      </div>

      <div className="expanded-instrument-card">
        <div className="expanded-instrument-toolbar">
          <div>
            <span className="eyebrow">SELECTED NOTE</span>
            <div className="expanded-current-note" aria-live="polite">{currentNote}</div>
            <p>{selected.name} string · {selected.label} open tuning · fret {selectedFret}</p>
          </div>
          <button
            type="button"
            className="expanded-play-button"
            onClick={() => playNote(selectedString, selectedFret)}
          >
            <span aria-hidden="true">▶</span> Play note
          </button>
        </div>

        <div className="expanded-string-picker" aria-label="Choose a string">
          {config.tuning.map((string, index) => (
            <button
              type="button"
              key={`${string.name}-${string.label}`}
              className={selectedString === index ? 'is-selected' : ''}
              onClick={() => {
                setSelectedString(index)
                setSelectedFret(0)
              }}
              aria-pressed={selectedString === index}
            >
              <strong>{string.name}</strong>
              <span>{string.label}</span>
            </button>
          ))}
        </div>

        <div className="expanded-fretboard-wrap">
          <div className="expanded-fret-labels" aria-hidden="true">
            <span>STRING</span>
            {fretNumbers.map(fret => <span key={fret}>{fret === 0 ? 'OPEN' : fret}</span>)}
          </div>
          <div className="expanded-fretboard" role="group" aria-label={`${config.title} interactive fretboard`}>
            {config.tuning.map((string, stringIndex) => (
              <div className="expanded-fret-row" key={`${string.name}-${string.label}`}>
                <span className={`expanded-fret-string-label ${selectedString === stringIndex ? 'is-selected' : ''}`}>
                  {string.name}<small>{string.label}</small>
                </span>
                {fretNumbers.map(fret => {
                  const midiNote = string.midi + fret
                  const active = selectedString === stringIndex && selectedFret === fret
                  return (
                    <button
                      type="button"
                      key={fret}
                      className={`expanded-fret ${active ? 'is-active' : ''} ${fret === 0 ? 'is-open' : ''}`}
                      onClick={() => playNote(stringIndex, fret)}
                      aria-label={`Play ${noteLabel(midiNote)}, fret ${fret}, ${string.name} string`}
                      aria-pressed={active}
                      title={`${noteLabel(midiNote)} · ${string.name} string · fret ${fret}`}
                    >
                      <span className="expanded-fret-note">{noteLabel(midiNote)}</span>
                      {active && <span className="expanded-fret-dot" />}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        {instrument === 'violin' ? (
          <div className="expanded-expression-controls">
            <label className="expanded-range-control">
              <span>Bow pressure <strong>{bowPressure}%</strong></span>
              <input
                type="range"
                min="20"
                max="100"
                value={bowPressure}
                onChange={event => setBowPressure(Number(event.target.value))}
              />
            </label>
            <label className="expanded-toggle-control">
              <input type="checkbox" checked={vibrato} onChange={event => setVibrato(event.target.checked)} />
              <span>Vibrato</span>
            </label>
          </div>
        ) : (
          <div className="expanded-playing-tip">
            <span aria-hidden="true">♪</span>
            {instrument === 'bass'
              ? 'Tip: Start with the open strings, then move up the fretboard to explore the same notes in higher positions.'
              : 'Tip: Standard high-G tuning keeps the G string above the C, E and A strings, giving the ukulele its familiar bright range.'}
          </div>
        )}

        <div className="expanded-instrument-footer">
          <span>{lastPlayed || 'Choose a string and fret to start playing.'}</span>
          <span className="expanded-tuning-label">{config.tuning.map(string => string.label).join(' · ')}</span>
        </div>
      </div>
    </section>
  )
}
