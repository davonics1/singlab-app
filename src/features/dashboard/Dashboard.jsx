import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../supabase'
import {
  ACADEMY_LESSON_TOTAL,
  ACADEMY_TRACKS,
  getCompletedLessonIds,
  getTrackProgress
} from '../academy/curriculum'
import './Dashboard.css'

function getGreetingName(user) {
  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'there'

  return fullName.trim().split(/\s+/)[0]
}

function formatActivityDate(value) {
  if (!value) return 'Recently'
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Recently'

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  })
}

function getActivityDescription(activity) {
  if (activity.activity_type === 'lesson_completed') {
    return {
      label: 'Lesson completed',
      detail: activity.title || 'Music Theory Academy',
      icon: '✓'
    }
  }

  if (activity.activity_type === 'practice_answered') {
    const mode = activity.metadata?.mode_label || activity.title || 'Practice'
    const correct = activity.metadata?.is_correct === true

    return {
      label: correct ? 'Correct answer' : 'Practice attempt',
      detail: mode,
      icon: correct ? '✓' : '♪'
    }
  }

  if (activity.activity_type === 'practice_session_completed') {
    return {
      label: 'Practice session completed',
      detail: activity.title || 'Practice',
      icon: '♪'
    }
  }

  return {
    label: 'Learning activity',
    detail: activity.title || activity.source || 'SingLab',
    icon: '•'
  }
}

export default function Dashboard({ user, navigateTo }) {
  const [activities, setActivities] = useState([])
  const [completedLessonIds, setCompletedLessonIds] = useState([])
  const [totals, setTotals] = useState({
    practiceAttempts: 0,
    correctAnswers: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true

    async function loadLearningActivity() {
      if (!user?.id) {
        setActivities([])
        setCompletedLessonIds([])
        setTotals({ practiceAttempts: 0, correctAnswers: 0 })
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      // Exact statistics must not be derived from a capped page of
      // recent rows (the previous 500-row limit silently undercounted
      // long-time users). Totals come from count queries; completed
      // lesson ids are bounded by the curriculum (and the unique
      // lesson index), so fetching them all stays small. The rows
      // fetch only needs the latest few for the activity list.
      const [recentResult, lessonsResult, attemptsResult, correctResult] =
        await Promise.all([
          supabase
            .from('learning_activity')
            .select(
              'id, activity_type, source, item_id, title, metadata, created_at'
            )
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(6),
          supabase
            .from('learning_activity')
            .select('item_id')
            .eq('user_id', user.id)
            .eq('activity_type', 'lesson_completed'),
          supabase
            .from('learning_activity')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('activity_type', 'practice_answered'),
          supabase
            .from('learning_activity')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('activity_type', 'practice_answered')
            .eq('metadata->>is_correct', 'true')
        ])

      if (!isActive) return

      const queryError =
        recentResult.error ||
        lessonsResult.error ||
        attemptsResult.error ||
        correctResult.error

      if (queryError) {
        setError('We could not load your learning history. Please try again.')
        setActivities([])
        setCompletedLessonIds([])
        setTotals({ practiceAttempts: 0, correctAnswers: 0 })
      } else {
        setActivities(recentResult.data || [])
        setCompletedLessonIds(
          getCompletedLessonIds(
            (lessonsResult.data || []).map(row => row.item_id)
          )
        )
        setTotals({
          practiceAttempts: attemptsResult.count || 0,
          correctAnswers: correctResult.count || 0
        })
      }

      setLoading(false)
    }

    loadLearningActivity()

    return () => {
      isActive = false
    }
  }, [user?.id])

  const stats = useMemo(() => {
    const practiceAttempts = totals.practiceAttempts
    const correctAnswers = totals.correctAnswers
    const accuracy = practiceAttempts
      ? Math.round((correctAnswers / practiceAttempts) * 100)
      : 0

    return {
      completedLessons: completedLessonIds.length,
      completedLessonIds,
      practiceAttempts,
      correctAnswers,
      accuracy
    }
  }, [completedLessonIds, totals])

  const recentActivities = activities.slice(0, 6)
  const lessonProgress = Math.min(
    100,
    Math.round((stats.completedLessons / ACADEMY_LESSON_TOTAL) * 100)
  )

  const hasLearningHistory = activities.length > 0
  const greetingName = getGreetingName(user)

  return (
    <section className="feature-page sl-dashboard">
      <div className="sl-dashboard-heading">
        <div>
          <span className="sl-dashboard-eyebrow">YOUR SINGLAB SPACE</span>
          <h1>Welcome back, {greetingName}</h1>
          <p>
            Your learning, practice and progress, all in one place.
          </p>
        </div>
        <button
          type="button"
          className="sl-dashboard-refresh"
          onClick={() => window.location.reload()}
          aria-label="Refresh dashboard"
          title="Refresh dashboard"
        >
          ↻
        </button>
      </div>

      {error && (
        <div className="sl-dashboard-message sl-dashboard-error" role="alert">
          {error}
        </div>
      )}

      <div className="sl-dashboard-section-heading">
        <div>
          <span className="sl-dashboard-eyebrow">AT A GLANCE</span>
          <h2>Your learning overview</h2>
        </div>
        {loading && <span className="sl-dashboard-loading">Updating…</span>}
      </div>

      <div className="sl-dashboard-stats">
        <article className="sl-dashboard-stat">
          <span className="sl-dashboard-stat-icon">✦</span>
          <span className="sl-dashboard-stat-label">Lessons completed</span>
          <strong>{loading ? '—' : stats.completedLessons}</strong>
          <span className="sl-dashboard-stat-note">
            Out of {ACADEMY_LESSON_TOTAL} Academy lessons
          </span>
        </article>

        <article className="sl-dashboard-stat">
          <span className="sl-dashboard-stat-icon">♫</span>
          <span className="sl-dashboard-stat-label">Practice attempts</span>
          <strong>{loading ? '—' : stats.practiceAttempts}</strong>
          <span className="sl-dashboard-stat-note">
            Answers recorded
          </span>
        </article>

        <article className="sl-dashboard-stat">
          <span className="sl-dashboard-stat-icon">◎</span>
          <span className="sl-dashboard-stat-label">Practice accuracy</span>
          <strong>
            {loading
              ? '—'
              : stats.practiceAttempts
                ? `${stats.accuracy}%`
                : '—'}
          </strong>
          <span className="sl-dashboard-stat-note">
            {loading
              ? 'Based on your answers'
              : stats.practiceAttempts
                ? `${stats.correctAnswers} correct answers`
                : 'Complete a practice question to begin'}
          </span>
        </article>
      </div>

      <div className="sl-dashboard-main-grid">
        <section className="sl-dashboard-panel sl-dashboard-progress-panel">
          <div className="sl-dashboard-panel-heading">
            <div>
              <span className="sl-dashboard-eyebrow">KEEP BUILDING</span>
              <h2>Academy progress</h2>
            </div>
            <span className="sl-dashboard-progress-count">
              {loading ? '—' : `${stats.completedLessons}/${ACADEMY_LESSON_TOTAL}`}
            </span>
          </div>

          <div
            className="sl-dashboard-progress-track"
            role="progressbar"
            aria-label="Academy lesson completion"
            aria-valuemin="0"
            aria-valuemax={ACADEMY_LESSON_TOTAL}
            aria-valuenow={loading ? 0 : Math.min(stats.completedLessons, ACADEMY_LESSON_TOTAL)}
          >
            <span style={{ width: loading ? '0%' : `${lessonProgress}%` }} />
          </div>

          <div className="sl-dashboard-progress-meta">
            <span>{loading ? 'Loading progress' : `${lessonProgress}% completed`}</span>
            <span>{ACADEMY_LESSON_TOTAL} lessons</span>
          </div>

          <div className="sl-dashboard-track-progress" aria-label="Progress by Academy track">
            {ACADEMY_TRACKS.map(track => {
              const progress = getTrackProgress(stats.completedLessonIds, track.id)
              return (
                <div className="sl-dashboard-track-row" key={track.id}>
                  <span>{track.shortTitle}</span>
                  <div className="sl-dashboard-track-track" aria-hidden="true">
                    <span style={{ width: loading ? '0%' : `${progress.percent}%` }} />
                  </div>
                  <strong>{loading ? '—' : `${progress.completed}/${progress.total}`}</strong>
                </div>
              )
            })}
          </div>

          <p className="sl-dashboard-panel-copy">
            Every completed lesson adds another piece to your music theory foundation.
          </p>

          <button
            type="button"
            className="sl-dashboard-action"
            onClick={() => navigateTo('academy')}
          >
            {stats.completedLessons > 0 ? 'Continue learning' : 'Explore the Academy'}
            <span aria-hidden="true">↗</span>
          </button>
        </section>

        <section className="sl-dashboard-panel sl-dashboard-next-panel">
          <span className="sl-dashboard-eyebrow">YOUR NEXT STEP</span>
          <h2>{stats.practiceAttempts ? 'Keep your ears active' : 'Start with a quick exercise'}</h2>
          <p>
            {stats.practiceAttempts
              ? 'A little focused practice goes a long way. Pick up where you left off.'
              : 'Try a short music exercise and your practice history will start taking shape here.'}
          </p>
          <button
            type="button"
            className="sl-dashboard-action sl-dashboard-action-primary"
            onClick={() => navigateTo('practice')}
          >
            Go to Practice
            <span aria-hidden="true">↗</span>
          </button>
          <button
            type="button"
            className="sl-dashboard-secondary-action"
            onClick={() => navigateTo('find-key')}
          >
            Find the key of a song
          </button>
        </section>
      </div>

      <section className="sl-dashboard-panel sl-dashboard-activity-panel">
        <div className="sl-dashboard-panel-heading">
          <div>
            <span className="sl-dashboard-eyebrow">YOUR RECENT WORK</span>
            <h2>Recent activity</h2>
          </div>
          <span className="sl-dashboard-activity-caption">
            Latest {Math.min(recentActivities.length, 6)}
          </span>
        </div>

        {loading ? (
          <div className="sl-dashboard-empty">
            <span className="sl-dashboard-empty-icon">◷</span>
            <p>Loading your learning history…</p>
          </div>
        ) : recentActivities.length ? (
          <div className="sl-dashboard-activity-list">
            {recentActivities.map(activity => {
              const description = getActivityDescription(activity)

              return (
                <div className="sl-dashboard-activity-item" key={activity.id}>
                  <span className="sl-dashboard-activity-icon">
                    {description.icon}
                  </span>
                  <div className="sl-dashboard-activity-copy">
                    <strong>{description.label}</strong>
                    <span>{description.detail}</span>
                  </div>
                  <time dateTime={activity.created_at}>
                    {formatActivityDate(activity.created_at)}
                  </time>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="sl-dashboard-empty">
            <span className="sl-dashboard-empty-icon">♫</span>
            <h3>Your learning story starts here</h3>
            <p>
              Complete an Academy lesson or answer a Practice question.
              Your activity will appear here automatically.
            </p>
            <div className="sl-dashboard-empty-actions">
              <button
                type="button"
                className="sl-dashboard-action"
                onClick={() => navigateTo('academy')}
              >
                Visit Academy
              </button>
              <button
                type="button"
                className="sl-dashboard-secondary-action"
                onClick={() => navigateTo('practice')}
              >
                Try Practice
              </button>
            </div>
          </div>
        )}
      </section>

      {!loading && !hasLearningHistory && (
        <p className="sl-dashboard-footnote">
          Your dashboard updates as you learn and practise while signed in.
        </p>
      )}
    </section>
  )
}
