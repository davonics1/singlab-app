import { test, expect } from '@playwright/test'

// Unified Instruments workspace regressions.
//
// One landing page (#instruments) hosts all six instruments behind
// an in-page selector; Drums keeps its Drum Kit / Drum Machine
// switch. Pre-workspace deep links (#piano, #drums/machine,
// #ukulele, ...) must keep landing on the right instrument view.

const INSTRUMENT_TABS = [
  'Piano',
  'Guitar',
  'Bass Guitar',
  'Drums',
  'Ukulele',
  'Violin'
]

test('instruments landing opens on Piano with the six-instrument selector', async ({
  page
}) => {
  await page.goto('/#instruments')

  await expect(page.getByRole('heading', { name: 'Piano' })).toBeVisible()

  const selector = page.getByRole('tablist', { name: 'Instruments' })
  await expect(selector).toBeVisible()
  for (const name of INSTRUMENT_TABS) {
    await expect(selector.getByRole('tab', { name, exact: true })).toBeVisible()
  }
  await expect(
    selector.getByRole('tab', { name: 'Piano' })
  ).toHaveAttribute('aria-selected', 'true')

  // Sidebar now has the single unified destination.
  await expect(
    page.getByRole('button', { name: /Instruments/ }).first()
  ).toBeVisible()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
})

test('selector switches instruments within the same workspace', async ({
  page
}) => {
  await page.goto('/#instruments')

  await page.getByRole('tab', { name: 'Guitar', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Guitar', exact: true })
  ).toBeVisible()
  await expect(page).toHaveURL(/#instruments\/guitar$/)

  await page.getByRole('tab', { name: 'Bass Guitar' }).click()
  await expect(
    page.getByRole('heading', { name: 'Bass Guitar' })
  ).toBeVisible()

  await page.getByRole('tab', { name: 'Ukulele' }).click()
  await expect(page.getByRole('heading', { name: 'Ukulele' })).toBeVisible()

  await page.getByRole('tab', { name: 'Violin' }).click()
  await expect(page.getByRole('heading', { name: 'Violin' })).toBeVisible()
  await expect(
    page.getByRole('tab', { name: 'Violin' })
  ).toHaveAttribute('aria-selected', 'true')
})

test('Drums retains Drum Kit and Drum Machine with an easy switch', async ({
  page
}) => {
  await page.goto('/#instruments')

  await page.getByRole('tab', { name: 'Drums' }).click()
  await expect(page.getByRole('heading', { name: 'Drum Kit' })).toBeVisible()
  await expect(
    page.getByRole('tab', { name: 'Drums' })
  ).toHaveAttribute('aria-selected', 'true')

  await page.getByRole('tab', { name: 'Drum Machine' }).click()
  await expect(
    page.getByRole('heading', { name: 'Drum Machine' })
  ).toBeVisible()
  await expect(
    page.getByRole('tab', { name: 'Drum Machine' })
  ).toHaveAttribute('aria-selected', 'true')
  await expect(page).toHaveURL(/#instruments\/drums-machine$/)

  await page.getByRole('tab', { name: 'Drum Kit' }).click()
  await expect(page.getByRole('heading', { name: 'Drum Kit' })).toBeVisible()
})

const DEEP_LINKS = [
  ['piano', 'Piano'],
  ['guitar', 'Guitar'],
  ['bass', 'Bass Guitar'],
  ['ukulele', 'Ukulele'],
  ['violin', 'Violin'],
  ['drums', 'Drum Kit'],
  ['drums/machine', 'Drum Machine'],
  ['drum-machine', 'Drum Machine'],
  ['instruments/drums-machine', 'Drum Machine']
]

for (const [hash, heading] of DEEP_LINKS) {
  test(`deep link #${hash} lands on ${heading} in the workspace`, async ({
    page
  }) => {
    await page.goto(`/#${hash}`)
    await expect(
      page.getByRole('heading', { name: heading, exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('tablist', { name: 'Instruments' })
    ).toBeVisible()
    await expect(page.locator('input[type="password"]')).toHaveCount(0)
  })
}

test('selector scrolls horizontally on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#instruments')

  const selector = page.getByRole('tablist', { name: 'Instruments' })
  await expect(selector).toBeVisible()

  const overflowX = await selector.evaluate(
    element => getComputedStyle(element).overflowX
  )
  expect(['auto', 'scroll']).toContain(overflowX)

  // The last instrument is reachable by scrolling/clicking the row.
  await selector.getByRole('tab', { name: 'Violin' }).click()
  await expect(page.getByRole('heading', { name: 'Violin' })).toBeVisible()
})
