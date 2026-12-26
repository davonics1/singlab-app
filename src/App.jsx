
import { readPreferences } from './settings/preferences'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { setInstrumentOutputVolume } from './audio/audioEngine'
import useKeyFinder from './features/key-finder/useKeyFinder'
import useRecordingStudio from './features/recording/useRecordingStudio'
import PageContent from './features/PageContent'
import './App.css'
import './features/home/HomePage.css'
import './features/key-finder/FindYourKey.css'
import './features/recording/RecordingStudio.css'
import './features/instruments/ChordLibrary.css'
import './features/instruments/InstrumentExpansion.css'
import './styles/Responsive.css'
import './features/home/PageLayout.css'
import './AppShell.css'
import './SingLabPages.css'

function getPageFromHash() {
  const requested = window.location.hash.replace('#', '')
  const validPages = [
    'home',
    'piano',
    'guitar',
    'bass',
    'drum-kit',
    'find-key',
    'studio',
    'rhythm-studio',
    'chord-library',
    'chord-progression',
    'note-finder',
    'interval-finder',
    'scale-finder',
    'circle-of-fifths',
    'ear-training',
    'academy',
    'reference-library',
    'dashboard',
    'my-music',
    'practice',
    'account',
    'settings'
  ]

  return validPages.includes(requested) ? requested : 'home'
}

function App() {
  const [activePage, setActivePage] = useState(getPageFromHash)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [authMode, setAuthMode] = useState(
    new URLSearchParams(window.location.search).get('auth') === 'signup'
      ? 'signup'
      : 'login'
  )

  const [authUser, setAuthUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const {
    recording,
    elapsed,
    audioUrl,
    audioPlaybackRef,
    error,
    status,
    formatTime,
    stopRecording,
    startRecording
  } = useRecordingStudio(activePage)

  const {
    keyListening,
    keyStarting,
    keyAnalysing,
    keyElapsed,
    keyResult,
    keyCandidates,
    keyStatus,
    keyMessage,
    keyError,
    keyProgress,
    audioUrl: keyAudioUrl,
    audioPlaybackRef: keyAudioPlaybackRef,
    startKeyListening,
    stopKeyListening,
    cancelKeyFinder,
    cancelKeyAnalysis,
    keyListeningRef,
    formatKeyTime
  } = useKeyFinder()

  useEffect(() => {
    setInstrumentOutputVolume(readPreferences().playbackVolume / 100)
  }, [])

  useEffect(() => {
    let mounted = true

    const loadUser = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) console.error(error)

      setAuthUser(data?.session?.user ?? null)
      setAuthLoading(false)
    }

    loadUser()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return

      setAuthUser(session?.user ?? null)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const navigateTo = page => {
    const validPages = [
      'home',
      'piano',
      'guitar',
      'bass',
      'drum-kit',
      'find-key',
      'studio',
      'rhythm-studio',
      'chord-library',
      'chord-progression',
      'note-finder',
      'interval-finder',
      'scale-finder',
      'circle-of-fifths',
      'ear-training',
      'academy',
      'reference-library',
      'dashboard',
      'my-music',
      'practice',
      'account',
      'settings'
    ]

    const nextPage = validPages.includes(page) ? page : 'home'

    if (nextPage !== activePage) {
      if (keyListeningRef.current) cancelKeyFinder()
      if (recording) stopRecording()
    }

    setActivePage(nextPage)

    window.history.pushState(
      {},
      '',
      nextPage === 'home'
        ? window.location.pathname
        : `${window.location.pathname}#${nextPage}`
    )

    setMobileNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navigateToAuth = mode => {
    setAuthMode(mode)
    setActivePage('account')

    window.history.pushState(
      {},
      '',
      `${window.location.pathname}?auth=${mode}#account`
    )

    setMobileNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    const syncPage = () => {
      setActivePage(getPageFromHash())

      const requestedAuth = new URLSearchParams(window.location.search).get('auth')
      setAuthMode(requestedAuth === 'signup' ? 'signup' : 'login')
      setMobileNavOpen(false)
    }

    window.addEventListener('popstate', syncPage)
    window.addEventListener('hashchange', syncPage)

    return () => {
      window.removeEventListener('popstate', syncPage)
      window.removeEventListener('hashchange', syncPage)
    }
  }, [])

  const featureCards = [
    {
      id: 'find-key',
      number: '01',
      title: 'Find Your Key',
      description: 'Discover the key of the song you are singing.'
    },
    {
      id: 'studio',
      number: '02',
      title: 'Recording Studio',
      description: 'Record your voice, listen back, and save your takes.'
    },
    {
      id: 'chord-library',
      number: '03',
      title: 'Chord Library',
      description: 'Explore chords with interactive piano and guitar diagrams.'
    }
  ]

  const accountInitial = (
    authUser?.user_metadata?.full_name ||
    authUser?.email ||
    'S'
  ).charAt(0).toUpperCase()

  const pageTitles = {
    piano: 'Piano',
    guitar: 'Guitar',
    bass: 'Bass Guitar',
    'drum-kit': 'Drum Kit',
    'find-key': 'Find Your Key',
    studio: 'Recording Studio',
    'rhythm-studio': 'Rhythm & Tempo Studio',
    'chord-library': 'Chord Library',
    'chord-progression': 'Chord Progression Player',
    'note-finder': 'Note Finder',
    'interval-finder': 'Interval Finder',
    'scale-finder': 'Scale Finder',
    'circle-of-fifths': 'Circle of Fifths',
    'ear-training': 'Ear Training',
    academy: 'Music Theory Academy',
    dashboard: 'My Learning',
    'my-music': 'My Music',
    'reference-library': 'Reference Library',
    practice: 'Interactive Exercises',
    settings: 'Settings',
    account: 'Your Account'
  }

  const workspacePage = activePage !== 'home' && activePage !== 'account'

  const pageContentProps = {
    activePage,
    navigateTo,
    featureCards,
    keyListening,
    keyStarting,
    keyAnalysing,
    keyElapsed,
    keyError,
    keyResult,
    keyCandidates,
    keyStatus,
    keyMessage,
    keyProgress,
    keyAudioUrl,
    keyAudioPlaybackRef,
    startKeyListening,
    stopKeyListening,
    cancelKeyAnalysis,
    formatKeyTime,
    recording,
    status,
    elapsed,
    formatTime,
    stopRecording,
    startRecording,
    error,
    audioUrl,
    audioPlaybackRef,
    authMode,
    authUser,
    setInstrumentOutputVolume
  }

  const sidebarLink = (page, label, icon) => (
    <button
      type="button"
      className={`sl-nav-link ${activePage === page ? 'is-active' : ''}`}
      onClick={() => navigateTo(page)}
      aria-current={activePage === page ? 'page' : undefined}
    >
      <span className="sl-nav-icon" aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </button>
  )

  const renderSidebar = (isPublic = false) => (
    <>
      {mobileNavOpen && (
        <button
          type="button"
          className="sl-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside
        className={[
          'sl-sidebar',
          isPublic ? 'sl-public-sidebar' : '',
          mobileNavOpen ? 'is-open' : ''
        ].filter(Boolean).join(' ')}
        aria-label="Main navigation"
      >
        <button
          className="sl-brand sl-sidebar-brand"
          type="button"
          onClick={() => navigateTo('home')}
        >
          <span className="sl-brand-mark">S</span>
          <span>SingLab</span>
        </button>

        <div className="sl-sidebar-section">
          {sidebarLink('home', 'Home', '\u2302')}
        </div>

        <div className="sl-sidebar-section">
          <span className="sl-sidebar-label">INSTRUMENTS</span>
          {sidebarLink('piano', 'Piano', '\u25A5')}
          {sidebarLink('guitar', 'Guitar', '\u266B')}
          {sidebarLink('bass', 'Bass Guitar', '♬')}
          {sidebarLink('drum-kit', 'Drum Kit', '🥁')}
        </div>

        <div className="sl-sidebar-section">
          <span className="sl-sidebar-label">CREATE</span>
          {sidebarLink('studio', 'Recording Studio', '\u25C9')}
          {sidebarLink('chord-progression', 'Chord Progression Player', '\u266C')}
        </div>

        <div className="sl-sidebar-section">
          <span className="sl-sidebar-label">LEARN</span>
          {sidebarLink('find-key', 'Find Your Key', '\u2315')}
          {sidebarLink('chord-library', 'Chord Library', '\u266B')}
          {sidebarLink('note-finder', 'Note Finder', '\u266A')}
          {sidebarLink('interval-finder', 'Interval Finder', '\u2194')}
          {sidebarLink('scale-finder', 'Scale Finder', '\u266F')}
          {sidebarLink('circle-of-fifths', 'Circle of Fifths', '\u25CE')}
          {sidebarLink('academy', 'Music Theory Academy', '\u266C')}
          {!isPublic && authUser && sidebarLink('dashboard', 'My Learning', '\u25A3')}
          {!isPublic && authUser && sidebarLink('my-music', 'My Music', '\u266B')}
          {sidebarLink('reference-library', 'Reference Library', '\u25A4')}
        </div>

        <div className="sl-sidebar-section">
          <span className="sl-sidebar-label">PRACTICE</span>
          {sidebarLink('ear-training', 'Ear Training', '\u266B')}
          {sidebarLink('practice', 'Interactive Exercises', '\u2727')}
          {sidebarLink('rhythm-studio', 'Rhythm & Tempo Studio', '\u266A')}
        </div>

        <div className="sl-sidebar-bottom">
          {sidebarLink('settings', 'Settings', '\u2699')}

          <button
            type="button"
            className="sl-account-link"
            onClick={() => navigateTo('account')}
          >
            <span className="sl-account-avatar">{accountInitial}</span>
            <span className="sl-account-copy">
              <strong>
                {authUser?.user_metadata?.full_name || 'Your Account'}
              </strong>
              <small>
                {authUser?.email || 'Sign in or create an account'}
              </small>
            </span>
          </button>
        </div>
      </aside>
    </>
  )

  return (
    <div className={`app ${workspacePage ? 'sl-workspace-mode' : 'sl-public-mode'}`}>
      {!workspacePage ? (
        <>
          {renderSidebar(true)}

          <header className="sl-public-header">
            <button
              type="button"
              className="sl-menu-toggle sl-public-menu-toggle"
              aria-label="Open navigation"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
            >
              <span />
              <span />
              <span />
            </button>

            <button
              className="sl-brand"
              type="button"
              onClick={() => navigateTo('home')}
            >
              <span className="sl-brand-mark">S</span>
              <span>SingLab</span>
            </button>

            <nav className="sl-public-nav" aria-label="Main navigation">
              <button type="button" onClick={() => navigateTo('home')}>
                Home
              </button>

              <button
                type="button"
                onClick={() => document.getElementById('singlab-features')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore
              </button>
            </nav>

            <div className="sl-public-actions">
              {authLoading ? (
                <span className="sl-auth-loading">Loading...</span>
              ) : authUser ? (
                <button
                  className="sl-button sl-button-primary"
                  type="button"
                  onClick={() => navigateTo('account')}
                >
                  My Account
                </button>
              ) : (
                <>
                  <button
                    className="sl-button sl-button-quiet"
                    type="button"
                    onClick={() => navigateToAuth('login')}
                  >
                    Log in
                  </button>

                  <button
                    className="sl-button sl-button-primary"
                    type="button"
                    onClick={() => navigateToAuth('signup')}
                  >
                    Create Account
                  </button>
                </>
              )}
            </div>
          </header>

          <main className="sl-public-main">
            <PageContent {...pageContentProps} />
          </main>

          <footer className="sl-public-footer">
            <button
              className="sl-brand"
              type="button"
              onClick={() => navigateTo('home')}
            >
              <span className="sl-brand-mark">S</span>
              <span>SingLab</span>
            </button>

            <span>Made for the love of music.</span>

            <nav aria-label="Footer navigation">
              <button type="button" onClick={() => navigateTo('find-key')}>
                Find Your Key
              </button>
              <button type="button" onClick={() => navigateTo('chord-library')}>
                Chord Library
              </button>
              <button type="button" onClick={() => navigateTo('settings')}>
                Settings
              </button>
            </nav>
          </footer>
        </>
      ) : (
        <div className="sl-workspace">
          {renderSidebar(false)}

          <div className="sl-workspace-content">
            <header className="sl-workspace-header">
              <button
                type="button"
                className="sl-menu-toggle"
                aria-label="Open navigation"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen(true)}
              >
                <span />
                <span />
                <span />
              </button>

              <div className="sl-breadcrumb">
                <span>SingLab</span>
                <span aria-hidden="true">/</span>
                <strong>{pageTitles[activePage] || 'Workspace'}</strong>
              </div>

              <div className="sl-header-actions">
                {!authLoading && !authUser ? (
                  <>
                    <button
                      className="sl-button sl-button-quiet"
                      type="button"
                      onClick={() => navigateToAuth('login')}
                    >
                      Log in
                    </button>

                    <button
                      className="sl-button sl-button-primary"
                      type="button"
                      onClick={() => navigateToAuth('signup')}
                    >
                      Create Account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="sl-header-avatar"
                    onClick={() => navigateTo('account')}
                    aria-label="Open account"
                  >
                    {accountInitial}
                  </button>
                )}
              </div>
            </header>

            <main className="sl-workspace-main">
              <PageContent {...pageContentProps} />
            </main>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
