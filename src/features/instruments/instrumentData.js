
export const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B'
]

export const CHORD_TYPES = [

  // ==============================
  // MAJOR CHORDS
  // ==============================

  { id: 'major', name: 'Major', category: 'Major', intervals: [0, 4, 7] },
  { id: 'major6', name: 'Major 6', category: 'Major', intervals: [0, 4, 7, 9] },
  { id: 'major7', name: 'Major 7', category: 'Major', intervals: [0, 4, 7, 11] },
  { id: 'major9', name: 'Major 9', category: 'Major', intervals: [0, 4, 7, 11, 14] },
  { id: 'major11', name: 'Major 11', category: 'Major', intervals: [0, 4, 7, 11, 14, 17] },
  { id: 'major13', name: 'Major 13', category: 'Major', intervals: [0, 4, 7, 11, 14, 21] },
  { id: 'add9', name: 'Add 9', category: 'Major', intervals: [0, 4, 7, 14] },
  { id: 'add11', name: 'Add 11', category: 'Major', intervals: [0, 4, 7, 17] },
  { id: 'add13', name: 'Add 13', category: 'Major', intervals: [0, 4, 7, 21] },
  { id: 'sixNine', name: '6/9', category: 'Major', intervals: [0, 4, 7, 9, 14] },

  // ==============================
  // MINOR CHORDS
  // ==============================

  { id: 'minor', name: 'Minor', category: 'Minor', intervals: [0, 3, 7] },
  { id: 'minor6', name: 'Minor 6', category: 'Minor', intervals: [0, 3, 7, 9] },
  { id: 'minor7', name: 'Minor 7', category: 'Minor', intervals: [0, 3, 7, 10] },
  { id: 'minorMajor7', name: 'Minor Major 7', category: 'Minor', intervals: [0, 3, 7, 11] },
  { id: 'minor9', name: 'Minor 9', category: 'Minor', intervals: [0, 3, 7, 10, 14] },
  { id: 'minor11', name: 'Minor 11', category: 'Minor', intervals: [0, 3, 7, 10, 14, 17] },
  { id: 'minor13', name: 'Minor 13', category: 'Minor', intervals: [0, 3, 7, 10, 14, 17, 21] },
  { id: 'minorAdd9', name: 'Minor Add 9', category: 'Minor', intervals: [0, 3, 7, 14] },
  { id: 'minorFlat9', name: 'Minor 7 Flat 9', category: 'Minor', intervals: [0, 3, 7, 10, 13] },

  // ==============================
  // DIMINISHED CHORDS
  // ==============================

  { id: 'diminished', name: 'Diminished', category: 'Diminished', intervals: [0, 3, 6] },
  { id: 'diminished7', name: 'Diminished 7', category: 'Diminished', intervals: [0, 3, 6, 9] },
  { id: 'halfDiminished7', name: 'Half Diminished 7', category: 'Diminished', intervals: [0, 3, 6, 10] },

  // ==============================
  // AUGMENTED CHORDS
  // ==============================

  { id: 'augmented', name: 'Augmented', category: 'Augmented', intervals: [0, 4, 8] },
  { id: 'augmented7', name: 'Augmented 7', category: 'Augmented', intervals: [0, 4, 8, 10] },
  { id: 'augmentedMajor7', name: 'Augmented Major 7', category: 'Augmented', intervals: [0, 4, 8, 11] },

  // ==============================
  // SEVENTH CHORDS
  // ==============================

  { id: 'dominant7', name: 'Dominant 7', category: 'Seventh', intervals: [0, 4, 7, 10] },
  { id: 'sevenSus2', name: '7 Sus 2', category: 'Seventh', intervals: [0, 2, 7, 10] },
  { id: 'sevenSus4', name: '7 Sus 4', category: 'Seventh', intervals: [0, 5, 7, 10] },

  // ==============================
  // NINTH CHORDS
  // ==============================

  { id: 'dominant9', name: 'Dominant 9', category: 'Ninth', intervals: [0, 4, 7, 10, 14] },
  { id: 'dominantFlat9', name: 'Dominant 7 Flat 9', category: 'Ninth', intervals: [0, 4, 7, 10, 13] },
  { id: 'dominantSharp9', name: 'Dominant 7 Sharp 9', category: 'Ninth', intervals: [0, 4, 7, 10, 15] },

  // ==============================
  // ELEVENTH CHORDS
  // ==============================

  { id: 'dominant11', name: 'Dominant 11', category: 'Eleventh', intervals: [0, 4, 7, 10, 14, 17] },

  // ==============================
  // THIRTEENTH CHORDS
  // ==============================

  { id: 'dominant13', name: 'Dominant 13', category: 'Thirteenth', intervals: [0, 4, 7, 10, 14, 21] },

  // ==============================
  // SUSPENDED CHORDS
  // ==============================

  { id: 'sus2', name: 'Sus 2', category: 'Suspended', intervals: [0, 2, 7] },
  { id: 'sus4', name: 'Sus 4', category: 'Suspended', intervals: [0, 5, 7] }
]

export const GUITAR_OPEN_MIDI = [40, 45, 50, 55, 59, 64]
export const GUITAR_STRINGS = ['E', 'A', 'D', 'G', 'B', 'e']

export function getPianoMidiNote(note, octave) {
  return 12 * (octave + 1) + note
}

export function getChordNotes(root, intervals) {
  return intervals.map(
    interval => NOTE_NAMES[(root + interval) % 12]
  )
}

/* GUITAR CHORD VOICINGS */

export function getGuitarVoicing(root, intervals) {
  const chordNotes = new Set(
    intervals.map(interval => (root + interval) % 12)
  )

  const options = GUITAR_OPEN_MIDI.map(openMidi => {
    const frets = []

    for (let fret = 0; fret <= 5; fret++) {
      const pitchClass = (openMidi + fret) % 12

      if (chordNotes.has(pitchClass)) {
        frets.push(fret)
      }
    }

    return [null, ...frets]
  })

  let bestVoicing = null
  let bestScore = -Infinity

  function search(stringIndex, selected) {
    if (stringIndex === 6) {
      const sounding = selected
        .map((fret, index) => {
          if (fret === null) return null
          return (GUITAR_OPEN_MIDI[index] + fret) % 12
        })
        .filter(note => note !== null)

      if (sounding.length < 3) return

      const uniqueNotes = new Set(sounding)

      if (uniqueNotes.size < 3) return
      if (!uniqueNotes.has(root)) return

      const playedFrets = selected.filter(
        fret => fret !== null && fret > 0
      )

      if (playedFrets.length > 4) return

      const fretSpan = playedFrets.length
        ? Math.max(...playedFrets) - Math.min(...playedFrets)
        : 0

      if (fretSpan > 4) return

      const lowestStringIndex = selected.findIndex(
        fret => fret !== null
      )

      const bassNote = lowestStringIndex >= 0
        ? (
            GUITAR_OPEN_MIDI[lowestStringIndex] +
            selected[lowestStringIndex]
          ) % 12
        : null

      const fretTotal = playedFrets.reduce(
        (sum, fret) => sum + fret,
        0
      )

      const mutedStrings = selected.filter(
        fret => fret === null
      ).length

      const missingChordTones = intervals.filter(
        interval => !uniqueNotes.has((root + interval) % 12)
      ).length

      const score =
        uniqueNotes.size * 100 +
        (bassNote === root ? 65 : 0) +
        sounding.length * 7 -
        playedFrets.length * 5 -
        fretTotal * 2 -
        fretSpan * 10 -
        mutedStrings * 3 -
        missingChordTones * 35

      if (score > bestScore) {
        bestScore = score
        bestVoicing = [...selected]
      }

      return
    }

    options[stringIndex].forEach(fret => {
      search(stringIndex + 1, [...selected, fret])
    })
  }

  search(0, [])

  return bestVoicing || [null, null, null, null, null, null]
}

export function getGuitarNoteName(stringIndex, fret) {
  const midiNote = GUITAR_OPEN_MIDI[stringIndex] + fret
  return NOTE_NAMES[midiNote % 12]
}

// ========================================
// PITCH AND KEY DETECTION
// ========================================
