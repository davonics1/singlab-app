// Music Minister Training lessons.
//
// This path is published progressively: the six-course structure lives
// in curriculum.js, and lessons are added here course by course. The
// first published lesson is the complete sample lesson for
// Understanding Music Ministry. Lesson IDs follow the same stable
// naming as the other tracks so saved completion records keep working.

export const musicMinistryLessons = [
  {
    id: 'music-ministry-what-is-music-ministry',
    level: 'Beginner',
    moduleId: 'music-ministry-understanding',
    title: 'What is music ministry?',
    duration: '10 min',
    summary:
      'Discover what a music minister does, why the church sings together, and how careful preparation helps everyone take part.',
    idea:
      "Music ministry is the work of serving a church through organised sung worship. A music minister is not simply the most skilled singer or player in the room. The work combines musical preparation, care for people and clear planning so that the whole congregation can sing together with confidence. When a church sings, people are not watching a performance; they are taking part, responding together and reminding one another of what they believe. The music minister chooses and leads songs, prepares the team, checks that keys and tempos are singable, and helps the service flow — from gathering, to singing and prayer, to teaching and response. Passages such as Psalm 100, which calls God’s people to sing with thanksgiving, are a reminder that congregational singing is part of worship itself, not entertainment added around it.",
    keyPoints: [
      'Music ministry serves the congregation; singing is participation, not a performance to watch.',
      'The music minister prepares songs, people and the flow of the service — not only their own playing or singing.',
      'A good choice is singable: a comfortable key, a steady tempo and words people can join in with.',
      'Skill matters, but preparation, reliability and care for the team matter just as much.',
      'Every song should support what the church is saying together in that moment of the service.'
    ],
    practicalExamples: [
      {
        heading: 'A Sunday gathering that everyone can join',
        text: 'The music minister chooses an opening song the church already knows and places it in a key most people can sing comfortably. The tempo is steady, the words are ready on screen in good time, and the introduction is short. Because older members and visitors can follow easily, the whole room begins together instead of a confident few carrying the song while everyone else listens.'
      },
      {
        heading: 'Rehearsal before the service',
        text: 'On Wednesday evening the minister rehearses transitions, not just songs: how the opening song flows into prayer, and how the closing song begins after the teaching. The singer who will lead is asked whether the key still feels comfortable. The drummer is asked to keep the volume low during a quiet song. Small checks like these prevent big surprises on Sunday.'
      },
      {
        heading: 'When something goes wrong',
        text: 'Halfway through a song, the minister realises the key is too high for most of the congregation. Instead of pushing through for the sake of appearance, the minister calmly invites everyone to find a comfortable note and keeps the tempo steady. The goal was never a flawless performance; it was helping people keep singing. That calm adjustment is music ministry in action.'
      }
    ],
    visual: {
      type: 'service-flow',
      caption:
        'Music has a different job at each moment of a service. The music minister plans for all of them.',
      steps: [
        {
          label: 'Gathering',
          detail:
            'People arrive, greet one another and settle. Music helps the room feel welcoming and focused.',
          musicRole: 'Opening song — familiar, welcoming and not too fast.'
        },
        {
          label: 'Singing together',
          detail:
            'The congregation sings as one body, responding and reminding one another of shared faith.',
          musicRole: 'Steady tempo, a singable key and clear leading from the front.'
        },
        {
          label: 'Prayer and Scripture',
          detail: 'Spoken prayer and Bible readings are given time and space.',
          musicRole: 'Music softens or pauses; a quiet transition leads people into listening.'
        },
        {
          label: 'Teaching and response',
          detail:
            'The teaching is heard, then a final song gives people a chance to respond together.',
          musicRole: 'A well-known closing song in a comfortable key brings the service to rest.'
        }
      ]
    },
    demo: {
      label: 'Hear a simple four-chord progression that many opening songs use',
      instrument: 'piano',
      kind: 'chords',
      chords: [
        [60, 64, 67],
        [67, 71, 74],
        [57, 60, 64],
        [65, 69, 72]
      ],
      stepMs: 1100
    },
    exercise: {
      title: 'Map a service you know',
      steps: [
        'Recall the most recent service you attended, or think of a service you have watched or listened to.',
        'Write down its order in four lines: gathering, singing, prayer or Scripture, and teaching or response.',
        'Beside each line, note whether the congregation sang, listened, or did both — and who led the music.',
        'Choose one musical moment that helped you join in, and one that was hard to join. For each, write one reason: the key, the tempo, unfamiliar words, or not enough introduction.'
      ]
    },
    question: 'What is the main goal of music ministry in a church service?',
    answers: [
      'To perform for an audience',
      'To help the whole congregation sing and worship together',
      'To show how many instruments are on stage'
    ],
    correct: 1,
    explanation:
      'Music ministry exists to serve the congregation. Preparation, song choice and leading all aim at helping everyone take part in sung worship together.',
    challenge: {
      title: 'Plan three songs for a small gathering',
      prompt:
        'Imagine you are preparing the music for a small church gathering — a home group, youth meeting or Sunday service. Choose three songs the group is likely to know, put them in a sensible order, and explain each choice in one sentence.',
      steps: [
        'Choose three familiar songs and note a comfortable key for each — test the key by singing the chorus yourself.',
        'Order them with a purpose: one to gather, one to respond together, and one to close or rest. Write one sentence explaining each choice.',
        'Share your plan with an experienced singer, musician or church leader, and ask: can everyone really sing these words in this key?',
        'Before the gathering, pray for the people who will sing, and choose one thing to watch while you lead — tempo, volume, or how quickly the words appear.'
      ]
    }
  }
]
