
import { Soundfont } from 'smplr'
import * as lamejs from '@breezystack/lamejs'

let sharedAudioContext = null
let instrumentOutputVolume = 0.8

let masterOutput = null
let recordingDestination = null
let mediaRecorder = null
let recordingChunks = []

const guitarPlayers = new Map()

const GUITAR_SOUNDS = {
  acoustic: 'acoustic_guitar_steel',
  electric: 'electric_guitar_clean',
  country: 'electric_guitar_clean'
}

function ensureAudioRouting(context) {
  if (masterOutput) return

  masterOutput = context.createGain()
  recordingDestination = context.createMediaStreamDestination()

  masterOutput.connect(context.destination)
  masterOutput.connect(recordingDestination)
}

export function setInstrumentOutputVolume(volume) {
  instrumentOutputVolume = Math.max(
    0,
    Math.min(1, Number(volume) || 0)
  )

  guitarPlayers.forEach(player => {
    player.outputGain.gain.setTargetAtTime(
      instrumentOutputVolume * 0.3,
      player.context.currentTime,
      0.015
    )
  })
}

function getAudioContext() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext

  if (!AudioContextClass) {
    throw new Error('Audio playback is not supported by this browser.')
  }

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioContextClass()
    masterOutput = null
    recordingDestination = null
    ensureAudioRouting(sharedAudioContext)
  }

  ensureAudioRouting(sharedAudioContext)

  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume()
  }

  return sharedAudioContext
}

/* ========================================
   RECORDING
======================================== */

export async function startInstrumentRecording() {
  const context = getAudioContext()

  if (!window.MediaRecorder) {
    throw new Error('Audio recording is not supported by this browser.')
  }

  if (mediaRecorder?.state === 'recording') {
    throw new Error('A recording is already in progress.')
  }

  await context.resume()

  const stream = recordingDestination.stream

  const supportedTypes = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus'
  ]

  const mimeType = supportedTypes.find(type =>
    MediaRecorder.isTypeSupported(type)
  )

  mediaRecorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream)

  recordingChunks = []

  mediaRecorder.ondataavailable = event => {
    if (event.data && event.data.size > 0) {
      recordingChunks.push(event.data)
    }
  }

  mediaRecorder.start()
}

export function stopInstrumentRecording() {
  return new Promise((resolve, reject) => {
    if (!mediaRecorder || mediaRecorder.state !== 'recording') {
      reject(new Error('There is no active recording.'))
      return
    }

    const recorder = mediaRecorder

    recorder.onstop = () => {
      const blob = new Blob(recordingChunks, {
        type: recorder.mimeType || 'audio/webm'
      })

      mediaRecorder = null
      resolve(blob)
    }

    recorder.onerror = () => {
      mediaRecorder = null
      reject(new Error('The recording could not be completed.'))
    }

    recorder.stop()
  })
}

/* ========================================
   MP3 CONVERSION
======================================== */

export async function convertRecordingToMp3(blob) {
  if (!blob || !blob.size) {
    throw new Error('There is no recording to convert.')
  }

  const context = getAudioContext()
  const audioBuffer = await context.decodeAudioData(
    await blob.arrayBuffer()
  )

  const sampleRate = audioBuffer.sampleRate
  const channels = Math.min(audioBuffer.numberOfChannels, 2)

  const encoder = new lamejs.Mp3Encoder(channels, sampleRate, 192)

  const left = audioBuffer.getChannelData(0)
  const right = channels > 1
    ? audioBuffer.getChannelData(1)
    : left

  const mp3Chunks = []
  const blockSize = 1152

  function toInt16(samples, start, end) {
    const output = new Int16Array(end - start)

    for (let i = start; i < end; i++) {
      const sample = Math.max(-1, Math.min(1, samples[i]))
      output[i - start] = sample < 0
        ? sample * 32768
        : sample * 32767
    }

    return output
  }

  for (let i = 0; i < left.length; i += blockSize) {
    const end = Math.min(i + blockSize, left.length)

    const leftChunk = toInt16(left, i, end)
    const encoded = channels > 1
      ? encoder.encodeBuffer(leftChunk, toInt16(right, i, end))
      : encoder.encodeBuffer(leftChunk)

    if (encoded.length > 0) {
      mp3Chunks.push(new Uint8Array(encoded))
    }
  }

  const finalChunk = encoder.flush()

  if (finalChunk.length > 0) {
    mp3Chunks.push(new Uint8Array(finalChunk))
  }

  return new Blob(mp3Chunks, { type: 'audio/mpeg' })
}

/* ========================================
   SAMPLED GUITAR PLAYERS
======================================== */

function createGuitarPlayer(guitarType, context) {
  const outputGain = context.createGain()

  outputGain.gain.value = instrumentOutputVolume * 0.3

  let destination = outputGain

  if (guitarType === 'country') {
    const toneFilter = context.createBiquadFilter()
    toneFilter.type = 'highshelf'
    toneFilter.frequency.value = 2500
    toneFilter.gain.value = 3

    const dryGain = context.createGain()
    const delay = context.createDelay(0.3)
    const wetGain = context.createGain()

    delay.delayTime.value = 0.095
    dryGain.gain.value = 0.88
    wetGain.gain.value = 0.18

    toneFilter.connect(dryGain)
    dryGain.connect(outputGain)

    toneFilter.connect(delay)
    delay.connect(wetGain)
    wetGain.connect(outputGain)

    destination = toneFilter
  }

  outputGain.connect(masterOutput)

  const soundfont = Soundfont(context, {
    instrument: GUITAR_SOUNDS[guitarType],
    destination,
    volume: 100,
    velocity: 100,
    maxVoices: 48
  })

  return {
    context,
    soundfont,
    outputGain,
    ready: soundfont.ready
  }
}

function getGuitarPlayer(guitarType) {
  const context = getAudioContext()

  if (!GUITAR_SOUNDS[guitarType]) {
    throw new Error(`Unknown guitar sound: ${guitarType}`)
  }

  if (!guitarPlayers.has(guitarType)) {
    const player = createGuitarPlayer(guitarType, context)
    guitarPlayers.set(guitarType, player)
  }

  return guitarPlayers.get(guitarType)
}

/* ========================================
   EXISTING SYNTHETIC PLAYBACK
======================================== */

function playSyntheticNote(midiNote, instrument) {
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
  filter.connect(masterOutput)

  if (instrument === 'piano') {
    const partials = [
      { ratio: 1, volume: 0.65 },
      { ratio: 2, volume: 0.22 },
      { ratio: 3, volume: 0.09 },
      { ratio: 4, volume: 0.035 }
    ]

    const duration = 2.2

    master.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, 0.22 * instrumentOutputVolume),
      now + 0.012
    )

    master.gain.exponentialRampToValueAtTime(
      0.0001,
      now + duration
    )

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

  master.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, 0.3 * instrumentOutputVolume),
    now + 0.004
  )

  master.gain.exponentialRampToValueAtTime(
    0.0001,
    now + duration
  )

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
}

/* ========================================
   PUBLIC PLAYBACK FUNCTIONS
======================================== */

export function playInstrumentNote(
  midiNote,
  instrument = 'piano',
  guitarType = null
) {
  try {
    if (instrument === 'guitar' && guitarType) {
      const player = getGuitarPlayer(guitarType)

      player.ready
        .then(() => {
          player.soundfont.start({
            note: midiNote,
            velocity: 100
          })
        })
        .catch(error => {
          console.error('Guitar sample loading error:', error)
        })

      return
    }

    playSyntheticNote(midiNote, instrument)
  } catch (error) {
    console.error('Audio playback error:', error)
  }
}

export function playChordNotes(
  notes,
  instrument,
  guitarType = null
) {
  notes.forEach((note, index) => {
    const delay = instrument === 'guitar' ? index * 0.075 : 0

    window.setTimeout(() => {
      playInstrumentNote(note, instrument, guitarType)
    }, delay * 1000)
  })
}
