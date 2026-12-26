import { NOTE_NAMES } from '../instruments/instrumentData'

const MAJOR_PROFILE = [
  6.35, 2.23, 3.48, 2.33, 4.38, 4.09,
  2.52, 5.19, 2.39, 3.66, 2.29, 2.88
]

const MINOR_PROFILE = [
  6.33, 2.68, 3.52, 5.38, 2.60, 3.53,
  2.54, 4.75, 3.98, 2.69, 3.34, 3.17
]


export function detectPitch(buffer, sampleRate) {
  let mean = 0

  for (let i = 0; i < buffer.length; i++) {
    mean += buffer[i]
  }

  mean /= buffer.length

  let energy = 0

  for (let i = 0; i < buffer.length; i++) {
    const value = buffer[i] - mean
    energy += value * value
  }

  const rms = Math.sqrt(energy / buffer.length)
  if (rms < 0.008) return null

  const minLag = Math.floor(sampleRate / 1000)
  const maxLag = Math.min(
    Math.floor(sampleRate / 70),
    buffer.length - 2
  )

  const correlations = new Float32Array(maxLag + 1)

  let bestCorrelation = 0
  let bestLag = 0

  for (let lag = minLag; lag <= maxLag; lag++) {
    let product = 0
    let energyA = 0
    let energyB = 0

    for (let i = 0; i < buffer.length - lag; i += 2) {
      const a = buffer[i] - mean
      const b = buffer[i + lag] - mean

      product += a * b
      energyA += a * a
      energyB += b * b
    }

    const denominator = Math.sqrt(energyA * energyB)

    const correlation = denominator > 0
      ? product / denominator
      : 0

    correlations[lag] = correlation

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation
      bestLag = lag
    }
  }

  if (bestCorrelation < 0.68 || !bestLag) return null

  const left = correlations[bestLag - 1] || 0
  const centre = correlations[bestLag]
  const right = correlations[bestLag + 1] || 0

  const denominator = left - 2 * centre + right

  const adjustment = denominator !== 0
    ? 0.5 * (left - right) / denominator
    : 0

  const refinedLag = bestLag + adjustment
  const frequency = sampleRate / refinedLag

  if (!Number.isFinite(frequency)) return null

  const midiNote = 69 + 12 * Math.log2(frequency / 440)
  const pitchClass = (Math.round(midiNote) % 12 + 12) % 12

  return {
    pitchClass,
    confidence: bestCorrelation
  }
}

export function getCorrelation(observed, profile) {
  const observedMean = observed.reduce((a, b) => a + b, 0) / 12
  const profileMean = profile.reduce((a, b) => a + b, 0) / 12

  let numerator = 0
  let observedVariance = 0
  let profileVariance = 0

  for (let i = 0; i < 12; i++) {
    const a = observed[i] - observedMean
    const b = profile[i] - profileMean

    numerator += a * b
    observedVariance += a * a
    profileVariance += b * b
  }

  const denominator = Math.sqrt(
    observedVariance * profileVariance
  )

  return denominator > 0 ? numerator / denominator : 0
}

export function estimateSongKey(samples) {
  if (samples.length < 10) return null

  const distinctNotes = new Set(
    samples.map(sample => sample.pitchClass)
  )

  if (distinctNotes.size < 4) return null

  const histogram = Array(12).fill(0)

  samples.forEach(sample => {
    histogram[sample.pitchClass] += sample.weight
  })

  const candidates = []

  for (let tonic = 0; tonic < 12; tonic++) {
    const major = MAJOR_PROFILE.map(
      (_, index) => MAJOR_PROFILE[(index - tonic + 12) % 12]
    )

    const minor = MINOR_PROFILE.map(
      (_, index) => MINOR_PROFILE[(index - tonic + 12) % 12]
    )

    candidates.push({
      name: `${NOTE_NAMES[tonic]} Major`,
      score: getCorrelation(histogram, major)
    })

    candidates.push({
      name: `${NOTE_NAMES[tonic]} Minor`,
      score: getCorrelation(histogram, minor)
    })
  }

  candidates.sort((a, b) => b.score - a.score)

  const best = candidates[0]
  const second = candidates[1]

  if (
    best.score < 0.12 ||
    best.score - second.score < 0.025
  ) {
    return null
  }

  return best.name
}

// New full-recording analysis pipeline. The legacy exports above are kept
// for compatibility and baseline comparison.
export { trackPitch } from './pitchTracking'
export { segmentNotes, buildChroma, estimateTuningOffset } from './noteSegmentation'
export { estimateKey } from './keyEstimation'

