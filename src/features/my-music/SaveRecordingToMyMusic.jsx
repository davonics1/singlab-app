import { useEffect, useState } from 'react'
import { uploadToMyMusic } from './myMusicApi'

// Lets a signed-in user save the current Recording Studio take permanently
// to My Music (Cloudflare R2 + saved_music_items) instead of relying on
// temporary browser storage.
export default function SaveRecordingToMyMusic({
  blob,
  durationSeconds,
  user,
  navigateTo
}) {
  const [status, setStatus] = useState('idle') // idle | uploading | done | error
  const [progress, setProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    setStatus('idle')
    setProgress(0)
    setErrorMessage('')
  }, [blob])

  if (!blob) return null

  const handleSave = async () => {
    setStatus('uploading')
    setProgress(0)
    setErrorMessage('')

    try {
      await uploadToMyMusic({
        userId: user.id,
        blob,
        fileName: 'singlab-recording.webm',
        mimeType: blob.type || 'audio/webm',
        kind: 'audio',
        title: `Recording ${new Date().toLocaleString()}`,
        collection: 'SingLab recordings',
        source: 'recording-studio',
        // MediaRecorder webm durations are often reported as Infinity by
        // browsers, so the studio timer value is the reliable duration.
        durationSeconds:
          typeof durationSeconds === 'number' && durationSeconds > 0
            ? durationSeconds
            : null,
        onProgress: setProgress
      })
      setStatus('done')
    } catch (error) {
      setStatus('error')
      setErrorMessage(error.message)
    }
  }

  return (
    <div className="mm-save-recording">
      {status === 'done' ? (
        <>
          <p className="mm-success" role="status">
            Saved permanently to My Music.
          </p>
          <button
            type="button"
            className="mm-quiet-button"
            onClick={() => navigateTo?.('my-music')}
          >
            Open My Music
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="mm-primary-button"
            onClick={handleSave}
            disabled={status === 'uploading'}
          >
            {status === 'uploading'
              ? `Saving… ${progress > 0 ? `${progress}%` : ''}`
              : 'Save to My Music'}
          </button>
          {status === 'error' && errorMessage && (
            <p className="mm-error" role="alert">
              {errorMessage}
            </p>
          )}
        </>
      )}
    </div>
  )
}
