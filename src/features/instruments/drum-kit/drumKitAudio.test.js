import assert from 'node:assert/strict'
import test from 'node:test'

// Unit tests for the drum engine's lazy sample loading.
//
// Before this change, the Drum Kit and Drum Machine pages called
// preloadAll() on mount: 27 WAV fetches (9 pads x 3 velocity layers,
// 27.7 MiB) before the user struck a single pad. The engine now loads
// the exact layer a strike needs (or preloads on hover/focus intent),
// plays the nearest already-loaded layer while the exact one loads,
// and shares fetched files across engine instances.
//
// The module-level fetch cache would otherwise leak between cases, so
// each test imports a fresh copy of the engine module (cache-busting
// query) and resets the fetch log. Fetching with a Blob body that
// contains the URL lets the fake decoder tag each buffer with its URL.

class FakeGainNode {
  constructor() {
    this.gain = {
      value: 0,
      setValueAtTime() {},
      setTargetAtTime() {},
      cancelScheduledValues() {},
      linearRampToValueAtTime() {}
    }
  }

  connect() {}

  disconnect() {}
}

class FakeBufferSource {
  constructor() {
    this.buffer = null
    this.started = false
  }

  connect() {}

  disconnect() {}

  start() {
    this.started = true
  }

  stop() {}
}

class FakeAudioContext {
  static instances = []

  static decodeCount = 0

  static hangResumeNext = false

  constructor() {
    this.state = 'running'
    this.currentTime = 0
    this.destination = {}
    this.sources = []
    this.hangResume = FakeAudioContext.hangResumeNext
    FakeAudioContext.hangResumeNext = false
    FakeAudioContext.instances.push(this)
  }

  createGain() {
    return new FakeGainNode()
  }

  createBufferSource() {
    const source = new FakeBufferSource()
    this.sources.push(source)
    return source
  }

  async decodeAudioData(arrayBuffer) {
    FakeAudioContext.decodeCount += 1
    return { tag: new TextDecoder().decode(arrayBuffer), duration: 1 }
  }

  async resume() {
    // A hanging resume() simulates calling preload while the context
    // is suspended with no user gesture to unlock it.
    if (this.hangResume) return new Promise(() => {})
    this.state = 'running'
  }

  async close() {
    this.state = 'closed'
  }
}

let fetchLog = []
let softGate = null

globalThis.window = { AudioContext: FakeAudioContext }
globalThis.fetch = async url => {
  fetchLog.push(url)
  if (softGate && url.includes('(soft)')) {
    await softGate.promise
  }
  return {
    ok: true,
    status: 200,
    blob: async () => new Blob([url], { type: 'audio/wav' })
  }
}

let importCounter = 0

async function freshFactory() {
  importCounter += 1
  const module = await import(`./drumKitAudio.js?case=${importCounter}`)
  return module.createDrumKitAudioEngine
}

function resetFakes() {
  fetchLog = []
  softGate = null
  FakeAudioContext.instances.length = 0
  FakeAudioContext.decodeCount = 0
  FakeAudioContext.hangResumeNext = false
}

function countFetches(fragment) {
  return fetchLog.filter(url => url.includes(fragment)).length
}

function lastStartedBufferTag() {
  const sources = FakeAudioContext.instances.at(-1).sources
  return sources.at(-1)?.buffer?.tag
}

test('creating an engine fetches nothing; first strike loads only its velocity layer', async () => {
  resetFakes()
  const createEngine = await freshFactory()
  const engine = createEngine()

  assert.equal(fetchLog.length, 0)

  const result = await engine.play('kick', 0.9)

  assert.equal(result.layer, 'hard')
  assert.equal(fetchLog.length, 1)
  assert.match(fetchLog[0], /Kicks\/Big%20Rusty%20-%20Kick%20\(hard\)\.wav$/)
  assert.match(lastStartedBufferTag(), /Kick%20\(hard\)/)

  // Repeating the same strike needs no new fetch.
  await engine.play('kick', 0.9)
  assert.equal(fetchLog.length, 1)

  await engine.dispose()
})

test('strike with unloaded layer plays nearest loaded layer immediately, exact layer loads in background', async () => {
  resetFakes()
  const createEngine = await freshFactory()
  const engine = createEngine()

  await engine.play('snare', 0.9)
  assert.equal(countFetches('Snare'), 1)

  let releaseGate
  softGate = { promise: new Promise(resolve => { releaseGate = resolve }) }

  // The soft layer fetch is gated (slow network); the strike must not
  // wait for it because the hard layer is already loaded.
  const result = await engine.play('snare', 0.2)
  assert.equal(result.layer, 'hard')
  assert.equal(countFetches('Snare%20(soft)'), 1)

  releaseGate()
  softGate = null
  await engine.preloadPad('snare', 'soft')

  const exact = await engine.play('snare', 0.2)
  assert.equal(exact.layer, 'soft')
  assert.equal(countFetches('Snare%20(soft)'), 1)

  await engine.dispose()
})

test('preloadPad loads one pad (all layers, or a single layer) and nothing else', async () => {
  resetFakes()
  const createEngine = await freshFactory()
  const engine = createEngine()

  await engine.preloadPad('ride')
  assert.equal(fetchLog.length, 3)
  assert.ok(fetchLog.every(url => url.includes('Ride')))

  await engine.preloadPad('crash', 'hard')
  assert.equal(fetchLog.length, 4)
  assert.match(fetchLog[3], /Crash%20\(hard\)/)

  await engine.dispose()
})

test('preloadPad completes without waiting for resume() to resolve', async () => {
  resetFakes()
  FakeAudioContext.hangResumeNext = true
  const createEngine = await freshFactory()
  const engine = createEngine()

  await engine.preloadPad('kick', 'hard')

  assert.equal(countFetches('Kick'), 1)

  await engine.dispose()
})

test('sample files are fetched once per URL across engine instances', async () => {
  resetFakes()
  const createEngine = await freshFactory()

  const first = createEngine()
  await first.play('kick', 0.9)
  assert.equal(fetchLog.length, 1)
  assert.equal(FakeAudioContext.decodeCount, 1)

  const second = createEngine()
  await second.play('kick', 0.9)

  // No second download (shared fetch cache), but the second engine
  // still decodes into its own context and plays the same sample.
  assert.equal(fetchLog.length, 1)
  assert.equal(FakeAudioContext.decodeCount, 2)
  assert.match(lastStartedBufferTag(), /Kick%20\(hard\)/)

  await first.dispose()
  await second.dispose()
})

test('preloadAll still loads every pad/layer exactly once (explicit warm-up API preserved)', async () => {
  resetFakes()
  const createEngine = await freshFactory()
  const engine = createEngine()

  await engine.preloadAll()

  assert.equal(fetchLog.length, 27)
  assert.equal(new Set(fetchLog).size, 27)
  assert.equal(engine.getLoadedSampleCount(), 27)

  await engine.dispose()
})

test('unknown pad and disposed engine reject as before', async () => {
  resetFakes()
  const createEngine = await freshFactory()
  const engine = createEngine()

  await assert.rejects(engine.play('nope', 0.5), /Unknown drum pad/)

  await engine.dispose()
  await assert.rejects(engine.play('kick', 0.9), /disposed/)
})
