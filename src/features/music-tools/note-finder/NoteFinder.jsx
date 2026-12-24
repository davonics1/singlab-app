
import { useState } from 'react'
import { NOTE_NAMES } from '../../instruments/instrumentData'
import { playInstrumentNote } from '../../../audio/audioEngine'
import {
  getNoteMidiNumber,
  getNoteNameFromMidi
} from './noteFinderUtils'
import './NoteFinder.css'

const GUITAR_STRINGS = [
  { name: 'E', octave: 4, midi: 64 },
  { name: 'B', octave: 3, midi: 59 },
  { name: 'G', octave: 3, midi: 55 },
  { name: 'D', octave: 3, midi: 50 },
  { name: 'A', octave: 2, midi: 45 },
  { name: 'E', octave: 2, midi: 40 }
]

const WHITE_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const BLACK_KEYS = ['C#', 'D#', 'F#', 'G#', 'A#']

export default function NoteFinder() {
  const [selectedNote, setSelectedNote] = useState('C')
  const [octave, setOctave] = useState(4)

  const midiNumber = getNoteMidiNumber(selectedNote, octave)
  const noteInfo = getNoteNameFromMidi(midiNumber)

  const playNote = (sound = 'piano') => {
    if (midiNumber !== null) {
      playInstrumentNote(
        midiNumber,
        sound,
        sound === 'guitar' ? 'acoustic' : null
      )
    }
  }

  const isGuitarPosition = (openStringMidi, fret) => {
    const playedNote = openStringMidi + fret
    return playedNote % 12 === NOTE_NAMES.indexOf(selectedNote)
  }

  return (
    <div className="note-finder">
      <section className="note-finder-intro">
        <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
        <h2>Find a Note</h2>
        <p>Choose a note to hear it and discover where it appears on the piano and guitar.</p>
      </section>

      <section className="note-finder-selector">
        <div className="note-finder-selected">
          <span>Selected note</span>
          <strong>{noteInfo?.fullName || selectedNote}</strong>
          <small>
            {midiNumber !== null
              ? `${Math.round(440 * Math.pow(2, (midiNumber - 69) / 12))} Hz approximately`
              : ''}
          </small>
        </div>

        <div className="note-finder-controls">
          <label>
            Note
            <select
              value={selectedNote}
              onChange={event => setSelectedNote(event.target.value)}
            >
              {NOTE_NAMES.map(note => (
                <option key={note} value={note}>{note}</option>
              ))}
            </select>
          </label>

          <label>
            Octave
            <select
              value={octave}
              onChange={event => setOctave(Number(event.target.value))}
            >
              {[2, 3, 4, 5, 6].map(value => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="note-finder-play-buttons">
          <button onClick={() => playNote('piano')}>
            ▶ Play Piano
          </button>
          <button onClick={() => playNote('guitar')}>
            ▶ Play Guitar
          </button>
        </div>
      </section>

      <section className="note-finder-instrument">
        <div className="note-finder-heading">
          <div>
            <span className="eyebrow">PIANO</span>
            <h3>Find it on the Piano</h3>
          </div>
          <small>Highlighted keys show the selected note.</small>
        </div>

        <div className="note-finder-piano">
          {WHITE_KEYS.map(note => (
            <button
              key={note}
              className={`note-finder-white-key ${selectedNote === note ? 'is-selected' : ''}`}
              onClick={() => setSelectedNote(note)}
              aria-label={`Select ${note}`}
            >
              <span>{note}</span>
            </button>
          ))}

          <div className="note-finder-black-keys">
            {BLACK_KEYS.map((note, index) => (
              <button
                key={note}
                className={`note-finder-black-key black-key-${index} ${selectedNote === note ? 'is-selected' : ''}`}
                onClick={() => setSelectedNote(note)}
                aria-label={`Select ${note}`}
              >
                {note}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="note-finder-instrument">
        <div className="note-finder-heading">
          <div>
            <span className="eyebrow">GUITAR</span>
            <h3>Find it on the Guitar</h3>
          </div>
          <small>Highlighted positions show where to play the note.</small>
        </div>

        <div className="note-finder-fretboard">
          <div className="note-finder-fret-labels">
            <span>String</span>
            {Array.from({ length: 13 }, (_, index) => (
              <span key={index}>{index}</span>
            ))}
          </div>

          {GUITAR_STRINGS.map((string, stringIndex) => (
            <div className="note-finder-string-row" key={`${string.name}-${string.octave}`}>
              <strong>{string.name}{string.octave}</strong>

              {Array.from({ length: 13 }, (_, fret) => {
                const highlighted = isGuitarPosition(string.midi, fret)

                return (
                  <button
                    key={fret}
                    className={`note-finder-fret ${highlighted ? 'is-selected' : ''}`}
                    onClick={() => {
                      if (highlighted) {
                        playInstrumentNote(string.midi + fret, 'guitar', 'acoustic')
                      }
                    }}
                    disabled={!highlighted}
                    aria-label={`${string.name}${string.octave} string, fret ${fret}${highlighted ? ', selected note' : ''}`}
                  >
                    {highlighted ? '●' : ''}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <p className="note-finder-tip">
          Select a highlighted guitar position to hear that note.
        </p>
      </section>
    </div>
  )
}
