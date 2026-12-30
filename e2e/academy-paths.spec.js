import { test, expect } from '@playwright/test'

// Academy three-path entry regressions.
//
// The Academy opens on three entry cards — Music Theory, Learn an
// Instrument, Music Ministry — with no track grid or level filters.
// Each path opens a simple ordered lesson journey. Lesson IDs,
// saved progress and guest (session-local) completion behaviour
// are unchanged from the previous Academy.

function pathCard(page, title) {
  return page.locator('.sl-academy-path-card').filter({ hasText: title })
}

async function completeCurrentLesson(page) {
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
}

test('entry shows exactly three paths with no track grid or level filters', async ({
  page
}) => {
  await page.goto('/#learn/academy')

  await expect(page.locator('.sl-academy-path-card')).toHaveCount(3)
  for (const title of ['Music Theory', 'Learn an Instrument', 'Music Ministry']) {
    await expect(
      page.getByRole('heading', { name: title, exact: true })
    ).toBeVisible()
  }

  // The old crowded navigation is gone.
  await expect(
    page.getByRole('button', { name: 'All tracks', exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Advanced', exact: true })
  ).toHaveCount(0)
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})

test('Music Theory path lists fundamentals lessons in order and navigates between them', async ({
  page
}) => {
  await page.goto('/#learn/academy')
  await pathCard(page, 'Music Theory')
    .getByRole('button', { name: /Start learning/ })
    .click()

  await expect(
    page.getByRole('heading', { name: 'Music Theory', exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Sound and Pitch' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Meet the 12 musical notes',
      level: 3
    })
  ).toBeVisible()

  await page
    .locator('.sl-academy-card')
    .filter({ hasText: 'Meet the 12 musical notes' })
    .getByRole('button', { name: /Start lesson/ })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Meet the 12 musical notes' })
  ).toBeVisible()

  // In-lesson navigation moves to the next fundamentals lesson.
  await page.getByRole('button', { name: /Next lesson/ }).click()
  await expect(
    page.getByRole('heading', { name: 'High notes and low notes' })
  ).toBeVisible()

  // Back returns to the path, then to the three-card entry.
  await page.getByRole('button', { name: /Back to learning path/ }).click()
  await expect(
    page.getByRole('heading', { name: 'Music Theory', exact: true })
  ).toBeVisible()
  await page.getByRole('button', { name: /All learning paths/ }).click()
  await expect(page.locator('.sl-academy-path-card')).toHaveCount(3)
})

test('Learn an Instrument lets the learner pick an instrument and switch between them', async ({
  page
}) => {
  await page.goto('/#learn/academy')
  await pathCard(page, 'Learn an Instrument')
    .getByRole('button', { name: /Choose an instrument/ })
    .click()

  await expect(
    page.getByRole('heading', { name: 'Choose your instrument' })
  ).toBeVisible()
  for (const name of ['Piano', 'Guitar', 'Bass', 'Drums']) {
    await expect(
      page.getByRole('heading', { name, exact: true })
    ).toBeVisible()
  }

  await page
    .locator('.sl-academy-path-card')
    .filter({ hasText: 'Guitar' })
    .getByRole('button', { name: /Start lessons/ })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Guitar', exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Strings, frets and musical names',
      level: 3
    })
  ).toBeVisible()

  // Switch instruments without leaving the path.
  await page
    .locator('.sl-academy-instrument-switch')
    .getByRole('button', { name: 'Piano', exact: true })
    .click()
  await expect(
    page.getByRole('heading', {
      name: 'Find C and the keyboard landmarks',
      level: 3
    })
  ).toBeVisible()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})

test('guest progress in Music Theory shows in the path and personalises Continue learning', async ({
  page
}) => {
  await page.goto('/#learn/academy')
  await pathCard(page, 'Music Theory')
    .getByRole('button', { name: /Start learning/ })
    .click()

  await page
    .locator('.sl-academy-card')
    .filter({ hasText: 'Meet the 12 musical notes' })
    .getByRole('button', { name: /Start lesson/ })
    .click()
  await completeCurrentLesson(page)

  await page.getByRole('button', { name: /Back to learning path/ }).click()
  await expect(page.getByText('1/14 lessons done')).toBeVisible()

  await page.getByRole('button', { name: /All learning paths/ }).click()
  await expect(
    page.getByRole('heading', {
      name: 'High notes and low notes',
      level: 2
    })
  ).toBeVisible()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})

test('Continue learning reopens an instrument lesson in its path, and Back returns there', async ({
  page
}) => {
  await page.goto('/#learn/academy')

  // Start Piano, complete its first lesson (guest, session-local).
  await pathCard(page, 'Learn an Instrument')
    .getByRole('button', { name: /Choose an instrument/ })
    .click()
  await page
    .locator('.sl-academy-path-card')
    .filter({ hasText: 'Piano' })
    .getByRole('button', { name: /Start lessons/ })
    .click()
  await page
    .locator('.sl-academy-card')
    .filter({ hasText: 'Find C and the keyboard landmarks' })
    .getByRole('button', { name: /Start lesson/ })
    .click()
  await completeCurrentLesson(page)

  // Back to the Piano path, then out to the entry cards. Continue
  // Learning now offers the second Piano lesson.
  await page.getByRole('button', { name: /Back to learning path/ }).click()
  await page.getByRole('button', { name: /All learning paths/ }).click()
  await expect(page.locator('.sl-academy-path-card')).toHaveCount(3)
  await expect(
    page.getByRole('heading', {
      name: 'Read the black-key groups',
      level: 2
    })
  ).toBeVisible()

  // Opening via Continue Learning must restore the instrument path
  // context, not just the lesson.
  await page
    .getByRole('button', { name: /Continue lesson/ })
    .first()
    .click()
  await expect(
    page.getByRole('heading', { name: 'Read the black-key groups' })
  ).toBeVisible()

  // Back returns to the Piano path view (not the entry cards).
  await page.getByRole('button', { name: /Back to learning path/ }).click()
  await expect(
    page.getByRole('heading', { name: 'Piano', exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Find C and the keyboard landmarks',
      level: 3
    })
  ).toBeVisible()
  await expect(page.locator('.sl-academy-path-card')).toHaveCount(0)
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})
