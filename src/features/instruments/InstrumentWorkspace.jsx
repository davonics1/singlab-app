
import { useState, useEffect, useRef } from 'react'
import {
  playInstrumentNote,
  setInstrumentOutputVolume,
  startInstrumentRecording,
  stopInstrumentRecording,
  convertRecordingToMp3
} from '../../audio/audioEngine'

import {
  NOTE_NAMES,
  GUITAR_OPEN_MIDI,
  GUITAR_STRINGS,
  getPianoMidiNote,
  getGuitarNoteName
} from './instrumentData'

import GuitarTuner from './GuitarTuner'

const PIANO_START_OCTAVE = 2
const PIANO_KEY_COUNT = 60
const GUITAR_FRET_COUNT = 12

function getNoteLabel(midiNote) {
  return `${NOTE_NAMES[midiNote % 12]}${Math.floor(midiNote / 12) - 1}`
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

function PianoKeyboard({ octaveShift, showNotes, onPlay }) {
  const startMidi = getPianoMidiNote(
    0,
    PIANO_START_OCTAVE + octaveShift
  )

  const keys = Array.from(
    { length: PIANO_KEY_COUNT },
    (_, index) => startMidi + index
  )

  const isBlackKey = midiNote =>
    [1, 3, 6, 8, 10].includes(midiNote % 12)

  return (
    <div className="iw-piano-scroll">
      <div className="iw-piano">
        {keys.map(midiNote => {
          const black = isBlackKey(midiNote)

          return (
            <button
              key={midiNote}
              type="button"
              className={`iw-piano-key ${black ? 'black' : 'white'}`}
              onClick={() => onPlay(midiNote)}
              aria-label={`Play ${getNoteLabel(midiNote)}`}
            >
              {showNotes && (
                <span className="iw-key-label">
                  {getNoteLabel(midiNote)}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function GuitarFretboard({ showNotes, onPlay }) {
  return (
    <div className="iw-guitar-scroll">
      <div className="iw-guitar">
        <div className="iw-fret-numbers">
          <span>String</span>
          {Array.from(
            { length: GUITAR_FRET_COUNT + 1 },
            (_, index) => (
              <span key={index}>{index === 0 ? 'Open' : index}</span>
            )
          )}
        </div>

        {GUITAR_OPEN_MIDI.map((openMidi, stringIndex) => (
          <div className="iw-guitar-string" key={stringIndex}>
            <div className="iw-string-name">
              {GUITAR_STRINGS[stringIndex]}
            </div>

            {Array.from(
              { length: GUITAR_FRET_COUNT + 1 },
              (_, fret) => {
                const midiNote = openMidi + fret

                return (
                  <button
                    type="button"
                    key={fret}
                    className="iw-fret"
                    onClick={() => onPlay(midiNote)}
                    aria-label={`Play ${getNoteLabel(midiNote)} on ${GUITAR_STRINGS[stringIndex]} string, fret ${fret}`}
                  >
                    {showNotes && (
                      <span>{getGuitarNoteName(stringIndex, fret)}</span>
                    )}
                  </button>
                )
              }
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function RecordingPanel() {
  const [status, setStatus] = useState('idle')
  const [elapsed, setElapsed] = useState(0)
  const [recordingBlob, setRecordingBlob] = useState(null)
  const [isDownloading, setIsDownloading] = useState(false)
  const [error, setError] = useState('')

  const audioRef = useRef(null)
  const recordingUrlRef = useRef(null)
  const startedAtRef = useRef(null)

  useEffect(() => {
    if (status !== 'recording') return

    const interval = window.setInterval(() => {
      if (startedAtRef.current) {
        setElapsed(
          Math.floor((Date.now() - startedAtRef.current) / 1000)
        )
      }
    }, 250)

    return () => window.clearInterval(interval)
  }, [status])

  useEffect(() => {
    return () => {
      if (recordingUrlRef.current) {
        URL.revokeObjectURL(recordingUrlRef.current)
      }
    }
  }, [])

  const clearPreviousRecording = () => {
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current)
      recordingUrlRef.current = null
    }

    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
    }

    setRecordingBlob(null)
    setElapsed(0)
    setError('')
  }

  const handleRecord = async () => {
    try {
      clearPreviousRecording()
      setError('')

      await startInstrumentRecording()

      startedAtRef.current = Date.now()
      setStatus('recording')
    } catch (err) {
      setError(err.message || 'Could not start recording.')
    }
  }

  const handleStop = async () => {
    try {
      const blob = await stopInstrumentRecording()

      setRecordingBlob(blob)
      setStatus('ready')
      startedAtRef.current = null

      const url = URL.createObjectURL(blob)
      recordingUrlRef.current = url

      if (audioRef.current) {
        audioRef.current.src = url
        audioRef.current.load()
      }
    } catch (err) {
      setError(err.message || 'Could not stop recording.')
      setStatus('idle')
    }
  }

  const handlePlay = async () => {
    if (!audioRef.current || !recordingBlob) return

    try {
      await audioRef.current.play()
    } catch {
      setError('Could not play this recording.')
    }
  }

  const handleDownload = async () => {
    if (!recordingBlob || isDownloading) return

    try {
      setIsDownloading(true)
      setError('')

      const mp3Blob = await convertRecordingToMp3(recordingBlob)
      const url = URL.createObjectURL(mp3Blob)

      const link = document.createElement('a')
      link.href = url
      link.download = `singlab-recording-${Date.now()}.mp3`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err.message || 'MP3 conversion failed.')
    } finally {
      setIsDownloading(false)
    }
  }

  const handleNew = () => {
    clearPreviousRecording()
    startedAtRef.current = null
    setStatus('idle')
  }

  return (
    <div className="iw-recording-panel">
      <div className="iw-recording-heading">
        <div>
          <span className="eyebrow">RECORDING STUDIO</span>
          <h3>Record your playing</h3>
          <p>Capture the notes you play on this instrument.</p>
        </div>

        <div className={`iw-recording-status ${status}`}>
          <span />
          {status === 'recording'
            ? 'RECORDING'
            : status === 'ready'
              ? 'READY'
              : 'STANDBY'}
        </div>
      </div>

      <div className="iw-recording-controls">
        <div className="iw-recording-timer">
          <span>Duration</span>
          <strong>{formatTime(elapsed)}</strong>
        </div>

        <div className="iw-recording-buttons">
          {status !== 'recording' ? (
            <button
              type="button"
              className="iw-record-button"
              onClick={handleRecord}
            >
              <span /> Record
            </button>
          ) : (
            <button
              type="button"
              className="iw-stop-button"
              onClick={handleStop}
            >
              <span /> Stop
            </button>
          )}

          <button
            type="button"
            className="iw-secondary-button"
            onClick={handlePlay}
            disabled={!recordingBlob || status === 'recording'}
          >
            <span>▶</span> Play
          </button>

          <button
            type="button"
            className="iw-secondary-button"
            onClick={handleDownload}
            disabled={!recordingBlob || status === 'recording' || isDownloading}
          >
            <span>↓</span>
            {isDownloading ? 'Converting...' : 'Download MP3'}
          </button>

          <button
            type="button"
            className="iw-secondary-button"
            onClick={handleNew}
            disabled={status === 'recording' || (!recordingBlob && status === 'idle')}
          >
            New recording
          </button>
        </div>
      </div>

      <audio
        ref={audioRef}
        className="iw-hidden-audio"
        onEnded={() => {
          if (audioRef.current) audioRef.current.currentTime = 0
        }}
      />

      {error && (
        <p className="iw-recording-error" role="alert">
          {error}
        </p>
      )}

      <p className="iw-recording-hint">
        Play your instrument while recording. Your performance will be captured directly.
      </p>
    </div>
  )
}

export default function InstrumentWorkspace({ instrument }) {
  const isPiano = instrument === 'piano'

  const [showNotes, setShowNotes] = useState(true)
  const [octaveShift, setOctaveShift] = useState(0)
  const [volume, setVolume] = useState(80)
  const [guitarType, setGuitarType] = useState('acoustic')

  useEffect(() => {
    setInstrumentOutputVolume(volume / 100)
  }, [volume])

  const handlePlay = midiNote => {
    playInstrumentNote(
      midiNote,
      instrument,
      isPiano ? null : guitarType
    )
  }

  return (
    <div className="iw-workspace">
      <div className="iw-toolbar">
        <div className="iw-toolbar-group">
          <button
            type="button"
            className={`iw-toggle ${showNotes ? 'active' : ''}`}
            onClick={() => setShowNotes(value => !value)}
          >
            {showNotes ? 'Hide note names' : 'Show note names'}
          </button>
        </div>

        {isPiano && (
          <div className="iw-control">
            <span>Octave range</span>

            <div className="iw-stepper">
              <button
                type="button"
                onClick={() => setOctaveShift(value => Math.max(-2, value - 1))}
                disabled={octaveShift <= -2}
                aria-label="Lower octave"
              >
                −
              </button>

              <strong>
                {octaveShift > 0 ? `+${octaveShift}` : octaveShift}
              </strong>

              <button
                type="button"
                onClick={() => setOctaveShift(value => Math.min(2, value + 1))}
                disabled={octaveShift >= 2}
                aria-label="Raise octave"
              >
                +
              </button>
            </div>
          </div>
        )}

        {!isPiano && (
          <div className="iw-control">
            <span>Guitar sound</span>

            <select
              value={guitarType}
              onChange={event => setGuitarType(event.target.value)}
            >
              <option value="acoustic">Acoustic</option>
              <option value="electric">Electric</option>
              <option value="country">Country</option>
            </select>
          </div>
        )}

        <div className="iw-control iw-volume">
          <label htmlFor="iw-volume">
            Volume <strong>{volume}%</strong>
          </label>

          <input
            id="iw-volume"
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={event => setVolume(Number(event.target.value))}
          />
        </div>
      </div>

      <div className="iw-instrument-panel">
        <div className="iw-panel-heading">
          <div>
            <span className="eyebrow">
              {isPiano ? 'PIANO WORKSPACE' : 'GUITAR WORKSPACE'}
            </span>

            <h2>
              {isPiano ? 'Play the piano' : 'Play the guitar'}
            </h2>

            <p>
              {isPiano
                ? 'Select any key to hear its note.'
                : 'Select any string and fret to hear its note.'}
            </p>
          </div>

          <span className="iw-live-indicator">
            <span /> READY
          </span>
        </div>

        {isPiano ? (
          <PianoKeyboard
            octaveShift={octaveShift}
            showNotes={showNotes}
            onPlay={handlePlay}
          />
        ) : (
          <GuitarFretboard
            showNotes={showNotes}
            onPlay={handlePlay}
          />
        )}
      </div>

      {!isPiano && <GuitarTuner />}

      <RecordingPanel />

      <div className="iw-hint">
        {isPiano
          ? 'Tip: Use the octave controls to explore higher and lower notes.'
          : 'Tip: Each row represents one guitar string. Open is the unfretted string.'}
      </div>
    </div>
  )
}
