import { useCallback, useEffect, useRef, useState } from 'react'
import { getPlaybackVolume } from '../../../settings/preferences'

export default function useRhythmEngine() {
  const contextRef = useRef(null)
  const schedulerRef = useRef(null)
  const nextTimeRef = useRef(0)
  const beatRef = useRef(0)
  const subdivisionRef = useRef(0)
  const settingsRef = useRef({})
  const indicatorTimersRef = useRef(new Set())

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(-1)

  const clearIndicatorTimers = useCallback(() => {
    indicatorTimersRef.current.forEach(timer => window.clearTimeout(timer))
    indicatorTimersRef.current.clear()
  }, [])

  const stop = useCallback(() => {
    if (schedulerRef.current) {
      window.clearInterval(schedulerRef.current)
      schedulerRef.current = null
    }

    clearIndicatorTimers()
    setIsPlaying(false)
    setCurrentBeat(-1)
  }, [clearIndicatorTimers])

  const setTempo = useCallback(value => {
    settingsRef.current.bpm = Math.max(30, Math.min(240, Number(value) || 100))
  }, [])

  const setAccents = useCallback(value => {
    settingsRef.current.accents = Array.isArray(value) ? value : []
  }, [])

  const start = useCallback(async ({
    bpm = 100,
    beats = 4,
    beatUnit = 4,
    subdivisions = 1,
    accents = []
  } = {}) => {
    stop()

    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) throw new Error('Your browser does not support Web Audio.')

    if (!contextRef.current || contextRef.current.state === 'closed') {
      contextRef.current = new AudioContextClass()
    }

    const context = contextRef.current
    await context.resume()

    settingsRef.current = {
      bpm: Math.max(30, Math.min(240, Number(bpm) || 100)),
      beats: Math.max(1, Number(beats) || 4),
      beatUnit: Number(beatUnit) === 8 ? 8 : 4,
      subdivisions: Math.max(1, Number(subdivisions) || 1),
      accents: Array.isArray(accents) ? accents : []
    }

    beatRef.current = 0
    subdivisionRef.current = 0
    nextTimeRef.current = context.currentTime + 0.08

    const scheduleClick = (time, beat, subdivision) => {
      const playbackVolume = getPlaybackVolume()

      const settings = settingsRef.current
      const isAccent = subdivision === 0 && (
        settings.accents.length
          ? settings.accents[beat] === 1
          : beat === 0
      )

      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = isAccent ? 1200 : subdivision === 0 ? 850 : 620

      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, (isAccent ? 0.65 : 0.35) * playbackVolume),
        time + 0.004
      )
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(time)
      oscillator.stop(time + 0.05)

      if (subdivision === 0) {
        const delay = Math.max(0, (time - context.currentTime) * 1000)
        const timer = window.setTimeout(() => {
          indicatorTimersRef.current.delete(timer)
          setCurrentBeat(beat)
        }, delay)
        indicatorTimersRef.current.add(timer)
      }
    }

    const scheduler = () => {
      while (nextTimeRef.current < context.currentTime + 0.12) {
        const settings = settingsRef.current
        const beat = beatRef.current
        const subdivision = subdivisionRef.current
        scheduleClick(nextTimeRef.current, beat, subdivision)

        subdivisionRef.current += 1
        if (subdivisionRef.current >= settings.subdivisions) {
          subdivisionRef.current = 0
          beatRef.current = (beatRef.current + 1) % settings.beats
        }

        const secondsPerQuarter = 60 / settings.bpm
        const secondsPerBeat = secondsPerQuarter * (4 / settings.beatUnit)
        nextTimeRef.current += secondsPerBeat / settings.subdivisions
      }
    }

    scheduler()
    schedulerRef.current = window.setInterval(scheduler, 25)
    setIsPlaying(true)
  }, [stop])

  useEffect(() => {
    return () => {
      if (schedulerRef.current) window.clearInterval(schedulerRef.current)
      clearIndicatorTimers()
      if (contextRef.current && contextRef.current.state !== 'closed') {
        contextRef.current.close()
      }
    }
  }, [clearIndicatorTimers])

  return { start, stop, setTempo, setAccents, isPlaying, currentBeat }
}