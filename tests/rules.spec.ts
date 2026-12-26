import { expect, test } from '@playwright/test'
import { check, clear, isWhole, playing, put, score, start, taken, target, type Game, type Setup } from '../src/game'
import { TEXT } from '../src/texts'

const setup: Setup = { tries: 6, colours: 6, holes: 4, repeats: false, wants: false, friend: false }

function game(change: Partial<Setup> = {}) {
  const g: Game = { ...setup, code: [], rows: [], draft: [], sel: -1, phase: 'play' }
  start(g, change)
  return g
}
const fill = (g: Game, ...row: number[]) => row.map(c => put(g, c))

test('scoring', () => {
  for (const [code, guess, pins] of [
    [[0, 1, 2, 3], [0, 1, 2, 3], [4, 0]],
    [[0, 1, 2, 3], [3, 2, 1, 0], [0, 4]],
    [[0, 1, 2, 3], [4, 4, 5, 5], [0, 0]],
    [[0, 0, 1, 2], [0, 1, 0, 0], [1, 2]],
    [[1, 1, 1, 1], [1, 1, 2, 2], [2, 0]],
    [[5, 5, 0, 0], [5, 0, 5, 0], [2, 2]],
  ]) expect(score(code, guess), `${code} / ${guess}`).toEqual(pins)
})

test('scoring agrees with striking pegs off by hand, for every pair of 3 colours in 4 holes', () => {
  const rows = Array.from({ length: 81 }, (_, n) => [0, 1, 2, 3].map(i => Math.floor(n / 3 ** i) % 3))
  for (const code of rows) for (const guess of rows) {
    const left = code.filter((c, i) => c !== guess[i])
    const black = 4 - left.length
    let white = 0
    for (const c of guess.filter((c, i) => c !== code[i])) if (left.includes(c)) { left.splice(left.indexOf(c), 1); white++ }
    expect(score(code, guess)).toEqual([black, white])
  }
})

test('a code uses only the colours in play, and repeats them only when allowed', () => {
  let repeated = 0
  const seen = new Set<number>()
  for (let i = 0; i < 300; i++) {
    const { code } = game({ colours: 4 })
    expect([...code].sort()).toEqual([0, 1, 2, 3])
    for (const c of game().code) seen.add(c)
    const free = game({ colours: 5, holes: 6, repeats: true }).code
    expect(free.length).toBe(6)
    expect(free.every(c => c >= 0 && c < 5)).toBe(true)
    if (new Set(game({ repeats: true }).code).size < 4) repeated++
  }
  expect(seen.size).toBe(6)
  expect(repeated).toBeGreaterThan(100) // about 72% of them do
})

test('colours fill the row in order, or go where the player chose', () => {
  const g = game()
  expect(fill(g, 0, 1)).toEqual([0, 1])
  expect(clear(g, 3, true)).toBe(false)
  expect(put(g, 5)).toBe(3)
  expect(put(g, 2)).toBe(2)
  expect(g.draft).toEqual([0, 1, 2, 5])
  expect(target(g)).toBe(-1)
  expect(put(g, 3)).toBe(-1)
  expect(clear(g, 1, false)).toBe(true)
  expect(target(g)).toBe(1)
})

test('a colour can be used once per row, unless repeats are on', () => {
  const g = game()
  expect(fill(g, 2, 2)).toEqual([0, -1])
  expect(taken(g, 2)).toBe(true)
  clear(g, 0, true)
  expect(taken(g, 2)).toBe(false)
  expect(fill(game({ repeats: true }), 2, 2)).toEqual([0, 1])
})

test('a colour that is not in play goes nowhere', () => {
  expect(put(game({ colours: 4 }), 4)).toBe(-1)
})

test('a try counts only when the row is full', () => {
  const g = game()
  fill(g, 0, 1, 2)
  expect(check(g)).toBe(null)
  expect(g.rows).toEqual([])
})

test('winning, also on the last try', () => {
  const g = game()
  g.code = [0, 1, 2, 3]
  for (let i = 0; i < 5; i++) { fill(g, 3, 2, 1, 0); expect(check(g)).toEqual([0, 4]) }
  fill(g, 0, 1, 2, 3)
  expect(check(g)).toEqual([4, 0])
  expect(g.phase).toBe('won')
  expect(playing(g)).toBe(false)
  expect(put(g, 0)).toBe(-1)
})

test('losing', () => {
  const g = game()
  g.code = [0, 1, 2, 3]
  for (let i = 0; i < 6; i++) { fill(g, 3, 2, 1, 0); check(g) }
  expect(g.phase).toBe('lost')
})

test('a friend sets the code, then the tries begin', () => {
  const g = game({ friend: true })
  expect([g.phase, g.code]).toEqual(['set', []])
  fill(g, 4, 0, 2, 1)
  expect(check(g)).toBe('hidden')
  expect([g.phase, g.code, g.rows, g.draft]).toEqual(['play', [4, 0, 2, 1], [], [null, null, null, null]])
})

test('a new game keeps the setup', () => {
  const g = game({ tries: 12, holes: 6 })
  fill(g, 0, 1)
  start(g)
  expect([g.tries, g.holes, g.draft.length, g.rows]).toEqual([12, 6, 6, []])
})

test('only a whole game is taken up again', () => {
  const g = { ...game(), rows: [[0, 1, 2, 3]] }
  expect(isWhole(g)).toBe(true)
  expect(isWhole({ ...g, rows: [[0, 1, 2]] })).toBe(false)
  expect(isWhole({ ...g, rows: [[0, 1, 2, 6]] })).toBe(false)
  expect(isWhole({ ...g, draft: [null] })).toBe(false)
  expect(isWhole({ ...g, code: [] })).toBe(false)
  expect(isWhole({ ...g, phase: 'over' as any })).toBe(false)
})

test('singular and plural', () => {
  expect([TEXT.en.pins(1, 2), TEXT.pt.pins(1, 2), TEXT.pt.pins(2, 1)]).toEqual(['1 black, 2 white', '1 preto, 2 brancos', '2 pretos, 1 branco'])
  expect([1, 2].map(TEXT.en.won)).toEqual(['Found in 1 try', 'Found in 2 tries'])
  expect([1, 2].map(TEXT.pt.won)).toEqual(['Senha descoberta em 1 tentativa', 'Senha descoberta em 2 tentativas'])
})

test('every colour has a name of its own in every look and language', () => {
  for (const { names } of Object.values(TEXT)) for (const list of Object.values(names)) expect(new Set(list).size).toBe(6)
})
