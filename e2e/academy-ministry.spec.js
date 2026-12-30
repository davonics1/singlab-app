import { test, expect } from '@playwright/test'

// Music Minister Training path regressions.
//
// The path must be discoverable from the Academy entry screen with
// its six-course structure visible, the sample lesson must be fully
// usable by guests (including local completion with no cloud
// writes), unpublished courses must show as "Coming soon", and the
// existing instrument tracks must remain untouched.

const COURSES = [
  'Understanding Music Ministry',
  'Music Foundations',
  'Vocal Development',
  'Leading Congregational Worship',
  'Working with a Worship Team',
  'Service Preparation'
]

test('guest sees the Music Minister Training path and its six courses on the Academy entry', async ({
  page
}) => {
  await page.goto('/#learn/academy')

  await expect(
    page.getByRole('heading', { name: 'Choose your learning path' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Music Minister Training' })
  ).toBeVisible()
  await expect(
    page.locator('.sl-academy-ministry-card .sl-academy-eyebrow')
  ).toContainText('Christian church worship ministry')

  for (const course of COURSES) {
    await expect(
      page.locator('.sl-academy-ministry-courses').getByText(course)
    ).toBeVisible()
  }
  await expect(page.getByText('Sample lesson available')).toBeVisible()

  // Existing tracks remain on the entry screen.
  await expect(page.getByText('Instrument & theory tracks')).toBeVisible()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})

test('guest can enter the path and sees unpublished courses as Coming soon', async ({
  page
}) => {
  await page.goto('/#learn/academy')
  await page.getByRole('button', { name: /Enter this path/ }).click()

  await expect(
    page.getByRole('heading', { name: 'Understanding Music Ministry' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Service Preparation' })
  ).toBeVisible()

  // Five courses have no published lessons yet in this batch.
  await expect(page.locator('.sl-academy-coming-soon')).toHaveCount(5)
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})

test('guest can open and complete the sample lesson locally, with no cloud writes', async ({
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
  await page.getByRole('button', { name: /Open the sample lesson/ }).click()

  await expect(
    page.getByRole('heading', { name: 'What is music ministry?' })
  ).toBeVisible()
  await expect(page.getByText('PRACTICAL EXAMPLES')).toBeVisible()
  await expect(
    page.getByText('A Sunday gathering that everyone can join')
  ).toBeVisible()
  await expect(page.getByText('Map a service you know')).toBeVisible()
  await expect(
    page.getByText('Plan three songs for a small gathering')
  ).toBeVisible()
  await expect(page.locator('.sl-academy-service-step')).toHaveCount(4)
  await expect(page.getByText('WITH YOUR OWN RECORDING')).toHaveCount(0)
  await expect(page.locator('input[type="password"]')).toHaveCount(0)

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
  expect(cloudWrites).toEqual([])
})

test('entering Music Minister Training from an Advanced filter resets the level to All', async ({
  page
}) => {
  await page.goto('/#learn/academy')

  // Select Advanced first: the Beginner sample lesson is filtered out.
  await page.getByRole('button', { name: 'Advanced', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'What is music ministry?', level: 3 })
  ).toHaveCount(0)

  // Entering the path resets the level filter, so the sample lesson
  // and all five unpublished courses become visible again.
  await page.getByRole('button', { name: /Enter this path/ }).click()

  // Level-3 heading scopes to the lesson card (the "Continue your
  // path" heading for the same lesson is an h2 and also matches).
  await expect(
    page.getByRole('heading', { name: 'What is music ministry?', level: 3 })
  ).toBeVisible()
  for (const course of COURSES) {
    await expect(page.getByRole('heading', { name: course })).toBeVisible()
  }
  await expect(page.locator('.sl-academy-coming-soon')).toHaveCount(5)
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})
