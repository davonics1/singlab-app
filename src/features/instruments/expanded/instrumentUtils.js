import { NOTE_NAMES, midiToNoteName } from './instrumentConfig'

export function getFretNote(openMidi, fret) {
  return openMidi + fret
}

export function getFretNoteName(openMidi, fret) {
  return midiToNoteName(getFretNote(openMidi, fret))
}

export function getInstrumentFretboard(openMidi, fretCount = 12) {
  return openMidi.map((openNote, stringIndex) => ({
    stringIndex,
    openNote,
    stringName: midiToNoteName(openNote),
    frets: Array.from({ length: fretCount + 1 }, (_, fret) => ({
      fret,
      midiNote: openNote + fret,
      noteName: midiToNoteName(openNote + fret)
    }))
  }))
}

export function getDrumPadLabel(pad) {
  return pad.toLowerCase().replace(/\s+/g, '-')
}

export function getStepDuration(tempo) {
  return 60000 / tempo / 4
}

export function getNoteClass(midiNote) {
  return NOTE_NAMES[midiNote % 12]
}
