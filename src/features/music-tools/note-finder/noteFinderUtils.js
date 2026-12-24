
import { NOTE_NAMES } from '../../instruments/instrumentData'

// Convert a note and octave into its MIDI number.
export function getNoteMidiNumber(note, octave = 4) {
  const noteIndex = NOTE_NAMES.indexOf(note)

  if (noteIndex === -1) return null

  return 12 * (octave + 1) + noteIndex
}

// Get the note name from a MIDI number.
export function getNoteNameFromMidi(midiNumber) {
  if (!Number.isInteger(midiNumber) || midiNumber < 0) {
    return null
  }

  const note = NOTE_NAMES[midiNumber % 12]
  const octave = Math.floor(midiNumber / 12) - 1

  return {
    note,
    octave,
    fullName: `${note}${octave}`
  }
}

// Calculate the frequency of a MIDI note.
export function getNoteFrequency(midiNumber) {
  if (!Number.isFinite(midiNumber)) return null

  return 440 * Math.pow(2, (midiNumber - 69) / 12)
}

// Get all occurrences of a note across a selected octave range.
export function getNoteOccurrences(note, startOctave = 1, endOctave = 6) {
  if (!NOTE_NAMES.includes(note)) return []

  const occurrences = []

  for (let octave = startOctave; octave <= endOctave; octave++) {
    occurrences.push({
      note,
      octave,
      name: `${note}${octave}`,
      midiNumber: getNoteMidiNumber(note, octave)
    })
  }

  return occurrences
}
