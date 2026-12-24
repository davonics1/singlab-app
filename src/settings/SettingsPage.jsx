import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { readPreferences, applyMicrophoneInputVolume } from './preferences'
import './SettingsPage.css'

export default function SettingsPage({ user, onBack, onPlaybackVolumeChange }) {
  const [preferences, setPreferences] = useState(readPreferences)
  const [devices, setDevices] = useState([])
  const [selectedDevice, setSelectedDevice] = useState(() => readPreferences().microphoneDeviceId || '')
  const [micStatus, setMicStatus] = useState('Not tested')
  const [micLevel, setMicLevel] = useState(0)
  const [message, setMessage] = useState('')
  const [displayName, setDisplayName] = useState(
    user?.user_metadata?.full_name || ''
  )
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const applyTheme = () => {
      const systemPrefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
      root.dataset.theme = preferences.theme === 'system'
        ? (systemPrefersDark ? 'dark' : 'light')
        : preferences.theme
    }

    applyTheme()
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)')
    mediaQuery?.addEventListener?.('change', applyTheme)
    onPlaybackVolumeChange?.(preferences.playbackVolume / 100)
    root.dataset.accent = preferences.accent
    root.dataset.fontSize = preferences.fontSize
    root.dataset.spacing = preferences.spacing

    localStorage.setItem(
      'singlab-preferences',
      JSON.stringify(preferences)
    )

    return () => mediaQuery?.removeEventListener?.('change', applyTheme)
  }, [preferences])

  const updatePreference = (key, value) => {
    setPreferences(current => ({
      ...current,
      [key]: value
    }))
  }

  const loadDevices = async () => {
    try {
      const available = await navigator.mediaDevices.enumerateDevices()
      setDevices(available.filter(device => device.kind === 'audioinput'))
    } catch {
      setMessage('Unable to list audio devices in this browser.')
    }
  }

  const testMicrophone = async () => {
    let stream

    try {
      setMicStatus('Testing microphone...')
      stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedDevice
          ? { deviceId: { exact: selectedDevice } }
          : true
      })

      await applyMicrophoneInputVolume(stream)
      await loadDevices()

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      const context = new AudioContextClass()
      const analyser = context.createAnalyser()
      const source = context.createMediaStreamSource(stream)

      analyser.fftSize = 256
      source.connect(analyser)

      const data = new Uint8Array(analyser.frequencyBinCount)
      let active = true

      const measure = () => {
        if (!active) return

        analyser.getByteFrequencyData(data)
        const average = data.reduce((sum, value) => sum + value, 0) / data.length
        setMicLevel(Math.min(100, Math.round(average * 1.8)))
        requestAnimationFrame(measure)
      }

      measure()

      window.setTimeout(() => {
        active = false
        stream?.getTracks().forEach(track => track.stop())
        context.close().catch(() => {})
        setMicStatus('Microphone test completed')
        setMicLevel(0)
      }, 4000)
    } catch (error) {
      stream?.getTracks().forEach(track => track.stop())
      setMicStatus(
        error.name === 'NotAllowedError'
          ? 'Microphone permission denied'
          : 'Microphone test failed'
      )
    }
  }

  const saveProfile = async event => {
    event.preventDefault()
    setSaving(true)
    setMessage('')

    const { error } = await supabase.auth.updateUser({
      data: { full_name: displayName.trim() }
    })

    setSaving(false)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Profile updated successfully.')
    }
  }

  const changePassword = async () => {
    const password = window.prompt('Enter your new password (at least 6 characters):')
    if (!password) return

    if (password.length < 6) {
      setMessage('Your password must contain at least 6 characters.')
      return
    }

    const { error } = await supabase.auth.updateUser({ password })
    setMessage(error ? error.message : 'Password updated successfully.')
  }

  const signOutEverywhere = async () => {
    const confirmed = window.confirm(
      'Sign out of SingLab on all devices?'
    )

    if (!confirmed) return

    const { error } = await supabase.auth.signOut({ scope: 'global' })

    if (error) {
      setMessage(error.message)
    } else {
      window.location.hash = '#account'
      window.location.reload()
    }
  }

  return (
    <section className="feature-page settings-page">
      <div className="page-heading">
        <button className="back-link" onClick={onBack}>
          ← Back
        </button>
        <span className="eyebrow">YOUR SINGLAB</span>
        <h1>Settings</h1>
      </div>

      {message && <p className="settings-message" role="status">{message}</p>}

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
            <input value={user?.email || ''} readOnly />
          </label>
          <p>
            Email verification: {user?.email_confirmed_at ? 'Verified' : 'Not verified'}
          </p>
          <button className="primary-button" disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      <section className="settings-section">
        <h2>Appearance</h2>
        <label>
          Theme
          <select
            value={preferences.theme}
            onChange={event => updatePreference('theme', event.target.value)}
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
            onChange={event => updatePreference('accent', event.target.value)}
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
            onChange={event => updatePreference('fontSize', event.target.value)}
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
            onChange={event => updatePreference('spacing', event.target.value)}
          >
            <option value="compact">Compact</option>
            <option value="normal">Normal</option>
            <option value="comfortable">Comfortable</option>
          </select>
        </label>
      </section>

      <section className="settings-section">
        <h2>Audio</h2>
        <button type="button" onClick={loadDevices}>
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
              <option key={device.deviceId} value={device.deviceId}>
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
            onChange={event => updatePreference('inputVolume', Number(event.target.value))}
          />
        </label>
        <label>
          Playback volume: {preferences.playbackVolume}%
          <input
            type="range"
            min="0"
            max="100"
            value={preferences.playbackVolume}
            onChange={event => updatePreference('playbackVolume', Number(event.target.value))}
          />
        </label>
        <button type="button" onClick={testMicrophone}>
          Test microphone
        </button>
        <p>{micStatus}</p>
        <progress max="100" value={micLevel} />
      </section>

      <section className="settings-section">
        <h2>Notifications</h2>
        <label>
          <input
            type="checkbox"
            checked={preferences.notifications}
            onChange={event => updatePreference('notifications', event.target.checked)}
          />
          Account notifications
        </label>
        <label>
          <input
            type="checkbox"
            checked={preferences.announcements}
            onChange={event => updatePreference('announcements', event.target.checked)}
          />
          Product announcements
        </label>
      </section>

      <section className="settings-section">
        <h2>Privacy and security</h2>
        <button type="button" onClick={changePassword}>
          Change password
        </button>
        <button type="button" onClick={signOutEverywhere}>
          Sign out of all devices
        </button>
        <p>
          To request account deletion, contact SingLab support. Account deletion
          requires a secure server-side process.
        </p>
      </section>

    </section>
  )
}

