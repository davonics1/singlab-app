// Central route registry for SingLab.
//
// Single source of truth for page ids, titles, sidebar grouping/ordering/
// icons, grouped workspaces with nested views, legacy hash aliases, and
// Home-page feature discovery. `App.jsx` consumes it for hash parsing,
// navigation, breadcrumbs, the sidebar and the mobile tab bar;
// `PageContent.jsx` renders the selected route/view.
//
// Routing model:
// - Canonical routes may define `views` (nested tools inside one
//   workspace, e.g. Drums -> Drum Kit | Drum Machine). The hash for a
//   view is `#<route>/<view>`; `#<route>` opens the route's default view.
// - `LEGACY_ALIASES` maps every pre-workspace page id to the route+view
//   that now hosts it, so old links (#drum-machine, #scale-finder, ...)
//   keep working and select the correct view.

export const DEFAULT_PAGE = 'home'

export const ROUTE_GROUPS = [
  { id: 'top', label: null },
  { id: 'workspaces', label: null },
  { id: 'personal', label: null },
  { id: 'bottom', label: null }
]

export const ROUTES = [
  { id: 'home', title: 'Home', navGroup: 'top', navOrder: 10, icon: '\u2302' },

  // Main destinations: one entry per user intent, with related tools
  // presented as tabs inside each workspace.
  {
    id: 'instruments',
    title: 'Instruments',
    navGroup: 'workspaces',
    navOrder: 10,
    icon: '🥁',
    defaultView: 'piano',
    views: [
      { id: 'piano', title: 'Piano' },
      { id: 'guitar', title: 'Guitar' },
      { id: 'bass', title: 'Bass Guitar' },
      { id: 'drums-kit', title: 'Drums · Drum Kit' },
      { id: 'drums-machine', title: 'Drums · Drum Machine' },
      { id: 'ukulele', title: 'Ukulele' },
      { id: 'violin', title: 'Violin' }
    ]
  },
  {
    id: 'music-tools',
    title: 'Music Tools',
    navGroup: 'workspaces',
    navOrder: 20,
    icon: '🎼',
    defaultView: 'chord-finder',
    views: [
      { id: 'chord-finder', title: 'Chord Finder' },
      { id: 'scales', title: 'Scale Finder' },
      { id: 'intervals', title: 'Interval Finder' },
      { id: 'circle', title: 'Circle of Fifths' },
      { id: 'chord-progression', title: 'Chord Progression Player' },
      { id: 'reference', title: 'Reference Library' }
    ]
  },
  {
    id: 'learn',
    title: 'Learn',
    navGroup: 'workspaces',
    navOrder: 30,
    icon: '\u266C',
    defaultView: 'academy',
    views: [
      { id: 'academy', title: 'Music Academy' },
      { id: 'exercises', title: 'Ear Training & Exercises' },
      { id: 'rhythm', title: 'Rhythm & Tempo Studio' },
      { id: 'my-learning', title: 'My Learning' }
    ]
  },
  {
    id: 'studio',
    title: 'Studio',
    navGroup: 'workspaces',
    navOrder: 40,
    icon: '\u25C9',
    defaultView: 'record',
    views: [
      { id: 'record', title: 'Record' },
      { id: 'find-key', title: 'Find Your Key' }
    ]
  },

  // Personal library stays independent from the public workspaces.
  { id: 'my-music', title: 'My Music', navGroup: 'personal', navOrder: 10, icon: '\u266B' },

  { id: 'settings', title: 'Settings', navGroup: 'bottom', navOrder: 10, icon: '\u2699' },
  { id: 'account', title: 'Your Account', navGroup: null, navOrder: null, icon: null }
]

// Legacy page ids and Phase 1 workspace hashes -> the route (+ view)
// that now hosts them. Opening an old link lands on the correct
// destination with the correct view selected.
export const LEGACY_ALIASES = {
  // Pre-unified-workspace instrument pages.
  piano: { route: 'instruments', view: 'piano' },
  guitar: { route: 'instruments', view: 'guitar' },
  bass: { route: 'instruments', view: 'bass' },
  ukulele: { route: 'instruments', view: 'ukulele' },
  violin: { route: 'instruments', view: 'violin' },
  drums: { route: 'instruments', view: 'drums-kit' },
  'drums/kit': { route: 'instruments', view: 'drums-kit' },
  'drums/machine': { route: 'instruments', view: 'drums-machine' },
  'instruments/drums': { route: 'instruments', view: 'drums-kit' },
  'drum-kit': { route: 'instruments', view: 'drums-kit' },
  'drum-machine': { route: 'instruments', view: 'drums-machine' },

  // Recording and key analysis now share the Studio workspace.
  'recording-studio': { route: 'studio', view: 'record' },
  'find-key': { route: 'studio', view: 'find-key' },
  'find-your-key': { route: 'studio', view: 'find-key' },
  analyse: { route: 'studio', view: 'find-key' },
  'analyse/find-key': { route: 'studio', view: 'find-key' },

  // Music tools retain every previous direct link.
  'chord-finder': { route: 'music-tools', view: 'chord-finder' },
  'chord-progression': { route: 'music-tools', view: 'chord-progression' },
  'scale-finder': { route: 'music-tools', view: 'scales' },
  'interval-finder': { route: 'music-tools', view: 'intervals' },
  'circle-of-fifths': { route: 'music-tools', view: 'circle' },
  'reference-library': { route: 'music-tools', view: 'reference' },
  'theory-tools': { route: 'music-tools', view: 'scales' },
  'theory-tools/scales': { route: 'music-tools', view: 'scales' },
  'theory-tools/intervals': { route: 'music-tools', view: 'intervals' },
  'theory-tools/circle': { route: 'music-tools', view: 'circle' },
  'theory-tools/circle-of-fifths': { route: 'music-tools', view: 'circle' },
  'learn/reference': { route: 'music-tools', view: 'reference' },
  'learn/reference-library': { route: 'music-tools', view: 'reference' },
  'analyse/note-finder': { route: 'music-tools', view: 'chord-finder' },
  'note-finder': { route: 'music-tools', view: 'chord-finder' },

  // Learning and practice now share one destination.
  academy: { route: 'learn', view: 'academy' },
  dashboard: { route: 'learn', view: 'my-learning' },
  'my-learning': { route: 'learn', view: 'my-learning' },
  practice: { route: 'learn', view: 'exercises' },
  'practice/exercises': { route: 'learn', view: 'exercises' },
  'practice/rhythm': { route: 'learn', view: 'rhythm' },
  'rhythm-studio': { route: 'learn', view: 'rhythm' }
}

// Home-page feature cards (target is a canonical route or `route/view`).
export const HOME_FEATURES = [
  {
    target: 'find-key',
    title: 'Find Your Key',
    description: 'Discover the key of the song you are singing.',
    featuredOrder: 1
  },
  {
    target: 'studio',
    title: 'Recording Studio',
    description: 'Record your voice, listen back, and save your takes.',
    featuredOrder: 2
  },
  {
    target: 'instruments',
    title: 'Instruments',
    description: 'Piano, guitar, bass, drums, ukulele and violin in one place.',
    featuredOrder: 3
  }
]

export const ROUTE_BY_ID = new Map(ROUTES.map(route => [route.id, route]))

// Canonical route ids (legacy aliases resolve separately, see below).
export const VALID_PAGE_IDS = new Set(ROUTES.map(route => route.id))

export function getRoute(pageId) {
  return ROUTE_BY_ID.get(pageId) || null
}

export function isValidView(routeId, viewId) {
  const route = ROUTE_BY_ID.get(routeId)
  return Boolean(route?.views?.some(view => view.id === viewId))
}

export function getRouteViews(pageId) {
  return getRoute(pageId)?.views || []
}

export function getViewTitle(routeId, viewId) {
  const view = getRouteViews(routeId).find(entry => entry.id === viewId)
  return view?.title || null
}

export function getRouteTitle(pageId, fallback = 'Workspace') {
  return getRoute(pageId)?.title || fallback
}

// "Drums · Drum Machine" style breadcrumb title.
export function getBreadcrumbTitle(routeId, viewId) {
  const routeTitle = getRouteTitle(routeId)
  const viewTitle = viewId ? getViewTitle(routeId, viewId) : null
  return viewTitle && viewTitle !== routeTitle
    ? `${routeTitle} \u00B7 ${viewTitle}`
    : routeTitle
}

// Parse a navigation target — a canonical id, a `route/view` pair, a
// legacy alias, or a canonical id plus an explicit view — into
// `{ routeId, viewId }`. Returns null when nothing matches.
export function parseRouteTarget(target, viewHint) {
  if (!target) return null

  const clean = String(target).replace(/^#/, '')

  const legacy = LEGACY_ALIASES[clean]
  if (legacy) {
    return {
      routeId: legacy.route,
      viewId:
        viewHint && isValidView(legacy.route, viewHint)
          ? viewHint
          : legacy.view
    }
  }

  const [head, viewPart] = clean.split('/')
  const route = ROUTE_BY_ID.get(head)
  if (!route) return null

  if (route.views?.length) {
    const wanted = viewHint || viewPart
    return {
      routeId: route.id,
      viewId: isValidView(route.id, wanted) ? wanted : route.defaultView
    }
  }

  return { routeId: route.id, viewId: null }
}

// Parse `window.location.hash` into the route/view to show.
export function getRouteFromHash(hash) {
  const raw = String(hash || '').replace(/^#/, '')
  return (
    parseRouteTarget(raw) || { routeId: DEFAULT_PAGE, viewId: null }
  )
}

// Canonical id for a target (aliases resolve to their workspace route).
export function resolvePageId(pageId) {
  return parseRouteTarget(pageId)?.routeId || pageId
}

export function isValidPageId(pageId) {
  return Boolean(parseRouteTarget(pageId))
}

// Hash fragment for a route/view pair, e.g. `drums/machine`.
export function buildRouteHash(routeId, viewId) {
  if (viewId && isValidView(routeId, viewId)) {
    return `${routeId}/${viewId}`
  }
  return routeId
}

// Sidebar entries for a group, in display order.
export function getNavRoutes(groupId) {
  return ROUTES.filter(route => route.navGroup === groupId).sort(
    (a, b) => (a.navOrder || 0) - (b.navOrder || 0)
  )
}

// Home-page feature cards, in display order: { id, title, description }
// where `id` is a navigation target accepted by navigateTo().
export function getFeaturedRoutes() {
  return [...HOME_FEATURES]
    .sort((a, b) => a.featuredOrder - b.featuredOrder)
    .map(feature => ({
      id: feature.target,
      title: feature.title,
      description: feature.description
    }))
}
