import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  applyMicrophoneInputVolume,
  applyPreferencesToDocument,
  getMicrophoneErrorMessage,
  normalizePreferences,
  readPreferences,
  resolveActiveTheme,
  savePreferences,
  updatePreferences
} from './preferences.js'

function installFakeStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  const storage = {
    getItem: key => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  }
  globalThis.localStorage = storage
  return { storage, values }
}

describe('normalizePreferences', () => {
  test('falls back to brand defaults for invalid values', () => {
    assert.deepEqual(
      normalizePreferences({
        theme: 'neon',
        accent: 'pink',
        fontSize: 'huge',
        spacing: 'roomy',
        inputVolume: 'loud',
        playbackVolume: Number.NaN,
        microphoneDeviceId: 42,
        notifications: 'yes',
        announcements: 1
      }),
      DEFAULT_PREFERENCES
    )
  })

  test('clamps and rounds volumes and preserves valid options', () => {
    const normalized = normalizePreferences({
      theme: 'light',
      accent: 'violet',
      fontSize: 'large',
      spacing: 'comfortable',
      inputVolume: 101.6,
      playbackVolume: -4,
      microphoneDeviceId: 'mic-1',
      notifications: false,
      announcements: true
    })

    assert.equal(normalized.theme, 'light')
    assert.equal(normalized.accent, 'violet')
    assert.equal(normalized.fontSize, 'large')
    assert.equal(normalized.spacing, 'comfortable')
    assert.equal(normalized.inputVolume, 100)
    assert.equal(normalized.playbackVolume, 0)
    assert.equal(normalized.microphoneDeviceId, 'mic-1')
    assert.equal(normalized.notifications, false)
    assert.equal(normalized.announcements, true)
  })
})

describe('preference persistence', () => {
  test('savePreferences persists normalized values that readPreferences returns', () => {
    const { values } = installFakeStorage()

    assert.equal(
      savePreferences({
        ...DEFAULT_PREFERENCES,
        theme: 'system',
        accent: 'blue',
        fontSize: 'small',
        spacing: 'compact',
        playbackVolume: 33.6
      }),
      true
    )

    const saved = JSON.parse(values.get(PREFERENCES_STORAGE_KEY))
    assert.equal(saved.accent, 'blue')
    assert.equal(saved.playbackVolume, 34)
    assert.equal(readPreferences().theme, 'system')
    assert.equal(readPreferences().fontSize, 'small')
  })

  test('readPreferences falls back to defaults for corrupt JSON', () => {
    installFakeStorage({ [PREFERENCES_STORAGE_KEY]: '{not json' })
    assert.deepEqual(readPreferences(), DEFAULT_PREFERENCES)
  })

  test('updatePreferences merges with the saved preferences', () => {
    installFakeStorage({
      [PREFERENCES_STORAGE_KEY]: JSON.stringify({
        ...DEFAULT_PREFERENCES,
        accent: 'amber',
        playbackVolume: 20
      })
    })

    const updated = updatePreferences({ playbackVolume: 55 })
    assert.equal(updated.accent, 'amber')
    assert.equal(updated.playbackVolume, 55)
    assert.equal(readPreferences().playbackVolume, 55)
  })
})

describe('document application', () => {
  test('resolveActiveTheme resolves system from the OS preference', () => {
    assert.equal(resolveActiveTheme('system', true), 'dark')
    assert.equal(resolveActiveTheme('system', false), 'light')
    assert.equal(resolveActiveTheme('dark', false), 'dark')
    assert.equal(resolveActiveTheme('invalid', true), 'dark')
  })

  test('applyPreferencesToDocument sets global dataset preferences', () => {
    installFakeStorage()
    const root = { dataset: {} }

    applyPreferencesToDocument(
      {
        theme: 'system',
        accent: 'violet',
        fontSize: 'large',
        spacing: 'comfortable'
      },
      root
    )

    assert.equal(root.dataset.theme, 'light')
    assert.equal(root.dataset.accent, 'violet')
    assert.equal(root.dataset.fontSize, 'large')
    assert.equal(root.dataset.spacing, 'comfortable')
  })
})

describe('microphone input volume', () => {
  test('reports unsupported when the track exposes no volume capability', async () => {
    installFakeStorage()
    const stream = {
      getAudioTracks: () => [
        {
          getCapabilities: () => ({ echoCancellation: [] }),
          applyConstraints: async () => {
            throw new Error('should not be called')
          }
        }
      ]
    }

    assert.deepEqual(await applyMicrophoneInputVolume(stream), {
      supported: false,
      applied: false,
      trackCount: 1
    })
  })

  test('applies the saved volume when the track supports it', async () => {
    installFakeStorage({
      [PREFERENCES_STORAGE_KEY]: JSON.stringify({
        ...DEFAULT_PREFERENCES,
        inputVolume: 40
      })
    })

    let applied
    const stream = {
      getAudioTracks: () => [
        {
          getCapabilities: () => ({ volume: { min: 0, max: 1 } }),
          applyConstraints: async constraints => {
            applied = constraints
          }
        }
      ]
    }

    const result = await applyMicrophoneInputVolume(stream)
    assert.equal(result.supported, true)
    assert.equal(result.applied, true)
    assert.deepEqual(applied, { volume: 0.4 })
  })

  test('microphone errors are explained without hiding permission failures', () => {
    assert.match(
      getMicrophoneErrorMessage({ name: 'NotAllowedError' }, 'fallback'),
      /permission was denied/i
    )
    assert.match(
      getMicrophoneErrorMessage({ name: 'SecurityError' }, 'fallback'),
      /secure \(HTTPS\)/i
    )
  })
})
