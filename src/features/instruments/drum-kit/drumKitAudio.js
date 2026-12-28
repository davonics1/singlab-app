import {
  DRUM_PADS,
  DRUM_KIT_BASE_PATH
} from './drumKitSounds.js'

const VELOCITY_LEVELS = {
  soft: { min: 0, max: 0.35 },
  medium: { min: 0.35, max: 0.7 },
  hard: { min: 0.7, max: 1 }
}

function getVelocityLayer(velocity) {
  if (velocity < 0.35) return 'soft'
  if (velocity < 0.7) return 'medium'
  return 'hard'
}

function encodePathPart(value) {
  return encodeURIComponent(value).replace(/%2F/gi, '/')
}

function buildSampleUrl(pad, layer) {
  const filename = `${pad.sample} (${layer}).wav`
  return `${DRUM_KIT_BASE_PATH}/${encodePathPart(pad.category)}/${encodePathPart(filename)}`
}

// Fetched sample files are shared by every engine instance in this
// session (Drum Kit, Drum Machine and Academy lessons each create their
// own engine/context). Without this, the same WAV could be downloaded
// once per engine. Only the encoded bytes (Blob) are shared — each
// engine still decodes into its own AudioContext, so buffers are never
// played across contexts. Failed fetches are evicted so a later strike
// can retry. Blobs are only retained for samples actually requested.
const sampleFileCache = new Map()

function fetchSampleFile(url) {
  if (!sampleFileCache.has(url)) {
    const promise = fetch(url)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Could not load drum sample: ${url} (${response.status})`)
        }

        return response.blob()
      })
      .catch(error => {
        sampleFileCache.delete(url)
        throw error
      })

    sampleFileCache.set(url, promise)
  }

  return sampleFileCache.get(url)
}

function normalizeEngineVolume(volume, fallback) {
  const value = Number(volume)
  return Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback
}

export function createDrumKitAudioEngine({ initialVolume = 0.85 } = {}) {
  let audioContext = null
  let masterGain = null
  let masterVolume = normalizeEngineVolume(initialVolume, 0.85)
  let disposed = false

  const sampleCache = new Map()
  const loadingSamples = new Map()
  const padVolumes = new Map()
  const activeVoices = new Set()
  const padLookup = new Map(DRUM_PADS.map(pad => [pad.id, pad]))

  function getContext() {
    if (disposed) {
      throw new Error('The Drum Kit audio engine has been disposed.')
    }

    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext

      if (!AudioContextClass) {
        throw new Error('Web Audio is not supported by this browser.')
      }

      audioContext = new AudioContextClass()
      masterGain = audioContext.createGain()
      masterGain.gain.value = masterVolume
      masterGain.connect(audioContext.destination)
    }

    return audioContext
  }

  async function resume() {
    const context = getContext()

    if (context.state === 'suspended') {
      await context.resume()
    }

    return context
  }

  async function loadSample(pad, layer) {
    const cacheKey = `${pad.id}:${layer}`

    if (sampleCache.has(cacheKey)) {
      return sampleCache.get(cacheKey)
    }

    if (loadingSamples.has(cacheKey)) {
      return loadingSamples.get(cacheKey)
    }

    const context = getContext()
    const url = buildSampleUrl(pad, layer)

    const loadPromise = fetchSampleFile(url)
      .then(blob => blob.arrayBuffer())
      .then(arrayBuffer => context.decodeAudioData(arrayBuffer))
      .then(audioBuffer => {
        sampleCache.set(cacheKey, audioBuffer)
        loadingSamples.delete(cacheKey)
        return audioBuffer
      })
      .catch(error => {
        loadingSamples.delete(cacheKey)
        throw error
      })

    loadingSamples.set(cacheKey, loadPromise)
    return loadPromise
  }

  function chokeOpenHat() {
    if (!audioContext) return

    const now = audioContext.currentTime

    for (const voice of activeVoices) {
      if (voice.padId !== 'openHat') continue

      voice.gainNode.gain.cancelScheduledValues(now)
      voice.gainNode.gain.setValueAtTime(
        Math.max(voice.gainNode.gain.value, 0.0001),
        now
      )
      voice.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.035)

      try {
        voice.source.stop(now + 0.04)
      } catch {
        // The source may already have stopped.
      }
    }
  }

  async function play(padId, velocity = 0.8) {
    const pad = padLookup.get(padId)

    if (!pad) {
      throw new Error(`Unknown drum pad: ${padId}`)
    }

    const safeVelocity = Math.min(1, Math.max(0.01, Number(velocity) || 0.01))
    const layer = getVelocityLayer(safeVelocity)

    const context = await resume()

    let audioBuffer = sampleCache.get(`${pad.id}:${layer}`)
    let playedLayer = layer

    if (!audioBuffer) {
      // No sample for this pad yet, or not this velocity layer: if any
      // layer of the pad is already loaded, play the nearest one right
      // away and load the exact layer in the background for the next
      // strike. Only a completely unloaded pad waits for its sample.
      const layerOrder = Object.keys(VELOCITY_LEVELS)
      const requestedIndex = layerOrder.indexOf(layer)
      const fallbackLayer = layerOrder
        .filter(candidate => candidate !== layer && sampleCache.has(`${pad.id}:${candidate}`))
        .sort(
          (a, b) =>
            Math.abs(layerOrder.indexOf(a) - requestedIndex) -
            Math.abs(layerOrder.indexOf(b) - requestedIndex)
        )[0]

      if (fallbackLayer) {
        playedLayer = fallbackLayer
        audioBuffer = sampleCache.get(`${pad.id}:${fallbackLayer}`)
        loadSample(pad, layer).catch(() => {})
      } else {
        audioBuffer = await loadSample(pad, layer)
      }
    }

    if (padId === 'closedHat') {
      chokeOpenHat()
    }

    const source = context.createBufferSource()
    const padGain = context.createGain()
    const now = context.currentTime
    const padVolume = padVolumes.has(padId) ? padVolumes.get(padId) : 1

    source.buffer = audioBuffer
    padGain.gain.setValueAtTime(padVolume, now)

    source.connect(padGain)
    padGain.connect(masterGain)

    const voice = {
      padId,
      source,
      gainNode: padGain
    }

    activeVoices.add(voice)

    source.onended = () => {
      activeVoices.delete(voice)
      source.disconnect()
      padGain.disconnect()
    }

    source.start(now)

    return {
      padId,
      velocity: safeVelocity,
      layer: playedLayer
    }
  }

  function setMasterVolume(volume) {
    masterVolume = normalizeEngineVolume(volume, masterVolume)

    if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(
        masterVolume,
        audioContext.currentTime,
        0.015
      )
    }
  }

  function setPadVolume(padId, volume) {
    if (!padLookup.has(padId)) return

    const safeVolume = Math.min(1, Math.max(0, Number(volume) || 0))
    padVolumes.set(padId, safeVolume)

    if (!audioContext) return

    const now = audioContext.currentTime

    for (const voice of activeVoices) {
      if (voice.padId === padId) {
        voice.gainNode.gain.setTargetAtTime(safeVolume, now, 0.015)
      }
    }
  }

  function stopAll() {
    if (!audioContext) return

    const now = audioContext.currentTime

    for (const voice of activeVoices) {
      try {
        voice.gainNode.gain.cancelScheduledValues(now)
        voice.gainNode.gain.setTargetAtTime(0, now, 0.008)
        voice.source.stop(now + 0.04)
      } catch {
        // Ignore voices that have already stopped.
      }
    }
  }

  async function preloadPad(padId, layer) {
    const pad = padLookup.get(padId)

    if (!pad) {
      throw new Error(`Unknown drum pad: ${padId}`)
    }

    // Only a context is needed (for decodeAudioData, which works while
    // suspended). Deliberately do not await resume(): callers use this
    // for hover/focus intent signals, and resume() can stall until a
    // user gesture. play() still resumes the context before sounding.
    getContext()

    const layers =
      layer && VELOCITY_LEVELS[layer] ? [layer] : Object.keys(VELOCITY_LEVELS)

    return Promise.all(layers.map(name => loadSample(pad, name)))
  }

  async function preloadAll() {
    if (disposed) return

    // Explicit warm-up only (e.g. before a lesson demo sequence). Pages
    // no longer call this on mount: samples load lazily via play() and
    // preloadPad(), so opening a drum page downloads nothing.
    const layers = Object.keys(VELOCITY_LEVELS)
    const jobs = []

    for (const pad of padLookup.values()) {
      for (const layer of layers) {
        jobs.push(loadSample(pad, layer).catch(() => {}))
      }
    }

    await Promise.all(jobs)
  }

  function getLoadedSampleCount() {
    return sampleCache.size
  }

  async function dispose() {
    if (disposed) return

    stopAll()
    disposed = true
    sampleCache.clear()
    loadingSamples.clear()

    if (audioContext && audioContext.state !== 'closed') {
      await audioContext.close()
    }

    audioContext = null
    masterGain = null
  }

  return {
    play,
    resume,
    setMasterVolume,
    setPadVolume,
    stopAll,
    preloadPad,
    preloadAll,
    getLoadedSampleCount,
    dispose
  }
}
