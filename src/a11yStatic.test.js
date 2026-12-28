import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Static accessibility regression checks (F11): the five 0.5rem
// (8px) labels are unreadable at normal zoom, the settings sign-out
// used a blocking window.confirm, and two dynamic status texts were
// not announced to assistive technology.

const read = relativePath =>
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')

test('no CSS uses the unreadably small 0.5rem font size', () => {
  for (const cssPath of [
    './index.css',
    './styles/Responsive.css',
    './features/instruments/drum-kit/DrumKit.css'
  ]) {
    assert.equal(
      read(cssPath).includes('font-size: 0.5rem'),
      false,
      `${cssPath} still contains font-size: 0.5rem`
    )
  }
})

test('settings sign-out uses an inline confirmation, not window.confirm', () => {
  const settings = read('./settings/SettingsPage.jsx')
  assert.equal(settings.includes('window.confirm'), false)
  assert.match(settings, /confirmingSignOut/)
  assert.match(settings, /Yes, sign out everywhere/)
})

test('dynamic status texts are live regions', () => {
  const pageContent = read('./features/PageContent.jsx')
  assert.match(
    pageContent,
    /className="key-confidence" role="status"/
  )
  assert.match(pageContent, /live-dot[^>]*role="status"/s)
})
