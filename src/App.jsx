
import {
  PREFERENCES_CHANGED_EVENT,
  PREFERENCES_STORAGE_KEY,
  applyPreferencesToDocument,
  readPreferences
} from './settings/preferences'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { parseOAuthReturnParams } from './authOAuthReturn'
import { setInstrumentOutputVolume } from './audio/audioEngine'
import useKeyFinder from './features/key-finder/useKeyFinder'
import useRecordingStudio from './features/recording/useRecordingStudio'
import PageContent from './features/PageContent'
import ErrorBoundary from './ErrorBoundary.jsx'
import {
  DEFAULT_PAGE,
  ROUTE_GROUPS,
  buildRouteHash,
  getBreadcrumbTitle,
  getFeaturedRoutes,
  getNavRoutes,
  getRouteFromHash,
  parseRouteTarget
} from './routing/routeRegistry'
import MobileTabBar from './features/navigation/MobileTabBar'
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

const NAV_ICON_CONTENT = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
  instruments: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 5v8m4-8v8m4-8v8M8 13h8" /></>,
  'music-lab': <><path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7" /><circle cx="8" cy="15" r="1" /><circle cx="11" cy="11" r="1" /><circle cx="14" cy="13" r="1" /></>,
  'chord-finder': <><path d="M4 5h16M4 12h16M4 19h16" /><path d="M8 3v4m8-4v4M8 10v4m8-4v4M8 17v4m8-4v4" /></>,
  'chord-progression-player': <><path d="M4 17V7m5 10V4m5 13V9m5 8V6" /><path d="M2 20h20" /></>,
  'my-learning': <><path d="M3 5.5A3.5 3.5 0 0 1 6.5 2H20v17H6.5A3.5 3.5 0 0 0 3 22z" /><path d="M3 5.5v13A3.5 3.5 0 0 1 6.5 15H20M8 6h8" /></>,
  'rhythm-studio': <><path d="M3 12h3l2-7 4 14 3-10 2 3h4" /></>,
  'ear-training': <><path d="M3 11a9 9 0 1 1 18 0c0 3-2 4-4 5s-2 4-5 4-4-2-4-4" /><path d="M9 11a3 3 0 0 1 6 0c0 2-2 2-2 4" /></>,
  'find-key': <><rect x="8" y="2" width="8" height="14" rx="4" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" /></>,
  'recording-studio': <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></>,
  learn: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3 3 9 3 12 0v-5m4-2v7" /></>,
  'instrumentalist-marketplace': <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 8a3 3 0 0 0-2-2.8M20 14a4 4 0 0 1 2 3v2" /></>,
  'personal-vocal-key': <><rect x="8" y="2" width="8" height="13" rx="4" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8M18 4l2-2" /></>,
  'vocal-practice-coach': <><path d="M3 12h3l2-6 4 12 3-8 2 2h4" /><path d="M12 3v2" /></>,
  'flat-note-detection': <><path d="M3 8h4l2-4 4 12 3-6 2 2h3" /><path d="m16 17 2 2 2-2" /></>,
  'sing-and-play': <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" /><path d="M18 2v4m-2-2h4" /></>,
  'install-app': <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 17v4h14v-4" /></>,
  'my-music': <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  settings: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2" /><circle cx="15" cy="17" r="2" /></>
}

function NavIcon({ routeId }) {
  const content = NAV_ICON_CONTENT[routeId]
  if (!content) return null

  return (
    <svg
      className="sl-nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {content}
    </svg>
  )
}

function getPageFromHash() {
  return getRouteFromHash(window.location.hash)
}

function App() {
  const [activePage, setActivePage] = useState(() => getPageFromHash().routeId)
  const [activeView, setActiveView] = useState(() => getPageFromHash().viewId)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [authMode, setAuthMode] = useState(
    new URLSearchParams(window.location.search).get('auth') === 'signup'
      ? 'signup'
      : 'login'
  )

  const [authUser, setAuthUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Captured on first render, while any OAuth-return tokens are still
  // in the URL (supabase-js clears them once the session is restored).
  const oauthReturnRef = useRef(undefined)
  if (oauthReturnRef.current === undefined) {
    oauthReturnRef.current = parseOAuthReturnParams(window.location.hash)
  }

  const {
    recording,
    elapsed,
    audioUrl,
    audioBlob,
    audioDurationSeconds,
    audioPlaybackRef,
    error,
    status,
    formatTime,
    stopRecording,
    startRecording,
    audioSourceLabel,
    importLibraryAudio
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
    analyseAudioBlob,
    startKeyListening,
    stopKeyListening,
    cancelKeyFinder,
    cancelKeyAnalysis,
    keyListeningRef,
    formatKeyTime
  } = useKeyFinder()

  // Apply saved appearance/audio preferences before first paint so the
  // whole app (not just the Settings page) starts with the user's choices.
  useLayoutEffect(() => {
    const preferences = readPreferences()
    applyPreferencesToDocument(preferences)
    setInstrumentOutputVolume(preferences.playbackVolume / 100)
  }, [])

  useEffect(() => {
    const applyPlaybackVolume = volume => {
      const safeVolume = Math.min(1, Math.max(0, Number(volume) || 0))
      setInstrumentOutputVolume(safeVolume)
      document.querySelectorAll('audio').forEach(element => {
        try {
          element.volume = safeVolume
        } catch {
          // A media element may be detached or restricted; ignore it.
        }
      })
    }

    const handlePreferencesChanged = event => {
      const preferences = event.detail || readPreferences()
      applyPreferencesToDocument(preferences)
      applyPlaybackVolume(preferences.playbackVolume / 100)
    }

    const handleStorage = event => {
      if (event.key !== PREFERENCES_STORAGE_KEY) return
      handlePreferencesChanged({ detail: readPreferences() })
    }

    // Covers media elements created after a preference change (My Music,
    // Academy recordings, Chord Finder previews, …) as they start playing.
    const handlePlay = event => {
      const element = event.target
      if (!(element instanceof HTMLMediaElement)) return
      try {
        element.volume = readPreferences().playbackVolume / 100
      } catch {
        // Ignore detached/restricted media elements.
      }
    }

    window.addEventListener(PREFERENCES_CHANGED_EVENT, handlePreferencesChanged)
    window.addEventListener('storage', handleStorage)
    window.addEventListener('play', handlePlay, true)

    return () => {
      window.removeEventListener(PREFERENCES_CHANGED_EVENT, handlePreferencesChanged)
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('play', handlePlay, true)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    let initialSessionResolved = false

    // Subscribe first so no auth event (including the INITIAL_SESSION /
    // SIGNED_IN that follows an OAuth redirect return) can be missed.
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return

      initialSessionResolved = true
      setAuthUser(session?.user ?? null)
      setAuthLoading(false)
    })

    // Fallback in case no auth event fires. If the event handler above
    // resolved first, its result stands — a stale storage read must
    // never overwrite a just-restored OAuth session with null.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted || initialSessionResolved) return

        if (error) console.error(error)

        setAuthUser(data?.session?.user ?? null)
        setAuthLoading(false)
      })
      .catch(() => {})

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])



  // Accepts a canonical route id, a `route/view` pair, a legacy alias
  // (e.g. 'drum-machine'), or a route id plus an explicit view.
  const navigateTo = (page, view) => {
    const target = parseRouteTarget(page, view) || {
      routeId: DEFAULT_PAGE,
      viewId: null
    }
    const nextPage = target.routeId
    const nextView = target.viewId

    if (nextPage !== activePage || nextView !== activeView) {
      // Stop active capture when navigating away from recording or key analysis.
      if (keyListeningRef.current) cancelKeyFinder()
      if (recording) stopRecording()
    }

    setActivePage(nextPage)
    setActiveView(nextView)

    window.history.pushState(
      {},
      '',
      nextPage === 'home'
        ? window.location.pathname
        : `${window.location.pathname}#${buildRouteHash(nextPage, nextView)}`
    )

    setMobileNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navigateToRef = useRef(null)
  useEffect(() => {
    navigateToRef.current = navigateTo
  })

  // After an OAuth / magic-link / recovery return, land on the account
  // page rather than wherever the token hash left the router (the
  // default page). Navigating also scrubs the tokens from the address
  // bar. Provider errors are handed to AuthPage via sessionStorage.
  useEffect(() => {
    if (authLoading) return

    const oauthReturn = oauthReturnRef.current
    if (!oauthReturn?.hasOAuthReturn) return

    oauthReturnRef.current = null

    if (oauthReturn.errorDescription) {
      try {
        window.sessionStorage.setItem(
          'singlab-auth-error',
          oauthReturn.errorDescription
        )
      } catch {
        // Storage unavailable — landing on the account page still applies.
      }
    }

    navigateToRef.current?.('account')
  }, [authLoading, authUser])

  const navigateToAuth = mode => {
    setAuthMode(mode)
    setActivePage('account')
    setActiveView(null)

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
      const { routeId, viewId } = getPageFromHash()
      setActivePage(routeId)
      setActiveView(viewId)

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

  const featureCards = getFeaturedRoutes().map((route, index) => ({
    id: route.id,
    number: String(index + 1).padStart(2, '0'),
    title: route.title,
    description: route.description
  }))

  const accountInitial = (
    authUser?.user_metadata?.full_name ||
    authUser?.email ||
    'S'
  ).charAt(0).toUpperCase()

  const workspacePage = activePage !== 'home' && activePage !== 'account'

  const pageContentProps = {
    activePage,
    activeView,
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
    analyseAudioBlob,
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
    audioBlob,
    audioDurationSeconds,
    audioSourceLabel,
    importLibraryAudio,
    audioPlaybackRef,
    authMode,
    authUser,
    setInstrumentOutputVolume
  }

  const sidebarLink = route => (
    <button
      key={route.id}
      type="button"
      className={`sl-nav-link ${activePage === route.id ? 'is-active' : ''}`}
      onClick={() => navigateTo(route.id)}
      aria-current={activePage === route.id ? 'page' : undefined}
    >
      <NavIcon routeId={route.id} />
      <span>{route.title}</span>
    </button>
  )

  const visibleNavRoutes = (groupId, isPublic) =>
    getNavRoutes(groupId).filter(
      route =>
        (!route.requiresAuth || authUser) &&
        !(route.hideInPublicNav && isPublic)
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

        {ROUTE_GROUPS.filter(group => group.id !== 'bottom').map(group => (
          <div className={`sl-sidebar-section sl-sidebar-section-${group.id}`} key={group.id}>
            {group.label && (
              <span className="sl-sidebar-label">{group.label}</span>
            )}
            {visibleNavRoutes(group.id, isPublic).map(route =>
              sidebarLink(route)
            )}
          </div>
        ))}

        <div className="sl-sidebar-bottom">
          {visibleNavRoutes('bottom', isPublic).map(route =>
            sidebarLink(route)
          )}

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
            <ErrorBoundary key={`${activePage}-${activeView}`}>
              <PageContent {...pageContentProps} />
            </ErrorBoundary>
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
                <strong>{getBreadcrumbTitle(activePage, activeView)}</strong>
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
              <ErrorBoundary key={`${activePage}-${activeView}`}>
                <PageContent {...pageContentProps} />
              </ErrorBoundary>
            </main>
          </div>

          <MobileTabBar
            activePage={activePage}
            activeView={activeView}
            navigateTo={navigateTo}
            onMore={() => setMobileNavOpen(true)}
          />
        </div>
      )}
    </div>
  )
}

export default App
