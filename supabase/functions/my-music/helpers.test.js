import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_ALLOWED_ORIGINS,
  DEFAULT_QUOTA_BYTES,
  corsHeadersForRequest,
  createRateLimiter,
  isOrphanCandidate,
  isOriginAllowed,
  parseAllowedOrigins,
  parseListObjectsXml,
  parseOwnedKey,
  parseQuotaBytes,
  quotaCheck,
  timingSafeStringEqual
} from './helpers.js'

const USER_ID = '3f8a2b6c-1234-4abc-9def-0123456789ab'

test('parseAllowedOrigins falls back to dev defaults and parses lists', () => {
  assert.deepEqual(parseAllowedOrigins(undefined), DEFAULT_ALLOWED_ORIGINS)
  assert.deepEqual(parseAllowedOrigins(''), DEFAULT_ALLOWED_ORIGINS)
  assert.deepEqual(
    parseAllowedOrigins(' https://app.example.com , https://*.vercel.app '),
    ['https://app.example.com', 'https://*.vercel.app']
  )
})

test('isOriginAllowed matches exact origins and wildcards safely', () => {
  const allowed = ['https://singlab.example.com', 'https://*.vercel.app']

  assert.equal(isOriginAllowed('https://singlab.example.com', allowed), true)
  assert.equal(isOriginAllowed('https://evil.example.com', allowed), false)
  assert.equal(
    isOriginAllowed('https://singlab-git-branch-davonics.vercel.app', allowed),
    true
  )
  // Bare suffix and multi-level subdomains must not match the wildcard.
  assert.equal(isOriginAllowed('https://vercel.app', allowed), false)
  assert.equal(isOriginAllowed('https://a.b.vercel.app', allowed), false)
  // Scheme must match too.
  assert.equal(isOriginAllowed('http://singlab-git-x.vercel.app', allowed), false)
  assert.equal(isOriginAllowed(undefined, allowed), false)
  assert.equal(isOriginAllowed('not a url', allowed), false)
  assert.equal(isOriginAllowed('https://anything.example.com', ['*']), true)
})

test('corsHeadersForRequest only echoes allowlisted origins', () => {
  const allowed = ['https://singlab.example.com']

  const allowedHeaders = corsHeadersForRequest(
    'https://singlab.example.com',
    allowed
  )
  assert.equal(
    allowedHeaders['Access-Control-Allow-Origin'],
    'https://singlab.example.com'
  )
  assert.equal(allowedHeaders.Vary, 'Origin')

  const deniedHeaders = corsHeadersForRequest('https://evil.example.com', allowed)
  assert.equal(deniedHeaders['Access-Control-Allow-Origin'], undefined)
  assert.equal(deniedHeaders.Vary, 'Origin')

  const originless = corsHeadersForRequest(undefined, allowed)
  assert.equal(originless['Access-Control-Allow-Origin'], undefined)
})

test('rate limiter allows bursts up to capacity then refills over time', () => {
  let nowMs = 0
  const limiter = createRateLimiter({
    capacity: 3,
    refillIntervalMs: 1000,
    now: () => nowMs
  })

  assert.equal(limiter.take('user-a').allowed, true)
  assert.equal(limiter.take('user-a').allowed, true)
  assert.equal(limiter.take('user-a').allowed, true)

  const blocked = limiter.take('user-a')
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.retryAfterSeconds, 1)

  // Other keys are unaffected.
  assert.equal(limiter.take('user-b').allowed, true)

  nowMs = 1000
  assert.equal(limiter.take('user-a').allowed, true)
  assert.equal(limiter.take('user-a').allowed, false)
})

test('quotaCheck enforces the per-user byte budget', () => {
  assert.equal(
    quotaCheck({ usedBytes: 100, incomingBytes: 50, quotaBytes: 200 }).allowed,
    true
  )
  assert.equal(
    quotaCheck({ usedBytes: 150, incomingBytes: 50, quotaBytes: 200 }).allowed,
    true
  )
  assert.equal(
    quotaCheck({ usedBytes: 151, incomingBytes: 50, quotaBytes: 200 }).allowed,
    false
  )
  // Missing/corrupt usage counts as zero rather than blocking the user.
  assert.deepEqual(
    quotaCheck({ usedBytes: NaN, incomingBytes: 10, quotaBytes: 200 }),
    { allowed: true, usedBytes: 0, remainingBytes: 200 }
  )
})

test('parseQuotaBytes falls back to the default for invalid values', () => {
  assert.equal(parseQuotaBytes(undefined), DEFAULT_QUOTA_BYTES)
  assert.equal(parseQuotaBytes('not-a-number'), DEFAULT_QUOTA_BYTES)
  assert.equal(parseQuotaBytes('-5'), DEFAULT_QUOTA_BYTES)
  assert.equal(parseQuotaBytes('1073741824'), 1073741824)
})

test('parseOwnedKey only accepts the app key scheme', () => {
  assert.deepEqual(parseOwnedKey(`${USER_ID}/abc-123.mp3`), {
    userId: USER_ID,
    rest: 'abc-123.mp3'
  })
  assert.equal(parseOwnedKey('../secret.mp3'), null)
  assert.equal(parseOwnedKey(`${USER_ID}/nested/file.mp3`), null)
  assert.equal(parseOwnedKey('not-a-uuid/file.mp3'), null)
  assert.equal(parseOwnedKey('no-slash.mp3'), null)
  assert.equal(parseOwnedKey(undefined), null)
})

test('isOrphanCandidate requires age, app key shape and no DB reference', () => {
  const key = `${USER_ID}/orphan.mp3`
  const base = {
    key,
    lastModifiedMs: 0,
    nowMs: 72 * 60 * 60 * 1000,
    minAgeMs: 48 * 60 * 60 * 1000,
    referencedKeys: new Set()
  }

  assert.equal(isOrphanCandidate(base), true)
  assert.equal(
    isOrphanCandidate({ ...base, referencedKeys: new Set([key]) }),
    false
  )
  assert.equal(
    isOrphanCandidate({ ...base, nowMs: 24 * 60 * 60 * 1000 }),
    false
  )
  assert.equal(isOrphanCandidate({ ...base, key: 'misc/file.mp3' }), false)
  assert.equal(isOrphanCandidate({ ...base, lastModifiedMs: null }), false)
})

test('parseListObjectsXml extracts entries and pagination state', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <Name>singlab</Name><MaxKeys>2</MaxKeys><IsTruncated>true</IsTruncated>
  <Contents>
    <Key>${USER_ID}/a&amp;b.mp3</Key>
    <LastModified>2026-12-20T10:00:00.000Z</LastModified>
    <Size>12345</Size>
  </Contents>
  <Contents>
    <Key>${USER_ID}/second.wav</Key>
    <LastModified>2026-12-21T11:30:00.000Z</LastModified>
    <Size>678</Size>
  </Contents>
  <NextContinuationToken>token-123</NextContinuationToken>
</ListBucketResult>`

  const parsed = parseListObjectsXml(xml)
  assert.equal(parsed.isTruncated, true)
  assert.equal(parsed.nextContinuationToken, 'token-123')
  assert.equal(parsed.entries.length, 2)
  assert.equal(parsed.entries[0].key, `${USER_ID}/a&b.mp3`)
  assert.equal(parsed.entries[0].sizeBytes, 12345)
  assert.equal(
    parsed.entries[0].lastModifiedMs,
    Date.parse('2026-12-20T10:00:00.000Z')
  )
  assert.equal(parsed.entries[1].key, `${USER_ID}/second.wav`)
})

test('timingSafeStringEqual compares without early exit', () => {
  assert.equal(timingSafeStringEqual('secret-token', 'secret-token'), true)
  assert.equal(timingSafeStringEqual('secret-token', 'secret-tokem'), false)
  assert.equal(timingSafeStringEqual('short', 'much-longer-value'), false)
  assert.equal(timingSafeStringEqual(undefined, 'x'), false)
})
