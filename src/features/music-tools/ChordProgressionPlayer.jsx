
import { useEffect, useRef, useState } from 'react'
import { CHORD_TYPES, NOTE_NAMES } from '../instruments/instrumentData'
import {
  getChordMidiNotes,
  getChordName,
  createChordEntry
} from './chordProgressionUtils'
import { playChordNotes } from '../../audio/audioEngine'
import './ChordProgressionPlayer.css'

export default function ChordProgressionPlayer() {
  const [root, setRoot] = useState('C')
  const [chordType, setChordType] = useState('major')
  const [chords, setChords] = useState([])
  const [instrument, setInstrument] = useState('piano')
  const [bpm, setBpm] = useState(100)
  const [beats, setBeats] = useState(4)
  const [loop, setLoop] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [currentChord, setCurrentChord] = useState(0)

  const timersRef = useRef([])
  const loopRef = useRef(false)
  const playingRef = useRef(false)

  useEffect(() => {
    loopRef.current = loop
  }, [loop])

  const stopPlayback = () => {
    timersRef.current.forEach(timer => window.clearTimeout(timer))
    timersRef.current = []
    playingRef.current = false
    setPlaying(false)
    setCurrentChord(0)
  }

  useEffect(() => {
    return () => {
      timersRef.current.forEach(timer => window.clearTimeout(timer))
      playingRef.current = false
    }
  }, [])

  const addChord = () => {
    const newChord = createChordEntry(root, chordType)
    if (newChord) setChords(previous => [...previous, newChord])
  }

  const removeChord = id => {
    stopPlayback()
    setChords(previous => previous.filter(chord => chord.id !== id))
  }

  const moveChord = (index, direction) => {
    stopPlayback()
    setChords(previous => {
      const next = [...previous]
      const target = index + direction

      if (target < 0 || target >= next.length) return previous

      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const playProgression = () => {
    if (!chords.length || playingRef.current) return

    playingRef.current = true
    setPlaying(true)

    const duration = (60000 / bpm) * beats

    const scheduleChord = index => {
      if (!playingRef.current) return

      if (index >= chords.length) {
        if (loopRef.current) {
          scheduleChord(0)
        } else {
          stopPlayback()
        }
        return
      }

      const chord = chords[index]
      const notes = getChordMidiNotes(chord.root, chord.type, 3)

      setCurrentChord(index)

      if (notes.length) {
        playChordNotes(notes, instrument)
      }

      const timer = window.setTimeout(() => {
        scheduleChord(index + 1)
      }, duration)

      timersRef.current.push(timer)
    }

    scheduleChord(0)
  }

  return (
    <div className="progression-player">
      <section className="progression-builder">
        <div className="progression-builder-heading">
          <div>
            <span className="eyebrow">BUILD YOUR MUSIC</span>
            <h2>Create a Chord Progression</h2>
            <p>Choose a root note and chord type, then add it to your progression.</p>
          </div>
        </div>

        <div className="progression-add-controls">
          <label>
            Root note
            <select value={root} onChange={event => setRoot(event.target.value)}>
              {NOTE_NAMES.map(note => (
                <option key={note} value={note}>{note}</option>
              ))}
            </select>
          </label>

          <label>
            Chord type
            <select
              value={chordType}
              onChange={event => setChordType(event.target.value)}
            >
              {CHORD_TYPES.map(type => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </label>

          <button className="progression-add-button" onClick={addChord}>
            + Add Chord
          </button>
        </div>
      </section>

      <section className="progression-sequence">
        <div className="progression-section-heading">
          <div>
            <span className="eyebrow">YOUR MUSIC</span>
            <h2>Progression</h2>
          </div>
          <span>{chords.length} {chords.length === 1 ? 'chord' : 'chords'}</span>
        </div>

        {chords.length === 0 ? (
          <div className="progression-empty">
            <span>♫</span>
            <p>Your progression is empty.</p>
            <small>Add your first chord to get started.</small>
          </div>
        ) : (
          <div className="progression-chords">
            {chords.map((chord, index) => (
              <div
                className={`progression-chord ${playing && currentChord === index ? 'is-active' : ''}`}
                key={chord.id}
              >
                <span className="progression-chord-number">{index + 1}</span>
                <strong>{getChordName(chord.root, chord.type)}</strong>

                <div className="progression-chord-actions">
                  <button
                    onClick={() => moveChord(index, -1)}
                    disabled={index === 0 || playing}
                    aria-label="Move chord left"
                  >
                    ←
                  </button>
                  <button
                    onClick={() => moveChord(index, 1)}
                    disabled={index === chords.length - 1 || playing}
                    aria-label="Move chord right"
                  >
                    →
                  </button>
                  <button
                    onClick={() => removeChord(chord.id)}
                    disabled={playing}
                    aria-label="Remove chord"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="progression-playback">
        <div className="progression-section-heading">
          <div>
            <span className="eyebrow">PLAYBACK SETTINGS</span>
            <h2>Make it sound right</h2>
          </div>
        </div>

        <div className="progression-settings">
          <label>
            Instrument
            <select
              value={instrument}
              onChange={event => setInstrument(event.target.value)}
              disabled={playing}
            >
              <option value="piano">Piano</option>
              <option value="guitar">Guitar</option>
              <option value="warm-strings">Warm Strings Pad</option>
            </select>
          </label>

          <label>
            Tempo
            <div className="progression-tempo">
              <input
                type="range"
                min="40"
                max="200"
                value={bpm}
                onChange={event => setBpm(Number(event.target.value))}
                disabled={playing}
              />
              <strong>{bpm} BPM</strong>
            </div>
          </label>

          <label>
            Beats per chord
            <select
              value={beats}
              onChange={event => setBeats(Number(event.target.value))}
              disabled={playing}
            >
              {[1, 2, 3, 4, 6, 8].map(value => (
                <option key={value} value={value}>{value} beats</option>
              ))}
            </select>
          </label>
        </div>

        <label className="progression-loop">
          <input
            type="checkbox"
            checked={loop}
            onChange={event => setLoop(event.target.checked)}
          />
          Repeat progression
        </label>

        <div className="progression-transport">
          {!playing ? (
            <button
              className="progression-play-button"
              onClick={playProgression}
              disabled={!chords.length}
            >
              ▶ Play Progression
            </button>
          ) : (
            <button
              className="progression-stop-button"
              onClick={stopPlayback}
            >
              ■ Stop
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
