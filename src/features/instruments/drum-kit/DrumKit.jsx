
import { useCallback, useEffect, useRef, useState } from 'react'
import { DRUM_PADS } from './drumKitSounds'
import { createDrumKitAudioEngine } from './drumKitAudio'
import {
  readPreferences,
  updatePreferences
} from '../../../settings/preferences'
import './DrumKit.css'

export default function DrumKit() {
  const engineRef = useRef(null)
  const [activePads, setActivePads] = useState([])
  const [masterVolume, setMasterVolume] = useState(
    () => readPreferences().playbackVolume / 100
  )
  const [padVolumes, setPadVolumes] = useState({})
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const engine = createDrumKitAudioEngine({
      initialVolume: readPreferences().playbackVolume / 100
    })
    engineRef.current = engine
    setReady(true)

    // Samples load lazily: on first strike of a pad, or earlier when a
    // pad is hovered/focused (see warmPad). Opening this page downloads
    // no audio (previously every pad/layer was fetched up front).

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  const strikePad = useCallback(async (padId, velocity = 0.85) => {
    const engine = engineRef.current
    if (!engine) return

    // Reflect the tap immediately for instant visual feedback, before the
    // (already cached) audio playback resolves.
    setActivePads(current => [...current, padId])

    window.setTimeout(() => {
      setActivePads(current => {
        const index = current.indexOf(padId)
        if (index === -1) return current

        return current.filter((_, i) => i !== index)
      })
    }, 140)

    try {
      await engine.play(padId, velocity)
    } catch (error) {
      console.error(`Could not play ${padId}:`, error)
    }
  }, [])

  // Intent warming: hovering or focusing a pad starts loading the
  // velocity layer its strikes use ('hard' — see strikePad calls), so
  // the first tap usually plays instantly without a bulk preload.
  const warmPad = useCallback(padId => {
    engineRef.current?.preloadPad(padId, 'hard').catch(() => {})
  }, [])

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
      ) return

      const pad = DRUM_PADS.find(
        item => item.key.toLowerCase() === event.key.toLowerCase()
      )

      if (pad) {
        event.preventDefault()
        strikePad(pad.id, 0.85)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [strikePad])

  const changeMasterVolume = value => {
    const volume = Math.min(1, Math.max(0, Number(value) || 0))
    setMasterVolume(volume)
    engineRef.current?.setMasterVolume(volume)
    updatePreferences({ playbackVolume: Math.round(volume * 100) })
  }

  const changePadVolume = (padId, value) => {
    const volume = Number(value)

    setPadVolumes(current => ({
      ...current,
      [padId]: volume
    }))

    engineRef.current?.setPadVolume(padId, volume)
  }

  return (
    <section className="drum-kit">
      <header className="drum-kit__header">
        <div>
          <span className="drum-kit__eyebrow">SINGLAB INSTRUMENTS</span>
          <h1>Drum Kit</h1>
          <p>Find your rhythm. Play it your way.</p>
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
            <h2>Big Rusty</h2>
            <span className="drum-kit__kit-type">Acoustic sample kit</span>
          </div>

          <div className="drum-kit__master">
            <label htmlFor="drum-master-volume">
              MASTER VOLUME
            </label>
            <div className="drum-kit__volume-control">
              <span>MIN</span>
              <input
                id="drum-master-volume"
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

        <div className="drum-kit__pads">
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
                  onPointerDown={() => strikePad(pad.id, 0.9)}
                  onPointerEnter={() => warmPad(pad.id)}
                  onFocus={() => warmPad(pad.id)}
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

                <div className="drum-pad__volume">
                  <label htmlFor={`volume-${pad.id}`}>PAD LEVEL</label>
                  <input
                    id={`volume-${pad.id}`}
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={padVolumes[pad.id] ?? 1}
                    onChange={event =>
                      changePadVolume(pad.id, event.target.value)
                    }
                    aria-label={`${pad.name} volume`}
                  />
                </div>
              </div>
            )
          })}
        </div>

        <footer className="drum-kit__footer">
          <span>PLAY WITH YOUR KEYBOARD</span>
          <div className="drum-kit__shortcuts">
            {DRUM_PADS.map(pad => (
              <span key={pad.id}>
                <kbd>{pad.key}</kbd>
                {pad.name}
              </span>
            ))}
          </div>
        </footer>
      </div>
    </section>
  )
}
