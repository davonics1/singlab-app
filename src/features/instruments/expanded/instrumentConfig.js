export const EXPANDED_INSTRUMENTS = {
  bass: {
    id: 'bass',
    name: 'Bass Guitar',
    page: 'bass',
    tuning: ['E1', 'A1', 'D2', 'G2'],
    openMidi: [28, 33, 38, 43],
    fretCount: 12,
    soundfont: 'electric_bass_finger',
    alternateSoundfonts: [
      'electric_bass_pick',
      'acoustic_bass'
    ]
  },

  drums: {
    id: 'drums',
    name: 'Drum Kit',
    page: 'drums',
    pads: [
      'Kick',
      'Snare',
      'Closed Hi-Hat',
      'Open Hi-Hat',
      'High Tom',
      'Mid Tom',
      'Floor Tom',
      'Crash',
      'Ride'
    ],
    soundfont: 'drum-kit'
  },

  ukulele: {
    id: 'ukulele',
    name: 'Ukulele',
    page: 'ukulele',
    tuning: ['G4', 'C4', 'E4', 'A4'],
    openMidi: [67, 60, 64, 69],
    fretCount: 12
  },

  drumMachine: {
    id: 'drumMachine',
    name: 'Drum Machine',
    page: 'drum-machine',
    defaultTempo: 100,
    stepsPerBar: 16,
    defaultBars: 1,
    instruments: [
      'Kick',
      'Snare',
      'Closed Hi-Hat',
      'Open Hi-Hat',
      'Clap',
      'Tom'
    ]
  },

  organ: {
    id: 'organ',
    name: 'Organ',
    page: 'organ',
    soundfonts: [
      'drawbar_organ',
      'church_organ',
      'rock_organ'
    ],
    startMidi: 48,
    keyCount: 49
  }
}

export const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B'
]

export function midiToNoteName(midiNote) {
  const note = NOTE_NAMES[midiNote % 12]
  const octave = Math.floor(midiNote / 12) - 1

  return `${note}${octave}`
}

export function noteNameToMidi(noteName) {
  const match = /^([A-G]#?)(-?\d+)$/.exec(noteName)

  if (!match) return null

  const noteIndex = NOTE_NAMES.indexOf(match[1])

  if (noteIndex === -1) return null

  return (Number(match[2]) + 1) * 12 + noteIndex
}