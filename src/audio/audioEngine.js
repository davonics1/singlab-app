let sharedAudioContext = null
let masterGain = null
let limiter = null
let instrumentOutputVolume = 0.8

// Shared master output bus. A single gain stage plus a limiter is used by
// every instrument voice so loudness is controlled in one place and peaks are
// prevented from clipping, instead of boosting each sound individually.
const OUTPUT_GAIN = 2.0

function normalizeOutputVolume(volume) {
  const value = Number(volume)
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

export function setInstrumentOutputVolume(volume) {
  instrumentOutputVolume = normalizeOutputVolume(volume)

  // Apply the change to the shared master bus as well as to future notes,
  // so sustained voices already playing follow the Settings slider live.
  if (masterGain && sharedAudioContext?.state !== 'closed') {
    masterGain.gain.setTargetAtTime(
      OUTPUT_GAIN * instrumentOutputVolume,
      sharedAudioContext.currentTime,
      0.015
    )
  }
}

export function getInstrumentOutputVolume() {
  return instrumentOutputVolume
}

function getAudioContext() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext

  if (!AudioContextClass) {
    throw new Error('Audio playback is not supported by this browser.')
  }

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioContextClass()

    // Build the shared output chain once per AudioContext:
    // voices -> masterGain -> limiter (brick-wall) -> destination.
    masterGain = sharedAudioContext.createGain()
    masterGain.gain.value = OUTPUT_GAIN * instrumentOutputVolume

    limiter = sharedAudioContext.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.003
    limiter.release.value = 0.25

    masterGain.connect(limiter)
    limiter.connect(sharedAudioContext.destination)
  }

  if (sharedAudioContext.state === 'suspended') {
    // resume() needs a user gesture and returns a promise that can
    // reject (autoplay policy, interrupted context). Never leave it
    // floating unhandled: subsequent note calls retry the resume.
    const resumePromise = sharedAudioContext.resume()
    if (resumePromise?.catch) {
      resumePromise.catch(() => {})
    }
  }

  return sharedAudioContext
}

function getMasterOutput() {
  // Lazily ensure the context (and therefore the master chain) exists.
  getAudioContext()
  return masterGain
}

export function playInstrumentNote(midiNote, instrument = 'piano') {
  try {
    const context = getAudioContext()
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12)
    const now = context.currentTime

    const master = context.createGain()
    const filter = context.createBiquadFilter()

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(
      instrument === 'piano' ? 6500 : 5200,
      now
    )

    master.gain.setValueAtTime(0.0001, now)
    master.connect(filter)
    filter.connect(getMasterOutput())

    if (instrument === 'piano') {
      const partials = [
        { ratio: 1, volume: 0.65 },
        { ratio: 2, volume: 0.22 },
        { ratio: 3, volume: 0.09 },
        { ratio: 4, volume: 0.035 }
      ]

      const duration = 2.2

      master.gain.exponentialRampToValueAtTime(0.22, now + 0.012)
      master.gain.exponentialRampToValueAtTime(0.0001, now + duration)

      partials.forEach(partial => {
        const oscillator = context.createOscillator()
        const partialGain = context.createGain()

        oscillator.type = 'triangle'
        oscillator.frequency.setValueAtTime(
          frequency * partial.ratio,
          now
        )

        partialGain.gain.setValueAtTime(partial.volume, now)
        oscillator.connect(partialGain)
        partialGain.connect(master)

        oscillator.start(now)
        oscillator.stop(now + duration + 0.05)
      })

      window.setTimeout(() => {
        master.disconnect()
        filter.disconnect()
      }, (duration + 0.3) * 1000)

      return
    }

    const duration = 1.8

    master.gain.exponentialRampToValueAtTime(0.3, now + 0.004)
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    const guitarPartials = [
      { ratio: 1, volume: 0.8 },
      { ratio: 2, volume: 0.24 },
      { ratio: 3, volume: 0.1 },
      { ratio: 4, volume: 0.035 }
    ]

    guitarPartials.forEach((partial, index) => {
      const oscillator = context.createOscillator()
      const partialGain = context.createGain()

      oscillator.type = index === 0 ? 'triangle' : 'sine'
      oscillator.frequency.setValueAtTime(
        frequency * partial.ratio,
        now
      )

      partialGain.gain.setValueAtTime(partial.volume, now)
      partialGain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + duration * (1 - index * 0.12)
      )

      oscillator.connect(partialGain)
      partialGain.connect(master)

      oscillator.start(now)
      oscillator.stop(now + duration + 0.05)
    })

    window.setTimeout(() => {
      master.disconnect()
      filter.disconnect()
    }, (duration + 0.3) * 1000)
  } catch (error) {
    console.error('Audio playback error:', error)
  }
}

export function playChordNotes(notes, instrument) {
  notes.forEach((note, index) => {
    const delay = instrument === 'guitar' ? index * 0.075 : 0

    window.setTimeout(() => {
      playInstrumentNote(note, instrument)
    }, delay * 1000)
  })
}

// Additional instrument voices. Kept separate from the existing Piano/Guitar
// paths so their sound and behaviour remain unchanged.
export function playExpandedInstrumentNote(midiNote, instrument, options = {}) {
  try {
    if (!Number.isFinite(midiNote)) return

    const context = getAudioContext()
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12)
    const now = context.currentTime
    const pressure = Math.min(1, Math.max(0.2, Number(options.pressure) || 0.65))
    const output = context.createGain()
    const filter = context.createBiquadFilter()
    const isViolin = instrument === 'violin'
    const isBass = instrument === 'bass'
    const duration = isViolin ? 2.8 : isBass ? 2.1 : 1.8

    output.gain.setValueAtTime(0.0001, now)
    output.connect(getMasterOutput())

    if (isViolin) {
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(9000, frequency * (5 + pressure * 3)), now)
      filter.Q.setValueAtTime(0.7, now)
      filter.connect(output)
      output.gain.exponentialRampToValueAtTime(0.12 * pressure, now + 0.12)
      output.gain.setValueAtTime(0.12 * pressure, now + duration - 0.35)
      output.gain.exponentialRampToValueAtTime(0.0001, now + duration)

      const bowed = context.createOscillator()
      const body = context.createOscillator()
      const bodyGain = context.createGain()
      bowed.type = 'sawtooth'
      bowed.frequency.setValueAtTime(frequency, now)
      body.type = 'triangle'
      body.frequency.setValueAtTime(frequency * 2, now)
      bodyGain.gain.setValueAtTime(0.16, now)
      bowed.connect(filter)
      body.connect(bodyGain)
      bodyGain.connect(filter)

      if (options.vibrato !== false) {
        const vibrato = context.createOscillator()
        const vibratoDepth = context.createGain()
        vibrato.type = 'sine'
        vibrato.frequency.setValueAtTime(5.2, now)
        vibratoDepth.gain.setValueAtTime(frequency * 0.004, now)
        vibrato.connect(vibratoDepth)
        vibratoDepth.connect(bowed.frequency)
        vibratoDepth.connect(body.frequency)
        vibrato.start(now + 0.2)
        vibrato.stop(now + duration)
        window.setTimeout(() => vibrato.disconnect(), (duration + 0.2) * 1000)
      }

      bowed.start(now)
      body.start(now)
      bowed.stop(now + duration + 0.05)
      body.stop(now + duration + 0.05)
      window.setTimeout(() => {
        bowed.disconnect()
        body.disconnect()
        bodyGain.disconnect()
        filter.disconnect()
        output.disconnect()
      }, (duration + 0.3) * 1000)
      return
    }

    // A short noise burst exciting a tuned feedback delay gives the plucked
    // strings a much more string-like decay than a plain oscillator tone.
    const period = 1 / frequency
    const sampleCount = Math.max(32, Math.round(context.sampleRate * period))
    const noiseBuffer = context.createBuffer(1, sampleCount, context.sampleRate)
    const noise = noiseBuffer.getChannelData(0)
    for (let index = 0; index < sampleCount; index += 1) {
      noise[index] = (Math.random() * 2 - 1) * (1 - index / sampleCount * 0.18)
    }

    const burst = context.createBufferSource()
    const resonator = context.createDelay(0.1)
    const feedback = context.createGain()
    burst.buffer = noiseBuffer
    burst.connect(filter)
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(
      Math.min(isBass ? 1800 : 8500, frequency * (isBass ? 7 : 12)),
      now
    )
    filter.Q.setValueAtTime(0.35, now)
    filter.connect(resonator)
    resonator.delayTime.setValueAtTime(Math.min(0.09, Math.max(0.001, period)), now)
    feedback.gain.setValueAtTime(isBass ? 0.975 : 0.955, now)
    resonator.connect(feedback)
    feedback.connect(resonator)
    resonator.connect(output)

    const peak = (isBass ? 0.34 : 0.28) * pressure
    output.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), now + 0.008)
    output.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    burst.start(now)
    burst.stop(now + period * 1.2)

    window.setTimeout(() => {
      burst.disconnect()
      filter.disconnect()
      resonator.disconnect()
      feedback.disconnect()
      output.disconnect()
    }, (duration + 0.35) * 1000)
  } catch (error) {
    console.error('Instrument playback error:', error)
  }
}
