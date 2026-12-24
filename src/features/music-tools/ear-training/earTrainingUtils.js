
const NOTES = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B'
]

const INTERVALS = [
  { semitones: 1, name: 'Minor 2nd' },
  { semitones: 2, name: 'Major 2nd' },
  { semitones: 3, name: 'Minor 3rd' },
  { semitones: 4, name: 'Major 3rd' },
  { semitones: 5, name: 'Perfect 4th' },
  { semitones: 6, name: 'Tritone' },
  { semitones: 7, name: 'Perfect 5th' },
  { semitones: 8, name: 'Minor 6th' },
  { semitones: 9, name: 'Major 6th' },
  { semitones: 10, name: 'Minor 7th' },
  { semitones: 11, name: 'Major 7th' },
  { semitones: 12, name: 'Perfect Octave' }
]

const CHORD_TYPES = [
  {
    name: 'Major',
    intervals: [0, 4, 7]
  },
  {
    name: 'Minor',
    intervals: [0, 3, 7]
  },
  {
    name: 'Diminished',
    intervals: [0, 3, 6]
  },
  {
    name: 'Augmented',
    intervals: [0, 4, 8]
  }
]

const EXERCISE_TYPES = [
  {
    id: 'notes',
    name: 'Note Recognition',
    description: 'Listen to a note and identify its name.'
  },
  {
    id: 'intervals',
    name: 'Interval Recognition',
    description: 'Listen to two notes and identify the distance between them.'
  },
  {
    id: 'chords',
    name: 'Chord Recognition',
    description: 'Listen to a chord and identify its type.'
  }
]

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)]
}

function shuffle(items) {
  const result = [...items]

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }

  return result
}

function createOptions(correctAnswer, allAnswers) {
  const incorrectAnswers = shuffle(
    allAnswers.filter(answer => answer !== correctAnswer)
  ).slice(0, 3)

  return shuffle([correctAnswer, ...incorrectAnswers])
}

function getMidi(rootIndex, octave = 4) {
  return 12 * (octave + 1) + rootIndex
}

export function getEarTrainingExerciseTypes() {
  return EXERCISE_TYPES
}

export function createEarTrainingQuestion(exerciseType) {
  if (exerciseType === 'notes') {
    const noteIndex = Math.floor(Math.random() * NOTES.length)
    const answer = NOTES[noteIndex]

    return {
      type: 'notes',
      prompt: 'Which note did you hear?',
      notes: [
        {
          name: answer,
          midi: getMidi(noteIndex, 4)
        }
      ],
      answer,
      options: createOptions(answer, NOTES)
    }
  }

  if (exerciseType === 'intervals') {
    const interval = randomItem(INTERVALS)
    const rootIndex = Math.floor(Math.random() * NOTES.length)
    const firstMidi = getMidi(rootIndex, 4)

    return {
      type: 'intervals',
      prompt: 'Which interval did you hear?',
      notes: [
        {
          name: NOTES[rootIndex],
          midi: firstMidi
        },
        {
          name: NOTES[(rootIndex + interval.semitones) % 12],
          midi: firstMidi + interval.semitones
        }
      ],
      answer: interval.name,
      options: createOptions(
        interval.name,
        INTERVALS.map(item => item.name)
      )
    }
  }

  if (exerciseType === 'chords') {
    const chord = randomItem(CHORD_TYPES)
    const rootIndex = Math.floor(Math.random() * NOTES.length)
    const rootMidi = getMidi(rootIndex, 4)

    return {
      type: 'chords',
      prompt: 'Which chord quality did you hear?',
      notes: chord.intervals.map(interval => ({
        name: NOTES[(rootIndex + interval) % 12],
        midi: rootMidi + interval
      })),
      answer: chord.name,
      options: createOptions(
        chord.name,
        CHORD_TYPES.map(item => item.name)
      )
    }
  }

  return null
}
