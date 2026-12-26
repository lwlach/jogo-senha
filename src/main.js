import { $, $$, say } from './dom'
import { check, clear, emptyRow, playing, put, score, start, taken, target } from './game'
import { classic } from './looks/classic'
import { house } from './looks/house'
import { S, nameOf, resume, save, t } from './state'
import { TEXT } from './texts'

// added by script so a slow font server cannot keep the page blank
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', onload: () => document.fonts.load('40px Caprasimo').then(() => tellLooks('signReady')), href: 'https://fonts.googleapis.com/css2?family=Caprasimo&family=Outfit:wght@500;700&display=swap' }))
window.senha = { S, t, TEXT } // for the tests. It tells nothing new: the code is already in localStorage
const sayHole = i => say(`${t('hole')(i + 1)}, ${S.draft[i] === null ? t('empty') : nameOf(S.draft[i])}`)

function begin(setup, draw = build) {
  start(S, setup)
  draw()
  say(`${t('start')}. ${hint()}`)
}
function addColour(c) {
  const i = put(S, c)
  if (i < 0) return
  sayHole(i)
  paint()
  if (target(S) < 0 && document.activeElement.matches('.win')) $('.check').focus({ preventScroll: true }) // Enter on a hole empties it, so move on
}
function emptyHole(i, choose) {
  if (clear(S, i, choose)) sayHole(i)
  paint()
}
let ended = -1e9
function endRow() {
  const pins = check(S)
  if (!pins) return
  if (pins === 'hidden') say(t('passed'))
  else say(`${t('row')(S.rows.length)}: ${t('pins')(...pins)}. ${playing(S) ? '' : result()}${S.phase === 'lost' ? ' ' + codeNames() : ''}`)
  if (!playing(S)) ended = performance.now()
  if (S.phase === 'won') party()
  paint()
}
const result = () => S.phase === 'lost' ? t('lost') : t('won')(S.rows.length)
const codeNames = () => S.code.map(nameOf).join(', ')
function hint() {
  if (S.phase === 'set') return t('pick')
  if (!playing(S)) return ''
  if (S.rows.length) return look().pinsInNote ? t('pins')(...score(S.code, S.rows.at(-1))) : ''
  return S.draft.some(c => c !== null) ? '' : S.friend ? t('passed') : t('tap')(S.holes)
}

// ---- drawing. dress() puts on a look and a language, build() makes the board once per game, paint() touches only what changed.
// Both looks use the same page: .floor > .win + .plate, first the code and then the tries from the bottom up, and a footer
const note = $('.note')
const LOOKS = { house, classic }
const look = () => LOOKS[S.look]
/** Tells every look something happened, and which one is worn. */
const tellLooks = event => { for (const name in LOOKS) LOOKS[name][event]?.(name === S.look) }
const pins = ([b, w]) => `<span class="pins" style="--c:${Math.ceil(S.holes / 2)}" role="img" aria-label="${t('pins')(b, w)}">${emptyRow(S).map((_, i) => `<i style="--i:${i}" class="${i < b ? 'b' : i < b + w ? 'w' : ''}"></i>`).join('')}</span>`
const checkButton = () => `<button class="btn go check">${t(S.phase === 'set' ? 'hide' : 'check')}</button>`

function dress() {
  document.documentElement.lang = t('locale')
  $('meta[name=theme-color]').content = look().sky
  for (const id in LOOKS) $(`#css-${id}`).media = id === S.look ? 'all' : 'not all'
  look().worn?.()
  $$('[data-t]').forEach(el => { el.innerHTML = t(el.dataset.t) })
  $$('[data-label]').forEach(el => { el.ariaLabel = t(el.dataset.label) })
  $('.cast').innerHTML = t('names').map((_, c) => look().piece(c)).join('')
  $$('.eg').forEach(el => { el.innerHTML = [...el.dataset.eg].map(c => `<span class="room" role="img" aria-label="${nameOf(c)}">${look().piece(+c)}</span>`).join('') + (el.dataset.pins ? `<span class="pins" style="--c:2" role="img" aria-label="${t('pins')(1, 2)}"><i class="b"></i><i class="w"></i><i class="w"></i><i></i></span>` : '') })
  build()
}
const floor = (cls, label, num) => `<section class="floor ${cls}" style="--z:${S.tries + 1 - num}" aria-label="${label}"><span class="num" aria-hidden="true">${num}</span>${emptyRow(S).map((_, i) => `<button class="win" style="--i:${i}"><span class="room"></span></button>`).join('')}<div class="plate"></div></section>`
function build() {
  document.body.style = `--n:${S.holes};--t:${S.tries};--k:${S.colours};--pc:${Math.ceil(S.holes / 2)}`
  $('main').className = S.look
  $('main').innerHTML = look().frame(floor('top', t('code'), ''), Array.from({ length: S.tries }, (_, r) => floor('', t('row')(r + 1), r + 1)).join(''))
  delete $('footer').dataset.key
  paint()
  look().built(note)
}
const set = (el, key, html) => { if (el.dataset.key !== key) { el.dataset.key = key; el.innerHTML = html(); return true } }
function paint() {
  const live = S.phase === 'set' ? 0 : S.phase === 'play' ? S.rows.length + 1 : -1, { checkInRow } = look()
  const next = target(S), had = document.activeElement !== document.body
  document.body.dataset.phase = S.phase
  document.body.style.setProperty('--at', S.rows.length - !playing(S))
  $('.sun').style.setProperty('--used', S.rows.length / S.tries)
  $$('.floor').forEach((f, k) => { // k 0 is the code, k 1.. are the tries
    const on = k === live, seen = k ? S.rows[k - 1] : playing(S) ? null : S.code
    const line = on ? S.draft : seen || emptyRow(S)
    f.classList.toggle('now', on)
    f.classList.toggle('later', k > 0 && !on && !seen)
    f.classList.toggle('open', !k && (on || !playing(S)))
    if (!k) f.style.setProperty('--wait', on ? '0ms' : S.holes * 130 + 300 + 'ms')
    $$('.win', f).forEach((w, i) => {
      const c = line[i]
      w.disabled = !on
      w.classList.toggle('next', on && i === next)
      w.ariaLabel = `${k ? t('row')(k) : t('code')}, ${t('hole')(i + 1)}, ${c === null ? t(k || on ? 'empty' : 'hidden') : nameOf(c)}`
      if (w.dataset.c !== String(c)) {
        w.dataset.c = c
        $('.room > .ch', w)?.remove()
        if (c !== null) $('.room', w).insertAdjacentHTML('afterbegin', look().piece(c))
      }
    })
    $('.plate', f).ariaHidden = !(on && checkInRow) && !(k && seen)
    const plate = on && checkInRow ? 'check' : !k ? 'corner' : seen ? 'pins' : 'empty'
    set($('.plate', f), plate, () => plate === 'check' ? checkButton() : k ? pins(seen ? score(S.code, seen) : [0, 0]) : look().corner)
  })
  if (set($('footer'), !playing(S) ? S.phase : checkInRow ? 'tray' : 'tray ' + S.phase, () => playing(S)
    ? `<div class="tray" style="--cols:${S.colours === 4 ? 2 : 3}">${Array.from({ length: S.colours }, (_, c) => `<button class="pick" style="--i:${c}" data-c="${c}" aria-label="${nameOf(c)}">${look().piece(c)}<b aria-hidden="true">${c + 1}</b></button>`).join('')}</div>${checkInRow ? '' : checkButton()}`
    : `<div class="end"><span>${result()}${S.phase === 'lost' ? `<span class="was" role="img" aria-label="${codeNames()}">${S.code.map(c => `<span>${look().piece(c)}</span>`).join('')}</span>` : ''}</span><button class="btn go again">${t('again')}</button></div>`)) look().footer?.()
  const btn = $('.check')
  if (btn) btn.disabled = next >= 0
  $$('.pick').forEach((p, c) => { p.ariaDisabled = taken(S, c) }) // not disabled: it would drop the keyboard's focus
  note.textContent = hint()
  const at = document.activeElement
  if (had && (at === document.body || at.disabled)) $('.now .next, .check, .again').focus({ preventScroll: true }) // the button it was on is gone
  save()
}
const CONFETTI = ['#f4482f', '#3795ee', '#ffcd2e', '#62c04a', '#ff86b5', '#fff9ee']
function party() {
  const rand = n => Math.floor(Math.random() * n)
  const bits = Array.from({ length: 36 }, (_, i) => `<i style="left:${rand(100)}%;background:${CONFETTI[i % CONFETTI.length]};--x:${rand(120) - 60}px;--a:${rand(1400) - 700}deg;animation-delay:${900 + rand(1400)}ms"></i>`).join('')
  document.body.insertAdjacentHTML('beforeend', `<div class="party" aria-hidden="true">${bits}</div>`)
  setTimeout(() => $('.party')?.remove(), 5200)
}

// ---- input
document.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (e.target.matches('dialog')) { // only the backdrop closes it, not a near miss on its own padding
    const r = e.target.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close()
    return
  }
  if (!b) return
  if (e.detail) b.blur() // after a click or tap, Enter must mean Check, not this button again
  if (b.matches('.x, .x2')) return b.closest('dialog').close()
  if (b.matches('.pick')) addColour(+b.dataset.c)
  else if (b.matches('.win')) { const i = $$('.win', b.parentNode).indexOf(b); emptyHole(i, true) }
  else if (b.matches('.check')) endRow()
  else if (b.matches('.again')) { if (performance.now() - ended > 900) begin() } // it is still on its way in, and the board has it where Check was
  else if (b.id === 'how') $('#help').showModal()
  else if (b.id === 'new') openSetup()
})
document.addEventListener('keydown', e => {
  if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Enter' && e.repeat) return e.preventDefault()
  if (e.key >= '1' && e.key <= '6') { e.target.closest('#how, #new')?.blur(); addColour(e.key - 1) } // back on the board: Enter must mean Check again
  else if (e.key === 'Backspace' && playing(S)) {
    const last = S.draft.findLastIndex(c => c !== null)
    if (last >= 0) emptyHole(last, false)
  }
  else if (e.key === 'Enter' && playing(S) && !S.draft.includes(null) && !e.target.closest('#how, #new, .win')) {
    e.preventDefault()
    endRow()
  }
})
document.addEventListener('touchstart', () => {}, { passive: true }) // without a touch listener iPhones do not show buttons as pressed
let resized
addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(tellLooks, 120, 'resized') })

// ---- setup dialog. Look and language change at once, the rest waits for a new game
const form = $('#setup form')
let wants = true // the player's own choice, kept while repeats are forced on
$$('[data-seg]').forEach(f => {
  const [name, lo, hi] = f.dataset.seg.split(',')
  let html = ''
  for (let v = +lo; v <= hi; v++) html += `<label><input type="radio" name="${name}" value="${v}"><span>${v}</span></label>`
  f.insertAdjacentHTML('beforeend', `<div class="seg">${html}</div>`)
})
function syncSetup() {
  const forced = +form.holes.value > +form.colours.value
  form.repeats.disabled = forced
  form.repeats.checked = forced || wants
  $('.rep small').textContent = forced ? t('forced') : ''
  $$('.cast .ch').forEach((el, c) => el.classList.toggle('off', c >= form.colours.value))
}
function openSetup() {
  for (const k of ['look', 'lang', 'tries', 'colours', 'holes']) form[k].value = S[k]
  form.who.value = S.friend ? 'friend' : 'computer'
  wants = S.wants
  syncSetup()
  $('#setup').showModal()
}
form.addEventListener('change', ({ target: el }) => {
  if (el === form.repeats) wants = el.checked
  if (el.name === 'look' || el.name === 'lang') { S[el.name] = el.value; dress(); say(hint()) }
  syncSetup()
})
// these two are already done, so Enter closes the panel and does not start a new game
form.addEventListener('keydown', e => { if (e.key === 'Enter' && /^(look|lang)$/.test(e.target.name)) { e.preventDefault(); $('#setup').close() } })
// click, not submit: a sandboxed frame may block form submission
$('#setup .go').addEventListener('click', e => {
  e.preventDefault()
  $('#setup').close()
  begin({ tries: +form.tries.value, colours: +form.colours.value, holes: +form.holes.value, repeats: form.repeats.checked, wants, friend: form.who.value === 'friend' })
  if (e.detail) document.activeElement.blur()
  else $('.now .next').focus({ preventScroll: true })
})

// now and then somebody blinks
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
  const all = $$('main .eyes, .tray .eyes')
  all[Math.floor(Math.random() * all.length)]?.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], 200)
}, 500)

// ---- start-up
if (!resume(dress)) begin({}, dress)
