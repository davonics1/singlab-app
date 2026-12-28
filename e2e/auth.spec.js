import { test, expect } from '@playwright/test'

// Auth return-flow regressions (Google OAuth post-login bug).
//
// 1. A restored session must flip the header out of its signed-out
//    state ("Log in" / "Create Account").
// 2. Landing from an OAuth redirect (tokens in the URL hash) must end
//    on the account page with the tokens scrubbed from the URL.
// 3. A provider error return must land on the account page showing
//    the provider's message.
//
// The test build uses VITE_SUPABASE_URL=https://example.local, so
// supabase-js derives its storage key as 'sb-example-auth-token' and
// no real network calls to Supabase are made or needed.

const STORAGE_KEY = 'sb-example-auth-token'

function seedSession(page) {
  const nowSeconds = Math.floor(Date.now() / 1000)
  const session = {
    access_token: 'e2e-access-token',
    refresh_token: 'e2e-refresh-token',
    expires_in: 3600,
    expires_at: nowSeconds + 3600,
    token_type: 'bearer',
    user: {
      id: '11111111-2222-4333-8444-555555555555',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'oauth.user@example.com',
      user_metadata: { full_name: 'OAuth User' },
      created_at: new Date().toISOString()
    }
  }

  return page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value)
    },
    [STORAGE_KEY, JSON.stringify(session)]
  )
}

test('restored session shows the authenticated header', async ({ page }) => {
  await seedSession(page)
  await page.goto('/')

  await expect(page.getByText('Log in')).toHaveCount(0)
  await expect(page.getByText('Create Account')).toHaveCount(0)
  await expect(page.getByText('OAuth User').first()).toBeVisible()
})

test('OAuth token return lands on the account page', async ({ page }) => {
  await page.goto(
    '/#access_token=e2e-access-token&refresh_token=e2e-refresh-token&expires_in=3600&token_type=bearer&type=signup'
  )

  // Token hash must be scrubbed by navigating to the account route,
  // which shows the sign-in form (the dummy tokens cannot establish
  // a real session against example.local, and that is fine here).
  await expect(page).toHaveURL(/#account$/)
  await expect(page.locator('input[type="password"]')).toBeVisible()
})

test('OAuth provider error return shows its message on the account page', async ({
  page
}) => {
  await page.goto(
    '/#error=access_denied&error_code=access_denied&error_description=The%20provider%20denied%20access'
  )

  await expect(page).toHaveURL(/#account$/)
  await expect(page.getByText('The provider denied access')).toBeVisible()
})
