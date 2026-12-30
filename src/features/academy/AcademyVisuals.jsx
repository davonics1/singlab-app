import { NOTE_NAMES } from '../instruments/instrumentData'
import { PianoDiagram, GuitarDiagram } from '../instruments/InstrumentComponents'
import { DRUM_PADS } from '../instruments/drum-kit/drumKitSounds'
import '../instruments/ChordLibrary.css'

function noteLabel(midi) {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
}

function PianoKeyboardVisual({ visual, onPlayPitched }) {
  const startMidi = visual.startMidi ?? 60
  const endMidi = visual.endMidi ?? startMidi + 12
  const highlighted = new Set(visual.highlightMidis || [])
  const whitePitchClasses = new Set([0, 2, 4, 5, 7, 9, 11])
  const notes = []
  for (let midi = startMidi; midi <= endMidi; midi += 1) notes.push(midi)
  const whiteNotes = notes.filter(midi => whitePitchClasses.has(midi % 12))
  const whiteIndexByMidi = new Map(whiteNotes.map((midi, index) => [midi, index]))

  return (
    <div
      className="sl-academy-keyboard"
      style={{ '--white-count': whiteNotes.length }}
      role="group"
      aria-label="Interactive piano keyboard"
    >
      {whiteNotes.map(midi => (
        <button
          type="button"
          key={midi}
          className={`sl-academy-key sl-academy-key--white ${highlighted.has(midi) ? 'is-highlighted' : ''}`}
          onClick={() => onPlayPitched(midi, 'piano')}
          aria-label={`Play ${noteLabel(midi)}`}
          title={noteLabel(midi)}
        >
          <span>{noteLabel(midi)}</span>
        </button>
      ))}
      {notes
        .filter(midi => !whitePitchClasses.has(midi % 12))
        .map(midi => {
          const previousWhiteIndex = whiteIndexByMidi.get(midi - 1)
          const left = ((previousWhiteIndex + 1) / whiteNotes.length) * 100
          return (
            <button
              type="button"
              key={midi}
              className={`sl-academy-key sl-academy-key--black ${highlighted.has(midi) ? 'is-highlighted' : ''}`}
              style={{ left: `${left}%` }}
              onClick={() => onPlayPitched(midi, 'piano')}
              aria-label={`Play ${noteLabel(midi)}`}
              title={noteLabel(midi)}
            >
              {highlighted.has(midi) && <span>{NOTE_NAMES[midi % 12]}</span>}
            </button>
          )
        })}
    </div>
  )
}

function ChordVisual({ visual }) {
  if (visual.type === 'piano-chord') {
    return <PianoDiagram root={visual.root ?? 0} intervals={visual.intervals || [0, 4, 7]} />
  }
  return <GuitarDiagram root={visual.root ?? 0} intervals={visual.intervals || [0, 4, 7]} />
}

function FretboardVisual({ visual, onPlayPitched }) {
  const strings = visual.strings || []
  const frets = visual.frets || Array.from({ length: 13 }, (_, index) => index)
  const highlighted = new Set(
    (visual.highlights || []).map(item => `${item.string}:${item.fret}`)
  )

  return (
    <div className="sl-academy-fretboard-scroll">
      <div
        className="sl-academy-fretboard"
        style={{ minWidth: `${frets.length * 46 + 58}px` }}
        role="group"
        aria-label="Interactive fretboard"
      >
        <div className="sl-academy-fret-row sl-academy-fret-row--head">
          <span className="sl-academy-string-label">String</span>
          {frets.map(fret => (
            <span key={fret} className="sl-academy-fret-number">
              {fret === 0 ? 'Open' : fret}
            </span>
          ))}
        </div>
        {strings.map((string, stringIndex) => (
          <div className="sl-academy-fret-row" key={`${string.name}-${string.openMidi}`}>
            <span className="sl-academy-string-label">
              {string.name}
              <small>{noteLabel(string.openMidi)}</small>
            </span>
            {frets.map(fret => {
              const midi = string.openMidi + fret
              const active = highlighted.has(`${stringIndex}:${fret}`)
              return (
                <button
                  type="button"
                  key={fret}
                  className={`sl-academy-fret ${active ? 'is-highlighted' : ''} ${fret === 0 ? 'is-open' : ''}`}
                  onClick={() => onPlayPitched(midi, visual.instrument || 'guitar')}
                  aria-label={`Play ${noteLabel(midi)}, ${string.name} string, fret ${fret}`}
                  title={`${noteLabel(midi)} · ${string.name} string · fret ${fret}`}
                >
                  {active ? noteLabel(midi) : fret === 0 ? '○' : ''}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function TabVisual({ visual, onPlayPitched }) {
  const strings = visual.strings || []
  const steps = visual.steps || 16
  const eventByPosition = new Map(
    (visual.events || []).map(event => [`${event.string}:${event.step}`, event.fret])
  )

  return (
    <div className="sl-academy-tab-scroll">
      <div
        className="sl-academy-tab"
        style={{ minWidth: `${steps * 34 + 42}px` }}
        role="group"
        aria-label="Interactive tab diagram"
      >
        <div className="sl-academy-tab-row sl-academy-tab-row--head">
          <span>{visual.instrument === 'bass' ? 'Bass' : 'Guitar'} tab</span>
          {Array.from({ length: steps }, (_, index) => (
            <span key={index}>{index + 1}</span>
          ))}
        </div>
        {strings.map((string, stringIndex) => (
          <div className="sl-academy-tab-row" key={`${string.name}-${string.openMidi}`}>
            <span className="sl-academy-tab-string">{string.name}</span>
            {Array.from({ length: steps }, (_, step) => {
              const fret = eventByPosition.get(`${stringIndex}:${step}`)
              if (fret === undefined) {
                return <span key={step} className="sl-academy-tab-empty">—</span>
              }
              return (
                <button
                  type="button"
                  key={step}
                  className="sl-academy-tab-note"
                  onClick={() =>
                    onPlayPitched(string.openMidi + fret, visual.instrument || 'guitar')
                  }
                  aria-label={`Play ${string.name} string, fret ${fret}, step ${step + 1}`}
                  title={`${noteLabel(string.openMidi + fret)} · ${string.name} string · fret ${fret}`}
                >
                  {fret}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <p className="sl-academy-tab-help">
        Numbers show where to place a finger. Tap a number to hear that note.
      </p>
    </div>
  )
}

const DRUM_LAYOUT_ORDER = [
  'crash',
  'highTom',
  'midTom',
  'floorTom',
  'openHat',
  'closedHat',
  'snare',
  'kick',
  'ride'
]

function DrumKitVisual({ visual, onPlayPad, activePadId }) {
  const highlighted = new Set(visual.highlights || [])
  const padsById = new Map(DRUM_PADS.map(pad => [pad.id, pad]))
  const orderedPads = DRUM_LAYOUT_ORDER.map(id => padsById.get(id)).filter(Boolean)

  return (
    <div className="sl-academy-drumkit" role="group" aria-label="Interactive drum kit pads">
      {orderedPads.map(pad => (
        <button
          type="button"
          key={pad.id}
          className={`sl-academy-drum-pad sl-academy-drum-pad--${pad.id} ${
            highlighted.has(pad.id) ? 'is-highlighted' : ''
          } ${activePadId === pad.id ? 'is-active' : ''}`}
          onClick={() => onPlayPad(pad.id, 0.9)}
          aria-label={`Play ${pad.name}`}
          title={`${pad.name} · keyboard ${pad.key}`}
        >
          <span>{pad.name}</span>
          <small>{pad.key}</small>
        </button>
      ))}
    </div>
  )
}

function RhythmGridVisual({ visual, lesson, onPlayPitched, onPlayPad, activeStep }) {
  const rows = visual.rows || []
  const steps = visual.steps || rows[0]?.steps?.length || 16

  const playCell = row => {
    if (row.padId) onPlayPad(row.padId, row.velocity || 0.8)
    else if (Number.isFinite(row.note)) {
      onPlayPitched(row.note, row.instrument || lesson.demo?.instrument || 'piano')
    }
  }

  return (
    <div className="sl-academy-rhythm-scroll">
      <div
        className="sl-academy-rhythm"
        style={{ minWidth: `${steps * 34 + 92}px` }}
        role="group"
        aria-label="Visual rhythm pattern"
      >
        <div className="sl-academy-rhythm-row sl-academy-rhythm-row--head">
          <span>Sound</span>
          {Array.from({ length: steps }, (_, index) => (
            <span key={index} className={index % 4 === 0 ? 'is-beat' : ''}>
              {index % 4 === 0 ? index / 4 + 1 : ''}
            </span>
          ))}
        </div>
        {rows.map(row => (
          <div className="sl-academy-rhythm-row" key={row.id || row.label}>
            <span className="sl-academy-rhythm-label">{row.label}</span>
            {Array.from({ length: steps }, (_, step) => {
              const active = Boolean(row.steps?.[step])
              return active ? (
                <button
                  type="button"
                  key={step}
                  className={`sl-academy-rhythm-cell is-on ${activeStep === step ? 'is-current' : ''}`}
                  onClick={() => playCell(row)}
                  aria-label={`Play ${row.label} at step ${step + 1}`}
                >
                  ●
                </button>
              ) : (
                <span
                  key={step}
                  className={`sl-academy-rhythm-cell ${activeStep === step ? 'is-current' : ''} ${step % 4 === 0 ? 'is-beat-start' : ''}`}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function ServiceFlowVisual({ visual }) {
  const steps = visual.steps || []

  return (
    <ol className="sl-academy-service-flow" aria-label="Order of a typical church service">
      {steps.map((step, index) => (
        <li key={step.label} className="sl-academy-service-step">
          <span className="sl-academy-service-step-number" aria-hidden="true">
            {index + 1}
          </span>
          <div>
            <strong>{step.label}</strong>
            <p>{step.detail}</p>
            {step.musicRole && (
              <small>
                <span className="sl-academy-service-role-label">Music: </span>
                {step.musicRole}
              </small>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

const VISUAL_TITLES = {
  'piano-keyboard': 'Interactive keyboard',
  'piano-chord': 'Piano chord diagram',
  'guitar-chord': 'Guitar chord diagram',
  fretboard: 'Interactive fretboard',
  tab: 'Tab map',
  'drum-kit': 'Drum kit map',
  'rhythm-grid': 'Rhythm pattern',
  'service-flow': 'A typical service flow'
}

export function LessonVisual({
  lesson,
  onPlayPitched,
  onPlayPad,
  activeStep = null,
  activePadId = null
}) {
  const visual = lesson.visual || {}
  const title = VISUAL_TITLES[visual.type] || 'Interactive diagram'

  return (
    <div className="sl-academy-visual-card">
      <div className="sl-academy-visual-head">
        <span className="sl-academy-section-kicker">EXPLORE</span>
        <h3>{title}</h3>
      </div>

      {visual.type === 'piano-keyboard' && (
        <PianoKeyboardVisual visual={visual} onPlayPitched={onPlayPitched} />
      )}
      {(visual.type === 'piano-chord' || visual.type === 'guitar-chord') && (
        <ChordVisual visual={visual} />
      )}
      {visual.type === 'fretboard' && (
        <FretboardVisual visual={visual} onPlayPitched={onPlayPitched} />
      )}
      {visual.type === 'tab' && (
        <TabVisual visual={visual} onPlayPitched={onPlayPitched} />
      )}
      {visual.type === 'drum-kit' && (
        <DrumKitVisual visual={visual} onPlayPad={onPlayPad} activePadId={activePadId} />
      )}
      {visual.type === 'service-flow' && (
        <ServiceFlowVisual visual={visual} />
      )}
      {visual.type === 'rhythm-grid' && (
        <RhythmGridVisual
          visual={visual}
          lesson={lesson}
          onPlayPitched={onPlayPitched}
          onPlayPad={onPlayPad}
          activeStep={activeStep}
        />
      )}

      {visual.caption && <p className="sl-academy-visual-caption">{visual.caption}</p>}
    </div>
  )
}
