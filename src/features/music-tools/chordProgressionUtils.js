import { NOTE_NAMES, CHORD_TYPES } from '../instruments/instrumentData'

export function getChordMidiNotes(root, chordTypeId, octave = 3) {
  const rootIndex = NOTE_NAMES.indexOf(root)
  const chordType = CHORD_TYPES.find(type => type.id === chordTypeId)

  if (rootIndex === -1 || !chordType) {
    return []
  }

  const rootMidi = 12 * (octave + 1) + rootIndex

  return chordType.intervals.map(interval => rootMidi + interval)
}

export function getChordName(root, chordTypeId) {
  const chordType = CHORD_TYPES.find(type => type.id === chordTypeId)

  if (!NOTE_NAMES.includes(root) || !chordType) {
    return ''
  }

  return `${root} ${chordType.name}`
}

export function createChordEntry(root = 'C', chordTypeId = 'major') {
  if (!getChordMidiNotes(root, chordTypeId).length) {
    return null
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    root,
    type: chordTypeId
  }
}

export function getChordDurationMs(bpm, beatsPerChord = 4) {
  const safeBpm = Math.max(30, Math.min(240, Number(bpm) || 100))
  const safeBeats = Math.max(1, Number(beatsPerChord) || 4)

  return (60000 / safeBpm) * safeBeats
}

export function getProgressionPlaybackPlan(
  chords,
  bpm = 100,
  beatsPerChord = 4,
  octave = 3
) {
  if (!Array.isArray(chords)) return []

  const duration = getChordDurationMs(bpm, beatsPerChord)

  return chords
    .map((chord, index) => {
      const notes = getChordMidiNotes(
        chord.root,
        chord.type,
        octave
      )

      if (!notes.length) return null

      return {
        chordId: chord.id,
        chordName: getChordName(chord.root, chord.type),
        notes,
        startTime: index * duration,
        duration
      }
    })
    .filter(Boolean)
}