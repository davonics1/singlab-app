// Piano Academy lessons. Visuals use interactive keyboards rather than
// printed pitch symbols.

export const pianoLessons = [
  {
    id: 'piano-find-c',
    level: 'Beginner',
    moduleId: 'piano-keyboard-geography',
    title: 'Find C and the keyboard landmarks',
    duration: '5 min',
    summary: 'Use the groups of black keys to find C anywhere on the piano.',
    idea:
      'Every C sits immediately to the left of a group of two black keys. Once you can find C quickly, the other white-key names follow in order: D, E, F, G, A and B.',
    keyPoints: ['C is left of the two-black-key group.', 'White-key names run C-D-E-F-G-A-B.', 'The same layout repeats in every octave.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 48,
      endMidi: 72,
      highlightMidis: [48, 60, 72],
      caption: 'Highlighted C keys anchor the keyboard map.'
    },
    demo: { label: 'Hear C in three octaves', instrument: 'piano', kind: 'notes', notes: [48, 60, 72], stepMs: 620 },
    exercise: {
      title: 'Landmark hunt',
      steps: ['Find the lowest visible C and play it.', 'Find middle C and play it.', 'Move one octave at a time without looking away from the keyboard.']
    },
    question: 'Which landmark sits immediately to the right of C?',
    answers: ['A group of three black keys', 'A group of two black keys', 'The lowest key on the piano'],
    correct: 1,
    explanation: 'C is immediately to the left of a group of two black keys.',
    challenge: {
      title: 'C-to-C navigation',
      prompt: 'Place a finger on any C, then find the next C higher and lower without lifting your eyes from the keys.',
      steps: ['Start on any C.', 'Find the next C above.', 'Find the next C below and say the direction aloud.']
    }
  },
  {
    id: 'piano-black-keys',
    level: 'Beginner',
    moduleId: 'piano-keyboard-geography',
    title: 'Read the black-key groups',
    duration: '5 min',
    summary: 'Name black keys by the white keys around them.',
    idea:
      'Black keys appear in groups of two and three. The group of two sits between C and D; the group of three sits around D, E, F and G. Naming the white-key neighbours helps you name every black key.',
    keyPoints: ['Groups of two and three repeat across the keyboard.', 'A black key can be named as a sharp or flat.', 'Neighbouring white keys are the clue.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 72,
      highlightMidis: [61, 63, 66, 68, 70],
      caption: 'Black keys in the two- and three-key groups.'
    },
    demo: { label: 'Play the five black keys in one octave', instrument: 'piano', kind: 'notes', notes: [61, 63, 66, 68, 70], stepMs: 520 },
    exercise: {
      title: 'Name by neighbours',
      steps: ['Play the black key between C and D and call it C# or Db.', 'Play the middle black key in the group of three and name its neighbours.', 'Repeat for the remaining black keys.']
    },
    question: 'The black key between C and D can be called…',
    answers: ['C# or Db', 'D# or Eb', 'F# or Gb'],
    correct: 0,
    explanation: 'The black key between C and D is one semitone above C and one semitone below D.',
    challenge: {
      title: 'Black-key tour',
      prompt: 'Starting on any C, play upward through the black keys only and name each one by its neighbouring white keys.',
      steps: ['Start on C.', 'Play each black key in the octave.', 'Name each key before moving on.']
    }
  },
  {
    id: 'piano-five-finger',
    level: 'Beginner',
    moduleId: 'piano-first-patterns',
    title: 'Five-finger position and finger numbers',
    duration: '6 min',
    summary: 'Set up a relaxed hand shape and play five neighbouring notes.',
    idea:
      'Piano fingers are numbered 1 to 5, with the thumb as 1. In a five-finger position, each finger rests on its own key. The hand stays relaxed and curious rather than stretched or tense.',
    keyPoints: ['Thumb is finger 1 and little finger is finger 5.', 'One finger per key is the starting home position.', 'Relaxed hands move more accurately.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 67,
      highlightMidis: [60, 62, 64, 65, 67],
      caption: 'Right-hand C position uses C-D-E-F-G.'
    },
    demo: { label: 'C position up and down', instrument: 'piano', kind: 'notes', notes: [60, 62, 64, 65, 67, 65, 64, 62, 60], stepMs: 470 },
    exercise: {
      title: 'Assign fingers before playing',
      steps: ['Rest your right thumb on C and place fingers 2-5 on D-E-F-G.', 'Say the finger number, then the note name, for each key.', 'Lift and replace the whole hand shape without changing the notes.']
    },
    question: 'Which finger number is the thumb?',
    answers: ['1', '3', '5'],
    correct: 0,
    explanation: 'The thumb is finger 1 in standard piano finger numbering.',
    challenge: {
      title: 'Silent five-finger setup',
      prompt: 'Without playing, place both hands into a C five-finger position and point to the note belonging to each finger.',
      steps: ['Place the right hand on C-D-E-F-G.', 'Place the left hand so its thumb is on the C below.', 'Name the note under each fingertip.']
    }
  },
  {
    id: 'piano-two-hands',
    level: 'Beginner',
    moduleId: 'piano-first-patterns',
    title: 'Two hands, one steady pulse',
    duration: '6 min',
    summary: 'Coordinate both hands while counting a simple beat.',
    idea:
      'Beginner piano playing becomes easier when the hands share one pulse. Alternate hands on separate beats first, then add simple held notes underneath a melody.',
    keyPoints: ['Count aloud before adding speed.', 'Alternating hands builds coordination.', 'A steady pulse matters more than fast fingers.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 48,
      endMidi: 72,
      highlightMidis: [48, 55, 60, 64, 67],
      caption: 'Low and high C positions explored together.'
    },
    demo: { label: 'Alternating hands in C', instrument: 'piano', kind: 'notes', notes: [48, 55, 60, 64, 67, 64, 60, 55], stepMs: 500 },
    exercise: {
      title: 'Count, tap, then play',
      steps: ['Tap a steady beat and count 1-2-3-4.', 'Play one note per beat, alternating hands.', 'Slow down until the pulse stays even.']
    },
    question: 'What should stay steady while both hands learn to coordinate?',
    answers: ['The pulse', 'The volume only', 'The hand position only'],
    correct: 0,
    explanation: 'A steady pulse gives both hands a shared timing reference.',
    challenge: {
      title: 'One hand rests, one hand plays',
      prompt: 'Hold one C quietly with the left hand while the right hand plays C-D-E-F-G and back.',
      steps: ['Hold the left-hand C.', 'Play the right-hand five-note pattern.', 'Swap hands and repeat.']
    }
  },
  {
    id: 'piano-triad-shapes',
    level: 'Intermediate',
    moduleId: 'piano-chords',
    title: 'Major and minor triad hand shapes',
    duration: '7 min',
    summary: 'Build triads confidently in one hand and hear the third change the mood.',
    idea:
      'A triad hand shape is built from the root, third and fifth. In close position those notes sit within one hand span. Changing the third by one semitone changes a major triad into a minor triad.',
    keyPoints: ['Root + major third + fifth makes major.', 'Root + minor third + fifth makes minor.', 'Hand shapes should feel compact, not stretched.'],
    visual: { type: 'piano-chord', root: 0, intervals: [0, 4, 7], caption: 'C major triad shape.' },
    demo: {
      label: 'C major, F major, then C minor',
      instrument: 'piano',
      kind: 'chords',
      chords: [[60, 64, 67], [65, 69, 72], [60, 63, 67]],
      stepMs: 1150
    },
    exercise: {
      title: 'Build, compare, move',
      steps: ['Build C major in close position.', 'Lower E to E-flat for C minor.', 'Move the same major shape to F major.']
    },
    question: 'Which interval changes when a major triad becomes minor?',
    answers: ['The fifth', 'The third', 'The octave'],
    correct: 1,
    explanation: 'The third is lowered by one semitone in a minor triad.',
    challenge: {
      title: 'One-hand chord loop',
      prompt: 'Play G major, G minor, D major and D minor in one hand, pausing long enough to hear each third.',
      steps: ['Build G major.', 'Lower the third for G minor.', 'Move the pattern to D major and D minor.']
    }
  },
  {
    id: 'piano-inversions',
    level: 'Intermediate',
    moduleId: 'piano-chords',
    title: 'Chord inversions and smooth movement',
    duration: '7 min',
    summary: 'Move the lowest note of a chord to make chord changes easier.',
    idea:
      'An inversion changes which chord note is lowest. Root position has the root at the bottom. First inversion puts the third lowest, and second inversion puts the fifth lowest. Inversions let the hand travel shorter distances.',
    keyPoints: ['Root position: root at the bottom.', 'First inversion: third at the bottom.', 'Second inversion: fifth at the bottom.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 76,
      highlightMidis: [60, 64, 67, 72, 76],
      caption: 'C major tones rearranged into higher inversions.'
    },
    demo: {
      label: 'Root position, first inversion, second inversion',
      instrument: 'piano',
      kind: 'chords',
      chords: [[60, 64, 67], [64, 67, 72], [67, 72, 76]],
      stepMs: 1150
    },
    exercise: {
      title: 'Shortest-route chords',
      steps: ['Play C major in root position.', 'Slide the lowest note up to make first inversion.', 'Slide again to make second inversion, then return.']
    },
    question: 'In first inversion, which chord note is lowest?',
    answers: ['The root', 'The third', 'The fifth'],
    correct: 1,
    explanation: 'First inversion places the chord’s third in the bass.',
    challenge: {
      title: 'Smooth C to F',
      prompt: 'Move from C major to F major using the nearest inversion of F rather than jumping to root position.',
      steps: ['Play C major in root position.', 'Choose the closest F-major inversion.', 'Move with as little hand travel as possible.']
    }
  },
  {
    id: 'piano-scale-patterns',
    level: 'Intermediate',
    moduleId: 'piano-scales-arpeggios',
    title: 'One-octave scale patterns',
    duration: '7 min',
    summary: 'Play scales evenly by planning where the thumb passes under.',
    idea:
      'Scales feel smooth when the fingering is planned before speed is added. The thumb quietly passes under the fingers at a chosen point, allowing the pattern to continue without a lurch.',
    keyPoints: ['Plan the thumb-under moment in advance.', 'Keep the wrist level and the fingers curved.', 'Even rhythm matters more than speed.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 55,
      endMidi: 67,
      highlightMidis: [55, 57, 59, 60, 62, 64, 66, 67],
      caption: 'G major from G below middle C to the G above it.'
    },
    demo: { label: 'G major up and down', instrument: 'piano', kind: 'notes', notes: [55, 57, 59, 60, 62, 64, 66, 67, 66, 64, 62, 60, 59, 57, 55], stepMs: 360 },
    exercise: {
      title: 'Slow pattern, clear thumb path',
      steps: ['Play G major slowly in one hand.', 'Mark the note where the thumb passes under.', 'Repeat at one steady tempo before increasing speed.']
    },
    question: 'What makes a scale sound smooth?',
    answers: ['Playing as fast as possible', 'Planning the thumb-under change', 'Keeping fingers flat'],
    correct: 1,
    explanation: 'Planning the thumb-under moment prevents a sudden pause or lurch.',
    challenge: {
      title: 'Two-octave patience',
      prompt: 'Play C major for two octaves with both hands together, keeping every note the same length.',
      steps: ['Start both thumbs on C.', 'Play one octave slowly.', 'Continue into the second octave without rushing.']
    }
  },
  {
    id: 'piano-broken-chords',
    level: 'Intermediate',
    moduleId: 'piano-scales-arpeggios',
    title: 'Broken chords and arpeggio patterns',
    duration: '7 min',
    summary: 'Turn chord tones into flowing one-note-at-a-time patterns.',
    idea:
      'A broken chord plays chord tones separately instead of together. Patterns such as root–third–fifth–third help the hand prepare for accompaniment and make harmony easier to hear.',
    keyPoints: ['Broken chords reveal each chord tone clearly.', 'Patterns can repeat or move in one direction.', 'The thumb and little finger need a relaxed handover.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 72,
      highlightMidis: [60, 64, 67, 72],
      caption: 'C major tones used in the broken-chord pattern.'
    },
    demo: { label: 'Root–third–fifth–octave pattern', instrument: 'piano', kind: 'notes', notes: [60, 64, 67, 72, 67, 64, 60], stepMs: 420 },
    exercise: {
      title: 'Pattern before tempo',
      steps: ['Play C-E-G-C slowly.', 'Return down the same path.', 'Keep the rhythm even while saying the note names.']
    },
    question: 'What is a broken chord?',
    answers: ['Chord tones played one after another', 'A chord with a missing root', 'A chord played only by the left hand'],
    correct: 0,
    explanation: 'Broken chords separate chord tones so they are heard one at a time.',
    challenge: {
      title: 'Broken-chord loop',
      prompt: 'Loop C major, A minor and F major broken chords for four bars each at a calm tempo.',
      steps: ['Play the C pattern.', 'Move to A-C-E without stopping the pulse.', 'Finish with F-A-C and return.']
    }
  },
  {
    id: 'piano-ii-v-i',
    level: 'Advanced',
    moduleId: 'piano-harmony',
    title: 'The two–five–one turnaround',
    duration: '8 min',
    summary: 'Hear how Dm7, G7 and Cmaj7 pull a phrase back home.',
    idea:
      'In C major, Dm7 to G7 to Cmaj7 is a classic turnaround. The G7 chord creates strong pull, and resolving it to Cmaj7 gives the phrase a clear sense of arrival.',
    keyPoints: ['Dm7 sets up the movement.', 'G7 creates the strongest pull home.', 'Cmaj7 resolves the turnaround.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 50,
      endMidi: 71,
      highlightMidis: [50, 53, 57, 60, 55, 59, 62, 65, 64, 67, 71],
      caption: 'Chord tones for Dm7, G7 and Cmaj7.'
    },
    demo: {
      label: 'Dm7 – G7 – Cmaj7 turnaround',
      instrument: 'piano',
      kind: 'chords',
      chords: [[50, 53, 57, 60], [55, 59, 62, 65], [60, 64, 67, 71]],
      stepMs: 1300
    },
    exercise: {
      title: 'Hear the pull',
      steps: ['Play Dm7, G7 and Cmaj7 slowly.', 'Pause on G7 and notice the unfinished feeling.', 'Resolve to Cmaj7 and lengthen it slightly.']
    },
    question: 'Which chord creates the strongest pull back to C major?',
    answers: ['Dm7', 'G7', 'Cmaj7'],
    correct: 1,
    explanation: 'G7 is the dominant chord in C major and pulls strongly toward Cmaj7.',
    challenge: {
      title: 'Turnaround in D',
      prompt: 'Transpose the same three-chord idea to D major: Em7, A7 and Dmaj7.',
      steps: ['Play Em7.', 'Play A7.', 'Resolve to Dmaj7 and feel the arrival.']
    }
  },
  {
    id: 'piano-voicings',
    level: 'Advanced',
    moduleId: 'piano-harmony',
    title: 'Open and close voicings',
    duration: '8 min',
    summary: 'Spread or compress chord notes to change thickness and clarity.',
    idea:
      'A voicing is how chord notes are arranged between the hands. Close voicings cluster notes together; open voicings spread them across a wider range. The right choice depends on whether you want warmth, clarity or power.',
    keyPoints: ['Close voicings sound concentrated.', 'Open voicings sound wider and clearer.', 'The bass note can stay the same while upper notes move.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 48,
      endMidi: 76,
      highlightMidis: [48, 52, 55, 60, 64, 67, 76],
      caption: 'C-major tones arranged over a wider keyboard range.'
    },
    demo: {
      label: 'Close C-major voicing, then a wider voicing',
      instrument: 'piano',
      kind: 'chords',
      chords: [[60, 64, 67], [48, 55, 60, 64, 67]],
      stepMs: 1400
    },
    exercise: {
      title: 'Same chord, new spacing',
      steps: ['Play C major in close position.', 'Move one note higher to widen the voicing.', 'Keep the same lowest note and compare the sound.']
    },
    question: 'What changes between close and open voicings?',
    answers: ['The chord name', 'The spacing of the notes', 'The key of the song'],
    correct: 1,
    explanation: 'Voicing changes how chord notes are spaced; the chord identity can stay the same.',
    challenge: {
      title: 'Three ways to voice Cmaj7',
      prompt: 'Play Cmaj7 in three spacings: close, with the fifth moved up an octave, and with the root doubled between the hands.',
      steps: ['Play a close Cmaj7.', 'Move the fifth higher.', 'Duplicate the root in the other hand and compare clarity.']
    }
  },
  {
    id: 'piano-accompaniment',
    level: 'Advanced',
    moduleId: 'piano-musicality',
    title: 'Accompaniment patterns that support a melody',
    duration: '8 min',
    summary: 'Choose block, broken or gently pulsing accompaniment for a song.',
    idea:
      'Good accompaniment leaves space for the melody. Block chords give weight, broken chords create flow, and a simple repeated pattern can support a singer without competing for attention.',
    keyPoints: ['Let the melody stay in front.', 'Broken patterns create movement.', 'Repetition can feel steady and supportive.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 48,
      endMidi: 72,
      highlightMidis: [48, 52, 55, 60, 64, 67, 72],
      caption: 'Chord tones available for left- and right-hand patterns.'
    },
    demo: {
      label: 'Broken accompaniment through C, Am, F and G',
      instrument: 'piano',
      kind: 'notes',
      notes: [48, 52, 55, 60, 57, 60, 64, 69, 53, 57, 60, 65, 55, 59, 62, 67],
      stepMs: 330
    },
    exercise: {
      title: 'Pattern under a melody',
      steps: ['Play the broken pattern slowly.', 'Hum a simple melody above it.', 'Reduce the accompaniment volume until the melody sits clearly on top.']
    },
    question: 'Which accompaniment is usually easiest for a singer to follow?',
    answers: ['The busiest possible pattern', 'A clear, repeating pattern', 'Random chord changes'],
    correct: 1,
    explanation: 'A clear repeating pattern supports the melody without hiding it.',
    challenge: {
      title: 'Accompany a phrase',
      prompt: 'Accompany the progression C–Am–F–G with one broken pattern for eight bars, keeping the pulse steady.',
      steps: ['Play root–fifth–third–fifth in the left hand.', 'Add a soft right-hand chord tone on beat 1.', 'Keep the pattern unchanged for eight bars.']
    }
  },
  {
    id: 'piano-transpose',
    level: 'Advanced',
    moduleId: 'piano-musicality',
    title: 'Move patterns to new keys',
    duration: '7 min',
    summary: 'Transpose a familiar keyboard pattern without relearning the hand shape.',
    idea:
      'A pattern learned by interval shape can move intact to a new key. Transposing on piano is a practical skill for singers, songwriters and group playing.',
    keyPoints: ['Move every note by the same distance.', 'Hand shapes often stay similar.', 'The musical function stays the same.'],
    visual: {
      type: 'piano-keyboard',
      startMidi: 60,
      endMidi: 74,
      highlightMidis: [60, 62, 64, 65, 67, 69, 71, 72, 74],
      caption: 'C-major and D-major pattern tones.'
    },
    demo: {
      label: 'C-major pattern, then the same pattern in D major',
      instrument: 'piano',
      kind: 'notes',
      notes: [60, 62, 64, 67, 69, 67, 64, 62, 62, 64, 66, 69, 71, 69, 66, 64],
      stepMs: 330
    },
    exercise: {
      title: 'Same shape, new home',
      steps: ['Learn the pattern in C.', 'Move the whole hand shape up two semitones.', 'Play it in D without changing the rhythm.']
    },
    question: 'When transposing a piano pattern, what stays the same?',
    answers: ['The starting key', 'The intervals and rhythm', 'The exact note names'],
    correct: 1,
    explanation: 'Transposition moves every note by the same distance, preserving the pattern’s shape.',
    challenge: {
      title: 'Singer-friendly transpose',
      prompt: 'Play a C–G–Am–F loop, transpose it to G major, and choose the version that feels easier to sing.',
      steps: ['Play the loop in C.', 'Transpose it to G.', 'Hum along and choose the more comfortable key.']
    }
  }
]
