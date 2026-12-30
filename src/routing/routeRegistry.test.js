import assert from 'node:assert/strict'
import test from 'node:test'
import {
  VALID_PAGE_IDS,
  getBreadcrumbTitle,
  getFeaturedRoutes,
  getNavRoutes,
  getRouteFromHash,
  getRouteViews,
  parseRouteTarget
} from './routeRegistry.js'

test('the sidebar has four focused workspaces and a standalone personal library', () => {
  assert.deepEqual(
    getNavRoutes('workspaces').map(route => route.id),
    ['instruments', 'music-tools', 'learn', 'studio']
  )
  assert.deepEqual(getNavRoutes('personal').map(route => route.id), ['my-music'])
  assert.deepEqual(getNavRoutes('bottom').map(route => route.id), ['settings'])
  assert.deepEqual(
    getNavRoutes('workspaces').map(route => route.title),
    ['Instruments', 'Music Tools', 'Learn', 'Studio']
  )
})

test('Instruments keeps all instrument views in one destination', () => {
  assert.deepEqual(
    getRouteViews('instruments').map(view => view.id),
    ['piano', 'guitar', 'bass', 'drums-kit', 'drums-machine', 'ukulele', 'violin']
  )
  assert.equal(parseRouteTarget('instruments')?.viewId, 'piano')
  assert.deepEqual(getRouteFromHash('#instruments/guitar'), {
    routeId: 'instruments',
    viewId: 'guitar'
  })
  assert.deepEqual(getRouteFromHash('#instruments/drums-machine'), {
    routeId: 'instruments',
    viewId: 'drums-machine'
  })
  for (const oldId of ['piano', 'guitar', 'bass', 'drums']) {
    assert.equal(VALID_PAGE_IDS.has(oldId), false)
  }
})

test('Music Tools contains every current lookup and theory tool', () => {
  assert.deepEqual(
    getRouteViews('music-tools').map(view => view.id),
    ['chord-finder', 'scales', 'intervals', 'circle', 'chord-progression', 'reference']
  )
  assert.equal(parseRouteTarget('music-tools')?.viewId, 'chord-finder')
})

test('Learn combines Academy, ear training, rhythm and progress', () => {
  assert.deepEqual(
    getRouteViews('learn').map(view => view.id),
    ['academy', 'exercises', 'rhythm', 'my-learning']
  )
})

test('Studio combines recording and Find Your Key', () => {
  assert.deepEqual(
    getRouteViews('studio').map(view => view.id),
    ['record', 'find-key']
  )
  assert.deepEqual(getRouteFromHash('#studio'), {
    routeId: 'studio',
    viewId: 'record'
  })
  assert.deepEqual(getRouteFromHash('#studio/find-key'), {
    routeId: 'studio',
    viewId: 'find-key'
  })
  assert.equal(getBreadcrumbTitle('studio', 'find-key'), 'Studio · Find Your Key')
})

test('legacy instrument hashes still resolve into the Instruments workspace', () => {
  const cases = [
    ['#piano', 'piano'],
    ['#guitar', 'guitar'],
    ['#bass', 'bass'],
    ['#ukulele', 'ukulele'],
    ['#violin', 'violin'],
    ['#drums', 'drums-kit'],
    ['#drums/kit', 'drums-kit'],
    ['#drums/machine', 'drums-machine'],
    ['#drum-kit', 'drums-kit'],
    ['#drum-machine', 'drums-machine'],
    ['#instruments/drums', 'drums-kit']
  ]
  for (const [hash, viewId] of cases) {
    assert.deepEqual(getRouteFromHash(hash), {
      routeId: 'instruments',
      viewId
    }, hash)
  }
})

test('all previous standalone routes redirect to their new workspace tabs', () => {
  const cases = [
    ['#find-key', 'studio', 'find-key'],
    ['#recording-studio', 'studio', 'record'],
    ['#chord-finder', 'music-tools', 'chord-finder'],
    ['#chord-progression', 'music-tools', 'chord-progression'],
    ['#scale-finder', 'music-tools', 'scales'],
    ['#interval-finder', 'music-tools', 'intervals'],
    ['#circle-of-fifths', 'music-tools', 'circle'],
    ['#reference-library', 'music-tools', 'reference'],
    ['#theory-tools/scales', 'music-tools', 'scales'],
    ['#theory-tools/intervals', 'music-tools', 'intervals'],
    ['#theory-tools/circle', 'music-tools', 'circle'],
    ['#learn/reference', 'music-tools', 'reference'],
    ['#note-finder', 'music-tools', 'chord-finder'],
    ['#academy', 'learn', 'academy'],
    ['#practice', 'learn', 'exercises'],
    ['#practice/exercises', 'learn', 'exercises'],
    ['#practice/rhythm', 'learn', 'rhythm'],
    ['#rhythm-studio', 'learn', 'rhythm'],
    ['#dashboard', 'learn', 'my-learning']
  ]
  for (const [hash, routeId, viewId] of cases) {
    assert.deepEqual(getRouteFromHash(hash), { routeId, viewId }, hash)
  }
})

test('homepage feature cards retain direct access to Studio and Instruments', () => {
  const featured = getFeaturedRoutes()
  assert.deepEqual(featured.map(route => route.id), [
    'find-key',
    'studio',
    'instruments'
  ])
})
