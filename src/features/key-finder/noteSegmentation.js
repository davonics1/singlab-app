// Note/phrase segmentation and chroma construction for Find Your Key.
//
// Key estimation consumes these features rather than raw audio. Keeping this
// stage separate from pitch tracking makes it possible to test whether key
// accuracy improves because of pitch tracking, segmentation, or both.

function median(values) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

function medianFilter(frames, windowSize = 5) {
  const half = Math.floor(windowSize / 2)
  return frames.map((frame, index) => {
    if (!frame.voiced) return null

    const values = []
    for (let i = Math.max(0, index - half); i <= Math.min(frames.length - 1, index + half); i += 1) {
      if (frames[i].voiced) values.push(frames[i].midi)
    }
    return values.length ? median(values) : frame.midi
  })
}

export function estimateTuningOffset(frames) {
  const deviations = frames
    .filter(frame => frame.voiced && frame.voicedProbability > 0.7)
    .map(frame => (frame.midi - Math.round(frame.midi)) * 100)

  if (deviations.length < 10) return { offsetCents: 0, stabilityCents: 0 }

  const offset = median(deviations)
  const absoluteDeviations = deviations.map(value => Math.abs(value - offset))
  const stability = median(absoluteDeviations)

  // Only correct small, consistent tuning offsets. Large or unstable
  // deviations are treated as quality evidence, not silently corrected.
  const corrected = Math.abs(offset) >= 10 && Math.abs(offset) <= 45
    ? offset
    : 0

  return { offsetCents: corrected, stabilityCents: stability }
}

export function segmentNotes(frames) {
  const smoothed = medianFilter(frames)
  const notes = []
  const phrases = []

  let currentNote = null
  let currentPhrase = null
  let unvoicedRun = 0

  const closeNote = endTime => {
    if (!currentNote) return
    currentNote.end = endTime
    currentNote.duration = Math.max(0, currentNote.end - currentNote.start)
    currentNote.medianMidi = median(currentNote.midiValues)
    currentNote.pitchClass = ((Math.round(currentNote.medianMidi) % 12) + 12) % 12
    currentNote.stability = currentNote.midiValues.length > 1
      ? Math.max(0, 1 - median(currentNote.midiValues.map(value => Math.abs(value - currentNote.medianMidi))) / 2)
      : 1
    notes.push(currentNote)
    currentNote = null
  }

  const closePhrase = endTime => {
    closeNote(endTime)
    if (!currentPhrase) return
    currentPhrase.end = endTime
    currentPhrase.duration = Math.max(0, currentPhrase.end - currentPhrase.start)
    phrases.push(currentPhrase)
    currentPhrase = null
  }

  frames.forEach((frame, index) => {
    const frameEnd = frame.time + frame.duration

    if (!frame.voiced) {
      unvoicedRun += frame.duration
      if (currentNote && unvoicedRun > 0.12) closeNote(frame.time)
      if (currentPhrase && unvoicedRun > 0.35) closePhrase(frame.time)
      return
    }

    unvoicedRun = 0
    const midi = smoothed[index] ?? frame.midi

    if (!currentPhrase) {
      currentPhrase = {
        id: phrases.length,
        start: frame.time,
        end: frameEnd,
        noteIds: []
      }
    }

    if (!currentNote) {
      currentNote = {
        id: notes.length,
        phraseId: currentPhrase.id,
        start: frame.time,
        end: frameEnd,
        midiValues: [midi],
        medianMidi: midi,
        pitchClass: ((Math.round(midi) % 12) + 12) % 12,
        stability: 1
      }
      currentPhrase.noteIds.push(currentNote.id)
      currentPhrase.end = frameEnd
      return
    }

    const runningMedian = median(currentNote.midiValues)
    const jump = Math.abs(midi - runningMedian)

    if (jump > 1.5 && currentNote.midiValues.length >= 3) {
      closeNote(frame.time)
      currentNote = {
        id: notes.length,
        phraseId: currentPhrase.id,
        start: frame.time,
        end: frameEnd,
        midiValues: [midi],
        medianMidi: midi,
        pitchClass: ((Math.round(midi) % 12) + 12) % 12,
        stability: 1
      }
      currentPhrase.noteIds.push(currentNote.id)
    } else {
      currentNote.midiValues.push(midi)
      currentNote.end = frameEnd
    }

    currentPhrase.end = frameEnd
  })

  const lastTime = frames.length
    ? frames[frames.length - 1].time + frames[frames.length - 1].duration
    : 0
  closePhrase(lastTime)

  const usableNotes = notes.filter(note => note.duration >= 0.08)
  const phraseFinalPitchClasses = phrases
    .map(phrase => {
      const phraseNotes = usableNotes.filter(note => note.phraseId === phrase.id)
      const last = phraseNotes[phraseNotes.length - 1]
      return last && last.duration >= 0.15 ? last.pitchClass : null
    })
    .filter(value => value !== null)

  return { notes: usableNotes, phrases, phraseFinalPitchClasses }
}

function addSoftPitchClass(vector, midi, weight, sigma = 0.35) {
  const fractional = ((midi % 12) + 12) % 12

  for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
    let distance = Math.abs(fractional - pitchClass)
    distance = Math.min(distance, 12 - distance)
    vector[pitchClass] += weight * Math.exp(-0.5 * (distance / sigma) ** 2)
  }
}

function normalise(vector) {
  const sum = vector.reduce((total, value) => total + value, 0)
  if (sum <= 0) return vector.map(() => 0)
  return vector.map(value => value / sum)
}

export function buildChroma(frames, segmentation) {
  const { offsetCents, stabilityCents } = estimateTuningOffset(frames)
  const correction = offsetCents / 100

  const frameChroma = Array(12).fill(0)
  const noteChroma = Array(12).fill(0)

  let voicedDuration = 0
  let totalDuration = 0
  let voicingSum = 0
  let voicedCount = 0

  frames.forEach(frame => {
    totalDuration += frame.duration
    if (!frame.voiced) return

    voicedDuration += frame.duration
    voicingSum += frame.voicedProbability
    voicedCount += 1

    const weight = frame.duration * frame.voicedProbability
    addSoftPitchClass(frameChroma, frame.midi - correction, weight)
  })

  segmentation.notes.forEach(note => {
    const weight = Math.sqrt(note.duration) * note.stability
    addSoftPitchClass(noteChroma, note.medianMidi - correction, weight)
  })

  const normalisedFrame = normalise(frameChroma)
  const normalisedNote = normalise(noteChroma)
  const chroma = normalisedFrame.map(
    (value, index) => value * 0.6 + normalisedNote[index] * 0.4
  )

  const distinctPitchClasses = normalisedFrame.filter(value => value > 0.03).length
  const medianVoicing = voicedCount ? voicingSum / voicedCount : 0

  return {
    chroma,
    frameChroma: normalisedFrame,
    noteChroma: normalisedNote,
    metrics: {
      totalDuration,
      voicedDuration,
      voicedRatio: totalDuration > 0 ? voicedDuration / totalDuration : 0,
      noteCount: segmentation.notes.length,
      phraseCount: segmentation.phrases.length,
      distinctPitchClasses,
      medianVoicing,
      tuningOffsetCents: offsetCents,
      tuningStabilityCents: stabilityCents,
      phraseFinalPitchClasses: segmentation.phraseFinalPitchClasses
    }
  }
}
