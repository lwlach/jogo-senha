import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { GAME } from './open'

const page = readFileSync(new URL(GAME), 'utf8')

test('the built page is a single file', () => {
  expect(readdirSync(new URL('.', GAME))).toEqual(['index.html']) // the only file that goes online
  expect(page).not.toMatch(/<script[^>]*\ssrc=|<link[^>]*stylesheet|@import/)
})

test('media queries stay in the form that iPhones before iOS 16.4 understand', () => {
  const queries = page.match(/@media[^{]*/g)!
  expect(queries.length).toBeGreaterThan(10)
  expect(queries.filter(q => /[<>]/.test(q))).toEqual([])
})
