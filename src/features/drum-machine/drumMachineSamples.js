// Drum Machine personal-sample assignments.
//
// Assignments are stored per SingLab user in localStorage for this first
// version. Each assignment keeps only the My Music item id plus display
// metadata — never a signed URL (those expire) and never any storage
// credentials. Playback always fetches a fresh signed URL through the
// existing authenticated My Music API (getMyMusicPlaybackUrl).

export const SAMPLE_PAD_COUNT = 8

export const SAMPLE_PAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8']

function storageKey(userId) {
  return `singlab:drum-machine:samples:${userId || 'guest'}`
}

function isValidAssignment(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.itemId === 'string' &&
    value.itemId.length > 0
  )
}

export function loadPadAssignments(userId) {
  try {
    const raw = window.localStorage.getItem(storageKey(userId))
    if (!raw) return {}

    const parsed = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') return {}

    const assignments = {}
    for (let index = 0; index < SAMPLE_PAD_COUNT; index += 1) {
      const candidate = parsed[index] ?? parsed[String(index)]
      if (isValidAssignment(candidate)) {
        assignments[index] = {
          itemId: candidate.itemId,
          title:
            typeof candidate.title === 'string' && candidate.title
              ? candidate.title
              : 'Untitled sample',
          mimeType:
            typeof candidate.mimeType === 'string' ? candidate.mimeType : '',
          durationSeconds:
            typeof candidate.durationSeconds === 'number'
              ? candidate.durationSeconds
              : null,
          sizeBytes:
            typeof candidate.sizeBytes === 'number'
              ? candidate.sizeBytes
              : null,
          collection:
            typeof candidate.collection === 'string'
              ? candidate.collection
              : ''
        }
      }
    }
    return assignments
  } catch {
    return {}
  }
}

export function savePadAssignments(userId, assignments) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(assignments))
  } catch {
    // Storage full/unavailable: assignments still work for this session.
  }
}

export function assignmentFromMyMusicItem(item) {
  return {
    itemId: item.id,
    title: item.title || 'Untitled sample',
    mimeType: item.mimeType || '',
    durationSeconds: item.durationSeconds ?? null,
    sizeBytes: item.sizeBytes ?? null,
    collection: item.collection || ''
  }
}
