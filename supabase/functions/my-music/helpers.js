// Pure helpers for the my-music Edge Function.
//
// No Deno or Supabase dependencies so this module can be unit-tested
// with `node --test` (see helpers.test.js) outside the Edge runtime.
// index.ts imports everything it needs from here; anything that talks
// to Deno, Supabase or R2 stays in index.ts.

export const DEFAULT_QUOTA_BYTES = 512 * 1024 * 1024

// Development origins allowed when MY_MUSIC_ALLOWED_ORIGINS is not set.
// Production origins must be configured explicitly via that secret —
// see the deployment notes in the PR / supabase/MIGRATION_HISTORY.md.
export const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
]

export function parseAllowedOrigins(value) {
  if (!value) return [...DEFAULT_ALLOWED_ORIGINS]
  const parsed = String(value)
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean)
  return parsed.length > 0 ? parsed : [...DEFAULT_ALLOWED_ORIGINS]
}

// An allowlist entry is either an exact origin ("https://app.example.com"),
// "*" (explicit opt-in to allow any — not recommended), or a
// single-label wildcard subdomain ("https://*.vercel.app"). Wildcard
// entries never match the bare suffix domain or multi-level subdomains.
export function isOriginAllowed(origin, allowedOrigins) {
  if (!origin || typeof origin !== 'string') return false

  for (const pattern of allowedOrigins) {
    if (pattern === '*' || pattern === origin) return true

    const wildcard = pattern.match(/^([a-z][a-z0-9+.-]*):\/\/\*\.(.+)$/i)
    if (!wildcard) continue

    let url
    try {
      url = new URL(origin)
    } catch {
      continue
    }
    if (url.protocol !== `${wildcard[1].toLowerCase()}:`) continue

    const suffix = `.${wildcard[2].toLowerCase()}`
    if (!url.hostname.endsWith(suffix)) continue

    const label = url.hostname.slice(0, -suffix.length)
    if (label && !label.includes('.')) return true
  }

  return false
}

export function corsHeadersForRequest(origin, allowedOrigins) {
  const headers = { Vary: 'Origin' }
  if (isOriginAllowed(origin, allowedOrigins)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Headers'] =
      'authorization, x-client-info, apikey, content-type'
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
  }
  return headers
}

// Simple per-key token bucket. State lives in the isolate's memory, so
// limits are per-instance best-effort (Supabase may run several
// isolates); they still blunt single-client abuse loops. `now` is
// injectable for tests.
export function createRateLimiter({ capacity, refillIntervalMs, now = () => Date.now() }) {
  const buckets = new Map()

  return {
    take(key) {
      const timestamp = now()
      let bucket = buckets.get(key)
      if (!bucket) {
        bucket = { tokens: capacity, lastRefill: timestamp }
        buckets.set(key, bucket)
      }

      const refill = Math.floor((timestamp - bucket.lastRefill) / refillIntervalMs)
      if (refill > 0) {
        bucket.tokens = Math.min(capacity, bucket.tokens + refill)
        bucket.lastRefill += refill * refillIntervalMs
      }

      if (bucket.tokens > 0) {
        bucket.tokens -= 1
        return { allowed: true, retryAfterSeconds: 0 }
      }

      if (buckets.size > 1000) {
        for (const [candidateKey, candidate] of buckets) {
          if (candidate.tokens >= capacity) buckets.delete(candidateKey)
        }
      }

      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((bucket.lastRefill + refillIntervalMs - timestamp) / 1000)
        )
      }
    }
  }
}

export function parseQuotaBytes(value, defaultBytes = DEFAULT_QUOTA_BYTES) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : defaultBytes
}

export function quotaCheck({ usedBytes, incomingBytes, quotaBytes }) {
  const used = Number.isFinite(usedBytes) && usedBytes > 0 ? usedBytes : 0
  return {
    allowed: used + incomingBytes <= quotaBytes,
    usedBytes: used,
    remainingBytes: Math.max(0, quotaBytes - used)
  }
}

const UUID_PREFIX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// App object keys are "<user_id>/<single file name>". Anything else in
// the bucket is not ours to manage and must never be auto-deleted.
export function parseOwnedKey(key) {
  if (typeof key !== 'string') return null
  const slash = key.indexOf('/')
  if (slash <= 0) return null

  const userId = key.slice(0, slash)
  const rest = key.slice(slash + 1)
  if (!UUID_PREFIX.test(userId) || !rest || rest.includes('/')) return null

  return { userId, rest }
}

// An object is only an orphan candidate when it follows the app key
// scheme AND is older than the safety window (protects uploads whose
// DB insert is still in flight) AND no library row references it.
export function isOrphanCandidate({
  key,
  lastModifiedMs,
  nowMs,
  minAgeMs,
  referencedKeys
}) {
  if (!parseOwnedKey(key)) return false
  if (!Number.isFinite(lastModifiedMs)) return false
  if (nowMs - lastModifiedMs < minAgeMs) return false
  if (referencedKeys && referencedKeys.has(key)) return false
  return true
}

export function unescapeXml(text) {
  return String(text)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, '&')
}

// Minimal ListObjectsV2 response parser: extracts Contents entries
// plus pagination state. Regex-based on purpose (no DOM dependency in
// the Edge runtime); keys are XML-unescaped.
export function parseListObjectsXml(xml) {
  const text = String(xml || '')
  const entries = []

  for (const block of text.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const body = block[1]
    const key = body.match(/<Key>([\s\S]*?)<\/Key>/)?.[1]
    if (!key) continue
    const lastModified = body.match(/<LastModified>([\s\S]*?)<\/LastModified>/)?.[1]
    const size = body.match(/<Size>([\s\S]*?)<\/Size>/)?.[1]
    const lastModifiedMs = lastModified ? Date.parse(lastModified) : NaN
    entries.push({
      key: unescapeXml(key),
      sizeBytes: size ? Number(size) || 0 : 0,
      lastModifiedMs: Number.isFinite(lastModifiedMs) ? lastModifiedMs : null
    })
  }

  return {
    entries,
    isTruncated: /<IsTruncated>true<\/IsTruncated>/.test(text),
    nextContinuationToken:
      text.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/)?.[1] ?? null
  }
}

// Length-checked constant-time comparison for bearer-token checks.
export function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  if (a.length !== b.length) return false
  let diff = 0
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}
