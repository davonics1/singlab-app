
import './AuthPage.css'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function AuthPage({ onBack, initialMode = 'login' }) {
  const [mode, setMode] = useState(() => {
    const requestedMode = new URLSearchParams(window.location.search).get('auth')
    if (requestedMode === 'reset') return 'reset'
    if (requestedMode === 'signup') return 'signup'
    return initialMode
  })

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // OAuth/magic-link provider errors arrive via App.jsx (which lands
  // the user here after a redirect return). Pick the message up during
  // the initial render; the mount effect below clears the hand-off key
  // so it is only ever shown once.
  const peekStoredAuthError = () => {
    try {
      return window.sessionStorage.getItem('singlab-auth-error')
    } catch {
      return null
    }
  }

  const [message, setMessage] = useState(() => peekStoredAuthError() || '')
  const [messageType, setMessageType] = useState(() =>
    peekStoredAuthError() ? 'error' : 'success'
  )

  useEffect(() => {
    let mounted = true

    // Clear the hand-off key consumed by the state initializers above.
    try {
      window.sessionStorage.removeItem('singlab-auth-error')
    } catch {
      // Storage unavailable — nothing to clear.
    }

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) {
        setMessage(error.message)
        setMessageType('error')
      }

      setUser(data?.session?.user ?? null)
      setLoading(false)
    }

    loadSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      setUser(session?.user ?? null)

      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset')
        setMessage('Choose a new password for your account.')
        setMessageType('success')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const showMessage = (text, type = 'success') => {
    setMessage(text)
    setMessageType(type)
  }

  const clearMessage = () => {
    setMessage('')
    setMessageType('success')
  }

  const handleSubmit = async event => {
    event.preventDefault()
    clearMessage()

    if (!email.trim() && mode !== 'reset') {
      showMessage('Please enter your email address.', 'error')
      return
    }

    if (mode === 'signup' && !name.trim()) {
      showMessage('Please enter your name.', 'error')
      return
    }

    if (mode === 'reset' && password.length < 6) {
      showMessage(
        'Your new password must contain at least 6 characters.',
        'error'
      )
      return
    }

    if (mode !== 'forgot' && password.length < 6) {
      showMessage(
        'Your password must contain at least 6 characters.',
        'error'
      )
      return
    }

    if (
      (mode === 'signup' || mode === 'reset') &&
      password !== confirmPassword
    ) {
      showMessage('Your passwords do not match.', 'error')
      return
    }

    setSubmitting(true)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim()
            },
            emailRedirectTo: `${window.location.origin}/`
          }
        })

        if (error) throw error

        if (data.session) {
          setUser(data.user)
          onBack()
        } else {
          showMessage(
            'Account created! Please check your email and click the verification link to activate your account.'
          )
        }
      }

      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        })

        if (error) throw error

        setUser(data.user)
        onBack()
      }

      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/?auth=reset`
          }
        )

        if (error) throw error

        showMessage(
          'Password reset instructions have been sent to your email.'
        )
      }

      if (mode === 'reset') {
        const { data, error } = await supabase.auth.updateUser({
          password
        })

        if (error) throw error

        setUser(data.user)
        setPassword('')
        setConfirmPassword('')
        setShowPassword(false)
        setShowConfirmPassword(false)
        setMode('login')

        showMessage('Your password has been updated successfully.')
      }
    } catch (error) {
      showMessage(
        error.message || 'Something went wrong. Please try again.',
        'error'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleSocialSignIn = async provider => {
    setSubmitting(true)
    clearMessage()

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/`
        }
      })

      if (error) throw error
    } catch (error) {
      const providerName = provider.charAt(0).toUpperCase() + provider.slice(1)
      const details = error.message || 'Please try again.'
      showMessage(
        /provider.*(not enabled|disabled)|unsupported provider/i.test(details)
          ? `${providerName} sign-in is not enabled in Supabase yet. Please configure this provider to activate it.`
          : details,
        'error'
      )
      setSubmitting(false)
    }
  }

  const handleMagicLink = async () => {
    clearMessage()

    if (!email.trim()) {
      showMessage('Enter your email address first.', 'error')
      return
    }

    if (mode === 'signup' && !name.trim()) {
      showMessage('Enter your name to create an account.', 'error')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          shouldCreateUser: mode === 'signup',
          ...(mode === 'signup'
            ? { data: { full_name: name.trim() } }
            : {})
        }
      })

      if (error) throw error

      showMessage(
        'Check your inbox for a secure sign-in link. It can only be used once.'
      )
    } catch (error) {
      showMessage(
        error.message || 'We could not send the sign-in link. Please try again.',
        'error'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    setSubmitting(true)
    clearMessage()

    const { error } = await supabase.auth.signOut()

    if (error) {
      showMessage(error.message, 'error')
    } else {
      setUser(null)
      setMode('login')
      setPassword('')
      setConfirmPassword('')
      showMessage('You have been logged out successfully.')
    }

    setSubmitting(false)
  }

  const changeMode = nextMode => {
    setMode(nextMode)
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
    clearMessage()
  }


  if (loading) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <p className="auth-loading">Loading your account...</p>
        </div>
      </section>
    )
  }

  if (user && mode !== 'reset') {
    return (
      <section className="auth-page">
        <div className="auth-card auth-dashboard">
          <button className="auth-back" onClick={onBack}>
            ← Back to SingLab
          </button>

          <span className="auth-eyebrow">YOUR ACCOUNT</span>

          <div className="auth-avatar">
            {(user.user_metadata?.full_name || user.email || 'S')
              .charAt(0)
              .toUpperCase()}
          </div>

          <h1>Welcome to SingLab.</h1>

          <p className="auth-subtitle">
            You're signed in and ready to explore.
          </p>

          <div className="auth-user-details">
            <span>ACCOUNT</span>
            <strong>
              {user.user_metadata?.full_name || 'SingLab Member'}
            </strong>

            <span>EMAIL ADDRESS</span>
            <strong>{user.email}</strong>
          </div>

          {message && (
            <div className={`auth-message ${messageType}`} role="status">
              {message}
            </div>
          )}

          <button
            className="auth-submit"
            onClick={handleLogout}
            disabled={submitting}
          >
            {submitting ? 'Please wait...' : 'Log Out'}
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <button className="auth-back" onClick={onBack}>
          ← Back to SingLab
        </button>

        <span className="auth-eyebrow">WELCOME TO SINGLAB</span>

        <h1>
          {mode === 'signup' && 'Create your account.'}
          {mode === 'login' && 'Welcome back.'}
          {mode === 'forgot' && 'Reset your password.'}
          {mode === 'reset' && 'Choose a new password.'}
        </h1>

        <p className="auth-subtitle">
          {mode === 'signup' && 'Your music journey starts here.'}
          {mode === 'login' && 'Log in to continue your music journey.'}
          {mode === 'forgot' && 'Enter your email to receive reset instructions.'}
          {mode === 'reset' && 'Create a new password for your account.'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label>
              FULL NAME
              <input
                type="text"
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </label>
          )}

          {mode !== 'reset' && (
            <label>
              EMAIL ADDRESS
              <input
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
          )}

          {mode !== 'forgot' && (
            <label>
              {mode === 'reset' ? 'NEW PASSWORD' : 'PASSWORD'}

              <div className="auth-password-field">
                <input
                  className="auth-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete={
                    mode === 'signup' || mode === 'reset'
                      ? 'new-password'
                      : 'current-password'
                  }
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
          )}

          {(mode === 'signup' || mode === 'reset') && (
            <label>
              CONFIRM PASSWORD

              <div className="auth-password-field">
                <input
                  className="auth-password-input"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={event => setConfirmPassword(event.target.value)}
                  placeholder="Enter your password again"
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(value => !value)
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
          )}

          {message && (
            <div className={`auth-message ${messageType}`} role="alert">
              {message}
            </div>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Account'
                : mode === 'login'
                  ? 'Log In'
                  : mode === 'forgot'
                    ? 'Send Reset Link'
                    : 'Update Password'}
          </button>
        </form>

        {(mode === 'login' || mode === 'signup') && (
          <div className="auth-alternatives">
            <div className="auth-divider"><span>OR CONTINUE WITH</span></div>

            <div className="auth-social-buttons">
              <button
                type="button"
                className="auth-social-button"
                onClick={() => handleSocialSignIn('google')}
                disabled={submitting}
              >
                <span className="auth-provider-mark auth-google-mark" aria-hidden="true">G</span>
                Google
              </button>
              <button
                type="button"
                className="auth-social-button"
                onClick={() => handleSocialSignIn('apple')}
                disabled={submitting}
              >
                Apple
              </button>
              <button
                type="button"
                className="auth-social-button"
                onClick={() => handleSocialSignIn('facebook')}
                disabled={submitting}
              >
                <span className="auth-provider-mark auth-facebook-mark" aria-hidden="true">f</span>
                Facebook
              </button>
            </div>

            <button
              type="button"
              className="auth-magic-link"
              onClick={handleMagicLink}
              disabled={submitting}
            >
              {submitting ? 'Please wait...' : 'Email me a sign-in link'}
            </button>
          </div>
        )}

        {mode === 'login' && (
          <>
            <button
              className="auth-text-button"
              onClick={() => changeMode('forgot')}
            >
              Forgot password?
            </button>

            <p className="auth-switch">
              Don't have an account?{' '}
              <button onClick={() => changeMode('signup')}>
                Sign Up
              </button>
            </p>
          </>
        )}

        {mode === 'signup' && (
          <p className="auth-switch">
            Already have an account?{' '}
            <button onClick={() => changeMode('login')}>
              Log In
            </button>
          </p>
        )}

        {mode === 'forgot' && (
          <p className="auth-switch">
            Remember your password?{' '}
            <button onClick={() => changeMode('login')}>
              Log In
            </button>
          </p>
        )}

        {mode === 'reset' && (
          <p className="auth-switch">
            <button onClick={() => changeMode('login')}>
              Back to Log In
            </button>
          </p>
        )}
      </div>
    </section>
  )
}
