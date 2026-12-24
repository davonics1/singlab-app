import { useCallback, useState } from 'react'
import useRhythmEngine from './hooks/useRhythmEngine'
import Metronome from './components/Metronome'
import RhythmPractice from './components/RhythmPractice'
import './styles/RhythmStudio.css'

const tools = [
  { id: 'metronome', label: 'Metronome' },
  { id: 'practice', label: 'Rhythm Practice' }
]

export default function RhythmStudio() {
  const [activeTool, setActiveTool] = useState('metronome')
  const [bpm, setBpm] = useState(100)
  const engine = useRhythmEngine()

  const updateBpm = useCallback(value => {
    setBpm(current => typeof value === 'function' ? value(current) : value)
  }, [])

  const changeTool = tool => {
    engine.stop()
    setActiveTool(tool)
  }

  return (
    <section className="rs-page">

      <nav className="rs-tabs" aria-label="Rhythm tools">
        {tools.map(tool => (
          <button
            key={tool.id}
            className={activeTool === tool.id ? 'active' : ''}
            onClick={() => changeTool(tool.id)}
          >
            {tool.label}
          </button>
        ))}
      </nav>

      <div className="rs-workspace">
        {activeTool === 'metronome' && (
          <Metronome bpm={bpm} onBpmChange={updateBpm} engine={engine} />
        )}
        {activeTool === 'practice' && (
          <RhythmPractice bpm={bpm} engine={engine} />
        )}
      </div>
    </section>
  )
}