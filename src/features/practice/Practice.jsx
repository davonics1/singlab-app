import { useState } from 'react'
import { supabase } from '../../supabase'
import { playInstrumentNote } from '../../audio/audioEngine'
import './Practice.css'

const NOTE_NAMES = [
  'C', 'C♯', 'D', 'D♯', 'E', 'F',
  'F♯', 'G', 'G♯', 'A', 'A♯', 'B'
]

const MODES = [
  { id: 'notes', label: 'Note recognition', description: 'Identify the note you hear.' },
  { id: 'intervals', label: 'Intervals', description: 'Recognise the distance between two notes.' },
  { id: 'chords', label: 'Chords', description: 'Identify the sound of different chords.' },
  { id: 'scales', label: 'Scales', description: 'Recognise different musical scales.' }
]

const LEVELS = {
  Beginner: { intervals: [2, 3, 4, 5, 7] },
  Intermediate: { intervals: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  Advanced: { intervals: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }
}

const INTERVALS = {
  1: 'Minor 2nd',
  2: 'Major 2nd',
  3: 'Minor 3rd',
  4: 'Major 3rd',
  5: 'Perfect 4th',
  6: 'Tritone',
  7: 'Perfect 5th',
  8: 'Minor 6th',
  9: 'Major 6th',
  10: 'Minor 7th',
  11: 'Major 7th',
  12: 'Octave'
}

const CHORDS = {
  Major: [0, 4, 7],
  Minor: [0, 3, 7],
  Diminished: [0, 3, 6],
  Augmented: [0, 4, 8]
}

const SCALES = {
  'Major scale': [0, 2, 4, 5, 7, 9, 11, 12],
  'Natural minor': [0, 2, 3, 5, 7, 8, 10, 12],
  'Major pentatonic': [0, 2, 4, 7, 9, 12],
  'Minor pentatonic': [0, 3, 5, 7, 10, 12]
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)]
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5)
}

function createOptions(correct, pool, count = 4) {
  const distractors = shuffle(pool.filter(item => item !== correct))
    .slice(0, count - 1)

  return shuffle([correct, ...distractors])
}

function createExercise(mode, level) {
  const root = 60 + Math.floor(Math.random() * 12)

  if (mode === 'notes') {
    const note = root + Math.floor(Math.random() * 12)
    const answer = NOTE_NAMES[note % 12]

    return {
      prompt: 'Which musical note are you hearing?',
      answer,
      options: shuffle(NOTE_NAMES),
      notes: [note]
    }
  }

  if (mode === 'intervals') {
    const semitones = randomItem(LEVELS[level].intervals)
    const answer = INTERVALS[semitones]

    return {
      prompt: 'Listen to both notes. What interval separates them?',
      answer,
      options: createOptions(answer, Object.values(INTERVALS)),
      notes: [root, root + semitones]
    }
  }

  if (mode === 'chords') {
    const answer = randomItem(Object.keys(CHORDS))
    const notes = CHORDS[answer].map(interval => root + interval)

    return {
      prompt: 'What type of chord are you hearing?',
      answer,
      options: createOptions(answer, Object.keys(CHORDS)),
      notes
    }
  }

  const answer = randomItem(Object.keys(SCALES))
  const notes = SCALES[answer].map(interval => root + interval)

  return {
    prompt: 'Listen to the scale. Which type is it?',
    answer,
    options: createOptions(answer, Object.keys(SCALES)),
    notes
  }
}

function playExercise(exercise, mode) {
  if (mode === 'notes') {
    playInstrumentNote(exercise.notes[0], 'piano')
    return
  }

  if (mode === 'intervals') {
    playInstrumentNote(exercise.notes[0], 'piano')

    window.setTimeout(() => {
      playInstrumentNote(exercise.notes[1], 'piano')
    }, 750)

    return
  }

  if (mode === 'chords') {
    exercise.notes.forEach(note => {
      playInstrumentNote(note, 'piano')
    })
    return
  }

  exercise.notes.forEach((note, index) => {
    window.setTimeout(() => {
      playInstrumentNote(note, 'piano')
    }, index * 650)
  })
}

export default function Practice({ user }) {
  const [mode, setMode] = useState('notes')
  const [level, setLevel] = useState('Beginner')
  const [exercise, setExercise] = useState(() =>
    createExercise('notes', 'Beginner')
  )
  const [selected, setSelected] = useState(null)
  const [answered, setAnswered] = useState(false)
  const [score, setScore] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [streak, setStreak] = useState(0)
  const [savingActivity, setSavingActivity] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  function resetAnswerState() {
    setSelected(null)
    setAnswered(false)
    setSaveMessage('')
    setSaveError('')
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setExercise(createExercise(nextMode, level))
    resetAnswerState()
    setScore(0)
    setAttempts(0)
    setStreak(0)
  }

  function changeLevel(nextLevel) {
    setLevel(nextLevel)
    setExercise(createExercise(mode, nextLevel))
    resetAnswerState()
    setScore(0)
    setAttempts(0)
    setStreak(0)
  }

  async function savePracticeAnswer({
    selectedAnswer,
    correctAnswer,
    wasCorrect,
    selectedMode,
    selectedLevel,
    modeLabel
  }) {
    if (!user?.id) return

    setSavingActivity(true)
    setSaveMessage('')
    setSaveError('')

    try {
      const { error } = await supabase
        .from('learning_activity')
        .insert({
          user_id: user.id,
          activity_type: 'practice_answered',
          source: 'practice',
          title: `${modeLabel} · ${selectedLevel}`,
          metadata: {
            mode: selectedMode,
            mode_label: modeLabel,
            difficulty: selectedLevel,
            is_correct: wasCorrect,
            selected_answer: selectedAnswer,
            correct_answer: correctAnswer
          }
        })

      if (error) throw error
      setSaveMessage('Saved to your learning history.')
    } catch (error) {
      console.error('Unable to save Practice activity:', error)
      setSaveError('Your answer counted in this session, but we could not save it to your learning history.')
    } finally {
      setSavingActivity(false)
    }
  }

  function selectAnswer(option) {
    if (answered) return

    const wasCorrect = option === exercise.answer
    const selectedMode = mode
    const selectedLevel = level
    const modeLabel = MODES.find(item => item.id === selectedMode)?.label || selectedMode

    setSelected(option)
    setAnswered(true)
    setAttempts(previous => previous + 1)

    if (wasCorrect) {
      setScore(previous => previous + 1)
      setStreak(previous => previous + 1)
    } else {
      setStreak(0)
    }

    if (user?.id) {
      savePracticeAnswer({
        selectedAnswer: option,
        correctAnswer: exercise.answer,
        wasCorrect,
        selectedMode,
        selectedLevel,
        modeLabel
      })
    }
  }

  function nextExercise() {
    setExercise(createExercise(mode, level))
    resetAnswerState()
  }

  const currentMode = MODES.find(item => item.id === mode)
  const isCorrect = selected === exercise.answer

  return (
    <div className="sl-practice">
      <div className="sl-practice-intro">
        <span className="sl-practice-eyebrow">SINGLAB TRAINING ROOM</span>
        <h2>Put your musical ear to work.</h2>
        <p>
          Listen carefully, choose your answer and build your musical
          understanding one exercise at a time.
        </p>
      </div>

      {user?.id ? (
        <p className="sl-practice-account-note">
          Your answered exercises are saved to your learning history.
        </p>
      ) : (
        <p className="sl-practice-account-note">
          You can practise freely. Sign in to save your practice history to your account.
        </p>
      )}

      <div className="sl-practice-stats">
        <div className="sl-practice-stat">
          <span>Correct answers</span>
          <strong>{score}</strong>
        </div>
        <div className="sl-practice-stat">
          <span>Questions answered</span>
          <strong>{attempts}</strong>
        </div>
        <div className="sl-practice-stat">
          <span>Current streak</span>
          <strong>{streak} 🔥</strong>
        </div>
      </div>

      <div className="sl-practice-section">
        <div className="sl-practice-section-heading">
          <div>
            <h3>Choose your training</h3>
            <p>What would you like to practise?</p>
          </div>
        </div>

        <div className="sl-practice-modes">
          {MODES.map(item => (
            <button
              key={item.id}
              className={`sl-practice-mode ${mode === item.id ? 'active' : ''}`}
              onClick={() => changeMode(item.id)}
            >
              <strong>{item.label}</strong>
              <span>{item.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sl-practice-section">
        <div className="sl-practice-section-heading">
          <div>
            <h3>Difficulty</h3>
            <p>Choose your training level.</p>
          </div>
        </div>

        <div className="sl-practice-levels">
          {Object.keys(LEVELS).map(item => (
            <button
              key={item}
              className={`sl-practice-level ${level === item ? 'active' : ''}`}
              onClick={() => changeLevel(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <section className="sl-practice-exercise">
        <div className="sl-practice-exercise-top">
          <div>
            <span className="sl-practice-eyebrow">YOUR EXERCISE</span>
            <h3>{currentMode.label}</h3>
          </div>
          <span className="sl-practice-level-tag">{level}</span>
        </div>

        <p className="sl-practice-question">{exercise.prompt}</p>

        <button
          className="sl-practice-listen"
          onClick={() => playExercise(exercise, mode)}
        >
          <span className="sl-practice-play-icon">▶</span>
          <span>
            <strong>Play sound</strong>
            <small>Listen again whenever you need</small>
          </span>
        </button>

        <div className="sl-practice-answer-heading">
          Choose your answer
        </div>

        <div className="sl-practice-options">
          {exercise.options.map(option => {
            let stateClass = ''

            if (answered && option === exercise.answer) {
              stateClass = 'correct'
            } else if (answered && option === selected) {
              stateClass = 'incorrect'
            }

            return (
              <button
                key={option}
                className={`sl-practice-option ${stateClass}`}
                onClick={() => selectAnswer(option)}
                disabled={answered}
              >
                {option}
                {answered && option === exercise.answer && <span>✓</span>}
                {answered && option === selected && !isCorrect && <span>×</span>}
              </button>
            )
          })}
        </div>

        {answered && (
          <div className={`sl-practice-feedback ${isCorrect ? 'success' : 'error'}`}>
            <strong>
              {isCorrect ? 'Correct! Well done.' : 'Not quite. Keep practising!'}
            </strong>
            <p>
              {isCorrect
                ? `You correctly identified ${exercise.answer}.`
                : `The correct answer is ${exercise.answer}.`}
            </p>
          </div>
        )}

        {savingActivity && (
          <p className="sl-practice-save-status">Saving your practice history…</p>
        )}
        {saveMessage && (
          <p className="sl-practice-save-status" role="status">{saveMessage}</p>
        )}
        {saveError && (
          <p className="sl-practice-save-error" role="alert">{saveError}</p>
        )}

        <button
          className="sl-practice-next"
          onClick={nextExercise}
          disabled={!answered}
        >
          Next exercise <span>→</span>
        </button>
      </section>
    </div>
  )
}
