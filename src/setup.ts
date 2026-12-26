// The Setup panel, and starting a game with it. Look and language change at once, the rest waits for a new game.

import { build, dress, hint } from './board'
import { $, $$, say } from './dom'
import { start, type Setup } from './game'
import { S, t } from './state'

/** Starts a new game, with the same setup unless told otherwise. */
export function begin(setup?: Partial<Setup>, draw = build) {
  start(S, setup)
  draw()
  say(`${t('start')}. ${hint()}`)
}

const dialog = $<HTMLDialogElement>('#setup')
const form = $<HTMLFormElement>('#setup form')
let wants = false // the player's own choice, kept while repeats are forced on

for (const group of $$('[data-seg]')) {
  const [name, low, high] = group.dataset.seg!.split(',')
  let options = ''
  for (let n = +low; n <= +high; n++) options += `<label><input type="radio" name="${name}" value="${n}"><span>${n}</span></label>`
  group.insertAdjacentHTML('beforeend', `<div class="seg">${options}</div>`)
}

/** Shows what follows from the choices: repeats that are forced on, and which colours are in play. */
function sync() {
  const forced = +form.holes.value > +form.colours.value
  form.repeats.disabled = forced
  form.repeats.checked = forced || wants
  $('.rep small').textContent = forced ? t('forced') : ''
  $$('.cast .ch').forEach((piece, c) => piece.classList.toggle('off', c >= +form.colours.value))
}

export function openSetup() {
  for (const name of ['look', 'lang', 'tries', 'colours', 'holes'] as const) form[name].value = S[name]
  form.who.value = S.friend ? 'friend' : 'computer'
  wants = S.wants
  sync()
  dialog.showModal()
}

form.addEventListener('change', e => {
  const input = e.target as HTMLInputElement
  if (input === form.repeats) wants = input.checked
  if (input.name === 'look' || input.name === 'lang') {
    Object.assign(S, { [input.name]: input.value })
    dress()
    say(hint())
  }
  sync()
})

// a look or a language is already on, so Enter closes the panel and does not start a new game
form.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !['look', 'lang'].includes((e.target as HTMLInputElement).name)) return
  e.preventDefault()
  dialog.close()
})

// click, not submit: a sandboxed frame may block form submission
$('.go', dialog).addEventListener('click', e => {
  e.preventDefault()
  dialog.close()
  begin({
    tries: +form.tries.value,
    colours: +form.colours.value,
    holes: +form.holes.value,
    repeats: form.repeats.checked,
    wants,
    friend: form.who.value === 'friend',
  })
  if (e.detail) (document.activeElement as HTMLElement).blur() // a click or tap
  else $('.now .next').focus({ preventScroll: true }) // the keyboard
})
