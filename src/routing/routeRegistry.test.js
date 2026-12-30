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

// Unified Instruments workspace regressions: one canonical route
// with instrument views, and every pre-workspace instrument hash
// preserved as an alias so old links keep landing on the right
// instrument (and the right Drums view).

test('instruments is a single sidebar destination with instrument views', () => {
  const nav = getNavRoutes('instruments')
  assert.deepEqual(
    nav.map(route => route.id),
    ['instruments']
  )
  assert.equal(VALID_PAGE_IDS.has('instruments'), true)
  // Standalone instrument pages no longer exist as canonical routes.
  for (const oldId of ['piano', 'guitar', 'bass', 'drums']) {
    assert.equal(VALID_PAGE_IDS.has(oldId), false, `${oldId} should not be canonical`)
  }

  assert.deepEqual(
    getRouteViews('instruments').map(view => view.id),
    ['piano', 'guitar', 'bass', 'drums-kit', 'drums-machine', 'ukulele', 'violin']
  )
  assert.equal(parseRouteTarget('instruments')?.viewId, 'piano')
})

test('canonical instruments hashes resolve to their views', () => {
  assert.deepEqual(getRouteFromHash('#instruments'), {
    routeId: 'instruments',
    viewId: 'piano'
  })
  assert.deepEqual(getRouteFromHash('#instruments/guitar'), {
    routeId: 'instruments',
    viewId: 'guitar'
  })
  assert.deepEqual(getRouteFromHash('#instruments/drums-machine'), {
    routeId: 'instruments',
    viewId: 'drums-machine'
  })
  assert.deepEqual(getRouteFromHash('#instruments/violin'), {
    routeId: 'instruments',
    viewId: 'violin'
  })
})

test('legacy instrument hashes still resolve into the workspace', () => {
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
    assert.deepEqual(
      getRouteFromHash(hash),
      { routeId: 'instruments', viewId },
      `${hash} should resolve to instruments/${viewId}`
    )
  }
})

test('breadcrumb and homepage entries point at the unified workspace', () => {
  assert.equal(
    getBreadcrumbTitle('instruments', 'drums-machine'),
    'Instruments · Drums · Drum Machine'
  )
  assert.equal(getBreadcrumbTitle('instruments', 'piano'), 'Instruments · Piano')

  const featured = getFeaturedRoutes()
  assert.ok(
    featured.some(route => route.id === 'instruments'),
    'homepage should feature the unified Instruments destination'
  )
})
