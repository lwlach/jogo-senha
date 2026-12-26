import { expect, type Page } from '@playwright/test'

const GAME = new URL('../index.html', import.meta.url).href

/** Opens the game and waits for its fonts. Page errors are collected in the returned list. */
export async function open(page: Page) {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(GAME)
  await ready(page)
  return errors
}

export async function ready(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.floor').first()).toBeVisible()
}
