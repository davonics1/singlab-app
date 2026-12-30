import { useEffect, useState } from 'react'
import { getRoute, getRouteViews } from '../../routing/routeRegistry'
import './MobileTabBar.css'

// Mobile keeps the highest-use destinations within thumb reach. The
// workspace selectors open compact sheets; Learn, My Music and Settings
// remain available in the full navigation drawer.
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
  const studioRoute = getRoute('studio')
  const sheetViews = openSheet === 'instruments'
    ? INSTRUMENT_SHEET_VIEWS
    : openSheet === 'music-tools'
      ? getRouteViews('music-tools')
      : []

  const selectView = viewId => {
    closeSheet()
    navigateTo(openSheet, viewId)
  }

  return (
    <>
      {openSheet && (
        <>
          <button
            type="button"
            className="sl-mobile-sheet-backdrop"
            aria-label="Close menu"
            onClick={closeSheet}
          />
          <div className="sl-mobile-sheet" role="menu">
            {sheetViews.map(view => (
              <button
                key={view.id}
                type="button"
                role="menuitem"
                className={`sl-mobile-sheet-link ${
                  activePage === openSheet &&
                  (openSheet === 'instruments'
                    ? view.id.startsWith('drums')
                      ? activeView?.startsWith('drums')
                      : activeView === view.id
                    : activeView === view.id)
                    ? 'is-active'
                    : ''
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
        <button
          type="button"
          className={`sl-mobile-tab ${activePage === 'home' ? 'is-active' : ''}`}
          onClick={() => {
            closeSheet()
            navigateTo('home')
          }}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">
            {homeRoute.icon}
          </span>
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`sl-mobile-tab ${
            openSheet === 'instruments' || activePage === 'instruments'
              ? 'is-active'
              : ''
          }`}
          aria-expanded={openSheet === 'instruments'}
          onClick={() =>
            setOpenSheet(openSheet === 'instruments' ? null : 'instruments')
          }
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">♬</span>
          <span>Instruments</span>
        </button>

        <button
          type="button"
          className={`sl-mobile-tab ${
            openSheet === 'music-tools' || activePage === 'music-tools'
              ? 'is-active'
              : ''
          }`}
          aria-expanded={openSheet === 'music-tools'}
          onClick={() =>
            setOpenSheet(openSheet === 'music-tools' ? null : 'music-tools')
          }
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">⚒</span>
          <span>Tools</span>
        </button>

        <button
          type="button"
          className={`sl-mobile-tab ${activePage === 'studio' ? 'is-active' : ''}`}
          onClick={() => {
            closeSheet()
            navigateTo('studio')
          }}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">
            {studioRoute.icon}
          </span>
          <span>Studio</span>
        </button>

        <button
          type="button"
          className="sl-mobile-tab"
          onClick={() => {
            closeSheet()
            onMore()
          }}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">⋯</span>
          <span>More</span>
        </button>
      </nav>
    </>
  )
}
