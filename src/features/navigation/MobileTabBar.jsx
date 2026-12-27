import { useEffect, useState } from 'react'
import { getNavRoutes, getRoute } from '../../routing/routeRegistry'
import './MobileTabBar.css'

// Compact mobile navigation (<=900px): five thumb-range destinations.
// Instruments and Create open a lightweight sheet listing that group's
// routes (from the central registry); Library goes straight to My Music
// (signed-out users land on the existing sign-in prompt); More opens the
// full grouped drawer. Rendered only in the workspace shell.
export default function MobileTabBar({ activePage, navigateTo, onMore }) {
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

  const go = routeId => {
    closeSheet()
    navigateTo(routeId)
  }

  const instrumentRoutes = getNavRoutes('instruments')
  const createRoutes = getNavRoutes('create')
  const homeRoute = getRoute('home')
  const libraryRoute = getRoute('my-music')

  const sheetRoutes =
    openSheet === 'instruments'
      ? instrumentRoutes
      : openSheet === 'create'
        ? createRoutes
        : []

  const isGroupActive = routes =>
    routes.some(route => route.id === activePage)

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
            {sheetRoutes.map(route => (
              <button
                key={route.id}
                type="button"
                role="menuitem"
                className={`sl-mobile-sheet-link ${
                  activePage === route.id ? 'is-active' : ''
                }`}
                onClick={() => go(route.id)}
              >
                <span className="sl-nav-icon" aria-hidden="true">
                  {route.icon}
                </span>
                <span>{route.title}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <nav className="sl-mobile-tabs" aria-label="Mobile navigation">
        <button
          type="button"
          className={`sl-mobile-tab ${activePage === 'home' ? 'is-active' : ''}`}
          onClick={() => go('home')}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">
            {homeRoute.icon}
          </span>
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`sl-mobile-tab ${
            openSheet === 'instruments' || isGroupActive(instrumentRoutes)
              ? 'is-active'
              : ''
          }`}
          aria-expanded={openSheet === 'instruments'}
          onClick={() =>
            setOpenSheet(openSheet === 'instruments' ? null : 'instruments')
          }
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">♬</span>
          <span>Play</span>
        </button>

        <button
          type="button"
          className={`sl-mobile-tab ${
            openSheet === 'create' || isGroupActive(createRoutes)
              ? 'is-active'
              : ''
          }`}
          aria-expanded={openSheet === 'create'}
          onClick={() =>
            setOpenSheet(openSheet === 'create' ? null : 'create')
          }
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">
            {createRoutes[0]?.icon}
          </span>
          <span>Create</span>
        </button>

        <button
          type="button"
          className={`sl-mobile-tab ${
            activePage === 'my-music' ? 'is-active' : ''
          }`}
          onClick={() => go('my-music')}
        >
          <span className="sl-mobile-tab-icon" aria-hidden="true">
            {libraryRoute.icon}
          </span>
          <span>Library</span>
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
