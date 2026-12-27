
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../supabase'
import { playInstrumentNote } from '../../audio/audioEngine'
import MyMusicAudioPicker from '../my-music/MyMusicAudioPicker'
import { downloadMyMusicAudio } from '../my-music/myMusicApi'
import { decodeAudioBlobToMonoSamples } from '../key-finder/useKeyFinder'
import { trackPitch } from '../key-finder/pitchTracking'
import {
  segmentNotes,
  buildChroma
} from '../key-finder/noteSegmentation'
import { estimateKey } from '../key-finder/keyEstimation'
import { NOTE_NAMES } from '../instruments/instrumentData'
import './Academy.css'

const LESSONS = [
  {
    id: 'notes',
    level: 'Beginner',
    category: 'Foundations',
    title: 'Meet the 12 musical notes',
    duration: '4 min',
    summary: 'Get familiar with the note names used in most Western music.',
    idea: 'The musical alphabet uses seven letter names: A, B, C, D, E, F and G. After G, the names begin again. Sharps and flats fill the spaces between some notes, giving us twelve distinct notes before the pattern repeats.',
    example: 'Listen to this short climb through the notes. Notice how the pattern arrives back at C.',
    notes: [60, 62, 64, 65, 67, 69, 71, 72],
    question: 'How many distinct notes are in this system before the pattern repeats?',
    answers: ['Seven', 'Twelve', 'Fourteen'],
    correct: 1,
    explanation: 'There are twelve distinct pitch classes. The seven letter names combine with sharps or flats to name them.'
  },
  {
    id: 'pitch',
    level: 'Beginner',
    category: 'Foundations',
    title: 'High notes and low notes',
    duration: '3 min',
    summary: 'Understand pitch by listening, not by reading notation.',
    idea: 'Pitch describes how high or low a sound feels. Faster vibration produces a higher pitch, while slower vibration produces a lower pitch. The same note name can appear in different octaves.',
    example: 'Hear the same note in three octaves. The note name stays the same while the pitch rises.',
    notes: [48, 60, 72],
    question: 'What changes when the same note is played one octave higher?',
    answers: ['Its note name changes', 'Its pitch becomes higher', 'It only becomes louder'],
    correct: 1,
    explanation: 'An octave is the distance between one note and the next occurrence of that note at a higher or lower pitch.'
  },
  {
    id: 'steps',
    level: 'Beginner',
    category: 'Foundations',
    title: 'Semitones and whole tones',
    duration: '5 min',
    summary: 'Hear the small and larger steps that build scales.',
    idea: 'A semitone is the smallest step commonly used between adjacent piano keys. A whole tone is two semitones. These distances help us understand how scales and melodies are built.',
    example: 'First hear two notes a semitone apart, then hear two notes a whole tone apart.',
    notes: [60, 61, 60, 62],
    question: 'How many semitones make one whole tone?',
    answers: ['One', 'Two', 'Three'],
    correct: 1,
    explanation: 'A whole tone is made of two semitones.'
  },
  {
    id: 'sharps-flats',
    level: 'Beginner',
    category: 'Foundations',
    title: 'Understanding sharps and flats',
    duration: '5 min',
    summary: 'Learn how sharps and flats change the pitch of a note.',
    idea: 'A sharp raises a note by one semitone. A flat lowers a note by one semitone. For example, C-sharp is one semitone higher than C, while C-flat is one semitone lower than C. On a piano, these notes often correspond to the black keys, although some white-key notes can also have sharp or flat names.',
    example: 'Listen to C, then C-sharp, then return to C. Notice the small change in pitch.',
    notes: [60, 61, 60],
    question: 'What does a sharp do to a note?',
    answers: ['Raises it by one semitone', 'Lowers it by one semitone', 'Makes it louder'],
    correct: 0,
    explanation: 'A sharp raises a note by one semitone. A flat lowers a note by one semitone.'
  },
  {
    id: 'rhythm-time',
    level: 'Beginner',
    category: 'Rhythm',
    title: 'Rhythm, beats and time signatures',
    duration: '6 min',
    summary: 'Understand the beat, tempo and how music is counted.',
    idea: 'A beat is the steady pulse you can tap along to in music. Tempo describes how fast or slow those beats happen. A time signature tells musicians how beats are grouped into bars. In 4/4 time, for example, each bar contains four quarter-note beats. In 3/4 time, each bar contains three quarter-note beats.',
    example: 'Listen to a steady sequence of notes and imagine counting 1, 2, 3, 4 along with the pulse.',
    notes: [60, 60, 60, 60, 60, 60, 60, 60],
    question: 'In a 4/4 time signature, how many quarter-note beats are in each bar?',
    answers: ['Two', 'Three', 'Four'],
    correct: 2,
    explanation: 'The 4/4 time signature groups four quarter-note beats into each bar.'
  },
  {
    id: 'major-scale',
    level: 'Beginner',
    category: 'Scales',
    title: 'The major scale',
    duration: '5 min',
    summary: 'Discover the familiar sound and pattern of a major scale.',
    idea: 'The major scale follows this sequence of steps: whole, whole, half, whole, whole, whole, half. You do not need to memorise it immediately. Listen to the sound and notice how it settles at the top.',
    example: 'This is the C major scale, moving upward and returning to its starting note.',
    notes: [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60],
    question: 'Which sequence describes the major scale?',
    answers: ['W-W-H-W-W-W-H', 'W-H-W-W-H-W-W', 'H-W-W-H-W-W-W'],
    correct: 0,
    explanation: 'The major scale pattern is whole, whole, half, whole, whole, whole, half.'
  },
  {
    id: 'minor-scale',
    level: 'Beginner',
    category: 'Scales',
    title: 'The natural minor scale',
    duration: '5 min',
    summary: 'Hear the character of the natural minor scale.',
    idea: 'The natural minor scale has a different pattern from the major scale. Its sound is often described as darker or more reflective, although mood also depends on rhythm, tempo, harmony and context.',
    example: 'Listen to A natural minor. It uses the same white-key notes as C major, but A is the home note.',
    notes: [57, 59, 60, 62, 64, 65, 67, 69],
    question: 'Which note begins the A natural minor scale?',
    answers: ['C', 'A', 'G'],
    correct: 1,
    explanation: 'A natural minor begins on A and uses the notes A, B, C, D, E, F and G.'
  },
  {
    id: 'intervals',
    level: 'Intermediate',
    category: 'Intervals',
    title: 'What is an interval?',
    duration: '5 min',
    summary: 'Understand the distance between two notes.',
    idea: 'An interval is the distance in pitch between two notes. Intervals can be heard melodically, one note after another, or harmonically, when both notes sound together.',
    example: 'Listen to a note followed by notes at different distances. Notice how each interval has its own sound.',
    notes: [60, 61, 64, 67, 72],
    question: 'What does an interval describe?',
    answers: ['The distance between two pitches', 'The speed of a song', 'The loudness of a note'],
    correct: 0,
    explanation: 'An interval describes the pitch distance between two notes.'
  },
  {
    id: 'triads',
    level: 'Intermediate',
    category: 'Chords',
    title: 'Build your first triad',
    duration: '6 min',
    summary: 'See how three notes combine to create a basic chord.',
    idea: 'A triad is a chord made from three different note names: a root, a third and a fifth. The distances between these notes determine whether the triad is major, minor, diminished or augmented.',
    example: 'Listen to a C major triad. Its notes are C, E and G.',
    notes: [60, 64, 67],
    question: 'How many different notes are in a basic triad?',
    answers: ['Two', 'Three', 'Four'],
    correct: 1,
    explanation: 'A triad contains three notes: root, third and fifth.'
  },
  {
    id: 'major-minor',
    level: 'Intermediate',
    category: 'Chords',
    title: 'Major and minor chords',
    duration: '6 min',
    summary: 'Train your ear to notice the difference between major and minor.',
    idea: 'A major triad has a major third above its root and a perfect fifth. A minor triad has a minor third above its root and the same perfect fifth. That middle note changes the chord character.',
    example: 'Listen to C major, then C minor. Focus on the middle note changing from E to E-flat.',
    notes: [60, 64, 67, 60, 63, 67],
    question: 'Which note changes when C major becomes C minor?',
    answers: ['C', 'E becomes E-flat', 'G becomes G-flat'],
    correct: 1,
    explanation: 'The third is lowered by one semitone: E becomes E-flat.'
  },
  {
    id: 'progressions',
    level: 'Intermediate',
    category: 'Chords',
    title: 'How chord progressions work',
    duration: '6 min',
    summary: 'Understand how chords move and create a sense of direction.',
    idea: 'A chord progression is a sequence of chords. Some chords feel settled, while others create movement or tension. A progression gives a song harmonic direction and supports its melody.',
    example: 'Listen to a simple C, F, G, C progression. Notice how the final C chord feels like a return.',
    notes: [60, 64, 67, 65, 69, 72, 67, 71, 74, 60, 64, 67],
    question: 'What is a chord progression?',
    answers: ['A sequence of chords', 'A single sustained note', 'A type of drum pattern'],
    correct: 0,
    explanation: 'A chord progression is a sequence of chords arranged to support a piece of music.'
  },
  {
    id: 'musical-terms',
    level: 'Beginner',
    category: 'Musical language',
    title: 'Essential musical terms',
    duration: '5 min',
    summary: 'Get familiar with words musicians use when talking about music.',
    idea: 'Melody is the main sequence of notes you can often sing or hum. Harmony is the combination of notes that supports a melody. Dynamics describe how loud or soft music is played. Timbre describes the tone colour that makes one instrument or voice sound different from another. Tempo describes the speed of the beat.',
    example: 'Listen to a short musical phrase. Think of its notes as a melody, then imagine other notes supporting it as harmony.',
    notes: [60, 64, 67, 64, 60],
    question: 'What does dynamics describe in music?',
    answers: ['How loud or soft music is', 'How high a note is', 'How many instruments are playing'],
    correct: 0,
    explanation: 'Dynamics describe the volume of music, including changes between soft and loud.'
  },
  {
    id: 'keys',
    level: 'Advanced',
    category: 'Keys and harmony',
    title: 'What does musical key mean?',
    duration: '6 min',
    summary: 'Connect scales, home notes and the feeling of resolution.',
    idea: 'A song’s key describes its tonal centre and the scale or collection of notes that forms its main harmonic language. The tonic is the home note. Melodies and chords often move away from and return towards it.',
    example: 'Hear a short phrase resolve first on C, then on A. The same note collection can feel centred around a different home note.',
    notes: [60, 62, 64, 67, 65, 64, 62, 60, 60, 62, 64, 67, 65, 64, 62, 57],
    question: 'What is the tonic?',
    answers: ['The home note of a key', 'The loudest note', 'The first note played by any instrument'],
    correct: 0,
    explanation: 'The tonic is the central or home note that gives a key its sense of resolution.'
  },
  {
    id: 'transpose',
    level: 'Advanced',
    category: 'Keys and harmony',
    title: 'Transposing a song',
    duration: '5 min',
    summary: 'Learn what it means to move a song into another key.',
    idea: 'Transposition means moving a piece of music to a different key. The intervals between notes stay the same, but every note moves by the same distance. Singers often transpose songs to find a comfortable vocal range.',
    example: 'Hear a short phrase, then hear the same phrase moved up by two semitones.',
    notes: [60, 62, 64, 67, 62, 64, 66, 69],
    question: 'When a melody is transposed, what stays the same?',
    answers: ['The exact note names', 'The intervals between notes', 'The original key'],
    correct: 1,
    explanation: 'Transposition preserves the relationships between notes while moving the whole piece to a new pitch level.'
  }
]

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced']

function playSequence(notes) {
  notes.forEach((note, index) => {
    window.setTimeout(() => playInstrumentNote(note, 'piano'), index * 430)
  })
}

function LessonView({ lesson, onBack, isCompleted, onComplete, isSaving, isLoadingProgress, saveError, user, onSignIn }) {
  const [answer, setAnswer] = useState(null)
  const [checked, setChecked] = useState(false)

  // Learner's own recording (My Music): listen back to it alongside the
  // lesson example and run the existing pitch/key pipeline on it.
  const [ownRecording, setOwnRecording] = useState(null)
  const [ownAnalysing, setOwnAnalysing] = useState(false)
  const [ownProgress, setOwnProgress] = useState(0)
  const [ownError, setOwnError] = useState('')
  const [ownResult, setOwnResult] = useState(null)

  const runRef = useRef(0)
  const mountedRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      runRef.current += 1
    }
  }, [])

  function chooseOwnRecording({ item, url }) {
    runRef.current += 1
    setOwnRecording({ item, url })
    setOwnResult(null)
    setOwnError('')
  }

  async function analyseOwnRecording() {
    if (!ownRecording || ownAnalysing) return

    const run = runRef.current + 1
    runRef.current = run
    const isCurrent = () => mountedRef.current && runRef.current === run

    setOwnAnalysing(true)
    setOwnProgress(0)
    setOwnError('')
    setOwnResult(null)

    try {
      // No cached URL: always fetch a fresh signed URL for the download.
      const blob = await downloadMyMusicAudio(ownRecording.item)
      if (!isCurrent()) return

      const samples = await decodeAudioBlobToMonoSamples(blob, 16000)
      if (!isCurrent()) return

      const frames = await trackPitch(samples, 16000, {
        onProgress: value => {
          if (isCurrent()) setOwnProgress(Math.round(value * 100))
        },
        isCancelled: () => !isCurrent()
      })
      if (!isCurrent()) return

      const segmentation = segmentNotes(frames)
      const chromaResult = buildChroma(frames, segmentation)
      const estimate = estimateKey(
        {
          chroma: chromaResult.chroma,
          frameChroma: chromaResult.frameChroma,
          noteChroma: chromaResult.noteChroma,
          metrics: chromaResult.metrics
        },
        frames,
        segmentation
      )

      const secondsByPitchClass = new Array(12).fill(0)
      segmentation.notes.forEach(note => {
        secondsByPitchClass[note.pitchClass] += note.duration
      })
      const mainNotes = secondsByPitchClass
        .map((seconds, pitchClass) => ({ pitchClass, seconds }))
        .filter(entry => entry.seconds > 0)
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 5)
        .map(entry => NOTE_NAMES[entry.pitchClass])

      setOwnResult({
        keyName: estimate.candidates?.[0]?.name || null,
        status: estimate.status || '',
        mainNotes
      })
    } catch (error) {
      if (isCurrent()) {
        setOwnError(
          error.message || 'Could not analyse that recording. Please try again.'
        )
      }
    } finally {
      if (isCurrent()) setOwnAnalysing(false)
    }
  }

  function chooseAnswer(index) {
    setAnswer(index)
    setChecked(false)
  }

  return (
    <div className="sl-academy-lesson">
      <button className="sl-academy-back" type="button" onClick={onBack}>← All lessons</button>
      <div className="sl-academy-lesson-heading">
        <span className="sl-academy-eyebrow">{lesson.level} · {lesson.category}</span>
        <h2>{lesson.title}</h2>
        <p>{lesson.summary}</p>
      </div>

      <section className="sl-academy-learning-card">
        <span className="sl-academy-section-kicker">THE IDEA</span>
        <p>{lesson.idea}</p>
      </section>

      <section className="sl-academy-listen-card">
        <div>
          <span className="sl-academy-section-kicker">LISTEN AND EXPLORE</span>
          <h3>Hear the example</h3>
          <p>{lesson.example}</p>
        </div>
        <button type="button" className="sl-academy-play" onClick={() => playSequence(lesson.notes)}>▶ Play example</button>
      </section>

      <section className="sl-academy-listen-card sl-academy-own">
        <div>
          <span className="sl-academy-section-kicker">WITH YOUR OWN RECORDING</span>
          <h3>Hear this idea in your voice</h3>
          <p>
            Pick a recording from your My Music library, listen back to it
            next to the lesson example, and analyse it to see its key and
            main notes — the same listening skills this lesson builds.
          </p>
        </div>

        <MyMusicAudioPicker
          user={user}
          onSignIn={onSignIn}
          heading="Choose your recording"
          selectLabel="Use this recording"
          disabled={ownAnalysing}
          onSelect={chooseOwnRecording}
        />

        {ownRecording && (
          <div className="sl-academy-own-body">
            <audio controls preload="none" src={ownRecording.url} />
            <button
              type="button"
              className="sl-academy-play"
              onClick={analyseOwnRecording}
              disabled={ownAnalysing}
            >
              {ownAnalysing
                ? `Analysing… ${ownProgress}%`
                : 'Analyse my recording'}
            </button>
          </div>
        )}

        {ownError && (
          <p className="sl-academy-own-error" role="alert">{ownError}</p>
        )}

        {ownResult && (
          <p className="sl-academy-own-result" role="status">
            {ownResult.keyName
              ? <>Your recording sounds centred on <strong>{ownResult.keyName}</strong>
                {ownResult.status ? ` (${ownResult.status})` : ''}. </>
              : 'No clear key was detected in your recording. '}
            {ownResult.mainNotes.length > 0 && (
              <>Main notes heard: <strong>{ownResult.mainNotes.join(', ')}</strong>.</>
            )}{' '}
            Compare that with this lesson: where is the “home” sound?
          </p>
        )}
      </section>

      <section className="sl-academy-quiz">
        <span className="sl-academy-section-kicker">QUICK CHECK</span>
        <h3>{lesson.question}</h3>
        <div className="sl-academy-answers">
          {lesson.answers.map((item, index) => (
            <button
              type="button"
              key={item}
              className={`sl-academy-answer ${answer === index ? 'selected' : ''} ${checked && index === lesson.correct ? 'correct' : ''} ${checked && answer === index && index !== lesson.correct ? 'incorrect' : ''}`}
              onClick={() => chooseAnswer(index)}
            >
              <span>{String.fromCharCode(65 + index)}</span>{item}
            </button>
          ))}
        </div>
        <button type="button" className="sl-academy-check" disabled={answer === null} onClick={() => setChecked(true)}>Check answer</button>
        {checked && (
          <p className={`sl-academy-feedback ${answer === lesson.correct ? 'is-correct' : 'is-incorrect'}`} role="status">
            {answer === lesson.correct ? 'Correct. ' : 'Not quite. '}{lesson.explanation}
          </p>
        )}
        {checked && answer === lesson.correct && !isCompleted && (
          <button type="button" className="sl-academy-complete" onClick={onComplete} disabled={isSaving || isLoadingProgress}>
            {isLoadingProgress ? 'Loading progress…' : isSaving ? 'Saving progress…' : 'Mark lesson complete'}
          </button>
        )}
        {saveError && <p className="sl-academy-feedback is-incorrect" role="alert">{saveError}</p>}
        {isCompleted && <p className="sl-academy-completed-note">✓ Lesson completed</p>}
      </section>
    </div>
  )
}

export default function Academy({ user, onSignIn }) {
  const [level, setLevel] = useState('All')
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [completed, setCompleted] = useState([])
  const [progressLoading, setProgressLoading] = useState(true)
  const [savingLesson, setSavingLesson] = useState(false)
  const [progressError, setProgressError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProgress() {
      if (!user?.id) {
        setCompleted([])
        setProgressLoading(false)
        return
      }

      setProgressLoading(true)
      setProgressError('')

      const { data, error } = await supabase
        .from('learning_activity')
        .select('item_id')
        .eq('user_id', user.id)
        .eq('activity_type', 'lesson_completed')
        .eq('source', 'academy')

      if (!active) return

      if (error) {
        console.error('Unable to load Academy progress:', error)
        setProgressError('We could not load your saved lesson progress. Please refresh and try again.')
      } else {
        setCompleted([...new Set((data || []).map(item => item.item_id).filter(Boolean))])
      }

      setProgressLoading(false)
    }

    loadProgress()
    return () => { active = false }
  }, [user?.id])

  async function completeLesson(lesson) {
    if (!user?.id || savingLesson || completed.includes(lesson.id)) return

    setSavingLesson(true)
    setProgressError('')

    const { error } = await supabase
      .from('learning_activity')
      .insert({
        user_id: user.id,
        activity_type: 'lesson_completed',
        source: 'academy',
        item_id: lesson.id,
        title: lesson.title,
        metadata: { level: lesson.level, category: lesson.category }
      })

    if (error && error.code !== '23505') {
      console.error('Unable to save Academy progress:', error)
      setProgressError('Your lesson could not be saved. Please try again.')
    } else {
      setCompleted(current => current.includes(lesson.id) ? current : [...current, lesson.id])
    }

    setSavingLesson(false)
  }

  const visibleLessons = useMemo(
    () => LESSONS.filter(lesson => level === 'All' || lesson.level === level),
    [level]
  )

  if (selectedLesson) {
    return (
      <main className="sl-academy">
        <LessonView
          lesson={selectedLesson}
          onBack={() => setSelectedLesson(null)}
          isCompleted={completed.includes(selectedLesson.id)}
          onComplete={() => completeLesson(selectedLesson)}
          isSaving={savingLesson}
          isLoadingProgress={progressLoading}
          saveError={progressError}
          user={user}
          onSignIn={onSignIn}
        />
      </main>
    )
  }

  return (
    <main className="sl-academy">
      <header className="sl-academy-header">
        <div>
          <span className="sl-academy-eyebrow">SINGLAB LEARN</span>
          <h1>Music, made understandable.</h1>
          <p>Short lessons to help you hear, understand and use the building blocks of music.</p>
        </div>
        <div className="sl-academy-progress">
          <span className="sl-academy-progress-number">{progressLoading ? '…' : `${completed.length}/${LESSONS.length}`}</span>
          <span>Lessons completed</span>
          <div className="sl-academy-progress-track"><span style={{ width: `${(completed.length / LESSONS.length) * 100}%` }} /></div>
        </div>
      </header>

      {progressError && <p className="sl-academy-feedback is-incorrect" role="alert">{progressError}</p>}

      <section className="sl-academy-start">
        <div className="sl-academy-start-icon" aria-hidden="true">♫</div>
        <div>
          <span className="sl-academy-section-kicker">LEARN AT YOUR PACE</span>
          <h2>Understand the sound, not just the theory.</h2>
          <p>Explore a concept, listen to an example and try a quick question. No sheet music or instrument required.</p>
        </div>
      </section>

      <div className="sl-academy-section-heading">
        <div><span className="sl-academy-eyebrow">YOUR LEARNING PATH</span><h2>Explore lessons</h2></div>
        <div className="sl-academy-filters" aria-label="Filter lessons by level">
          {LEVELS.map(item => (
            <button type="button" key={item} className={level === item ? 'active' : ''} onClick={() => setLevel(item)}>{item}</button>
          ))}
        </div>
      </div>

      <div className="sl-academy-grid">
        {visibleLessons.map((lesson, index) => (
          <article className="sl-academy-card" key={lesson.id}>
            <div className="sl-academy-card-top">
              <span className="sl-academy-card-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="sl-academy-level">{lesson.level}</span>
            </div>
            <span className="sl-academy-card-category">{lesson.category}</span>
            <h3>{lesson.title}</h3>
            <p>{lesson.summary}</p>
            <div className="sl-academy-card-footer">
              <span>{lesson.duration}</span>
              <button type="button" onClick={() => setSelectedLesson(lesson)}>{completed.includes(lesson.id) ? 'Review lesson' : 'Start lesson'} <span aria-hidden="true">→</span></button>
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
