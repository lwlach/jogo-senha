// Start-up, and everything the player does on the board: taps, keys, and what they lead to.

import { codeNames, dress, paint, result, tellLooks } from './board'
import { $, $$, say } from './dom'
import { check, clear, playing, put, target } from './game'
import { begin, openSetup } from './setup'
import { S, nameOf, resume, t } from './state'
import { TEXT } from './texts'

// ---- what the player does

const sayHole = (hole: number, colour: number | null) => say(`${t('hole')(hole + 1)}, ${colour === null ? t('empty') : nameOf(colour)}`)

function addColour(colour: number) {
  const hole = put(S, colour)
  if (hole < 0) return
  sayHole(hole, colour)
  paint()
  if (target(S) < 0 && document.activeElement!.matches('.win')) $('.check').focus({ preventScroll: true }) // Enter on a hole empties it, so move on
}

function emptyHole(hole: number, choose: boolean) {
  if (clear(S, hole, choose)) sayHole(hole, null)
  paint()
}

let endedAt = -Infinity

function endRow() {
  const pins = check(S)
  if (!pins) return
  if (pins === 'hidden') say(t('passed'))
  else say([`${t('row')(S.rows.length)}: ${t('pins')(...pins)}.`, !playing(S) && result(), S.phase === 'lost' && codeNames()].filter(Boolean).join(' '))
  if (!playing(S)) endedAt = performance.now()
  if (S.phase === 'won') party()
  paint()
}

function playAgain() {
  // Play again is still on its way in, and on the classic board it comes where Check was: a double tap must not hit it
  if (performance.now() - endedAt > 900) begin()
}

const CONFETTI = ['#f4482f', '#3795ee', '#ffcd2e', '#62c04a', '#ff86b5', '#fff9ee']

function party() {
  const random = (n: number) => Math.floor(Math.random() * n)
  const bits = Array.from({ length: 36 }, (_, i) => `<i style="left:${random(100)}%;background:${CONFETTI[i % CONFETTI.length]};--x:${random(120) - 60}px;--a:${random(1400) - 700}deg;animation-delay:${900 + random(1400)}ms"></i>`)
  document.body.insertAdjacentHTML('beforeend', `<div class="party" aria-hidden="true">${bits.join('')}</div>`)
  setTimeout(() => $('.party')?.remove(), 5200)
}

// ---- input

document.addEventListener('click', e => {
  const target = e.target as HTMLElement
  if (target instanceof HTMLDialogElement) return closeFromOutside(target, e)
  const button = target.closest('button')
  if (!button) return
  if (e.detail) button.blur() // after a click or tap, Enter must mean Check, not this button again

  if (button.matches('.x, .x2')) button.closest('dialog')!.close()
  else if (button.matches('.pick')) addColour(+button.dataset.c!)
  else if (button.matches('.win')) emptyHole($$('.win', button.parentElement!).indexOf(button), true)
  else if (button.matches('.check')) endRow()
  else if (button.matches('.again')) playAgain()
  else if (button.id === 'how') $<HTMLDialogElement>('#help').showModal()
  else if (button.id === 'new') openSetup()
})

/** Only the backdrop closes a dialog, not a near miss on the dialog's own padding. */
function closeFromOutside(dialog: HTMLDialogElement, { clientX: x, clientY: y }: MouseEvent) {
  const box = dialog.getBoundingClientRect()
  if (x < box.left || x > box.right || y < box.top || y > box.bottom) dialog.close()
}

document.addEventListener('keydown', e => {
  if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Enter' && e.repeat) return e.preventDefault() // a held key must not run on into the next game
  const at = e.target as HTMLElement

  if (e.key >= '1' && e.key <= '6') {
    at.closest<HTMLElement>('#how, #new')?.blur() // back on the board: Enter must mean Check again
    addColour(+e.key - 1)
  } else if (e.key === 'Backspace' && playing(S)) {
    const last = S.draft.findLastIndex(c => c !== null)
    if (last >= 0) emptyHole(last, false)
  } else if (e.key === 'Enter' && playing(S) && target(S) < 0 && !at.closest('#how, #new, .win')) {
    e.preventDefault()
    endRow()
  }
})

document.addEventListener('touchstart', () => {}, { passive: true }) // without a touch listener iPhones do not show buttons as pressed

let resizing: ReturnType<typeof setTimeout>
addEventListener('resize', () => {
  clearTimeout(resizing)
  resizing = setTimeout(tellLooks, 120, 'resized')
})

// now and then somebody blinks
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
  const all = $$('main .eyes, .tray .eyes')
  all[Math.floor(Math.random() * all.length)]?.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], 200)
}, 500)

// ---- start-up

// fonts are added here, not in the page, so a slow font server cannot keep the page blank
document.head.append(Object.assign(document.createElement('link'), {
  rel: 'stylesheet',
  href: 'https://fonts.googleapis.com/css2?family=Caprasimo&family=Outfit:wght@500;700&display=swap',
  onload: () => document.fonts.load('40px Caprasimo').then(() => tellLooks('signReady'), () => {}), // no font: the sign keeps the spare one
}))

// for the tests. It tells nothing new: the code is already in localStorage
Object.assign(window, { senha: { S, t, TEXT } })

if (!resume(dress)) begin({}, dress)
