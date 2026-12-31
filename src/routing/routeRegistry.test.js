import assert from 'node:assert/strict'
import test from 'node:test'
import {
  VALID_PAGE_IDS, getBreadcrumbTitle, getFeaturedRoutes, getNavRoutes,
  getRouteFromHash, getRouteViews, parseRouteTarget
} from './routeRegistry.js'

test('navigation separates workspaces, standalone destinations and My Music', () => {
  assert.deepEqual(getNavRoutes('top').map(route => route.id), ['home'])
  assert.deepEqual(getNavRoutes('workspaces').map(route => route.id), [
    'instruments', 'music-lab', 'chord-progression-player', 'personal-vocal-key',
    'chord-finder', 'vocal-practice-coach', 'rhythm-studio', 'ear-training',
    'find-key', 'recording-studio', 'flat-note-detection',
    'sing-and-play', 'learn', 'instrumentalist-marketplace'
  ])
  assert.deepEqual(getNavRoutes('personal').map(route => route.id), ['my-learning', 'my-music'])
  assert.deepEqual(getNavRoutes('bottom').map(route => route.id), ['install-app', 'settings'])
})

test('Instruments keeps all instrument views together', () => {
  assert.deepEqual(getRouteViews('instruments').map(view => view.id), [
    'piano', 'guitar', 'bass', 'drums-kit', 'drums-machine', 'ukulele', 'violin'
  ])
  assert.equal(parseRouteTarget('instruments')?.viewId, 'piano')
})

test('Music Lab contains Scale Finder, Interval Finder and Circle of Fifths only', () => {
  assert.deepEqual(getRouteViews('music-lab').map(view => view.id), [
    'scales', 'intervals', 'circle'
  ])
  assert.equal(parseRouteTarget('music-lab')?.viewId, 'scales')
  assert.deepEqual(parseRouteTarget('chord-finder'), { routeId: 'chord-finder', viewId: null })
})

test('Learn includes the Music Ministry Academy placeholder alongside existing learning areas', () => {
  assert.deepEqual(getRouteViews('learn').map(view => view.id), ['academy', 'reference', 'music-ministry'])
})

test('standalone destinations resolve independently', () => {
  for (const id of ['chord-finder', 'chord-progression-player', 'my-learning', 'rhythm-studio', 'ear-training', 'find-key', 'recording-studio', 'instrumentalist-marketplace', 'personal-vocal-key', 'vocal-practice-coach', 'flat-note-detection', 'sing-and-play', 'install-app']) {
    assert.equal(VALID_PAGE_IDS.has(id), true, id)
    assert.deepEqual(getRouteFromHash(`#${id}`), { routeId: id, viewId: null })
  }
})

test('legacy URLs continue to resolve to the new destinations', () => {
  const cases = [
    ['#piano', 'instruments', 'piano'],
    ['#drum-machine', 'instruments', 'drums-machine'],
    ['#find-key', 'find-key', null],
    ['#find-your-key', 'find-key', null],
    ['#recording-studio', 'recording-studio', null],
    ['#studio', 'recording-studio', null],
    ['#chord-finder', 'chord-finder', null],
    ['#music-tools', 'chord-finder', null],
    ['#note-finder', 'chord-finder', null],
    ['#scale-finder', 'music-lab', 'scales'],
    ['#interval-finder', 'music-lab', 'intervals'],
    ['#circle-of-fifths', 'music-lab', 'circle'],
    ['#chord-progression', 'chord-progression-player', null],
    ['#reference-library', 'learn', 'reference'],
    ['#learn/reference', 'learn', 'reference'],
    ['#academy', 'learn', 'academy'],
    ['#dashboard', 'my-learning', null],
    ['#practice', 'ear-training', null],
    ['#practice/rhythm', 'rhythm-studio', null],
    ['#instrumentalist-marketplace', 'instrumentalist-marketplace', null],
    ['#personal-vocal-key', 'personal-vocal-key', null],
    ['#vocal-practice-coach', 'vocal-practice-coach', null],
    ['#flat-note-detection', 'flat-note-detection', null],
    ['#sing-and-play', 'sing-and-play', null],
    ['#install-app', 'install-app', null],
    ['#learn/music-ministry', 'learn', 'music-ministry']
  ]
  for (const [hash, routeId, viewId] of cases) {
    assert.deepEqual(getRouteFromHash(hash), { routeId, viewId }, hash)
  }
})

test('breadcrumb titles and homepage feature links remain correct', () => {
  assert.equal(getBreadcrumbTitle('music-lab', 'scales'), 'Music Lab · Scale Finder')
  assert.deepEqual(getFeaturedRoutes().map(route => route.id), [
    'find-key', 'recording-studio', 'instruments'
  ])
})
