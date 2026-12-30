import { useRef } from 'react'
import './WorkspaceViewTabs.css'

// Segmented view switcher for grouped workspaces (Drums, Analyse, Learn,
// Theory Tools, Practice). Only the selected view's tool renders in
// PageContent; this control just selects it. Arrow keys move selection
// and focus (APG tabs pattern, automatic activation).
export default function WorkspaceViewTabs({ views, activeView, onSelect, label, className = '' }) {
  const buttonRefs = useRef([])

  if (!views || views.length < 2) return null

  const handleKeyDown = (event, index) => {
    let nextIndex = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % views.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + views.length) % views.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = views.length - 1
    }

    if (nextIndex === null) return
    event.preventDefault()
    onSelect(views[nextIndex].id)
    buttonRefs.current[nextIndex]?.focus()
  }

  return (
    <div className={`sl-ws-tabs ${className}`.trim()} role="tablist" aria-label={label}>
      {views.map((view, index) => {
        const isActive = view.id === activeView
        return (
          <button
            key={view.id}
            ref={node => {
              buttonRefs.current[index] = node
            }}
            type="button"
            role="tab"
            id={`sl-ws-tab-${label?.replace(/\s+/g, '-').toLowerCase()}-${view.id}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            className={`sl-ws-tab ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelect(view.id)}
            onKeyDown={event => handleKeyDown(event, index)}
          >
            {view.title}
          </button>
        )
      })}
    </div>
  )
}
