export const PREFERENCES_STORAGE_KEY = 'singlab-preferences'

export const DEFAULT_PREFERENCES = Object.freeze({
  theme: 'dark',
  accent: 'lime',
  fontSize: 'normal',
  spacing: 'normal',
  inputVolume: 80,
  playbackVolume: 80,
  microphoneDeviceId: '',
  notifications: true,
  announcements: false
})

export const VALID_PREFERENCE_OPTIONS = Object.freeze({
  theme: Object.freeze(['dark', 'light', 'system']),
  accent: Object.freeze(['lime', 'blue', 'violet', 'amber']),
  fontSize: Object.freeze(['small', 'normal', 'large']),
  spacing: Object.freeze(['compact', 'normal', 'comfortable'])
})

export const PREFERENCES_CHANGED_EVENT = 'singlab:preferences-changed'

function getStorage() {
  try {
    return globalThis.localStorage || null
  } catch {
    return null
  }
}

function normalizeVolume(value, fallback) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return fallback
  }

  return Math.min(100, Math.max(0, Math.round(number)))
}

export function normalizePreferences(preferences = {}) {
  const source =
    preferences && typeof preferences === 'object' && !Array.isArray(preferences)
      ? preferences
      : {}
  const normalized = { ...DEFAULT_PREFERENCES }

  for (const [key, options] of Object.entries(VALID_PREFERENCE_OPTIONS)) {
    if (options.includes(source[key])) {
      normalized[key] = source[key]
    }
  }

  normalized.inputVolume = normalizeVolume(
    source.inputVolume,
    DEFAULT_PREFERENCES.inputVolume
  )
  normalized.playbackVolume = normalizeVolume(
    source.playbackVolume,
    DEFAULT_PREFERENCES.playbackVolume
  )
  normalized.microphoneDeviceId =
    typeof source.microphoneDeviceId === 'string'
      ? source.microphoneDeviceId
      : DEFAULT_PREFERENCES.microphoneDeviceId
  normalized.notifications =
    typeof source.notifications === 'boolean'
      ? source.notifications
      : DEFAULT_PREFERENCES.notifications
  normalized.announcements =
    typeof source.announcements === 'boolean'
      ? source.announcements
      : DEFAULT_PREFERENCES.announcements

  return normalized
}

export function readPreferences() {
  try {
    const storage = getStorage()
    const saved = storage?.getItem(PREFERENCES_STORAGE_KEY)

    if (!saved) {
      return { ...DEFAULT_PREFERENCES }
    }

    return normalizePreferences(JSON.parse(saved))
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function savePreferences(preferences) {
  try {
    const storage = getStorage()

    if (!storage) {
      return false
    }

    const normalized = normalizePreferences(preferences)
    storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(normalized))

    // Let the already-mounted app (instruments, media elements, other
    // tabs' playback paths) react immediately, without a page reload.
    try {
      globalThis.window?.dispatchEvent(
        new globalThis.CustomEvent(PREFERENCES_CHANGED_EVENT, {
          detail: normalized
        })
      )
    } catch {
      // Event dispatch is a progressive enhancement; storage still saved.
    }

    return true
  } catch {
    return false
  }
}

export function updatePreferences(updates) {
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    return readPreferences()
  }

  const normalized = normalizePreferences({
    ...readPreferences(),
    ...updates
  })

  savePreferences(normalized)
  return normalized
}

export function getPlaybackVolume(preferences = readPreferences()) {
  return normalizePreferences(preferences).playbackVolume / 100
}

export function resolveActiveTheme(theme, prefersDark = false) {
  const normalized = normalizePreferences({ theme })

  if (normalized.theme === 'system') {
    return prefersDark ? 'dark' : 'light'
  }

  return normalized.theme
}

export function applyPreferencesToDocument(
  preferences = readPreferences(),
  root = globalThis.document?.documentElement
) {
  const normalized = normalizePreferences(preferences)

  if (!root || typeof root !== 'object') {
    return normalized
  }

  if (!root.dataset || typeof root.dataset !== 'object') {
    root.dataset = {}
  }

  let prefersDark = false

  try {
    const matchMedia =
      root.ownerDocument?.defaultView?.matchMedia ||
      globalThis.matchMedia ||
      globalThis.window?.matchMedia

    if (typeof matchMedia === 'function') {
      prefersDark = Boolean(
        matchMedia.call(
          root.ownerDocument?.defaultView || globalThis,
          '(prefers-color-scheme: dark)'
        )?.matches
      )
    }
  } catch {
    prefersDark = false
  }

  root.dataset.theme = resolveActiveTheme(normalized.theme, prefersDark)
  root.dataset.accent = normalized.accent
  root.dataset.fontSize = normalized.fontSize
  root.dataset.spacing = normalized.spacing

  return normalized
}

export function assertMicrophoneSupport() {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    const error = new Error('Microphone access requires a secure (HTTPS) connection.')
    error.name = 'SecurityError'
    throw error
  }

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    const error = new Error(
      'Microphone access is unavailable in this browser or context.'
    )
    error.name = 'NotSupportedError'
    throw error
  }
}

export async function requestMicrophoneStream(constraints) {
  try {
    return await navigator.mediaDevices.getUserMedia(constraints)
  } catch (error) {
    // Retry only device/constraint failures, never permission denials.
    if (
      error?.name === 'OverconstrainedError' ||
      error?.name === 'NotReadableError'
    ) {
      return navigator.mediaDevices.getUserMedia({ audio: true })
    }

    throw error
  }
}

export function getMicrophoneErrorMessage(error, fallback) {
  switch (error?.name) {
    case 'NotAllowedError':
      return 'Microphone permission was denied or blocked by browser, site, or embedding settings. Allow microphone access for this site and try again.'
    case 'SecurityError':
      return 'Microphone access requires a secure (HTTPS) connection. If you are using an embedded preview, open SingLab directly over HTTPS and try again.'
    case 'NotFoundError':
      return 'No microphone was found. Connect a microphone and try again.'
    case 'NotReadableError':
      return 'The microphone could not be read. It may be in use by another app or unavailable at the operating-system level. Close other apps using it and try again.'
    case 'OverconstrainedError':
      return 'The selected microphone or audio constraints are unavailable. Choose another microphone in Settings or use the default microphone.'
    case 'NotSupportedError':
      return 'Microphone access is not supported in this browser or context.'
    case 'AbortError':
      return 'The microphone request was interrupted. Please try again.'
    default:
      return error?.message || fallback
  }
}

/**
 * Apply the saved microphone input volume where the browser and device
 * actually expose it. Returns whether a volume capability was present and
 * whether applying it succeeded, so callers can be honest when the web
 * platform cannot control hardware input gain.
 */
export async function applyMicrophoneInputVolume(stream) {
  const result = { supported: false, applied: false, trackCount: 0 }

  if (!stream || typeof stream.getAudioTracks !== 'function') {
    return result
  }

  let audioTracks = []

  try {
    audioTracks = stream.getAudioTracks() || []
  } catch {
    return result
  }

  result.trackCount = audioTracks.length
  const volume = readPreferences().inputVolume / 100

  await Promise.all(
    audioTracks.map(async track => {
      try {
        if (typeof track.getCapabilities !== 'function') {
          return
        }

        const capabilities = track.getCapabilities()

        if (capabilities && 'volume' in capabilities) {
          result.supported = true

          if (typeof track.applyConstraints === 'function') {
            await track.applyConstraints({ volume })
            result.applied = true
          }
        }
      } catch {
        // Some browsers expose the capability but reject applying it, and
        // others do not support microphone volume constraints at all.
        // `supported` remains true only when the capability was seen.
      }
    })
  )

  return result
}
