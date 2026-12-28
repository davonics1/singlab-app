import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Static guards for the guest-access model. Behavioral coverage lives
// in e2e/guest.spec.js; these checks pin the structural rules that
// are easy to regress accidentally:
// - Academy (public learning) must not sit behind an AuthPage fallback.
// - Settings (account-specific) must sit behind one.
// - Guest lesson completion is session-local; the cloud insert path
//   remains for signed-in users only.

const read = relativePath =>
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')

function sliceBetween(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker)
  assert.notEqual(start, -1, `marker not found: ${startMarker}`)
  const end = text.indexOf(endMarker, start)
  assert.notEqual(end, -1, `end marker not found: ${endMarker}`)
  return text.slice(start, end)
}

test('Academy view is not gated by an AuthPage fallback', () => {
  const pageContent = read('./features/PageContent.jsx')
  const academyBlock = sliceBetween(
    pageContent,
    "activeView === 'academy'",
    "activeView === 'my-learning'"
  )
  assert.match(academyBlock, /<Academy/)
  assert.equal(academyBlock.includes('AuthPage'), false)
})

test('Settings route requires sign-in', () => {
  const pageContent = read('./features/PageContent.jsx')
  const settingsStart = pageContent.indexOf("activePage === 'settings'")
  assert.notEqual(settingsStart, -1)
  const settingsBlock = pageContent.slice(settingsStart)
  assert.match(settingsBlock, /authUser \?/)
  assert.match(settingsBlock, /<AuthPage/)
  assert.match(settingsBlock, /<SettingsPage/)
})

test('guest lesson completion stays local; cloud insert remains signed-in only', () => {
  const academy = read('./features/academy/Academy.jsx')
  // The guest short-circuit appears before the signed-in insert.
  const guestBranch = academy.indexOf('Guests complete lessons for this session only')
  const insert = academy.indexOf("activity_type: 'lesson_completed'")
  assert.notEqual(guestBranch, -1)
  assert.notEqual(insert, -1)
  assert.ok(guestBranch < insert)
})

test('Practice never writes activity for guests', () => {
  const practice = read('./features/practice/Practice.jsx')
  assert.match(practice, /if \(!user\?\.id\) return/)
  assert.match(practice, /You can practise freely/)
})
