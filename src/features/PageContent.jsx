
import { lazy, Suspense } from 'react'
import AuthPage from '../AuthPage'
import MyMusicAudioPicker from './my-music/MyMusicAudioPicker'
import { downloadMyMusicAudio } from './my-music/myMusicApi'
import SaveRecordingToMyMusic from './my-music/SaveRecordingToMyMusic'
import './my-music/MyMusic.css'
import './PageLoading.css'
import WorkspaceViewTabs from './workspaces/WorkspaceViewTabs'
import { getRouteViews } from '../routing/routeRegistry'

// Route-level code splitting: each page component loads only when its
// route is first visited, instead of every page being in the initial
// bundle. Home, Find Your Key and Recording Studio stay inline below
// (they render from App-level state), and AuthPage stays eager because
// it is the signed-out fallback on several routes. A chunk that fails
// to load surfaces through the ErrorBoundary in App.jsx.
const SettingsPage = lazy(() => import('../settings/SettingsPage'))
const ChordLibrary = lazy(() =>
  import('./instruments/InstrumentComponents').then(module => ({
    default: module.ChordLibrary
  }))
)
const InstrumentExpansion = lazy(() =>
  import('./instruments/InstrumentExpansion')
)
const DrumKit = lazy(() => import('./instruments/drum-kit/DrumKit'))
const DrumMachine = lazy(() => import('./drum-machine/DrumMachine'))
const Academy = lazy(() => import('./academy/Academy'))
const Practice = lazy(() => import('./practice/Practice'))
const Dashboard = lazy(() => import('./dashboard/Dashboard'))
const ChordProgressionPlayer = lazy(() =>
  import('./music-tools/ChordProgressionPlayer')
)
const ScaleFinder = lazy(() => import('./music-tools/scale-finder/ScaleFinder'))
const ChordFinder = lazy(() => import('./music-tools/chord-finder/ChordFinder'))
const IntervalFinder = lazy(() =>
  import('./music-tools/interval-finder/IntervalFinder')
)
const CircleOfFifths = lazy(() =>
  import('./music-tools/circle-of-fifths/CircleOfFifths')
)
const ReferenceLibrary = lazy(() =>
  import('./reference-library/ReferenceLibrary')
)
const RhythmStudio = lazy(() => import('./rhythm-studio'))
const MyMusic = lazy(() => import('./my-music/MyMusic'))

// Unified Instruments workspace selector: the six instruments.
// "Drums" maps to the drums-kit view; the Drum Kit / Drum Machine
// switch appears as a second tab row when Drums is selected.
const INSTRUMENT_SELECTOR_VIEWS = [
  { id: 'piano', title: 'Piano' },
  { id: 'guitar', title: 'Guitar' },
  { id: 'bass', title: 'Bass Guitar' },
  { id: 'drums', title: 'Drums' },
  { id: 'ukulele', title: 'Ukulele' },
  { id: 'violin', title: 'Violin' }
]

const DRUM_VIEW_TABS = [
  { id: 'drums-kit', title: 'Drum Kit' },
  { id: 'drums-machine', title: 'Drum Machine' }
]

function PageLoadingFallback() {
  return (
    <div className="page-loading" role="status">
      <span className="page-loading-spinner" aria-hidden="true" />
      <span>Loading…</span>
    </div>
  )
}

export default function PageContent({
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
}) {
  // Instruments workspace: both drums views belong to the Drums
  // instrument in the selector.
  const activeInstrument =
    activeView && activeView.startsWith('drums') ? 'drums' : activeView

  const showKey = Boolean(
    keyResult && (keyStatus === 'reliable' || keyStatus === 'plausible')
  )
  const keyConfidenceLabel =
    keyStatus === 'reliable'
      ? 'High confidence'
      : keyStatus === 'plausible'
        ? 'Medium confidence'
        : ''

  return (
    <Suspense fallback={<PageLoadingFallback />}>
      {activePage === 'home' && (
        <>
          <section className="hero">
            <div className="hero-content">
              <span className="eyebrow">SINGLAB</span>
              <h1>Your voice.<span> Your music.</span></h1>
              <p className="hero-description">
                Find your key, explore chords, and make more of your music.
              </p>

              <div className="hero-actions">
                <button
                  className="primary-button"
                  onClick={() => navigateTo('find-key')}
                >
                  Find Your Key <span>→</span>
                </button>

                <button
                  className="secondary-button"
                  onClick={() => navigateTo('studio')}
                >
                  Recording Studio
                </button>
              </div>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="hero-art-center">
                <div className="hero-art-orbit orbit-one" />
                <div className="hero-art-orbit orbit-two" />
                <div className="hero-art-note">♪</div>
              </div>
            </div>
          </section>

          <section className="features-section" id="singlab-features">
            <div className="features-heading">
              <div>
                <span className="eyebrow">EXPLORE SINGLAB</span>
                <h2>What would you like to do?</h2>
              </div>
            </div>

            <div className="feature-grid">
              {featureCards.map(feature => (
                <button
                  className="feature-card"
                  key={feature.id}
                  onClick={() => navigateTo(feature.id)}
                >
                  <span className="feature-number">{feature.number}</span>
                  <span className="feature-title">{feature.title}</span>
                  <span className="feature-description">
                    {feature.description}
                  </span>
                  <span className="feature-arrow">
                    Explore <b>→</b>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {activePage === 'instruments' && (
        <>
          <WorkspaceViewTabs
            className="sl-ws-tabs--scrollable"
            views={INSTRUMENT_SELECTOR_VIEWS}
            activeView={activeInstrument}
            onSelect={viewId =>
              navigateTo(
                'instruments',
                viewId === 'drums' ? 'drums-kit' : viewId
              )
            }
            label="Instruments"
          />

          {activeInstrument === 'drums' && (
            <WorkspaceViewTabs
              views={DRUM_VIEW_TABS}
              activeView={activeView}
              onSelect={viewId => navigateTo('instruments', viewId)}
              label="Drum views"
            />
          )}

          {(activeView === 'piano' || activeView === 'guitar') && (
            <section className="feature-page chord-page">
              <div className="page-heading">
                <button className="back-link" onClick={() => navigateTo('home')}>
                  ← Home
                </button>
                <span className="eyebrow">SINGLAB INSTRUMENTS</span>
                <h1>{activeView === 'piano' ? 'Piano' : 'Guitar'}</h1>
              </div>
              <ChordLibrary
                key={activeView}
                initialInstrument={activeView}
              />
            </section>
          )}

          {(activeView === 'bass' ||
            activeView === 'ukulele' ||
            activeView === 'violin') && (
            <InstrumentExpansion key={activeView} instrument={activeView} />
          )}

          {activeView === 'drums-kit' && <DrumKit />}

          {activeView === 'drums-machine' && (
            <DrumMachine user={authUser} navigateTo={navigateTo} />
          )}
        </>
      )}

      {activePage === 'studio' && activeView === 'record' && (
        <WorkspaceViewTabs
          views={getRouteViews('studio')}
          activeView={activeView}
          onSelect={viewId => navigateTo('studio', viewId)}
          label="Studio"
        />
      )}

      {activePage === 'studio' && activeView === 'find-key' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB TOOL</span>
            <h1>Find Your Key</h1>
          </div>

          <section className="key-section" id="find-key">
            <div className="find-key-card">
              <div className="key-controls">
                <span className="eyebrow">FULL RECORDING ANALYSIS</span>
                <h2>Find Your Key</h2>
                <p>
                  Record yourself singing a song section — 30 seconds or longer
                  works best. We analyse the complete recording when you stop.
                </p>

                <button
                  className={`find-key-button ${keyListening ? 'stop-button' : ''}`}
                  onClick={keyListening ? stopKeyListening : startKeyListening}
                  disabled={keyStarting || keyAnalysing}
                >
                  {keyListening
                    ? '■ Stop & Analyse'
                    : keyAnalysing
                      ? 'Analysing…'
                      : keyStarting
                        ? 'Starting...'
                        : 'Start Recording'}
                </button>

                {keyListening && (
                  <span className="key-recording-time">
                    {formatKeyTime(keyElapsed)} — recording voice
                  </span>
                )}

                <MyMusicAudioPicker
                  user={authUser}
                  onSignIn={() => navigateTo('account')}
                  heading="…or analyse a recording from My Music"
                  selectLabel="Analyse this recording"
                  disabled={keyListening || keyStarting || keyAnalysing}
                  onSelect={async ({ item, url }) => {
                    const blob = await downloadMyMusicAudio(item, url)
                    analyseAudioBlob(blob)
                  }}
                />

                {keyAnalysing && (
                  <div className="key-analysis-progress">
                    <div className="key-progress-track">
                      <div
                        className="key-progress-fill"
                        style={{ width: `${Math.round(keyProgress)}%` }}
                      />
                    </div>
                    <span>Analysing complete recording… {Math.round(keyProgress)}%</span>
                    <button
                      type="button"
                      className="key-cancel-button"
                      onClick={cancelKeyAnalysis}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {keyError && (
                  <div className="key-error" role="alert">
                    {keyError}
                  </div>
                )}

                {keyMessage && !keyError && (
                  <div className="key-message" role="status">
                    {keyMessage}
                  </div>
                )}

                {showKey && keyConfidenceLabel && (
                  <div className="key-confidence" role="status">
                    {keyConfidenceLabel}
                  </div>
                )}

                {showKey && keyCandidates?.length > 1 && (
                  <div className="key-alternatives">
                    <span>Also possible:</span>
                    <ul>
                      {keyCandidates.slice(1, 3).map(candidate => (
                        <li key={candidate.name}>{candidate.name}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {keyAudioUrl && (
                  <div className="key-playback">
                    <span>Your recording</span>
                    <audio
                      controls
                      src={keyAudioUrl}
                      ref={keyAudioPlaybackRef}
                    />
                  </div>
                )}
              </div>

              <div
                className={`key-result-orb ${keyListening || keyAnalysing ? 'is-listening' : ''} ${showKey ? 'has-result' : ''}`}
                aria-live="polite"
              >
                <span className="orb-label">
                  {showKey
                    ? 'SONG KEY'
                    : keyAnalysing
                      ? 'ANALYSING'
                      : keyListening
                        ? 'RECORDING'
                        : 'YOUR KEY'}
                </span>
                <strong>
                  {showKey
                    ? keyResult.tonic
                    : keyAnalysing
                      ? '…'
                      : keyListening
                        ? '●'
                        : '—'}
                </strong>
                <span className="orb-mode">
                  {showKey
                    ? keyResult.mode
                    : keyAnalysing
                      ? `${Math.round(keyProgress)}%`
                      : keyListening
                        ? 'Recording voice'
                        : 'Waiting'}
                </span>
              </div>
            </div>
          </section>
        </section>
      )}

      {activePage === 'studio' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB STUDIO</span>
            <h1>Recording Studio</h1>
          </div>

          <section className="studio-section" id="studio">
            <div className="studio">
              <div className="studio-top">
                <div>
                  <span className="eyebrow">SINGLAB</span>
                  <h3>Voice Recording</h3>
                </div>
                <span
                  className={`live-dot ${recording ? 'active' : ''}`}
                  role="status"
                >
                  ● {status}
                </span>
              </div>

              <div className="microphone">
                <div className={`mic-icon ${recording ? 'mic-active' : ''}`}>
                  🎙
                </div>
                <div className="timer">{formatTime(elapsed)}</div>
                <div className={`waveform ${recording ? 'recording-waveform' : ''}`}>
                  {Array.from({ length: 35 }).map((_, index) => (
                    <div
                      key={index}
                      className="wave-bar"
                      style={{
                        height: `${8 + Math.abs(Math.sin(index * 0.7)) * 35}%`
                      }}
                    />
                  ))}
                </div>
              </div>

              <button
                className={`record-button ${recording ? 'stop-button' : ''}`}
                onClick={recording ? stopRecording : startRecording}
                disabled={status === 'CONNECTING'}
              >
                {recording ? '■ Stop Recording' : '● Start Recording'}
              </button>

              <MyMusicAudioPicker
                user={authUser}
                onSignIn={() => navigateTo('account')}
                heading="Import a recording from My Music"
                selectLabel="Import to studio"
                disabled={recording}
                onSelect={({ item, url }) => importLibraryAudio({ item, url })}
              />

              {error && (
                <div className="error-message" role="alert">{error}</div>
              )}

              {audioUrl && (
                <div className="playback">
                  {audioSourceLabel && (
                    <p className="mm-save-recording">
                      Imported from My Music:{' '}
                      <strong>{audioSourceLabel}</strong> — your original
                      stays untouched in My Music.
                    </p>
                  )}
                  <audio ref={audioPlaybackRef} controls src={audioUrl} />
                  <a href={audioUrl} download="singlab-recording.webm">
                    Download Recording
                  </a>
                  {authUser && audioBlob ? (
                    <SaveRecordingToMyMusic
                      blob={audioBlob}
                      durationSeconds={audioDurationSeconds}
                      user={authUser}
                      navigateTo={navigateTo}
                    />
                  ) : audioBlob ? (
                    <p className="mm-save-recording">
                      Sign in to save recordings permanently to My Music.
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          </section>
        </section>
      )}

      {activePage === 'my-music' && (
        authUser ? (
          <section className="feature-page">
            <div className="page-heading">
              <button className="back-link" onClick={() => navigateTo('home')}>
                ← Home
              </button>
              <span className="eyebrow">SINGLAB LIBRARY</span>
              <h1>My Music</h1>
            </div>
            <MyMusic user={authUser} />
          </section>
        ) : (
          <AuthPage
            initialMode={authMode || 'login'}
            onBack={() => navigateTo('home')}
          />
        )
      )}

      {activePage === 'learn' && (
        <>
          <WorkspaceViewTabs
            className="sl-ws-tabs--scrollable"
            views={getRouteViews('learn')}
            activeView={activeView}
            onSelect={viewId => navigateTo('learn', viewId)}
            label="Learn"
          />

          {activeView === 'academy' && (
            <Academy user={authUser} onSignIn={() => navigateTo('account')} />
          )}

          {activeView === 'my-learning' &&
            (authUser ? (
              <Dashboard user={authUser} navigateTo={navigateTo} />
            ) : (
              <AuthPage
                initialMode={authMode || 'login'}
                onBack={() => navigateTo('home')}
              />
            ))}

          {activeView === 'exercises' && (
            <section className="feature-page">
              <button className="back-link" onClick={() => navigateTo('home')}>
                ← Home
              </button>
              <Practice user={authUser} />
            </section>
          )}

          {activeView === 'rhythm' && (
            <section className="feature-page">
              <button className="back-link" onClick={() => navigateTo('home')}>
                ← Home
              </button>
              <RhythmStudio />
            </section>
          )}
        </>
      )}

      {activePage === 'music-tools' && activeView === 'chord-progression' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Chord Progression Player</h1>
          </div>
          <ChordProgressionPlayer />
        </section>
      )}

      {activePage === 'music-tools' && (
        <>
          <WorkspaceViewTabs
            views={getRouteViews('music-tools')}
            activeView={activeView}
            onSelect={viewId => navigateTo('music-tools', viewId)}
            label="Music Tools"
          />

          {activeView === 'scales' && (
            <section className="feature-page">
              <div className="page-heading">
                <button className="back-link" onClick={() => navigateTo('home')}>
                  ← Home
                </button>
                <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
                <h1>Scale Finder</h1>
              </div>
              <ScaleFinder />
            </section>
          )}

          {activeView === 'intervals' && (
            <section className="feature-page">
              <button className="back-link" onClick={() => navigateTo('home')}>
                ← Home
              </button>
              <IntervalFinder />
            </section>
          )}

          {activeView === 'circle' && (
            <section className="feature-page">
              <button className="back-link" onClick={() => navigateTo('home')}>
                ← Home
              </button>
              <CircleOfFifths />
            </section>
          )}

          {activeView === 'reference' && (
            <section className="feature-page">
              <button className="back-link" onClick={() => navigateTo('home')}>
                ← Home
              </button>
              <ReferenceLibrary />
            </section>
          )}
        </>
      )}

      {false && activePage === 'practice' && (
        <section className="feature-page">
          <button className="back-link" onClick={() => navigateTo('home')}>
            ← Home
          </button>
          <Practice user={authUser} />
        </section>
      )}

      {false && activePage === 'rhythm-studio' && (
        <section className="feature-page">
          <button className="back-link" onClick={() => navigateTo('home')}>
            ← Home
          </button>
          <RhythmStudio />
        </section>
      )}

      {activePage === 'music-tools' && activeView === 'chord-finder' && (
        <section className="feature-page">
          <button className="back-link" onClick={() => navigateTo('home')}>
            ← Home
          </button>
          <ChordFinder user={authUser} onSignIn={() => navigateTo('account')} />
        </section>
      )}

      {activePage === 'account' && (
        <AuthPage
          initialMode={authMode}
          onBack={() => navigateTo('home')}
        />
      )}

      {activePage === 'settings' && (
        authUser ? (
          <SettingsPage
            user={authUser}
            onBack={() => navigateTo('home')}
            onPlaybackVolumeChange={setInstrumentOutputVolume}
          />
        ) : (
          <AuthPage
            initialMode={authMode || 'login'}
            onBack={() => navigateTo('home')}
          />
        )
      )}
    </Suspense>
  )
}
