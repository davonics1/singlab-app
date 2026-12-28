import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ACCEPTED_MEDIA,
  deleteMyMusicItem,
  formatDuration,
  formatFileSize,
  formatUploadDate,
  getMyMusicPlaybackUrl,
  listMyMusicItems,
  updateMyMusicItem,
  uploadToMyMusic
} from './myMusicApi'
import './MyMusic.css'

const MY_MUSIC_PAGE_SIZE = 50

export default function MyMusic({ user }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [collectionFilter, setCollectionFilter] = useState('all')

  const [selectedFiles, setSelectedFiles] = useState([])
  const [uploadCollection, setUploadCollection] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadNotes, setUploadNotes] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploadErrors, setUploadErrors] = useState([])
  const fileInputRef = useRef(null)
  const uploadAbortRef = useRef(null)
  const [totalItems, setTotalItems] = useState(null)
  const [fetchedRows, setFetchedRows] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)

  const [playingId, setPlayingId] = useState(null)
  const [playingUrl, setPlayingUrl] = useState('')
  const [playLoadingId, setPlayLoadingId] = useState(null)

  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState({
    title: '',
    collection: '',
    description: '',
    notes: ''
  })
  const [savingId, setSavingId] = useState(null)

  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [actionError, setActionError] = useState('')

  const loadItems = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const page = await listMyMusicItems({ limit: MY_MUSIC_PAGE_SIZE })
      setItems(page.items)
      setTotalItems(page.total)
      setFetchedRows(page.fetchedRows)
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLoadMore = async () => {
    if (loadingMore || totalItems === null || fetchedRows >= totalItems) {
      return
    }

    setLoadingMore(true)
    setLoadError('')
    try {
      const page = await listMyMusicItems({
        limit: MY_MUSIC_PAGE_SIZE,
        offset: fetchedRows
      })
      setItems(current => {
        const known = new Set(current.map(item => item.id))
        return [
          ...current,
          ...page.items.filter(item => !known.has(item.id))
        ]
      })
      setTotalItems(page.total)
      setFetchedRows(current => current + page.fetchedRows)
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    loadItems()
  }, [])

  const collections = useMemo(() => {
    const names = new Set()
    items.forEach(item => {
      if (item.collection) names.add(item.collection)
    })
    return [...names].sort((a, b) => a.localeCompare(b))
  }, [items])

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    return items.filter(item => {
      if (typeFilter !== 'all' && item.kind !== typeFilter) return false
      if (
        collectionFilter !== 'all' &&
        (item.collection || '') !== collectionFilter
      ) {
        return false
      }
      if (!query) return true
      const haystack = [
        item.title,
        item.collection,
        item.description,
        item.notes,
        item.fileName
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    })
  }, [items, search, typeFilter, collectionFilter])

  const handleFilesChosen = event => {
    setSelectedFiles([...(event.target.files || [])])
    setUploadErrors([])
    setUploadStatus('')
  }

  const handleUpload = async () => {
    if (!selectedFiles.length || uploading) return

    setUploading(true)
    setUploadProgress(0)
    setUploadErrors([])
    setUploadStatus('')

    // One controller for the whole batch: cancelling aborts the
    // in-flight file and stops the loop before the next file starts.
    const controller = new AbortController()
    uploadAbortRef.current = controller

    const failures = []
    let succeeded = 0
    let cancelled = false

    for (let index = 0; index < selectedFiles.length; index += 1) {
      if (controller.signal.aborted) {
        cancelled = true
        break
      }
      const file = selectedFiles[index]
      setUploadStatus(
        `Uploading ${index + 1} of ${selectedFiles.length}: ${file.name}`
      )
      try {
        await uploadToMyMusic({
          userId: user.id,
          blob: file,
          fileName: file.name,
          mimeType: file.type,
          title: file.name.replace(/\.[a-z0-9]{1,8}$/i, ''),
          collection: uploadCollection,
          description: uploadDescription,
          notes: uploadNotes,
          source: 'upload',
          onProgress: setUploadProgress,
          signal: controller.signal
        })
        succeeded += 1
      } catch (error) {
        if (controller.signal.aborted) {
          cancelled = true
          break
        }
        failures.push(`${file.name}: ${error.message}`)
      }
      setUploadProgress(0)
    }

    uploadAbortRef.current = null
    setUploading(false)
    setSelectedFiles([])
    setUploadDescription('')
    setUploadNotes('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    setUploadErrors(cancelled ? [] : failures)
    setUploadStatus(
      cancelled
        ? `Upload cancelled. ${succeeded} file${succeeded === 1 ? '' : 's'} saved before cancelling.`
        : succeeded > 0
          ? `Saved ${succeeded} file${succeeded === 1 ? '' : 's'} to My Music.`
          : ''
    )

    if (succeeded > 0) {
      await loadItems()
    }
  }

  const handlePlay = async item => {
    setActionError('')
    if (playingId === item.id) {
      setPlayingId(null)
      setPlayingUrl('')
      return
    }
    setPlayLoadingId(item.id)
    try {
      const url = await getMyMusicPlaybackUrl(item.id)
      setPlayingId(item.id)
      setPlayingUrl(url)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setPlayLoadingId(null)
    }
  }

  const startEditing = item => {
    setActionError('')
    setEditingId(item.id)
    setDraft({
      title: item.title || '',
      collection: item.collection || '',
      description: item.description || '',
      notes: item.notes || ''
    })
  }

  const saveEditing = async item => {
    setSavingId(item.id)
    setActionError('')
    try {
      const updated = await updateMyMusicItem(item, draft)
      setItems(previous =>
        previous.map(entry => (entry.id === item.id ? updated : entry))
      )
      setEditingId(null)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSavingId(null)
    }
  }

  const handleDelete = async item => {
    setDeletingId(item.id)
    setActionError('')
    try {
      await deleteMyMusicItem(item.id)
      setItems(previous => previous.filter(entry => entry.id !== item.id))
      if (playingId === item.id) {
        setPlayingId(null)
        setPlayingUrl('')
      }
      setConfirmDeleteId(null)
      if (editingId === item.id) setEditingId(null)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mm-library">
      <section className="mm-upload-card">
        <span className="mm-eyebrow">ADD TO MY MUSIC</span>
        <h2>Upload audio or video</h2>
        <p>
          Files are stored privately in your library. Audio up to 200 MB,
          video up to 500 MB.
        </p>

        <label className="mm-field">
          <span>Files</span>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_MEDIA}
            multiple
            onChange={handleFilesChosen}
            disabled={uploading}
          />
        </label>

        {selectedFiles.length > 0 && (
          <p className="mm-file-list">
            {selectedFiles.length} file{selectedFiles.length === 1 ? '' : 's'}{' '}
            selected: {selectedFiles.map(file => file.name).join(', ')}
          </p>
        )}

        <div className="mm-form-row">
          <label className="mm-field">
            <span>Collection (optional)</span>
            <input
              type="text"
              value={uploadCollection}
              onChange={event => setUploadCollection(event.target.value)}
              placeholder="e.g. My recordings"
              list="mm-collection-suggestions"
              disabled={uploading}
            />
            <datalist id="mm-collection-suggestions">
              {collections.map(name => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>

          <label className="mm-field">
            <span>Description (optional)</span>
            <input
              type="text"
              value={uploadDescription}
              onChange={event => setUploadDescription(event.target.value)}
              placeholder="What is this recording?"
              disabled={uploading}
            />
          </label>
        </div>

        <label className="mm-field">
          <span>Personal notes (optional)</span>
          <textarea
            value={uploadNotes}
            onChange={event => setUploadNotes(event.target.value)}
            placeholder="Notes only you can see"
            rows={2}
            disabled={uploading}
          />
        </label>

        {uploading && (
          <div className="mm-progress-wrap">
            <div className="mm-progress-track">
              <div
                className="mm-progress-fill"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <span>
              {uploadStatus} {uploadProgress > 0 ? `· ${uploadProgress}%` : ''}
            </span>
          </div>
        )}

        {!uploading && uploadStatus && (
          <p className="mm-success" role="status">
            {uploadStatus}
          </p>
        )}

        {uploadErrors.length > 0 && (
          <div className="mm-errors" role="alert">
            {uploadErrors.map(message => (
              <p key={message}>{message}</p>
            ))}
          </div>
        )}

        {uploading ? (
          <button
            type="button"
            className="mm-quiet-button"
            onClick={() => uploadAbortRef.current?.abort()}
          >
            Cancel upload
          </button>
        ) : (
          <button
            type="button"
            className="mm-primary-button"
            onClick={handleUpload}
            disabled={selectedFiles.length === 0}
          >
            Upload to My Music
          </button>
        )}
      </section>

      <section className="mm-list-section">
        <div className="mm-list-heading">
          <div>
            <span className="mm-eyebrow">YOUR LIBRARY</span>
            <h2>
              {items.length} item{items.length === 1 ? '' : 's'}
            </h2>
          </div>

          <div className="mm-filters">
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search titles, notes, collections…"
              aria-label="Search your library"
            />
            <select
              value={typeFilter}
              onChange={event => setTypeFilter(event.target.value)}
              aria-label="Filter by type"
            >
              <option value="all">All types</option>
              <option value="audio">Audio</option>
              <option value="video">Video</option>
            </select>
            <select
              value={collectionFilter}
              onChange={event => setCollectionFilter(event.target.value)}
              aria-label="Filter by collection"
            >
              <option value="all">All collections</option>
              {collections.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadError && (
          <p className="mm-error" role="alert">
            {loadError}
          </p>
        )}
        {actionError && (
          <p className="mm-error" role="alert">
            {actionError}
          </p>
        )}

        {loading ? (
          <p className="mm-muted">Loading your music…</p>
        ) : items.length === 0 ? (
          <p className="mm-muted">
            Your library is empty. Upload an audio or video file above, or
            save a Recording Studio take here.
          </p>
        ) : visibleItems.length === 0 ? (
          <p className="mm-muted">No files match your current filters.</p>
        ) : (
          <ul className="mm-items">
            {visibleItems.map(item => (
              <li key={item.id} className="mm-item">
                <div className="mm-item-main">
                  <div className="mm-item-title-row">
                    <h3>{item.title}</h3>
                    <span className="mm-kind-badge">
                      {item.kind === 'video' ? 'Video' : 'Audio'}
                    </span>
                    {item.collection && (
                      <span className="mm-collection-badge">
                        {item.collection}
                      </span>
                    )}
                  </div>

                  <p className="mm-meta">
                    {formatDuration(item.durationSeconds)} ·{' '}
                    {formatFileSize(item.sizeBytes)} ·{' '}
                    {formatUploadDate(item.created_at)}
                    {item.source === 'recording-studio'
                      ? ' · Recording Studio'
                      : ''}
                  </p>

                  {item.description && (
                    <p className="mm-description">{item.description}</p>
                  )}
                  {item.notes && <p className="mm-notes">{item.notes}</p>}

                  {playingId === item.id && playingUrl && (
                    <div className="mm-player">
                      {item.kind === 'video' ? (
                        <video controls autoPlay src={playingUrl} />
                      ) : (
                        <audio controls autoPlay src={playingUrl} />
                      )}
                    </div>
                  )}

                  {editingId === item.id ? (
                    <div className="mm-edit-form">
                      <label className="mm-field">
                        <span>Title</span>
                        <input
                          type="text"
                          value={draft.title}
                          onChange={event =>
                            setDraft({ ...draft, title: event.target.value })
                          }
                        />
                      </label>
                      <label className="mm-field">
                        <span>Collection</span>
                        <input
                          type="text"
                          value={draft.collection}
                          onChange={event =>
                            setDraft({
                              ...draft,
                              collection: event.target.value
                            })
                          }
                          placeholder="e.g. My recordings"
                        />
                      </label>
                      <label className="mm-field">
                        <span>Description</span>
                        <input
                          type="text"
                          value={draft.description}
                          onChange={event =>
                            setDraft({
                              ...draft,
                              description: event.target.value
                            })
                          }
                        />
                      </label>
                      <label className="mm-field">
                        <span>Personal notes</span>
                        <textarea
                          value={draft.notes}
                          onChange={event =>
                            setDraft({ ...draft, notes: event.target.value })
                          }
                          rows={2}
                        />
                      </label>
                      <div className="mm-item-actions">
                        <button
                          type="button"
                          className="mm-primary-button"
                          onClick={() => saveEditing(item)}
                          disabled={savingId === item.id}
                        >
                          {savingId === item.id ? 'Saving…' : 'Save changes'}
                        </button>
                        <button
                          type="button"
                          className="mm-quiet-button"
                          onClick={() => setEditingId(null)}
                          disabled={savingId === item.id}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mm-item-actions">
                      <button
                        type="button"
                        className="mm-primary-button"
                        onClick={() => handlePlay(item)}
                        disabled={playLoadingId === item.id}
                      >
                        {playLoadingId === item.id
                          ? 'Loading…'
                          : playingId === item.id
                            ? 'Stop'
                            : item.kind === 'video'
                              ? 'Watch'
                              : 'Play'}
                      </button>
                      {playingId === item.id && playingUrl && (
                        <a
                          className="mm-quiet-button"
                          href={playingUrl}
                          download={item.fileName || item.title}
                        >
                          Download
                        </a>
                      )}
                      <button
                        type="button"
                        className="mm-quiet-button"
                        onClick={() => startEditing(item)}
                      >
                        Rename / Edit
                      </button>
                      {confirmDeleteId === item.id ? (
                        <>
                          <button
                            type="button"
                            className="mm-danger-button"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                          >
                            {deletingId === item.id
                              ? 'Deleting…'
                              : 'Confirm delete'}
                          </button>
                          <button
                            type="button"
                            className="mm-quiet-button"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Keep file
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="mm-quiet-button"
                          onClick={() => {
                            setActionError('')
                            setConfirmDeleteId(item.id)
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {totalItems !== null && fetchedRows < totalItems && (
          <div className="mm-load-more">
            <button
              type="button"
              className="mm-quiet-button"
              onClick={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore
                ? 'Loading more…'
                : `Load more (${items.length} of ${totalItems})`}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
