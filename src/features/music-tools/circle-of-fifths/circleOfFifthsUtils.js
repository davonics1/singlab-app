
const CIRCLE_OF_FIFTHS = [
  {
    key: 'C',
    major: 'C Major',
    minor: 'A Minor',
    relativeMinor: 'A',
    relativeMajor: 'C',
    position: 0
  },
  {
    key: 'G',
    major: 'G Major',
    minor: 'E Minor',
    relativeMinor: 'E',
    relativeMajor: 'G',
    position: 1
  },
  {
    key: 'D',
    major: 'D Major',
    minor: 'B Minor',
    relativeMinor: 'B',
    relativeMajor: 'D',
    position: 2
  },
  {
    key: 'A',
    major: 'A Major',
    minor: 'F# Minor',
    relativeMinor: 'F#',
    relativeMajor: 'A',
    position: 3
  },
  {
    key: 'E',
    major: 'E Major',
    minor: 'C# Minor',
    relativeMinor: 'C#',
    relativeMajor: 'E',
    position: 4
  },
  {
    key: 'B',
    major: 'B Major',
    minor: 'G# Minor',
    relativeMinor: 'G#',
    relativeMajor: 'B',
    position: 5
  },
  {
    key: 'F#',
    major: 'F# Major',
    minor: 'D# Minor',
    relativeMinor: 'D#',
    relativeMajor: 'F#',
    position: 6
  },
  {
    key: 'Db',
    major: 'Db Major',
    minor: 'Bb Minor',
    relativeMinor: 'Bb',
    relativeMajor: 'Db',
    position: 7
  },
  {
    key: 'Ab',
    major: 'Ab Major',
    minor: 'F Minor',
    relativeMinor: 'F',
    relativeMajor: 'Ab',
    position: 8
  },
  {
    key: 'Eb',
    major: 'Eb Major',
    minor: 'C Minor',
    relativeMinor: 'C',
    relativeMajor: 'Eb',
    position: 9
  },
  {
    key: 'Bb',
    major: 'Bb Major',
    minor: 'G Minor',
    relativeMinor: 'G',
    relativeMajor: 'Bb',
    position: 10
  },
  {
    key: 'F',
    major: 'F Major',
    minor: 'D Minor',
    relativeMinor: 'D',
    relativeMajor: 'F',
    position: 11
  }
]

const CHROMATIC_NOTES = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B'
]

const MAJOR_SCALE_INTERVALS = [0, 2, 4, 5, 7, 9, 11]

const KEY_ROOT_INDEX = {
  C: 0,
  G: 7,
  D: 2,
  A: 9,
  E: 4,
  B: 11,
  'F#': 6,
  Db: 1,
  Ab: 8,
  Eb: 3,
  Bb: 10,
  F: 5
}

const KEY_NOTE_NAMES = {
  C: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  G: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
  D: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
  A: ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'],
  E: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  B: ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'],
  'F#': ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'],
  Db: ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'],
  Ab: ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'],
  Eb: ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'],
  Bb: ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'],
  F: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E']
}

export function getCircleOfFifths() {
  return CIRCLE_OF_FIFTHS
}

export function getKeyDetails(key) {
  return CIRCLE_OF_FIFTHS.find(item => item.key === key) || null
}

export function getRelatedKeys(key) {
  const current = getKeyDetails(key)

  if (!current) return null

  const index = current.position

  return {
    previous: CIRCLE_OF_FIFTHS[(index + 11) % 12],
    next: CIRCLE_OF_FIFTHS[(index + 1) % 12],
    relativeMajor: current.relativeMajor,
    relativeMinor: current.relativeMinor
  }
}

export function getMajorScaleNotes(key) {
  const notes = KEY_NOTE_NAMES[key]

  if (notes) {
    return notes.map((name, index) => ({
      name,
      degree: index + 1
    }))
  }

  return []
}

export function getKeyMidiNotes(key, octave = 4) {
  const rootIndex = KEY_ROOT_INDEX[key]

  if (
    rootIndex === undefined ||
    !Number.isInteger(octave) ||
    octave < 0 ||
    octave > 8
  ) {
    return []
  }

  return MAJOR_SCALE_INTERVALS.map(interval => {
    const midi = 12 * (octave + 1) + rootIndex + interval
    const noteIndex = (rootIndex + interval) % 12

    return {
      midi,
      note: CHROMATIC_NOTES[noteIndex],
      octave: octave + Math.floor((rootIndex + interval) / 12)
    }
  })
}
