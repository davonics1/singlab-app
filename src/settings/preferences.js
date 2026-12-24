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
