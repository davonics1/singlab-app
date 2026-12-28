import assert from 'node:assert/strict'
import test from 'node:test'

// Without VITE_SENTRY_DSN (the test environment), monitoring must be a
// complete no-op: init resolves, capturing never throws, and the
// Sentry SDK is never imported.

const { initMonitoring, captureError } = await import('./monitoring.js')

test('initMonitoring resolves quietly when no DSN is configured', async () => {
  await assert.doesNotReject(() => initMonitoring())
})

test('captureError is a safe no-op before/without initialization', () => {
  assert.doesNotThrow(() => captureError(new Error('boom')))
  assert.doesNotThrow(() =>
    captureError(new Error('boom'), { componentStack: 'at App' })
  )
  assert.doesNotThrow(() => captureError(undefined))
})
