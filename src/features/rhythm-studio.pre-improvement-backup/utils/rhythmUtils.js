export function clampBpm(value) {
  return Math.min(240, Math.max(30, Number(value) || 100))
}

export const RHYTHM_PATTERNS = [
  { id: 'steady', name: 'Steady Pulse', beats: 4, accents: [1, 0, 0, 0] },
  { id: 'waltz', name: 'Waltz', beats: 3, accents: [1, 0, 0] },
  { id: 'march', name: 'March', beats: 4, accents: [1, 0, 1, 0] },
  { id: 'six-eight', name: '6/8 Flow', beats: 6, accents: [1, 0, 0, 1, 0, 0] }
]