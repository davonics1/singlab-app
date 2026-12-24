
const SCALE_TYPES = [
  {
    id: 'major',
    name: 'Major',
    description: 'A bright, familiar sound.',
    intervals: [0, 2, 4, 5, 7, 9, 11]
  },
  {
    id: 'natural-minor',
    name: 'Natural Minor',
    description: 'A darker, more reflective sound.',
    intervals: [0, 2, 3, 5, 7, 8, 10]
  },
  {
    id: 'harmonic-minor',
    name: 'Harmonic Minor',
    description: 'A dramatic minor sound.',
    intervals: [0, 2, 3, 5, 7, 8, 11]
  },
  {
    id: 'melodic-minor',
    name: 'Melodic Minor',
    description: 'A minor scale with a raised sixth and seventh.',
    intervals: [0, 2, 3, 5, 7, 9, 11]
  },
  {
    id: 'major-pentatonic',
    name: 'Major Pentatonic',
    description: 'A simple five-note scale used in many melodies.',
    intervals: [0, 2, 4, 7, 9]
  },
  {
    id: 'minor-pentatonic',
    name: 'Minor Pentatonic',
    description: 'A popular five-note scale used in many styles.',
    intervals: [0, 3, 5, 7, 10]
  },
  {
    id: 'blues',
    name: 'Blues',
    description: 'A five-note pentatonic scale with an added blues note.',
    intervals: [0, 3, 5, 6, 7, 10]
  },
  {
    id: 'chromatic',
    name: 'Chromatic',
    description: 'All twelve notes within an octave.',
    intervals: Array.from({ length: 12 }, (_, index) => index)
  }
]

const SHARP_NOTES = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B'
]

const FLAT_NOTES = [
  'C', 'Db', 'D', 'Eb', 'E', 'F',
  'Gb', 'G', 'Ab', 'A', 'Bb', 'B'
]

export function getScaleTypes() {
  return SCALE_TYPES
}

export function getScaleNotes(rootNote, scaleType, preferFlats = false) {
  const rootIndex = SHARP_NOTES.indexOf(rootNote)

  if (rootIndex === -1) return []

  const scale = SCALE_TYPES.find(item => item.id === scaleType)

  if (!scale) return []

  const noteNames = preferFlats ? FLAT_NOTES : SHARP_NOTES

  return scale.intervals.map(interval => ({
    name: noteNames[(rootIndex + interval) % 12],
    semitones: interval,
    noteIndex: (rootIndex + interval) % 12
  }))
}

export function getScaleMidiNotes(rootNote, octave, scaleType) {
  const rootIndex = SHARP_NOTES.indexOf(rootNote)

  if (
    rootIndex === -1 ||
    !Number.isInteger(octave) ||
    octave < 0 ||
    octave > 8
  ) {
    return []
  }

  const scale = SCALE_TYPES.find(item => item.id === scaleType)

  if (!scale) return []

  const rootMidi = 12 * (octave + 1) + rootIndex

  return scale.intervals.map(interval => ({
    midi: rootMidi + interval,
    note: SHARP_NOTES[(rootIndex + interval) % 12],
    octave: octave + Math.floor((rootIndex + interval) / 12)
  }))
}
