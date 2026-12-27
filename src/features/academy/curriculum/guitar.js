// Guitar Academy lessons. Fretboard lists run from low E to high E
// unless a tab visual states its own display order.

const GUITAR_STRINGS_LOW_TO_HIGH = [
  { name: 'E', openMidi: 40 },
  { name: 'A', openMidi: 45 },
  { name: 'D', openMidi: 50 },
  { name: 'G', openMidi: 55 },
  { name: 'B', openMidi: 59 },
  { name: 'e', openMidi: 64 }
]

export const guitarLessons = [
  {
    id: 'guitar-parts-strings',
    level: 'Beginner',
    moduleId: 'guitar-map',
    title: 'Strings, frets and musical names',
    duration: '6 min',
    summary: 'Learn the six string names and how frets raise each pitch.',
    idea:
      'A standard guitar has six strings. From the thickest to the thinnest they are named E, A, D, G, B and E. Pressing a string behind a fret shortens the vibrating length and raises its pitch; fret 12 sounds the same note name one octave higher.',
    keyPoints: ['String names low to high are E-A-D-G-B-E.', 'Each fret raises the pitch by one semitone.', 'Fret 12 repeats the open-string note one octave higher.'],
    visual: {
      type: 'fretboard',
      instrument: 'guitar',
      strings: GUITAR_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      highlights: GUITAR_STRINGS_LOW_TO_HIGH.map((_, stringIndex) => ({ string: stringIndex, fret: 0 })),
      caption: 'Open strings from low E to high E. Tap any fret to hear it.'
    },
    demo: { label: 'Six open strings, low to high', instrument: 'guitar', kind: 'notes', notes: [40, 45, 50, 55, 59, 64], stepMs: 560 },
    exercise: {
      title: 'String-name ladder',
      steps: ['Play each open string from low to high.', 'Say E-A-D-G-B-E as you play.', 'Play them back from high to low.']
    },
    question: 'What note sounds at fret 12 on any string?',
    answers: ['The note one semitone higher', 'The open-string note one octave higher', 'A muted string'],
    correct: 1,
    explanation: 'The 12th fret is one octave above the open string.',
    challenge: {
      title: 'Open-string memory',
      prompt: 'Close your eyes and play the open strings in order, naming each one before it sounds.',
      steps: ['Play low E and name it.', 'Continue through high E.', 'Repeat in reverse order.']
    }
  },
  {
    id: 'guitar-landmarks',
    level: 'Beginner',
    moduleId: 'guitar-map',
    title: 'Fret landmarks and note finding',
    duration: '6 min',
    summary: 'Use marker frets and octave landmarks to navigate the neck.',
    idea:
      'Dots commonly mark frets 3, 5, 7, 9 and 12. Fret 12 is especially useful because it repeats each open-string note. From a landmark string, counting semitones along that string helps you locate notes quickly.',
    keyPoints: ['Common dot markers are frets 3, 5, 7, 9 and 12.', 'Fret 12 repeats the open string at the octave.', 'Counting frets from an open string finds nearby notes.'],
    visual: {
      type: 'fretboard',
      instrument: 'guitar',
      strings: GUITAR_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      highlights: [
        { string: 0, fret: 3 },
        { string: 0, fret: 12 },
        { string: 1, fret: 3 },
        { string: 1, fret: 5 },
        { string: 2, fret: 2 }
      ],
      caption: 'Landmark notes: G and E on the low string, C and D on the A string, E on the D string.'
    },
    demo: { label: 'Landmark notes on the low strings', instrument: 'guitar', kind: 'notes', notes: [40, 43, 45, 48, 50, 52], stepMs: 520 },
    exercise: {
      title: 'Find G two ways',
      steps: ['Play G at fret 3 on the low E string.', 'Play G at fret 5 on the D string.', 'Play G at fret 12 on the G string.']
    },
    question: 'Where is G on the low E string?',
    answers: ['Fret 1', 'Fret 3', 'Fret 7'],
    correct: 1,
    explanation: 'Low E plus three semitones is G.',
    challenge: {
      title: 'Octave landmark tour',
      prompt: 'Play each open string, then its fret-12 octave. Listen for the same note name returning higher.',
      steps: ['Play low E open, then fret 12.', 'Repeat on the A string.', 'Finish with the D string.']
    }
  },
  {
    id: 'guitar-open-chords',
    level: 'Beginner',
    moduleId: 'guitar-first-chords',
    title: 'Open major and minor chord shapes',
    duration: '8 min',
    summary: 'Play C, Em and G using open strings and compact hand shapes.',
    idea:
      'Open chords use a mixture of fretted notes and ringing open strings near the nut. C major, E minor and G major are useful first shapes because they teach finger placement, muting and smooth changes.',
    keyPoints: ['Open chords sit near the nut.', 'A shape can use open strings freely.', 'Clean changes matter more than speed at first.'],
    visual: { type: 'guitar-chord', root: 0, intervals: [0, 4, 7], caption: 'C major chord diagram. Tap strings and frets to hear them.' },
    demo: {
      label: 'C major, E minor, then G major',
      instrument: 'guitar',
      kind: 'chords',
      chords: [
        [48, 52, 55, 60, 64],
        [40, 47, 52, 59, 64],
        [43, 47, 50, 55, 59, 67]
      ],
      stepMs: 1250
    },
    exercise: {
      title: 'Clean two-chord changes',
      steps: ['Play C major and let every string ring.', 'Change to E minor without rushing.', 'Repeat C–Em four times, checking for buzzing notes.']
    },
    question: 'In E minor open position, which string stays open at the top of the shape?',
    answers: ['The low E string only', 'The high E string', 'No strings'],
    correct: 1,
    explanation: 'E minor (022000) leaves the high E string open.',
    challenge: {
      title: 'Three-chord confidence loop',
      prompt: 'Loop C–Em–G for one minute. Slow down whenever a string stops ringing clearly.',
      steps: ['Play each chord once and check the sound.', 'Loop the three chords.', 'Keep a steady one-chord-per-bar pulse.']
    }
  },
  {
    id: 'guitar-strumming',
    level: 'Beginner',
    moduleId: 'guitar-first-chords',
    title: 'Steady strumming and muting',
    duration: '7 min',
    summary: 'Strum with a relaxed wrist, accent beat 1 and mute cleanly.',
    idea:
      'Strumming comes mainly from the wrist and forearm, not from forcing the whole arm. A steady downstroke pattern, a clear accent on beat 1 and a clean mute between chords make simple songs feel musical.',
    keyPoints: ['Keep the wrist loose.', 'Accent the first beat of each bar.', 'Muting is part of rhythm playing.'],
    visual: {
      type: 'rhythm-grid',
      steps: 8,
      caption: 'Down strums with a muted strum on beat 4.',
      rows: [
        { id: 'down', label: 'Down', note: 60, steps: [1, 1, 1, 0, 1, 1, 1, 0] },
        { id: 'mute', label: 'Mute', note: 52, steps: [0, 0, 0, 1, 0, 0, 0, 1] }
      ]
    },
    demo: { label: 'Steady strum pattern over chord tones', instrument: 'guitar', kind: 'notes', notes: [48, 52, 55, 60, 64, 60, 55, 52], stepMs: 430 },
    exercise: {
      title: 'Eight-count strum',
      steps: ['Count eight steady beats.', 'Strum down on beats 1-2-3 and mute on 4.', 'Repeat for the second four beats without speeding up.']
    },
    question: 'Where should strumming movement mainly come from?',
    answers: ['A locked elbow', 'A loose wrist and forearm', 'The shoulder only'],
    correct: 1,
    explanation: 'A relaxed wrist and forearm produce a steadier, cleaner strum.',
    challenge: {
      title: 'Accent and mute',
      prompt: 'Strum C major for eight beats. Make beat 1 louder and mute every fourth beat.',
      steps: ['Play C major.', 'Accent beat 1.', 'Mute beat 4 and restart cleanly.']
    }
  },
  {
    id: 'guitar-barre',
    level: 'Intermediate',
    moduleId: 'guitar-movable-shapes',
    title: 'Barre chords and movable roots',
    duration: '9 min',
    summary: 'Use the index finger as a movable nut to move E-shape chords up the neck.',
    idea:
      'A barre chord uses the index finger to stop several strings at one fret. The E-shape family moves from the open E chord pattern: barred at fret 1 it gives F major, and at fret 3 it gives G major.',
    keyPoints: ['The barre acts like a movable nut.', 'E-shape barres move with the root on the low string.', 'Keep pressure focused through the index finger.'],
    visual: { type: 'guitar-chord', root: 5, intervals: [0, 4, 7], caption: 'F major barre shape at fret 1.' },
    demo: {
      label: 'F major barre, then G major barre',
      instrument: 'guitar',
      kind: 'chords',
      chords: [
        [41, 48, 52, 57, 60, 65],
        [43, 50, 55, 59, 62, 67]
      ],
      stepMs: 1350
    },
    exercise: {
      title: 'Barre first, fingers second',
      steps: ['Lay the index finger across fret 1 without pressing hard.', 'Add the remaining E-shape fingers.', 'Check each string rings before strumming.']
    },
    question: 'Which finger normally makes the barre?',
    answers: ['Little finger', 'Index finger', 'Thumb only'],
    correct: 1,
    explanation: 'The index finger usually forms the barre and acts as a movable nut.',
    challenge: {
      title: 'Move the F shape',
      prompt: 'Slide the F-major barre shape to G at fret 3 and back, keeping the hand shape unchanged.',
      steps: ['Play F at fret 1.', 'Slide the whole shape to fret 3 for G.', 'Return to F without collapsing the shape.']
    }
  },
  {
    id: 'guitar-power',
    level: 'Intermediate',
    moduleId: 'guitar-movable-shapes',
    title: 'Power chords and fifth roots',
    duration: '8 min',
    summary: 'Build strong root-and-fifth shapes for rock and pop rhythm guitar.',
    idea:
      'A power chord emphasises the root and fifth. Because the fifth is seven semitones above the root, the same shape can move anywhere on the neck. It sounds open and strong, especially with distortion or a full strum.',
    keyPoints: ['Power chords centre on root and fifth.', 'The fifth is seven semitones above the root.', 'The shape moves easily between keys.'],
    visual: {
      type: 'fretboard',
      instrument: 'guitar',
      strings: GUITAR_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      highlights: [
        { string: 0, fret: 3 },
        { string: 1, fret: 5 },
        { string: 2, fret: 5 },
        { string: 1, fret: 0 },
        { string: 2, fret: 2 },
        { string: 3, fret: 2 }
      ],
      caption: 'G and A power-chord root/fifth positions.'
    },
    demo: { label: 'G power shape moving to A', instrument: 'guitar', kind: 'notes', notes: [43, 50, 55, 45, 52, 57], stepMs: 560 },
    exercise: {
      title: 'Root plus fifth',
      steps: ['Play low E string fret 3 for G.', 'Add the D on the A string at fret 5.', 'Move the same two-note shape to A.']
    },
    question: 'How many semitones separate a root from its fifth?',
    answers: ['Three', 'Five', 'Seven'],
    correct: 2,
    explanation: 'A perfect fifth is seven semitones above the root.',
    challenge: {
      title: 'Two-chord riff',
      prompt: 'Alternate G and A power shapes for eight beats, muting between changes.',
      steps: ['Play the G shape on beats 1-4.', 'Move to A for beats 5-8.', 'Keep the mute between chords short and clean.']
    }
  },
  {
    id: 'guitar-pentatonic-box',
    level: 'Intermediate',
    moduleId: 'guitar-scale-boxes',
    title: 'Minor pentatonic box patterns',
    duration: '8 min',
    summary: 'Map the first A minor pentatonic box and phrase inside it.',
    idea:
      'A minor pentatonic set contains A, C, D, E and G. The first box stays around frets 5–8 and gives each string a small cluster of notes. Phrasing works best when the ear hears a target note, especially A.',
    keyPoints: ['A minor pentatonic: A-C-D-E-G.', 'Box 1 stays near frets 5–8.', 'End phrases on A for a clear home feeling.'],
    visual: {
      type: 'fretboard',
      instrument: 'guitar',
      strings: GUITAR_STRINGS_LOW_TO_HIGH,
      frets: [3, 4, 5, 6, 7, 8, 9],
      highlights: [
        { string: 0, fret: 5 }, { string: 0, fret: 8 },
        { string: 1, fret: 5 }, { string: 1, fret: 7 }, { string: 1, fret: 8 },
        { string: 2, fret: 5 }, { string: 2, fret: 7 },
        { string: 3, fret: 4 }, { string: 3, fret: 5 }, { string: 3, fret: 7 },
        { string: 4, fret: 5 }, { string: 4, fret: 8 },
        { string: 5, fret: 5 }, { string: 5, fret: 8 }
      ],
      caption: 'A minor pentatonic box around frets 5–8.'
    },
    demo: { label: 'A minor pentatonic phrase', instrument: 'guitar', kind: 'notes', notes: [57, 60, 62, 64, 67, 69, 67, 64, 62, 60, 57], stepMs: 420 },
    exercise: {
      title: 'One string at a time',
      steps: ['Play the two box notes on the low E string.', 'Move to the A string and play its three box notes.', 'Connect the strings slowly from low to high.']
    },
    question: 'Which notes belong to A minor pentatonic?',
    answers: ['A, B, C, D, E', 'A, C, D, E, G', 'A, C#, D, E, G'],
    correct: 1,
    explanation: 'A minor pentatonic contains A, C, D, E and G.',
    challenge: {
      title: 'Three-note rule',
      prompt: 'Improvise for one minute using only three box notes, then expand to the full box.',
      steps: ['Choose A, C and E.', 'Play short phrases ending on A.', 'Add D and G once the phrases feel deliberate.']
    }
  },
  {
    id: 'guitar-chord-tones',
    level: 'Intermediate',
    moduleId: 'guitar-scale-boxes',
    title: 'Chord tones over scale shapes',
    duration: '8 min',
    summary: 'Highlight the notes that belong to the chord beneath a scale shape.',
    idea:
      'Scale shapes become more musical when chord tones are treated as targets. Over C major, C-E-G notes usually sound settled. Finding those notes inside a larger shape helps solos land confidently on chord changes.',
    keyPoints: ['Chord tones are safe landing notes.', 'Non-chord tones add passing movement.', 'Strong beats favour chord tones.'],
    visual: {
      type: 'fretboard',
      instrument: 'guitar',
      strings: GUITAR_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      highlights: [
        { string: 1, fret: 3 },
        { string: 2, fret: 2 },
        { string: 3, fret: 0 },
        { string: 4, fret: 1 },
        { string: 5, fret: 3 }
      ],
      caption: 'C-major chord tones in first position.'
    },
    demo: { label: 'C-major chord-tone arpeggio', instrument: 'guitar', kind: 'notes', notes: [48, 52, 55, 60, 64, 60, 55, 52, 48], stepMs: 430 },
    exercise: {
      title: 'Target-note sweep',
      steps: ['Play C-E-G-C from the highlighted positions.', 'Move to the G string and find G again.', 'Improvise a short phrase that always ends on C, E or G.']
    },
    question: 'When improvising over a chord, which notes are strongest landing targets?',
    answers: ['Only the fastest notes', 'Chord tones', 'Muted strings'],
    correct: 1,
    explanation: 'Chord tones align with the harmony and make reliable phrase endings.',
    challenge: {
      title: 'Land on the chord',
      prompt: 'Play a C–F–G progression and improvise four-note phrases that end on a chord tone each bar.',
      steps: ['Play the progression slowly.', 'End each phrase on C, E or G over C.', 'Adjust the target notes when the chord changes.']
    }
  },
  {
    id: 'guitar-seventh-voicings',
    level: 'Advanced',
    moduleId: 'guitar-extended-harmony',
    title: 'Seventh chord voicings',
    duration: '9 min',
    summary: 'Add the seventh to basic chords for richer jazz, soul and pop harmony.',
    idea:
      'A seventh chord adds the note seven scale degrees above the root. Cmaj7 adds B to C major; Am7 adds G to A minor. Compact voicings keep the colour clear without crowding the hand.',
    keyPoints: ['The seventh adds colour to a triad.', 'Cmaj7 = C-E-G-B.', 'Am7 = A-C-E-G.'],
    visual: { type: 'guitar-chord', root: 0, intervals: [0, 4, 7, 11], caption: 'Cmaj7 voicing generated from the chord intervals.' },
    demo: {
      label: 'Cmaj7 colour, then Am7 colour',
      instrument: 'guitar',
      kind: 'chords',
      chords: [
        [48, 52, 55, 59, 64],
        [45, 52, 55, 60, 64]
      ],
      stepMs: 1350
    },
    exercise: {
      title: 'Find the added seventh',
      steps: ['Play C major.', 'Add B on the B string for Cmaj7.', 'Move to Am7 and locate the G seventh.']
    },
    question: 'What note is added to C major to make Cmaj7?',
    answers: ['B', 'A', 'D'],
    correct: 0,
    explanation: 'Cmaj7 contains C, E, G and B; B is the major seventh above C.',
    challenge: {
      title: 'Colour one progression',
      prompt: 'Play C–Am–F–G first with triads, then replace C with Cmaj7 and Am with Am7. Listen for the smoother pull.',
      steps: ['Play the progression with triads.', 'Use Cmaj7 and Am7.', 'Compare the smoothness of the changes.']
    }
  },
  {
    id: 'guitar-voice-leading',
    level: 'Advanced',
    moduleId: 'guitar-extended-harmony',
    title: 'Voice leading and smooth changes',
    duration: '9 min',
    summary: 'Choose nearby chord shapes so each note moves as little as possible.',
    idea:
      'Voice leading means connecting chords with small movements. When several notes stay the same or move by one step, changes feel smooth and musical rather than jumpy.',
    keyPoints: ['Common tones can stay where they are.', 'Small movements sound smoother.', 'The bass can still move by chord roots.'],
    visual: { type: 'guitar-chord', root: 9, intervals: [0, 3, 7, 10], caption: 'Am7 shape used in the smooth-change example.' },
    demo: {
      label: 'C – Am7 – F – G with shared tones',
      instrument: 'guitar',
      kind: 'chords',
      chords: [
        [48, 52, 55, 60, 64],
        [45, 52, 55, 60, 64],
        [53, 57, 60, 65],
        [43, 47, 50, 55, 59, 67]
      ],
      stepMs: 1200
    },
    exercise: {
      title: 'Keep the common tone',
      steps: ['Play C major.', 'Change to Am7 while keeping E and G in place.', 'Notice which notes did not need to move.']
    },
    question: 'What is the main goal of voice leading?',
    answers: ['Move every finger as far as possible', 'Connect chords with small, smooth movements', 'Avoid the root'],
    correct: 1,
    explanation: 'Voice leading uses common tones and small movements to connect chords smoothly.',
    challenge: {
      title: 'Smoothest route',
      prompt: 'Voice-lead C–F–G–C using the nearest available shapes and play the loop without lifting the whole hand.',
      steps: ['Play C major.', 'Move to the nearest F shape.', 'Resolve through G back to C.']
    }
  },
  {
    id: 'guitar-improv',
    level: 'Advanced',
    moduleId: 'guitar-improvisation',
    title: 'Build a phrase from a scale box',
    duration: '9 min',
    summary: 'Turn scale notes into call-and-response guitar phrases.',
    idea:
      'A scale box is a vocabulary, not a performance by itself. Short phrases, space and repetition make improvisation musical. End ideas on chord tones or the tonic so the listener feels where the phrase lands.',
    keyPoints: ['Short phrases beat constant motion.', 'Space is part of the music.', 'Repetition makes ideas memorable.'],
    visual: {
      type: 'fretboard',
      instrument: 'guitar',
      strings: GUITAR_STRINGS_LOW_TO_HIGH,
      frets: [3, 4, 5, 6, 7],
      highlights: [
        { string: 0, fret: 3 }, { string: 0, fret: 6 },
        { string: 1, fret: 3 }, { string: 1, fret: 5 }, { string: 1, fret: 6 },
        { string: 2, fret: 3 }, { string: 2, fret: 5 },
        { string: 3, fret: 3 }, { string: 3, fret: 5 }, { string: 3, fret: 7 },
        { string: 4, fret: 3 }, { string: 4, fret: 6 },
        { string: 5, fret: 3 }, { string: 5, fret: 6 }
      ],
      caption: 'G minor pentatonic box near frets 3–7.'
    },
    demo: { label: 'Short G minor pentatonic phrase with space', instrument: 'guitar', kind: 'notes', notes: [55, 58, 62, 65, 67, 65, 62, 58, 55], stepMs: 470 },
    exercise: {
      title: 'Call and response',
      steps: ['Play a three-note call.', 'Pause and answer with rhythm or a repeated note.', 'End the response on G.']
    },
    question: 'What makes an improvised phrase easier to follow?',
    answers: ['Constant fast notes', 'Short phrases with space and repetition', 'Avoiding the tonic'],
    correct: 1,
    explanation: 'Space, repetition and clear landing notes make phrases musical and memorable.',
    challenge: {
      title: 'One-minute phrase study',
      prompt: 'Improvise over a G minor groove. Repeat one motif on beat 1, vary it once, then resolve to G.',
      steps: ['Choose a three-note motif.', 'Repeat it with a new rhythm.', 'End on G and let it ring.']
    }
  },
  {
    id: 'guitar-rhythm-leads',
    level: 'Advanced',
    moduleId: 'guitar-improvisation',
    title: 'Rhythm guitar patterns and dynamics',
    duration: '9 min',
    summary: 'Combine accents, mutes and chord tones into a musical rhythm part.',
    idea:
      'Rhythm guitar is more than strumming every beat. Accents, muted clicks and selective string attacks create groove. Dynamics help the part support the song instead of covering everything.',
    keyPoints: ['Accents shape the groove.', 'Muted strums add percussion.', 'Playing less can leave more space.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Accent pattern across one bar.',
      rows: [
        { id: 'accent', label: 'Accent', note: 60, steps: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0] },
        { id: 'strum', label: 'Strum', note: 55, steps: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0] },
        { id: 'mute', label: 'Mute', note: 52, steps: [0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0] }
      ]
    },
    demo: { label: 'Accent, strum and mute pattern on chord tones', instrument: 'guitar', kind: 'notes', notes: [60, 55, 52, 55, 60, 52, 55, 60, 55, 52, 60], stepMs: 360 },
    exercise: {
      title: 'Three-part groove',
      steps: ['Play only the accented strums for one bar.', 'Add the regular strums.', 'Add muted clicks without losing the pulse.']
    },
    question: 'What do muted strums add to rhythm guitar?',
    answers: ['A new key', 'Percussive groove', 'A higher octave'],
    correct: 1,
    explanation: 'Muted strums create a percussive layer that strengthens the groove.',
    challenge: {
      title: 'Record-ready rhythm loop',
      prompt: 'Create a two-bar rhythm part over C–G–Am–F using accents on beat 1, mutes off the beat and spaces before word phrases.',
      steps: ['Play the chord loop.', 'Add accents and mutes.', 'Leave a clear gap where a melody enters.']
    }
  }
]
