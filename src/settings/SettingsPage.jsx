import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import {
  applyMicrophoneInputVolume,
  applyPreferencesToDocument,
  assertMicrophoneSupport,
  getMicrophoneErrorMessage,
  normalizePreferences,
  readPreferences,
  savePreferences
} from './preferences'
import './SettingsPage.css'

export default function SettingsPage({ user, onBack, onPlaybackVolumeChange }) {
  const [preferences, setPreferences] = useState(readPreferences)
  const [devices, setDevices] = useState([])
  const [micStatus, setMicStatus] = useState('Not tested')
  const [micLevel, setMicLevel] = useState(0)
  const [micInputSupport, setMicInputSupport] = useState('')
  const [message, setMessage] = useState('')
  const [messageTone, setMessageTone] = useState('status')
  const [displayName, setDisplayName] = useState(
    user?.user_metadata?.full_name || ''
  )
  const [savingProfile, setSavingProfile] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [confirmingSignOut, setConfirmingSignOut] = useState(false)

  const micStreamRef = useRef(null)
  const audioContextRef = useRef(null)
  const animationFrameRef = useRef(null)
  const micTimeoutRef = useRef(null)

  const selectedDevice = preferences.microphoneDeviceId || ''
  const selectedDeviceMissing = Boolean(
    selectedDevice &&
      devices.length > 0 &&
      !devices.some(device => device.deviceId === selectedDevice)
  )

  const showMessage = (text, tone = 'status') => {
    setMessage(text)
    setMessageTone(tone)
  }

  // Apply appearance and playback preferences globally, then persist the
  // normalized values on this device. System-theme changes are followed
  // while Settings is open; App startup re-applies the saved theme too.
  useEffect(() => {
    const normalized = normalizePreferences(preferences)
    applyPreferencesToDocument(normalized)
    savePreferences(normalized)
    onPlaybackVolumeChange?.(normalized.playbackVolume / 100)

    const mediaQuery =
      typeof window !== 'undefined'
        ? window.matchMedia?.('(prefers-color-scheme: dark)')
        : null
    const handleSystemThemeChange = () =>
      applyPreferencesToDocument(normalized)

    mediaQuery?.addEventListener?.('change', handleSystemThemeChange)

    return () => {
      mediaQuery?.removeEventListener?.('change', handleSystemThemeChange)
    }
  }, [preferences, onPlaybackVolumeChange])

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

  const updatePreference = (key, value) => {
    setPreferences(current =>
      normalizePreferences({ ...current, [key]: value })
    )
  }

  const loadDevices = async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        showMessage(
          'Audio device detection is not supported in this browser.',
          'error'
        )
        return []
      }

      const available = await navigator.mediaDevices.enumerateDevices()
      const microphones = available.filter(
        device => device.kind === 'audioinput'
      )

      setDevices(microphones)

      if (!microphones.length) {
        showMessage('No microphones were detected.', 'error')
      } else if (
        selectedDevice &&
        !microphones.some(device => device.deviceId === selectedDevice)
      ) {
        showMessage(
          'Your saved microphone is not available right now. Choose another microphone or use the default microphone.',
          'error'
        )
      } else if (microphones.every(device => !device.label)) {
        showMessage(
          'Microphones detected. Device names may stay generic until microphone permission has been granted.'
        )
      } else {
        showMessage('')
      }

      return microphones
    } catch {
      showMessage('Unable to list audio devices in this browser.', 'error')
      return []
    }
  }

  const testMicrophone = async () => {
    stopMicrophoneTest()
    showMessage('')
    setMicInputSupport('')
    setMicStatus('Testing microphone...')
    let stream

    try {
      assertMicrophoneSupport()

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      if (!AudioContextClass) {
        throw new Error('Audio testing is not supported in this browser.')
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(selectedDevice
            ? { deviceId: { exact: selectedDevice } }
            : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      })

      micStreamRef.current = stream

      const inputResult = await applyMicrophoneInputVolume(stream)
      setMicInputSupport(
        inputResult.applied
          ? `Saved input volume applied to the test microphone (${preferences.inputVolume}%).`
          : inputResult.supported
            ? 'This microphone exposes a volume control, but the browser could not apply the saved input volume. Adjust the microphone level in your operating system or browser settings.'
            : 'This browser/microphone does not expose a volume control to websites, so the input-volume slider cannot change hardware gain here. Adjust the microphone level in your operating system or browser settings.'
      )

      await loadDevices()

      const context = new AudioContextClass()
      audioContextRef.current = context

      if (context.state === 'suspended') {
        await context.resume()
      }

      const analyser = context.createAnalyser()
      const source = context.createMediaStreamSource(stream)

      analyser.fftSize = 512
      source.connect(analyser)

      const samples = new Float32Array(analyser.fftSize)

      const measure = () => {
        if (!micStreamRef.current || micStreamRef.current !== stream) return

        analyser.getFloatTimeDomainData(samples)

        let sumSquares = 0
        let peak = 0

        for (const sample of samples) {
          sumSquares += sample * sample
          peak = Math.max(peak, Math.abs(sample))
        }

        const rms = Math.sqrt(sumSquares / samples.length)
        setMicLevel(
          Math.min(100, Math.round(Math.min(1, rms * 4 + peak * 0.35) * 100))
        )

        animationFrameRef.current = window.requestAnimationFrame(measure)
      }

      measure()

      micTimeoutRef.current = window.setTimeout(() => {
        const wasCurrentTest = micStreamRef.current === stream
        stopMicrophoneTest()
        if (wasCurrentTest) {
          setMicStatus('Microphone test completed')
        }
      }, 4000)
    } catch (error) {
      if (stream && micStreamRef.current !== stream) {
        stream.getTracks().forEach(track => track.stop())
      }
      stopMicrophoneTest()
      setMicInputSupport('')
      setMicStatus(
        error.name === 'NotAllowedError'
          ? 'Microphone permission denied'
          : error.name === 'NotFoundError'
            ? 'No microphone was found'
            : 'Microphone test failed'
      )
      showMessage(
        getMicrophoneErrorMessage(error, 'Unable to test the microphone.'),
        'error'
      )
    }
  }

  const saveProfile = async event => {
    event.preventDefault()
    setSavingProfile(true)
    showMessage('')

    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: displayName.trim() }
      })

      if (error) {
        showMessage(error.message, 'error')
      } else {
        showMessage('Profile updated successfully.')
      }
    } catch {
      showMessage('Unable to update your profile. Please try again.', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  const changePassword = async event => {
    event.preventDefault()

    if (newPassword.length < 6) {
      showMessage(
        'Your new password must contain at least 6 characters.',
        'error'
      )
      return
    }

    if (newPassword !== confirmPassword) {
      showMessage('Your new passwords do not match.', 'error')
      return
    }

    setChangingPassword(true)
    showMessage('')

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) {
        showMessage(error.message, 'error')
      } else {
        setNewPassword('')
        setConfirmPassword('')
        showMessage('Password updated successfully.')
      }
    } catch {
      showMessage('Unable to update your password. Please try again.', 'error')
    } finally {
      setChangingPassword(false)
    }
  }

  const signOutEverywhere = async () => {
    if (signingOut) return

    setSigningOut(true)
    showMessage('')

    try {
      const { error } = await supabase.auth.signOut({ scope: 'global' })

      if (error) {
        showMessage(error.message, 'error')
        setSigningOut(false)
      } else {
        window.location.hash = '#account'
        window.location.reload()
      }
    } catch {
      showMessage('Unable to sign out. Please try again.', 'error')
      setSigningOut(false)
    }
  }

  return (
    <section className="feature-page settings-page">
      <div className="page-heading">
        <button className="back-link" type="button" onClick={onBack}>
          ← Back
        </button>
        <span className="eyebrow">YOUR SINGLAB</span>
        <h1>Settings</h1>
      </div>

      {message && (
        <p
          className="settings-message"
          role={messageTone === 'error' ? 'alert' : 'status'}
        >
          {message}
        </p>
      )}

      <section className="settings-section">
        <h2>Profile</h2>
        <form onSubmit={saveProfile}>
          <label>
            Full name
            <input
              value={displayName}
              onChange={event => setDisplayName(event.target.value)}
              placeholder="Your name"
              autoComplete="name"
            />
          </label>
          <label>
            Email address
            <input value={user?.email || ''} readOnly />
          </label>
          <p>
            Email verification: {user?.email_confirmed_at ? 'Verified' : 'Not verified'}
          </p>
          <button className="primary-button" type="submit" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save profile'}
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
        <p>
          Appearance choices are saved on this device and applied across
          SingLab on your next visit or sign-in in this browser.
        </p>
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
            onChange={event => updatePreference('microphoneDeviceId', event.target.value)}
          >
            <option value="">Default microphone</option>
            {selectedDeviceMissing && (
              <option value={selectedDevice}>Saved microphone (unavailable)</option>
            )}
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
        <p>
          Websites can change microphone input volume only when the browser
          and device expose that control. Where they do not, SingLab saves
          your preference but cannot change hardware gain — use your
          operating-system or browser microphone settings instead.
        </p>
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
        <p>
          Playback volume applies to SingLab instruments, the Drum Kit, Drum
          Machine samples, metronome clicks, and recorded-audio playback.
        </p>
        <button type="button" onClick={testMicrophone}>
          Test microphone
        </button>
        <p aria-live="polite">{micStatus}</p>
        <progress max="100" value={micLevel} aria-label="Microphone input level" />
        {micInputSupport && <p>{micInputSupport}</p>}
      </section>

      <section className="settings-section">
        <h2>Notifications</h2>
        <p id="singlab-notifications-note">
          SingLab does not currently have a notification delivery system, so
          these options do not enable browser push, email, or in-app alerts
          today. They are shown as unavailable rather than pretending they
          are active; your saved choices will be here if notifications are
          added later.
        </p>
        <label>
          <input
            type="checkbox"
            checked={preferences.notifications}
            disabled
            aria-describedby="singlab-notifications-note"
          />
          Account notifications (not available yet)
        </label>
        <label>
          <input
            type="checkbox"
            checked={preferences.announcements}
            disabled
            aria-describedby="singlab-notifications-note"
          />
          Product announcements (not available yet)
        </label>
      </section>

      <section className="settings-section">
        <h2>Privacy and security</h2>
        <form onSubmit={changePassword}>
          <label>
            New password
            <input
              type="password"
              value={newPassword}
              onChange={event => setNewPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              value={confirmPassword}
              onChange={event => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="Enter the new password again"
              minLength={6}
              required
            />
          </label>
          <p>
            This updates the password for your signed-in SingLab account
            through Supabase Auth.
          </p>
          <button className="primary-button" type="submit" disabled={changingPassword}>
            {changingPassword ? 'Updating password...' : 'Change password'}
          </button>
        </form>
        {confirmingSignOut ? (
          <>
            <p>Sign out of SingLab on all devices?</p>
            <button
              type="button"
              onClick={signOutEverywhere}
              disabled={signingOut}
            >
              {signingOut ? 'Signing out...' : 'Yes, sign out everywhere'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingSignOut(false)}
              disabled={signingOut}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingSignOut(true)}
            disabled={signingOut}
          >
            Sign out of all devices
          </button>
        )}
        <p>
          To request account deletion, contact SingLab support. Account deletion
          requires a secure server-side process.
        </p>
      </section>

    </section>
  )
}
