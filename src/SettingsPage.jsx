import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import {
  readPreferences,
  savePreferences,
  applyMicrophoneInputVolume
} from './preferences'
import './SettingsPage.css'

export default function SettingsPage({
  user,
  onBack,
  onPlaybackVolumeChange
}) {
  const [preferences, setPreferences] = useState(readPreferences)
  const [devices, setDevices] = useState([])
  const [selectedDevice, setSelectedDevice] = useState(
    () => readPreferences().microphoneDeviceId || ''
  )
  const [micStatus, setMicStatus] = useState('Not tested')
  const [micLevel, setMicLevel] = useState(0)
  const [message, setMessage] = useState('')
  const [displayName, setDisplayName] = useState(
    user?.user_metadata?.full_name || ''
  )
  const [saving, setSaving] = useState(false)

  const micStreamRef = useRef(null)
  const audioContextRef = useRef(null)
  const animationFrameRef = useRef(null)
  const micTimeoutRef = useRef(null)

  // APPLY AND SAVE PREFERENCES

  useEffect(() => {
    const root = document.documentElement

    const applyTheme = () => {
      const systemPrefersDark = window.matchMedia?.(
        '(prefers-color-scheme: dark)'
      ).matches

      const activeTheme = preferences.theme === 'system'
        ? (systemPrefersDark ? 'dark' : 'light')
        : preferences.theme

      root.dataset.theme = activeTheme
    }

    const mediaQuery = window.matchMedia?.(
      '(prefers-color-scheme: dark)'
    )

    applyTheme()

    mediaQuery?.addEventListener?.('change', applyTheme)

    root.dataset.accent = preferences.accent
    root.dataset.fontSize = preferences.fontSize
    root.dataset.spacing = preferences.spacing

    savePreferences(preferences)

    onPlaybackVolumeChange?.(
      preferences.playbackVolume / 100
    )

    return () => {
      mediaQuery?.removeEventListener?.('change', applyTheme)
    }
  }, [preferences, onPlaybackVolumeChange])

  // CLEAN UP MICROPHONE RESOURCES

  const stopMicrophoneTest = () => {
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    if (micTimeoutRef.current !== null) {
      window.clearTimeout(micTimeoutRef.current)
      micTimeoutRef.current = null
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop())
      micStreamRef.current = null
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }

    setMicLevel(0)
  }

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current)
      }

      if (micTimeoutRef.current !== null) {
        window.clearTimeout(micTimeoutRef.current)
      }

      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(track => track.stop())
      }

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {})
      }
    }
  }, [])

  // UPDATE PREFERENCES

  const updatePreference = (key, value) => {
    setPreferences(current => ({
      ...current,
      [key]: value
    }))
  }

  // LOAD AVAILABLE MICROPHONES

  const loadDevices = async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        setMessage('Audio device detection is not supported in this browser.')
        return
      }

      const available = await navigator.mediaDevices.enumerateDevices()

      const microphones = available.filter(
        device => device.kind === 'audioinput'
      )

      setDevices(microphones)
      setMessage(
        microphones.length
          ? ''
          : 'No microphones were detected.'
      )
    } catch {
      setMessage('Unable to list audio devices in this browser.')
    }
  }

  // TEST MICROPHONE

  const testMicrophone = async () => {
    stopMicrophoneTest()

    let stream

    try {
      setMessage('')
      setMicStatus('Testing microphone...')

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser.')
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedDevice
          ? { deviceId: { exact: selectedDevice } }
          : true
      })

      micStreamRef.current = stream

      await applyMicrophoneInputVolume(stream)
      await loadDevices()

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      if (!AudioContextClass) {
        throw new Error('Audio testing is not supported in this browser.')
      }

      const context = new AudioContextClass()
      audioContextRef.current = context

      if (context.state === 'suspended') {
        await context.resume()
      }

      const analyser = context.createAnalyser()
      const source = context.createMediaStreamSource(stream)

      analyser.fftSize = 256
      source.connect(analyser)

      const data = new Uint8Array(analyser.frequencyBinCount)

      const measure = () => {
        if (!micStreamRef.current) return

        analyser.getByteFrequencyData(data)

        const average = data.reduce(
          (sum, value) => sum + value,
          0
        ) / data.length

        setMicLevel(
          Math.min(100, Math.round(average * 1.8))
        )

        animationFrameRef.current =
          window.requestAnimationFrame(measure)
      }

      measure()

      micTimeoutRef.current = window.setTimeout(() => {
        stopMicrophoneTest()
        setMicStatus('Microphone test completed')
      }, 4000)

    } catch (error) {
      stopMicrophoneTest()

      setMicStatus(
        error.name === 'NotAllowedError'
          ? 'Microphone permission denied'
          : error.name === 'NotFoundError'
            ? 'No microphone was found'
            : 'Microphone test failed'
      )

      setMessage(
        error.message || 'Unable to test the microphone.'
      )
    }
  }

  // SAVE PROFILE

  const saveProfile = async event => {
    event.preventDefault()

    setSaving(true)
    setMessage('')

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: displayName.trim()
        }
      })

      if (error) {
        setMessage(error.message)
      } else {
        setMessage('Profile updated successfully.')
      }
    } catch {
      setMessage('Unable to update your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // CHANGE PASSWORD

  const changePassword = async () => {
    const password = window.prompt(
      'Enter your new password (at least 6 characters):'
    )

    if (!password) return

    if (password.length < 6) {
      setMessage('Your password must contain at least 6 characters.')
      return
    }

    setMessage('')

    try {
      const { error } = await supabase.auth.updateUser({
        password
      })

      setMessage(
        error
          ? error.message
          : 'Password updated successfully.'
      )
    } catch {
      setMessage('Unable to update your password. Please try again.')
    }
  }

  // SIGN OUT EVERYWHERE

  const signOutEverywhere = async () => {
    const confirmed = window.confirm(
      'Sign out of SingLab on all devices?'
    )

    if (!confirmed) return

    setMessage('')

    try {
      const { error } = await supabase.auth.signOut({
        scope: 'global'
      })

      if (error) {
        setMessage(error.message)
      } else {
        window.location.hash = '#account'
        window.location.reload()
      }
    } catch {
      setMessage('Unable to sign out. Please try again.')
    }
  }

  return (
    <section className="feature-page settings-page">
      <div className="page-heading">
        <button
          className="back-link"
          type="button"
          onClick={onBack}
        >
          ← Back
        </button>

        <span className="eyebrow">YOUR SINGLAB</span>

        <h1>Settings</h1>
      </div>

      {message && (
        <p className="settings-message" role="status">
          {message}
        </p>
      )}

      {/* PROFILE */}

      <section className="settings-section">
        <h2>Profile</h2>

        <form onSubmit={saveProfile}>
          <label>
            Full name

            <input
              value={displayName}
              onChange={event => setDisplayName(event.target.value)}
              placeholder="Your name"
            />
          </label>

          <label>
            Email address

            <input
              value={user?.email || ''}
              readOnly
            />
          </label>

          <p>
            Email verification:{' '}
            {user?.email_confirmed_at ? 'Verified' : 'Not verified'}
          </p>

          <button
            className="primary-button"
            type="submit"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      {/* APPEARANCE */}

      <section className="settings-section">
        <h2>Appearance</h2>

        <label>
          Theme

          <select
            value={preferences.theme}
            onChange={event =>
              updatePreference('theme', event.target.value)
            }
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </label>

        <label>
          Accent colour

          <select
            value={preferences.accent}
            onChange={event =>
              updatePreference('accent', event.target.value)
            }
          >
            <option value="lime">Lime</option>
            <option value="blue">Blue</option>
            <option value="violet">Violet</option>
            <option value="amber">Amber</option>
          </select>
        </label>

        <label>
          Text size

          <select
            value={preferences.fontSize}
            onChange={event =>
              updatePreference('fontSize', event.target.value)
            }
          >
            <option value="small">Small</option>
            <option value="normal">Normal</option>
            <option value="large">Large</option>
          </select>
        </label>

        <label>
          Interface spacing

          <select
            value={preferences.spacing}
            onChange={event =>
              updatePreference('spacing', event.target.value)
            }
          >
            <option value="compact">Compact</option>
            <option value="normal">Normal</option>
            <option value="comfortable">Comfortable</option>
          </select>
        </label>
      </section>

      {/* AUDIO */}

      <section className="settings-section">
        <h2>Audio</h2>

        <button
          type="button"
          onClick={loadDevices}
        >
          Detect microphones
        </button>

        <label>
          Microphone

          <select
            value={selectedDevice}
            onChange={event => {
              const deviceId = event.target.value

              setSelectedDevice(deviceId)
              updatePreference('microphoneDeviceId', deviceId)
            }}
          >
            <option value="">Default microphone</option>

            {devices.map(device => (
              <option
                key={device.deviceId}
                value={device.deviceId}
              >
                {device.label || 'Microphone'}
              </option>
            ))}
          </select>
        </label>

        <label>
          Input volume: {preferences.inputVolume}%

          <input
            type="range"
            min="0"
            max="100"
            value={preferences.inputVolume}
            onChange={event =>
              updatePreference(
                'inputVolume',
                Number(event.target.value)
              )
            }
          />
        </label>

        <label>
          Playback volume: {preferences.playbackVolume}%

          <input
            type="range"
            min="0"
            max="100"
            value={preferences.playbackVolume}
            onChange={event =>
              updatePreference(
                'playbackVolume',
                Number(event.target.value)
              )
            }
          />
        </label>

        <button
          type="button"
          onClick={testMicrophone}
        >
          Test microphone
        </button>

        <p>{micStatus}</p>

        <progress
          max="100"
          value={micLevel}
        />
      </section>

      {/* NOTIFICATIONS */}

      <section className="settings-section">
        <h2>Notifications</h2>

        <label>
          <input
            type="checkbox"
            checked={preferences.notifications}
            onChange={event =>
              updatePreference(
                'notifications',
                event.target.checked
              )
            }
          />

          Account notifications
        </label>

        <label>
          <input
            type="checkbox"
            checked={preferences.announcements}
            onChange={event =>
              updatePreference(
                'announcements',
                event.target.checked
              )
            }
          />

          Product announcements
        </label>
      </section>

      {/* PRIVACY AND SECURITY */}

      <section className="settings-section">
        <h2>Privacy and security</h2>

        <button
          type="button"
          onClick={changePassword}
        >
          Change password
        </button>

        <button
          type="button"
          onClick={signOutEverywhere}
        >
          Sign out of all devices
        </button>

        <p>
          To request account deletion, contact SingLab support.
          Account deletion requires a secure server-side process.
        </p>
      </section>
    </section>
  )
}