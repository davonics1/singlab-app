// Shared dynamic curriculum source for the Music Theory Academy.
//
// Academy pages, track progress and My Learning totals all derive from
// this module. Lesson IDs for the original fundamentals lessons are
// preserved so existing Supabase completion records remain valid.

import { fundamentalsLessons } from './curriculum/fundamentals.js'
import { pianoLessons } from './curriculum/piano.js'
import { guitarLessons } from './curriculum/guitar.js'
import { bassLessons } from './curriculum/bass.js'
import { drumsLessons } from './curriculum/drums.js'
import { musicMinistryLessons } from './curriculum/music-ministry.js'

export const ACADEMY_LEVELS = ['Beginner', 'Intermediate', 'Advanced']

export const ACADEMY_TRACKS = [
  {
    id: 'fundamentals',
    title: 'Shared Music Fundamentals',
    shortTitle: 'Fundamentals',
    icon: '♫',
    description:
      'The shared language of pitch, rhythm, scales, chords and key used by every instrument track.'
  },
  {
    id: 'piano',
    title: 'Piano Academy',
    shortTitle: 'Piano',
    icon: '▥',
    description:
      'Keyboard landmarks, hand shapes, scales, harmony and accompaniment patterns.'
  },
  {
    id: 'guitar',
    title: 'Guitar Academy',
    shortTitle: 'Guitar',
    icon: '♬',
    description:
      'String geography, open and movable chords, scale boxes, voicings and rhythm guitar.'
  },
  {
    id: 'bass',
    title: 'Bass Guitar Academy',
    shortTitle: 'Bass',
    icon: '♩',
    description:
      'Low-end role, roots and grooves, walking lines, arpeggios and improvised basslines.'
  },
  {
    id: 'drums',
    title: 'Drums Academy',
    shortTitle: 'Drums',
    icon: '◎',
    description:
      'Kit layout, posture, backbeats, fills, dynamics, independence and phrasing.'
  },
  {
    id: 'music-ministry',
    title: 'Music Minister Training',
    shortTitle: 'Music Ministry',
    icon: '✝',
    description:
      'Training for Christian church worship ministry: understanding the calling, musical foundations, vocal development, leading congregational singing, working with a worship team and preparing well-planned services.',
    // Published progressively, course by course. The Academy entry
    // features this path separately and shows unpublished courses as
    // "Coming soon" (see Academy.jsx).
    inDevelopment: true
  }
]

export const ACADEMY_MODULES = [
  // Shared Music Fundamentals
  { id: 'fundamentals-sound-pitch', trackId: 'fundamentals', level: 'Beginner', order: 1, title: 'Sound and Pitch', description: 'Note names, octaves, semitones, sharps and flats.' },
  { id: 'fundamentals-rhythm-language', trackId: 'fundamentals', level: 'Beginner', order: 2, title: 'Rhythm and Musical Language', description: 'Pulse, tempo, beat grouping and essential vocabulary.' },
  { id: 'fundamentals-scales-intervals', trackId: 'fundamentals', level: 'Intermediate', order: 1, title: 'Scales and Intervals', description: 'Major/minor patterns and pitch distance.' },
  { id: 'fundamentals-chords-movement', trackId: 'fundamentals', level: 'Intermediate', order: 2, title: 'Chords and Harmonic Movement', description: 'Triads, major/minor colour and chord progressions.' },
  { id: 'fundamentals-keys-transposition', trackId: 'fundamentals', level: 'Advanced', order: 1, title: 'Keys and Transposition', description: 'Tonal centres, resolution and moving patterns between keys.' },

  // Piano Academy
  { id: 'piano-keyboard-geography', trackId: 'piano', level: 'Beginner', order: 1, title: 'Keyboard Geography', description: 'Find C, white-key names and black-key groups.' },
  { id: 'piano-first-patterns', trackId: 'piano', level: 'Beginner', order: 2, title: 'First Hand Patterns', description: 'Finger numbers, five-finger position and two-hand pulse.' },
  { id: 'piano-chords', trackId: 'piano', level: 'Intermediate', order: 1, title: 'Piano Chords', description: 'Triad hand shapes and inversions for smooth movement.' },
  { id: 'piano-scales-arpeggios', trackId: 'piano', level: 'Intermediate', order: 2, title: 'Scales and Broken Chords', description: 'One-octave patterns and flowing chord-tone patterns.' },
  { id: 'piano-harmony', trackId: 'piano', level: 'Advanced', order: 1, title: 'Harmony at the Keyboard', description: 'Turnarounds and open/close voicings.' },
  { id: 'piano-musicality', trackId: 'piano', level: 'Advanced', order: 2, title: 'Accompaniment and Transposition', description: 'Support melodies and move patterns to singer-friendly keys.' },

  // Guitar Academy
  { id: 'guitar-map', trackId: 'guitar', level: 'Beginner', order: 1, title: 'Guitar Map', description: 'String names, frets, landmarks and octave positions.' },
  { id: 'guitar-first-chords', trackId: 'guitar', level: 'Beginner', order: 2, title: 'First Chords and Strumming', description: 'Open shapes, steady strumming, accents and mutes.' },
  { id: 'guitar-movable-shapes', trackId: 'guitar', level: 'Intermediate', order: 1, title: 'Movable Shapes', description: 'Barre chords and root/fifth power shapes.' },
  { id: 'guitar-scale-boxes', trackId: 'guitar', level: 'Intermediate', order: 2, title: 'Scale Boxes and Chord Tones', description: 'Pentatonic geography with reliable chord-tone targets.' },
  { id: 'guitar-extended-harmony', trackId: 'guitar', level: 'Advanced', order: 1, title: 'Extended Harmony', description: 'Seventh voicings and smooth voice leading.' },
  { id: 'guitar-improvisation', trackId: 'guitar', level: 'Advanced', order: 2, title: 'Improvisation and Rhythm Guitar', description: 'Phrase building, accents, mutes and dynamics.' },

  // Bass Guitar Academy
  { id: 'bass-role-strings', trackId: 'bass', level: 'Beginner', order: 1, title: 'Bass Role and Strings', description: 'Four strings, first position and landmark notes.' },
  { id: 'bass-groove-foundations', trackId: 'bass', level: 'Beginner', order: 2, title: 'Groove Foundations', description: 'Root grooves and counting four-beat bars.' },
  { id: 'bass-harmony-foundations', trackId: 'bass', level: 'Intermediate', order: 1, title: 'Harmony Foundations', description: 'Roots, fifths, octaves and major/minor colour notes.' },
  { id: 'bass-walking-movement', trackId: 'bass', level: 'Intermediate', order: 2, title: 'Walking and Movement', description: 'Stepwise approaches and relaxed position shifts.' },
  { id: 'bass-advanced-lines', trackId: 'bass', level: 'Advanced', order: 1, title: 'Advanced Lines', description: 'Arpeggios, syncopation and ghost-note texture.' },
  { id: 'bass-style-improvisation', trackId: 'bass', level: 'Advanced', order: 2, title: 'Style and Improvisation', description: 'Motivic basslines and transposing grooves by interval.' },

  // Drums Academy
  { id: 'drums-kit-posture', trackId: 'drums', level: 'Beginner', order: 1, title: 'Kit and Posture', description: 'Kit voices, sitting balance, grip and rebound.' },
  { id: 'drums-first-beats', trackId: 'drums', level: 'Beginner', order: 2, title: 'First Beats', description: 'Kick pulse, hi-hat timekeeping and the snare backbeat.' },
  { id: 'drums-groove-control', trackId: 'drums', level: 'Intermediate', order: 1, title: 'Groove Control', description: 'Hi-hat variation and fills that resolve to beat 1.' },
  { id: 'drums-dynamics-independence', trackId: 'drums', level: 'Intermediate', order: 2, title: 'Dynamics and Independence', description: 'Controlled volume, ghost notes and limb separation.' },
  { id: 'drums-phrasing-style', trackId: 'drums', level: 'Advanced', order: 1, title: 'Phrasing and Style', description: 'Four-bar variation and groove character.' },
  { id: 'drums-performance', trackId: 'drums', level: 'Advanced', order: 2, title: 'Performance Skills', description: 'Linear fills, play-along routines and recording review.' },

  // Music Minister Training — six courses, published progressively.
  { id: 'music-ministry-understanding', trackId: 'music-ministry', level: 'Beginner', order: 1, title: 'Understanding Music Ministry', description: 'What music ministry is, why the church sings, and how the music minister serves the congregation and the wider team.' },
  { id: 'music-ministry-foundations', trackId: 'music-ministry', level: 'Beginner', order: 2, title: 'Music Foundations', description: 'Essential musical building blocks for worship leaders: pitch, rhythm, scales, chords and keys in a church setting.' },
  { id: 'music-ministry-vocal-development', trackId: 'music-ministry', level: 'Intermediate', order: 1, title: 'Vocal Development', description: 'Healthy singing habits, breathing, posture, finding a comfortable range and caring for your voice week after week.' },
  { id: 'music-ministry-leading-worship', trackId: 'music-ministry', level: 'Intermediate', order: 2, title: 'Leading Congregational Worship', description: 'Choosing and leading songs so the whole congregation can sing with confidence, not simply watch a performance.' },
  { id: 'music-ministry-teamwork', trackId: 'music-ministry', level: 'Advanced', order: 1, title: 'Working with a Worship Team', description: 'Rehearsing, communicating, giving and receiving feedback, and supporting musicians and singers of different experience levels.' },
  { id: 'music-ministry-service-preparation', trackId: 'music-ministry', level: 'Advanced', order: 2, title: 'Service Preparation', description: 'Planning the musical flow of a service, preparing lyrics and chord charts, and reviewing the plan with church leadership.' }
]

function withTrack(trackId, lessons) {
  return lessons.map((lesson, index) => ({
    ...lesson,
    trackId,
    trackOrder: index + 1
  }))
}

export const ACADEMY_LESSONS = [
  ...withTrack('fundamentals', fundamentalsLessons),
  ...withTrack('piano', pianoLessons),
  ...withTrack('guitar', guitarLessons),
  ...withTrack('bass', bassLessons),
  ...withTrack('drums', drumsLessons),
  ...withTrack('music-ministry', musicMinistryLessons)
].map((lesson, index) => ({ ...lesson, order: index + 1 }))

export const LESSONS = ACADEMY_LESSONS
export const ACADEMY_LESSON_TOTAL = ACADEMY_LESSONS.length
export const ACADEMY_LESSON_IDS = ACADEMY_LESSONS.map(lesson => lesson.id)
export const ACADEMY_LESSON_ID_SET = new Set(ACADEMY_LESSON_IDS)

const trackById = new Map(ACADEMY_TRACKS.map(track => [track.id, track]))
const moduleById = new Map(ACADEMY_MODULES.map(module => [module.id, module]))
const lessonById = new Map(ACADEMY_LESSONS.map(lesson => [lesson.id, lesson]))

export function getTrackById(trackId) {
  return trackById.get(trackId) || null
}

export function getModuleById(moduleId) {
  return moduleById.get(moduleId) || null
}

export function getLessonById(lessonId) {
  return lessonById.get(lessonId) || null
}

export function getLessonModule(lesson) {
  return lesson ? getModuleById(lesson.moduleId) : null
}

export function getLessonsByTrack(trackId) {
  if (!trackId || trackId === 'all') return [...ACADEMY_LESSONS]
  return ACADEMY_LESSONS.filter(lesson => lesson.trackId === trackId)
}

export function getLessonsByModule(moduleId) {
  return ACADEMY_LESSONS.filter(lesson => lesson.moduleId === moduleId)
}

export function getTrackModules(trackId) {
  return ACADEMY_MODULES.filter(module => module.trackId === trackId)
    .sort((a, b) => {
      const levelOrder = ACADEMY_LEVELS.indexOf(a.level) - ACADEMY_LEVELS.indexOf(b.level)
      return levelOrder || a.order - b.order
    })
}

export function getCompletedLessonIds(completedIds = []) {
  return [...new Set((completedIds || []).filter(id => ACADEMY_LESSON_ID_SET.has(id)))]
}

export function getCompletedLessonCount(completedIds = []) {
  return getCompletedLessonIds(completedIds).length
}

export function getTrackProgress(completedIds = [], trackId) {
  const validCompleted = new Set(getCompletedLessonIds(completedIds))
  const lessons = getLessonsByTrack(trackId)
  const completed = lessons.filter(lesson => validCompleted.has(lesson.id)).length
  return {
    completed,
    total: lessons.length,
    percent: lessons.length ? Math.round((completed / lessons.length) * 100) : 0
  }
}

export function getNextLesson(completedIds = [], trackId = 'all') {
  const validCompleted = new Set(getCompletedLessonIds(completedIds))
  return getLessonsByTrack(trackId).find(lesson => !validCompleted.has(lesson.id)) || null
}

export function getAdjacentLessons(lesson) {
  if (!lesson) return { previous: null, next: null }
  const trackLessons = getLessonsByTrack(lesson.trackId)
  const index = trackLessons.findIndex(entry => entry.id === lesson.id)
  return {
    previous: index > 0 ? trackLessons[index - 1] : null,
    next: index >= 0 && index < trackLessons.length - 1 ? trackLessons[index + 1] : null
  }
}

export function validateAcademyCurriculum() {
  const errors = []
  const seenIds = new Set()

  ACADEMY_LESSONS.forEach(lesson => {
    if (seenIds.has(lesson.id)) errors.push(`Duplicate lesson id: ${lesson.id}`)
    seenIds.add(lesson.id)

    const track = getTrackById(lesson.trackId)
    const module = getModuleById(lesson.moduleId)
    if (!track) errors.push(`${lesson.id}: unknown track ${lesson.trackId}`)
    if (!module) errors.push(`${lesson.id}: unknown module ${lesson.moduleId}`)
    if (module && module.trackId !== lesson.trackId) {
      errors.push(`${lesson.id}: module track mismatch`)
    }
    if (module && module.level !== lesson.level) {
      errors.push(`${lesson.id}: module level mismatch`)
    }
    if (!ACADEMY_LEVELS.includes(lesson.level)) {
      errors.push(`${lesson.id}: invalid level`)
    }
    ;['title', 'summary', 'idea', 'question', 'explanation'].forEach(field => {
      if (!lesson[field]) errors.push(`${lesson.id}: missing ${field}`)
    })
    if (!Array.isArray(lesson.keyPoints) || lesson.keyPoints.length < 2) {
      errors.push(`${lesson.id}: expected at least two key points`)
    }
    if (!lesson.visual?.type) errors.push(`${lesson.id}: missing visual`)
    if (!lesson.demo?.kind || !lesson.demo?.instrument) {
      errors.push(`${lesson.id}: missing demo`)
    }
    if (!lesson.exercise?.steps?.length) {
      errors.push(`${lesson.id}: missing guided exercise`)
    }
    if (!lesson.challenge?.prompt || !lesson.challenge?.steps?.length) {
      errors.push(`${lesson.id}: missing applied challenge`)
    }
    if (!Array.isArray(lesson.answers) || lesson.answers.length < 3) {
      errors.push(`${lesson.id}: expected at least three answers`)
    }
    if (!Number.isInteger(lesson.correct) || lesson.correct < 0 || lesson.correct >= (lesson.answers?.length || 0)) {
      errors.push(`${lesson.id}: invalid correct answer index`)
    }
  })

  ACADEMY_TRACKS.forEach(track => {
    // In-development paths publish lessons progressively (e.g. one
    // complete sample lesson first), so they are not required to have
    // lessons at every level yet — but they must have published
    // something. Fully published tracks keep the every-level rule.
    if (track.inDevelopment) {
      const published = ACADEMY_LESSONS.filter(
        lesson => lesson.trackId === track.id
      ).length
      if (published === 0) {
        errors.push(`${track.id}: in-development track has no published lessons`)
      }
      return
    }

    ACADEMY_LEVELS.forEach(level => {
      const count = ACADEMY_LESSONS.filter(
        lesson => lesson.trackId === track.id && lesson.level === level
      ).length
      if (count === 0) errors.push(`${track.id}/${level}: no lessons`)
    })
  })

  return errors
}
