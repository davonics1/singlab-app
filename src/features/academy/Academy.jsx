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
  ACADEMY_LEVELS,
  ACADEMY_LESSON_TOTAL,
  ACADEMY_TRACKS,
  getAdjacentLessons,
  getCompletedLessonIds,
  getLessonModule,
  getLessonsByModule,
  getLessonsByTrack,
  getNextLesson,
  getTrackById,
  getTrackModules,
  getTrackProgress
} from './curriculum'
import { LessonVisual } from './AcademyVisuals'
import './Academy.css'

const LEVEL_FILTERS = ['All', ...ACADEMY_LEVELS]

function playPitchedNote(midi, instrument = 'piano') {
  if (instrument === 'bass') return playExpandedInstrumentNote(midi, 'bass')
  return playInstrumentNote(midi, instrument === 'guitar' ? 'guitar' : 'piano')
}

function LessonView({
  lesson,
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
      <button className="sl-academy-back" type="button" onClick={onBack}>← All lessons</button>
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
  const [selectedTrack, setSelectedTrack] = useState('all')
  const [level, setLevel] = useState('All')
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [completed, setCompleted] = useState([])
  const [progressLoading, setProgressLoading] = useState(true)
  const [savingLesson, setSavingLesson] = useState(false)
  const [progressError, setProgressError] = useState('')

  // Entering a path from the entry card or the track filter. For
  // in-development paths (Music Minister Training) the level filter
  // resets to All so the full course structure is always visible —
  // the Beginner sample lesson plus every Coming soon course —
  // whatever level was selected before. Other tracks keep the
  // user's level selection untouched.
  function enterTrack(trackId) {
    setSelectedTrack(trackId)
    if (getTrackById(trackId)?.inDevelopment) setLevel('All')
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
  const nextLesson = useMemo(
    () => getNextLesson(completed, selectedTrack),
    [completed, selectedTrack]
  )

  const moduleGroups = useMemo(() => {
    const tracksToShow =
      selectedTrack === 'all'
        ? ACADEMY_TRACKS
        : [getTrackById(selectedTrack)].filter(Boolean)

    return tracksToShow.flatMap(track =>
      getTrackModules(track.id).map((module, courseIndex) => {
        const lessons = getLessonsByModule(module.id).filter(
          lesson => level === 'All' || lesson.level === level
        )
        if (!lessons.length) {
          // In-development paths show their full course structure:
          // courses without published lessons appear as "Coming soon"
          // instead of disappearing from the path entirely.
          const matchesLevelFilter = level === 'All' || module.level === level
          if (!track.inDevelopment || !matchesLevelFilter) return null
          return {
            track,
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
          track,
          module,
          lessons,
          completed: moduleCompleted,
          courseNumber: courseIndex + 1,
          isComingSoon: false
        }
      }).filter(Boolean)
    )
  }, [selectedTrack, level, completedSet])

  // The in-development path (Music Minister Training) is featured
  // separately on the entry screen so it is easy to find and enter,
  // and is excluded from the instrument track grid below.
  const featuredTrack = ACADEMY_TRACKS.find(track => track.inDevelopment) || null
  const featuredProgress = featuredTrack
    ? getTrackProgress(completed, featuredTrack.id)
    : null
  const featuredSampleLesson = featuredTrack
    ? getLessonsByTrack(featuredTrack.id)[0] || null
    : null
  const featuredCourses = featuredTrack ? getTrackModules(featuredTrack.id) : []

  if (selectedLesson) {
    return (
      <main className="sl-academy">
        <LessonView
          key={selectedLesson.id}
          lesson={selectedLesson}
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

  return (
    <main className="sl-academy">
      <header className="sl-academy-header">
        <div>
          <span className="sl-academy-eyebrow">SINGLAB LEARN</span>
          <h1>Music, made understandable.</h1>
          <p>
            Choose a learning path: structured instrument tracks for
            fundamentals, piano, guitar, bass and drums — or Music
            Minister Training for Christian church worship ministry.
            Learn through sound, interactive diagrams, guided practice and
            short applied challenges.
          </p>
        </div>
        <div className="sl-academy-progress">
          <span className="sl-academy-progress-number">
            {progressLoading ? '…' : `${globalProgress.completed}/${ACADEMY_LESSON_TOTAL}`}
          </span>
          <span>Lessons completed</span>
          <div className="sl-academy-progress-track">
            <span style={{ width: `${progressLoading ? 0 : globalProgress.percent}%` }} />
          </div>
          <small>Across all Academy tracks</small>
        </div>
      </header>

      {progressError && <p className="sl-academy-feedback is-incorrect" role="alert">{progressError}</p>}

      <section className="sl-academy-start" aria-label="Continue learning">
        <div className="sl-academy-start-icon" aria-hidden="true">♫</div>
        <div>
          <span className="sl-academy-section-kicker">CONTINUE YOUR PATH</span>
          {nextLesson ? (
            <>
              <h2>{nextLesson.title}</h2>
              <p>
                {getTrackById(nextLesson.trackId)?.title} · {nextLesson.level} ·{' '}
                {getLessonModule(nextLesson)?.title} · {nextLesson.duration}
              </p>
            </>
          ) : (
            <>
              <h2>Every lesson is complete — excellent work.</h2>
              <p>Review any lesson below to keep your ears and hands sharp.</p>
            </>
          )}
        </div>
        {nextLesson && (
          <button
            type="button"
            className="sl-academy-play sl-academy-start-button"
            onClick={() => setSelectedLesson(nextLesson)}
          >
            Open next lesson <span aria-hidden="true">→</span>
          </button>
        )}
      </section>

      <section aria-labelledby="academy-tracks-heading">
        <div className="sl-academy-section-heading">
          <div>
            <span className="sl-academy-eyebrow">SINGLAB LEARNING PATHS</span>
            <h2 id="academy-tracks-heading">Choose your learning path</h2>
          </div>
        </div>

        <p className="sl-academy-path-intro">
          Instrument tracks build playing skills step by step. Music
          Minister Training builds the wider skills of serving in church
          through music. Pick the path that fits where you want to grow —
          you can explore the others any time.
        </p>

        {featuredTrack && (
          <article
            className={`sl-academy-ministry-card ${selectedTrack === featuredTrack.id ? 'is-active' : ''}`}
          >
            <div className="sl-academy-ministry-main">
              <span className="sl-academy-eyebrow">
                New path · Christian church worship ministry
              </span>
              <h3>{featuredTrack.title}</h3>
              <p>{featuredTrack.description}</p>
              <ol className="sl-academy-ministry-courses">
                {featuredCourses.map((course, index) => (
                  <li key={course.id}>
                    <span>{index + 1}</span>
                    <strong>{course.title}</strong>
                    {getLessonsByModule(course.id).length > 0 && (
                      <em>Sample lesson available</em>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <div className="sl-academy-ministry-actions">
              <span>
                {featuredProgress.completed}/{featuredProgress.total} sample
                lessons completed
              </span>
              <button
                type="button"
                className="sl-academy-play"
                onClick={() => enterTrack(featuredTrack.id)}
                aria-pressed={selectedTrack === featuredTrack.id}
              >
                {selectedTrack === featuredTrack.id
                  ? 'Viewing this path'
                  : 'Enter this path'}{' '}
                <span aria-hidden="true">→</span>
              </button>
              {featuredSampleLesson && (
                <button
                  type="button"
                  className="sl-academy-ministry-sample"
                  onClick={() => setSelectedLesson(featuredSampleLesson)}
                >
                  Open the sample lesson <span aria-hidden="true">→</span>
                </button>
              )}
            </div>
          </article>
        )}

        <h3 className="sl-academy-path-subheading">
          Instrument &amp; theory tracks
        </h3>

        <div className="sl-academy-track-grid">
          <button
            type="button"
            className={`sl-academy-track-card ${selectedTrack === 'all' ? 'is-active' : ''}`}
            onClick={() => setSelectedTrack('all')}
            aria-pressed={selectedTrack === 'all'}
          >
            <span className="sl-academy-track-icon" aria-hidden="true">♫</span>
            <strong>All tracks</strong>
            <span>{ACADEMY_LESSON_TOTAL} lessons</span>
            <small>{globalProgress.completed} completed · {globalProgress.percent}%</small>
          </button>

          {ACADEMY_TRACKS.filter(track => track.id !== featuredTrack?.id).map(track => {
            const progress = getTrackProgress(completed, track.id)
            const isActive = selectedTrack === track.id
            return (
              <button
                type="button"
                key={track.id}
                className={`sl-academy-track-card ${isActive ? 'is-active' : ''}`}
                onClick={() => setSelectedTrack(track.id)}
                aria-pressed={isActive}
              >
                <span className="sl-academy-track-icon" aria-hidden="true">{track.icon}</span>
                <strong>{track.shortTitle}</strong>
                <span>{progress.total} lessons</span>
                <small>{progress.completed} completed · {progress.percent}%</small>
              </button>
            )
          })}
        </div>

        {selectedTrack !== 'all' && (
          <p className="sl-academy-track-description">
            {getTrackById(selectedTrack)?.description}
          </p>
        )}
      </section>

      <div className="sl-academy-section-heading sl-academy-filter-heading">
        <div>
          <span className="sl-academy-eyebrow">PROGRESSIVE MODULES</span>
          <h2>Explore lessons</h2>
        </div>
        <div className="sl-academy-filters" aria-label="Filter Academy by track and level">
          <span className="sl-academy-filter-label">Track</span>
          <button
            type="button"
            className={selectedTrack === 'all' ? 'active' : ''}
            onClick={() => setSelectedTrack('all')}
            aria-pressed={selectedTrack === 'all'}
          >
            All tracks
          </button>
          {ACADEMY_TRACKS.map(track => (
            <button
              type="button"
              key={track.id}
              className={selectedTrack === track.id ? 'active' : ''}
              onClick={() => enterTrack(track.id)}
              aria-pressed={selectedTrack === track.id}
            >
              {track.shortTitle}
            </button>
          ))}
          <span className="sl-academy-filter-label">Level</span>
          {LEVEL_FILTERS.map(item => (
            <button
              type="button"
              key={item}
              className={level === item ? 'active' : ''}
              onClick={() => setLevel(item)}
              aria-pressed={level === item}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {moduleGroups.length === 0 && (
        <p className="sl-academy-empty">No lessons match those filters yet.</p>
      )}

      {moduleGroups.map(({ track, module, lessons: moduleLessons, completed: moduleCompletedCount, courseNumber, isComingSoon }) => (
        <section className="sl-academy-module" key={module.id}>
          <div className="sl-academy-module-heading">
            <div>
              <span className="sl-academy-eyebrow">
                {track.shortTitle}
                {track.inDevelopment ? ` · Course ${courseNumber}` : ''} · {module.level}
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
                      {track.shortTitle} {String(lesson.trackOrder).padStart(2, '0')}
                    </span>
                    <span className={`sl-academy-level ${isComplete ? 'is-complete' : ''}`}>
                      {isComplete ? '✓ ' : ''}{lesson.level}
                    </span>
                  </div>
                  <span className="sl-academy-card-category">{module.title}</span>
                  <h3>{lesson.title}</h3>
                  <p>{lesson.summary}</p>
                  <div className="sl-academy-card-footer">
                    <span>{lesson.duration}</span>
                    <button type="button" onClick={() => setSelectedLesson(lesson)}>
                      {isComplete ? 'Review lesson' : 'Start lesson'} <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          )}
        </section>
      ))}
    </main>
  )
}
