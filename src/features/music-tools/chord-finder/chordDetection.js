// Polyphonic chord detection from mono samples (local, no dependencies).
//
// Pipeline: STFT magnitude frames -> chromagram (energy per pitch class,
// harmonics fold onto chord tones) -> smoothing -> segmentation where the
// running chroma changes -> template matching of each segment's mean
// chroma against chord templates derived from the existing CHORD_TYPES
// data. Each match reports a confidence based on the winning score and
// its margin over the runner-up, so ambiguous segments can be flagged
// as uncertain instead of being presented as fact.
//
// This is deliberately separate from the monophonic YIN pitch tracker
// used by Find Your Key / Note Finder: chord recognition needs the
// simultaneous pitch-class energy across the spectrum.

import { CHORD_TYPES, NOTE_NAMES } from '../../instruments/instrumentData.js'

// Qualities chroma template matching can distinguish reliably enough to
// offer. Extended/added-tone qualities are omitted on purpose: they are
// near-indistinguishable from their parent triads/sevenths in chroma.
const DETECTION_TYPE_IDS = [
  'major',
  'minor',
  'dominant7',
  'major7',
  'minor7',
  'minorMajor7',
  'halfDiminished7',
  'diminished',
  'diminished7',
  'augmented',
  'sus2',
  'sus4'
]

const TYPE_SUFFIX = {
  major: '',
  minor: 'm',
  dominant7: '7',
  major7: 'maj7',
  minor7: 'm7',
  minorMajor7: 'm(maj7)',
  halfDiminished7: 'm7b5',
  diminished: 'dim',
  diminished7: 'dim7',
  augmented: 'aug',
  sus2: 'sus2',
  sus4: 'sus4'
}

const TEMPLATES = []
for (let root = 0; root < 12; root += 1) {
  DETECTION_TYPE_IDS.forEach(typeId => {
    const type = CHORD_TYPES.find(entry => entry.id === typeId)
    if (!type) return
    const vector = new Array(12).fill(0)
    type.intervals.forEach(interval => {
      vector[(root + interval) % 12] = 1
    })
    TEMPLATES.push({ root, typeId, typeName: type.name, intervals: type.intervals, vector })
  })
}

function nextPowerOfTwo(value) {
  let size = 1
  while (size < value) size <<= 1
  return size
}

function createAbortError() {
  const error = new Error('Chord detection cancelled')
  error.name = 'AbortError'
  return error
}

// Yield to the browser between chromagram batches so it can repaint and
// process input (including cancellation from a newer run/unmount).
// requestAnimationFrame waits for the next paint; the timeout fallback
// also resolves in hidden tabs and non-browser environments.
function yieldToBrowser() {
  return new Promise(resolve => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolve()
    }

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(finish)
    }
    setTimeout(finish, 16)
  })
}

// Iterative radix-2 FFT (same algorithm family as pitchTracking.js).
function fftInPlace(real, imag) {
  const size = real.length

  for (let i = 1, j = 0; i < size; i += 1) {
    let bit = size >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit

    if (i < j) {
      const tmpReal = real[i]
      const tmpImag = imag[i]
      real[i] = real[j]
      imag[i] = imag[j]
      real[j] = tmpReal
      imag[j] = tmpImag
    }
  }

  for (let length = 2; length <= size; length <<= 1) {
    const angle = (-2 * Math.PI) / length
    const wReal = Math.cos(angle)
    const wImag = Math.sin(angle)

    for (let i = 0; i < size; i += length) {
      let currentReal = 1
      let currentImag = 0

      for (let j = 0; j < length / 2; j += 1) {
        const even = i + j
        const odd = i + j + length / 2
        const oddReal = real[odd] * currentReal - imag[odd] * currentImag
        const oddImag = real[odd] * currentImag + imag[odd] * currentReal

        real[odd] = real[even] - oddReal
        imag[odd] = imag[even] - oddImag
        real[even] += oddReal
        imag[even] += oddImag

        const nextReal = currentReal * wReal - currentImag * wImag
        currentImag = currentReal * wImag + currentImag * wReal
        currentReal = nextReal
      }
    }
  }
}

function cosineSimilarity(a, b) {
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < 12; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

function normalise(vector) {
  const sum = vector.reduce((total, value) => total + value, 0)
  if (sum <= 0) return vector.slice()
  return vector.map(value => value / sum)
}

// STFT chromagram: one { time, chroma[12] (normalised), rms } per hop.
// Frames are computed in small batches. Between batches this yields to
// the browser, reports the fraction of frames completed, and honours
// cancellation, so long recordings do not block the main thread and a
// superseded/unmounted analysis can stop promptly. The FFT and frame
// math are unchanged from the previous synchronous implementation.
export async function computeChromagram(samples, sampleRate, options = {}) {
  const frameSize = options.frameSize || 4096
  const hopSize = options.hopSize || 2048
  const fftSize = nextPowerOfTwo(frameSize)
  const onProgress = options.onProgress || (() => {})
  const isCancelled = options.isCancelled || (() => false)
  const requestedBatchFrames = Math.floor(options.batchFrames ?? 16)
  const batchFrames =
    Number.isFinite(requestedBatchFrames) && requestedBatchFrames > 0
      ? requestedBatchFrames
      : 16
  const totalFrames =
    samples.length >= frameSize
      ? Math.floor((samples.length - frameSize) / hopSize) + 1
      : 0
  const frames = []

  const real = new Float64Array(fftSize)
  const imag = new Float64Array(fftSize)
  const windowed = new Float64Array(frameSize)

  for (let frameIndex = 0; frameIndex < totalFrames; ) {
    if (isCancelled()) throw createAbortError()

    const batchEnd = Math.min(totalFrames, frameIndex + batchFrames)
    while (frameIndex < batchEnd) {
      const start = frameIndex * hopSize
      let energy = 0
      for (let i = 0; i < frameSize; i += 1) {
        const value = samples[start + i] || 0
        energy += value * value
        const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (frameSize - 1))
        windowed[i] = value * window
      }

      real.fill(0)
      imag.fill(0)
      real.set(windowed)
      fftInPlace(real, imag)

      const chroma = new Array(12).fill(0)
      for (let bin = 1; bin < fftSize / 2; bin += 1) {
        const frequency = (bin * sampleRate) / fftSize
        if (frequency < 50 || frequency > 3000) continue

        const midiFloat = 69 + 12 * Math.log2(frequency / 440)
        const pitchClass = ((Math.round(midiFloat) % 12) + 12) % 12
        const magnitude = Math.hypot(real[bin], imag[bin])
        chroma[pitchClass] += magnitude
      }

      frames.push({
        time: start / sampleRate,
        duration: hopSize / sampleRate,
        chroma: normalise(chroma),
        rms: Math.sqrt(energy / frameSize)
      })
      frameIndex += 1
    }

    onProgress(frameIndex / totalFrames)
    if (isCancelled()) throw createAbortError()

    if (frameIndex < totalFrames) {
      await yieldToBrowser()
      if (isCancelled()) throw createAbortError()
    }
  }

  if (totalFrames === 0) onProgress(1)
  return frames
}

function smoothChroma(frames) {
  return frames.map((frame, index) => {
    const neighbours = [frames[index - 1], frame, frames[index + 1]].filter(
      Boolean
    )
    const summed = new Array(12).fill(0)
    neighbours.forEach(neighbour => {
      neighbour.chroma.forEach((value, pitchClass) => {
        summed[pitchClass] += value
      })
    })
    return { ...frame, chroma: normalise(summed) }
  })
}

// Match a mean chroma vector against all chord templates. Returns the
// best match with score, runner-up margin and a confidence level.
export function matchChord(meanChroma) {
  const scored = TEMPLATES.map(template => ({
    template,
    score: cosineSimilarity(meanChroma, template.vector)
  })).sort((a, b) => b.score - a.score)

  const [best, runnerUp] = scored
  const margin = best.score - (runnerUp?.score || 0)

  let confidence = 'low'
  if (best.score >= 0.78 && margin >= 0.12) confidence = 'high'
  else if (best.score >= 0.62 && margin >= 0.06) confidence = 'medium'

  const { root, typeId, typeName, intervals } = best.template
  const rootName = NOTE_NAMES[root]

  return {
    root,
    rootName,
    typeId,
    typeName,
    intervals,
    name: `${rootName}${TYPE_SUFFIX[typeId] || ''}`,
    notes: intervals.map(interval => NOTE_NAMES[(root + interval) % 12]),
    score: best.score,
    margin,
    confidence,
    alternatives: scored
      .slice(1, 4)
      .map(entry => `${NOTE_NAMES[entry.template.root]}${TYPE_SUFFIX[entry.template.typeId] || ''}`)
  }
}

// Greedy segmentation: start a new segment when the smoothed chroma has
// moved away from the running segment mean for two consecutive frames
// (and the segment has lasted at least minSegmentSec). Silent frames
// close the current segment and are excluded.
export function segmentChromagram(frames, options = {}) {
  const minSegmentSec = options.minSegmentSec ?? 0.45
  const changeThreshold = options.changeThreshold ?? 0.18

  if (!frames.length) return []

  const peakRms = Math.max(...frames.map(frame => frame.rms), 0)
  const silenceThreshold = Math.max(0.004, peakRms * 0.04)
  const isSilent = frame => frame.rms < silenceThreshold

  const segments = []
  let current = null // { startIndex, sumChroma, count }

  const closeSegment = endIndex => {
    if (!current || current.count === 0) return
    segments.push({
      start: frames[current.startIndex].time,
      end: frames[endIndex - 1].time + frames[endIndex - 1].duration,
      meanChroma: normalise(current.sumChroma),
      frameCount: current.count
    })
    current = null
  }

  let pendingChangeStart = -1

  const addFrameToCurrent = frame => {
    if (!current) return
    frame.chroma.forEach((value, pitchClass) => {
      current.sumChroma[pitchClass] += value
    })
    current.count += 1
  }

  // A pending (unconfirmed) change is held out of the current segment.
  // If silence or the end of the audio arrives before a confirming
  // frame, flush those held frames as their own segment instead of
  // silently dropping the short transition.
  const flushPendingSegment = endIndex => {
    if (pendingChangeStart < 0 || !current) return

    const pendingStart = pendingChangeStart
    pendingChangeStart = -1
    const pendingFrames = frames
      .slice(pendingStart, endIndex)
      .filter(frame => !isSilent(frame))

    if (pendingStart > current.startIndex) closeSegment(pendingStart)
    else current = null

    if (!pendingFrames.length) return

    const sumChroma = new Array(12).fill(0)
    pendingFrames.forEach(frame => {
      frame.chroma.forEach((value, pitchClass) => {
        sumChroma[pitchClass] += value
      })
    })
    const lastFrame = pendingFrames[pendingFrames.length - 1]
    segments.push({
      start: pendingFrames[0].time,
      end: lastFrame.time + lastFrame.duration,
      meanChroma: normalise(sumChroma),
      frameCount: pendingFrames.length
    })
  }

  frames.forEach((frame, index) => {
    if (isSilent(frame)) {
      if (pendingChangeStart >= 0) flushPendingSegment(index)
      else closeSegment(index)
      return
    }

    if (!current) {
      current = {
        startIndex: index,
        sumChroma: frame.chroma.slice(),
        count: 1
      }
      return
    }

    const mean = normalise(current.sumChroma)
    const distance = 1 - cosineSimilarity(frame.chroma, mean)
    const segmentDuration = frame.time - frames[current.startIndex].time

    if (distance > changeThreshold && segmentDuration >= minSegmentSec) {
      if (pendingChangeStart === -1) pendingChangeStart = index
      if (index - pendingChangeStart >= 1) {
        closeSegment(pendingChangeStart)
        current = {
          startIndex: pendingChangeStart,
          sumChroma: frames[pendingChangeStart].chroma.slice(),
          count: 1
        }
        pendingChangeStart = -1
        // Re-add any frames consumed while confirming the change.
        for (let i = current.startIndex + 1; i <= index; i += 1) {
          if (isSilent(frames[i])) continue
          frames[i].chroma.forEach((value, pitchClass) => {
            current.sumChroma[pitchClass] += value
          })
          current.count += 1
        }
        return
      }
      return // hold frames while the change is being confirmed
    }

    // The change was not confirmed. Return any held pending frames to
    // the current segment rather than dropping them from its mean.
    if (pendingChangeStart >= 0) {
      for (let i = pendingChangeStart; i < index; i += 1) {
        addFrameToCurrent(frames[i])
      }
      pendingChangeStart = -1
    }
    addFrameToCurrent(frame)
  })

  if (pendingChangeStart >= 0) flushPendingSegment(frames.length)
  else closeSegment(frames.length)
  return segments
}

// Full pipeline: samples -> chord segments with names, times and
// confidence. Consecutive segments with the same chord are merged.
export async function detectChords(samples, sampleRate, options = {}) {
  const onProgress = options.onProgress || (() => {})
  const isCancelled = options.isCancelled || (() => false)

  let frames
  try {
    frames = await computeChromagram(samples, sampleRate, {
      // The STFT stage owns the first 60% of reported progress and now
      // advances incrementally between batches instead of jumping to
      // 0.6 only after the whole chromagram has been computed.
      onProgress: fraction => onProgress(fraction * 0.6),
      isCancelled
    })
  } catch (error) {
    if (error?.name === 'AbortError' || isCancelled()) return []
    throw error
  }
  if (isCancelled()) return []

  onProgress(0.6)

  const smoothed = smoothChroma(frames)
  const rawSegments = segmentChromagram(smoothed)
  onProgress(0.85)

  const matched = []
  for (let segmentIndex = 0; segmentIndex < rawSegments.length; segmentIndex += 1) {
    const segment = rawSegments[segmentIndex]
    if (isCancelled()) return []
    const chord = matchChord(segment.meanChroma)
    const previous = matched[matched.length - 1]

    if (
      previous &&
      previous.chord.name === chord.name &&
      segment.start - previous.end < 0.35
    ) {
      previous.end = segment.end
    } else {
      matched.push({ start: segment.start, end: segment.end, chord })
    }

    onProgress(0.85 + 0.15 * ((segmentIndex + 1) / rawSegments.length))
    if (isCancelled()) return []
  }

  onProgress(1)
  return matched.map(segment => ({
    start: Math.round(segment.start * 100) / 100,
    end: Math.round(segment.end * 100) / 100,
    ...segment.chord
  }))
}
