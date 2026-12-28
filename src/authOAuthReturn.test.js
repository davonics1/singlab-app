import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseOAuthReturnParams } from './authOAuthReturn.js'

// Regression coverage for the Google OAuth post-login bug: redirect
// targets used to end in '/#account', so GoTrue's implicit-flow token
// fragment was appended after it ('#account#access_token=…') and
// supabase-js (URLSearchParams over location.hash) never saw the
// tokens — sign-in succeeded server-side but the app stayed logged
// out. The fix: fragment-free redirect targets + landing navigation
// driven by this parser.

const read = relativePath =>
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')

test('app routes are not mistaken for OAuth returns', () => {
  for (const hash of ['', '#', '#account', '#find-key', '#drums/kit', '#piano']) {
    const parsed = parseOAuthReturnParams(hash)
    assert.equal(parsed.hasOAuthReturn, false, `hash ${hash} should not match`)
    assert.equal(parsed.hasTokens, false)
  }
})

test('clean implicit token return is detected', () => {
  const parsed = parseOAuthReturnParams(
    '#access_token=abc&refresh_token=def&expires_in=3600&token_type=bearer&type=signup'
  )
  assert.equal(parsed.hasOAuthReturn, true)
  assert.equal(parsed.hasTokens, true)
  assert.equal(parsed.type, 'signup')
  assert.equal(parsed.errorDescription, null)
})

test('legacy double-hash return is still detected', () => {
  const parsed = parseOAuthReturnParams(
    '#account#access_token=abc&refresh_token=def&type=bearer'
  )
  assert.equal(parsed.hasOAuthReturn, true)
  assert.equal(parsed.hasTokens, true)
})

test('provider error return exposes its description', () => {
  const parsed = parseOAuthReturnParams(
    '#error=access_denied&error_code=access_denied&error_description=The%20provider%20denied%20access'
  )
  assert.equal(parsed.hasOAuthReturn, true)
  assert.equal(parsed.hasTokens, false)
  assert.equal(parsed.errorDescription, 'The provider denied access')
})

test('recovery return is detected with its type', () => {
  const parsed = parseOAuthReturnParams('#access_token=abc&type=recovery')
  assert.equal(parsed.hasOAuthReturn, true)
  assert.equal(parsed.type, 'recovery')
})

test('supabase client keeps URL session detection enabled', () => {
  const supabaseJs = read('./supabase.js')
  assert.match(supabaseJs, /detectSessionInUrl:\s*true/)
  assert.match(supabaseJs, /persistSession:\s*true/)
})

test('auth redirect targets carry no fragment', () => {
  const authPage = read('./AuthPage.jsx')
  assert.equal(authPage.includes('origin}/#account'), false)
  assert.equal(authPage.includes('origin}/?auth=reset#account'), false)
})

test('App lands OAuth returns on the account page', () => {
  const app = read('./App.jsx')
  assert.match(app, /parseOAuthReturnParams/)
  assert.match(app, /navigateTo(Ref(\.current)?)?\??\.?\('account'\)/)
})
