const STORAGE_KEY = 'singlab-preferences'

const DEFAULT_PREFERENCES = {
  theme: 'dark',
  accent: 'lime',
  fontSize: 'normal',
  spacing: 'normal',
  inputVolume: 80,
  playbackVolume: 80,
  microphoneDeviceId: '',
  notifications: true,
  announcements: false
}

const VALID_OPTIONS = {
  theme: ['dark', 'light', 'system'],
  accent: ['lime', 'blue', 'violet', 'amber'],
  fontSize: ['small', 'normal', 'large'],
  spacing: ['compact', 'normal', 'comfortable']
}

function isValidOption(key, value) {
  return VALID_OPTIONS[key].includes(value)
}

function normalizeVolume(value, fallback) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return fallback
  }

  return Math.min(100, Math.max(0, Math.round(number)))
}

function normalizePreferences(preferences = {}) {
  const normalized = { ...DEFAULT_PREFERENCES }

  for (const key of Object.keys(VALID_OPTIONS)) {
    const value = preferences[key]

    if (isValidOption(key, value)) {
      normalized[key] = value
    }
  }

  normalized.inputVolume = normalizeVolume(
    preferences.inputVolume,
    DEFAULT_PREFERENCES.inputVolume
  )

  normalized.playbackVolume = normalizeVolume(
    preferences.playbackVolume,
    DEFAULT_PREFERENCES.playbackVolume
  )

  normalized.microphoneDeviceId =
    typeof preferences.microphoneDeviceId === 'string'
      ? preferences.microphoneDeviceId
      : DEFAULT_PREFERENCES.microphoneDeviceId

  normalized.notifications =
    typeof preferences.notifications === 'boolean'
      ? preferences.notifications
      : DEFAULT_PREFERENCES.notifications

  normalized.announcements =
    typeof preferences.announcements === 'boolean'
      ? preferences.announcements
      : DEFAULT_PREFERENCES.announcements

  return normalized
}

export function readPreferences() {
  try {
    if (typeof localStorage === 'undefined') {
      return { ...DEFAULT_PREFERENCES }
    }

    const savedPreferences = localStorage.getItem(STORAGE_KEY)

    if (!savedPreferences) {
      return { ...DEFAULT_PREFERENCES }
    }

    const parsedPreferences = JSON.parse(savedPreferences)

    if (
      !parsedPreferences ||
      typeof parsedPreferences !== 'object' ||
      Array.isArray(parsedPreferences)
    ) {
      return { ...DEFAULT_PREFERENCES }
    }

    return normalizePreferences(parsedPreferences)
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function savePreferences(preferences) {
  try {
    if (typeof localStorage === 'undefined') {
      return false
    }

    const normalized = normalizePreferences(preferences)

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(normalized)
    )

    return true
  } catch {
    return false
  }
}

export function updatePreferences(updates) {
  if (
    !updates ||
    typeof updates !== 'object' ||
    Array.isArray(updates)
  ) {
    return readPreferences()
  }

  const currentPreferences = readPreferences()

  const updatedPreferences = normalizePreferences({
    ...currentPreferences,
    ...updates
  })

  savePreferences(updatedPreferences)

  return updatedPreferences
}

export async function applyMicrophoneInputVolume(stream) {
  if (!stream || typeof stream.getAudioTracks !== 'function') {
    return
  }

  const volume = readPreferences().inputVolume / 100

  const audioTracks = stream.getAudioTracks()

  await Promise.all(
    audioTracks.map(async track => {
      try {
        if (typeof track.getCapabilities !== 'function') {
          return
        }

        const capabilities = track.getCapabilities()

        if (capabilities && 'volume' in capabilities) {
          await track.applyConstraints({ volume })
        }
      } catch {
        // Some browsers do not support microphone volume constraints.
      }
    })
  )
}