
import { useEffect, useMemo, useState } from 'react'
import {
  EXPANDED_INSTRUMENTS,
  midiToNoteName
} from './instrumentConfig'
import {
  playBassNote,
  playUkuleleNote,
  playOrganNote,
  playDrumMachineSound,
  getDrumMachineSamples,
  stopDrumMachine,
  playDrumKitSound,
  getDrumKitSamples,
  setExpandedInstrumentVolume
} from './expandedAudio'
import { setInstrumentOutputVolume } from '../../../audio/audioEngine'
import './ExpandedInstrumentWorkspace.css'
import './OrganKeyboard.css'

const PAGE_INFO = {
  bass: {
    title: 'Bass Guitar',
    description: 'Explore the low notes and feel the groove.'
  },
  drums: {
    title: 'Drum Kit',
    description: 'Play individual drum sounds using the pads.'
  },
  ukulele: {
    title: 'Ukulele',
    description: 'Explore notes across the four strings.'
  },
  'drum-machine': {
    title: 'Drum Machine',
    description: 'Build a beat by switching steps on and off.'
  },
  organ: {
    title: 'Organ',
    description: 'Play notes across a sampled organ keyboard.'
  }
}

const instrumentStyles = {
  bass: {
    strings: EXPANDED_INSTRUMENTS.bass.openMidi,
    count: EXPANDED_INSTRUMENTS.bass.fretCount
  },
  ukulele: {
    strings: EXPANDED_INSTRUMENTS.ukulele.openMidi,
    count: EXPANDED_INSTRUMENTS.ukulele.fretCount
  }
}

function InstrumentHeader({ title, description }) {
  return (
    <div className="sl-expanded-header">
      <div>
        <div className="sl-expanded-eyebrow">
          INSTRUMENT WORKSPACE
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  )
}

function VolumeControl() {
  const [volume, setVolume] = useState(70)

  function updateVolume(value) {
    const next = Number(value)
    setVolume(next)

    const normalized = next / 100

    setExpandedInstrumentVolume(normalized)
    setInstrumentOutputVolume(normalized)
  }

  return (
    <div className="sl-expanded-volume">
      <label htmlFor="sl-expanded-volume">Volume</label>

      <input
        id="sl-expanded-volume"
        type="range"
        min="0"
        max="100"
        value={volume}
        onChange={event => updateVolume(event.target.value)}
      />

      <span>{volume}%</span>
    </div>
  )
}

function StringInstrument({ instrument }) {
  const config = instrumentStyles[instrument]
  const isBass = instrument === 'bass'

  const [showNotes, setShowNotes] = useState(true)
  const [activeNote, setActiveNote] = useState(null)

  async function playNote(midiNote, stringIndex, fret) {
    const key = `${stringIndex}-${fret}`

    setActiveNote(key)

    try {
      if (isBass) {
        await playBassNote(midiNote)
      } else {
        await playUkuleleNote(midiNote)
      }
    } catch (error) {
      console.error('Could not play note:', error)
    } finally {
      window.setTimeout(() => {
        setActiveNote(current => current === key ? null : current)
      }, 180)
    }
  }

  return (
    <>
      <div className="sl-expanded-toolbar">
        <span>
          {isBass
            ? '4 strings · Standard tuning E A D G'
            : '4 strings · Standard tuning G C E A'}
        </span>

        <button
          className={`sl-expanded-toggle ${showNotes ? 'active' : ''}`}
          onClick={() => setShowNotes(value => !value)}
        >
          {showNotes ? 'Hide note names' : 'Show note names'}
        </button>
      </div>

      <div className="sl-fretboard-wrap">
        <div className="sl-fretboard">
          {config.strings.map((openMidi, stringIndex) => (
            <div className="sl-fret-string" key={stringIndex}>
              <div className="sl-string-name">
                {midiToNoteName(openMidi)}
              </div>

              {Array.from(
                { length: config.count + 1 },
                (_, fret) => {
                  const midiNote = openMidi + fret
                  const noteName = midiToNoteName(midiNote)
                  const key = `${stringIndex}-${fret}`

                  return (
                    <button
                      key={fret}
                      className={[
                        'sl-fret',
                        activeNote === key ? 'playing' : '',
                        fret === 0 ? 'open' : ''
                      ].join(' ')}
                      onClick={() =>
                        playNote(midiNote, stringIndex, fret)
                      }
                      title={`${noteName}, fret ${fret}`}
                    >
                      {showNotes && (
                        <span>{noteName.replace(/\d+/, '')}</span>
                      )}

                      {fret === 0 && <small>Open</small>}
                    </button>
                  )
                }
              )}
            </div>
          ))}
        </div>

        <div className="sl-fret-numbers">
          <span>String</span>

          {Array.from(
            { length: config.count + 1 },
            (_, index) => (
              <span key={index}>{index}</span>
            )
          )}
        </div>
      </div>

      <p className="sl-expanded-hint">
        Select any fret to hear its note.
      </p>
    </>
  )
}

function DrumPads() {
  const [samples, setSamples] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadDrumKit() {
      try {
        const result = await getDrumKitSamples()

        if (!cancelled) {
          setSamples(Array.isArray(result) ? result : [])
          setLoading(false)
        }
      } catch (err) {
        console.error('Could not load acoustic drum sounds:', err)

        if (!cancelled) {
          setError('Acoustic drum sounds could not be loaded.')
          setLoading(false)
        }
      }
    }

    loadDrumKit()

    return () => {
      cancelled = true
    }
  }, [])

  async function hitPad(sample) {
    try {
      await playDrumKitSound(sample.id)
    } catch (err) {
      console.error('Could not play drum sound:', err)
      setError('This drum sound could not be played.')
    }
  }

  if (loading) {
    return (
      <div className="sl-expanded-message">
        Loading acoustic drum sounds...
      </div>
    )
  }

  if (error && samples.length === 0) {
    return (
      <div className="sl-expanded-message">
        {error}
      </div>
    )
  }

  if (samples.length === 0) {
    return (
      <div className="sl-expanded-message">
        No acoustic drum sounds are available.
      </div>
    )
  }

  return (
    <>
      <div className="sl-drum-pads">
        {samples.map((sample, index) => (
          <button
            key={sample.id}
            className="sl-drum-pad"
            onClick={() => hitPad(sample)}
          >
            <span className="sl-pad-number">
              {String(index + 1).padStart(2, '0')}
            </span>

            <strong>{sample.label}</strong>

            <span className="sl-pad-action">PLAY</span>
          </button>
        ))}
      </div>

      <p className="sl-expanded-hint">
        Play individual sounds from the acoustic drum kit.
      </p>

      {error && (
        <p className="sl-expanded-error">{error}</p>
      )}
    </>
  )
}

function DrumMachineWorkspace() {
  const [tracks, setTracks] = useState([])
  const [tempo, setTempo] = useState(100)
  const [playing, setPlaying] = useState(false)
  const [currentStep, setCurrentStep] = useState(-1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadDrumMachine() {
      try {
        const result = await getDrumMachineSamples()

        if (cancelled) return

        const available = result.samples.slice(0, 6)

        setTracks(
          available.map((sample, index) => ({
            id: `${index}-${sample}`,
            sample,
            steps: Array.from({ length: 16 }, (_, step) =>
              index === 0
                ? [0, 8].includes(step)
                : index === 1
                  ? [4, 12].includes(step)
                  : index === 2
                    ? step % 2 === 0
                    : false
            )
          }))
        )

        setLoading(false)
      } catch (err) {
        console.error(err)

        if (!cancelled) {
          setError('The drum machine sounds could not be loaded.')
          setLoading(false)
        }
      }
    }

    loadDrumMachine()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!playing || tracks.length === 0) return

    let step = 0
    const stepDuration = 60000 / tempo / 4

    const tick = () => {
      const current = step
      setCurrentStep(current)

      tracks.forEach(track => {
        if (track.steps[current]) {
          playDrumMachineSound(track.sample).catch(console.error)
        }
      })

      step = (step + 1) % 16
    }

    tick()

    const timer = window.setInterval(tick, stepDuration)

    return () => window.clearInterval(timer)
  }, [playing, tempo, tracks])

  function toggleStep(trackId, stepIndex) {
    setTracks(current =>
      current.map(track =>
        track.id === trackId
          ? {
              ...track,
              steps: track.steps.map((enabled, index) =>
                index === stepIndex ? !enabled : enabled
              )
            }
          : track
      )
    )
  }

  function stop() {
    setPlaying(false)
    setCurrentStep(-1)
    stopDrumMachine()
  }

  if (loading) {
    return (
      <div className="sl-expanded-message">
        Loading drum machine...
      </div>
    )
  }

  if (error) {
    return (
      <div className="sl-expanded-message">
        {error}
      </div>
    )
  }

  return (
    <>
      <div className="sl-sequencer-controls">
        <button
          className="sl-expanded-primary"
          onClick={() => setPlaying(value => !value)}
        >
          {playing ? 'Pause' : 'Play beat'}
        </button>

        <button
          className="sl-expanded-secondary"
          onClick={stop}
        >
          Stop
        </button>

        <label className="sl-tempo-control">
          Tempo

          <input
            type="number"
            min="40"
            max="240"
            value={tempo}
            onChange={event =>
              setTempo(
                Math.max(
                  40,
                  Math.min(240, Number(event.target.value) || 100)
                )
              )
            }
          />

          <span>BPM</span>
        </label>
      </div>

      <div className="sl-sequencer">
        <div className="sl-sequencer-row sl-sequencer-heading">
          <div>Sound</div>

          {Array.from({ length: 16 }, (_, index) => (
            <span key={index}>{index + 1}</span>
          ))}
        </div>

        {tracks.map(track => (
          <div className="sl-sequencer-row" key={track.id}>
            <div className="sl-track-name">
              {track.sample.replace(/[-_]/g, ' ')}
            </div>

            {track.steps.map((enabled, index) => (
              <button
                key={index}
                className={[
                  'sl-step',
                  enabled ? 'enabled' : '',
                  currentStep === index ? 'current' : '',
                  index % 4 === 0 ? 'beat-start' : ''
                ].join(' ')}
                onClick={() => toggleStep(track.id, index)}
                aria-label={`Toggle step ${index + 1} for ${track.sample}`}
              />
            ))}
          </div>
        ))}
      </div>

      <p className="sl-expanded-hint">
        Select steps to build your pattern, then press Play beat.
      </p>
    </>
  )
}

function OrganKeyboard() {
  const [activeKey, setActiveKey] = useState(null)

  const startMidi = EXPANDED_INSTRUMENTS.organ.startMidi
  const keyCount = EXPANDED_INSTRUMENTS.organ.keyCount

  const keys = useMemo(
    () =>
      Array.from({ length: keyCount }, (_, index) => {
        const midi = startMidi + index

        return {
          midi,
          note: midiToNoteName(midi),
          black: [1, 3, 6, 8, 10].includes(midi % 12)
        }
      }),
    [startMidi, keyCount]
  )

  const whiteKeys = keys.filter(key => !key.black)
  const blackKeys = keys.filter(key => key.black)

  async function playKey(key) {
    setActiveKey(key.midi)

    try {
      await playOrganNote(key.midi)
    } catch (error) {
      console.error('Could not play organ note:', error)
    } finally {
      window.setTimeout(() => {
        setActiveKey(current =>
          current === key.midi ? null : current
        )
      }, 180)
    }
  }

  function getBlackKeyPosition(key) {
    const keyIndex = keys.findIndex(
      item => item.midi === key.midi
    )

    const whiteKeysBefore = keys
      .slice(0, keyIndex)
      .filter(item => !item.black).length

    const whiteKeyWidth = 100 / whiteKeys.length

    return `${whiteKeysBefore * whiteKeyWidth - whiteKeyWidth * 0.22}%`
  }

  return (
    <div className="sl-organ-keyboard">
      {whiteKeys.map(key => (
        <button
          key={key.midi}
          type="button"
          className={[
            'sl-organ-key',
            'white',
            activeKey === key.midi ? 'playing' : ''
          ].join(' ')}
          onClick={() => playKey(key)}
          title={key.note}
          aria-label={key.note}
        >
          <span>{key.note}</span>
        </button>
      ))}

      {blackKeys.map(key => (
        <button
          key={key.midi}
          type="button"
          className={[
            'sl-organ-key',
            'black',
            activeKey === key.midi ? 'playing' : ''
          ].join(' ')}
          style={{ left: getBlackKeyPosition(key) }}
          onClick={() => playKey(key)}
          title={key.note}
          aria-label={key.note}
        />
      ))}
    </div>
  )
}

export default function ExpandedInstrumentWorkspace({ instrument }) {
  const info = PAGE_INFO[instrument]

  if (!info) {
    return (
      <div className="sl-expanded-message">
        Instrument workspace not found.
      </div>
    )
  }

  return (
    <main className="sl-expanded-workspace">
      <InstrumentHeader
        title={info.title}
        description={info.description}
      />

      <section className="sl-expanded-panel">
        {instrument === 'bass' && (
          <StringInstrument instrument="bass" />
        )}

        {instrument === 'ukulele' && (
          <StringInstrument instrument="ukulele" />
        )}

        {instrument === 'drums' && <DrumPads />}

        {instrument === 'drum-machine' && (
          <DrumMachineWorkspace />
        )}

        {instrument === 'organ' && <OrganKeyboard />}
      </section>

      <VolumeControl />
    </main>
  )
}
