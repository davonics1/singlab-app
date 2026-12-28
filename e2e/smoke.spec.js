import { test, expect } from '@playwright/test'

// Signed-out browser smoke tests (F10). These guard the failure mode
// that motivated the suite: a route silently rendering a blank page
// (e.g. the lazy-chunk fallback or an unhandled runtime error) after
// a refactor. Authenticated flows are covered manually; signing in
// here would require real Supabase credentials in CI.

const PUBLIC_ROUTES = [
  '',
  'piano',
  'guitar',
  'bass',
  'drums',
  'studio',
  'chord-progression',
  'find-key',
  'chord-finder',
  'practice',
  'rhythm-studio',
  'learn',
  'theory-tools',
  'account'
]

const IGNORED_CONSOLE_ERRORS = [/favicon/i, /example\.local/i]

for (const route of PUBLIC_ROUTES) {
  test(`signed-out route renders real content: ${route || '(home)'}`, async ({
    page
  }) => {
    const consoleErrors = []
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await page.goto(route ? `/#${route}` : '/')

    // The app must mount and render its shell.
    await expect(page.locator('#root')).not.toBeEmpty()

    // ...not the top-level error-boundary fallback.
    await expect(page.getByText('Something went wrong')).toHaveCount(0)

    // ...and the page must contain real content, not a blank screen.
    const bodyText = await page.locator('body').innerText()
    expect(bodyText.trim().length).toBeGreaterThan(50)

    const unexpected = consoleErrors.filter(
      text => !IGNORED_CONSOLE_ERRORS.some(pattern => pattern.test(text))
    )
    expect(
      unexpected,
      `unexpected console errors:\n${unexpected.join('\n')}`
    ).toEqual([])
  })
}

test('home page has the SingLab title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/SingLab/)
})

test('protected My Music page prompts for sign-in when signed out', async ({
  page
}) => {
  await page.goto('/#my-music')
  await expect(page.locator('input[type="password"]')).toBeVisible()
})
