import { useState } from 'react'
import { playInstrumentNote, playChordNotes } from '../../audio/audioEngine'
import {
  NOTE_NAMES,
  CHORD_TYPES,
  GUITAR_OPEN_MIDI,
  GUITAR_STRINGS,
  getPianoMidiNote,
  getChordNotes,
  getGuitarVoicing,
  getGuitarNoteName
} from './instrumentData'

export function PianoDiagram({ root, intervals }) {
  const activeNotes = new Set(
    intervals.map(interval => (root + interval) % 12)
  )

  const whiteNotes = [0, 2, 4, 5, 7, 9, 11]

  const blackNotes = [
    { note: 1, position: 0 },
    { note: 3, position: 1 },
    { note: 6, position: 3 },
    { note: 8, position: 4 },
    { note: 10, position: 5 },
    { note: 1, position: 7 },
    { note: 3, position: 8 },
    { note: 6, position: 10 },
    { note: 8, position: 11 },
    { note: 10, position: 12 }
  ]

  return (
    <div className="piano-diagram">
      <div className="piano-keys">
        {Array.from({ length: 14 }).map((_, index) => {
          const note = whiteNotes[index % 7]
          const octave = 4 + Math.floor(index / 7)
          const midiNote = getPianoMidiNote(note, octave)
          const active = activeNotes.has(note)

          return (
            <button
              type="button"
              key={`white-${index}`}
              className={`piano-white-key ${active ? 'active' : ''}`}
              aria-label={`Play ${NOTE_NAMES[note]}${octave}`}
              title={`${NOTE_NAMES[note]}${octave}`}
              onClick={() => playInstrumentNote(midiNote, 'piano')}
            >
              <span>{NOTE_NAMES[note]}{octave}</span>
            </button>
          )
        })}

        {blackNotes.map((item, index) => {
          const octave = item.position >= 7 ? 5 : 4
          const midiNote = getPianoMidiNote(item.note, octave)

          return (
            <button
              type="button"
              key={`black-${index}`}
              className={`piano-black-key ${activeNotes.has(item.note) ? 'active' : ''}`}
              style={{
                left: `${((item.position + 1) / 14) * 100}%`
              }}
              aria-label={`Play ${NOTE_NAMES[item.note]}${octave}`}
              title={`${NOTE_NAMES[item.note]}${octave}`}
              onClick={() => playInstrumentNote(midiNote, 'piano')}
            >
              {activeNotes.has(item.note) && (
                <span>{NOTE_NAMES[item.note]}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ========================================
// INTERACTIVE GUITAR
// LOCKED: DO NOT MODIFY
// ========================================

export function GuitarDiagram({ root, intervals }) {
  const voicing = getGuitarVoicing(root, intervals)

  const frettedNotes = voicing.filter(
    fret => fret !== null && fret > 0
  )

  const firstFret = frettedNotes.length
    ? Math.min(...frettedNotes)
    : 1

  const isOpenPosition = firstFret === 1
  const fretNumbers = Array.from(
    { length: 5 },
    (_, index) => firstFret + index
  )

  const playOpenString = stringIndex => {
    if (voicing[stringIndex] === 0) {
      playInstrumentNote(
        GUITAR_OPEN_MIDI[stringIndex],
        'guitar'
      )
    }
  }

  return (
    <div className="guitar-diagram guitar-vertical">
      <div className="guitar-chart">
        <div className="guitar-string-labels">
          {GUITAR_STRINGS.map((stringName, index) => {
            const fret = voicing[index]

            return (
              <div className="guitar-string-column" key={stringName + index}>
                <span className="guitar-string-name">
                  {stringName}
                </span>

                <button
                  type="button"
                  className={`guitar-string-status ${
                    fret === null ? 'muted' : fret === 0 ? 'open' : 'fretted'
                  }`}
                  aria-label={
                    fret === null
                      ? `Muted ${stringName} string`
                      : fret === 0
                        ? `Play open ${stringName} string`
                        : `${stringName} string, fret ${fret}`
                  }
                  title={
                    fret === null
                      ? 'Muted string'
                      : fret === 0
                        ? 'Open string'
                        : `Fret ${fret}`
                  }
                  onClick={() => playOpenString(index)}
                >
                  {fret === null ? '×' : fret === 0 ? '○' : ''}
                </button>
              </div>
            )
          })}
        </div>

        <div className={`guitar-fretboard ${isOpenPosition ? 'open-position' : 'movable-position'}`}>
          {fretNumbers.map(fretNumber => (
            <div className="guitar-fret-row" key={fretNumber}>
              <span className="guitar-fret-number">
                {fretNumber}
              </span>

              {GUITAR_STRINGS.map((stringName, stringIndex) => {
                const selected = voicing[stringIndex] === fretNumber
                const midiNote =
                  GUITAR_OPEN_MIDI[stringIndex] + fretNumber

                const noteName = getGuitarNoteName(
                  stringIndex,
                  fretNumber
                )

                return (
                  <button
                    type="button"
                    key={`${stringName}-${stringIndex}`}
                    className={`guitar-fret-cell ${selected ? 'selected-fret' : ''}`}
                    aria-label={`${noteName}, ${stringName} string, fret ${fretNumber}`}
                    title={`${noteName} • ${stringName} string • Fret ${fretNumber}`}
                    onClick={() => playInstrumentNote(midiNote, 'guitar')}
                  >
                    {selected && (
                      <span className="guitar-dot">
                        {noteName}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <div className="guitar-open-row">
          <span className="guitar-fret-number">0</span>

          {GUITAR_STRINGS.map((stringName, stringIndex) => {
            const midiNote = GUITAR_OPEN_MIDI[stringIndex]
            const noteName = NOTE_NAMES[midiNote % 12]
            const isOpen = voicing[stringIndex] === 0

            return (
              <button
                type="button"
                key={`open-${stringName}-${stringIndex}`}
                className={`guitar-open-cell ${isOpen ? 'selected-open' : ''}`}
                aria-label={`Play open ${stringName} string`}
                title={`Open ${stringName} string: ${noteName}`}
                onClick={() => playInstrumentNote(midiNote, 'guitar')}
              >
                {isOpen ? noteName : ''}
              </button>
            )
          })}
        </div>
      </div>

      <div className="guitar-diagram-legend">
        <span><strong>×</strong> Muted</span>
        <span><strong>○</strong> Open</span>
        <span><strong>●</strong> Fretted note</span>
      </div>
    </div>
  )
}

// ========================================
// CHORD LIBRARY
// LOCKED: DO NOT MODIFY
// ========================================

export function ChordLibrary({ initialInstrument = 'piano' }) {
  const [instrument, setInstrument] = useState(initialInstrument)
  const [root, setRoot] = useState(0)
  const [chordType, setChordType] = useState('major')

  const selectedChord = CHORD_TYPES.find(
    chord => chord.id === chordType
  )

  const chordNotes = getChordNotes(
    root,
    selectedChord.intervals
  )

  const chordName = `${NOTE_NAMES[root]} ${selectedChord.name}`

  const playSelectedChord = () => {
    if (instrument === 'piano') {
      const notes = selectedChord.intervals.map(
        interval => getPianoMidiNote(root + interval, 4)
      )

      playChordNotes(notes, 'piano')
      return
    }

    const voicing = getGuitarVoicing(
      root,
      selectedChord.intervals
    )

    const notes = voicing
      .map((fret, index) => (
        fret === null
          ? null
          : GUITAR_OPEN_MIDI[index] + fret
      ))
      .filter(note => note !== null)

    playChordNotes(notes, 'guitar')
  }

  return (
    <section className="chord-section" id="chord-library">
      <div className="section-heading">
        <div>
          <span className="eyebrow">MUSIC THEORY</span>
          <h2>Chord Library</h2>
        </div>
      </div>

      <div className="chord-library">
        <div className="chord-toolbar">
          <div className="instrument-switch">
            <button
              className={instrument === 'piano' ? 'selected' : ''}
              onClick={() => setInstrument('piano')}
            >
              <span>♬</span> Piano
            </button>

            <button
              className={instrument === 'guitar' ? 'selected' : ''}
              onClick={() => setInstrument('guitar')}
            >
              <span>♩</span> Guitar
            </button>
          </div>

          <div className="chord-selectors">
            <label>
              <span>ROOT NOTE</span>
              <select
                value={root}
                onChange={event => setRoot(Number(event.target.value))}
              >
                {NOTE_NAMES.map((note, index) => (
                  <option value={index} key={note}>
                    {note}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>CHORD TYPE</span>
              <select
                value={chordType}
                onChange={event => setChordType(event.target.value)}
              >
                {CHORD_TYPES.map(chord => (
                  <option value={chord.id} key={chord.id}>
                    {chord.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="chord-content">
          <div className="chord-information">
            <span className="eyebrow">SELECTED CHORD</span>
            <h3>{chordName}</h3>

            <div className="chord-notes">
              {chordNotes.map((note, index) => (
                <span key={`${note}-${index}`}>{note}</span>
              ))}
            </div>

            <p className="chord-intervals">
              {selectedChord.intervals.map((interval, index) => (
                <span key={index}>
                  {index > 0 && ' · '}
                  {['Root', '3rd', '5th', '7th'][index] ||
                    `${interval} semitones`}
                </span>
              ))}
            </p>

            <button
              type="button"
              className="play-chord-button"
              onClick={playSelectedChord}
            >
              <span>▶</span> Play Chord
            </button>
          </div>

          <div className="instrument-display">
            {instrument === 'piano' ? (
              <>
                <div className="diagram-heading">
                  <span>PIANO KEYS</span>
                </div>

                <PianoDiagram
                  root={root}
                  intervals={selectedChord.intervals}
                />
              </>
            ) : (
              <>
                <div className="diagram-heading">
                  <span>GUITAR CHORD</span>
                </div>

                <GuitarDiagram
                  root={root}
                  intervals={selectedChord.intervals}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// ========================================
/* SETTINGS */

