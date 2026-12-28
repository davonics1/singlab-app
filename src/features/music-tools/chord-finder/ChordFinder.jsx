import { useEffect, useRef, useState } from 'react'
import MyMusicAudioPicker from '../../my-music/MyMusicAudioPicker'
import { downloadMyMusicAudio } from '../../my-music/myMusicApi'
import { decodeAudioBlobToMonoSamples } from '../../key-finder/useKeyFinder'
import { analysisFileSizeError } from '../../audioGuards'
import { detectChords } from './chordDetection'
import { playChordNotes } from '../../../audio/audioEngine'
import {
  GUITAR_OPEN_MIDI,
  getGuitarVoicing
} from '../../instruments/instrumentData'
import { getChordMidiNotes } from '../chordProgressionUtils'
import {
  PianoDiagram,
  GuitarDiagram
} from '../../instruments/InstrumentComponents'
import '../../instruments/ChordLibrary.css'
import './ChordFinder.css'

const TARGET_SAMPLE_RATE = 16000
const SUPPORTED_AUDIO_EXTENSIONS = [
  'mp3',
  'wav',
  'ogg',
  'oga',
  'm4a',
  'aac',
  'flac',
  'webm',
  'opus'
]

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const remaining = Math.floor(seconds % 60)
  return `${minutes}:${String(remaining).padStart(2, '0')}`
}

function peakAmplitude(samples) {
  let peak = 0
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.abs(samples[i])
    if (value > peak) peak = value
  }
  return peak
}

export default function ChordFinder({ user, onSignIn }) {
  const [sourceTitle, setSourceTitle] = useState('')
  const [audioUrl, setAudioUrl] = useState(null)
  const [audioDuration, setAudioDuration] = useState(0)
  const [segments, setSegments] = useState([])
  const [analysing, setAnalysing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  const audioRef = useRef(null)
  const runRef = useRef(0)
  const mountedRef = useRef(false)
  const objectUrlRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      runRef.current += 1
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  const analyseBlob = async (blob, title) => {
    const run = runRef.current + 1
    runRef.current = run
    const isCurrent = () => mountedRef.current && runRef.current === run

    if (audioRef.current) {
      try {
        audioRef.current.pause()
      } catch {
        // Already stopped.
      }
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
    }
    const url = URL.createObjectURL(blob)
    objectUrlRef.current = url

    setSourceTitle(title)
    setAudioUrl(url)
    setAudioDuration(0)
    setSegments([])
    setSelectedIndex(null)
    setCurrentTime(0)
    setPlaying(false)
    setError('')
    setAnalysing(true)
    setProgress(0)

    try {
      const samples = await decodeAudioBlobToMonoSamples(
        blob,
        TARGET_SAMPLE_RATE
      )
      if (!isCurrent()) return

      if (peakAmplitude(samples) < 0.005) {
        setError(
          'That audio appears to be silent — no chords could be detected. Try a recording with audible music.'
        )
        return
      }

      const detected = await detectChords(samples, TARGET_SAMPLE_RATE, {
        onProgress: value => {
          if (isCurrent()) setProgress(Math.round(value * 100))
        },
        isCancelled: () => !isCurrent()
      })
      if (!isCurrent()) return

      setSegments(detected)
      if (detected.length > 0) {
        setSelectedIndex(0)
      } else {
        setError(
          'No chords were detected in that audio. Polyphonic recordings with clear harmony work best.'
        )
      }
    } catch (decodeError) {
      if (!isCurrent()) return
      setError(
        decodeError?.message && decodeError.name !== 'EncodingError'
          ? `Could not analyse that audio: ${decodeError.message}`
          : 'That file could not be decoded. Try an MP3, WAV, M4A, OGG or FLAC recording.'
      )
    } finally {
      if (isCurrent()) setAnalysing(false)
    }
  }

  const handleFile = event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const extension = file.name.split('.').pop()?.toLowerCase()
    const isAudio =
      file.type.startsWith('audio/') ||
      SUPPORTED_AUDIO_EXTENSIONS.includes(extension)

    if (!isAudio) {
      setError(
        'That file does not look like an audio recording. Choose an MP3, WAV, M4A, OGG, FLAC or Web Audio file.'
      )
      return
    }

    const sizeError = analysisFileSizeError(file)
    if (sizeError) {
      setError(sizeError)
      return
    }

    setError('')
    analyseBlob(file, file.name)
  }

  const handleLibrarySelect = async ({ item, url }) => {
    const blob = await downloadMyMusicAudio(item, url)
    analyseBlob(blob, item.title)
  }

  const activeIndex = segments.findIndex(
    segment => currentTime >= segment.start && currentTime < segment.end
  )
  // While playing, the highlighted chord follows playback; when paused,
  // the last tapped chord stays selected.
  const displayedIndex =
    playing && activeIndex >= 0 ? activeIndex : selectedIndex
  const selectedSegment =
    displayedIndex !== null ? segments[displayedIndex] : null

  const totalDuration =
    audioDuration || segments[segments.length - 1]?.end || 0

  const jumpToSegment = (index, segment) => {
    setSelectedIndex(index)
    const audio = audioRef.current
    if (audio) {
      audio.currentTime = Math.min(
        segment.start + 0.02,
        Math.max(0, (audio.duration || segment.end) - 0.05)
      )
      audio.play().catch(() => {})
    }
  }

  const playSelectedChord = instrument => {
    if (!selectedSegment) return

    if (instrument === 'guitar') {
      const voicing = getGuitarVoicing(
        selectedSegment.root,
        selectedSegment.intervals
      )
      const notes = voicing
        .map((fret, stringIndex) =>
          fret === null ? null : GUITAR_OPEN_MIDI[stringIndex] + fret
        )
        .filter(note => note !== null)
      playChordNotes(notes, 'guitar')
    } else {
      const notes = getChordMidiNotes(
        selectedSegment.rootName,
        selectedSegment.typeId,
        3
      )
      playChordNotes(notes, 'piano')
    }
  }

  return (
    <div className="chord-finder">
      <section className="cf-intro">
        <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
        <h2>Chord Finder</h2>
        <p>
          Upload a recording or import one from My Music to detect its
          chords. Detection runs locally in your browser and shows a
          confidence estimate for every chord — treat uncertain matches
          as suggestions, not guarantees.
        </p>
      </section>

      <section className="cf-card">
        <h3>Choose a recording</h3>

        <div className="cf-source-row">
          <button
            type="button"
            className="cf-upload-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={analysing}
          >
            Upload audio file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,.opus"
            onChange={handleFile}
            className="cf-file-input"
            aria-label="Upload an audio file"
          />
          <span className="cf-muted">
            MP3, WAV, M4A, OGG, FLAC or Web Audio
          </span>
        </div>

        <MyMusicAudioPicker
          user={user}
          onSignIn={onSignIn}
          heading="…or import from My Music"
          selectLabel="Detect chords"
          disabled={analysing}
          onSelect={handleLibrarySelect}
        />

        {audioUrl && (
          <div className="cf-player">
            <span className="cf-muted">
              Now loaded: <strong>{sourceTitle}</strong>
            </span>
            <audio
              ref={audioRef}
              controls
              preload="metadata"
              src={audioUrl}
              onLoadedMetadata={event =>
                setAudioDuration(event.currentTarget.duration || 0)
              }
              onTimeUpdate={event =>
                setCurrentTime(event.currentTarget.currentTime)
              }
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />
          </div>
        )}

        {analysing && (
          <p className="cf-status" role="status">
            {progress > 0
              ? `Analysing chords… ${progress}%`
              : 'Analysing… decoding audio'}
          </p>
        )}

        {error && (
          <p className="cf-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {segments.length > 0 && (
        <section className="cf-card">
          <h3>Chord timeline</h3>
          <p className="cf-muted">
            Tap a chord to jump to its position. The highlighted chord
            follows playback.
          </p>

          <div className="cf-timeline" aria-label="Detected chords timeline">
            {segments.map((segment, index) => {
              const widthPercent = totalDuration
                ? Math.max(
                    (segment.end - segment.start) / totalDuration,
                    0.015
                  ) * 100
                : undefined
              return (
                <button
                  key={`${segment.start}-${index}`}
                  type="button"
                  className={`cf-seg cf-seg--${segment.confidence} ${
                    displayedIndex === index ? 'is-selected' : ''
                  } ${playing && activeIndex === index ? 'is-active' : ''}`}
                  style={{ width: `${widthPercent}%` }}
                  onClick={() => jumpToSegment(index, segment)}
                  aria-label={`Play from ${formatTime(segment.start)}, chord ${segment.name}, ${segment.confidence} confidence`}
                >
                  <strong>{segment.name}</strong>
                  <small>{formatTime(segment.start)}</small>
                </button>
              )
            })}
          </div>

          {selectedSegment ? (
            <div className="cf-detail">
              <div className="cf-detail-head">
                <div>
                  <span className="cf-kicker">SELECTED CHORD</span>
                  <h4>{selectedSegment.name}</h4>
                  <p className="cf-muted">
                    {formatTime(selectedSegment.start)} –{' '}
                    {formatTime(selectedSegment.end)} · notes:{' '}
                    {selectedSegment.notes.join(', ')}
                  </p>
                </div>
                <div className="cf-play-buttons">
                  <button type="button" onClick={() => playSelectedChord('piano')}>
                    ▶ Hear on piano
                  </button>
                  <button type="button" onClick={() => playSelectedChord('guitar')}>
                    ▶ Hear on guitar
                  </button>
                </div>
              </div>

              <div className="cf-confidence">
                <div className="cf-confidence-row">
                  <span>
                    Detection confidence:{' '}
                    <strong>{Math.round(selectedSegment.score * 100)}%</strong>{' '}
                    ({selectedSegment.confidence})
                  </span>
                  <span className="cf-muted">
                    Alternatives:{' '}
                    {selectedSegment.alternatives.length
                      ? selectedSegment.alternatives.join(', ')
                      : 'none close'}
                  </span>
                </div>
                <div className="cf-meter" aria-hidden="true">
                  <span
                    className={`cf-meter-fill cf-meter-fill--${selectedSegment.confidence}`}
                    style={{
                      width: `${Math.round(selectedSegment.score * 100)}%`
                    }}
                  />
                </div>
                <p className="cf-muted">
                  Best match from pitch-class energy in the recording.
                  Low-confidence chords are guesses between close
                  alternatives — trust your ears over the label.
                </p>
              </div>

              <div className="cf-diagrams">
                <div>
                  <h5>Piano</h5>
                  <PianoDiagram
                    root={selectedSegment.root}
                    intervals={selectedSegment.intervals}
                  />
                </div>
                <div>
                  <h5>Guitar</h5>
                  <GuitarDiagram
                    root={selectedSegment.root}
                    intervals={selectedSegment.intervals}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="cf-muted">
              Select a chord on the timeline to see its notes and diagrams.
            </p>
          )}
        </section>
      )}
    </div>
  )
}
