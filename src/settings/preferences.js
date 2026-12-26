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

export function readPreferences() {
  try {
    return {
      ...DEFAULT_PREFERENCES,
      ...JSON.parse(localStorage.getItem('singlab-preferences') || '{}')
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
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

export async function applyMicrophoneInputVolume(stream) {
  const volume = readPreferences().inputVolume / 100

  await Promise.all(stream.getAudioTracks().map(async track => {
    try {
      const capabilities = track.getCapabilities?.()
      if (capabilities && 'volume' in capabilities) {
        await track.applyConstraints({ volume })
      }
    } catch {
      // Some browsers do not support microphone volume constraints.
    }
  }))
}
