export function clampBpm(value) {
  return Math.min(240, Math.max(30, Number(value) || 100))
}

export const TIME_SIGNATURES = [
  { id: '2-4', label: '2/4', beats: 2, beatUnit: 4 },
  { id: '3-4', label: '3/4', beats: 3, beatUnit: 4 },
  { id: '4-4', label: '4/4', beats: 4, beatUnit: 4 },
  { id: '5-4', label: '5/4', beats: 5, beatUnit: 4 },
  { id: '6-8', label: '6/8', beats: 6, beatUnit: 8 },
  { id: '7-8', label: '7/8', beats: 7, beatUnit: 8 }
]

export const RHYTHM_PATTERNS = [
  { id: 'steady', name: 'Steady Pulse', beats: 4, beatUnit: 4, timeSignature: '4/4', accents: [1, 0, 0, 0] },
  { id: 'waltz', name: 'Waltz', beats: 3, beatUnit: 4, timeSignature: '3/4', accents: [1, 0, 0] },
  { id: 'march', name: 'March', beats: 4, beatUnit: 4, timeSignature: '4/4', accents: [1, 0, 1, 0] },
  { id: 'six-eight', name: '6/8 Flow', beats: 6, beatUnit: 8, timeSignature: '6/8', accents: [1, 0, 0, 1, 0, 0] }
]