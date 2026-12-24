
import AuthPage from '../AuthPage'
import SettingsPage from '../settings/SettingsPage'
import { ChordLibrary } from './instruments/InstrumentComponents'
import InstrumentWorkspace from './instruments/InstrumentWorkspace'
import RhythmStudio from './rhythm-studio'
import ChordProgressionPlayer from './music-tools/ChordProgressionPlayer'
import NoteFinder from './music-tools/note-finder/NoteFinder'
import IntervalFinder from './music-tools/interval-finder/IntervalFinder'
import ScaleFinder from './music-tools/scale-finder/ScaleFinder'
import CircleOfFifths from './music-tools/circle-of-fifths/CircleOfFifths'
import EarTraining from './music-tools/ear-training/EarTraining'
import Academy from './academy/Academy'
import Practice from './practice/Practice'
import ReferenceLibrary from './reference-library/ReferenceLibrary'

export default function PageContent({
  activePage,
  navigateTo,
  featureCards,
  keyListening,
  keyStarting,
  keyError,
  keyResult,
  startKeyListening,
  stopKeyListening,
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
}) {
  const keyParts = keyResult ? keyResult.split(' ') : []

  return (
    <>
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

      {(activePage === 'piano' || activePage === 'guitar') && (
        <section className="feature-page chord-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB INSTRUMENTS</span>
            <h1>{activePage === 'piano' ? 'Piano' : 'Guitar'}</h1>
          </div>

          <InstrumentWorkspace
            key={activePage}
            instrument={activePage}
          />
        </section>
      )}

      {activePage === 'find-key' && (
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
                <span className="eyebrow">LIVE ANALYSIS</span>
                <h2>Find Your Key</h2>

                <button
                  className={`find-key-button ${keyListening ? 'stop-button' : ''}`}
                  onClick={keyListening ? stopKeyListening : startKeyListening}
                  disabled={keyStarting}
                >
                  {keyListening
                    ? '■ Stop Listening'
                    : keyStarting
                      ? 'Starting...'
                      : 'Start Recording'}
                </button>

                {keyError && (
                  <div className="key-error" role="alert">
                    {keyError}
                  </div>
                )}
              </div>

              <div
                className={`key-result-orb ${keyListening ? 'is-listening' : ''} ${keyResult ? 'has-result' : ''}`}
                aria-live="polite"
              >
                <span className="orb-label">
                  {keyResult ? 'SONG KEY' : keyListening ? 'LISTENING' : 'YOUR KEY'}
                </span>
                <strong>
                  {keyResult ? keyParts[0] : keyListening ? '...' : '—'}
                </strong>
                <span className="orb-mode">
                  {keyResult
                    ? keyParts[1]
                    : keyListening
                      ? 'Analysing voice'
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
                <span className={`live-dot ${recording ? 'active' : ''}`}>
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

              {error && (
                <div className="error-message" role="alert">{error}</div>
              )}

              {audioUrl && (
                <div className="playback">
                  <audio ref={audioPlaybackRef} controls src={audioUrl} />
                  <a href={audioUrl} download="singlab-recording.webm">
                    Download Recording
                  </a>
                </div>
              )}
            </div>
          </section>
        </section>
      )}

      {activePage === 'rhythm-studio' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB TOOL</span>
            <h1>Rhythm & Tempo Studio</h1>
            <p>Find your groove, build your timing, and practise with confidence.</p>
          </div>
          <RhythmStudio />
        </section>
      )}

      {activePage === 'chord-library' && (
        <section className="feature-page chord-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB REFERENCE</span>
            <h1>Chord Library</h1>
          </div>
          <ChordLibrary />
        </section>
      )}

      {activePage === 'chord-progression' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Chord Progression Player</h1>
            <p>Build chord progressions, experiment with sounds, and explore your music.</p>
          </div>

          <ChordProgressionPlayer />
        </section>
      )}

      {activePage === 'note-finder' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Note Finder</h1>
            <p>Discover notes and find where to play them on the piano and guitar.</p>
          </div>

          <NoteFinder />
        </section>
      )}

      {activePage === 'interval-finder' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Interval Finder</h1>
            <p>Choose two notes, hear them, and discover the distance between them.</p>
          </div>

          <IntervalFinder />
        </section>
      )}

      {activePage === 'scale-finder' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Scale Finder</h1>
            <p>Explore musical scales, discover their notes, and hear how they sound.</p>
          </div>

          <ScaleFinder />
        </section>
      )}

      {activePage === 'circle-of-fifths' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Circle of Fifths</h1>
            <p>Explore musical keys and discover how they relate to one another.</p>
          </div>

          <CircleOfFifths />
        </section>
      )}

      {activePage === 'ear-training' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB MUSIC TOOLS</span>
            <h1>Ear Training</h1>
            <p>Train your ears to recognise notes, intervals, and chords.</p>
          </div>

          <EarTraining />
        </section>
      )}

      {activePage === 'practice' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB PRACTICE</span>
            <h1>Interactive Exercises</h1>
            <p>Listen, identify, and build your musical skills through practice.</p>
          </div>

          <Practice />
        </section>
      )}

      {activePage === 'academy' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB LEARN</span>
            <h1>Music Theory Academy</h1>
          </div>

          <Academy />
        </section>
      )}

      {activePage === 'reference-library' && (
        <section className="feature-page">
          <div className="page-heading">
            <button className="back-link" onClick={() => navigateTo('home')}>
              ← Home
            </button>
            <span className="eyebrow">SINGLAB REFERENCE</span>
            <h1>Reference Library</h1>
            <p>Explore musical notes, chords, intervals, scales, and essential terms.</p>
          </div>

          <ReferenceLibrary />
        </section>
      )}

      {activePage === 'account' && (
        <AuthPage
          initialMode={authMode}
          onBack={() => navigateTo('home')}
        />
      )}

      {activePage === 'settings' && (
        <SettingsPage
          user={authUser}
          onBack={() => navigateTo('home')}
          onPlaybackVolumeChange={setInstrumentOutputVolume}
        />
      )}
    </>
  )
}
