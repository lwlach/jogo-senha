import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { TEXT } from '../src/texts'
import { open } from './open'

// play.js runs inside the page and returns 'ALL OK' or a list of what went wrong
const play = readFileSync(new URL('play.js', import.meta.url), 'utf8')

for (const look of Object.keys(TEXT.en.names)) {
  for (const lang of Object.keys(TEXT)) {
    test(`${look} ${lang}`, async ({ page }) => {
      const errors = await open(page)
      await page.waitForTimeout(500) // the font repaints the lid
      const result = await page.evaluate(`(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms)), { TEXT } = senha, LOOK = '${look}', LANG = '${lang}'
        ${play}
      })()`)
      expect(result).toBe('ALL OK')
      expect(errors).toEqual([])
    })
  }
}
