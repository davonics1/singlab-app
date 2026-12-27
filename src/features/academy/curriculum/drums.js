// Drums Academy lessons. Rhythm visuals use step grids and a playable
// kit map—no printed percussion symbols.

const steps16 = (...steps) =>
  Array.from({ length: 16 }, (_, index) => (steps.includes(index) ? 1 : 0))

export const drumsLessons = [
  {
    id: 'drums-kit-map',
    level: 'Beginner',
    moduleId: 'drums-kit-posture',
    title: 'Meet the kit: kick, snare, hats and cymbals',
    duration: '6 min',
    summary: 'Learn what each major drum and cymbal contributes to the sound.',
    idea:
      'The kick gives low pulse, the snare cuts through the middle, hi-hats mark time, toms add melodic movement and cymbals create shimmer and accents. Knowing each voice helps you choose the right sound for each beat.',
    keyPoints: ['Kick anchors the low end.', 'Snare and hats carry the groove.', 'Toms and cymbals add colour and accents.'],
    visual: {
      type: 'drum-kit',
      highlights: ['kick', 'snare', 'closedHat', 'openHat', 'highTom', 'midTom', 'floorTom', 'crash', 'ride'],
      caption: 'Tap each pad to hear its role in the kit.'
    },
    demo: {
      label: 'Kit voices one at a time',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 80,
      steps: 16,
      events: [
        { step: 0, padId: 'kick' },
        { step: 2, padId: 'snare' },
        { step: 4, padId: 'closedHat' },
        { step: 6, padId: 'highTom' },
        { step: 8, padId: 'midTom' },
        { step: 10, padId: 'floorTom' },
        { step: 12, padId: 'crash' },
        { step: 14, padId: 'ride' }
      ]
    },
    exercise: {
      title: 'Name the voice',
      steps: ['Tap the kick and describe it in one word.', 'Tap the snare and hi-hat.', 'Tap a tom and a cymbal and compare their decay.']
    },
    question: 'Which drum usually provides the low pulse on beats 1 and 3?',
    answers: ['Mid tom', 'Kick drum', 'Ride cymbal'],
    correct: 1,
    explanation: 'The kick drum provides the low pulse and foundation.',
    challenge: {
      title: 'Voice-by-voice tour',
      prompt: 'Play each pad once in a slow circle around the kit and name its role before moving on.',
      steps: ['Start with kick and snare.', 'Add hats and toms.', 'Finish with crash and ride.']
    }
  },
  {
    id: 'drums-grip-posture',
    level: 'Beginner',
    moduleId: 'drums-kit-posture',
    title: 'Sitting, grip and relaxed strokes',
    duration: '6 min',
    summary: 'Set up comfortably so your strokes rebound instead of forcing sound.',
    idea:
      'A stable seat, loose fingers and wrist-led strokes let sticks rebound naturally. Tension makes playing louder effortful and less controlled. Comfort is a drumming technique, not a luxury.',
    keyPoints: ['Sit balanced with feet grounded.', 'Hold sticks loosely with fingers wrapped.', 'Let the stick rebound from the head.'],
    visual: {
      type: 'drum-kit',
      highlights: ['snare', 'closedHat', 'kick'],
      caption: 'Core playing area for the first relaxed stroke exercises.'
    },
    demo: {
      label: 'Relaxed snare taps with space between strokes',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 76,
      steps: 16,
      events: [
        { step: 0, padId: 'snare', velocity: 0.55 },
        { step: 4, padId: 'snare', velocity: 0.55 },
        { step: 8, padId: 'snare', velocity: 0.65 },
        { step: 12, padId: 'snare', velocity: 0.55 }
      ]
    },
    exercise: {
      title: 'Rebound taps',
      steps: ['Tap the snare four times at equal volume.', 'Let the stick bounce after each tap.', 'Shake out your hands and repeat.']
    },
    question: 'What should happen after a relaxed drum stroke?',
    answers: ['The stick presses into the head', 'The stick rebounds naturally', 'The wrist locks'],
    correct: 1,
    explanation: 'A natural rebound comes from a loose grip and wrist-led motion.',
    challenge: {
      title: 'One-minute comfort check',
      prompt: 'Play slow snare taps for one minute. Stop and reset posture whenever shoulders rise toward your ears.',
      steps: ['Settle the seat and grip.', 'Play slow taps.', 'Reset before tension builds.']
    }
  },
  {
    id: 'drums-four-beat',
    level: 'Beginner',
    moduleId: 'drums-first-beats',
    title: 'Kick pulse and counting four beats',
    duration: '7 min',
    summary: 'Lock the foot to the beat while hats mark simple subdivisions.',
    idea:
      'Many grooves begin with a steady kick pulse under hi-hat timekeeping. Counting “1 and 2 and 3 and 4 and” gives each sixteenth-step a place in the bar.',
    keyPoints: ['Kick gives the main pulse.', 'Hi-hat can mark eighth notes.', 'Counting stabilises both hands and feet.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Kick on each beat, closed hi-hat on eighth notes.',
      rows: [
        { id: 'kick', label: 'Kick', padId: 'kick', steps: steps16(0, 4, 8, 12) },
        { id: 'hat', label: 'Hat', padId: 'closedHat', steps: steps16(0, 2, 4, 6, 8, 10, 12, 14) }
      ]
    },
    demo: {
      label: 'Kick pulse with eighth-note hats',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 92,
      steps: 16,
      events: [
        ...[0, 4, 8, 12].map(step => ({ step, padId: 'kick', velocity: 0.85 })),
        ...[0, 2, 4, 6, 8, 10, 12, 14].map(step => ({ step, padId: 'closedHat', velocity: 0.55 }))
      ]
    },
    exercise: {
      title: 'Foot first',
      steps: ['Play kick on beats 1-2-3-4.', 'Add closed hat on offbeats.', 'Count “1 and 2 and 3 and 4 and” aloud.']
    },
    question: 'In a 16-step bar, where does beat 3 fall?',
    answers: ['Step 4', 'Step 8', 'Step 12'],
    correct: 1,
    explanation: 'Each beat contains four sixteenth steps, so beat 3 begins at step 8.',
    challenge: {
      title: 'Steady-foot loop',
      prompt: 'Repeat the kick-and-hat pattern for eight bars. Slow down until the foot feels effortless.',
      steps: ['Play two bars slowly.', 'Add the hat pattern.', 'Continue for eight bars.']
    }
  },
  {
    id: 'drums-backbeat',
    level: 'Beginner',
    moduleId: 'drums-first-beats',
    title: 'Kick, snare and hi-hat foundation beat',
    duration: '7 min',
    summary: 'Combine the feet and hands into the classic backbeat groove.',
    idea:
      'A foundation rock beat places snare hits on beats 2 and 4—the backbeat—while kick and hi-hat support the pulse. The snare’s placement gives the groove its familiar lift.',
    keyPoints: ['Snare lands on beats 2 and 4.', 'Kick supports beats 1 and 3.', 'Hi-hat keeps time between accents.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Foundation beat: snare steps 4 and 12 are beats 2 and 4.',
      rows: [
        { id: 'kick', label: 'Kick', padId: 'kick', steps: steps16(0, 8) },
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(4, 12) },
        { id: 'hat', label: 'Hat', padId: 'closedHat', steps: steps16(0, 2, 4, 6, 8, 10, 12, 14) }
      ]
    },
    demo: {
      label: 'Foundation backbeat groove',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 96,
      steps: 16,
      events: [
        { step: 0, padId: 'kick', velocity: 0.85 },
        { step: 8, padId: 'kick', velocity: 0.85 },
        { step: 4, padId: 'snare', velocity: 0.9 },
        { step: 12, padId: 'snare', velocity: 0.95 },
        ...[0, 2, 4, 6, 8, 10, 12, 14].map(step => ({ step, padId: 'closedHat', velocity: 0.5 }))
      ]
    },
    exercise: {
      title: 'Build limb by limb',
      steps: ['Play kick and hat only.', 'Add snare on beats 2 and 4.', 'Combine all three parts slowly.']
    },
    question: 'Where does the snare backbeat fall in a four-beat bar?',
    answers: ['Beats 1 and 3', 'Beats 2 and 4', 'Only beat 4'],
    correct: 1,
    explanation: 'The backbeat places snare accents on beats 2 and 4.',
    challenge: {
      title: 'Eight-bar foundation',
      prompt: 'Play the foundation beat for eight bars. Keep the snare accents clear without making the hats loud.',
      steps: ['Loop two bars slowly.', 'Raise the tempo gradually.', 'Keep the balance consistent.']
    }
  },
  {
    id: 'drums-hat-variations',
    level: 'Intermediate',
    moduleId: 'drums-groove-control',
    title: 'Hi-hat patterns and open/closed sounds',
    duration: '7 min',
    summary: 'Vary closed and open hi-hat sounds to change the energy of a groove.',
    idea:
      'Closed hi-hat gives a short tick; opening the hats creates a longer wash. Opening briefly near the end of a bar can signal lift without changing the underlying groove.',
    keyPoints: ['Closed hat is short and precise.', 'Open hat rings longer.', 'Placement determines whether the lift feels musical.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Closed hats with one open lift near the end of the bar.',
      rows: [
        { id: 'closed', label: 'Closed', padId: 'closedHat', steps: steps16(0, 2, 4, 6, 8, 10, 12) },
        { id: 'open', label: 'Open', padId: 'openHat', steps: steps16(14) },
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(4, 12) }
      ]
    },
    demo: {
      label: 'Closed-hat groove lifted by an open hat',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 100,
      steps: 16,
      events: [
        { step: 0, padId: 'kick', velocity: 0.85 },
        { step: 4, padId: 'snare', velocity: 0.9 },
        { step: 8, padId: 'kick', velocity: 0.8 },
        { step: 12, padId: 'snare', velocity: 0.9 },
        ...[0, 2, 4, 6, 8, 10, 12].map(step => ({ step, padId: 'closedHat', velocity: 0.5 })),
        { step: 14, padId: 'openHat', velocity: 0.65 }
      ]
    },
    exercise: {
      title: 'Open-hat placement',
      steps: ['Play the closed-hat groove.', 'Open the hat on the last eighth note.', 'Close it cleanly on beat 1 of the next bar.']
    },
    question: 'How does an open hi-hat differ from a closed hi-hat?',
    answers: ['It rings longer', 'It sounds lower', 'It replaces the kick'],
    correct: 0,
    explanation: 'Opening the hi-hat lets the cymbals ring longer than a closed stroke.',
    challenge: {
      title: 'Lift without clutter',
      prompt: 'Play eight bars of groove. Use an open hat once every two bars and keep the snare backbeat unchanged.',
      steps: ['Loop the groove.', 'Add an open hat at a chosen lift point.', 'Return to closed hats immediately.']
    }
  },
  {
    id: 'drums-fills',
    level: 'Intermediate',
    moduleId: 'drums-groove-control',
    title: 'Simple fills that lead back to beat 1',
    duration: '8 min',
    summary: 'Use toms and snare in the last beats to set up the next bar.',
    idea:
      'A fill is a short departure from the groove that creates anticipation. The most useful beginner fills happen in the final beat and resolve cleanly into beat 1.',
    keyPoints: ['Fills create anticipation.', 'The last beat is a natural setup.', 'Resolving to beat 1 keeps the band together.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Snare-to-tom fill across the final beat.',
      rows: [
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(4, 12, 13) },
        { id: 'high', label: 'High tom', padId: 'highTom', steps: steps16(14) },
        { id: 'floor', label: 'Floor tom', padId: 'floorTom', steps: steps16(15) },
        { id: 'kick', label: 'Kick', padId: 'kick', steps: steps16(0, 8) }
      ]
    },
    demo: {
      label: 'Groove with a snare-to-toms fill',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 94,
      steps: 16,
      events: [
        { step: 0, padId: 'kick', velocity: 0.85 },
        { step: 4, padId: 'snare', velocity: 0.9 },
        { step: 8, padId: 'kick', velocity: 0.85 },
        { step: 12, padId: 'snare', velocity: 0.85 },
        { step: 13, padId: 'snare', velocity: 0.7 },
        { step: 14, padId: 'highTom', velocity: 0.8 },
        { step: 15, padId: 'floorTom', velocity: 0.9 }
      ]
    },
    exercise: {
      title: 'Fill, count, land',
      steps: ['Play the groove for three bars.', 'Add snare–high tom–floor tom in bar 4.', 'Land the kick on the next beat 1.']
    },
    question: 'Where do beginner fills most naturally lead?',
    answers: ['Into a rest', 'Back to beat 1', 'Away from the tempo'],
    correct: 1,
    explanation: 'A fill builds anticipation and resolves into the next bar’s beat 1.',
    challenge: {
      title: 'Four-bar fill cycle',
      prompt: 'Play three groove bars and one fill bar, repeating for one minute without rushing the fill.',
      steps: ['Loop the groove.', 'Add the fill in bar 4.', 'Keep the tempo through the tom hits.']
    }
  },
  {
    id: 'drums-dynamics',
    level: 'Intermediate',
    moduleId: 'drums-dynamics-independence',
    title: 'Soft, medium and loud strokes',
    duration: '7 min',
    summary: 'Control volume deliberately so accents and ghost notes have purpose.',
    idea:
      'Dynamics are volume choices. Ghost notes are quiet snare strokes between loud backbeats. Deliberate soft, medium and loud strokes make grooves expressive rather than flat.',
    keyPoints: ['Ghost notes are quiet snare strokes.', 'Backbeats should stand out.', 'Dynamic contrast creates expression.'],
    visual: {
      type: 'drum-kit',
      highlights: ['snare', 'closedHat', 'kick'],
      caption: 'Use the snare pad at different speeds or pressures to hear dynamic layers.'
    },
    demo: {
      label: 'Loud backbeats with quiet ghost notes',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 92,
      steps: 16,
      events: [
        { step: 0, padId: 'kick', velocity: 0.85 },
        { step: 4, padId: 'snare', velocity: 0.95 },
        { step: 7, padId: 'snare', velocity: 0.28 },
        { step: 8, padId: 'kick', velocity: 0.8 },
        { step: 12, padId: 'snare', velocity: 0.95 },
        { step: 15, padId: 'snare', velocity: 0.35 },
        ...[0, 2, 4, 6, 8, 10, 12, 14].map(step => ({ step, padId: 'closedHat', velocity: 0.5 }))
      ]
    },
    exercise: {
      title: 'Three-volume snare',
      steps: ['Play eight snare taps softly.', 'Repeat them at medium volume.', 'Finish with clear loud backbeats.']
    },
    question: 'What is a ghost note?',
    answers: ['A loud crash', 'A quiet stroke between main accents', 'A missed beat'],
    correct: 1,
    explanation: 'Ghost notes are low-volume strokes that add texture between accents.',
    challenge: {
      title: 'Dynamic groove shaping',
      prompt: 'Play the backbeat for eight bars. Add ghost notes only in bars 5–8 and keep the backbeat unchanged.',
      steps: ['Play two bars plainly.', 'Add quiet ghost notes.', 'Compare the groove’s movement.']
    }
  },
  {
    id: 'drums-independence',
    level: 'Intermediate',
    moduleId: 'drums-dynamics-independence',
    title: 'Hands and feet independence',
    duration: '8 min',
    summary: 'Keep separate patterns going in your hands and feet.',
    idea:
      'Independence means limbs can follow different patterns without tangling. Start with one pattern per limb, repeat until automatic, then combine slowly. Counting aloud protects the tempo.',
    keyPoints: ['Practise one limb pattern at a time.', 'Combine patterns slowly.', 'Counting aloud keeps independence musical.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Separate kick, hat and snare responsibilities.',
      rows: [
        { id: 'hat', label: 'Hat hand', padId: 'closedHat', steps: steps16(0, 2, 4, 6, 8, 10, 12, 14) },
        { id: 'snare', label: 'Snare hand', padId: 'snare', steps: steps16(4, 12) },
        { id: 'kick', label: 'Kick foot', padId: 'kick', steps: steps16(0, 6, 8, 14) }
      ]
    },
    demo: {
      label: 'Independent kick pattern under hands',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 88,
      steps: 16,
      events: [
        ...[0, 2, 4, 6, 8, 10, 12, 14].map(step => ({ step, padId: 'closedHat', velocity: 0.5 })),
        { step: 4, padId: 'snare', velocity: 0.9 },
        { step: 12, padId: 'snare', velocity: 0.95 },
        ...[0, 6, 8, 14].map(step => ({ step, padId: 'kick', velocity: 0.85 }))
      ]
    },
    exercise: {
      title: 'Two-limb starter',
      steps: ['Play hats and kick alone.', 'Add snare backbeats.', 'Count aloud while combining.']
    },
    question: 'What is the safest way to build independence?',
    answers: ['Combine everything at full speed', 'Practise patterns separately, then combine slowly', 'Avoid counting'],
    correct: 1,
    explanation: 'Separate practice followed by slow combination builds reliable independence.',
    challenge: {
      title: 'Pattern stacking',
      prompt: 'Loop the independence groove for eight bars. Change only the kick pattern every two bars.',
      steps: ['Lock the hand pattern.', 'Vary the kick foot.', 'Keep the snare backbeat constant.']
    }
  },
  {
    id: 'drums-phrasing',
    level: 'Advanced',
    moduleId: 'drums-phrasing-style',
    title: 'Four-bar phrasing and variation',
    duration: '8 min',
    summary: 'Shape grooves across four bars instead of repeating one bar.',
    idea:
      'Musical drumming thinks in phrases. A groove can stay familiar for bars 1–3, vary slightly in bar 4 and return. Small changes in hats, kick or fills make repetition feel intentional.',
    keyPoints: ['Think in multi-bar phrases.', 'Vary one element at a time.', 'Return to the main groove clearly.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Final-bar variation that sets up the next phrase.',
      rows: [
        { id: 'kick', label: 'Kick', padId: 'kick', steps: steps16(0, 8, 14) },
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(4, 12) },
        { id: 'tom', label: 'Floor tom', padId: 'floorTom', steps: steps16(15) },
        { id: 'hat', label: 'Hat', padId: 'closedHat', steps: steps16(0, 2, 4, 6, 8, 10, 12, 14) }
      ]
    },
    demo: {
      label: 'Phrase groove with a final-bar lift',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 98,
      steps: 16,
      events: [
        { step: 0, padId: 'kick', velocity: 0.85 },
        { step: 8, padId: 'kick', velocity: 0.85 },
        { step: 14, padId: 'kick', velocity: 0.7 },
        { step: 4, padId: 'snare', velocity: 0.9 },
        { step: 12, padId: 'snare', velocity: 0.95 },
        { step: 15, padId: 'floorTom', velocity: 0.85 },
        ...[0, 2, 4, 6, 8, 10, 12, 14].map(step => ({ step, padId: 'closedHat', velocity: 0.5 }))
      ]
    },
    exercise: {
      title: 'Three same, one different',
      steps: ['Play the groove unchanged for three bars.', 'Add one variation in bar 4.', 'Return to bar 1 without rushing.']
    },
    question: 'What makes a four-bar drum phrase feel musical?',
    answers: ['Changing every limb every beat', 'Controlled variation and a clear return', 'Avoiding beat 1'],
    correct: 1,
    explanation: 'Phrasing balances repetition with small, purposeful variation.',
    challenge: {
      title: 'Phrase builder',
      prompt: 'Create a four-bar phrase: groove, groove, groove, fill. Repeat it eight times at a steady tempo.',
      steps: ['Lock the first three bars.', 'Add a simple fill.', 'Return cleanly to beat 1.']
    }
  },
  {
    id: 'drums-genre-grooves',
    level: 'Advanced',
    moduleId: 'drums-phrasing-style',
    title: 'Adapt one beat to different styles',
    duration: '8 min',
    summary: 'Change kick placement, hat sound and dynamics to alter groove character.',
    idea:
      'The same backbeat skeleton can feel rock, pop, funk or soul depending on kick placement, ghost notes, hat openness and velocity. Style often lives in the details around the main beat.',
    keyPoints: ['Kick placement changes feel.', 'Ghost notes add funk and soul detail.', 'Hat openness changes energy.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Syncopated kick under a steady backbeat.',
      rows: [
        { id: 'kick', label: 'Kick', padId: 'kick', steps: steps16(0, 7, 8, 10) },
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(4, 12) },
        { id: 'ghost', label: 'Ghost', padId: 'snare', steps: steps16(15) },
        { id: 'open', label: 'Open hat', padId: 'openHat', steps: steps16(14) }
      ]
    },
    demo: {
      label: 'Stylised groove with syncopated kick',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 100,
      steps: 16,
      events: [
        ...[0, 7, 8, 10].map(step => ({ step, padId: 'kick', velocity: 0.85 })),
        { step: 4, padId: 'snare', velocity: 0.92 },
        { step: 12, padId: 'snare', velocity: 0.95 },
        { step: 15, padId: 'snare', velocity: 0.3 },
        { step: 14, padId: 'openHat', velocity: 0.55 },
        ...[0, 2, 4, 6, 8, 10, 12].map(step => ({ step, padId: 'closedHat', velocity: 0.48 }))
      ]
    },
    exercise: {
      title: 'Same skeleton, new clothes',
      steps: ['Play a plain backbeat.', 'Move one kick hit off the beat.', 'Add one ghost note and one open hat.']
    },
    question: 'Which change most alters a groove’s style?',
    answers: ['Kick placement and dynamics', 'Only the drum-kit colour', 'The player’s seat height'],
    correct: 0,
    explanation: 'Style comes mainly from rhythm placement, articulation and dynamics.',
    challenge: {
      title: 'Two-style comparison',
      prompt: 'Play the same backbeat twice: once plain and once with syncopated kick, ghost notes and an open-hat lift.',
      steps: ['Play the plain version.', 'Play the stylised version.', 'Name the three details that changed.']
    }
  },
  {
    id: 'drums-fills-advanced',
    level: 'Advanced',
    moduleId: 'drums-performance',
    title: 'Linear fills and setups',
    duration: '9 min',
    summary: 'Move one sound at a time through snare and toms for clean fills.',
    idea:
      'Linear playing means one limb strikes at a time rather than several sounds together. In fills, a single descending line through snare and toms sounds clear and leaves the downbeat uncluttered.',
    keyPoints: ['Linear fills avoid stacked hits.', 'A descending order creates direction.', 'The downbeat should stay clear.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'One-voice-at-a-time fill through the final beat.',
      rows: [
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(12, 13) },
        { id: 'high', label: 'High tom', padId: 'highTom', steps: steps16(14) },
        { id: 'mid', label: 'Mid tom', padId: 'midTom', steps: steps16(15) },
        { id: 'floor', label: 'Floor tom', padId: 'floorTom', steps: steps16(0) }
      ]
    },
    demo: {
      label: 'Linear descending fill into beat 1',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 96,
      steps: 16,
      events: [
        { step: 12, padId: 'snare', velocity: 0.75 },
        { step: 13, padId: 'snare', velocity: 0.8 },
        { step: 14, padId: 'highTom', velocity: 0.85 },
        { step: 15, padId: 'midTom', velocity: 0.9 },
        { step: 0, padId: 'floorTom', velocity: 0.7 }
      ]
    },
    exercise: {
      title: 'One voice at a time',
      steps: ['Play snare eighth notes in the final beat.', 'Replace the last two with high and mid toms.', 'Resolve without adding kick on the fill hits.']
    },
    question: 'What does “linear” mean in a drum fill?',
    answers: ['All limbs strike together', 'Sounds are played one at a time', 'Only the kick plays'],
    correct: 1,
    explanation: 'Linear playing places one sound at a time instead of stacking hits.',
    challenge: {
      title: 'Setup and resolve',
      prompt: 'Play three groove bars, a one-beat linear fill, then a crash or kick accent on the next beat 1.',
      steps: ['Lock the groove.', 'Play the descending fill.', 'Land cleanly on beat 1.']
    }
  },
  {
    id: 'drums-play-along',
    level: 'Advanced',
    moduleId: 'drums-performance',
    title: 'Play-along routine and recording yourself',
    duration: '9 min',
    summary: 'Build a reliable practice routine and review your groove in My Music.',
    idea:
      'A useful practice routine warms up hands, rehearses one groove skill, plays a full phrase and records a take for review. Recording reveals timing and balance details that are hard to notice while playing.',
    keyPoints: ['Warm up before groove work.', 'Practise one skill per block.', 'Record and listen back for balance.'],
    visual: {
      type: 'rhythm-grid',
      steps: 16,
      caption: 'Complete groove for the play-along routine.',
      rows: [
        { id: 'kick', label: 'Kick', padId: 'kick', steps: steps16(0, 8, 10) },
        { id: 'snare', label: 'Snare', padId: 'snare', steps: steps16(4, 12) },
        { id: 'hat', label: 'Closed hat', padId: 'closedHat', steps: steps16(0, 2, 4, 6, 8, 10, 12, 14) },
        { id: 'crash', label: 'Crash', padId: 'crash', steps: steps16(0) }
      ]
    },
    demo: {
      label: 'Complete play-along groove',
      instrument: 'drums',
      kind: 'pattern',
      bpm: 100,
      steps: 16,
      events: [
        { step: 0, padId: 'crash', velocity: 0.75 },
        ...[0, 8, 10].map(step => ({ step, padId: 'kick', velocity: 0.85 })),
        { step: 4, padId: 'snare', velocity: 0.9 },
        { step: 12, padId: 'snare', velocity: 0.95 },
        ...[0, 2, 4, 6, 8, 10, 12, 14].map(step => ({ step, padId: 'closedHat', velocity: 0.5 }))
      ]
    },
    exercise: {
      title: 'Four-block routine',
      steps: ['Warm up with relaxed singles for two minutes.', 'Practise one groove pattern for four minutes.', 'Play a full phrase and record the final take.']
    },
    question: 'Why record a practice take?',
    answers: ['To hear balance and timing clearly', 'To avoid listening back', 'To make the kit louder automatically'],
    correct: 0,
    explanation: 'Playback reveals timing, balance and groove details that are easy to miss while playing.',
    challenge: {
      title: 'Record, review, refine',
      prompt: 'Record a two-minute play-along in My Music using the recording section in this lesson. Listen back and choose one improvement for the next take.',
      steps: ['Record the groove.', 'Listen back once for tempo stability.', 'Choose one fix and record again.']
    }
  }
]
