import { test, expect } from '@playwright/test'

// Guest-access model regressions.
//
// SingLab must be fully usable signed-out: every learning/tool route
// renders real content with NO sign-in gate (no password field).
// Sign-in remains required only where account data is involved:
// My Music (cloud storage), My Learning (saved progress), and
// Settings. Guest activity is session-local — completing an Academy
// lesson as a guest must not write anything to the cloud.

const GUEST_ROUTES = [
  '',
  'piano',
  'guitar',
  'bass',
  'drums',
  'studio',
  'find-key',
  'chord-finder',
  'chord-progression',
  'practice',
  'rhythm-studio',
  'learn',
  'learn/academy',
  'learn/reference',
  'theory-tools',
  'theory-tools/scales',
  'theory-tools/intervals',
  'theory-tools/circle'
]

const IGNORED_CONSOLE_ERRORS = [/favicon/i, /example\.local/i]

for (const route of GUEST_ROUTES) {
  test(`guest can open ${route || '(home)'} without a sign-in gate`, async ({
    page
  }) => {
    const consoleErrors = []
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await page.goto(route ? `/#${route}` : '/')

    await expect(page.locator('#root')).not.toBeEmpty()
    await expect(page.getByText('Something went wrong')).toHaveCount(0)
    // The defining guest-access assertion: no sign-in form on the page.
    await expect(page.locator('input[type="password"]')).toHaveCount(0)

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

test('guest can complete an Academy lesson locally, with no cloud writes', async ({
  page
}) => {
  const cloudWrites = []
  await page.route('**/rest/v1/**', route => {
    const method = route.request().method()
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      cloudWrites.push(`${method} ${route.request().url()}`)
    }
    return route.abort()
  })

  await page.goto('/#learn/academy')
  // Enter through the Music Theory path card, then start its first lesson.
  await page
    .locator('.sl-academy-path-card')
    .filter({ hasText: 'Music Theory' })
    .getByRole('button', { name: /Start learning/ })
    .click()
  await page.getByRole('button', { name: /Start lesson/ }).first().click()

  const completeButton = page.getByRole('button', {
    name: 'Mark lesson complete'
  })
  const answers = page.locator('.sl-academy-answer')
  const answerCount = await answers.count()
  expect(answerCount).toBeGreaterThan(0)

  let becameCompletable = false
  for (let index = 0; index < answerCount; index += 1) {
    await answers.nth(index).click()
    await page.getByRole('button', { name: 'Check answer' }).click()
    try {
      await completeButton.waitFor({ state: 'visible', timeout: 2000 })
      becameCompletable = true
      break
    } catch {
      // Wrong answer — try the next option.
    }
  }
  expect(becameCompletable).toBe(true)

  await completeButton.click()
  await expect(page.getByText('Lesson completed')).toBeVisible()

  // Session-local completion only: nothing was written to the cloud.
  expect(cloudWrites).toEqual([])
})

for (const route of ['my-music', 'learn/my-learning', 'settings']) {
  test(`signed-out ${route} still requires sign-in`, async ({ page }) => {
    await page.goto(`/#${route}`)
    await expect(page.locator('input[type="password"]')).toBeVisible()
  })
}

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
      email: 'member@example.com',
      user_metadata: { full_name: 'Member User' },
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

test('signed-in user reaches My Music and My Learning past the gates', async ({
  page
}) => {
  await seedSession(page)

  await page.goto('/#my-music')
  await expect(page.getByRole('heading', { name: 'My Music' })).toBeVisible()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)

  await page.goto('/#learn/my-learning')
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})
