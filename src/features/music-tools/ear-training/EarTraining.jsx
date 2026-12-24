
import { useState } from 'react'
import { playInstrumentNote } from '../../../audio/audioEngine'
import {
  getEarTrainingExerciseTypes,
  createEarTrainingQuestion
} from './earTrainingUtils'
import './EarTraining.css'

const EXERCISE_TYPES = getEarTrainingExerciseTypes()

export default function EarTraining() {
  const [exerciseType, setExerciseType] = useState('notes')
  const [question, setQuestion] = useState(() =>
    createEarTrainingQuestion('notes')
  )
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [score, setScore] = useState(0)
  const [questionsAnswered, setQuestionsAnswered] = useState(0)

  const answered = selectedAnswer !== null
  const isCorrect = selectedAnswer === question.answer

  const playChord = () => {
    question.notes.forEach(note => {
      playInstrumentNote(note.midi, 'piano', null)
    })
  }

  const playQuestion = () => {
    if (question.type === 'chords') {
      playChord()
      return
    }

    question.notes.forEach((note, index) => {
      window.setTimeout(() => {
        playInstrumentNote(note.midi, 'piano', null)
      }, question.type === 'notes' ? 0 : index * 450)
    })
  }

  const playChordAgain = () => {
    playChord()
  }

  const selectAnswer = answer => {
    if (answered) return

    setSelectedAnswer(answer)
    setQuestionsAnswered(previous => previous + 1)

    if (answer === question.answer) {
      setScore(previous => previous + 1)
    }
  }

  const nextQuestion = () => {
    setQuestion(createEarTrainingQuestion(exerciseType))
    setSelectedAnswer(null)
  }

  const changeExercise = type => {
    setExerciseType(type)
    setQuestion(createEarTrainingQuestion(type))
    setSelectedAnswer(null)
    setScore(0)
    setQuestionsAnswered(0)
  }

  const resetPractice = () => {
    setQuestion(createEarTrainingQuestion(exerciseType))
    setSelectedAnswer(null)
    setScore(0)
    setQuestionsAnswered(0)
  }

  return (
    <div className="ear-training">
      <section className="ear-training-intro">
        <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
        <h2>Ear Training</h2>
        <p>
          Train your ears to recognise notes, intervals,
          and chords through listening exercises.
        </p>
      </section>

      <section className="ear-training-types">
        {EXERCISE_TYPES.map(type => (
          <button
            key={type.id}
            className={
              exerciseType === type.id
                ? 'ear-type active'
                : 'ear-type'
            }
            onClick={() => changeExercise(type.id)}
          >
            <strong>{type.name}</strong>
            <span>{type.description}</span>
          </button>
        ))}
      </section>

      <section className="ear-training-progress">
        <div>
          <span>Correct answers</span>
          <strong>{score}</strong>
        </div>

        <div>
          <span>Questions answered</span>
          <strong>{questionsAnswered}</strong>
        </div>

        <div>
          <span>Accuracy</span>
          <strong>
            {questionsAnswered === 0
              ? '0%'
              : `${Math.round((score / questionsAnswered) * 100)}%`}
          </strong>
        </div>
      </section>

      <section className="ear-training-question">
        <span className="eyebrow">LISTEN AND IDENTIFY</span>
        <h3>{question.prompt}</h3>
        <p>Listen carefully, then choose the correct answer.</p>

        <button
          className="ear-play-button"
          onClick={playQuestion}
        >
          ▶ Play Sound
        </button>

        {question.type === 'chords' && (
          <button
            className="ear-replay-button"
            onClick={playChordAgain}
          >
            ♫ Replay Chord
          </button>
        )}

        <div className="ear-answer-options">
          {question.options.map(option => {
            let className = 'ear-answer'

            if (answered && option === question.answer) {
              className += ' correct'
            } else if (answered && option === selectedAnswer) {
              className += ' incorrect'
            }

            return (
              <button
                key={option}
                className={className}
                disabled={answered}
                onClick={() => selectAnswer(option)}
              >
                {option}
              </button>
            )
          })}
        </div>

        {answered && (
          <div
            className={
              isCorrect
                ? 'ear-feedback correct-feedback'
                : 'ear-feedback incorrect-feedback'
            }
          >
            <strong>
              {isCorrect ? 'Correct! 🎉' : 'Not quite!'}
            </strong>

            <p>
              {isCorrect
                ? 'Well done. Your ears are getting sharper.'
                : `The correct answer is ${question.answer}.`}
            </p>
          </div>
        )}

        <div className="ear-training-actions">
          {answered && (
            <button onClick={nextQuestion}>
              Next Question →
            </button>
          )}

          <button
            className="ear-reset-button"
            onClick={resetPractice}
          >
            Reset Practice
          </button>
        </div>
      </section>
    </div>
  )
}
