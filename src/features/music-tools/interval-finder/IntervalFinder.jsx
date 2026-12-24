
import { useState } from 'react'
import { NOTE_NAMES } from '../../instruments/instrumentData'
import { playInstrumentNote } from '../../../audio/audioEngine'
import {
  getInterval,
  getIntervalDirection,
  getNoteMidi
} from './intervalFinderUtils'
import './IntervalFinder.css'

export default function IntervalFinder() {
  const [firstNote, setFirstNote] = useState('C')
  const [firstOctave, setFirstOctave] = useState(4)
  const [secondNote, setSecondNote] = useState('G')
  const [secondOctave, setSecondOctave] = useState(4)

  const firstMidi = getNoteMidi(NOTE_NAMES.indexOf(firstNote), firstOctave)
  const secondMidi = getNoteMidi(NOTE_NAMES.indexOf(secondNote), secondOctave)

  const interval = getInterval(firstMidi, secondMidi)
  const direction = getIntervalDirection(firstMidi, secondMidi)

  const playNote = midi => {
    if (midi !== null) {
      playInstrumentNote(midi, 'piano', null)
    }
  }

  const playBoth = () => {
    playNote(firstMidi)

    window.setTimeout(() => {
      playNote(secondMidi)
    }, 350)
  }

  const playTogether = () => {
    playNote(firstMidi)
    playNote(secondMidi)
  }

  const renderNoteControls = (label, note, setNote, octave, setOctave) => (
    <div className="interval-note-card">
      <h3>{label}</h3>

      <label>
        Note
        <select value={note} onChange={event => setNote(event.target.value)}>
          {NOTE_NAMES.map(item => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>

      <label>
        Octave
        <select
          value={octave}
          onChange={event => setOctave(Number(event.target.value))}
        >
          {[2, 3, 4, 5, 6].map(item => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>

      <button onClick={() => playNote(getNoteMidi(NOTE_NAMES.indexOf(note), octave))}>
        ▶ Play {note}{octave}
      </button>
    </div>
  )

  return (
    <div className="interval-finder">
      <section className="interval-finder-intro">
        <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
        <h2>Interval Finder</h2>
        <p>Choose two notes to discover the distance between them and hear how they sound.</p>
      </section>

      <section className="interval-note-selectors">
        {renderNoteControls(
          'First Note',
          firstNote,
          setFirstNote,
          firstOctave,
          setFirstOctave
        )}

        <div className="interval-connector">TO</div>

        {renderNoteControls(
          'Second Note',
          secondNote,
          setSecondNote,
          secondOctave,
          setSecondOctave
        )}
      </section>

      <section className="interval-result">
        <span className="eyebrow">YOUR INTERVAL</span>
        <h2>{interval?.name}</h2>
        <p>{interval?.description}</p>

        <div className="interval-result-details">
          <span>{firstNote}{firstOctave}</span>
          <span className="interval-arrow">→</span>
          <span>{secondNote}{secondOctave}</span>
        </div>

        <p className="interval-direction">
          {interval?.semitones} semitones · {direction}
        </p>

        <div className="interval-play-buttons">
          <button onClick={playBoth}>▶ Play One After Another</button>
          <button onClick={playTogether}>♫ Play Together</button>
        </div>
      </section>
    </div>
  )
}
