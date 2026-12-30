import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../supabase'
import {
  playInstrumentNote,
  playExpandedInstrumentNote
} from '../../audio/audioEngine'
import { createDrumKitAudioEngine } from '../instruments/drum-kit/drumKitAudio'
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
import {
  ACADEMY_LESSON_TOTAL,
  getAdjacentLessons,
  getCompletedLessonIds,
  getLessonModule,
  getLessonsByModule,
  getNextLesson,
  getTrackById,
  getTrackModules,
  getTrackProgress
} from './curriculum'
import { LessonVisual } from './AcademyVisuals'
import './Academy.css'

// The three Academy learning paths. Paths are a presentation-layer
// grouping over the existing curriculum tracks — lesson IDs, modules
// and progress records are unchanged:
// - Music Theory        -> the Shared Music Fundamentals track
// - Learn an Instrument -> the Piano/Guitar/Bass/Drums tracks
// - Music Ministry      -> the Music Minister Training track
const INSTRUMENT_IDS = ['piano', 'guitar', 'bass', 'drums']

const PATH_INFO = {
  theory: {
    title: 'Music Theory',
    icon: '♫',
    eyebrow: 'Music Theory',
    description:
      'Start with the building blocks — notes, rhythm, scales and chords — in short lessons that lead into everything else.'
  },
  instrument: {
    title: 'Learn an Instrument',
    icon: '♬',
    eyebrow: 'Learn an Instrument',
    description:
      'Choose piano, guitar, bass or drums, then follow that instrument’s lessons step by step, in order.'
  },
  ministry: {
    title: 'Music Ministry',
    icon: '✝',
    eyebrow: 'Music Ministry',
    description:
      'Training for Christian church worship ministry — from Understanding Music Ministry to Service Preparation.'
  }
}

function pathLabelForTrack(trackId) {
  if (trackId === 'fundamentals') return 'Music Theory'
  if (trackId === 'music-ministry') return 'Music Ministry'
  const track = getTrackById(trackId)
  return track ? `Learn an Instrument · ${track.shortTitle}` : 'Academy'
}

function progressForTracks(completed, trackIds) {
  return trackIds.reduce(
    (sum, trackId) => {
      const progress = getTrackProgress(completed, trackId)
      return {
        completed: sum.completed + progress.completed,
        total: sum.total + progress.total
      }
    },
    { completed: 0, total: 0 }
  )
}

function playPitchedNote(midi, instrument = 'piano') {
  if (instrument === 'bass') return playExpandedInstrumentNote(midi, 'bass')
  return playInstrumentNote(midi, instrument === 'guitar' ? 'guitar' : 'piano')
}

function LessonView({
  lesson,
  backLabel = '← All lessons',
  onBack,
  onOpenLesson,
  isCompleted,
  onComplete,
  isSaving,
  isLoadingProgress,
  saveError,
  user,
  onSignIn
}) {
  const track = getTrackById(lesson.trackId)
  const module = getLessonModule(lesson)
  const { previous, next } = getAdjacentLessons(lesson)

  const [answer, setAnswer] = useState(null)
  const [checked, setChecked] = useState(false)
  const [exerciseDone, setExerciseDone] = useState(() =>
    lesson.exercise.steps.map(() => false)
  )
  const [challengeDone, setChallengeDone] = useState(() =>
    lesson.challenge.steps.map(() => false)
  )

  // Audio demonstration playback. Timers are tracked so changing lesson,
  // pressing stop, or unmounting cannot leave a demo playing behind.
  const timersRef = useRef([])
  const demoRunRef = useRef(0)
  const drumEngineRef = useRef(null)
  const [isPlayingDemo, setIsPlayingDemo] = useState(false)
  const [activeStep, setActiveStep] = useState(null)
  const [activePadId, setActivePadId] = useState(null)
  const [demoError, setDemoError] = useState('')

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
      demoRunRef.current += 1
      timersRef.current.forEach(id => window.clearTimeout(id))
      timersRef.current = []
      const engine = drumEngineRef.current
      drumEngineRef.current = null
      if (engine) engine.dispose().catch(() => {})
    }
  }, [])

  function schedule(callback, delay) {
    const id = window.setTimeout(callback, delay)
    timersRef.current.push(id)
    return id
  }

  function stopDemo() {
    demoRunRef.current += 1
    timersRef.current.forEach(id => window.clearTimeout(id))
    timersRef.current = []
    setIsPlayingDemo(false)
    setActiveStep(null)
    setActivePadId(null)
  }

  function ensureDrumEngine() {
    if (!drumEngineRef.current) {
      // Samples load lazily via engine.play(); pattern demos explicitly
      // preload only their own pads in playDemo() before scheduling.
      drumEngineRef.current = createDrumKitAudioEngine()
    }
    return drumEngineRef.current
  }

  async function playPad(padId, velocity = 0.85) {
    const engine = ensureDrumEngine()
    if (!engine) return

    if (mountedRef.current) setActivePadId(padId)
    schedule(() => {
      if (mountedRef.current) setActivePadId(null)
    }, 180)

    try {
      await engine.play(padId, velocity)
    } catch (error) {
      console.error(`Could not play drum pad ${padId}:`, error)
      if (mountedRef.current) {
        setDemoError('Drum sounds could not be loaded in this browser right now.')
      }
    }
  }

  async function playDemo() {
    const demo = lesson.demo
    if (!demo) return

    stopDemo()
    const run = demoRunRef.current + 1
    demoRunRef.current = run
    setDemoError('')
    setIsPlayingDemo(true)

    if (demo.kind === 'pattern') {
      const engine = ensureDrumEngine()
      const stepMs = 60000 / (demo.bpm || 90) / 4
      const steps = demo.steps || 16

      try {
        await engine.resume()
        await Promise.all(
          [...new Set(demo.events.map(event => event.padId))].map(padId =>
            engine.preloadPad(padId)
          )
        )
      } catch (error) {
        console.error('Could not prepare drum demo:', error)
        if (mountedRef.current && demoRunRef.current === run) {
          setDemoError('Drum sounds could not be loaded in this browser right now.')
          setIsPlayingDemo(false)
        }
        return
      }

      if (!mountedRef.current || demoRunRef.current !== run) return

      for (let step = 0; step < steps; step += 1) {
        schedule(() => setActiveStep(step), step * stepMs)
      }
      demo.events.forEach(event => {
        schedule(
          () => playPad(event.padId, event.velocity || 0.85),
          event.step * stepMs
        )
      })
      schedule(() => {
        setIsPlayingDemo(false)
        setActiveStep(null)
      }, steps * stepMs + 120)
      return
    }

    const stepMs = demo.stepMs || 460
    if (demo.kind === 'chords') {
      demo.chords.forEach((chord, index) => {
        schedule(() => {
          chord.forEach(note => playPitchedNote(note, demo.instrument))
        }, index * stepMs)
      })
      schedule(() => setIsPlayingDemo(false), demo.chords.length * stepMs + 120)
    } else {
      demo.notes.forEach((note, index) => {
        schedule(() => playPitchedNote(note, demo.instrument), index * stepMs)
      })
      schedule(() => setIsPlayingDemo(false), demo.notes.length * stepMs + 120)
    }
  }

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

  function toggleStep(setter, index) {
    setter(current =>
      current.map((value, itemIndex) => (itemIndex === index ? !value : value))
    )
  }

  const exerciseCompleteCount = exerciseDone.filter(Boolean).length
  const challengeCompleteCount = challengeDone.filter(Boolean).length

  return (
    <div className="sl-academy-lesson">
      <button className="sl-academy-back" type="button" onClick={onBack}>{backLabel}</button>
      <div className="sl-academy-lesson-heading">
        <span className="sl-academy-eyebrow">
          {track?.shortTitle || 'Academy'} · {lesson.level} · {module?.title || lesson.category}
        </span>
        <h2>{lesson.title}</h2>
        <p>{lesson.summary}</p>
        <div className="sl-academy-lesson-meta">
          <span>{lesson.duration}</span>
          <span>{track?.title}</span>
          {isCompleted && <span className="is-complete">✓ Completed</span>}
        </div>
      </div>

      <section className="sl-academy-learning-card">
        <span className="sl-academy-section-kicker">THE IDEA</span>
        <p>{lesson.idea}</p>
        <ul className="sl-academy-key-points">
          {lesson.keyPoints.map(point => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>

      {Array.isArray(lesson.practicalExamples) && lesson.practicalExamples.length > 0 && (
        <section className="sl-academy-learning-card" aria-label="Practical examples">
          <span className="sl-academy-section-kicker">PRACTICAL EXAMPLES</span>
          <div className="sl-academy-examples">
            {lesson.practicalExamples.map(example => (
              <article className="sl-academy-example" key={example.heading}>
                <h3>{example.heading}</h3>
                <p>{example.text}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <LessonVisual
        lesson={lesson}
        onPlayPitched={playPitchedNote}
        onPlayPad={playPad}
        activeStep={activeStep}
        activePadId={activePadId}
      />

      <section className="sl-academy-listen-card">
        <div>
          <span className="sl-academy-section-kicker">LISTEN AND PLAY</span>
          <h3>{lesson.demo.label}</h3>
          {track?.inDevelopment ? (
            <p>
              Listen for how a simple progression like this can carry a
              congregation. A music minister chooses chords a group can
              actually sing over — steady, familiar and unhurried.
            </p>
          ) : (
            <p>
              Follow the diagram while the example plays. On a keyboard,
              fretboard or drum pad, repeat the same actions by hand.
            </p>
          )}
          {demoError && <p className="sl-academy-demo-error" role="alert">{demoError}</p>}
        </div>
        <button
          type="button"
          className="sl-academy-play"
          onClick={isPlayingDemo ? stopDemo : playDemo}
          aria-pressed={isPlayingDemo}
        >
          {isPlayingDemo ? '■ Stop demo' : '▶ Play demo'}
        </button>
      </section>

      <section className="sl-academy-learning-card sl-academy-practice-card">
        <div className="sl-academy-card-title-row">
          <div>
            <span className="sl-academy-section-kicker">GUIDED PRACTICE</span>
            <h3>{lesson.exercise.title}</h3>
          </div>
          <span className="sl-academy-step-count">
            {exerciseCompleteCount}/{lesson.exercise.steps.length} tried
          </span>
        </div>
        <div className="sl-academy-step-list">
          {lesson.exercise.steps.map((step, index) => (
            <label key={step} className="sl-academy-step">
              <input
                type="checkbox"
                checked={exerciseDone[index]}
                onChange={() => toggleStep(setExerciseDone, index)}
              />
              <span>{step}</span>
            </label>
          ))}
        </div>
      </section>

      {!track?.inDevelopment && (
      <section className="sl-academy-listen-card sl-academy-own">
        <div>
          <span className="sl-academy-section-kicker">WITH YOUR OWN RECORDING</span>
          <h3>Hear this idea in your music</h3>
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
      )}

      <section className="sl-academy-quiz">
        <span className="sl-academy-section-kicker">KNOWLEDGE CHECK</span>
        <h3>{lesson.question}</h3>
        <div className="sl-academy-answers">
          {lesson.answers.map((item, index) => (
            <button
              type="button"
              key={item}
              className={`sl-academy-answer ${answer === index ? 'selected' : ''} ${checked && index === lesson.correct ? 'correct' : ''} ${checked && answer === index && index !== lesson.correct ? 'incorrect' : ''}`}
              onClick={() => chooseAnswer(index)}
              aria-pressed={answer === index}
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
      </section>

      <section className="sl-academy-learning-card sl-academy-practice-card">
        <div className="sl-academy-card-title-row">
          <div>
            <span className="sl-academy-section-kicker">APPLIED CHALLENGE</span>
            <h3>{lesson.challenge.title}</h3>
          </div>
          <span className="sl-academy-step-count">
            {challengeCompleteCount}/{lesson.challenge.steps.length} tried
          </span>
        </div>
        <p className="sl-academy-challenge-prompt">{lesson.challenge.prompt}</p>
        <div className="sl-academy-step-list">
          {lesson.challenge.steps.map((step, index) => (
            <label key={step} className="sl-academy-step">
              <input
                type="checkbox"
                checked={challengeDone[index]}
                onChange={() => toggleStep(setChallengeDone, index)}
              />
              <span>{step}</span>
            </label>
          ))}
        </div>

        {checked && answer === lesson.correct && !isCompleted && (
          <button type="button" className="sl-academy-complete" onClick={onComplete} disabled={isSaving || isLoadingProgress}>
            {isLoadingProgress ? 'Loading progress…' : isSaving ? 'Saving progress…' : 'Mark lesson complete'}
          </button>
        )}
        {saveError && <p className="sl-academy-feedback is-incorrect" role="alert">{saveError}</p>}
        {isCompleted && <p className="sl-academy-completed-note">✓ Lesson completed</p>}
      </section>

      <nav className="sl-academy-lesson-nav" aria-label="Adjacent lessons in this track">
        {previous ? (
          <button type="button" onClick={() => onOpenLesson(previous)}>
            <span>← Previous lesson</span>
            <strong>{previous.title}</strong>
          </button>
        ) : <span />}
        {next ? (
          <button type="button" onClick={() => onOpenLesson(next)}>
            <span>Next lesson →</span>
            <strong>{next.title}</strong>
          </button>
        ) : <span />}
      </nav>
    </div>
  )
}

export default function Academy({ user, onSignIn }) {
  // Entry screen (path null) -> path view -> optional instrument
  // choice -> lesson. There are no track/level filters any more:
  // each path simply lists its lessons in curriculum order.
  const [path, setPath] = useState(null)
  const [selectedInstrument, setSelectedInstrument] = useState(null)
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [completed, setCompleted] = useState([])
  const [progressLoading, setProgressLoading] = useState(true)
  const [savingLesson, setSavingLesson] = useState(false)
  const [progressError, setProgressError] = useState('')

  function exitPath() {
    setPath(null)
    setSelectedInstrument(null)
  }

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
    if (savingLesson || completed.includes(lesson.id)) return

    // Guests complete lessons for this session only — local state,
    // with no account record created. Signed-in users persist below.
    if (!user?.id) {
      setCompleted(current =>
        current.includes(lesson.id) ? current : [...current, lesson.id]
      )
      return
    }

    setSavingLesson(true)
    setProgressError('')

    const module = getLessonModule(lesson)

    const { error } = await supabase
      .from('learning_activity')
      .insert({
        user_id: user.id,
        activity_type: 'lesson_completed',
        source: 'academy',
        item_id: lesson.id,
        title: lesson.title,
        metadata: {
          level: lesson.level,
          category: module?.title || lesson.category || lesson.trackId,
          trackId: lesson.trackId,
          moduleId: lesson.moduleId,
          moduleTitle: module?.title || null
        }
      })

    if (error && error.code !== '23505') {
      console.error('Unable to save Academy progress:', error)
      setProgressError('Your lesson could not be saved. Please try again.')
    } else {
      setCompleted(current => current.includes(lesson.id) ? current : [...current, lesson.id])
    }

    setSavingLesson(false)
  }

  const completedIds = useMemo(() => getCompletedLessonIds(completed), [completed])
  const completedSet = useMemo(() => new Set(completedIds), [completedIds])
  const globalProgress = useMemo(
    () => getTrackProgress(completed, 'all'),
    [completed]
  )
  const currentTrackId =
    path === 'theory'
      ? 'fundamentals'
      : path === 'ministry'
        ? 'music-ministry'
        : path === 'instrument'
          ? selectedInstrument
          : null
  const currentTrack = currentTrackId ? getTrackById(currentTrackId) : null

  // Continue Learning picks the next lesson in the path the learner
  // has actually started (Music Theory, then whichever instrument
  // has progress, then Music Ministry), falling back to the start
  // of Music Theory for brand-new learners.
  const continueLesson = useMemo(() => {
    const theoryNext = getNextLesson(completed, 'fundamentals')
    const ministryNext = getNextLesson(completed, 'music-ministry')
    const startedInstrument = INSTRUMENT_IDS.map(id => ({
      id,
      next: getNextLesson(completed, id)
    })).find(
      entry => entry.next && getTrackProgress(completed, entry.id).completed > 0
    )
    const started = lesson => (lesson ? lesson : null)

    return (
      started(
        getTrackProgress(completed, 'fundamentals').completed > 0
          ? theoryNext
          : null
      ) ||
      startedInstrument?.next ||
      started(
        getTrackProgress(completed, 'music-ministry').completed > 0
          ? ministryNext
          : null
      ) ||
      theoryNext ||
      INSTRUMENT_IDS.map(id => getNextLesson(completed, id)).find(Boolean) ||
      ministryNext ||
      null
    )
  }, [completed])

  // Continue Learning on the entry screen opens a lesson from any
  // path. Set the path (and the instrument, for instrument lessons)
  // from the lesson's trackId first, so "Back to learning path"
  // returns to that lesson's own path view — not the entry cards.
  function openContinueLesson() {
    if (!continueLesson) return

    if (continueLesson.trackId === 'fundamentals') {
      setPath('theory')
      setSelectedInstrument(null)
    } else if (continueLesson.trackId === 'music-ministry') {
      setPath('ministry')
      setSelectedInstrument(null)
    } else {
      setPath('instrument')
      setSelectedInstrument(continueLesson.trackId)
    }

    setSelectedLesson(continueLesson)
  }

  const theoryProgress = getTrackProgress(completed, 'fundamentals')
  const instrumentProgress = progressForTracks(completed, INSTRUMENT_IDS)
  const ministryProgress = getTrackProgress(completed, 'music-ministry')
  const currentProgress = currentTrackId
    ? getTrackProgress(completed, currentTrackId)
    : null
  const currentNextLesson = currentTrackId
    ? getNextLesson(completed, currentTrackId)
    : null

  // One track at a time, modules (courses) and lessons in order.
  // In-development tracks (Music Ministry) show their full course
  // structure: courses without published lessons appear as
  // "Coming soon" instead of disappearing.
  const moduleGroups = useMemo(() => {
    if (!currentTrack) return []

    return getTrackModules(currentTrack.id)
      .map((module, courseIndex) => {
        const lessons = getLessonsByModule(module.id)
        if (!lessons.length) {
          if (!currentTrack.inDevelopment) return null
          return {
            track: currentTrack,
            module,
            lessons,
            completed: 0,
            courseNumber: courseIndex + 1,
            isComingSoon: true
          }
        }
        const moduleCompleted = lessons.filter(lesson =>
          completedSet.has(lesson.id)
        ).length
        return {
          track: currentTrack,
          module,
          lessons,
          completed: moduleCompleted,
          courseNumber: courseIndex + 1,
          isComingSoon: false
        }
      })
      .filter(Boolean)
  }, [currentTrack, completedSet])

  if (selectedLesson) {
    return (
      <main className="sl-academy">
        <LessonView
          key={selectedLesson.id}
          lesson={selectedLesson}
          backLabel="← Back to learning path"
          onBack={() => setSelectedLesson(null)}
          onOpenLesson={setSelectedLesson}
          isCompleted={completedSet.has(selectedLesson.id)}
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

  if (path === 'instrument' && !selectedInstrument) {
    return (
      <main className="sl-academy">
        <button className="sl-academy-back" type="button" onClick={exitPath}>
          ← All learning paths
        </button>

        <div className="sl-academy-path-head">
          <span className="sl-academy-eyebrow">Learn an Instrument</span>
          <h1>Choose your instrument</h1>
          <p>
            Pick one instrument. Its lessons open in order, step by
            step — you can switch to a different instrument any time.
          </p>
        </div>

        <div className="sl-academy-instrument-grid">
          {INSTRUMENT_IDS.map(trackId => {
            const track = getTrackById(trackId)
            const progress = getTrackProgress(completed, trackId)
            const next = getNextLesson(completed, trackId)
            return (
              <article className="sl-academy-path-card" key={trackId}>
                <span className="sl-academy-track-icon" aria-hidden="true">
                  {track.icon}
                </span>
                <h2>{track.shortTitle}</h2>
                <p>{track.description}</p>
                <span className="sl-academy-path-meta">
                  {progress.completed}/{progress.total} lessons done
                  {next && progress.completed > 0
                    ? ` · Next: ${next.title}`
                    : ''}
                </span>
                <div className="sl-academy-progress-track" aria-hidden="true">
                  <span style={{ width: `${progress.percent}%` }} />
                </div>
                <button
                  type="button"
                  className="sl-academy-play sl-academy-path-button"
                  onClick={() => setSelectedInstrument(trackId)}
                >
                  {progress.completed > 0 ? 'Continue lessons' : 'Start lessons'}{' '}
                  <span aria-hidden="true">→</span>
                </button>
              </article>
            )
          })}
        </div>
      </main>
    )
  }

  if (path && currentTrack) {
    const info = PATH_INFO[path]
    const heading = path === 'instrument' ? currentTrack.shortTitle : info.title

    return (
      <main className="sl-academy">
        <button className="sl-academy-back" type="button" onClick={exitPath}>
          ← All learning paths
        </button>

        <div className="sl-academy-path-head">
          <span className="sl-academy-eyebrow">{info.eyebrow}</span>
          <h1>{heading}</h1>
          <p>{currentTrack.description}</p>
          <span className="sl-academy-path-meta">
            {progressLoading
              ? 'Loading progress…'
              : `${currentProgress.completed}/${currentProgress.total} lessons done`}
          </span>
        </div>

        {progressError && (
          <p className="sl-academy-feedback is-incorrect" role="alert">
            {progressError}
          </p>
        )}

        {path === 'instrument' && (
          <div
            className="sl-academy-instrument-switch"
            aria-label="Switch instrument"
          >
            {INSTRUMENT_IDS.map(trackId => {
              const track = getTrackById(trackId)
              const isActive = trackId === selectedInstrument
              return (
                <button
                  type="button"
                  key={trackId}
                  className={isActive ? 'active' : ''}
                  aria-pressed={isActive}
                  onClick={() => setSelectedInstrument(trackId)}
                >
                  {track.shortTitle}
                </button>
              )
            })}
          </div>
        )}

        {currentNextLesson && (
          <section className="sl-academy-next-strip" aria-label="Next lesson">
            <div>
              <span className="sl-academy-section-kicker">Next lesson</span>
              <h2>{currentNextLesson.title}</h2>
              <p>
                {getLessonModule(currentNextLesson)?.title} ·{' '}
                {currentNextLesson.duration}
              </p>
            </div>
            <button
              type="button"
              className="sl-academy-play"
              onClick={() => setSelectedLesson(currentNextLesson)}
            >
              {currentProgress.completed > 0 ? 'Continue lesson' : 'Start lesson'}{' '}
              <span aria-hidden="true">→</span>
            </button>
          </section>
        )}

        {moduleGroups.map(
          ({
            track,
            module,
            lessons: moduleLessons,
            completed: moduleCompletedCount,
            courseNumber,
            isComingSoon
          }) => (
            <section className="sl-academy-module" key={module.id}>
              <div className="sl-academy-module-heading">
                <div>
                  <span className="sl-academy-eyebrow">
                    {track.shortTitle}
                    {track.inDevelopment ? ` · Course ${courseNumber}` : ''} ·{' '}
                    {module.level}
                  </span>
                  <h3>{module.title}</h3>
                  <p>{module.description}</p>
                </div>
                <span className="sl-academy-module-progress">
                  {isComingSoon
                    ? 'Coming soon'
                    : `${moduleCompletedCount}/${moduleLessons.length} complete`}
                </span>
              </div>

              {isComingSoon ? (
                <div className="sl-academy-coming-soon">
                  <strong>Coming soon</strong>
                  <p>
                    This course is in development. Its lessons will appear
                    here as they are published — in the meantime, the sample
                    lesson in Understanding Music Ministry is ready to open.
                  </p>
                </div>
              ) : (
                <div className="sl-academy-grid">
                  {moduleLessons.map(lesson => {
                    const isComplete = completedSet.has(lesson.id)
                    return (
                      <article className="sl-academy-card" key={lesson.id}>
                        <div className="sl-academy-card-top">
                          <span className="sl-academy-card-number">
                            {track.shortTitle}{' '}
                            {String(lesson.trackOrder).padStart(2, '0')}
                          </span>
                          <span
                            className={`sl-academy-level ${isComplete ? 'is-complete' : ''}`}
                          >
                            {isComplete ? '✓ ' : ''}
                            {lesson.level}
                          </span>
                        </div>
                        <span className="sl-academy-card-category">
                          {module.title}
                        </span>
                        <h3>{lesson.title}</h3>
                        <p>{lesson.summary}</p>
                        <div className="sl-academy-card-footer">
                          <span>{lesson.duration}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedLesson(lesson)}
                          >
                            {isComplete ? 'Review lesson' : 'Start lesson'}{' '}
                            <span aria-hidden="true">→</span>
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )
        )}
      </main>
    )
  }

  return (
    <main className="sl-academy">
      <header className="sl-academy-header">
        <div>
          <span className="sl-academy-eyebrow">SINGLAB LEARN</span>
          <h1>Music, made understandable.</h1>
          <p>
            Three simple learning paths. Pick one, then follow its
            lessons in order — at your own pace, signed in or as a guest.
          </p>
        </div>
        <div className="sl-academy-progress">
          <span className="sl-academy-progress-number">
            {progressLoading
              ? '…'
              : `${globalProgress.completed}/${ACADEMY_LESSON_TOTAL}`}
          </span>
          <span>Lessons completed</span>
          <div className="sl-academy-progress-track">
            <span
              style={{ width: `${progressLoading ? 0 : globalProgress.percent}%` }}
            />
          </div>
          <small>Across all learning paths</small>
        </div>
      </header>

      {progressError && (
        <p className="sl-academy-feedback is-incorrect" role="alert">
          {progressError}
        </p>
      )}

      <section className="sl-academy-start" aria-label="Continue learning">
        <div className="sl-academy-start-icon" aria-hidden="true">
          ♫
        </div>
        <div>
          <span className="sl-academy-section-kicker">Continue learning</span>
          {continueLesson ? (
            <>
              <h2>{continueLesson.title}</h2>
              <p>
                {pathLabelForTrack(continueLesson.trackId)} ·{' '}
                {continueLesson.level} ·{' '}
                {getLessonModule(continueLesson)?.title} ·{' '}
                {continueLesson.duration}
              </p>
            </>
          ) : (
            <>
              <h2>Every lesson is complete — excellent work.</h2>
              <p>Review any lesson below to keep your ears and hands sharp.</p>
            </>
          )}
        </div>
        {continueLesson && (
          <button
            type="button"
            className="sl-academy-play sl-academy-start-button"
            onClick={openContinueLesson}
          >
            {globalProgress.completed > 0 ? 'Continue lesson' : 'Start lesson'}{' '}
            <span aria-hidden="true">→</span>
          </button>
        )}
      </section>

      <section aria-labelledby="academy-paths-heading">
        <div className="sl-academy-section-heading">
          <div>
            <span className="sl-academy-eyebrow">Three learning paths</span>
            <h2 id="academy-paths-heading">Choose your learning path</h2>
          </div>
        </div>

        <div className="sl-academy-path-grid">
          <article className="sl-academy-path-card">
            <span className="sl-academy-track-icon" aria-hidden="true">
              {PATH_INFO.theory.icon}
            </span>
            <h3>{PATH_INFO.theory.title}</h3>
            <p>{PATH_INFO.theory.description}</p>
            <span className="sl-academy-path-meta">
              {progressLoading
                ? 'Loading progress…'
                : `${theoryProgress.completed}/${theoryProgress.total} lessons done · ${theoryProgress.percent}%`}
            </span>
            <div className="sl-academy-progress-track" aria-hidden="true">
              <span
                style={{
                  width: `${progressLoading ? 0 : theoryProgress.percent}%`
                }}
              />
            </div>
            <button
              type="button"
              className="sl-academy-play sl-academy-path-button"
              onClick={() => setPath('theory')}
            >
              {theoryProgress.completed > 0
                ? 'Continue learning'
                : 'Start learning'}{' '}
              <span aria-hidden="true">→</span>
            </button>
          </article>

          <article className="sl-academy-path-card">
            <span className="sl-academy-track-icon" aria-hidden="true">
              {PATH_INFO.instrument.icon}
            </span>
            <h3>{PATH_INFO.instrument.title}</h3>
            <p>{PATH_INFO.instrument.description}</p>
            <span className="sl-academy-path-meta">
              Piano · Guitar · Bass · Drums
              {!progressLoading
                ? ` — ${instrumentProgress.completed}/${instrumentProgress.total} lessons done`
                : ''}
            </span>
            <div className="sl-academy-progress-track" aria-hidden="true">
              <span
                style={{
                  width: `${
                    progressLoading
                      ? 0
                      : Math.round(
                          (instrumentProgress.completed /
                            Math.max(instrumentProgress.total, 1)) *
                            100
                        )
                  }%`
                }}
              />
            </div>
            <button
              type="button"
              className="sl-academy-play sl-academy-path-button"
              onClick={() => {
                setPath('instrument')
                setSelectedInstrument(null)
              }}
            >
              Choose an instrument <span aria-hidden="true">→</span>
            </button>
          </article>

          <article className="sl-academy-path-card">
            <span className="sl-academy-track-icon" aria-hidden="true">
              {PATH_INFO.ministry.icon}
            </span>
            <h3>{PATH_INFO.ministry.title}</h3>
            <p>{PATH_INFO.ministry.description}</p>
            <span className="sl-academy-path-meta">
              6 courses · Sample lesson available
              {!progressLoading
                ? ` — ${ministryProgress.completed}/${ministryProgress.total} sample lesson done`
                : ''}
            </span>
            <div className="sl-academy-progress-track" aria-hidden="true">
              <span
                style={{
                  width: `${progressLoading ? 0 : ministryProgress.percent}%`
                }}
              />
            </div>
            <button
              type="button"
              className="sl-academy-play sl-academy-path-button"
              onClick={() => setPath('ministry')}
            >
              {ministryProgress.completed > 0
                ? 'Continue learning'
                : 'Open the path'}{' '}
              <span aria-hidden="true">→</span>
            </button>
          </article>
        </div>
      </section>
    </main>
  )
}
