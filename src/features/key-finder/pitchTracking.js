// Monophonic vocal pitch tracking for Find Your Key.
//
// Primary approach: FFT-assisted autocorrelation for candidate generation,
// YIN-style cumulative-mean normalised difference for candidate validation,
// and Viterbi smoothing over voiced/unvoiced states.
//
// This module intentionally returns continuous MIDI pitch. Key estimation
// happens in a separate stage so that better pitch tracking is never
// confused with better song-key detection.

const DEFAULT_OPTIONS = {
  minFrequency: 50,
  maxFrequency: 1200,
  frameSize: 2048,
  hopSize: 256,
  maxCandidates: 6,
  minCorrelation: 0.25,
  unvoicedEmission: 0.25
}

function nextPowerOfTwo(value) {
  let size = 1
  while (size < value) size <<= 1
  return size
}

function fft(real, imag, invert) {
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
    const angle = (2 * Math.PI / length) * (invert ? 1 : -1)
    const wLengthReal = Math.cos(angle)
    const wLengthImag = Math.sin(angle)
    const half = length >> 1

    for (let i = 0; i < size; i += length) {
      let wReal = 1
      let wImag = 0

      for (let j = 0; j < half; j += 1) {
        const uReal = real[i + j]
        const uImag = imag[i + j]
        const vReal = real[i + j + half] * wReal - imag[i + j + half] * wImag
        const vImag = real[i + j + half] * wImag + imag[i + j + half] * wReal

        real[i + j] = uReal + vReal
        imag[i + j] = uImag + vImag
        real[i + j + half] = uReal - vReal
        imag[i + j + half] = uImag - vImag

        const nextWReal = wReal * wLengthReal - wImag * wLengthImag
        wImag = wReal * wLengthImag + wImag * wLengthReal
        wReal = nextWReal
      }
    }
  }

  if (invert) {
    for (let i = 0; i < size; i += 1) {
      real[i] /= size
      imag[i] /= size
    }
  }
}

function autocorrelation(frame, fftSize) {
  const real = new Float32Array(fftSize)
  const imag = new Float32Array(fftSize)

  real.set(frame)
  fft(real, imag, false)

  for (let i = 0; i < fftSize; i += 1) {
    const power = real[i] * real[i] + imag[i] * imag[i]
    real[i] = power
    imag[i] = 0
  }

  fft(real, imag, true)

  const zero = real[0] || 1
  const result = new Float32Array(frame.length)

  for (let lag = 0; lag < frame.length; lag += 1) {
    result[lag] = Math.max(-1, Math.min(1, real[lag] / zero))
  }

  return result
}

function parabolicOffset(left, centre, right) {
  const denominator = left - 2 * centre + right
  if (denominator === 0) return 0
  const offset = 0.5 * (left - right) / denominator
  return Math.max(-0.5, Math.min(0.5, offset))
}

function percentile(values, ratio) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.min(sorted.length - 1, Math.floor(ratio * sorted.length))
  return sorted[index]
}

function buildCandidates(correlation, sampleRate, options) {
  const minLag = Math.max(2, Math.floor(sampleRate / options.maxFrequency))
  const maxLag = Math.min(
    correlation.length - 2,
    Math.ceil(sampleRate / options.minFrequency)
  )

  if (maxLag <= minLag) return []

  // Approximate YIN difference from autocorrelation:
  // d(tau) ~= 2 * (1 - r(tau)). CMNDF is d(tau) / mean(d(1..tau)).
  const difference = new Float32Array(maxLag + 1)
  const prefix = new Float32Array(maxLag + 1)

  for (let lag = 1; lag <= maxLag; lag += 1) {
    difference[lag] = 2 * (1 - correlation[lag])
    prefix[lag] = prefix[lag - 1] + difference[lag]
  }

  const peaks = []

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    const value = correlation[lag]
    if (
      value >= options.minCorrelation &&
      value >= correlation[lag - 1] &&
      value >= correlation[lag + 1]
    ) {
      peaks.push({ lag, correlation: value })
    }
  }

  peaks.sort((a, b) => b.correlation - a.correlation)

  const selected = []
  for (const peak of peaks) {
    if (selected.some(candidate => Math.abs(candidate.lag - peak.lag) < 3)) {
      continue
    }

    const offset = parabolicOffset(
      correlation[peak.lag - 1],
      correlation[peak.lag],
      correlation[peak.lag + 1]
    )
    const refinedLag = peak.lag + offset
    const frequency = sampleRate / refinedLag

    if (!Number.isFinite(frequency)) continue

    const lagIndex = Math.max(1, Math.min(maxLag, Math.round(peak.lag)))
    const meanDifference = prefix[lagIndex] / lagIndex
    const cmndf = meanDifference > 0
      ? difference[lagIndex] / meanDifference
      : 1

    const score = peak.correlation * Math.max(0, 1 - Math.min(cmndf, 1))

    selected.push({
      lag: refinedLag,
      frequency,
      midi: 69 + 12 * Math.log2(frequency / 440),
      correlation: peak.correlation,
      cmndf,
      score
    })

    if (selected.length >= options.maxCandidates) break
  }

  return selected
}

function transitionPenalty(previous, current) {
  if (!previous && !current) return 0
  if (!previous || !current) return 0.05

  const distance = Math.abs(current.midi - previous.midi)
  let penalty = 0.02 * Math.min(distance, 12)
  if (distance > 12) penalty += 0.1
  return penalty
}

export async function trackPitch(samples, sampleRate, userOptions = {}) {
  const options = { ...DEFAULT_OPTIONS, ...userOptions }
  const { onProgress, isCancelled } = userOptions

  if (!samples || samples.length < options.frameSize) return []

  const frameSize = options.frameSize
  const hopSize = options.hopSize
  const frameCount = Math.floor((samples.length - frameSize) / hopSize) + 1

  if (frameCount <= 0) return []

  const rmsValues = new Float32Array(frameCount)
  const frames = []

  for (let frameIndex = 0; frameIndex < frameCount; frameIndex += 1) {
    const start = frameIndex * hopSize
    let mean = 0

    for (let i = 0; i < frameSize; i += 1) {
      mean += samples[start + i]
    }
    mean /= frameSize

    let energy = 0
    for (let i = 0; i < frameSize; i += 1) {
      const value = samples[start + i] - mean
      energy += value * value
    }

    const rms = Math.sqrt(energy / frameSize)
    rmsValues[frameIndex] = rms

    frames.push({
      index: frameIndex,
      time: start / sampleRate,
      duration: hopSize / sampleRate,
      rms,
      candidates: []
    })
  }

  const loudFrame = percentile(rmsValues, 0.9)
  const rmsThreshold = Math.max(0.004, loudFrame * 0.08)
  const fftSize = nextPowerOfTwo(frameSize * 2)
  const meanRemoved = new Float32Array(frameSize)

  for (let frameIndex = 0; frameIndex < frameCount; frameIndex += 1) {
    const frame = frames[frameIndex]

    if (frame.rms >= rmsThreshold) {
      const start = frameIndex * hopSize
      let mean = 0

      for (let i = 0; i < frameSize; i += 1) {
        mean += samples[start + i]
      }
      mean /= frameSize

      for (let i = 0; i < frameSize; i += 1) {
        meanRemoved[i] = samples[start + i] - mean
      }

      const correlation = autocorrelation(meanRemoved, fftSize)
      frame.candidates = buildCandidates(correlation, sampleRate, options)
    }

    if (onProgress && frameIndex % 250 === 0) {
      onProgress(frameIndex / frameCount)
      await new Promise(resolve => setTimeout(resolve, 0))
    }

    if (isCancelled && isCancelled()) {
      const error = new Error('Analysis cancelled')
      error.name = 'AbortError'
      throw error
    }
  }

  if (onProgress) onProgress(1)

  // Viterbi smoothing over candidate + unvoiced states.
  const backpointers = []
  let previousScores = null
  let previousCandidates = null

  for (let frameIndex = 0; frameIndex < frameCount; frameIndex += 1) {
    const candidates = frames[frameIndex].candidates
    const stateCount = candidates.length + 1
    const unvoicedIndex = candidates.length
    const scores = new Float32Array(stateCount)
    const back = new Int16Array(stateCount).fill(-1)

    for (let state = 0; state < stateCount; state += 1) {
      const emission = state === unvoicedIndex
        ? options.unvoicedEmission
        : candidates[state].score

      if (frameIndex === 0) {
        scores[state] = emission
        continue
      }

      let bestScore = -Infinity
      let bestPrevious = -1

      for (let previous = 0; previous < previousScores.length; previous += 1) {
        const previousCandidate = previous === previousCandidates.length
          ? null
          : previousCandidates[previous]
        const currentCandidate = state === unvoicedIndex
          ? null
          : candidates[state]

        const total = previousScores[previous] +
          emission -
          transitionPenalty(previousCandidate, currentCandidate)

        if (total > bestScore) {
          bestScore = total
          bestPrevious = previous
        }
      }

      scores[state] = bestScore
      back[state] = bestPrevious
    }

    backpointers.push(back)
    previousScores = scores
    previousCandidates = candidates
  }

  const chosen = new Array(frameCount).fill(-1)
  let bestFinal = 0
  for (let state = 1; state < previousScores.length; state += 1) {
    if (previousScores[state] > previousScores[bestFinal]) bestFinal = state
  }

  let state = bestFinal
  for (let frameIndex = frameCount - 1; frameIndex >= 0; frameIndex -= 1) {
    chosen[frameIndex] = state
    state = backpointers[frameIndex][state]
  }

  return frames.map((frame, frameIndex) => {
    const selected = chosen[frameIndex]
    const candidate = selected >= 0 && selected < frame.candidates.length
      ? frame.candidates[selected]
      : null

    if (!candidate) {
      return {
        time: frame.time,
        duration: frame.duration,
        frequency: null,
        midi: null,
        voiced: false,
        voicedProbability: 0,
        rms: frame.rms,
        aperiodicity: 1
      }
    }

    return {
      time: frame.time,
      duration: frame.duration,
      frequency: candidate.frequency,
      midi: candidate.midi,
      voiced: true,
      voicedProbability: Math.max(0, Math.min(1, candidate.score)),
      rms: frame.rms,
      aperiodicity: candidate.cmndf
    }
  })
}
