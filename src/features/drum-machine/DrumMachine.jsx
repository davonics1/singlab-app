import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DRUM_PADS } from '../instruments/drum-kit/drumKitSounds'
import { createDrumKitAudioEngine } from '../instruments/drum-kit/drumKitAudio'
import '../instruments/drum-kit/DrumKit.css'
import {
  formatDuration,
  formatFileSize,
  getMyMusicPlaybackUrl,
  listMyMusicItems
} from '../my-music/myMusicApi'
import {
  SAMPLE_PAD_COUNT,
  SAMPLE_PAD_KEYS,
  assignmentFromMyMusicItem,
  loadPadAssignments,
  savePadAssignments
} from './drumMachineSamples'
import {
  readPreferences,
  updatePreferences
} from '../../settings/preferences'
import './DrumMachine.css'

// Signed playback URLs last 60 minutes (see the my-music Edge Function);
// refresh a pad's cached URL well before that so triggers stay instant.
const SIGNED_URL_REFRESH_MS = 50 * 60 * 1000

export default function DrumMachine({ user, navigateTo }) {
  const engineRef = useRef(null)
  const [activePads, setActivePads] = useState([])
  const [masterVolume, setMasterVolume] = useState(
    () => readPreferences().playbackVolume / 100
  )
  const [ready, setReady] = useState(false)

  const [assignments, setAssignments] = useState(() =>
    loadPadAssignments(user?.id)
  )
  const assignmentsRef = useRef(assignments)
  const masterVolumeRef = useRef(masterVolume)

  // padIndex -> { itemId, url, fetchedAt, audio }
  const sampleCacheRef = useRef(new Map())
  // padIndex -> generation counter, bumped whenever a pad's audio is
  // released (assign/clear/unmount) so in-flight triggers can tell their
  // sample is stale and must not play.
  const padTokensRef = useRef(new Map())
  const previewRef = useRef(null)
  // Bumped by stopPreview so an in-flight preview fetch started before a
  // close/stop cannot begin playing afterwards.
  const previewGenRef = useRef(0)
  // True while mounted. Set false in the unmount cleanup (and true again
  // if Strict Mode re-runs the mount effect) so async work that resolves
  // after unmount can neither cache audio nor start playback. Generation
  // tokens are still bumped on cleanup, so requests captured before a
  // Strict Mode remount stay invalidated even after mounted flips back.
  const mountedRef = useRef(false)

  const [sampleError, setSampleError] = useState('')

  const [browserPadIndex, setBrowserPadIndex] = useState(null)
  const [libraryItems, setLibraryItems] = useState(null)
  const [libraryLoading, setLibraryLoading] = useState(false)
  const [libraryError, setLibraryError] = useState('')
  const [librarySearch, setLibrarySearch] = useState('')
  const [previewingId, setPreviewingId] = useState(null)

  const stopPreview = useCallback(() => {
    previewGenRef.current += 1
    if (previewRef.current) {
      try {
        previewRef.current.pause()
        previewRef.current.removeAttribute('src')
        previewRef.current.load()
      } catch {
        // Already stopped.
      }
      previewRef.current = null
    }
    setPreviewingId(null)
  }, [])

  // Built-in kit engine (same sounds/engine as the Drum Kit page).
  useEffect(() => {
    const engine = createDrumKitAudioEngine({
      initialVolume: readPreferences().playbackVolume / 100
    })
    engineRef.current = engine
    setReady(true)

    // Built-in samples load lazily (first strike, or hover/focus intent
    // via warmBuiltInPad) instead of fetching every pad/layer on mount.

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  // Load this user's assignments whenever the signed-in user changes.
  useEffect(() => {
    assignmentsRef.current = loadPadAssignments(user?.id)
    setAssignments(assignmentsRef.current)
    setBrowserPadIndex(null)
    setSampleError('')
    stopPreview()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  useEffect(() => {
    assignmentsRef.current = assignments
  }, [assignments])

  useEffect(() => {
    masterVolumeRef.current = masterVolume
  }, [masterVolume])

  // Mounted-state lifecycle: on unmount (including Strict Mode's
  // simulated unmount) invalidate every pending pad request and preview
  // request, then release all audio. Tokens are bumped for all pads —
  // not just cached ones — so triggers awaiting a signed URL for a pad
  // with no cache entry yet are invalidated too.
  useEffect(() => {
    mountedRef.current = true
    const cache = sampleCacheRef.current
    const padTokens = padTokensRef.current
    const preview = previewRef
    return () => {
      mountedRef.current = false
      for (let padIndex = 0; padIndex < SAMPLE_PAD_COUNT; padIndex += 1) {
        padTokens.set(padIndex, (padTokens.get(padIndex) || 0) + 1)
      }
      previewGenRef.current += 1
      cache.forEach(entry => {
        try {
          entry.audio.pause()
          entry.audio.removeAttribute('src')
          entry.audio.load()
        } catch {
          // Already stopped.
        }
      })
      cache.clear()
      if (preview.current) {
        try {
          preview.current.pause()
          preview.current.removeAttribute('src')
          preview.current.load()
        } catch {
          // Already stopped.
        }
        preview.current = null
      }
    }
  }, [])

  const flashPad = useCallback(padId => {
    setActivePads(current => [...current, padId])
    window.setTimeout(() => {
      setActivePads(current => {
        const index = current.indexOf(padId)
        if (index === -1) return current
        return current.filter((_, i) => i !== index)
      })
    }, 140)
  }, [])

  const strikeBuiltIn = useCallback(
    async (padId, velocity = 0.85) => {
      const engine = engineRef.current
      if (!engine) return

      flashPad(padId)

      try {
        await engine.play(padId, velocity)
      } catch (error) {
        console.error(`Could not play ${padId}:`, error)
      }
    },
    [flashPad]
  )

  // Intent warming for built-in pads (My Music sample pads are
  // unaffected): start loading the 'hard' layer their strikes use when
  // a pad is hovered or focused, instead of preloading everything.
  const warmBuiltInPad = useCallback(padId => {
    engineRef.current?.preloadPad(padId, 'hard').catch(() => {})
  }, [])

  const ensureSampleEntry = useCallback(async (padIndex, assignment, force = false) => {
    const cached = sampleCacheRef.current.get(padIndex)
    const isFresh =
      cached &&
      cached.itemId === assignment.itemId &&
      Date.now() - cached.fetchedAt < SIGNED_URL_REFRESH_MS

    if (isFresh && !force) return cached

    const url = await getMyMusicPlaybackUrl(assignment.itemId)
    // The component may have unmounted, or the pad may have been
    // reassigned/cleared, while the signed URL was in flight; never
    // cache (or hand back as cached) a stale/new Audio in that case.
    if (
      !mountedRef.current ||
      assignmentsRef.current[padIndex]?.itemId !== assignment.itemId
    ) {
      return { itemId: assignment.itemId, url, fetchedAt: Date.now(), audio: new Audio() }
    }
    const entry = {
      itemId: assignment.itemId,
      url,
      fetchedAt: Date.now(),
      audio: cached?.audio || new Audio()
    }
    entry.audio.preload = 'none'
    entry.audio.volume = masterVolumeRef.current
    sampleCacheRef.current.set(padIndex, entry)
    return entry
  }, [])

  // Stop a pad's audio, release its media resource and drop its cached
  // signed URL. Bumping the pad generation also invalidates any trigger
  // still awaiting its signed URL, preventing stale playback.
  const releasePadAudio = useCallback(padIndex => {
    padTokensRef.current.set(
      padIndex,
      (padTokensRef.current.get(padIndex) || 0) + 1
    )
    const entry = sampleCacheRef.current.get(padIndex)
    if (!entry) return
    try {
      entry.audio.pause()
      entry.audio.removeAttribute('src')
      entry.audio.load()
    } catch {
      // Already stopped.
    }
    sampleCacheRef.current.delete(padIndex)
  }, [])

  const strikeSamplePad = useCallback(
    async padIndex => {
      const assignment = assignmentsRef.current[padIndex]
      if (!assignment) return

      const token = padTokensRef.current.get(padIndex) || 0
      const isCurrent = () =>
        mountedRef.current &&
        (padTokensRef.current.get(padIndex) || 0) === token &&
        assignmentsRef.current[padIndex]?.itemId === assignment.itemId

      flashPad(`sample-${padIndex}`)
      setSampleError('')

      const attemptPlay = async force => {
        const entry = await ensureSampleEntry(padIndex, assignment, force)
        // Pad was reassigned/cleared (or released) during the async
        // signed-URL fetch: drop this trigger instead of playing stale
        // audio. The detached entry was never cached.
        if (!isCurrent()) return
        if (entry.audio.getAttribute('src') !== entry.url) {
          entry.audio.src = entry.url
        }
        entry.audio.volume = masterVolumeRef.current
        entry.audio.currentTime = 0
        await entry.audio.play()
        // Released mid-play: make sure nothing keeps sounding.
        if (!isCurrent()) {
          try {
            entry.audio.pause()
          } catch {
            // Already stopped.
          }
        }
      }

      try {
        await attemptPlay(false)
      } catch {
        if (!isCurrent()) return
        // Cached URL may have expired early; refresh once and retry.
        try {
          await attemptPlay(true)
        } catch (error) {
          if (isCurrent()) {
            setSampleError(
              `Could not play "${assignment.title}": ${error.message}`
            )
          }
        }
      }
    },
    [ensureSampleEntry, flashPad]
  )

  useEffect(() => {
    const handleKeyDown = event => {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(
          document.activeElement?.tagName
        )
      ) {
        return
      }

      const builtInPad = DRUM_PADS.find(
        item => item.key.toLowerCase() === event.key.toLowerCase()
      )
      if (builtInPad) {
        event.preventDefault()
        strikeBuiltIn(builtInPad.id, 0.85)
        return
      }

      const sampleIndex = SAMPLE_PAD_KEYS.indexOf(event.key)
      if (sampleIndex !== -1) {
        event.preventDefault()
        strikeSamplePad(sampleIndex)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [strikeBuiltIn, strikeSamplePad])

  const changeMasterVolume = value => {
    const volume = Math.min(1, Math.max(0, Number(value) || 0))
    setMasterVolume(volume)
    masterVolumeRef.current = volume
    engineRef.current?.setMasterVolume(volume)
    sampleCacheRef.current.forEach(entry => {
      entry.audio.volume = volume
    })
    updatePreferences({ playbackVolume: Math.round(volume * 100) })
  }

  const persistAssignments = nextAssignments => {
    assignmentsRef.current = nextAssignments
    setAssignments(nextAssignments)
    savePadAssignments(user?.id, nextAssignments)
  }

  const assignSample = (padIndex, item) => {
    const assignment = assignmentFromMyMusicItem(item)
    // Fully release the previous sample (stop + drop its audio element
    // and cached signed URL) before the new one takes the pad.
    releasePadAudio(padIndex)
    persistAssignments({ ...assignmentsRef.current, [padIndex]: assignment })
    setSampleError('')
    setBrowserPadIndex(null)
    stopPreview()
    // Warm the signed URL cache (no media preload) so the first trigger
    // plays instantly; failures are retried lazily on trigger.
    ensureSampleEntry(padIndex, assignment).catch(() => {})
  }

  const clearSample = padIndex => {
    const next = { ...assignmentsRef.current }
    delete next[padIndex]
    persistAssignments(next)
    releasePadAudio(padIndex)
    setSampleError('')
  }

  const loadLibrary = useCallback(async () => {
    setLibraryLoading(true)
    setLibraryError('')
    try {
      const items = await listMyMusicItems()
      setLibraryItems(items.filter(item => item.kind === 'audio'))
    } catch (error) {
      setLibraryError(error.message)
      setLibraryItems([])
    } finally {
      setLibraryLoading(false)
    }
  }, [])

  const openBrowser = padIndex => {
    setBrowserPadIndex(padIndex)
    setLibrarySearch('')
    setSampleError('')
    // Always re-fetch on open so samples uploaded since the last visit
    // (e.g. in My Music) appear without a page reload.
    if (user) {
      loadLibrary()
    }
  }

  const togglePreview = async item => {
    if (previewingId === item.id) {
      stopPreview()
      return
    }

    stopPreview()
    setLibraryError('')
    const generation = previewGenRef.current

    try {
      const url = await getMyMusicPlaybackUrl(item.id)
      // Browser closed / preview stopped / component unmounted while
      // the signed URL was in flight: do not start playing.
      if (!mountedRef.current || previewGenRef.current !== generation) return
      const audio = new Audio()
      audio.preload = 'none'
      audio.volume = masterVolumeRef.current
      audio.src = url
      previewRef.current = audio
      setPreviewingId(item.id)
      await audio.play()
    } catch (error) {
      if (!mountedRef.current || previewGenRef.current !== generation) return
      setPreviewingId(null)
      setLibraryError(
        `Could not preview "${item.title}": ${error.message}`
      )
    }
  }

  const visibleLibraryItems = useMemo(() => {
    const query = librarySearch.trim().toLowerCase()
    if (!libraryItems || !query) return libraryItems || []
    return libraryItems.filter(item =>
      [item.title, item.collection, item.description, item.fileName]
        .join(' ')
        .toLowerCase()
        .includes(query)
    )
  }, [libraryItems, librarySearch])

  return (
    <section className="drum-kit dm-machine">
      <header className="drum-kit__header">
        <div>
          <span className="drum-kit__eyebrow">SINGLAB INSTRUMENTS</span>
          <h1>Drum Machine</h1>
          <p>Built-in kit plus your own My Music samples.</p>
        </div>

        <div className="drum-kit__status">
          <span className="drum-kit__status-dot" />
          {ready ? 'Audio ready' : 'Preparing audio'}
        </div>
      </header>

      <div className="drum-kit__console">
        <div className="drum-kit__console-top">
          <div>
            <span className="drum-kit__label">DRUM MACHINE</span>
            <h2>Big Rusty + My Samples</h2>
            <span className="drum-kit__kit-type">
              Acoustic kit · {SAMPLE_PAD_COUNT} sample pads
            </span>
          </div>

          <div className="drum-kit__master">
            <label htmlFor="dm-master-volume">MASTER VOLUME</label>
            <div className="drum-kit__volume-control">
              <span>MIN</span>
              <input
                id="dm-master-volume"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={masterVolume}
                onChange={event => changeMasterVolume(event.target.value)}
              />
              <span>MAX</span>
            </div>
          </div>
        </div>

        <h3 className="dm-section-label">Built-in pads</h3>
        <div className="drum-kit__pads dm-builtin-pads">
          {DRUM_PADS.map((pad, index) => {
            const isActive = activePads.includes(pad.id)
            return (
              <div
                className={`drum-pad drum-pad--${pad.id} ${
                  isActive ? 'is-active' : ''
                }`}
                key={pad.id}
              >
                <button
                  type="button"
                  className="drum-pad__button"
                  onPointerDown={() => strikeBuiltIn(pad.id, 0.9)}
                  onPointerEnter={() => warmBuiltInPad(pad.id)}
                  onFocus={() => warmBuiltInPad(pad.id)}
                  aria-label={`Play ${pad.name}, keyboard shortcut ${pad.key}`}
                >
                  <span className="drum-pad__number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="drum-pad__surface">
                    <span className="drum-pad__name">{pad.name}</span>
                    <span className="drum-pad__key">{pad.key}</span>
                  </span>
                </button>
              </div>
            )
          })}
        </div>

        <h3 className="dm-section-label">Your samples — My Music</h3>
        <div className="dm-sample-pads">
          {Array.from({ length: SAMPLE_PAD_COUNT }).map((_, index) => {
            const assignment = assignments[index]
            const isActive = activePads.includes(`sample-${index}`)
            return (
              <div
                className={`drum-pad dm-sample-pad ${
                  isActive ? 'is-active' : ''
                }`}
                key={index}
              >
                <button
                  type="button"
                  className="drum-pad__button"
                  onPointerDown={() => strikeSamplePad(index)}
                  disabled={!assignment}
                  aria-label={
                    assignment
                      ? `Play sample ${assignment.title}, keyboard shortcut ${SAMPLE_PAD_KEYS[index]}`
                      : `Sample pad ${index + 1}, empty. Assign a sample to play it.`
                  }
                >
                  <span className="drum-pad__number">S{index + 1}</span>
                  <span className="drum-pad__surface">
                    <span className="drum-pad__name dm-pad-title">
                      {assignment ? assignment.title : 'Empty pad'}
                    </span>
                    <span className="drum-pad__key">
                      {SAMPLE_PAD_KEYS[index]}
                    </span>
                  </span>
                </button>

                <div className="dm-pad-actions">
                  <button
                    type="button"
                    className="dm-pad-action"
                    onClick={() => openBrowser(index)}
                  >
                    {assignment ? 'Change sample' : 'Assign sample'}
                  </button>
                  {assignment && (
                    <button
                      type="button"
                      className="dm-pad-action dm-pad-action--clear"
                      onClick={() => clearSample(index)}
                      aria-label={`Clear sample ${assignment.title} from pad ${
                        index + 1
                      }`}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {sampleError && (
          <p className="dm-error" role="alert">
            {sampleError}
          </p>
        )}

        {browserPadIndex !== null && (
          <section className="dm-browser" aria-label="Sample browser">
            <div className="dm-browser-header">
              <h4>Assign a sample to pad {browserPadIndex + 1}</h4>
              <div className="dm-browser-header-actions">
                {user && (
                  <button
                    type="button"
                    className="dm-quiet-button"
                    onClick={loadLibrary}
                    disabled={libraryLoading}
                  >
                    {libraryLoading ? 'Refreshing…' : 'Refresh'}
                  </button>
                )}
                <button
                  type="button"
                  className="dm-quiet-button"
                  onClick={() => {
                    setBrowserPadIndex(null)
                    stopPreview()
                  }}
                >
                  Close
                </button>
              </div>
            </div>

            {!user ? (
              <div className="dm-browser-signin">
                <p>
                  Sign in to browse the audio files in your My Music library
                  and assign them to pads. Your samples stay private — each
                  play uses a short-lived signed URL.
                </p>
                <button
                  type="button"
                  className="mm-primary-button"
                  onClick={() => navigateTo?.('account')}
                >
                  Sign in
                </button>
              </div>
            ) : (
              <>
                <input
                  type="search"
                  className="dm-browser-search"
                  value={librarySearch}
                  onChange={event => setLibrarySearch(event.target.value)}
                  placeholder="Search your My Music samples…"
                  aria-label="Search your My Music samples"
                />

                {libraryLoading ? (
                  <p className="dm-muted">Loading your samples…</p>
                ) : libraryError ? (
                  <div className="dm-browser-error">
                    <p className="dm-error" role="alert">
                      {libraryError}
                    </p>
                    <button
                      type="button"
                      className="dm-quiet-button"
                      onClick={loadLibrary}
                    >
                      Retry
                    </button>
                  </div>
                ) : visibleLibraryItems.length === 0 ? (
                  <div className="dm-browser-empty">
                    <p className="dm-muted">
                      {libraryItems && libraryItems.length === 0
                        ? 'No audio files in My Music yet. Upload a sample there first — saved Recording Studio takes count too.'
                        : 'No samples match your search.'}
                    </p>
                    <button
                      type="button"
                      className="dm-quiet-button"
                      onClick={() => navigateTo?.('my-music')}
                    >
                      Open My Music
                    </button>
                  </div>
                ) : (
                  <ul className="dm-library-list">
                    {visibleLibraryItems.map(item => (
                      <li key={item.id} className="dm-library-row">
                        <div className="dm-library-meta">
                          <strong>{item.title}</strong>
                          <span>
                            {formatDuration(item.durationSeconds)} ·{' '}
                            {formatFileSize(item.sizeBytes)}
                            {item.collection ? ` · ${item.collection}` : ''}
                          </span>
                        </div>
                        <div className="dm-library-actions">
                          <button
                            type="button"
                            className="dm-quiet-button"
                            onClick={() => togglePreview(item)}
                          >
                            {previewingId === item.id ? 'Stop' : 'Preview'}
                          </button>
                          <button
                            type="button"
                            className="mm-primary-button"
                            onClick={() =>
                              assignSample(browserPadIndex, item)
                            }
                          >
                            Assign to pad {browserPadIndex + 1}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        )}

        <footer className="drum-kit__footer">
          <span>PLAY WITH YOUR KEYBOARD</span>
          <div className="drum-kit__shortcuts">
            {DRUM_PADS.map(pad => (
              <span key={pad.id}>
                <kbd>{pad.key}</kbd>
                {pad.name}
              </span>
            ))}
            {SAMPLE_PAD_KEYS.map((key, index) => (
              <span key={key}>
                <kbd>{key}</kbd>
                Sample {index + 1}
              </span>
            ))}
          </div>
        </footer>
      </div>
    </section>
  )
}
