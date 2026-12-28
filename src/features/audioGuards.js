// Size/duration guards for client-side audio analysis (Find Your Key,
// Chord Finder). Analysis decodes the whole file into memory and runs
// pitch/chord tracking over every sample, so unbounded files can hang
// or crash low-memory devices. The limits are deliberately generous —
// typical songs/recordings are far below them — and violations produce
// actionable errors instead of a frozen page.

export const MAX_ANALYSIS_FILE_BYTES = 50 * 1024 * 1024
export const MAX_ANALYSIS_DURATION_SECONDS = 10 * 60

export function analysisFileSizeError(blob) {
  if (!blob || typeof blob.size !== 'number') return null
  if (blob.size <= MAX_ANALYSIS_FILE_BYTES) return null

  const megabytes = Math.round(blob.size / (1024 * 1024))
  return (
    `That file is ${megabytes} MB — analysis works best with recordings ` +
    'under 50 MB. Please choose a shorter or more compressed recording.'
  )
}

export function analysisDurationError(audioBuffer) {
  const duration = audioBuffer?.duration
  if (!Number.isFinite(duration) || duration <= MAX_ANALYSIS_DURATION_SECONDS) {
    return null
  }

  const minutes = Math.round(duration / 60)
  return (
    `That recording is about ${minutes} minutes long. Please trim it to ` +
    '10 minutes or less for analysis.'
  )
}
