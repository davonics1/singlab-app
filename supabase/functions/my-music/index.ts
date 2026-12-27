// SingLab "My Music" Edge Function — secure bridge between the app and Cloudflare R2.
//
// Security model:
// - Every function action must carry a valid Supabase user JWT, verified in-function
//   via supabase.auth.getUser(). Gateway JWT verification is disabled for this
//   function (see supabase/config.toml: verify_jwt = false) so that browser CORS
//   preflight OPTIONS requests, which cannot carry credentials, can reach the
//   handler below; the handler itself still rejects every unauthenticated action.
// - R2 credentials live ONLY in Edge Function secrets; they are never sent to the browser.
// - The R2 bucket stays private: the browser only receives short-lived presigned URLs.
// - Every object key is prefixed with the owner's user id ("<user_id>/<uuid>.<ext>") and the
//   function refuses to sign or delete keys outside the caller's prefix.
// - Playback/deletion always loads the metadata row through the caller's own RLS-scoped client
//   and re-checks user_id, so one user can never access another user's files.
//
// Actions (POST JSON):
//   { action: "createUploadUrl", fileName, mimeType, sizeBytes, kind }
//   { action: "getPlaybackUrl", itemId }
//   { action: "deleteFile", itemId }        (deletes the R2 object, then the DB row)
//   { action: "deleteObject", key }         (orphan cleanup after a failed DB insert)

import { createClient } from '@supabase/supabase-js'

const MAX_AUDIO_BYTES = 200 * 1024 * 1024
const MAX_VIDEO_BYTES = 500 * 1024 * 1024
const UPLOAD_URL_EXPIRES_SECONDS = 15 * 60
const PLAYBACK_URL_EXPIRES_SECONDS = 60 * 60

const AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/webm',
  'audio/flac',
  'audio/x-flac',
  'audio/aac',
  'audio/opus',
  'audio/aiff',
  'audio/aif',
  'audio/x-aiff'
])

const VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v'
])

const AUDIO_EXTENSIONS = new Set([
  '.mp3', '.m4a', '.wav', '.ogg', '.oga', '.webm', '.flac', '.aac', '.opus', '.aiff', '.aif'
])

const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov', '.m4v'])

const EXTENSION_BY_MIME = {
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/wave': '.wav',
  'audio/ogg': '.ogg',
  'audio/webm': '.webm',
  'audio/flac': '.flac',
  'audio/x-flac': '.flac',
  'audio/aac': '.aac',
  'audio/opus': '.opus',
  'audio/aiff': '.aiff',
  'audio/aif': '.aiff',
  'audio/x-aiff': '.aiff',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v'
}

// ---- BEGIN SIGNING (pure SigV4 helpers — no Deno/Supabase dependencies) ----

const textEncoder = new TextEncoder()

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(text))
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function hmacSha256(key, message) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, textEncoder.encode(message))
  return new Uint8Array(signature)
}

async function getSigningKey(secretAccessKey, dateStamp) {
  const kDate = await hmacSha256(textEncoder.encode('AWS4' + secretAccessKey), dateStamp)
  const kRegion = await hmacSha256(kDate, 'auto')
  const kService = await hmacSha256(kRegion, 's3')
  return hmacSha256(kService, 'aws4_request')
}

function formatAmzDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function encodeRfc3986(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, char =>
    '%' + char.charCodeAt(0).toString(16).toUpperCase()
  )
}

function canonicalUriFor(bucket, key) {
  const path = '/' + bucket + '/' + key
  return path.split('/').map(encodeRfc3986).join('/')
}

function sortedHeaderBlock(headers) {
  return Object.keys(headers)
    .sort()
    .map(name => `${name}:${headers[name]}\n`)
    .join('')
}

async function buildStringToSign({ amzDate, dateStamp, canonicalRequest }) {
  const hashedCanonical = await sha256Hex(canonicalRequest)
  return [
    'AWS4-HMAC-SHA256',
    amzDate,
    `${dateStamp}/auto/s3/aws4_request`,
    hashedCanonical
  ].join('\n')
}

async function presignR2Url({
  accessKeyId,
  secretAccessKey,
  host,
  bucket,
  method,
  key,
  expiresSeconds,
  signedHeaders,
  now
}) {
  const amzDate = formatAmzDate(now)
  const dateStamp = amzDate.slice(0, 8)
  const scope = `${dateStamp}/auto/s3/aws4_request`
  const canonicalUri = canonicalUriFor(bucket, key)
  const signedHeaderNames = Object.keys(signedHeaders).sort()
  const canonicalHeaders = sortedHeaderBlock(signedHeaders)
  const signedHeadersValue = signedHeaderNames.join(';')

  const queryParams = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${accessKeyId}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresSeconds),
    'X-Amz-SignedHeaders': signedHeadersValue
  }
  const canonicalQuery = Object.keys(queryParams)
    .sort()
    .map(name => `${encodeRfc3986(name)}=${encodeRfc3986(queryParams[name])}`)
    .join('&')

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeadersValue,
    'UNSIGNED-PAYLOAD'
  ].join('\n')

  const stringToSign = await buildStringToSign({ amzDate, dateStamp, canonicalRequest })
  const signingKey = await getSigningKey(secretAccessKey, dateStamp)
  const signatureBytes = await hmacSha256(signingKey, stringToSign)
  const signature = Array.from(signatureBytes)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')

  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`
}

async function signR2Request({
  accessKeyId,
  secretAccessKey,
  host,
  bucket,
  method,
  key,
  now
}) {
  const amzDate = formatAmzDate(now)
  const dateStamp = amzDate.slice(0, 8)
  const scope = `${dateStamp}/auto/s3/aws4_request`
  const canonicalUri = canonicalUriFor(bucket, key)
  const emptyPayloadHash = await sha256Hex('')

  const headers = {
    host,
    'x-amz-content-sha256': emptyPayloadHash,
    'x-amz-date': amzDate
  }
  const signedHeaderNames = Object.keys(headers).sort()
  const canonicalRequest = [
    method,
    canonicalUri,
    '',
    sortedHeaderBlock(headers),
    signedHeaderNames.join(';'),
    emptyPayloadHash
  ].join('\n')

  const stringToSign = await buildStringToSign({ amzDate, dateStamp, canonicalRequest })
  const signingKey = await getSigningKey(secretAccessKey, dateStamp)
  const signatureBytes = await hmacSha256(signingKey, stringToSign)
  const signature = Array.from(signatureBytes)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')

  return {
    url: `https://${host}${canonicalUri}`,
    headers: {
      'x-amz-content-sha256': emptyPayloadHash,
      'x-amz-date': amzDate,
      Authorization:
        `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, ` +
        `SignedHeaders=${signedHeaderNames.join(';')}, Signature=${signature}`
    }
  }
}

// ---- END SIGNING ----

function getR2Config() {
  const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID')
  const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY')
  const endpoint = Deno.env.get('R2_ENDPOINT') || 'https://f1904651f267f1f123a65653fe903ccf.r2.cloudflarestorage.com'
  const bucket = Deno.env.get('R2_BUCKET') || 'singlab'

  if (!accessKeyId || !secretAccessKey) {
    throw new Error('R2 credentials are not configured on the server.')
  }

  return {
    accessKeyId,
    secretAccessKey,
    host: new URL(endpoint).host,
    bucket
  }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

function normalizeMimeType(mimeType) {
  return String(mimeType || '').split(';')[0].trim().toLowerCase()
}

function extensionFromFileName(fileName) {
  const match = String(fileName || '').toLowerCase().match(/(\.[a-z0-9]{1,8})$/)
  return match ? match[1] : ''
}

function isOwnedKey(key, userId) {
  return (
    typeof key === 'string' &&
    key.startsWith(`${userId}/`) &&
    !key.includes('..') &&
    !key.includes('//')
  )
}

async function loadOwnedItem(supabase, userId, itemId) {
  if (!itemId || typeof itemId !== 'string') return null

  // The caller's RLS-scoped client can only see their own rows; the explicit
  // user_id re-check is defence in depth.
  const { data, error } = await supabase
    .from('saved_music_items')
    .select('*')
    .eq('id', itemId)
    .maybeSingle()

  if (error || !data || data.user_id !== userId) return null
  if (!isOwnedKey(data.data?.r2Key, userId)) return null
  return data
}

async function deleteR2Object(config, key) {
  const signed = await signR2Request({
    ...config,
    method: 'DELETE',
    key,
    now: new Date()
  })
  const response = await fetch(signed.url, {
    method: 'DELETE',
    headers: signed.headers
  })
  if (!response.ok && response.status !== 204 && response.status !== 404) {
    throw new Error(`R2 delete failed (${response.status}).`)
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  let payload
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400)
  }

  const authHeader = req.headers.get('Authorization') || ''
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')

  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: 'Server is not configured.' }, 500)
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  })

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return jsonResponse({ error: 'You must be signed in to use My Music.' }, 401)
  }

  try {
    const config = getR2Config()

    if (payload.action === 'createUploadUrl') {
      const kind = payload.kind === 'video' ? 'video' : payload.kind === 'audio' ? 'audio' : null
      const mimeType = normalizeMimeType(payload.mimeType)
      const sizeBytes = Number(payload.sizeBytes)

      if (!kind) {
        return jsonResponse({ error: 'kind must be "audio" or "video".' }, 400)
      }

      const allowedMimes = kind === 'audio' ? AUDIO_MIME_TYPES : VIDEO_MIME_TYPES
      if (!allowedMimes.has(mimeType)) {
        return jsonResponse(
          { error: `Unsupported ${kind} file type${mimeType ? `: ${mimeType}` : ''}.` },
          400
        )
      }

      const maxBytes = kind === 'audio' ? MAX_AUDIO_BYTES : MAX_VIDEO_BYTES
      if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
        return jsonResponse(
          {
            error:
              `File size must be between 1 byte and ` +
              `${Math.round(maxBytes / (1024 * 1024))} MB for ${kind} files.`
          },
          400
        )
      }

      const allowedExtensions = kind === 'audio' ? AUDIO_EXTENSIONS : VIDEO_EXTENSIONS
      const fileExtension = extensionFromFileName(payload.fileName)
      let extension = ''

      if (fileExtension) {
        if (!allowedExtensions.has(fileExtension)) {
          return jsonResponse(
            { error: `Unsupported ${kind} file extension: ${fileExtension}` },
            400
          )
        }
        extension = fileExtension
      } else {
        extension = EXTENSION_BY_MIME[mimeType] || ''
      }

      if (!extension) {
        return jsonResponse({ error: 'Could not determine a supported file extension.' }, 400)
      }

      const key = `${user.id}/${crypto.randomUUID()}${extension}`

      const uploadUrl = await presignR2Url({
        ...config,
        method: 'PUT',
        key,
        expiresSeconds: UPLOAD_URL_EXPIRES_SECONDS,
        signedHeaders: {
          host: config.host,
          'content-length': String(sizeBytes),
          'content-type': mimeType
        },
        now: new Date()
      })

      return jsonResponse({
        key,
        uploadUrl,
        mimeType,
        expiresInSeconds: UPLOAD_URL_EXPIRES_SECONDS
      })
    }

    if (payload.action === 'getPlaybackUrl') {
      const item = await loadOwnedItem(supabase, user.id, payload.itemId)
      if (!item) {
        return jsonResponse({ error: 'Item not found.' }, 404)
      }

      const url = await presignR2Url({
        ...config,
        method: 'GET',
        key: item.data.r2Key,
        expiresSeconds: PLAYBACK_URL_EXPIRES_SECONDS,
        signedHeaders: { host: config.host },
        now: new Date()
      })

      return jsonResponse({
        url,
        mimeType: item.data.mimeType || '',
        expiresInSeconds: PLAYBACK_URL_EXPIRES_SECONDS
      })
    }

    if (payload.action === 'deleteFile') {
      const item = await loadOwnedItem(supabase, user.id, payload.itemId)
      if (!item) {
        return jsonResponse({ error: 'Item not found.' }, 404)
      }

      // Object first: if this fails the row stays so the user can retry.
      await deleteR2Object(config, item.data.r2Key)

      const { error: deleteError } = await supabase
        .from('saved_music_items')
        .delete()
        .eq('id', item.id)

      if (deleteError) {
        return jsonResponse(
          {
            error:
              'The stored file was deleted, but removing its library entry failed. ' +
              'Please refresh and try again.'
          },
          500
        )
      }

      return jsonResponse({ ok: true })
    }

    if (payload.action === 'deleteObject') {
      if (!isOwnedKey(payload.key, user.id)) {
        return jsonResponse({ error: 'Invalid file key.' }, 400)
      }
      await deleteR2Object(config, payload.key)
      return jsonResponse({ ok: true })
    }

    return jsonResponse({ error: 'Unknown action.' }, 400)
  } catch (error) {
    console.error('my-music function error:', error)
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Unexpected server error.' },
      500
    )
  }
})
