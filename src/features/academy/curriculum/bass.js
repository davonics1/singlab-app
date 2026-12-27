// Bass Guitar Academy lessons. Tab visuals display lines from G at the
// top to E at the bottom; string indexes follow each lesson's list.

const BASS_STRINGS_LOW_TO_HIGH = [
  { name: 'E', openMidi: 28 },
  { name: 'A', openMidi: 33 },
  { name: 'D', openMidi: 38 },
  { name: 'G', openMidi: 43 }
]

const BASS_TAB_STRINGS_TOP_TO_BOTTOM = [
  { name: 'G', openMidi: 43 },
  { name: 'D', openMidi: 38 },
  { name: 'A', openMidi: 33 },
  { name: 'E', openMidi: 28 }
]

export const bassLessons = [
  {
    id: 'bass-role-strings',
    level: 'Beginner',
    moduleId: 'bass-role-strings',
    title: 'The bass role and four strings',
    duration: '6 min',
    summary: 'Meet the four strings and hear how bass connects melody and groove.',
    idea:
      'Bass guitar usually supplies the low foundation beneath chords while also creating rhythm. Standard tuning gives four strings named E, A, D and G from lowest to highest. Each open string is a useful home pitch.',
    keyPoints: ['Bass strings low to high are E-A-D-G.', 'Bass supports harmony and rhythm at the same time.', 'Open strings are reliable starting pitches.'],
    visual: {
      type: 'fretboard',
      instrument: 'bass',
      strings: BASS_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 7, 12],
      highlights: BASS_STRINGS_LOW_TO_HIGH.map((_, stringIndex) => ({ string: stringIndex, fret: 0 })),
      caption: 'Open bass strings from E to G.'
    },
    demo: { label: 'Four open bass strings, low to high', instrument: 'bass', kind: 'notes', notes: [28, 33, 38, 43], stepMs: 680 },
    exercise: {
      title: 'Low-to-high check',
      steps: ['Play the open E string and feel the low foundation.', 'Play A, D and G in order.', 'Say the string order backward.']
    },
    question: 'Which string is the lowest on a standard bass guitar?',
    answers: ['G string', 'E string', 'A string'],
    correct: 1,
    explanation: 'The E string is the lowest string in standard bass tuning.',
    challenge: {
      title: 'Home-note tour',
      prompt: 'Play each open string twice and pause on the final G, noticing how the pitch climbs.',
      steps: ['Play E-A-D-G.', 'Repeat the ascent.', 'Play G down to E.']
    }
  },
  {
    id: 'bass-first-notes',
    level: 'Beginner',
    moduleId: 'bass-role-strings',
    title: 'First position notes and fret numbers',
    duration: '7 min',
    summary: 'Find the first notes on each string without crossing the hand.',
    idea:
      'First position keeps the fretting hand near the nut. One fret is one semitone, so fret 1 raises the open string by the smallest step. The A string fret 3 is C, a landmark note for many early basslines.',
    keyPoints: ['First position stays near the nut.', 'Each fret is one semitone higher.', 'A-string fret 3 is C.'],
    visual: {
      type: 'fretboard',
      instrument: 'bass',
      strings: BASS_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5],
      highlights: [
        { string: 0, fret: 1 },
        { string: 1, fret: 2 },
        { string: 1, fret: 3 },
        { string: 2, fret: 2 },
        { string: 3, fret: 2 }
      ],
      caption: 'Early landmarks: F, B, C, E and A.'
    },
    demo: { label: 'Open strings and first-position landmarks', instrument: 'bass', kind: 'notes', notes: [28, 29, 33, 35, 36, 38, 40, 43, 45], stepMs: 480 },
    exercise: {
      title: 'Find C on the A string',
      steps: ['Play the open A string.', 'Move to fret 3.', 'Confirm the note is C, then return to open A.']
    },
    question: 'What note is on the A string at fret 3?',
    answers: ['B', 'C', 'D'],
    correct: 1,
    explanation: 'A plus three semitones is C.',
    challenge: {
      title: 'First-position ladder',
      prompt: 'Play F on the E string, B on the A string, E on the D string and A on the G string.',
      steps: ['Play E string fret 1.', 'Play A string fret 2.', 'Continue across D and G strings.']
    }
  },
  {
    id: 'bass-root-groove',
    level: 'Beginner',
    moduleId: 'bass-groove-foundations',
    title: 'Root notes and a one-chord groove',
    duration: '7 min',
    summary: 'Lock a simple E groove using the root and fifth.',
    idea:
      'A one-chord bass groove often begins with the root. Adding the fifth creates movement while keeping the harmony clear. Short rests and consistent counting make the groove feel intentional.',
    keyPoints: ['The root names the chord.', 'The fifth adds movement without changing chords.', 'Rests can be as musical as notes.'],
    visual: {
      type: 'tab',
      instrument: 'bass',
      strings: BASS_TAB_STRINGS_TOP_TO_BOTTOM,
      steps: 16,
      events: [
        { string: 3, step: 0, fret: 0 },
        { string: 3, step: 4, fret: 0 },
        { string: 3, step: 6, fret: 3 },
        { string: 3, step: 8, fret: 0 },
        { string: 2, step: 10, fret: 2 },
        { string: 3, step: 12, fret: 0 },
        { string: 3, step: 14, fret: 3 }
      ],
      caption: 'E-root groove with fifth colour notes.'
    },
    demo: { label: 'E groove using root and fifth colour', instrument: 'bass', kind: 'notes', notes: [28, 28, 31, 28, 35, 28, 31], stepMs: 460 },
    exercise: {
      title: 'Root, rest, fifth',
      steps: ['Play open E on beats 1 and 2.', 'Rest briefly, then play G at fret 3.', 'Keep counting silently through every rest.']
    },
    question: 'In an E-major groove, what is the root note?',
    answers: ['G', 'B', 'E'],
    correct: 2,
    explanation: 'The root of E major is E.',
    challenge: {
      title: 'Four-bar root lock',
      prompt: 'Repeat the E groove for four bars, changing only the last fifth note each bar.',
      steps: ['Play the root pattern.', 'Vary the final colour note.', 'Keep beat 1 identical every bar.']
    }
  },
  {
    id: 'bass-counting',
    level: 'Beginner',
    moduleId: 'bass-groove-foundations',
    title: 'Counting four-beat bars on bass',
    duration: '6 min',
    summary: 'Use counting to keep basslines stable and together with the band.',
    idea:
      'Bass players act as timekeepers. Counting beats and bars prevents rushing, especially when the line includes rests. A clear beat-1 accent helps everyone hear where the cycle begins.',
    keyPoints: ['Count beats before adding fills.', 'Bar numbers prevent getting lost.', 'Rests still need internal counting.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Bass notes with a counted tap on every beat.',
      rows: [
        { id: 'bass', label: 'Bass', note: 28, steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
        { id: 'tap', label: 'Tap', note: 60, steps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0] }
      ]
    },
    demo: { label: 'Steady bass pulse on each beat', instrument: 'bass', kind: 'notes', notes: [28, 28, 28, 28, 28, 28, 28, 28], stepMs: 520 },
    exercise: {
      title: 'Count the rests',
      steps: ['Play E on beat 1 and count 2-3-4 silently.', 'Play E on beats 1 and 3.', 'Count four bars out loud.']
    },
    question: 'Why count rests in a bassline?',
    answers: ['To stay aligned with the bar', 'To make every rest louder', 'To avoid beat 1'],
    correct: 0,
    explanation: 'Counting rests keeps the next entrance aligned with the bar.',
    challenge: {
      title: 'Four-bar counting loop',
      prompt: 'Play a root note on beat 1 of each bar for eight bars, counting every beat aloud.',
      steps: ['Start slowly.', 'Count 1-2-3-4 in each bar.', 'Accent only beat 1.']
    }
  },
  {
    id: 'bass-roots-fifths',
    level: 'Intermediate',
    moduleId: 'bass-harmony-foundations',
    title: 'Roots, fifths and octaves',
    duration: '8 min',
    summary: 'Build powerful bass movement from the chord’s structural notes.',
    idea:
      'Root, fifth and octave are structural notes in many basslines. The fifth is seven semitones above the root, while the octave is twelve semitones above and keeps the same note name.',
    keyPoints: ['Root establishes the chord.', 'Fifth is seven semitones above the root.', 'Octave repeats the root name higher.'],
    visual: {
      type: 'fretboard',
      instrument: 'bass',
      strings: BASS_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 7, 12],
      highlights: [
        { string: 0, fret: 0 },
        { string: 0, fret: 7 },
        { string: 0, fret: 12 },
        { string: 1, fret: 2 },
        { string: 2, fret: 5 }
      ],
      caption: 'E root, B fifth and E octave landmarks.'
    },
    demo: { label: 'E root, fifth and octave', instrument: 'bass', kind: 'notes', notes: [28, 35, 40, 35, 28], stepMs: 560 },
    exercise: {
      title: 'Three-note engine',
      steps: ['Play E root on the open string.', 'Move to B at fret 7.', 'Jump to E at fret 12 and return.']
    },
    question: 'How many semitones above the root is the octave?',
    answers: ['Seven', 'Twelve', 'Five'],
    correct: 1,
    explanation: 'An octave is twelve semitones above the root.',
    challenge: {
      title: 'Movement without new chords',
      prompt: 'Create a four-bar groove using only E root, B fifth and the octave E.',
      steps: ['Start on the root.', 'Add the fifth on beat 3.', 'Use the octave as a lift into the next bar.']
    }
  },
  {
    id: 'bass-major-minor-grooves',
    level: 'Intermediate',
    moduleId: 'bass-harmony-foundations',
    title: 'Grooves for major and minor chords',
    duration: '8 min',
    summary: 'Change the third to mood-match a C major or C minor chord.',
    idea:
      'Basslines often use the third to state chord quality. Over C major, E brings brightness; over C minor, E-flat darkens the same root groove. The root and fifth can stay put while the colour note changes.',
    keyPoints: ['Major groove uses the major third.', 'Minor groove uses the minor third.', 'Root and fifth provide stability in both.'],
    visual: {
      type: 'tab',
      instrument: 'bass',
      strings: BASS_TAB_STRINGS_TOP_TO_BOTTOM,
      steps: 16,
      events: [
        { string: 2, step: 0, fret: 3 },
        { string: 1, step: 4, fret: 5 },
        { string: 2, step: 6, fret: 3 },
        { string: 2, step: 8, fret: 3 },
        { string: 1, step: 12, fret: 5 },
        { string: 2, step: 14, fret: 3 }
      ],
      caption: 'C-root groove shape. The demo changes the colour note for minor.'
    },
    demo: { label: 'C groove colour shifts from major to minor', instrument: 'bass', kind: 'notes', notes: [36, 40, 43, 36, 39, 36, 43, 36], stepMs: 500 },
    exercise: {
      title: 'Same root, new mood',
      steps: ['Play C root and fifth.', 'Add E for the major colour.', 'Lower E to E-flat for minor.']
    },
    question: 'Which note changes between C major and C minor grooves?',
    answers: ['C', 'E', 'G'],
    correct: 1,
    explanation: 'E becomes E-flat when C major becomes C minor.',
    challenge: {
      title: 'Two-mood groove',
      prompt: 'Play four bars over C major, then four bars over C minor using the same rhythm.',
      steps: ['Play the major groove.', 'Lower the colour note.', 'Keep the rhythm identical.']
    }
  },
  {
    id: 'bass-walking',
    level: 'Intermediate',
    moduleId: 'bass-walking-movement',
    title: 'Stepwise walking lines',
    duration: '9 min',
    summary: 'Move smoothly toward the next chord root with passing notes.',
    idea:
      'Walking bass uses mostly one note per beat and chord tones, connected by passing notes. A stepwise approach into the next root makes chord changes feel guided rather than abrupt.',
    keyPoints: ['Strong beats favour chord tones.', 'Passing notes connect one chord to the next.', 'Walking lines keep a steady pulse.'],
    visual: {
      type: 'tab',
      instrument: 'bass',
      strings: BASS_TAB_STRINGS_TOP_TO_BOTTOM,
      steps: 16,
      events: [
        { string: 2, step: 0, fret: 3 },
        { string: 2, step: 4, fret: 5 },
        { string: 3, step: 8, fret: 1 },
        { string: 2, step: 12, fret: 3 },
        { string: 1, step: 14, fret: 5 }
      ],
      caption: 'Approach tones guiding the line through the progression.'
    },
    demo: { label: 'Walking approach through C, F and G roots', instrument: 'bass', kind: 'notes', notes: [36, 38, 39, 41, 43, 45, 47, 36], stepMs: 500 },
    exercise: {
      title: 'Approach the next root',
      steps: ['Play C root.', 'Walk upward by step toward F.', 'Land on F on beat 1.']
    },
    question: 'What is the purpose of a passing note in a walking line?',
    answers: ['To connect chord tones smoothly', 'To change the key', 'To replace the beat'],
    correct: 0,
    explanation: 'Passing notes connect chord tones and guide the line toward the next root.',
    challenge: {
      title: 'One-bar walk',
      prompt: 'Walk C–F–G–C for four bars, using one passing note before each new root.',
      steps: ['Play each root on beat 1.', 'Add stepwise approaches.', 'Keep one note per beat.']
    }
  },
  {
    id: 'bass-position-shifts',
    level: 'Intermediate',
    moduleId: 'bass-walking-movement',
    title: 'Positions, shifts and relaxed hands',
    duration: '8 min',
    summary: 'Move between first position and higher positions without tension.',
    idea:
      'A position is a hand placement covering several frets. Shifting the whole hand keeps fingers organised as the bassline moves higher. The thumb stays relaxed behind the neck and guides the shift.',
    keyPoints: ['Positions organise the fretting hand.', 'Shift the whole hand, not just one finger.', 'A relaxed thumb makes shifts faster.'],
    visual: {
      type: 'fretboard',
      instrument: 'bass',
      strings: BASS_STRINGS_LOW_TO_HIGH,
      frets: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      highlights: [
        { string: 0, fret: 1 }, { string: 0, fret: 2 }, { string: 0, fret: 3 }, { string: 0, fret: 4 },
        { string: 0, fret: 5 }, { string: 0, fret: 6 }, { string: 0, fret: 7 }, { string: 0, fret: 8 },
        { string: 1, fret: 5 }, { string: 1, fret: 8 }
      ],
      caption: 'First-position and fifth-position landmarks on the E string.'
    },
    demo: { label: 'E toward the octave with a position shift', instrument: 'bass', kind: 'notes', notes: [28, 30, 32, 33, 35, 37, 39, 40], stepMs: 470 },
    exercise: {
      title: 'Shift without stretching',
      steps: ['Play frets 1–4 on the E string.', 'Shift the hand to fret 5.', 'Play frets 5–8 without forcing a stretch.']
    },
    question: 'What should move during a clean position shift?',
    answers: ['Only the little finger', 'The whole fretting hand', 'The plucking hand'],
    correct: 1,
    explanation: 'Shifting the whole hand keeps the fingers organised in the new position.',
    challenge: {
      title: 'Two-position scale',
      prompt: 'Play an E-major scale from open E to the octave, shifting once at the fifth fret.',
      steps: ['Play the first-position notes.', 'Shift at fret 5.', 'Finish on the octave E.']
    }
  },
  {
    id: 'bass-arpeggios',
    level: 'Advanced',
    moduleId: 'bass-advanced-lines',
    title: 'Arpeggios and chord-tone melody',
    duration: '9 min',
    summary: 'Turn Cmaj7 chord tones into a melodic bassline.',
    idea:
      'An arpeggio plays chord tones one at a time. For Cmaj7 the tones are C, E, G and B. Arpeggios outline harmony clearly and can become melodic lines when rhythm and repetition are added.',
    keyPoints: ['Arpeggios spell the chord.', 'Cmaj7 tones are C-E-G-B.', 'Repetition turns outlines into melody.'],
    visual: {
      type: 'fretboard',
      instrument: 'bass',
      strings: BASS_STRINGS_LOW_TO_HIGH,
      frets: [0, 2, 3, 4, 5, 7],
      highlights: [
        { string: 1, fret: 3 },
        { string: 2, fret: 2 },
        { string: 3, fret: 0 },
        { string: 3, fret: 4 }
      ],
      caption: 'Cmaj7 tones: C, E, G and B.'
    },
    demo: { label: 'Cmaj7 arpeggio up and down', instrument: 'bass', kind: 'notes', notes: [36, 40, 43, 47, 43, 40, 36], stepMs: 470 },
    exercise: {
      title: 'Spell the chord',
      steps: ['Play C, E, G and B slowly.', 'Repeat the pattern with one note per beat.', 'Reverse the pattern.']
    },
    question: 'Which notes spell Cmaj7?',
    answers: ['C, E, G, B', 'C, E-flat, G, B-flat', 'C, D, E, G'],
    correct: 0,
    explanation: 'Cmaj7 contains the root, major third, fifth and major seventh: C, E, G and B.',
    challenge: {
      title: 'Arpeggio groove',
      prompt: 'Build a two-bar Cmaj7 groove by repeating the arpeggio with a rest after the highest note.',
      steps: ['Play the arpeggio upward.', 'Add a rest at the top.', 'Repeat without rushing the descent.']
    }
  },
  {
    id: 'bass-syncopation',
    level: 'Advanced',
    moduleId: 'bass-advanced-lines',
    title: 'Syncopation and ghost notes',
    duration: '9 min',
    summary: 'Place notes between beats and use muted attacks for groove.',
    idea:
      'Syncopation places accents where the listener does not expect them, often between strong beats. Ghost notes are very quiet muted attacks that add texture while the main pitched notes carry the harmony.',
    keyPoints: ['Syncopation shifts accent off the expected beat.', 'Ghost notes are quiet and muted.', 'The main root pattern should stay clear.'],
    visual: {
      type: 'tab',
      instrument: 'bass',
      strings: BASS_TAB_STRINGS_TOP_TO_BOTTOM,
      steps: 16,
      events: [
        { string: 3, step: 0, fret: 0 },
        { string: 3, step: 3, fret: 0 },
        { string: 3, step: 6, fret: 3 },
        { string: 3, step: 8, fret: 0 },
        { string: 2, step: 11, fret: 2 },
        { string: 3, step: 14, fret: 3 }
      ],
      caption: 'Off-beat placements in an E groove.'
    },
    demo: { label: 'Syncopated E groove with colour notes', instrument: 'bass', kind: 'notes', notes: [28, 28, 31, 28, 35, 31], stepMs: 420 },
    exercise: {
      title: 'Feel the off-beat',
      steps: ['Count sixteenth divisions quietly.', 'Play roots only on the syncopated steps.', 'Add a muted pluck between main notes.']
    },
    question: 'What is a ghost note?',
    answers: ['A very loud open string', 'A quiet muted attack', 'A note outside the key that changes key'],
    correct: 1,
    explanation: 'Ghost notes are quiet muted attacks that add rhythm and texture.',
    challenge: {
      title: 'Syncopated two-bar groove',
      prompt: 'Create a two-bar E groove with roots on beat 1, a fifth off the beat and one muted ghost note per bar.',
      steps: ['Lock the root pulse.', 'Move one colour note off the beat.', 'Add a quiet muted pluck without covering the root.']
    }
  },
  {
    id: 'bass-improv',
    level: 'Advanced',
    moduleId: 'bass-style-improvisation',
    title: 'Improvising a bass line',
    duration: '9 min',
    summary: 'Build a memorable melodic bass part from A minor tones.',
    idea:
      'Improvised basslines work when short motifs, space and chord roots are combined. Repetition makes the line feel composed, while ending phrases on roots clarifies the harmony.',
    keyPoints: ['Start with a short motif.', 'Repeat before you vary.', 'End phrases on chord roots.'],
    visual: {
      type: 'fretboard',
      instrument: 'bass',
      strings: BASS_STRINGS_LOW_TO_HIGH,
      frets: [0, 2, 3, 4, 5],
      highlights: [
        { string: 1, fret: 0 },
        { string: 1, fret: 3 },
        { string: 2, fret: 2 },
        { string: 2, fret: 5 },
        { string: 3, fret: 0 },
        { string: 3, fret: 2 },
        { string: 0, fret: 5 }
      ],
      caption: 'A minor home-area notes for the improvised phrase.'
    },
    demo: { label: 'A minor bass phrase with a clear home note', instrument: 'bass', kind: 'notes', notes: [33, 36, 38, 40, 43, 45, 43, 40, 38, 36, 33], stepMs: 430 },
    exercise: {
      title: 'Motif, space, answer',
      steps: ['Play three notes as a motif.', 'Rest for one beat.', 'Answer with a rhythm variation ending on A.']
    },
    question: 'What helps an improvised bassline feel composed?',
    answers: ['Changing motif every note', 'Repeating and varying a short motif', 'Avoiding roots'],
    correct: 1,
    explanation: 'Repetition and variation make improvised lines feel intentional.',
    challenge: {
      title: 'One-minute bass story',
      prompt: 'Improvise over Am–F–C–G. State a motif in bar 1, repeat it in bar 2, then guide it home in bars 3–4.',
      steps: ['Play a three-note motif.', 'Repeat it over the next chord.', 'Resolve each phrase to the chord root.']
    }
  },
  {
    id: 'bass-transpose-groove',
    level: 'Advanced',
    moduleId: 'bass-style-improvisation',
    title: 'Move a groove to any key',
    duration: '8 min',
    summary: 'Transpose a bass pattern by intervals rather than memorising positions only.',
    idea:
      'A groove learned as intervals—root, fifth, octave, colour note—can move to any key. Transposing lets singers and bands choose a comfortable key while preserving the bassline’s character.',
    keyPoints: ['Interval patterns travel between keys.', 'The rhythm stays the same.', 'Fingering may change even when intervals do not.'],
    visual: {
      type: 'tab',
      instrument: 'bass',
      strings: BASS_TAB_STRINGS_TOP_TO_BOTTOM,
      steps: 16,
      events: [
        { string: 3, step: 0, fret: 0 },
        { string: 3, step: 4, fret: 0 },
        { string: 3, step: 6, fret: 3 },
        { string: 2, step: 10, fret: 2 },
        { string: 3, step: 12, fret: 0 },
        { string: 3, step: 14, fret: 3 }
      ],
      caption: 'E-key groove pattern to transpose by interval.'
    },
    demo: { label: 'Groove in E, then the same shape in G', instrument: 'bass', kind: 'notes', notes: [28, 31, 35, 28, 31, 38, 35, 31], stepMs: 470 },
    exercise: {
      title: 'Move every note together',
      steps: ['Play the groove in E.', 'Move the root to G.', 'Keep the same rhythm and intervals.']
    },
    question: 'When transposing a bass groove, what remains the same?',
    answers: ['The exact fret numbers', 'The intervals and rhythm', 'The open-string pitches'],
    correct: 1,
    explanation: 'Transposition preserves intervals and rhythm while moving the whole pattern.',
    challenge: {
      title: 'Singer-friendly groove',
      prompt: 'Play the groove in E, F and G. Choose the version that best supports a sung melody.',
      steps: ['Play the pattern in E.', 'Transpose to F and G.', 'Pick the most comfortable key and repeat.']
    }
  }
]
