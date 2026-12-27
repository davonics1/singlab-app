import assert from 'node:assert/strict'
import test from 'node:test'
import {
  computeChromagram,
  detectChords,
  segmentChromagram
} from './chordDetection.js'

const SAMPLE_RATE = 16000

function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

function renderChord(midiNotes, durationSeconds = 2) {
  const sampleCount = Math.floor(SAMPLE_RATE * durationSeconds)
  const samples = new Float32Array(sampleCount)

  midiNotes.forEach(midi => {
    const frequency = midiToFrequency(midi)
    for (let i = 0; i < sampleCount; i += 1) {
      const time = i / SAMPLE_RATE
      samples[i] +=
        0.22 *
        Math.sin(2 * Math.PI * frequency * time) *
        (1 + 0.3 * Math.sin(2 * Math.PI * 2 * time))
    }
  })

  // Short fades avoid clicks at chord boundaries.
  for (let i = 0; i < sampleCount; i += 1) {
    const fade = Math.min(
      1,
      i / (SAMPLE_RATE * 0.05),
      (sampleCount - i) / (SAMPLE_RATE * 0.05)
    )
    samples[i] *= Math.max(fade, 0)
  }

  return samples
}

function renderProgression(chords) {
  const parts = chords.map(notes => renderChord(notes))
  const totalLength = parts.reduce((sum, part) => sum + part.length, 0)
  const samples = new Float32Array(totalLength)
  let offset = 0
  parts.forEach(part => {
    samples.set(part, offset)
    offset += part.length
  })
  return samples
}

const chromaForPitchClass = pitchClass =>
  Array.from({ length: 12 }, (_, index) => (index === pitchClass ? 1 : 0))

function framesFor(spec) {
  let frameIndex = 0
  return spec.flatMap(([pitchClass, count, rms = 0.2]) =>
    Array.from({ length: count }, () => ({
      time: frameIndex++ * 0.1,
      duration: 0.1,
      rms,
      chroma: chromaForPitchClass(pitchClass)
    }))
  )
}

test('detects the C-Am-G synthetic progression', async () => {
  const samples = renderProgression([
    [60, 64, 67], // C
    [57, 60, 64], // Am
    [55, 59, 62] // G
  ])

  const segments = await detectChords(samples, SAMPLE_RATE)
  assert.deepEqual(
    segments.map(segment => segment.name),
    ['C', 'Am', 'G']
  )
})

test('detects the G-Em-C-D7 synthetic progression', async () => {
  const samples = renderProgression([
    [55, 59, 62], // G
    [52, 55, 59], // Em
    [60, 64, 67], // C
    [50, 54, 57, 60] // D7
  ])

  const segments = await detectChords(samples, SAMPLE_RATE)
  assert.deepEqual(
    segments.map(segment => segment.name),
    ['G', 'Em', 'C', 'D7']
  )
})

test('returns no chords for silence', async () => {
  const segments = await detectChords(
    new Float32Array(SAMPLE_RATE * 2),
    SAMPLE_RATE
  )
  assert.deepEqual(segments, [])
})

test('reports incremental progress during the STFT stage', async () => {
  const samples = renderProgression([
    [55, 59, 62],
    [52, 55, 59],
    [60, 64, 67],
    [50, 54, 57, 60]
  ])
  const progress = []

  await detectChords(samples, SAMPLE_RATE, {
    onProgress: value => progress.push(value)
  })

  const stftProgress = progress.filter(value => value > 0 && value <= 0.6)
  assert.ok(
    stftProgress.filter(value => value < 0.6).length >= 2,
    `expected several intermediate STFT progress values, got ${progress}`
  )
  assert.equal(Math.max(...stftProgress), 0.6)
  assert.ok(progress.every((value, index) => index === 0 || value >= progress[index - 1]))
  assert.equal(progress[progress.length - 1], 1)
})

test('cancellation interrupts chromagram computation between batches', async () => {
  const samples = renderProgression([
    [55, 59, 62],
    [52, 55, 59],
    [60, 64, 67],
    [50, 54, 57, 60]
  ])
  const progress = []
  let cancelled = false

  await assert.rejects(
    computeChromagram(samples, SAMPLE_RATE, {
      batchFrames: 4,
      onProgress: value => {
        progress.push(value)
        cancelled = true
      },
      isCancelled: () => cancelled
    }),
    error => error.name === 'AbortError'
  )

  assert.equal(progress.length, 1)
  assert.ok(progress[0] > 0 && progress[0] < 1)
})

test('detectChords stops promptly when cancelled during STFT', async () => {
  const samples = renderProgression([
    [55, 59, 62],
    [52, 55, 59],
    [60, 64, 67],
    [50, 54, 57, 60]
  ])
  const progress = []
  let cancelled = false

  const segments = await detectChords(samples, SAMPLE_RATE, {
    onProgress: value => {
      progress.push(value)
      if (value > 0) cancelled = true
    },
    isCancelled: () => cancelled
  })

  assert.deepEqual(segments, [])
  assert.equal(progress.length, 1)
  assert.ok(progress[0] > 0 && progress[0] < 0.6)
})

test('segmenter preserves confirmed transitions', () => {
  const segments = segmentChromagram(
    framesFor([
      [0, 8],
      [1, 8],
      [0, 8]
    ])
  )

  assert.equal(segments.length, 3)
  assert.deepEqual(
    segments.map(segment => segment.frameCount),
    [8, 8, 8]
  )
})

test('segmenter flushes a short trailing transition instead of losing it', () => {
  const segments = segmentChromagram(
    framesFor([
      [0, 8],
      [1, 1]
    ])
  )

  assert.equal(segments.length, 2)
  assert.equal(segments[1].start, 0.8)
  assert.equal(segments[1].frameCount, 1)
  assert.equal(segments[1].meanChroma[1], 1)
})

test('segmenter flushes a pending transition before silence', () => {
  const segments = segmentChromagram(
    framesFor([
      [0, 8],
      [1, 1],
      [0, 2, 0]
    ])
  )

  assert.equal(segments.length, 2)
  assert.equal(segments[1].frameCount, 1)
  assert.equal(segments[1].meanChroma[1], 1)
})

test('segmenter returns an unconfirmed pending frame to the current segment', () => {
  const segments = segmentChromagram(
    framesFor([
      [0, 8],
      [1, 1],
      [0, 8]
    ])
  )

  assert.equal(segments.length, 1)
  assert.equal(segments[0].frameCount, 17)
  assert.ok(Math.abs(segments[0].meanChroma[1] - 1 / 17) < 1e-9)
})
