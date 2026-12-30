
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
      // Studio now contains both recording and key analysis. Stop active
      // capture when switching between its tabs as well as when leaving it.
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
      <span className="sl-nav-icon" aria-hidden="true">{route.icon}</span>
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
