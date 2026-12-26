import { expect, test } from '@playwright/test'

test('downloads a backup and restores it', async ({ page }) => {
  await page.goto('/?demo#/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download backup' }).click()
  const file = await (await download).path()

  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.getByRole('button', { name: 'Delete all sessions' }).click()
  await expect(page.getByRole('status')).toHaveText('Everything was deleted.')

  await page.getByLabel('Restore backup').setInputFiles(file)
  await expect(page.getByRole('status')).toHaveText(/^Restored \d{3} sessions\.$/)
})

test('keeps sample data apart from your own', async ({ page }) => {
  await page.goto('/#/insights')
  await page.getByRole('link', { name: 'look around with sample data' }).click()
  await expect(page.getByRole('heading', { name: 'When you focus best' })).toBeVisible()

  await page.getByRole('link', { name: 'Use the app yourself' }).click()
  await page.getByRole('link', { name: 'History' }).click()
  await expect(page.getByText('Your finished sessions will be listed here.')).toBeVisible()
})

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ready to focus?' })).toBeVisible()
})

test('no page is wider than the screen', async ({ page }) => {
  for (const name of ['focus', 'insights', 'history', 'settings']) {
    await page.goto(`/?demo#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, name).toBeLessThanOrEqual(0)
  }
})
