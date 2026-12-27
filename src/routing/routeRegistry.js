// Central route registry for SingLab (Phase 0 of the navigation redesign).
//
// This is the single source of truth for page ids, titles, sidebar
// grouping/ordering/icons, Home-page feature discovery, and validation.
// `App.jsx` consumes it for hash validation, navigation, breadcrumbs and
// the sidebar; `PageContent.jsx` still renders pages by id as before.
//
// Every production route, hash URL and navigation behaviour is preserved
// exactly. The shape is intentionally extensible for later phases:
// - `aliases`: alternate ids that resolve to a canonical route.
// - `views`: optional nested views inside a grouped workspace route
//   (consumed by later phases; no behaviour yet).
// - `navGroup` / `navOrder`: sidebar placement (null = no sidebar entry).
// - `requiresAuth`: entry only shown when signed in.
// - `hideInPublicNav`: entry hidden in the public (home/account) sidebar.
// - `featured` / `featuredOrder` / `homeDescription`: Home feature cards.

export const DEFAULT_PAGE = 'home'

export const ROUTE_GROUPS = [
  { id: 'top', label: null },
  { id: 'instruments', label: 'INSTRUMENTS' },
  { id: 'create', label: 'CREATE' },
  { id: 'learn', label: 'LEARN' },
  { id: 'practice', label: 'PRACTICE' },
  { id: 'bottom', label: null }
]

export const ROUTES = [
  // Top-level
  { id: 'home', title: 'Home', navGroup: 'top', navOrder: 10, icon: '\u2302' },

  // Instruments
  { id: 'piano', title: 'Piano', navGroup: 'instruments', navOrder: 10, icon: '\u25A5' },
  { id: 'guitar', title: 'Guitar', navGroup: 'instruments', navOrder: 20, icon: '\u266B' },
  { id: 'bass', title: 'Bass Guitar', navGroup: 'instruments', navOrder: 30, icon: '\u266C' },
  { id: 'drum-kit', title: 'Drum Kit', navGroup: 'instruments', navOrder: 40, icon: '🥁' },
  { id: 'drum-machine', title: 'Drum Machine', navGroup: 'instruments', navOrder: 50, icon: '🎛️' },

  // Create
  {
    id: 'studio',
    title: 'Recording Studio',
    navGroup: 'create',
    navOrder: 10,
    icon: '\u25C9',
    featured: true,
    featuredOrder: 2,
    homeDescription: 'Record your voice, listen back, and save your takes.'
  },
  { id: 'chord-progression', title: 'Chord Progression Player', navGroup: 'create', navOrder: 20, icon: '\u266C' },

  // Learn (current production grouping; regrouped in a later phase)
  {
    id: 'find-key',
    title: 'Find Your Key',
    navGroup: 'learn',
    navOrder: 10,
    icon: '\u2315',
    featured: true,
    featuredOrder: 1,
    homeDescription: 'Discover the key of the song you are singing.'
  },
  { id: 'note-finder', title: 'Note Finder', navGroup: 'learn', navOrder: 20, icon: '\u266A' },
  { id: 'interval-finder', title: 'Interval Finder', navGroup: 'learn', navOrder: 30, icon: '\u2194' },
  { id: 'scale-finder', title: 'Scale Finder', navGroup: 'learn', navOrder: 40, icon: '\u266F' },
  { id: 'circle-of-fifths', title: 'Circle of Fifths', navGroup: 'learn', navOrder: 50, icon: '\u25CE' },
  { id: 'academy', title: 'Music Theory Academy', navGroup: 'learn', navOrder: 60, icon: '\u266C' },
  {
    id: 'dashboard',
    title: 'My Learning',
    navGroup: 'learn',
    navOrder: 70,
    icon: '\u25A3',
    requiresAuth: true,
    hideInPublicNav: true
  },
  {
    id: 'my-music',
    title: 'My Music',
    navGroup: 'learn',
    navOrder: 80,
    icon: '\u266B',
    requiresAuth: true
  },
  { id: 'reference-library', title: 'Reference Library', navGroup: 'learn', navOrder: 90, icon: '\u25A4' },

  // Practice
  { id: 'practice', title: 'Interactive Exercises', navGroup: 'practice', navOrder: 10, icon: '\u2727' },
  { id: 'rhythm-studio', title: 'Rhythm & Tempo Studio', navGroup: 'practice', navOrder: 20, icon: '\u266A' },

  // Bottom of the sidebar (account button itself is rendered separately)
  { id: 'settings', title: 'Settings', navGroup: 'bottom', navOrder: 10, icon: '\u2699' },

  // Valid routes with no sidebar entry
  { id: 'account', title: 'Your Account', navGroup: null, navOrder: null, icon: null }
]

export const ROUTE_BY_ID = new Map(ROUTES.map(route => [route.id, route]))

export const VALID_PAGE_IDS = new Set(ROUTES.map(route => route.id))

const ALIAS_TO_ROUTE_ID = new Map(
  ROUTES.flatMap(route =>
    (route.aliases || []).map(alias => [alias, route.id])
  )
)

// Resolve an alias to its canonical page id; unknown ids pass through.
export function resolvePageId(pageId) {
  return ALIAS_TO_ROUTE_ID.get(pageId) || pageId
}

export function isValidPageId(pageId) {
  return VALID_PAGE_IDS.has(resolvePageId(pageId))
}

export function getRoute(pageId) {
  return ROUTE_BY_ID.get(resolvePageId(pageId)) || null
}

export function getRouteTitle(pageId, fallback = 'Workspace') {
  return getRoute(pageId)?.title || fallback
}

// Nested views of a grouped workspace route (later phases; [] today).
export function getRouteViews(pageId) {
  return getRoute(pageId)?.views || []
}

// Sidebar entries for a group, in display order.
export function getNavRoutes(groupId) {
  return ROUTES.filter(route => route.navGroup === groupId).sort(
    (a, b) => (a.navOrder || 0) - (b.navOrder || 0)
  )
}

// Routes featured on the Home page, in display order.
export function getFeaturedRoutes() {
  return ROUTES.filter(route => route.featured).sort(
    (a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0)
  )
}
