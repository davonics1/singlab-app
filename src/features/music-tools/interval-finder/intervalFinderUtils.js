
const INTERVALS = [
  { semitones: 0, name: 'Perfect Unison', shortName: 'Unison', description: 'Two notes with the same pitch.' },
  { semitones: 1, name: 'Minor 2nd', shortName: 'm2', description: 'A very small step between two notes.' },
  { semitones: 2, name: 'Major 2nd', shortName: 'M2', description: 'A whole-step movement between two notes.' },
  { semitones: 3, name: 'Minor 3rd', shortName: 'm3', description: 'A common interval in minor chords.' },
  { semitones: 4, name: 'Major 3rd', shortName: 'M3', description: 'A common interval in major chords.' },
  { semitones: 5, name: 'Perfect 4th', shortName: 'P4', description: 'A familiar musical distance.' },
  { semitones: 6, name: 'Tritone', shortName: 'TT', description: 'An interval with a tense, unsettled sound.' },
  { semitones: 7, name: 'Perfect 5th', shortName: 'P5', description: 'A strong, commonly used musical interval.' },
  { semitones: 8, name: 'Minor 6th', shortName: 'm6', description: 'A wider interval often heard in melodies.' },
  { semitones: 9, name: 'Major 6th', shortName: 'M6', description: 'A wide, bright-sounding interval.' },
  { semitones: 10, name: 'Minor 7th', shortName: 'm7', description: 'A common interval in seventh chords.' },
  { semitones: 11, name: 'Major 7th', shortName: 'M7', description: 'A wide interval with a strong pull towards the octave.' },
  { semitones: 12, name: 'Perfect Octave', shortName: 'P8', description: 'The same note name at a higher or lower pitch.' }
]

export function getInterval(firstMidi, secondMidi) {
  if (
    !Number.isInteger(firstMidi) ||
    !Number.isInteger(secondMidi) ||
    firstMidi < 0 ||
    secondMidi < 0
  ) {
    return null
  }

  const distance = Math.abs(secondMidi - firstMidi)

  if (distance > 12) {
    return {
      semitones: distance,
      name: `${distance} semitones`,
      shortName: `${distance} semitones`,
      description: 'This interval spans more than one octave.'
    }
  }

  return INTERVALS[distance]
}

export function getIntervalDirection(firstMidi, secondMidi) {
  if (secondMidi > firstMidi) return 'Ascending'
  if (secondMidi < firstMidi) return 'Descending'
  return 'Same pitch'
}

export function getNoteMidi(noteIndex, octave) {
  if (
    !Number.isInteger(noteIndex) ||
    noteIndex < 0 ||
    noteIndex > 11 ||
    !Number.isInteger(octave)
  ) {
    return null
  }

  return 12 * (octave + 1) + noteIndex
}
