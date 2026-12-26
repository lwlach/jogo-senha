import { expect, test, type Page } from '@playwright/test'
import { TEXT } from '../src/texts'
import { GAME, open, ready } from './open'

const state = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify((window as any).senha.S)))
const save = (page: Page, value: string) => page.addInitScript(v => { if (!sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.senha = v } }, value)
const game = { tries: 6, colours: 6, holes: 4, repeats: false, wants: false, friend: false, code: [0, 1, 2, 3], rows: [[3, 2, 1, 0]], draft: [4, null, null, null], sel: -1, phase: 'play' }

/** The game must take a whole try, whatever it started from. */
async function playable(page: Page) {
  const before = (await state(page)).rows.length
  for (const c of [0, 1, 2, 3]) await page.locator('.pick').nth(c).click()
  await page.locator('.check').click()
  expect((await state(page)).rows.length).toBe(before + 1)
}

const phases = {
  playing: game,
  'friend picking': { ...game, friend: true, phase: 'set', code: [], rows: [] },
  won: { ...game, phase: 'won', rows: [[3, 2, 1, 0], [0, 1, 2, 3]], draft: [null, null, null, null] },
  lost: { ...game, phase: 'lost', rows: Array(6).fill([3, 2, 1, 0]), draft: [null, null, null, null] },
}
for (const look of Object.keys(TEXT.en.names)) {
  for (const [name, saved] of Object.entries(phases)) {
    test(`a saved game comes back: ${look}, ${name}`, async ({ page }) => {
      const whole = { look, lang: 'pt', ...saved }
      await save(page, JSON.stringify(whole))
      expect(await open(page)).toEqual([])
      expect(await state(page)).toEqual(whole)
      await page.reload()
      expect(await state(page)).toEqual(whole)
    })
  }
}

test('a game from before there were looks and languages comes back', async ({ page }) => {
  await save(page, JSON.stringify(game))
  expect(await open(page)).toEqual([])
  expect(await state(page)).toEqual({ look: 'house', lang: 'en', ...game })
})

for (const [name, value] of Object.entries({
  empty: '', 'cut off': JSON.stringify(game).slice(0, 60), 'a number': '7', null: 'null', 'a list': '[]', 'nothing inside': '{"rows":null}',
  'unknown look': JSON.stringify({ ...game, look: 'castle' }), 'unknown language': JSON.stringify({ ...game, lang: 'xx' }), 'wrong length': JSON.stringify({ ...game, draft: [null] }),
  'a colour that does not exist': JSON.stringify({ ...game, rows: [[3, 2, 1, 99]] }),
})) {
  test(`a damaged save still gives a game: ${name}`, async ({ page }) => {
    await save(page, value)
    await open(page)
    await page.locator('.now .win').first().click() // empties what a good save had there
    await playable(page)
  })
}

test('a save that fails to draw is kept aside, and the player still gets a game', async ({ page }) => {
  const saved = JSON.stringify({ look: 'classic', lang: 'pt', ...game }), logged: string[] = []
  page.on('console', m => { if (m.type() === 'error') logged.push(m.text()) })
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => { throw Error('no canvas today') } })
  await save(page, saved)
  expect(await open(page)).toEqual([])
  expect(await page.evaluate(() => localStorage['senha-broken'])).toBe(saved)
  expect(logged.join()).toContain('no canvas today')
  await playable(page)
})

test('a first visit is not mistaken for a damaged save', async ({ page }) => {
  const logged: string[] = []
  page.on('console', m => { if (m.text().includes('saved game')) logged.push(m.text()) })
  expect(await open(page)).toEqual([])
  expect(logged).toEqual([])
  expect(await page.evaluate(() => 'senha-broken' in localStorage)).toBe(false)
})

test('Setup remembers the last choices after a reload', async ({ page }) => {
  await save(page, JSON.stringify({ ...game, tries: 9, holes: 5, code: [0, 1, 2, 3, 4], rows: [], draft: Array(5).fill(null), repeats: true, wants: true, friend: true }))
  await open(page)
  await page.locator('#new').click()
  const checked = await page.locator('#setup :checked').evaluateAll(all => all.map(e => `${(e as HTMLInputElement).name} ${(e as HTMLInputElement).value}`))
  expect(checked).toEqual(['look house', 'lang en', 'colours 6', 'holes 5', 'tries 9', 'repeats on', 'who friend'])
})

test('the game does not mind when the font never arrives', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '@font-face { font-family: Caprasimo; src: url("https://fonts.gstatic.com/none.woff2") }' }))
  await page.route('https://fonts.gstatic.com/**', r => r.abort())
  const errors = await open(page)
  await page.waitForTimeout(300)
  expect(errors).toEqual([])
  await playable(page)
})

test('a first visit is in the language of the browser', async ({ browser }) => {
  const page = await browser.newPage({ locale: 'pt-BR' })
  await open(page)
  expect((await state(page)).lang).toBe('pt')
  await page.close()
})

test('the game works where storage is blocked', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError') } }))
  expect(await open(page)).toEqual([])
  await playable(page)
})

// The classic look keeps its painted plastic between games. What changes while the house is worn must still reach it.
const wear = async (page: Page, look: string) => {
  await page.locator('#new').click()
  await page.locator(`[name=look][value=${look}]`).check({ force: true })
  await page.locator('#setup .x').click()
}
const plastic = (page: Page) => page.evaluate(() => [...document.querySelectorAll('canvas')].map(c => `${c.parentElement!.id || c.parentElement!.className} ${c.toDataURL()}`))
/** What the pieces look like when nothing was painted before the change. */
async function freshPlastic(page: Page) {
  await page.reload()
  await ready(page)
  await page.waitForTimeout(300)
  await wear(page, 'house')
  await wear(page, 'classic')
  return plastic(page)
}

test('plastic: the sign font arrives while the house is worn', async ({ page }) => {
  let arrive = () => {}
  const late = new Promise<void>(r => { arrive = r })
  await page.route('https://fonts.googleapis.com/**', async route => {
    await late
    await route.fulfill({ contentType: 'text/css', body: '@font-face { font-family: Caprasimo; src: local("Courier New") }' })
  })
  await save(page, JSON.stringify({ ...game, look: 'classic' }))
  await page.goto(GAME, { waitUntil: 'commit' })
  await expect(page.locator('.lid canvas')).toBeVisible()
  const [before] = (await plastic(page)).filter(p => p.startsWith('lid'))
  await wear(page, 'house')
  arrive()
  await page.waitForFunction(() => [...document.fonts].some(f => f.family === 'Caprasimo' && f.status === 'loaded'))
  await wear(page, 'classic')
  const kept = await plastic(page)
  const fresh = await freshPlastic(page)
  expect(kept.find(p => p.startsWith('lid'))).not.toBe(before)
  expect(kept.map((p, i) => p === fresh[i])).toEqual(fresh.map(() => true))
})

test('plastic: the window changes size while the house is worn', async ({ page }) => {
  await save(page, JSON.stringify({ ...game, look: 'classic' }))
  await open(page)
  await page.waitForTimeout(300)
  await wear(page, 'house')
  await page.setViewportSize({ width: 390, height: 600 }) // same width: the header buttons keep their size and place, only their light changes
  await page.waitForTimeout(300)
  await wear(page, 'classic')
  const kept = await plastic(page)
  const fresh = await freshPlastic(page)
  expect(kept.map((p, i) => p === fresh[i])).toEqual(fresh.map(() => true))
})
