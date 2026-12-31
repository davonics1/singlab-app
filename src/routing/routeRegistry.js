// Central route registry for SingLab navigation and legacy URL compatibility.

export const DEFAULT_PAGE = 'home'

export const ROUTE_GROUPS = [
  { id: 'top', label: null },
  { id: 'workspaces', label: null },
  { id: 'personal', label: null },
  { id: 'bottom', label: null }
]

export const ROUTES = [
  { id: 'home', title: 'Home', navGroup: 'top', navOrder: 10, icon: '\u2302' },
  {
    id: 'instruments', title: 'Instruments', navGroup: 'workspaces', navOrder: 10,
    icon: '🥁', defaultView: 'piano',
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
    id: 'music-lab', title: 'Music Lab', navGroup: 'workspaces', navOrder: 20,
    icon: '🎼', defaultView: 'scales',
    views: [
      { id: 'scales', title: 'Scale Finder' },
      { id: 'intervals', title: 'Interval Finder' },
      { id: 'circle', title: 'Circle of Fifths' }
    ]
  },
  { id: 'chord-progression-player', title: 'Chord Progression Player', navGroup: 'workspaces', navOrder: 30, icon: '🎹' },
  { id: 'personal-vocal-key', title: 'Personal Vocal Key Finder', navGroup: 'workspaces', navOrder: 40 },
  { id: 'chord-finder', title: 'Chord Finder', navGroup: 'workspaces', navOrder: 50, icon: null },
  { id: 'vocal-practice-coach', title: 'Vocal Practice Coach', navGroup: 'workspaces', navOrder: 60 },
  { id: 'rhythm-studio', title: 'Rhythm & Tempo Studio', navGroup: 'workspaces', navOrder: 70, icon: '🥁' },
  { id: 'ear-training', title: 'Ear Training & Exercises', navGroup: 'workspaces', navOrder: 80, icon: '👂' },
  { id: 'find-key', title: 'Find Your Key', navGroup: 'workspaces', navOrder: 90, icon: '🎤' },
  { id: 'recording-studio', title: 'Recording Studio', navGroup: 'workspaces', navOrder: 100, icon: '⏺' },
  {
    id: 'learn', title: 'Learn', navGroup: 'workspaces', navOrder: 130,
    icon: '\u266C', defaultView: 'academy',
    views: [
      { id: 'academy', title: 'Music Academy' },
      { id: 'reference', title: 'Reference Library' },
      { id: 'music-ministry', title: 'Music Ministry Academy' }
    ]
  },
  { id: 'my-learning', title: 'My Learning', navGroup: 'personal', navOrder: 10, icon: '📈' },
  { id: 'my-music', title: 'My Music', navGroup: 'personal', navOrder: 20, icon: '\u266B' },
  { id: 'flat-note-detection', title: 'Flat Note Detection', navGroup: 'workspaces', navOrder: 110 },
  { id: 'sing-and-play', title: 'Sing & Play', navGroup: 'workspaces', navOrder: 120 },
  { id: 'learn', title: 'Learn', navGroup: 'workspaces', navOrder: 130 },
  { id: 'instrumentalist-marketplace', title: 'Community', navGroup: 'workspaces', navOrder: 140 },
  { id: 'install-app', title: 'Install App', navGroup: 'bottom', navOrder: 5 },
  { id: 'settings', title: 'Settings', navGroup: 'bottom', navOrder: 10, icon: '\u2699' },
  { id: 'account', title: 'Your Account', navGroup: null, navOrder: null, icon: null }
]

export const LEGACY_ALIASES = {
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

  studio: { route: 'recording-studio', view: null },
  'studio/record': { route: 'recording-studio', view: null },
  'studio/find-key': { route: 'find-key', view: null },
  analyse: { route: 'find-key', view: null },
  'analyse/find-key': { route: 'find-key', view: null },

  'music-tools': { route: 'chord-finder', view: null },
  'theory-tools': { route: 'music-lab', view: 'scales' },
  'theory-tools/scales': { route: 'music-lab', view: 'scales' },
  'theory-tools/intervals': { route: 'music-lab', view: 'intervals' },
  'theory-tools/circle': { route: 'music-lab', view: 'circle' },
  'theory-tools/circle-of-fifths': { route: 'music-lab', view: 'circle' },
  'chord-finder': { route: 'chord-finder', view: null },
  'scale-finder': { route: 'music-lab', view: 'scales' },
  'interval-finder': { route: 'music-lab', view: 'intervals' },
  'circle-of-fifths': { route: 'music-lab', view: 'circle' },
  'chord-progression': { route: 'chord-progression-player', view: null },
  'reference-library': { route: 'learn', view: 'reference' },
  'learn/reference': { route: 'learn', view: 'reference' },
  'learn/reference-library': { route: 'learn', view: 'reference' },
  'note-finder': { route: 'chord-finder', view: null },
  'analyse/note-finder': { route: 'chord-finder', view: null },

  academy: { route: 'learn', view: 'academy' },
  dashboard: { route: 'my-learning', view: null },
  practice: { route: 'ear-training', view: null },
  'practice/exercises': { route: 'ear-training', view: null },
  'practice/rhythm': { route: 'rhythm-studio', view: null },
  'rhythm-studio': { route: 'rhythm-studio', view: null },
  'my-learning': { route: 'my-learning', view: null },
  'find-your-key': { route: 'find-key', view: null }
}

export const HOME_FEATURES = [
  { target: 'find-key', title: 'Find Your Key', description: 'Discover the key of the song you are singing.', featuredOrder: 1 },
  { target: 'recording-studio', title: 'Recording Studio', description: 'Record your voice, listen back, and save your takes.', featuredOrder: 2 },
  { target: 'instruments', title: 'Instruments', description: 'Piano, guitar, bass, drums, ukulele and violin in one place.', featuredOrder: 3 }
]

export const ROUTE_BY_ID = new Map(ROUTES.map(route => [route.id, route]))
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

export function getBreadcrumbTitle(routeId, viewId) {
  const routeTitle = getRouteTitle(routeId)
  const viewTitle = viewId ? getViewTitle(routeId, viewId) : null
  return viewTitle && viewTitle !== routeTitle ? `${routeTitle} · ${viewTitle}` : routeTitle
}

export function parseRouteTarget(target, viewHint) {
  if (!target) return null
  const clean = String(target).replace(/^#/, '')
  const legacy = LEGACY_ALIASES[clean]
  if (legacy) {
    return {
      routeId: legacy.route,
      viewId: viewHint && isValidView(legacy.route, viewHint) ? viewHint : legacy.view
    }
  }

  const [head, viewPart] = clean.split('/')
  const route = ROUTE_BY_ID.get(head)
  if (!route) return null

  if (route.views?.length) {
    const wanted = viewHint || viewPart
    return { routeId: route.id, viewId: isValidView(route.id, wanted) ? wanted : route.defaultView }
  }
  return { routeId: route.id, viewId: null }
}

export function getRouteFromHash(hash) {
  const raw = String(hash || '').replace(/^#/, '')
  return parseRouteTarget(raw) || { routeId: DEFAULT_PAGE, viewId: null }
}

export function resolvePageId(pageId) {
  return parseRouteTarget(pageId)?.routeId || pageId
}

export function isValidPageId(pageId) {
  return Boolean(parseRouteTarget(pageId))
}

export function buildRouteHash(routeId, viewId) {
  return viewId && isValidView(routeId, viewId) ? `${routeId}/${viewId}` : routeId
}

export function getNavRoutes(groupId) {
  return ROUTES.filter(route => route.navGroup === groupId).sort((a, b) => (a.navOrder || 0) - (b.navOrder || 0))
}

export function getFeaturedRoutes() {
  return [...HOME_FEATURES].sort((a, b) => a.featuredOrder - b.featuredOrder).map(feature => ({
    id: feature.target, title: feature.title, description: feature.description
  }))
}
