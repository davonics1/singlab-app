// Shared Music Fundamentals lessons.
// Existing lesson IDs are preserved so saved Supabase completion records
// for the original Academy continue to map to the expanded curriculum.

export const fundamentalsLessons = [
  {
    id: 'notes',
    level: 'Beginner',
    moduleId: 'fundamentals-sound-pitch',
    title: 'Meet the 12 musical notes',
    duration: '4 min',
    summary: 'Get familiar with the note names used in most Western music.',
    idea:
      'The musical alphabet uses seven letter names: A, B, C, D, E, F and G. After G, the names begin again. Sharps and flats fill the spaces between some notes, giving us twelve distinct notes before the pattern repeats.',
    keyPoints: [
      'There are seven main letter names.',
      'Sharps and flats complete a set of twelve notes.',
      'After the twelfth note, the pattern starts again at a higher pitch.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 72,
      highlightMidis: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72],
      caption: 'One complete set of twelve notes from C to the next C.'
    },
    demo: {
      label: 'Climb through the twelve-note set and return to C',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72],
      stepMs: 360
    },
    exercise: {
      title: 'Find the set on a keyboard',
      steps: [
        'Play C, then move upward one key at a time until you reach the next C.',
        'Count the keys as you play: one, two, three … twelve.',
        'Play the same set downward and notice that the names stay in the same order.'
      ]
    },
    question: 'How many distinct notes are in this system before the pattern repeats?',
    answers: ['Seven', 'Twelve', 'Fourteen'],
    correct: 1,
    explanation:
      'There are twelve distinct pitch classes. The seven letter names combine with sharps or flats to name them.',
    challenge: {
      title: 'Name the climb',
      prompt:
        'Play any C, climb through twelve notes, and say the name of each key before you play the next one.',
      steps: ['Start on C.', 'Name each key out loud.', 'Finish on the next C without stopping the pulse.']
    }
  },
  {
    id: 'pitch',
    level: 'Beginner',
    moduleId: 'fundamentals-sound-pitch',
    title: 'High notes and low notes',
    duration: '3 min',
    summary: 'Understand pitch by listening and comparing octaves.',
    idea:
      'Pitch describes how high or low a sound feels. Faster vibration produces a higher pitch, while slower vibration produces a lower pitch. The same note name can appear in different octaves.',
    keyPoints: [
      'Pitch is the high-or-low feeling of a sound.',
      'Higher pitches vibrate faster.',
      'The same note name can appear in several octaves.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 48,
      endMidi: 72,
      highlightMidis: [48, 60, 72],
      caption: 'The same C appears in three octaves.'
    },
    demo: {
      label: 'Hear C in three octaves',
      instrument: 'piano',
      kind: 'notes',
      notes: [48, 60, 72],
      stepMs: 650
    },
    exercise: {
      title: 'Low, middle, high',
      steps: [
        'Play the three C notes from low to high.',
        'Say “low”, “middle”, and “high” as each one sounds.',
        'Play them back in reverse order.'
      ]
    },
    question: 'What changes when the same note is played one octave higher?',
    answers: ['Its note name changes', 'Its pitch becomes higher', 'It only becomes louder'],
    correct: 1,
    explanation:
      'An octave is the distance between one note and the next occurrence of that note at a higher or lower pitch.',
    challenge: {
      title: 'Voice or instrument octaves',
      prompt:
        'Sing or play a comfortable note, then find the same note one octave higher and one octave lower.',
      steps: ['Choose a comfortable starting note.', 'Find its higher octave.', 'Find its lower octave and compare the three sounds.']
    }
  },
  {
    id: 'steps',
    level: 'Beginner',
    moduleId: 'fundamentals-sound-pitch',
    title: 'Semitones and whole tones',
    duration: '5 min',
    summary: 'Hear the small and larger steps that build scales.',
    idea:
      'A semitone is the smallest step commonly used between adjacent piano keys. A whole tone is two semitones. These distances help us understand how scales and melodies are built.',
    keyPoints: [
      'A semitone is one small piano-key step.',
      'A whole tone contains two semitones.',
      'Scales are made from patterns of these steps.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 64,
      highlightMidis: [60, 61, 62, 64],
      caption: 'C to C# is a semitone; C to D is a whole tone.'
    },
    demo: {
      label: 'C to C#, then C to D',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 61, 60, 62],
      stepMs: 560
    },
    exercise: {
      title: 'One step or two?',
      steps: [
        'Play C then the very next key.',
        'Play C then skip one key to D.',
        'Decide which gap sounds wider before checking the keyboard.'
      ]
    },
    question: 'How many semitones make one whole tone?',
    answers: ['One', 'Two', 'Three'],
    correct: 1,
    explanation: 'A whole tone is made of two semitones.',
    challenge: {
      title: 'Melody gap test',
      prompt: 'Play two notes, then copy them on an instrument, voice, or the keyboard above and name the gap as a semitone or whole tone.',
      steps: ['Play the first pair.', 'Play the second pair.', 'Say whether each gap is one or two semitones.']
    }
  },
  {
    id: 'sharps-flats',
    level: 'Beginner',
    moduleId: 'fundamentals-sound-pitch',
    title: 'Understanding sharps and flats',
    duration: '5 min',
    summary: 'Learn how sharps and flats change the pitch of a note.',
    idea:
      'A sharp raises a note by one semitone. A flat lowers a note by one semitone. For example, C-sharp is one semitone higher than C, while C-flat is one semitone lower than C. On a piano, these notes often correspond to the black keys, although some white-key notes can also have sharp or flat names.',
    keyPoints: [
      'Sharp means one semitone higher.',
      'Flat means one semitone lower.',
      'One piano key can have more than one name.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 62,
      highlightMidis: [60, 61],
      caption: 'C, then C# one semitone higher.'
    },
    demo: {
      label: 'C, C#, back to C',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 61, 60],
      stepMs: 600
    },
    exercise: {
      title: 'Raise it, lower it',
      steps: [
        'Play D, then the note one semitone higher.',
        'Play the same D, then the note one semitone lower.',
        'Name each result using a sharp or flat.'
      ]
    },
    question: 'What does a sharp do to a note?',
    answers: ['Raises it by one semitone', 'Lowers it by one semitone', 'Makes it louder'],
    correct: 0,
    explanation:
      'A sharp raises a note by one semitone. A flat lowers a note by one semitone.',
    challenge: {
      title: 'One key, two names',
      prompt: 'Find the black key between C and D. Name it as a sharp from C and as a flat from D.',
      steps: ['Play C and D.', 'Play the key between them.', 'Say both names for that key.']
    }
  },
  {
    id: 'rhythm-time',
    level: 'Beginner',
    moduleId: 'fundamentals-rhythm-language',
    title: 'Rhythm, beats and beat groups',
    duration: '6 min',
    summary: 'Understand the beat, tempo and how beats are grouped into bars.',
    idea:
      'A beat is the steady pulse you can tap along to in music. Tempo describes how fast or slow those beats happen. Bars group beats together: a four-beat bar contains four steady pulses, while a three-beat bar contains three.',
    keyPoints: [
      'The beat is the steady pulse you can tap.',
      'Tempo is the speed of that pulse.',
      'Bars group beats into patterns you can count.'
    ],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Highlighted columns mark beats 1–4; the spaces between them are smaller subdivisions.',
      rows: [
        { id: 'tap', label: 'Tap', note: 60, steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }
      ]
    },
    demo: {
      label: 'Eight steady taps to count along with',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 60, 60, 60, 60, 60, 60, 60],
      stepMs: 430
    },
    exercise: {
      title: 'Count one bar, then two',
      steps: [
        'Tap along with the steady notes and count 1-2-3-4.',
        'Clap only on beat 1 and keep tapping the other beats.',
        'Try counting a three-beat bar: 1-2-3, then back to 1.'
      ]
    },
    question: 'How many beats are in one four-beat bar?',
    answers: ['Two', 'Three', 'Four'],
    correct: 2,
    explanation: 'A four-beat bar groups four steady beats before the count starts again.',
    challenge: {
      title: 'Count and reset',
      prompt: 'Play or tap a steady pulse. Count four-beat bars out loud for eight bars, clapping on each beat 1.',
      steps: ['Find a comfortable steady tempo.', 'Count eight bars.', 'Clap beat 1 in each bar without speeding up.']
    }
  },
  {
    id: 'musical-terms',
    level: 'Beginner',
    moduleId: 'fundamentals-rhythm-language',
    title: 'Essential musical terms',
    duration: '5 min',
    summary: 'Get familiar with words musicians use when talking about music.',
    idea:
      'Melody is the main sequence of notes you can often sing or hum. Harmony is the combination of notes that supports a melody. Dynamics describe how loud or soft music is played. Timbre describes the tone colour that makes one instrument or voice sound different from another. Tempo describes the speed of the beat.',
    keyPoints: [
      'Melody is the part you can sing.',
      'Harmony supports the melody with other notes.',
      'Dynamics, timbre and tempo describe how the music feels.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 67,
      highlightMidis: [60, 64, 67],
      caption: 'A melody uses single notes; harmony combines notes.'
    },
    demo: {
      label: 'A short singable phrase',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 64, 67, 64, 60],
      stepMs: 480
    },
    exercise: {
      title: 'Label what you hear',
      steps: [
        'Play the phrase and hum it back.',
        'Play it loudly, then softly, and notice the dynamics change.',
        'Play the same notes more slowly and name the tempo change.'
      ]
    },
    question: 'What does dynamics describe in music?',
    answers: ['How loud or soft music is', 'How high a note is', 'How many instruments are playing'],
    correct: 0,
    explanation: 'Dynamics describe the volume of music, including changes between soft and loud.',
    challenge: {
      title: 'Basic vocabulary in action',
      prompt: 'Take any short phrase. Perform it twice: first soft and slow, then louder and faster.',
      steps: ['Play or sing the phrase softly.', 'Repeat it louder.', 'Repeat it faster and name the tempo change.']
    }
  },
  {
    id: 'major-scale',
    level: 'Intermediate',
    moduleId: 'fundamentals-scales-intervals',
    title: 'The major scale',
    duration: '5 min',
    summary: 'Discover the familiar sound and pattern of a major scale.',
    idea:
      'The major scale follows this sequence of steps: whole, whole, half, whole, whole, whole, half. You do not need to memorise it immediately. Listen to the sound and notice how it settles at the top.',
    keyPoints: [
      'The pattern is whole–whole–half–whole–whole–whole–half.',
      'It contains eight notes including the repeated top note.',
      'The top note is the same name as the starting note, one octave higher.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 72,
      highlightMidis: [60, 62, 64, 65, 67, 69, 71, 72],
      caption: 'C major uses the white keys from C to C.'
    },
    demo: {
      label: 'C major up and back down',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60],
      stepMs: 330
    },
    exercise: {
      title: 'Step pattern hunt',
      steps: [
        'Play C major slowly and say “whole” or “half” for each step.',
        'Pause on the half steps and listen for the smaller gap.',
        'Play only the first four notes, then the last four notes.'
      ]
    },
    question: 'Which sequence describes the major scale?',
    answers: ['Whole–whole–half–whole–whole–whole–half', 'Whole–half–whole–whole–half–whole–whole', 'Half–whole–whole–half–whole–whole–whole'],
    correct: 0,
    explanation: 'The major scale pattern is whole, whole, half, whole, whole, whole, half.',
    challenge: {
      title: 'Build the pattern elsewhere',
      prompt: 'Start on G and build the same whole/half pattern to the next G using the keyboard above.',
      steps: ['Start on G.', 'Apply whole–whole–half–whole–whole–whole–half.', 'Check that you finish on G one octave higher.']
    }
  },
  {
    id: 'minor-scale',
    level: 'Intermediate',
    moduleId: 'fundamentals-scales-intervals',
    title: 'The natural minor scale',
    duration: '5 min',
    summary: 'Hear the character of the natural minor scale.',
    idea:
      'The natural minor scale has a different pattern from the major scale. Its sound is often described as darker or more reflective, although mood also depends on rhythm, tempo, harmony and context.',
    keyPoints: [
      'Natural minor is a scale pattern, not just a mood.',
      'A natural minor uses A, B, C, D, E, F and G.',
      'It uses the same notes as C major, but A is the home note.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 57,
      endMidi: 69,
      highlightMidis: [57, 59, 60, 62, 64, 65, 67, 69],
      caption: 'A natural minor from A to A.'
    },
    demo: {
      label: 'A natural minor, up one octave',
      instrument: 'piano',
      kind: 'notes',
      notes: [57, 59, 60, 62, 64, 65, 67, 69],
      stepMs: 390
    },
    exercise: {
      title: 'Move the home note',
      steps: [
        'Play C major and listen for C as home.',
        'Play the same notes starting and ending on A.',
        'Notice how the final A feels like a resting point.'
      ]
    },
    question: 'Which note begins the A natural minor scale?',
    answers: ['C', 'A', 'G'],
    correct: 1,
    explanation: 'A natural minor begins on A and uses the notes A, B, C, D, E, F and G.',
    challenge: {
      title: 'Same notes, different centre',
      prompt: 'Play the white-key collection twice: once ending on C, once ending on A. Describe how the ending changes the feeling.',
      steps: ['Play C to C.', 'Play A to A.', 'Say which ending feels more settled to you.']
    }
  },
  {
    id: 'intervals',
    level: 'Intermediate',
    moduleId: 'fundamentals-scales-intervals',
    title: 'What is an interval?',
    duration: '5 min',
    summary: 'Understand the distance between two notes.',
    idea:
      'An interval is the distance in pitch between two notes. Intervals can be heard melodically, one note after another, or harmonically, when both notes sound together.',
    keyPoints: [
      'An interval measures pitch distance.',
      'Melodic intervals happen one note after another.',
      'Harmonic intervals sound together.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 72,
      highlightMidis: [60, 61, 64, 67, 72],
      caption: 'Each new note creates a different distance from C.'
    },
    demo: {
      label: 'C compared with several distances',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 61, 64, 67, 72],
      stepMs: 520
    },
    exercise: {
      title: 'Small, medium, large',
      steps: [
        'Play C, then each example note.',
        'Order the gaps from smallest to largest by ear.',
        'Play a gap harmonically by sounding both notes together.'
      ]
    },
    question: 'What does an interval describe?',
    answers: ['The distance between two pitches', 'The speed of a song', 'The loudness of a note'],
    correct: 0,
    explanation: 'An interval describes the pitch distance between two notes.',
    challenge: {
      title: 'Interval detective',
      prompt: 'Play two notes in secret—on the keyboard above or with a partner—and decide whether the gap is small, medium, or an octave.',
      steps: ['Play the first note.', 'Play the second note.', 'Name the size of the gap before looking.']
    }
  },
  {
    id: 'triads',
    level: 'Intermediate',
    moduleId: 'fundamentals-chords-movement',
    title: 'Build your first triad',
    duration: '6 min',
    summary: 'See how three notes combine to create a basic chord.',
    idea:
      'A triad is a chord made from three different note names: a root, a third and a fifth. The distances between these notes determine whether the triad is major, minor, diminished or augmented.',
    keyPoints: [
      'A triad has three notes.',
      'The notes are root, third and fifth.',
      'The third defines much of the chord’s major or minor character.'
    ],
    visual: {
      type: 'piano-chord',
      root: 0,
      intervals: [0, 4, 7],
      caption: 'C major triad: C, E and G.'
    },
    demo: {
      label: 'C major triad together',
      instrument: 'piano',
      kind: 'chords',
      chords: [[60, 64, 67]],
      stepMs: 1200
    },
    exercise: {
      title: 'Root, third, fifth',
      steps: [
        'Play C, E and G one at a time.',
        'Play all three together.',
        'Move the same pattern to F: F, A and C.'
      ]
    },
    question: 'How many different notes are in a basic triad?',
    answers: ['Two', 'Three', 'Four'],
    correct: 1,
    explanation: 'A triad contains three notes: root, third and fifth.',
    challenge: {
      title: 'Triad builder',
      prompt: 'Build a G major triad by ear: find the root, then add the third and fifth.',
      steps: ['Start on G.', 'Add B and D.', 'Play the three notes together and check against the keyboard.']
    }
  },
  {
    id: 'major-minor',
    level: 'Intermediate',
    moduleId: 'fundamentals-chords-movement',
    title: 'Major and minor chords',
    duration: '6 min',
    summary: 'Train your ear to notice the difference between major and minor.',
    idea:
      'A major triad has a major third above its root and a perfect fifth. A minor triad has a minor third above its root and the same perfect fifth. That middle note changes the chord character.',
    keyPoints: [
      'Major and minor can share the same root and fifth.',
      'The third is the note that changes.',
      'E to E-flat turns C major into C minor.'
    ],
    visual: {
      type: 'piano-chord',
      root: 0,
      intervals: [0, 4, 7],
      caption: 'Start with C major. The demo lowers E to E-flat for C minor.'
    },
    demo: {
      label: 'C major, then C minor',
      instrument: 'piano',
      kind: 'chords',
      chords: [
        [60, 64, 67],
        [60, 63, 67]
      ],
      stepMs: 1100
    },
    exercise: {
      title: 'Change only the middle note',
      steps: [
        'Play C major.',
        'Lower the middle note by one semitone.',
        'Hear the chord become C minor while C and G stay the same.'
      ]
    },
    question: 'Which note changes when C major becomes C minor?',
    answers: ['C', 'E becomes E-flat', 'G becomes G-flat'],
    correct: 1,
    explanation: 'The third is lowered by one semitone: E becomes E-flat.',
    challenge: {
      title: 'Friendly or reflective?',
      prompt: 'Build D major and D minor. Play both and describe the mood change in one sentence.',
      steps: ['Build D major: D, F#, A.', 'Lower F# to F for D minor.', 'Play both chords back to back.']
    }
  },
  {
    id: 'progressions',
    level: 'Intermediate',
    moduleId: 'fundamentals-chords-movement',
    title: 'How chord progressions work',
    duration: '6 min',
    summary: 'Understand how chords move and create a sense of direction.',
    idea:
      'A chord progression is a sequence of chords. Some chords feel settled, while others create movement or tension. A progression gives a song harmonic direction and supports its melody.',
    keyPoints: [
      'A progression is a sequence of chords.',
      'Some chords create rest; others create pull.',
      'Returning to the first chord often feels like coming home.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 72,
      highlightMidis: [60, 64, 65, 67, 69, 71, 72],
      caption: 'Chord tones used by C, F and G in this progression.'
    },
    demo: {
      label: 'C – F – G – C progression',
      instrument: 'piano',
      kind: 'chords',
      chords: [
        [60, 64, 67],
        [65, 69, 72],
        [67, 71, 74],
        [60, 64, 67]
      ],
      stepMs: 950
    },
    exercise: {
      title: 'Trace the pull',
      steps: [
        'Play C, F, G, C slowly.',
        'Tap the beat while the chords change.',
        'Notice whether the final C feels like a return home.'
      ]
    },
    question: 'What is a chord progression?',
    answers: ['A sequence of chords', 'A single sustained note', 'A type of drum pattern'],
    correct: 0,
    explanation: 'A chord progression is a sequence of chords arranged to support a piece of music.',
    challenge: {
      title: 'Swap the ending',
      prompt: 'Play C–F–G–C, then try C–F–Am–G. Which ending creates more pull back to C?',
      steps: ['Play the first progression.', 'Play the second progression.', 'Loop back to C after each and compare the pull.']
    }
  },
  {
    id: 'keys',
    level: 'Advanced',
    moduleId: 'fundamentals-keys-transposition',
    title: 'What does musical key mean?',
    duration: '6 min',
    summary: 'Connect scales, home notes and the feeling of resolution.',
    idea:
      'A song’s key describes its tonal centre and the scale or collection of notes that forms its main harmonic language. The tonic is the home note. Melodies and chords often move away from and return towards it.',
    keyPoints: [
      'Key is about a home note, called the tonic.',
      'Notes can belong to a collection while feeling centred differently.',
      'Resolution is the feeling of returning home.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 57,
      endMidi: 72,
      highlightMidis: [57, 60, 62, 64, 65, 67, 69, 72],
      caption: 'The same white-key collection can centre on C or A.'
    },
    demo: {
      label: 'Resolve first on C, then on A',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 62, 64, 67, 65, 64, 62, 60, 60, 62, 64, 67, 65, 64, 62, 57],
      stepMs: 360
    },
    exercise: {
      title: 'Find the resting feeling',
      steps: [
        'Play the phrase ending on C and pause.',
        'Play the phrase ending on A and pause.',
        'Decide which final note sounds like home in each version.'
      ]
    },
    question: 'What is the tonic?',
    answers: ['The home note of a key', 'The loudest note', 'The first note played by any instrument'],
    correct: 0,
    explanation: 'The tonic is the central or home note that gives a key its sense of resolution.',
    challenge: {
      title: 'Test a familiar song',
      prompt: 'Hum a familiar song and find the note it feels finished on. That note is a clue to its key.',
      steps: ['Hum the song to its natural pause.', 'Find the final pitch on a keyboard.', 'Name that pitch as the likely tonic.']
    }
  },
  {
    id: 'transpose',
    level: 'Advanced',
    moduleId: 'fundamentals-keys-transposition',
    title: 'Transposing a song',
    duration: '5 min',
    summary: 'Learn what it means to move a song into another key.',
    idea:
      'Transposition means moving a piece of music to a different key. The intervals between notes stay the same, but every note moves by the same distance. Singers often transpose songs to find a comfortable vocal range.',
    keyPoints: [
      'Transposing moves every note by the same amount.',
      'The melody shape stays the same.',
      'Singers use it to find a comfortable range.'
    ],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 69,
      highlightMidis: [60, 62, 64, 66, 67, 69],
      caption: 'The D-major version starts two semitones above the C-major version.'
    },
    demo: {
      label: 'Phrase in C, then the same phrase in D',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 62, 64, 67, 62, 64, 66, 69],
      stepMs: 460
    },
    exercise: {
      title: 'Shift the shape',
      steps: [
        'Play the C phrase.',
        'Move every note up two semitones.',
        'Check that the gaps between notes did not change.'
      ]
    },
    question: 'When a melody is transposed, what stays the same?',
    answers: ['The exact note names', 'The intervals between notes', 'The original key'],
    correct: 1,
    explanation:
      'Transposition preserves the relationships between notes while moving the whole piece to a new pitch level.',
    challenge: {
      title: 'Comfortable key hunt',
      prompt: 'Sing a short phrase, then transpose it up and down by small steps until you find the most comfortable version.',
      steps: ['Sing the phrase in its original pitch.', 'Move it up two semitones.', 'Move it down two semitones and choose the most comfortable.']
    }
  }
]
