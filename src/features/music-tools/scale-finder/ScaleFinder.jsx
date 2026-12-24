
import { useEffect, useRef, useState } from 'react'
import { NOTE_NAMES } from '../../instruments/instrumentData'
import { playInstrumentNote } from '../../../audio/audioEngine'
import {
  getScaleTypes,
  getScaleNotes,
  getScaleMidiNotes
} from './scaleFinderUtils'
import './ScaleFinder.css'

const SCALE_TYPES = getScaleTypes()
const NOTE_DURATION = 450

export default function ScaleFinder() {
  const [rootNote, setRootNote] = useState('C')
  const [scaleType, setScaleType] = useState('major')
  const [octave, setOctave] = useState(4)
  const [isContinuous, setIsContinuous] = useState(false)

  const playbackTimeoutRef = useRef(null)
  const isContinuousRef = useRef(false)

  const scale = SCALE_TYPES.find(item => item.id === scaleType)
  const scaleNotes = getScaleNotes(rootNote, scaleType)
  const baseMidiNotes = getScaleMidiNotes(rootNote, octave, scaleType)

  // Add the tonic one octave above to complete the scale.
  const midiNotes = baseMidiNotes.length > 0
    ? [
        ...baseMidiNotes,
        {
          ...baseMidiNotes[0],
          midi: baseMidiNotes[0].midi + 12
        }
      ]
    : []

  const scaleNoteIndexes = new Set(
    scaleNotes.map(note => note.noteIndex)
  )

  const stopPlayback = () => {
    isContinuousRef.current = false
    setIsContinuous(false)

    if (playbackTimeoutRef.current !== null) {
      window.clearTimeout(playbackTimeoutRef.current)
      playbackTimeoutRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      isContinuousRef.current = false

      if (playbackTimeoutRef.current !== null) {
        window.clearTimeout(playbackTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    stopPlayback()
  }, [rootNote, scaleType, octave])

  const playNote = midi => {
    if (Number.isInteger(midi)) {
      playInstrumentNote(midi, 'piano', null)
    }
  }

  const playSequence = (notes, continuous = false) => {
    if (notes.length === 0) return

    if (!continuous) {
      notes.forEach((note, index) => {
        window.setTimeout(() => {
          playNote(note.midi)
        }, index * NOTE_DURATION)
      })

      return
    }

    stopPlayback()
    isContinuousRef.current = true
    setIsContinuous(true)

    let index = 0

    const playNext = () => {
      if (!isContinuousRef.current) return

      playNote(notes[index].midi)
      index = (index + 1) % notes.length

      playbackTimeoutRef.current = window.setTimeout(
        playNext,
        NOTE_DURATION
      )
    }

    playNext()
  }

  const playScale = () => {
    playSequence(midiNotes)
  }

  const playDescending = () => {
    playSequence([...midiNotes].reverse())
  }

  const toggleContinuousPlay = () => {
    if (isContinuous) {
      stopPlayback()
    } else {
      playSequence(midiNotes, true)
    }
  }

  const getMidiForNote = noteIndex => {
    return 12 * (octave + 1) + noteIndex
  }

  return (
    <div className="scale-finder">
      <section className="scale-finder-intro">
        <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
        <h2>Scale Finder</h2>
        <p>
          Explore musical scales, discover their notes, and hear
          how they sound.
        </p>
      </section>

      <section className="scale-finder-controls">
        <label>
          Root Note
          <select
            value={rootNote}
            onChange={event => setRootNote(event.target.value)}
          >
            {NOTE_NAMES.map(note => (
              <option key={note} value={note}>{note}</option>
            ))}
          </select>
        </label>

        <label>
          Scale Type
          <select
            value={scaleType}
            onChange={event => setScaleType(event.target.value)}
          >
            {SCALE_TYPES.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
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
      </section>

      <section className="scale-finder-result">
        <span className="eyebrow">SELECTED SCALE</span>
        <h2>{rootNote} {scale?.name}</h2>
        <p>{scale?.description}</p>

        <div className="scale-note-list">
          {scaleNotes.map((note, index) => (
            <button
              key={`${note.name}-${index}`}
              className="scale-note-chip"
              onClick={() => playNote(midiNotes[index]?.midi)}
              title={`Play ${note.name}`}
            >
              {note.name}
            </button>
          ))}

          {midiNotes.length > 0 && (
            <button
              className="scale-note-chip"
              onClick={() => playNote(midiNotes[midiNotes.length - 1].midi)}
              title="Play the final root note one octave higher"
            >
              {scaleNotes[0]?.name}
            </button>
          )}
        </div>

        <p className="scale-note-hint">
          Select any note to hear it. The final note completes the octave.
        </p>
      </section>

      <section className="scale-keyboard-section">
        <div className="scale-section-heading">
          <div>
            <h3>Explore the Notes</h3>
            <p>Highlighted keys belong to your selected scale.</p>
          </div>
        </div>

        <div className="scale-keyboard">
          {NOTE_NAMES.map((note, index) => {
            const isInScale = scaleNoteIndexes.has(index)
            const isBlackKey = note.includes('#')

            return (
              <button
                key={note}
                className={[
                  'scale-key',
                  isBlackKey ? 'black-key' : 'white-key',
                  isInScale ? 'in-scale' : ''
                ].filter(Boolean).join(' ')}
                onClick={() => playNote(getMidiForNote(index))}
                title={`Play ${note}${octave}`}
              >
                <span>{note}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="scale-playback">
        <h3>Listen to the Scale</h3>
        <p>
          Hear the complete scale, ascending, descending or continuously.
        </p>

        <div className="scale-playback-buttons">
          <button onClick={playScale}>
            ▶ Play Ascending
          </button>

          <button onClick={playDescending}>
            ▶ Play Descending
          </button>

          <button
            onClick={toggleContinuousPlay}
            className={isContinuous ? 'continuous-active' : ''}
          >
            {isContinuous ? '■ Stop Continuous Play' : '↻ Continuous Play'}
          </button>
        </div>
      </section>
    </div>
  )
}
