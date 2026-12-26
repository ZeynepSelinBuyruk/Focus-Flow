import { expect, test, type Page } from '@playwright/test'

const monday = new Date('2026-01-05T10:00:00+03:00')

async function start(page: Page, subject: string) {
  await page.getByLabel('Subject').fill(subject)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByRole('heading', { name: subject })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: monday })
  await page.goto('/')
})

test('records a session with a distraction and shows it in the history', async ({ page }) => {
  await start(page, 'Algorithms')
  await page.clock.fastForward('10:00')
  await page.getByRole('button', { name: 'I got distracted' }).click()
  await page.getByRole('button', { name: 'phone' }).click()
  await expect(page.getByText('1 distraction', { exact: true })).toBeVisible()

  await page.clock.fastForward('15:00')
  await expect(page.getByRole('heading', { name: 'Session finished' })).toBeVisible()
  await page.getByRole('radio', { name: '4, Focused' }).check({ force: true })
  await page.getByLabel('Note').fill('Graph search')
  await page.getByRole('button', { name: /^Save and take/ }).click()

  await expect(page.getByRole('heading', { name: 'Take a break' })).toBeVisible()
  await page.clock.fastForward('05:00')
  await expect(page.getByText('Today: 25 min in 1 session')).toBeVisible()

  await page.getByRole('link', { name: 'History' }).click()
  await expect(page.getByText('25 min, 1 distraction, rated 4/5')).toBeVisible()
  await expect(page.getByText('Graph search')).toBeVisible()
})

test('keeps the time and the distractions after a reload', async ({ page }) => {
  await start(page, 'Algorithms')
  await page.clock.fastForward('05:00')
  await page.getByRole('button', { name: 'I got distracted' }).click()
  await expect(page.getByText('1 distraction', { exact: true })).toBeVisible()
  await page.reload()
  await page.clock.fastForward('05:00')

  await expect(page.getByRole('timer')).toHaveText(/^(15:00|14:5\d)$/)
  await expect(page.getByText('1 distraction', { exact: true })).toBeVisible()
})

test('ends a session on time when the app was closed', async ({ page, context }) => {
  await start(page, 'Algorithms')
  await page.close()

  const later = await context.newPage()
  await later.clock.install({ time: new Date(monday.getTime() + 3 * 3_600_000) })
  await later.goto('/')
  await expect(later.getByText('Algorithms, 25 min, 0 distractions')).toBeVisible()
})

test('stands still while paused and shows the same session in a second tab', async ({ page, context }) => {
  await start(page, 'Algorithms')
  await page.clock.fastForward('05:00')
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('button', { name: 'I got distracted' })).toBeDisabled()
  const shown = await page.getByRole('timer').textContent()
  await page.clock.fastForward('30:00')
  await expect(page.getByRole('timer')).toHaveText(shown!)

  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('edits and deletes a session', async ({ page }) => {
  await start(page, 'Algorithms')
  await page.clock.fastForward('12:00')
  await page.getByRole('button', { name: 'End early' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  await page.getByRole('link', { name: 'History' }).click()
  await page.getByRole('button', { name: /Algorithms/ }).click()
  await page.getByLabel('Subject').fill('English')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: /English/ })).toBeVisible()

  await page.getByRole('button', { name: /English/ }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete session' }).click()
  await expect(page.getByText('Your finished sessions will be listed here.')).toBeVisible()
})
