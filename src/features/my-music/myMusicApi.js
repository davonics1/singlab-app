import { supabase } from '../../supabase'

// My Music API layer.
// - Metadata lives in the existing `saved_music_items` table (RLS: owners only).
// - File bytes live in the private Cloudflare R2 bucket `singlab`, reached only
//   through short-lived presigned URLs minted by the `my-music` Edge Function.
// - R2 credentials never exist in frontend code.

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://etshzvthawsdokvesgos.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const MAX_AUDIO_BYTES = 200 * 1024 * 1024
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024

const AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/webm',
  'audio/flac',
  'audio/x-flac',
  'audio/aac',
  'audio/opus',
  'audio/aiff',
  'audio/aif',
  'audio/x-aiff'
])

const VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v'
])

const MIME_BY_EXTENSION = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.webm': 'video/webm',
  '.flac': 'audio/flac',
  '.aac': 'audio/aac',
  '.opus': 'audio/opus',
  '.aiff': 'audio/aiff',
  '.aif': 'audio/aiff',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v'
}

export const ACCEPTED_MEDIA =
  'audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/x-wav,audio/ogg,audio/webm,' +
  'audio/flac,audio/aac,audio/opus,audio/aiff,' +
  'video/mp4,video/webm,video/quicktime,video/x-m4v,' +
  '.mp3,.m4a,.wav,.ogg,.oga,.webm,.flac,.aac,.opus,.aiff,.aif,.mp4,.mov,.m4v'

function normalizeMimeType(mimeType) {
  return String(mimeType || '').split(';')[0].trim().toLowerCase()
}

export function extensionFromFileName(fileName) {
  const match = String(fileName || '').toLowerCase().match(/(\.[a-z0-9]{1,8})$/)
  return match ? match[1] : ''
}

export function detectKind({ mimeType, fileName }) {
  const mime = normalizeMimeType(mimeType)
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'

  const extensionMime = MIME_BY_EXTENSION[extensionFromFileName(fileName)]
  if (extensionMime?.startsWith('video/')) return 'video'
  if (extensionMime?.startsWith('audio/')) return 'audio'
  return null
}

export function resolveMimeType({ mimeType, fileName }) {
  const mime = normalizeMimeType(mimeType)
  if (mime) return mime
  return MIME_BY_EXTENSION[extensionFromFileName(fileName)] || ''
}

export function validateMediaFile({ sizeBytes, mimeType, fileName, kind }) {
  const resolvedKind = kind || detectKind({ mimeType, fileName })
  const resolvedMime = resolveMimeType({ mimeType, fileName })

  if (!resolvedKind) {
    return 'Please choose a supported audio or video file.'
  }

  const allowed =
    resolvedKind === 'audio' ? AUDIO_MIME_TYPES : VIDEO_MIME_TYPES

  // A .webm blob is ambiguous by mime alone; the declared kind decides,
  // and both audio/webm and video/webm are accepted for their kind.
  if (!allowed.has(resolvedMime)) {
    return `Unsupported ${resolvedKind} file type${resolvedMime ? `: ${resolvedMime}` : ''}.`
  }

  const maxBytes = resolvedKind === 'audio' ? MAX_AUDIO_BYTES : MAX_VIDEO_BYTES
  if (!sizeBytes || sizeBytes <= 0) {
    return 'That file appears to be empty.'
  }
  if (sizeBytes > maxBytes) {
    return (
      `This ${resolvedKind} file is ${formatFileSize(sizeBytes)}, larger than the ` +
      `${Math.round(maxBytes / (1024 * 1024))} MB limit for ${resolvedKind}.`
    )
  }

  return ''
}

async function invokeMyMusic(body) {
  const {
    data: { session }
  } = await supabase.auth.getSession()

  if (!session?.access_token) {
    throw new Error('You must be signed in to use My Music.')
  }

  let response
  try {
    response = await fetch(`${SUPABASE_URL}/functions/v1/my-music`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        ...(SUPABASE_ANON_KEY ? { apikey: SUPABASE_ANON_KEY } : {}),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })
  } catch {
    throw new Error(
      'Could not reach the My Music service. Check your connection and try again.'
    )
  }

  const result = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      result.error || `My Music service failed (${response.status}). Please try again.`
    )
  }

  return result
}

function probeDurationSeconds(blob, kind) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(blob)
    const element = document.createElement(kind === 'video' ? 'video' : 'audio')
    let settled = false

    const finish = value => {
      if (settled) return
      settled = true
      URL.revokeObjectURL(url)
      resolve(value)
    }

    const timer = window.setTimeout(() => finish(null), 8000)

    element.preload = 'metadata'
    element.onloadedmetadata = () => {
      window.clearTimeout(timer)
      finish(Number.isFinite(element.duration) ? element.duration : null)
    }
    element.onerror = () => {
      window.clearTimeout(timer)
      finish(null)
    }
    element.src = url
  })
}

// How long an upload may go without any progress before it is given
// up as stalled. A total-duration timeout would kill legitimate large
// uploads on slow connections (the presigned URL itself lives 15
// minutes), so progress activity is what keeps an upload alive.
const UPLOAD_STALL_TIMEOUT_MS = 60_000

function uploadBlobWithProgress(url, blob, mimeType, onProgress, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Upload was cancelled.'))
      return
    }

    const xhr = new XMLHttpRequest()
    let settled = false
    let timedOut = false
    let lastProgressAt = Date.now()
    let stallTimer = null

    const finish = (settle, value) => {
      if (settled) return
      settled = true
      if (stallTimer) window.clearInterval(stallTimer)
      signal?.removeEventListener?.('abort', handleAbort)
      settle(value)
    }

    const handleAbort = () => {
      xhr.abort()
    }

    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', mimeType)

    xhr.upload.onprogress = event => {
      lastProgressAt = Date.now()
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        finish(resolve)
      } else {
        finish(
          reject,
          new Error(
            `Upload to storage failed (${xhr.status}). Please try again.`
          )
        )
      }
    }
    xhr.onerror = () =>
      finish(reject, new Error('Upload failed. Check your connection and try again.'))
    xhr.onabort = () =>
      finish(
        reject,
        new Error(
          timedOut
            ? 'Upload timed out. Check your connection and try again.'
            : 'Upload was cancelled.'
        )
      )

    signal?.addEventListener?.('abort', handleAbort, { once: true })

    stallTimer = window.setInterval(() => {
      if (Date.now() - lastProgressAt > UPLOAD_STALL_TIMEOUT_MS) {
        timedOut = true
        xhr.abort()
      }
    }, 5000)

    xhr.send(blob)
  })
}

function normalizeItem(row) {
  const data = row.data || {}
  return {
    ...row,
    data,
    kind: data.kind || row.item_type,
    mimeType: data.mimeType || '',
    sizeBytes: data.sizeBytes ?? null,
    durationSeconds: data.durationSeconds ?? null,
    collection: data.collection || '',
    description: data.description || '',
    notes: data.notes || '',
    source: data.source || 'upload',
    fileName: data.fileName || ''
  }
}

function describeSupabaseError(error) {
  return (
    [
      error?.message,
      error?.code ? `code ${error.code}` : '',
      error?.hint ? `hint: ${error.hint}` : '',
      error?.details ? `details: ${error.details}` : ''
    ]
      .filter(Boolean)
      .join(' | ') || 'unknown Supabase error'
  )
}

export async function listMyMusicItems({ limit = 50, offset = 0 } = {}) {
  const { data, error, count } = await supabase
    .from('saved_music_items')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    throw new Error(
      `Could not load your library: ${describeSupabaseError(error)}`
    )
  }

  const rows = data || []

  return {
    items: rows.filter(row => row.data?.r2Key).map(normalizeItem),
    // Total library rows (including any legacy rows without media,
    // which the filter above hides) and how many raw rows this page
    // covered, so callers can page by offset until fetchedRows >= total.
    total: count ?? rows.length,
    fetchedRows: rows.length
  }
}

export async function uploadToMyMusic({
  userId,
  blob,
  fileName = '',
  mimeType = '',
  kind,
  title,
  collection = '',
  description = '',
  notes = '',
  source = 'upload',
  durationSeconds,
  onProgress,
  signal
}) {
  const resolvedMime = resolveMimeType({ mimeType, fileName })
  const resolvedKind =
    kind || detectKind({ mimeType: resolvedMime, fileName })
  const validationError = validateMediaFile({
    sizeBytes: blob?.size,
    mimeType: resolvedMime,
    fileName,
    kind: resolvedKind
  })

  if (validationError) {
    throw new Error(validationError)
  }

  const resolvedDuration =
    durationSeconds ??
    (await probeDurationSeconds(blob, resolvedKind).catch(() => null))

  const { key, uploadUrl, mimeType: signedMimeType } = await invokeMyMusic({
    action: 'createUploadUrl',
    fileName,
    mimeType: resolvedMime,
    sizeBytes: blob.size,
    kind: resolvedKind
  })

  await uploadBlobWithProgress(
    uploadUrl,
    blob,
    signedMimeType || resolvedMime,
    onProgress,
    signal
  )

  const finalTitle =
    title?.trim() ||
    fileName.replace(/\.[a-z0-9]{1,8}$/i, '').trim() ||
    'Untitled'

  const { data, error } = await supabase
    .from('saved_music_items')
    .insert({
      user_id: userId,
      item_type: resolvedKind,
      title: finalTitle,
      data: {
        kind: resolvedKind,
        r2Key: key,
        mimeType: signedMimeType || resolvedMime,
        sizeBytes: blob.size,
        durationSeconds: resolvedDuration,
        collection: collection.trim(),
        description: description.trim(),
        notes: notes.trim(),
        source,
        fileName
      }
    })
    .select()
    .single()

  if (error) {
    console.error('My Music: failed to insert saved_music_items row:', error)
    // The bytes reached storage but have no library row: clean up the orphan.
    await invokeMyMusic({ action: 'deleteObject', key }).catch(() => {})
    throw new Error(
      'The file uploaded, but could not be added to your library. ' +
        `Supabase said: ${describeSupabaseError(error)}. ` +
        'The uploaded copy was cleaned up — please try again.'
    )
  }

  return normalizeItem(data)
}

export async function updateMyMusicItem(item, { title, collection, description, notes }) {
  const nextData = { ...item.data }
  if (collection !== undefined) nextData.collection = collection.trim()
  if (description !== undefined) nextData.description = description.trim()
  if (notes !== undefined) nextData.notes = notes.trim()

  const { data, error } = await supabase
    .from('saved_music_items')
    .update({
      title: title !== undefined ? title.trim() || item.title : item.title,
      data: nextData,
      updated_at: new Date().toISOString()
    })
    .eq('id', item.id)
    .select()
    .single()

  if (error) {
    throw new Error(
      `Could not save changes: ${describeSupabaseError(error)}`
    )
  }

  return normalizeItem(data)
}

export async function deleteMyMusicItem(itemId) {
  await invokeMyMusic({ action: 'deleteFile', itemId })
}

export async function getMyMusicPlaybackUrl(itemId) {
  const result = await invokeMyMusic({ action: 'getPlaybackUrl', itemId })
  return result.url
}

// Download a My Music audio item as a Blob via a fresh short-lived signed
// URL (ownership is verified server-side by the my-music Edge Function).
// Pass a signed URL already obtained (e.g. by a picker select action) to
// avoid a second round trip.
export async function downloadMyMusicAudio(item, signedUrl) {
  const url = signedUrl || (await getMyMusicPlaybackUrl(item.id))

  let response
  try {
    response = await fetch(url)
  } catch {
    throw new Error(
      `Could not download "${item.title}". Check your connection and try again.`
    )
  }

  if (!response.ok) {
    throw new Error(
      `Could not download "${item.title}" (HTTP ${response.status}). Please try again.`
    )
  }

  const blob = await response.blob()
  return blob.type
    ? blob
    : new Blob([blob], { type: item.mimeType || 'audio/webm' })
}

export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return 'Unknown size'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[unitIndex]}`
}

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return 'Unknown length'
  }
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remaining = total % 60
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
  }
  return `${minutes}:${String(remaining).padStart(2, '0')}`
}

export function formatUploadDate(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}
