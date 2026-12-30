import { useEffect, useState } from 'react'
import { getRoute, getRouteViews } from '../../routing/routeRegistry'
import './MobileTabBar.css'

const INSTRUMENT_SHEET_VIEWS = [
  { id: 'piano', title: 'Piano' },
  { id: 'guitar', title: 'Guitar' },
  { id: 'bass', title: 'Bass Guitar' },
  { id: 'drums-kit', title: 'Drums' },
  { id: 'ukulele', title: 'Ukulele' },
  { id: 'violin', title: 'Violin' }
]

export default function MobileTabBar({ activePage, activeView, navigateTo, onMore }) {
  const [openSheet, setOpenSheet] = useState(null)

  useEffect(() => {
    if (!openSheet) return
    const handleKeyDown = event => {
      if (event.key === 'Escape') setOpenSheet(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [openSheet])

  const closeSheet = () => setOpenSheet(null)
  const homeRoute = getRoute('home')
  const sheetViews = openSheet === 'instruments'
    ? INSTRUMENT_SHEET_VIEWS
    : openSheet === 'music-lab'
      ? getRouteViews('music-lab')
      : []

  const selectView = viewId => {
    closeSheet()
    navigateTo(openSheet, viewId)
  }

  const sheetActive = openSheet === 'instruments'
    ? activePage === 'instruments'
    : activePage === 'music-lab'

  return (
    <>
      {openSheet && (
        <>
          <button type="button" className="sl-mobile-sheet-backdrop" aria-label="Close menu" onClick={closeSheet} />
          <div className="sl-mobile-sheet" role="menu">
            {sheetViews.map(view => (
              <button
                key={view.id}
                type="button"
                role="menuitem"
                className={`sl-mobile-sheet-link ${
                  sheetActive && (openSheet === 'instruments'
                    ? view.id.startsWith('drums') ? activeView?.startsWith('drums') : activeView === view.id
                    : activeView === view.id) ? 'is-active' : ''
                }`}
                onClick={() => selectView(view.id)}
              >
                <span className="sl-nav-icon" aria-hidden="true">♪</span>
                <span>{view.title}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <nav className="sl-mobile-tabs" aria-label="Mobile navigation">
        <button type="button" className={`sl-mobile-tab ${activePage === 'home' ? 'is-active' : ''}`} onClick={() => { closeSheet(); navigateTo('home') }}>
          <span className="sl-mobile-tab-icon" aria-hidden="true">{homeRoute.icon}</span>
          <span>Home</span>
        </button>
        <button
          type="button"
          className={`sl-mobile-tab ${openSheet === 'instruments' || activePage === 'instruments' ? 'is-active' : ''}`}
          aria-expanded={openSheet === 'instruments'}
          onClick={() => setOpenSheet(openSheet === 'instruments' ? null : 'instruments')}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">♬</span>
          <span>Instruments</span>
        </button>
        <button
          type="button"
          className={`sl-mobile-tab ${openSheet === 'music-lab' || activePage === 'music-lab' ? 'is-active' : ''}`}
          aria-expanded={openSheet === 'music-lab'}
          onClick={() => setOpenSheet(openSheet === 'music-lab' ? null : 'music-lab')}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">⚒</span>
          <span>Music Lab</span>
        </button>
        <button type="button" className={`sl-mobile-tab ${activePage === 'learn' ? 'is-active' : ''}`} onClick={() => { closeSheet(); navigateTo('learn') }}>
          <span className="sl-mobile-tab-icon" aria-hidden="true">♫</span>
          <span>Learn</span>
        </button>
        <button type="button" className="sl-mobile-tab" onClick={() => { closeSheet(); onMore() }}>
          <span className="sl-mobile-tab-icon" aria-hidden="true">⋯</span>
          <span>More</span>
        </button>
      </nav>
    </>
  )
}
