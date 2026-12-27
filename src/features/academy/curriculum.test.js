import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ACADEMY_LESSONS,
  ACADEMY_LESSON_ID_SET,
  ACADEMY_LESSON_TOTAL,
  ACADEMY_LEVELS,
  ACADEMY_MODULES,
  ACADEMY_TRACKS,
  getCompletedLessonCount,
  getCompletedLessonIds,
  getLessonById,
  getLessonsByTrack,
  getModuleById,
  getNextLesson,
  getTrackProgress,
  validateAcademyCurriculum
} from './curriculum.js'
import { DRUM_PADS } from '../instruments/drum-kit/drumKitSounds.js'

const ORIGINAL_LESSON_IDS = [
  'notes',
  'pitch',
  'steps',
  'sharps-flats',
  'rhythm-time',
  'major-scale',
  'minor-scale',
  'intervals',
  'triads',
  'major-minor',
  'progressions',
  'musical-terms',
  'keys',
  'transpose'
]

test('expanded curriculum has five tracks and progressive levels', () => {
  assert.deepEqual(
    ACADEMY_TRACKS.map(track => track.id),
    ['fundamentals', 'piano', 'guitar', 'bass', 'drums']
  )
  assert.equal(ACADEMY_LESSON_TOTAL, 62)
  assert.equal(ACADEMY_LESSONS.length, ACADEMY_LESSON_TOTAL)

  for (const track of ACADEMY_TRACKS) {
    for (const level of ACADEMY_LEVELS) {
      const count = ACADEMY_LESSONS.filter(
        lesson => lesson.trackId === track.id && lesson.level === level
      ).length
      assert.ok(count >= 2, `${track.id}/${level} should have at least two lessons`)
    }
  }
})

test('curriculum references are valid and complete', () => {
  assert.deepEqual(validateAcademyCurriculum(), [])

  for (const lesson of ACADEMY_LESSONS) {
    const module = getModuleById(lesson.moduleId)
    assert.ok(module, `${lesson.id} should reference a module`)
    assert.equal(module.trackId, lesson.trackId)
    assert.equal(module.level, lesson.level)
    assert.ok(lesson.visual.type, `${lesson.id} should have a visual`)
    assert.ok(lesson.demo.label, `${lesson.id} should label its audio demo`)
    assert.ok(lesson.exercise.steps.length >= 3, `${lesson.id} needs a guided exercise`)
    assert.ok(lesson.challenge.prompt, `${lesson.id} needs an applied challenge`)
    assert.ok(lesson.challenge.steps.length >= 3, `${lesson.id} needs challenge steps`)
  }
})

test('original fundamentals lesson IDs are preserved for saved progress', () => {
  for (const id of ORIGINAL_LESSON_IDS) {
    const lesson = getLessonById(id)
    assert.ok(lesson, `missing preserved lesson ${id}`)
    assert.equal(lesson.trackId, 'fundamentals')
    assert.ok(ACADEMY_LESSON_ID_SET.has(id))
  }
})

test('progress helpers count distinct valid curriculum completions', () => {
  const completed = ['notes', 'notes', 'not-a-real-lesson', 'piano-find-c', 'keys']

  assert.deepEqual(getCompletedLessonIds(completed), ['notes', 'piano-find-c', 'keys'])
  assert.equal(getCompletedLessonCount(completed), 3)
  assert.deepEqual(getTrackProgress(completed, 'fundamentals'), {
    completed: 2,
    total: 14,
    percent: 14
  })
  assert.equal(getTrackProgress(completed, 'piano').completed, 1)
  assert.equal(getNextLesson(completed, 'fundamentals')?.id, 'pitch')
})

test('Academy content avoids traditional staff notation', () => {
  const content = JSON.stringify({
    tracks: ACADEMY_TRACKS,
    modules: ACADEMY_MODULES,
    lessons: ACADEMY_LESSONS
  }).toLowerCase()

  for (const forbidden of [
    'staff',
    'sheet music',
    'treble clef',
    'bass clef',
    'notation',
    '𝄞',
    '𝄢',
    '𝅘𝅥'
  ]) {
    assert.equal(content.includes(forbidden), false, `found forbidden content: ${forbidden}`)
  }
})

test('instrument tracks use appropriate interactive visual types', () => {
  const allowedByTrack = {
    fundamentals: new Set(['piano-keyboard', 'piano-chord', 'rhythm-grid']),
    piano: new Set(['piano-keyboard', 'piano-chord']),
    guitar: new Set(['guitar-chord', 'fretboard', 'rhythm-grid']),
    bass: new Set(['fretboard', 'tab', 'rhythm-grid']),
    drums: new Set(['drum-kit', 'rhythm-grid'])
  }

  for (const lesson of ACADEMY_LESSONS) {
    assert.ok(
      allowedByTrack[lesson.trackId].has(lesson.visual.type),
      `${lesson.id} uses unexpected visual ${lesson.visual.type}`
    )
  }
})

test('demo and visual references stay within playable ranges', () => {
  const assertPlayableNotes = (notes, lessonId) => {
    for (const note of notes) {
      assert.ok(Number.isFinite(note) && note >= 20 && note <= 90, `${lessonId} has playable note ${note}`)
    }
  }

  for (const lesson of ACADEMY_LESSONS) {
    if (lesson.demo.kind === 'notes') assertPlayableNotes(lesson.demo.notes, lesson.id)
    if (lesson.demo.kind === 'chords') {
      lesson.demo.chords.forEach(chord => {
        assert.ok(chord.length > 0, `${lesson.id} should not have empty demo chords`)
        assertPlayableNotes(chord, lesson.id)
      })
    }
    if (lesson.demo.kind === 'pattern') {
      for (const event of lesson.demo.events) {
        assert.ok(event.step >= 0 && event.step < lesson.demo.steps, `${lesson.id} pattern step out of range`)
      }
    }

    const visual = lesson.visual
    if (visual.type === 'piano-keyboard') {
      for (const midi of visual.highlightMidis) {
        assert.ok(midi >= visual.startMidi && midi <= visual.endMidi, `${lesson.id} keyboard highlight out of range`)
      }
    }
    if (visual.type === 'fretboard') {
      for (const highlight of visual.highlights) {
        assert.ok(visual.strings[highlight.string], `${lesson.id} fretboard string out of range`)
        assert.ok(visual.frets.includes(highlight.fret), `${lesson.id} fretboard highlight out of range`)
      }
    }
    if (visual.type === 'tab') {
      for (const event of visual.events) {
        assert.ok(visual.strings[event.string], `${lesson.id} tab string out of range`)
        assert.ok(event.step >= 0 && event.step < visual.steps, `${lesson.id} tab step out of range`)
        assert.ok(event.fret >= 0 && event.fret <= 24, `${lesson.id} tab fret out of range`)
      }
    }
    if (visual.type === 'rhythm-grid') {
      for (const row of visual.rows) {
        assert.equal(row.steps.length, visual.steps, `${lesson.id} rhythm row length mismatch`)
      }
    }
  }
})

test('drum demo events reference existing pads', () => {
  const padIds = new Set(DRUM_PADS.map(pad => pad.id))

  for (const lesson of getLessonsByTrack('drums')) {
    assert.equal(lesson.demo.kind, 'pattern', `${lesson.id} should use a rhythm pattern demo`)
    assert.ok(lesson.demo.events.length > 0, `${lesson.id} should have drum events`)
    for (const event of lesson.demo.events) {
      assert.ok(padIds.has(event.padId), `${lesson.id} references unknown pad ${event.padId}`)
      assert.ok(event.step >= 0 && event.step < lesson.demo.steps)
    }
  }
})
