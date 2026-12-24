import { Soundfont, DrumMachine, Sampler } from 'smplr'
import {
  getSharedAudioRouting,
  registerExpandedOutputGain
} from '../../../audio/audioEngine'

const players = new Map()

let expandedVolume = null

let drumMachinePlayer = null
let drumMachineOutput = null
let drumMachineUnregister = null
let drumMachineReady = null
let drumMachineName = null

let ukulelePlayer = null
let ukuleleOutput = null
let ukuleleUnregister = null
let ukuleleReady = null

let drumKitPlayer = null
let drumKitOutput = null
let drumKitUnregister = null
let drumKitReady = null

const DEFAULT_SOUNDS = {
  bass: 'electric_bass_finger',
  organ: 'drawbar_organ'
}

const UKULELE_PRESET = {
  meta: {
    name: 'FreePats Tenor Ukulele',
    license: 'CC0 1.0',
    source: 'https://github.com/freepats/ukulele1'
  },
  samples: {
    baseUrl: 'https://raw.githubusercontent.com/freepats/ukulele1/main/samples',
    formats: ['flac']
  },
  defaults: {
    ampRelease: 0.35
  },
  groups: [{
    regions: [
      { sample: 'C4', keyRange: [58, 60], pitch: 60 },
      { sample: 'D4', keyRange: [61, 62], pitch: 62 },
      { sample: 'E4', keyRange: [63, 64], pitch: 64 },
      { sample: 'F#4', keyRange: [65, 66], pitch: 66 },
      { sample: 'G4', key: 67, pitch: 67 },
      { sample: 'A4', keyRange: [68, 69], pitch: 69 },
      { sample: 'B4', keyRange: [70, 71], pitch: 71 },
      { sample: 'C#5', keyRange: [72, 73], pitch: 73 },
      { sample: 'D#5', keyRange: [74, 75], pitch: 75 },
      { sample: 'F5', keyRange: [76, 77], pitch: 77 },
      { sample: 'G5', keyRange: [78, 79], pitch: 79 },
      { sample: 'A5', keyRange: [80, 82], pitch: 81 },
      { sample: 'C6', keyRange: [83, 86], pitch: 84 }
    ]
  }]
}

const ACOUSTIC_DRUM_BUFFERS = {
  kick: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/kick-01.wav',
  snare: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/snare-01.wav',
  closedHat: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/hihat-closed.wav',
  openHat: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/hihat-open.wav',
  highTom: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/tom-01.wav',
  midTom: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/tom-02.wav',
  floorTom: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/tom-03.wav',
  crash: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/crash-01.wav',
  ride: 'https://oramics.github.io/sampled/DRUMS/pearl-master-studio/samples/ride-01.wav'
}

const ACOUSTIC_DRUM_LABELS = {
  kick: 'Kick',
  snare: 'Snare',
  closedHat: 'Closed Hi-Hat',
  openHat: 'Open Hi-Hat',
  highTom: 'High Tom',
  midTom: 'Mid Tom',
  floorTom: 'Floor Tom',
  crash: 'Crash',
  ride: 'Ride'
}

function getRouting() {
  const routing = getSharedAudioRouting()

  if (expandedVolume === null) {
    expandedVolume = routing.volume
  }

  return routing
}

function createOutputGain(context, destination) {
  const outputGain = context.createGain()
  outputGain.gain.value = expandedVolume ?? 0.7
  outputGain.connect(destination)

  return {
    outputGain,
    unregister: registerExpandedOutputGain(outputGain)
  }
}

function createSampledPlayer(instrumentId, soundfont) {
  const { context, destination } = getRouting()
  const { outputGain, unregister } = createOutputGain(context, destination)

  const player = Soundfont(context, {
    instrument: soundfont,
    destination: outputGain,
    volume: 100,
    velocity: 100,
    maxVoices: 48
  })

  return { player, outputGain, unregister, ready: player.ready }
}

async function getSampledPlayer(instrumentId, soundfont) {
  const key = `${instrumentId}:${soundfont}`
  let entry = players.get(key)

  if (!entry) {
    entry = createSampledPlayer(instrumentId, soundfont)
    players.set(key, entry)

    try {
      await entry.ready
    } catch (error) {
      players.delete(key)
      entry.unregister()
      entry.outputGain.disconnect()
      entry.player.dispose()
      throw error
    }
  } else {
    await entry.ready
  }

  return entry.player
}

export function setExpandedInstrumentVolume(volume) {
  expandedVolume = Math.max(0, Math.min(1, Number(volume) || 0))

  const updateGain = gain => {
    if (gain && gain.context.state !== 'closed') {
      gain.gain.setTargetAtTime(
        expandedVolume,
        gain.context.currentTime,
        0.015
      )
    }
  }

  players.forEach(entry => updateGain(entry.outputGain))
  updateGain(drumMachineOutput)
  updateGain(ukuleleOutput)
  updateGain(drumKitOutput)
}

export async function playExpandedNote(
  instrumentId,
  midiNote,
  soundfont = DEFAULT_SOUNDS[instrumentId]
) {
  if (!Number.isInteger(midiNote) || midiNote < 0 || midiNote > 127) {
    throw new Error('Please provide a valid MIDI note.')
  }

  if (!soundfont) {
    throw new Error(`No soundfont configured for ${instrumentId}.`)
  }

  const player = await getSampledPlayer(instrumentId, soundfont)
  return player.start({ note: midiNote })
}

export async function playExpandedChord(
  instrumentId,
  midiNotes,
  soundfont = DEFAULT_SOUNDS[instrumentId]
) {
  const player = await getSampledPlayer(instrumentId, soundfont)

  return midiNotes.map(note => {
    if (!Number.isInteger(note) || note < 0 || note > 127) {
      throw new Error(`Invalid MIDI note: ${note}`)
    }

    return player.start({ note })
  })
}

export function stopExpandedInstrument(instrumentId) {
  players.forEach((entry, key) => {
    if (key.startsWith(`${instrumentId}:`)) {
      entry.player.stop()
    }
  })
}

export function loadBass(sound = DEFAULT_SOUNDS.bass) {
  return getSampledPlayer('bass', sound)
}

export function playBassNote(midiNote, sound = DEFAULT_SOUNDS.bass) {
  return playExpandedNote('bass', midiNote, sound)
}

export function stopBass() {
  stopExpandedInstrument('bass')
}

export function loadOrgan(sound = DEFAULT_SOUNDS.organ) {
  return getSampledPlayer('organ', sound)
}

export function playOrganNote(midiNote, sound = DEFAULT_SOUNDS.organ) {
  return playExpandedNote('organ', midiNote, sound)
}

export function stopOrgan() {
  stopExpandedInstrument('organ')
}

export async function loadUkulele() {
  if (!ukulelePlayer) {
    const { context, destination } = getRouting()
    const { outputGain, unregister } = createOutputGain(context, destination)

    ukuleleOutput = outputGain
    ukuleleUnregister = unregister

    ukulelePlayer = Sampler(context, {
      preset: UKULELE_PRESET,
      destination: outputGain,
      volume: 100
    })

    ukuleleReady = ukulelePlayer.ready
  }

  try {
    await ukuleleReady
    return ukulelePlayer
  } catch (error) {
    ukuleleUnregister?.()
    ukuleleOutput?.disconnect()
    ukulelePlayer?.dispose()

    ukulelePlayer = null
    ukuleleOutput = null
    ukuleleUnregister = null
    ukuleleReady = null

    throw error
  }
}

export async function playUkuleleNote(midiNote) {
  if (!Number.isInteger(midiNote) || midiNote < 60 || midiNote > 84) {
    throw new Error('The ukulele sample range is C4 to C6.')
  }

  const player = await loadUkulele()
  return player.start({ note: midiNote })
}

export function stopUkulele() {
  ukulelePlayer?.stop()
}

export async function loadDrumKit() {
  if (!drumKitPlayer) {
    const { context, destination } = getRouting()
    const { outputGain, unregister } = createOutputGain(context, destination)

    drumKitOutput = outputGain
    drumKitUnregister = unregister

    drumKitPlayer = Sampler(context, {
      buffers: ACOUSTIC_DRUM_BUFFERS,
      destination: outputGain,
      volume: 100
    })

    drumKitReady = drumKitPlayer.ready
  }

  try {
    await drumKitReady
    return drumKitPlayer
  } catch (error) {
    drumKitUnregister?.()
    drumKitOutput?.disconnect()
    drumKitPlayer?.dispose()

    drumKitPlayer = null
    drumKitOutput = null
    drumKitUnregister = null
    drumKitReady = null

    throw error
  }
}

export async function getDrumKitSamples() {
  await loadDrumKit()

  return Object.entries(ACOUSTIC_DRUM_LABELS).map(([id, label]) => ({
    id,
    label
  }))
}

export async function playDrumKitSound(sampleName) {
  const player = await loadDrumKit()

  if (!Object.hasOwn(ACOUSTIC_DRUM_BUFFERS, sampleName)) {
    throw new Error(`Unknown acoustic drum sound: ${sampleName}`)
  }

  return player.start({ note: sampleName })
}

export function stopDrumKit() {
  drumKitPlayer?.stop()
}

async function clearDrumMachine() {
  if (drumMachinePlayer) {
    try {
      drumMachinePlayer.stop()
      drumMachinePlayer.dispose()
    } catch (error) {
      console.warn('Could not dispose drum machine:', error)
    }
  }

  drumMachineUnregister?.()
  drumMachineOutput?.disconnect()

  drumMachinePlayer = null
  drumMachineOutput = null
  drumMachineUnregister = null
  drumMachineReady = null
  drumMachineName = null
}

export async function loadDrumMachine(machine = 'TR-808') {
  if (drumMachinePlayer && drumMachineName !== machine) {
    await clearDrumMachine()
  }

  if (!drumMachinePlayer) {
    const { context, destination } = getRouting()
    const { outputGain, unregister } = createOutputGain(context, destination)

    drumMachineOutput = outputGain
    drumMachineUnregister = unregister
    drumMachineName = machine

    drumMachinePlayer = DrumMachine(context, {
      instrument: machine,
      destination: outputGain,
      volume: 100
    })

    drumMachineReady = drumMachinePlayer.ready
  }

  try {
    await drumMachineReady
    return drumMachinePlayer
  } catch (error) {
    await clearDrumMachine()
    throw error
  }
}

export async function playDrumMachineSound(sampleName) {
  const player = await loadDrumMachine()
  return player.start({ sample: sampleName })
}

export async function getDrumMachineSamples() {
  const player = await loadDrumMachine()

  return {
    groups: player.getGroupNames(),
    samples: player.getSampleNames(),
    getSamplesForGroup: group => player.getSampleNamesForGroup(group)
  }
}

export function stopDrumMachine() {
  drumMachinePlayer?.stop()
}

export async function disposeExpandedInstruments() {
  players.forEach(entry => {
    try {
      entry.player.stop()
      entry.player.dispose()
    } catch (error) {
      console.warn('Could not dispose instrument:', error)
    }

    entry.unregister()
    entry.outputGain.disconnect()
  })

  players.clear()

  ukulelePlayer?.stop()
  ukulelePlayer?.dispose()
  ukuleleUnregister?.()
  ukuleleOutput?.disconnect()

  drumKitPlayer?.stop()
  drumKitPlayer?.dispose()
  drumKitUnregister?.()
  drumKitOutput?.disconnect()

  await clearDrumMachine()

  ukulelePlayer = null
  ukuleleOutput = null
  ukuleleUnregister = null
  ukuleleReady = null

  drumKitPlayer = null
  drumKitOutput = null
  drumKitUnregister = null
  drumKitReady = null
}
