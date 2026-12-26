// Draws the game in the look being worn. It reads the game and never changes it.
// dress() puts on a look and a language, build() makes the board once per game, paint() touches only what changed.

import { $, $$ } from './dom'
import { emptyRow, playing, score, taken, target, type Pins } from './game'
import { classic } from './looks/classic'
import { house } from './looks/house'
import type { Look } from './looks/look'
import { S, nameOf, save, t } from './state'
import type { LookName } from './texts'

const LOOKS: Record<LookName, Look> = { house, classic }
const look = () => LOOKS[S.look]

/** Tells every look what happened, and which of them is worn. */
export function tellLooks(event: 'resized' | 'signReady') {
  for (const name of Object.keys(LOOKS) as LookName[]) LOOKS[name][event]?.(name === S.look)
}

// ---- words about the game

export const codeNames = () => S.code.map(nameOf).join(', ')
export const result = () => S.phase === 'lost' ? t('lost') : t('won')(S.rows.length)

/** What the note says: what to do next, or how the last try went. */
export function hint() {
  if (S.phase === 'set') return t('pick')
  if (!playing(S)) return ''
  if (S.rows.length) return look().pinsInNote ? t('pins')(...score(S.code, S.rows[S.rows.length - 1])) : ''
  if (S.draft.some(c => c !== null)) return ''
  return S.friend ? t('passed') : t('tap')(S.holes)
}

// ---- pieces of HTML

const times = (n: number, html: (i: number) => string) => Array.from({ length: n }, (_, i) => html(i)).join('')
const piece = (colour: number) => look().piece(colour)

function pinsOf([black, white]: Pins, holes = S.holes) {
  const kind = (i: number) => i < black ? 'b' : i < black + white ? 'w' : ''
  return `<span class="pins" style="--c:${Math.ceil(holes / 2)}" role="img" aria-label="${t('pins')(black, white)}">
    ${times(holes, i => `<i style="--i:${i}" class="${kind(i)}"></i>`)}
  </span>`
}

const checkButton = () => `<button class="btn go check">${t(S.phase === 'set' ? 'hide' : 'check')}</button>`

/** One row of holes. `n` is the number of the try, or nothing for the code. */
const floor = (label: string, n?: number) => `
  <section class="floor ${n ? '' : 'top'}" style="--z:${S.tries + 1 - (n ?? 0)}" aria-label="${label}">
    <span class="num" aria-hidden="true">${n ?? ''}</span>
    ${times(S.holes, i => `<button class="win" style="--i:${i}"><span class="room"></span></button>`)}
    <div class="plate"></div>
  </section>`

const tray = () => `
  <div class="tray" style="--cols:${S.colours === 4 ? 2 : 3}">
    ${times(S.colours, c => `<button class="pick" style="--i:${c}" data-c="${c}" aria-label="${nameOf(c)}">${piece(c)}<b aria-hidden="true">${c + 1}</b></button>`)}
  </div>
  ${look().checkInRow ? '' : checkButton()}`

const revealed = () => `<span class="was" role="img" aria-label="${codeNames()}">${S.code.map(c => `<span>${piece(c)}</span>`).join('')}</span>`

const ending = () => `
  <div class="end">
    <span>${result()}${S.phase === 'lost' ? revealed() : ''}</span>
    <button class="btn go again">${t('again')}</button>
  </div>`

/** A worked example in How to play: a row of pieces, with its pins if it is a try. */
const example = (row: number[], pins?: Pins) => row.map(c => `<span class="room" role="img" aria-label="${nameOf(c)}">${piece(c)}</span>`).join('') + (pins ? pinsOf(pins, 4) : '')

// ---- drawing

const note = $('.note')

/** Puts on the look and the language of the state. The game goes on. */
export function dress() {
  document.documentElement.lang = t('locale')
  $<HTMLMetaElement>('meta[name=theme-color]').content = look().sky
  for (const name of Object.keys(LOOKS)) $<HTMLStyleElement>(`#css-${name}`).media = name === S.look ? 'all' : 'not all'
  look().worn?.()
  for (const el of $$('[data-t]')) el.innerHTML = t(el.dataset.t as 'setup')
  for (const el of $$('[data-label]')) el.ariaLabel = t(el.dataset.label as 'setup')
  $('.cast').innerHTML = times(t('names').length, piece)
  $('#example-code').innerHTML = example([0, 1, 2, 3])
  $('#example-try').innerHTML = example([0, 2, 1, 4], score([0, 1, 2, 3], [0, 2, 1, 4]))
  build()
}

/** Makes a new board for the game. */
export function build() {
  document.body.style.cssText = `--n:${S.holes};--t:${S.tries};--k:${S.colours};--pc:${Math.ceil(S.holes / 2)}`
  $('main').className = S.look
  $('main').innerHTML = look().frame(floor(t('code')), times(S.tries, i => floor(t('row')(i + 1), i + 1)))
  delete $('footer').dataset.key
  paint()
  look().built(note)
}

/** Brings the board up to date with the game, and saves it. */
export function paint() {
  const { body } = document, hadFocus = document.activeElement !== body
  body.dataset.phase = S.phase
  body.style.setProperty('--at', `${S.rows.length - (playing(S) ? 0 : 1)}`)
  $('.sun').style.setProperty('--used', `${S.rows.length / S.tries}`)
  $$('.floor').forEach(paintFloor)
  paintFooter()
  note.textContent = hint()

  const focused = document.activeElement as HTMLButtonElement
  if (hadFocus && (focused === body || focused.disabled)) $('.now .next, .check, .again').focus({ preventScroll: true }) // the button it was on is gone
  save()
}

/** Refills an element, but only when `key` says it has something new to show. */
function refill(el: HTMLElement, key: string, html: () => string) {
  if (el.dataset.key === key) return false
  el.dataset.key = key
  el.innerHTML = html()
  return true
}

/** Floor 0 is the code, floor 1 and up are the tries. */
function paintFloor(el: HTMLElement, k: number) {
  const isCode = k === 0
  const inPlay = S.phase === 'set' ? isCode : S.phase === 'play' && k === S.rows.length + 1
  const done = isCode ? (playing(S) ? undefined : S.code) : S.rows[k - 1]
  const row = inPlay ? S.draft : done ?? emptyRow(S)

  el.classList.toggle('now', inPlay)
  el.classList.toggle('later', !isCode && !inPlay && !done)
  el.classList.toggle('open', isCode && (inPlay || !playing(S)))
  if (isCode) el.style.setProperty('--wait', inPlay ? '0ms' : `${S.holes * 130 + 300}ms`) // the last pins land first

  const next = target(S)
  $$<HTMLButtonElement>('.win', el).forEach((hole, i) => {
    const colour = row[i]
    const content = colour !== null ? nameOf(colour) : t(isCode && !inPlay ? 'hidden' : 'empty')
    hole.disabled = !inPlay
    hole.classList.toggle('next', inPlay && i === next)
    hole.ariaLabel = `${isCode ? t('code') : t('row')(k)}, ${t('hole')(i + 1)}, ${content}`
    if (hole.dataset.c === String(colour)) return
    hole.dataset.c = String(colour)
    $('.room > .ch', hole)?.remove()
    if (colour !== null) $('.room', hole).insertAdjacentHTML('afterbegin', piece(colour))
  })

  const plate = $('.plate', el)
  const hasCheck = inPlay && look().checkInRow
  plate.ariaHidden = String(!hasCheck && (isCode || !done))
  if (hasCheck) refill(plate, 'check', checkButton)
  else if (isCode) refill(plate, 'corner', () => look().corner)
  else refill(plate, done ? 'pins' : 'empty', () => pinsOf(done ? score(S.code, done) : [0, 0]))
}

/** The tray while playing, the result after that. */
function paintFooter() {
  const key = !playing(S) ? S.phase : look().checkInRow ? 'tray' : `tray ${S.phase}` // with Check under it, the tray changes with the button's text
  if (refill($('footer'), key, playing(S) ? tray : ending)) look().footer?.()
  const check = $<HTMLButtonElement>('.check')
  if (check) check.disabled = target(S) >= 0
  $$('.pick').forEach((button, c) => { button.ariaDisabled = String(taken(S, c)) }) // not disabled: it would drop the keyboard's focus
}
