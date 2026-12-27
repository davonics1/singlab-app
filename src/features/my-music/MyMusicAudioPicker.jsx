import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  formatDuration,
  formatFileSize,
  getMyMusicPlaybackUrl,
  listMyMusicItems
} from './myMusicApi'
import './MyMusicAudioPicker.css'

// Reusable My Music audio picker: browse/search/preview the signed-in
// user's audio recordings and hand the chosen item plus a fresh signed
// playback URL to onSelect({ item, url }). Playback/download always goes
// through the existing authenticated signed-URL API — files stay private.
export default function MyMusicAudioPicker({
  user,
  onSelect,
  onSignIn,
  heading = 'Use a recording from My Music',
  selectLabel = 'Use this recording',
  disabled = false
}) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [previewBusyId, setPreviewBusyId] = useState(null)
  const [previewUrls, setPreviewUrls] = useState({})
  const [selectedId, setSelectedId] = useState(null)

  const runRef = useRef(0)
  const mountedRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      runRef.current += 1
    }
  }, [])

  const load = useCallback(async () => {
    const run = runRef.current + 1
    runRef.current = run
    const isCurrent = () => mountedRef.current && runRef.current === run

    setLoading(true)
    setError('')
    try {
      const all = await listMyMusicItems()
      if (!isCurrent()) return
      setItems(all.filter(item => item.kind === 'audio'))
    } catch (loadError) {
      if (!isCurrent()) return
      setError(loadError.message)
      setItems([])
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }, [])

  const toggleOpen = () => {
    const next = !open
    setOpen(next)
    // Re-fetch on every open so newly uploaded recordings appear.
    if (next && user) load()
  }

  const togglePreview = async item => {
    if (previewUrls[item.id]) {
      setPreviewUrls(current => {
        const next = { ...current }
        delete next[item.id]
        return next
      })
      return
    }

    setPreviewBusyId(item.id)
    setError('')
    try {
      const url = await getMyMusicPlaybackUrl(item.id)
      if (!mountedRef.current) return
      setPreviewUrls(current => ({ ...current, [item.id]: url }))
    } catch (previewError) {
      if (mountedRef.current) setError(previewError.message)
    } finally {
      if (mountedRef.current) setPreviewBusyId(null)
    }
  }

  const choose = async item => {
    setBusyId(item.id)
    setError('')
    try {
      const url = await getMyMusicPlaybackUrl(item.id)
      if (!mountedRef.current) return
      await onSelect({ item, url })
      if (!mountedRef.current) return
      setSelectedId(item.id)
    } catch (selectError) {
      if (mountedRef.current) setError(selectError.message)
    } finally {
      if (mountedRef.current) setBusyId(null)
    }
  }

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!items || !query) return items || []
    return items.filter(item =>
      [item.title, item.collection, item.description, item.fileName]
        .join(' ')
        .toLowerCase()
        .includes(query)
    )
  }, [items, search])

  return (
    <div className="mma">
      <div className="mma-head">
        <span className="mma-title">{heading}</span>
        <button
          type="button"
          className="mma-button"
          onClick={toggleOpen}
          disabled={disabled}
        >
          {open ? 'Hide library' : 'Browse My Music'}
        </button>
      </div>

      {open &&
        (!user ? (
          <div className="mma-panel">
            <p className="mma-muted">
              Sign in to choose from your private My Music recordings. Each
              playback uses a short-lived signed URL.
            </p>
            {onSignIn && (
              <button type="button" className="mma-primary" onClick={onSignIn}>
                Sign in
              </button>
            )}
          </div>
        ) : (
          <div className="mma-panel">
            <div className="mma-search-row">
              <input
                type="search"
                className="mma-search"
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search your recordings…"
                aria-label="Search your My Music recordings"
              />
              <button
                type="button"
                className="mma-button"
                onClick={load}
                disabled={loading}
              >
                {loading ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>

            {error && (
              <p className="mma-error" role="alert">
                {error}
              </p>
            )}

            {loading ? (
              <p className="mma-muted">Loading your recordings…</p>
            ) : visibleItems.length === 0 ? (
              <p className="mma-muted">
                {items && items.length === 0
                  ? 'No audio recordings in My Music yet. Upload one — or save a Recording Studio take — and it will appear here.'
                  : 'No recordings match your search.'}
              </p>
            ) : (
              <ul className="mma-list">
                {visibleItems.map(item => (
                  <li key={item.id} className="mma-row">
                    <div className="mma-meta">
                      <strong>
                        {item.title}
                        {selectedId === item.id ? ' ✓' : ''}
                      </strong>
                      <span>
                        {formatDuration(item.durationSeconds)} ·{' '}
                        {formatFileSize(item.sizeBytes)}
                        {item.collection ? ` · ${item.collection}` : ''}
                      </span>
                    </div>
                    <div className="mma-actions">
                      <button
                        type="button"
                        className="mma-button"
                        onClick={() => togglePreview(item)}
                        disabled={previewBusyId === item.id}
                      >
                        {previewUrls[item.id]
                          ? 'Hide preview'
                          : previewBusyId === item.id
                            ? 'Loading…'
                            : 'Preview'}
                      </button>
                      <button
                        type="button"
                        className="mma-primary"
                        onClick={() => choose(item)}
                        disabled={busyId !== null}
                      >
                        {busyId === item.id ? 'Preparing…' : selectLabel}
                      </button>
                    </div>
                    {previewUrls[item.id] && (
                      <audio
                        controls
                        preload="none"
                        src={previewUrls[item.id]}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
    </div>
  )
}
