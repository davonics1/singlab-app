// Song-key estimation for Find Your Key.
//
// This stage is deliberately separate from pitch tracking. It combines
// duration-weighted chroma, tonal profiles, scale fit, tonic salience, and
// phrase-final evidence. The most frequently sung note is never treated as
// the tonic by itself.

import { NOTE_NAMES } from '../instruments/instrumentData'

const MAJOR_PROFILE = [
  6.35, 2.23, 3.48, 2.33, 4.38, 4.09,
  2.52, 5.19, 2.39, 3.66, 2.29, 2.88
]

const MINOR_PROFILE = [
  6.33, 2.68, 3.52, 5.38, 2.60, 3.53,
  2.54, 4.75, 3.98, 2.69, 3.34, 3.17
]

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11]
const NATURAL_MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10]

function correlation(observed, profile) {
  const observedMean = observed.reduce((a, b) => a + b, 0) / 12
  const profileMean = profile.reduce((a, b) => a + b, 0) / 12

  let numerator = 0
  let observedVariance = 0
  let profileVariance = 0

  for (let i = 0; i < 12; i += 1) {
    const a = observed[i] - observedMean
    const b = profile[i] - profileMean
    numerator += a * b
    observedVariance += a * a
    profileVariance += b * b
  }

  const denominator = Math.sqrt(observedVariance * profileVariance)
  return denominator > 0 ? numerator / denominator : 0
}

function rotateProfile(profile, tonic) {
  return profile.map((_, index) => profile[(index - tonic + 12) % 12])
}

function scaleFit(chroma, tonic, mode) {
  const scale = mode === 'Major' ? MAJOR_SCALE : NATURAL_MINOR_SCALE
  const allowed = new Set(scale.map(step => (tonic + step) % 12))

  // Harmonic minor's raised seventh is common in vocal melodies, so allow it
  // with reduced weight rather than treating it as out-of-key.
  const raisedSeventh = mode === 'Minor' ? (tonic + 11) % 12 : null

  let inside = 0
  let total = 0

  chroma.forEach((value, pitchClass) => {
    total += value
    if (allowed.has(pitchClass)) inside += value
    else if (pitchClass === raisedSeventh) inside += value * 0.5
  })

  return total > 0 ? inside / total : 0
}

function tonicSalience(chroma, phraseFinalPitchClasses, tonic, mode) {
  const third = mode === 'Major' ? 4 : 3
  let score = 0

  score += chroma[tonic] * 1.0
  score += chroma[(tonic + third) % 12] * 0.5
  score += chroma[(tonic + 7) % 12] * 0.7

  if (phraseFinalPitchClasses.length) {
    let phraseScore = 0
    phraseFinalPitchClasses.forEach(pitchClass => {
      if (pitchClass === tonic) phraseScore += 1.0
      else if (pitchClass === (tonic + 7) % 12) phraseScore += 0.5
      else if (pitchClass === (tonic + third) % 12) phraseScore += 0.3
    })
    score += (phraseScore / phraseFinalPitchClasses.length) * 0.6
  }

  return score
}

function scoreCandidates(features) {
  const { chroma, metrics } = features
  const raw = []

  for (let tonic = 0; tonic < 12; tonic += 1) {
    ;['Major', 'Minor'].forEach(mode => {
      const profile = mode === 'Major' ? MAJOR_PROFILE : MINOR_PROFILE
      const profileScore = correlation(chroma, rotateProfile(profile, tonic))
      const fit = scaleFit(chroma, tonic, mode)
      const salience = tonicSalience(
        chroma,
        metrics.phraseFinalPitchClasses,
        tonic,
        mode
      )

      raw.push({
        tonic,
        mode,
        name: `${NOTE_NAMES[tonic]} ${mode}`,
        profileScore,
        scaleFit: fit,
        salience
      })
    })
  }

  const maxSalience = Math.max(...raw.map(candidate => candidate.salience), 0.0001)

  return raw
    .map(candidate => ({
      ...candidate,
      salience: candidate.salience / maxSalience,
      score:
        0.45 * Math.max(0, candidate.profileScore) +
        0.30 * candidate.scaleFit +
        0.25 * (candidate.salience / maxSalience)
    }))
    .sort((a, b) => b.score - a.score)
}

function segmentConsistency(frames, segmentation) {
  if (!frames.length || !segmentation.notes.length) return 0

  const midpoint = frames[frames.length - 1].time / 2
  const halves = [
    frames.filter(frame => frame.time < midpoint),
    frames.filter(frame => frame.time >= midpoint)
  ]

  const tops = halves.map(half => {
    if (!half.some(frame => frame.voiced)) return null
    const halfSegmentation = segmentNotesForConsistency(half)
    const halfChroma = chromaForFrames(half, halfSegmentation)
    if (!halfChroma) return null
    const candidates = scoreCandidates({
      chroma: halfChroma,
      metrics: {
        phraseFinalPitchClasses: halfSegmentation.phraseFinalPitchClasses
      }
    })
    return candidates[0]?.name || null
  })

  if (!tops[0] || !tops[1]) return 0.5
  return tops[0] === tops[1] ? 1 : 0
}

// Local helpers for segment consistency. They intentionally reuse the same
// segmentation/chroma logic without importing the segmentation module here
// to keep this estimator independently testable.
function segmentNotesForConsistency(frames) {
  const notes = []
  let current = null
  let unvoicedRun = 0

  frames.forEach(frame => {
    if (!frame.voiced) {
      unvoicedRun += frame.duration
      if (current && unvoicedRun > 0.12) {
        notes.push(current)
        current = null
      }
      return
    }

    unvoicedRun = 0
    if (!current) {
      current = {
        start: frame.time,
        end: frame.time + frame.duration,
        midiValues: [frame.midi],
        medianMidi: frame.midi,
        pitchClass: ((Math.round(frame.midi) % 12) + 12) % 12,
        stability: 1,
        duration: frame.duration
      }
      return
    }

    const medianMidi = [...current.midiValues].sort((a, b) => a - b)[
      Math.floor(current.midiValues.length / 2)
    ]
    if (Math.abs(frame.midi - medianMidi) > 1.5 && current.midiValues.length >= 3) {
      current.duration = current.end - current.start
      notes.push(current)
      current = {
        start: frame.time,
        end: frame.time + frame.duration,
        midiValues: [frame.midi],
        medianMidi: frame.midi,
        pitchClass: ((Math.round(frame.midi) % 12) + 12) % 12,
        stability: 1,
        duration: frame.duration
      }
    } else {
      current.midiValues.push(frame.midi)
      current.end = frame.time + frame.duration
    }
  })

  if (current) {
    current.duration = current.end - current.start
    notes.push(current)
  }

  const usable = notes.filter(note => note.duration >= 0.08)
  return {
    notes: usable,
    phrases: [{ id: 0 }],
    phraseFinalPitchClasses: usable.length
      ? [usable[usable.length - 1].pitchClass]
      : []
  }
}

function chromaForFrames(frames, segmentation) {
  const frameChroma = Array(12).fill(0)
  const noteChroma = Array(12).fill(0)

  frames.forEach(frame => {
    if (!frame.voiced) return
    const fractional = ((frame.midi % 12) + 12) % 12
    for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
      let distance = Math.abs(fractional - pitchClass)
      distance = Math.min(distance, 12 - distance)
      frameChroma[pitchClass] +=
        frame.duration * frame.voicedProbability * Math.exp(-0.5 * (distance / 0.35) ** 2)
    }
  })

  segmentation.notes.forEach(note => {
    const fractional = ((note.medianMidi % 12) + 12) % 12
    for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
      let distance = Math.abs(fractional - pitchClass)
      distance = Math.min(distance, 12 - distance)
      noteChroma[pitchClass] +=
        Math.sqrt(note.duration) * Math.exp(-0.5 * (distance / 0.35) ** 2)
    }
  })

  const normalise = vector => {
    const sum = vector.reduce((a, b) => a + b, 0)
    return sum > 0 ? vector.map(value => value / sum) : vector
  }

  const a = normalise(frameChroma)
  const b = normalise(noteChroma)
  const combined = a.map((value, index) => value * 0.6 + b[index] * 0.4)
  return combined.some(value => value > 0) ? combined : null
}

export function estimateKey(features, frames = [], segmentation = null) {
  const { metrics } = features
  const candidates = scoreCandidates(features)
  const top = candidates[0]
  const second = candidates[1]
  const margin = top && second ? top.score - second.score : 0
  const consistency = segmentation ? segmentConsistency(frames, segmentation) : 0.5

  const enriched = candidates.map(candidate => ({
    tonic: candidate.tonic,
    mode: candidate.mode,
    name: candidate.name,
    score: candidate.score,
    profileScore: candidate.profileScore,
    scaleFit: candidate.scaleFit,
    tonicSalience: candidate.salience
  }))

  if (metrics.voicedDuration < 2 || metrics.voicedRatio < 0.05) {
    return {
      status: 'noPitch',
      candidates: [],
      metrics: { ...metrics, margin, segmentConsistency: consistency },
      message: 'No usable vocal pitch was detected. Try recording closer to the microphone in a quieter space.'
    }
  }

  if (
    metrics.voicedDuration < 8 ||
    metrics.noteCount < 4 ||
    metrics.distinctPitchClasses < 4
  ) {
    return {
      status: 'insufficient',
      candidates: enriched.slice(0, 3),
      metrics: { ...metrics, margin, segmentConsistency: consistency },
      message: 'Not enough musical information yet. Sing a longer section with more melodic movement.'
    }
  }

  if (
    metrics.medianVoicing < 0.5 ||
    metrics.tuningStabilityCents > 35 ||
    metrics.voicedRatio < 0.25
  ) {
    return {
      status: 'poorQuality',
      candidates: enriched.slice(0, 3),
      metrics: { ...metrics, margin, segmentConsistency: consistency },
      message: 'The recording quality is too low for a reliable key. Try a quieter space and sing clearly.'
    }
  }

  const relativePair =
    top &&
    second &&
    ((top.tonic + 9) % 12 === second.tonic || (second.tonic + 9) % 12 === top.tonic) &&
    top.mode !== second.mode

  if (margin < 0.06 || (relativePair && margin < 0.12) || consistency < 0.5) {
    return {
      status: 'plausible',
      candidates: enriched.slice(0, 3),
      metrics: { ...metrics, margin, segmentConsistency: consistency },
      message: 'Two keys are plausible. Sing more of the song to confirm.'
    }
  }

  return {
    status: 'reliable',
    candidates: enriched.slice(0, 3),
    metrics: { ...metrics, margin, segmentConsistency: consistency },
    message: 'Most likely key found.'
  }
}
