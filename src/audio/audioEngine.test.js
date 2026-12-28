import assert from 'node:assert/strict'
import test from 'node:test'

// Regression tests for shared-engine AudioContext handling.
// getAudioContext() calls resume() whenever the shared context is
// suspended; before the fix that promise was left floating, so a
// browser rejecting resume() (no user gesture yet, autoplay policy)
// produced an unhandled rejection on the first note of a session.

function fakeParam() {
  return {
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {}
  }
}

function fakeNode() {
  const target = {
    gain: fakeParam(),
    frequency: fakeParam(),
    detune: fakeParam(),
    Q: fakeParam(),
    threshold: fakeParam(),
    knee: fakeParam(),
    ratio: fakeParam(),
    attack: fakeParam(),
    release: fakeParam(),
    playbackRate: fakeParam(),
    delayTime: fakeParam(),
    buffer: null,
    onended: null
  }
  return new Proxy(target, {
    get(object, property) {
      if (property in object) return object[property]
      return () => fakeNode()
    },
    set(object, property, value) {
      object[property] = value
      return true
    }
  })
}

let resumeCalls = 0
let resumeMode = 'reject'

class FakeAudioContext {
  constructor() {
    this.state = 'suspended'
    this.currentTime = 0
    this.destination = {}
    this.sampleRate = 44100
  }

  createGain() {
    return fakeNode()
  }

  createDynamicsCompressor() {
    return fakeNode()
  }

  createBiquadFilter() {
    return fakeNode()
  }

  createOscillator() {
    return fakeNode()
  }

  createBufferSource() {
    return fakeNode()
  }

  createDelay() {
    return fakeNode()
  }

  createBuffer(_channels, length) {
    return { getChannelData: () => new Float32Array(length) }
  }

  resume() {
    resumeCalls += 1
    if (resumeMode === 'reject') {
      return Promise.reject(new Error('AudioContext resume blocked'))
    }
    this.state = 'running'
    return Promise.resolve()
  }
}

globalThis.window = {
  AudioContext: FakeAudioContext,
  // Cleanup timers inside the engine are irrelevant here; don't let
  // them keep the test process alive.
  setTimeout: () => 0
}

const { playInstrumentNote, playExpandedInstrumentNote } = await import(
  './audioEngine.js'
)

async function flush() {
  await new Promise(resolve => setTimeout(resolve, 25))
}

test('rejecting resume() is caught, not leaked as an unhandled rejection', async () => {
  resumeMode = 'reject'
  resumeCalls = 0

  assert.doesNotThrow(() => playInstrumentNote(69, 'piano'))
  assert.doesNotThrow(() => playInstrumentNote(72, 'guitar'))
  assert.doesNotThrow(() => playExpandedInstrumentNote(69, 'violin'))
  assert.doesNotThrow(() => playExpandedInstrumentNote(45, 'bass'))

  assert.ok(resumeCalls >= 1)

  // Let any floating rejection surface: Node's default unhandled-
  // rejection behaviour fails this file if one escaped.
  await flush()
})

test('successful resume() leaves the shared context running for later notes', async () => {
  resumeMode = 'resolve'
  const callsBefore = resumeCalls

  assert.doesNotThrow(() => playInstrumentNote(69, 'piano'))

  // The context was suspended by the previous test's rejected resumes,
  // so this note must attempt one (now successful) resume.
  assert.ok(resumeCalls > callsBefore)

  await flush()
})
