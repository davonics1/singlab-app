
import { useState } from 'react'
import { playInstrumentNote } from '../../audio/audioEngine'
import './ReferenceLibrary.css'

const NOTE_NAMES = [
  'C', 'C♯', 'D', 'D♯', 'E', 'F',
  'F♯', 'G', 'G♯', 'A', 'A♯', 'B'
]

const SECTIONS = [
  { id: 'notes', label: 'Notes' },
  { id: 'chords', label: 'Chords' },
  { id: 'intervals', label: 'Intervals' },
  { id: 'scales', label: 'Scales' },
  { id: 'terms', label: 'Musical Terms' }
]

const CHORDS = [
  {
    name: 'Major',
    symbol: 'maj',
    description: 'A bright, stable and uplifting chord.',
    intervals: [0, 4, 7],
    formula: '1 – 3 – 5'
  },
  {
    name: 'Minor',
    symbol: 'm',
    description: 'A darker, softer and more reflective chord.',
    intervals: [0, 3, 7],
    formula: '1 – ♭3 – 5'
  },
  {
    name: 'Diminished',
    symbol: 'dim',
    description: 'A tense chord that creates a strong pull towards resolution.',
    intervals: [0, 3, 6],
    formula: '1 – ♭3 – ♭5'
  },
  {
    name: 'Augmented',
    symbol: 'aug',
    description: 'A distinctive chord with a raised fifth.',
    intervals: [0, 4, 8],
    formula: '1 – 3 – ♯5'
  },
  {
    name: 'Major 7th',
    symbol: 'maj7',
    description: 'A major chord with an added major seventh.',
    intervals: [0, 4, 7, 11],
    formula: '1 – 3 – 5 – 7'
  },
  {
    name: 'Minor 7th',
    symbol: 'm7',
    description: 'A minor chord with an added minor seventh.',
    intervals: [0, 3, 7, 10],
    formula: '1 – ♭3 – 5 – ♭7'
  },
  {
    name: 'Dominant 7th',
    symbol: '7',
    description: 'A major chord with a minor seventh, often used to create tension.',
    intervals: [0, 4, 7, 10],
    formula: '1 – 3 – 5 – ♭7'
  },
  {
    name: 'Suspended 2nd',
    symbol: 'sus2',
    description: 'Replaces the third with the second.',
    intervals: [0, 2, 7],
    formula: '1 – 2 – 5'
  },
  {
    name: 'Suspended 4th',
    symbol: 'sus4',
    description: 'Replaces the third with the fourth.',
    intervals: [0, 5, 7],
    formula: '1 – 4 – 5'
  }
]

const INTERVALS = [
  { name: 'Perfect Unison', short: 'P1', semitones: 0, description: 'The same note played twice.' },
  { name: 'Minor 2nd', short: 'm2', semitones: 1, description: 'The smallest common interval in Western music.' },
  { name: 'Major 2nd', short: 'M2', semitones: 2, description: 'A distance of two semitones.' },
  { name: 'Minor 3rd', short: 'm3', semitones: 3, description: 'Commonly heard in minor chords.' },
  { name: 'Major 3rd', short: 'M3', semitones: 4, description: 'The interval that gives a major chord its character.' },
  { name: 'Perfect 4th', short: 'P4', semitones: 5, description: 'A stable interval often heard in melodies.' },
  { name: 'Tritone', short: 'TT', semitones: 6, description: 'A tense interval spanning three whole tones.' },
  { name: 'Perfect 5th', short: 'P5', semitones: 7, description: 'A strong and stable musical interval.' },
  { name: 'Minor 6th', short: 'm6', semitones: 8, description: 'A distance of eight semitones.' },
  { name: 'Major 6th', short: 'M6', semitones: 9, description: 'A broad interval commonly used in melodies.' },
  { name: 'Minor 7th', short: 'm7', semitones: 10, description: 'Common in dominant and minor seventh chords.' },
  { name: 'Major 7th', short: 'M7', semitones: 11, description: 'A close, expressive interval just below an octave.' },
  { name: 'Perfect Octave', short: 'P8', semitones: 12, description: 'The same note name at a higher pitch.' }
]

const SCALES = [
  {
    name: 'Major',
    description: 'A familiar, bright scale used in countless songs.',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    formula: 'W – W – H – W – W – W – H'
  },
  {
    name: 'Natural Minor',
    description: 'A common minor scale with a darker musical character.',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    formula: 'W – H – W – W – H – W – W'
  },
  {
    name: 'Major Pentatonic',
    description: 'A five-note scale frequently used in melodies.',
    intervals: [0, 2, 4, 7, 9],
    formula: '1 – 2 – 3 – 5 – 6'
  },
  {
    name: 'Minor Pentatonic',
    description: 'A versatile five-note scale used in many musical styles.',
    intervals: [0, 3, 5, 7, 10],
    formula: '1 – ♭3 – 4 – 5 – ♭7'
  },
  {
    name: 'Harmonic Minor',
    description: 'A minor scale with a raised seventh note.',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    formula: '1 – 2 – ♭3 – 4 – 5 – ♭6 – 7'
  },
  {
    name: 'Melodic Minor',
    description: 'A minor scale with a raised sixth and seventh.',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    formula: '1 – 2 – ♭3 – 4 – 5 – 6 – 7'
  },
  {
    name: 'Blues',
    description: 'A scale with a distinctive sound used in blues and related styles.',
    intervals: [0, 3, 5, 6, 7, 10],
    formula: '1 – ♭3 – 4 – ♭5 – 5 – ♭7'
  }
]

const TERMS = [
  { name: 'Tempo', category: 'Timing', description: 'The speed of a piece of music, usually measured in beats per minute (BPM).' },
  { name: 'Beat', category: 'Timing', description: 'The regular pulse that you feel in music.' },
  { name: 'Rhythm', category: 'Timing', description: 'The pattern of sounds and silences arranged over time.' },
  { name: 'Melody', category: 'Composition', description: 'A sequence of musical notes that forms a recognisable musical line.' },
  { name: 'Harmony', category: 'Composition', description: 'The combination of different notes played or sung together.' },
  { name: 'Chord', category: 'Harmony', description: 'Two or more different notes sounding together.' },
  { name: 'Key', category: 'Music Theory', description: 'The tonal centre around which a piece of music is organised.' },
  { name: 'Scale', category: 'Music Theory', description: 'A sequence of notes arranged in ascending or descending pitch order.' },
  { name: 'Interval', category: 'Music Theory', description: 'The distance in pitch between two notes.' },
  { name: 'Octave', category: 'Music Theory', description: 'The interval between one note and another with double or half its frequency.' },
  { name: 'Pitch', category: 'Sound', description: 'How high or low a musical sound is.' },
  { name: 'Timbre', category: 'Sound', description: 'The quality or character that makes one instrument sound different from another.' },
  { name: 'Dynamics', category: 'Expression', description: 'How loud or soft music is performed.' },
  { name: 'Legato', category: 'Expression', description: 'Playing or singing notes smoothly and connected.' },
  { name: 'Staccato', category: 'Expression', description: 'Playing or singing notes short and detached.' },
  { name: 'Crescendo', category: 'Expression', description: 'A gradual increase in loudness.' },
  { name: 'Decrescendo', category: 'Expression', description: 'A gradual decrease in loudness.' },
  { name: 'Arpeggio', category: 'Technique', description: 'The notes of a chord played one after another instead of simultaneously.' },
  { name: 'Transpose', category: 'Technique', description: 'Moving music from one key to another.' },
  { name: 'A Cappella', category: 'Performance', description: 'Singing without instrumental accompaniment.' }
]

function getNotes(root, intervals) {
  const rootIndex = NOTE_NAMES.indexOf(root)

  return intervals.map(interval => NOTE_NAMES[(rootIndex + interval) % 12])
}

function playNote(note) {
  try {
    playInstrumentNote(note, 'piano')
  } catch (error) {
    console.error('Unable to play note:', error)
  }
}

function playSequence(notes) {
  notes.forEach((note, index) => {
    window.setTimeout(() => playNote(note), index * 450)
  })
}

export default function ReferenceLibrary() {
  const [activeSection, setActiveSection] = useState('notes')
  const [rootNote, setRootNote] = useState('C')
  const [search, setSearch] = useState('')

  const query = search.trim().toLowerCase()

  const filteredChords = CHORDS.filter(item =>
    `${item.name} ${item.description} ${item.formula}`.toLowerCase().includes(query)
  )

  const filteredIntervals = INTERVALS.filter(item =>
    `${item.name} ${item.short} ${item.description}`.toLowerCase().includes(query)
  )

  const filteredScales = SCALES.filter(item =>
    `${item.name} ${item.description} ${item.formula}`.toLowerCase().includes(query)
  )

  const filteredTerms = TERMS.filter(item =>
    `${item.name} ${item.category} ${item.description}`.toLowerCase().includes(query)
  )

  const rootIndex = NOTE_NAMES.indexOf(rootNote)

  return (
    <div className="sl-reference">
      <div className="sl-reference-intro">
        <div>
          <span className="sl-reference-kicker">YOUR MUSIC COMPANION</span>
          <h2>Understand the building blocks of music.</h2>
          <p>
            Explore notes, chords, intervals, scales and essential musical
            terms. Learn what they mean and how they fit together.
          </p>
        </div>
      </div>

      <div className="sl-reference-toolbar">
        <div className="sl-reference-tabs">
          {SECTIONS.map(section => (
            <button
              key={section.id}
              className={`sl-reference-tab ${activeSection === section.id ? 'active' : ''}`}
              onClick={() => {
                setActiveSection(section.id)
                setSearch('')
              }}
            >
              {section.label}
            </button>
          ))}
        </div>

        <div className="sl-reference-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder={`Search ${SECTIONS.find(section => section.id === activeSection)?.label.toLowerCase()}...`}
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search reference library"
          />
          {search && (
            <button onClick={() => setSearch('')} aria-label="Clear search">
              ×
            </button>
          )}
        </div>
      </div>

      {(activeSection === 'chords' || activeSection === 'scales') && (
        <div className="sl-reference-root">
          <div>
            <span className="sl-reference-kicker">EXPLORE IN A KEY</span>
            <p>Choose a starting note to see how the music is built.</p>
          </div>

          <select
            value={rootNote}
            onChange={event => setRootNote(event.target.value)}
            aria-label="Choose root note"
          >
            {NOTE_NAMES.map(note => (
              <option key={note} value={note}>{note}</option>
            ))}
          </select>
        </div>
      )}

      {activeSection === 'notes' && (
        <section className="sl-reference-content">
          <div className="sl-reference-section-heading">
            <div>
              <span className="sl-reference-kicker">THE 12 MUSICAL NOTES</span>
              <h3>Meet the notes</h3>
              <p>Explore the twelve pitch names used in Western music.</p>
            </div>
          </div>

          <div className="sl-reference-note-grid">
            {NOTE_NAMES.map((note, index) => (
              <button
                className="sl-reference-note"
                key={note}
                onClick={() => playNote(note)}
                title={`Play ${note}`}
              >
                <strong>{note}</strong>
                <span>{index + 1} / 12</span>
                <span className="sl-reference-play">▶ Play</span>
              </button>
            ))}
          </div>

          <div className="sl-reference-info">
            <h4>What are sharps and flats?</h4>
            <p>
              A sharp (♯) raises a note by one semitone. A flat (♭) lowers
              a note by one semitone. For example, C♯ and D♭ refer to the
              same pitch in equal temperament, although their musical
              spelling depends on the context.
            </p>
          </div>
        </section>
      )}

      {activeSection === 'chords' && (
        <section className="sl-reference-content">
          <div className="sl-reference-section-heading">
            <div>
              <span className="sl-reference-kicker">CHORD TYPES</span>
              <h3>Explore chords</h3>
              <p>Choose a chord to discover its notes and musical formula.</p>
            </div>
          </div>

          <div className="sl-reference-card-grid">
            {filteredChords.map(chord => {
              const notes = getNotes(rootNote, chord.intervals)

              return (
                <article className="sl-reference-card" key={chord.name}>
                  <div className="sl-reference-card-top">
                    <div>
                      <h4>{rootNote} {chord.symbol}</h4>
                      <span>{chord.name}</span>
                    </div>
                    <span className="sl-reference-card-icon">♫</span>
                  </div>

                  <p>{chord.description}</p>

                  <div className="sl-reference-formula">
                    <span>FORMULA</span>
                    <strong>{chord.formula}</strong>
                  </div>

                  <div className="sl-reference-notes">
                    {notes.map((note, index) => (
                      <span key={`${note}-${index}`}>{note}</span>
                    ))}
                  </div>

                  <button
                    className="sl-reference-play-button"
                    onClick={() => playSequence(notes)}
                  >
                    ▶ Hear notes
                  </button>
                </article>
              )
            })}
          </div>

          {filteredChords.length === 0 && (
            <p className="sl-reference-empty">No matching chords found.</p>
          )}
        </section>
      )}

      {activeSection === 'intervals' && (
        <section className="sl-reference-content">
          <div className="sl-reference-section-heading">
            <div>
              <span className="sl-reference-kicker">DISTANCE BETWEEN NOTES</span>
              <h3>Explore intervals</h3>
              <p>Understand how far apart two musical notes are.</p>
            </div>
          </div>

          <div className="sl-reference-interval-list">
            {filteredIntervals.map(interval => {
              const targetNote = NOTE_NAMES[(rootIndex + interval.semitones) % 12]

              return (
                <article className="sl-reference-interval" key={interval.short}>
                  <div className="sl-reference-interval-name">
                    <strong>{interval.name}</strong>
                    <span>{interval.short}</span>
                  </div>

                  <div className="sl-reference-interval-detail">
                    <span>{interval.semitones} semitone{interval.semitones === 1 ? '' : 's'}</span>
                    <p>{interval.description}</p>
                  </div>

                  <div className="sl-reference-interval-notes">
                    <span>{rootNote}</span>
                    <span>→</span>
                    <span>{targetNote}</span>
                  </div>

                  <button
                    className="sl-reference-icon-button"
                    onClick={() => playSequence([rootNote, targetNote])}
                    aria-label={`Hear ${interval.name}`}
                    title={`Hear ${interval.name}`}
                  >
                    ▶
                  </button>
                </article>
              )
            })}
          </div>

          {filteredIntervals.length === 0 && (
            <p className="sl-reference-empty">No matching intervals found.</p>
          )}
        </section>
      )}

      {activeSection === 'scales' && (
        <section className="sl-reference-content">
          <div className="sl-reference-section-heading">
            <div>
              <span className="sl-reference-kicker">SCALE FAMILIES</span>
              <h3>Explore scales</h3>
              <p>Discover the notes and patterns that give scales their sound.</p>
            </div>
          </div>

          <div className="sl-reference-card-grid">
            {filteredScales.map(scale => {
              const notes = getNotes(rootNote, scale.intervals)

              return (
                <article className="sl-reference-card" key={scale.name}>
                  <div className="sl-reference-card-top">
                    <div>
                      <h4>{rootNote} {scale.name}</h4>
                      <span>{scale.intervals.length} notes</span>
                    </div>
                    <span className="sl-reference-card-icon">♬</span>
                  </div>

                  <p>{scale.description}</p>

                  <div className="sl-reference-formula">
                    <span>FORMULA</span>
                    <strong>{scale.formula}</strong>
                  </div>

                  <div className="sl-reference-notes">
                    {notes.map((note, index) => (
                      <span key={`${note}-${index}`}>{note}</span>
                    ))}
                  </div>

                  <button
                    className="sl-reference-play-button"
                    onClick={() => playSequence([...notes, notes[0]])}
                  >
                    ▶ Hear scale
                  </button>
                </article>
              )
            })}
          </div>

          {filteredScales.length === 0 && (
            <p className="sl-reference-empty">No matching scales found.</p>
          )}
        </section>
      )}

      {activeSection === 'terms' && (
        <section className="sl-reference-content">
          <div className="sl-reference-section-heading">
            <div>
              <span className="sl-reference-kicker">MUSICAL VOCABULARY</span>
              <h3>Know your musical terms</h3>
              <p>Simple explanations of words you'll encounter in music.</p>
            </div>
          </div>

          <div className="sl-reference-term-grid">
            {filteredTerms.map(term => (
              <article className="sl-reference-term" key={term.name}>
                <span>{term.category}</span>
                <h4>{term.name}</h4>
                <p>{term.description}</p>
              </article>
            ))}
          </div>

          {filteredTerms.length === 0 && (
            <p className="sl-reference-empty">No matching terms found.</p>
          )}
        </section>
      )}

      <div className="sl-reference-footer">
        <span> SINGLAB REFERENCE LIBRARY </span>
        <p>Learn a little. Practise a little. Make more music.</p>
      </div>
    </div>
  )
}
