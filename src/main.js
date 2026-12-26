// added by script so a slow font server cannot keep the page blank
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', onload: () => document.fonts.load('40px Caprasimo').then(() => { delete moulded.lid; if (S.look === 'classic') mouldBoard() }), href: 'https://fonts.googleapis.com/css2?family=Caprasimo&family=Outfit:wght@500;700&display=swap' }))
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
const score = (code, guess) => {
  const black = code.filter((c, i) => c === guess[i]).length
  const both = [...new Set(code)].reduce((n, c) => n + Math.min(code.filter(x => x === c).length, guess.filter(x => x === c).length), 0)
  return [black, both - black]
}
console.assert(score([0, 0, 1, 2], [0, 1, 0, 0]).join() === '1,2', 'score is wrong')

// ---- words. A pair { house, classic } is for the look being worn
const TEXT = {
  en: {
    setup: 'Setup', how: 'How to play', close: 'Close', look: 'Look', house: 'House', classic: 'Classic', lang: 'Language',
    colours: 'Colours', holes: 'Positions', tries: 'Tries', repeats: 'Repeated colours', forced: 'Always on: more positions than colours',
    who: 'Who hides the code', computer: 'Computer hides the code', friend: 'Friend sets the code', start: 'New game',
    find: { house: 'Find who hides behind the curtains, in the right order. Say the code is', classic: 'Find the hidden colours, in the right order. Say the code is' },
    attempt: 'and you try',
    black: '<b>Black pin:</b> right colour, right place. Here, red, in the first position.',
    white: '<b>White pin:</b> right colour, wrong place. Here, yellow and blue.',
    never: 'Pins never say which position they mean. No colour repeats, in the code or in your tries, unless you turn that on in Setup.', got: 'Got it',
    check: 'Check', hide: 'Hide', again: 'Play again', won: n => n === 1 ? 'Found in 1 try' : `Found in ${n} tries`, lost: 'Not this time. The\u00a0code\u00a0was',
    tap: { house: n => `Who hides behind the curtains? Tap ${['four', 'five', 'six'][n - 4]} characters`, classic: () => 'Tap a colour' },
    pick: { house: () => 'Friend’s turn: pick who hides, then tap Hide. No peeking!', classic: () => 'Friend, pick the code. No peeking!' }, passed: 'Hidden. Pass it over',
    names: ['red', 'blue', 'yellow', 'green', 'pink', 'white', 'brown'], empty: 'empty', hidden: 'hidden',
    pins: (b, w) => `${b} black, ${w} white`, code: 'Hidden code', row: n => `Row ${n}`, hole: n => `position ${n}`,
  },
  pt: {
    setup: 'Ajustes', how: 'Como jogar', close: 'Fechar', look: 'Visual', house: 'Prédio', classic: 'Clássico', lang: 'Idioma',
    colours: 'Cores', holes: 'Posições', tries: 'Tentativas', repeats: 'Cores repetidas', forced: 'Sempre ligado: mais posições que cores',
    who: 'Quem esconde a senha', computer: 'Computador esconde a senha', friend: 'Amigo escolhe a senha', start: 'Novo jogo',
    find: { house: 'Descubra quem está atrás das cortinas, na ordem certa. Digamos que a senha seja', classic: 'Descubra as cores escondidas, na ordem certa. Digamos que a senha seja' },
    attempt: 'e você tente',
    black: '<b>Pino preto:</b> cor certa, posição certa. Aqui, o vermelho, na primeira posição.',
    white: '<b>Pino branco:</b> cor certa, posição errada. Aqui, o amarelo e o azul.',
    never: 'Os pinos nunca dizem a que posição se referem. Nenhuma cor se repete, nem na senha nem nas tentativas, a não ser que você ligue isso nos Ajustes.', got: 'Entendi',
    check: 'Testar', hide: 'Pronto', again: 'Jogar de novo', won: n => n === 1 ? 'Senha descoberta em 1 tentativa' : `Senha descoberta em ${n} tentativas`, lost: 'Não foi dessa vez. A\u00a0senha\u00a0era',
    tap: { house: n => `Quem está atrás das cortinas? Toque em ${['quatro', 'cinco', 'seis'][n - 4]} personagens`, classic: () => 'Toque em uma cor' },
    pick: { house: () => 'Vez do amigo: escolha quem se esconde e toque em Pronto. Sem espiar!', classic: () => 'Amigo, escolha a senha. Sem espiar!' }, passed: 'Senha escondida. Passe a vez',
    names: ['vermelho', 'azul', 'amarelo', 'verde', 'rosa', 'branco', 'marrom'], empty: 'vazia', hidden: 'escondida',
    pins: (b, w) => `${b} ${b === 1 ? 'preto' : 'pretos'}, ${w} ${w === 1 ? 'branco' : 'brancos'}`, code: 'Senha escondida', row: n => `Linha ${n}`, hole: n => `posição ${n}`,
  },
}

// ---- the cast: light comes from the upper left, body = shade colour + lit ellipse + highlight
const ink = '#2b0f1e'
const mouth = (y, ok) => `<g class="ok">${ok}</g><path class="yay" fill="${ink}" d="M35 ${y - 4}q15 5 30 0-1 17-15 17T35 ${y - 4}Z"/><path class="boo" d="M39 ${y + 5}q11-10 22 0" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`
const line = (d, w = 4, c = ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x, y, r, c = ink, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`
const eye = (x, y, r, dx = 0) => dot(x, y, r, '#fff', r * 1.12) + dot(x + dx, y + 1.5, r * .56) + dot(x + dx - 2, y - 1, r * .18, '#fff')
const eyes = s => `<g class="eyes">${s}</g>`
const CAST = [
  { c: ['#f4482f', '#bd2a22', '#ff927a'],
    body: 'M50 25C77 25 90 45 90 67S75 98 50 98 10 88 10 67 23 25 50 25Z',
    back: '<path fill="#fff1d9" d="M20 46C8 34 6 16 13 3c5 13 15 19 28 24Z"/><path fill="#dcb486" d="M80 46c12-12 14-30 7-43-5 13-15 19-28 24Z"/>',
    face: eyes(eye(35, 57, 9.5, 2) + eye(65, 57, 9.5, -2)) + line('M22 43l20 7M78 43l-20 7', 6, '#7d1518') + mouth(77, line('M36 76q15 9 29-3') + '<path fill="#fff" d="M54 79l8-3-2 9Z"/>') },
  { c: ['#3795ee', '#1f63bb', '#93cdff'],
    body: 'M11 60C11 37 27 24 50 24S89 37 89 60V88Q89 98 79 98 69 98 66 93H34Q31 98 21 98 11 98 11 88Z',
    back: line('M50 27Q46 14 57 8', 5, '#1f63bb') + dot(60, 6, 8, '#3795ee') + dot(57, 3, 2.6, '#cfe9ff'),
    face: eyes(eye(50, 53, 18, 1)) + mouth(80, line('M42 80q8 5 16 0')) },
  { c: ['#ffcd2e', '#e6930f', '#fff0a6'],
    body: 'M50 25C76 25 87 44 87 64S73 95 50 95 13 84 13 64 24 25 50 25Z',
    back: '<path fill="#e6930f" d="M38 92v7m-7 0h14M62 92v7m-7 0h14" stroke="#e0671c" stroke-width="5" stroke-linecap="round"/><path fill="#ffcd2e" d="M17 58Q-4 58 2 76q10 6 20 0Z"/><path fill="#e6930f" d="M83 58q21 0 15 18-10 6-20 0Z"/><path fill="#ffcd2e" d="M45 29Q31 18 34 4q10 3 14 13 1-13 12-18 5 11-2 19 7-4 13-1-3 10-15 13Z"/>',
    face: eyes(dot(32, 53, 6.5) + dot(30, 50.5, 2, '#fff') + dot(68, 53, 6.5) + dot(66, 50.5, 2, '#fff')) + dot(23, 66, 6, '#ff9d3c', 4) + dot(77, 66, 6, '#e87a1e', 4)
      + `<path class="yay" fill="${ink}" d="M38 63q12 8 24 0-2 20-12 20T38 63Z"/><path fill="#f2661f" d="M36 64q14-15 28 0-14 9-28 0Z"/><path class="ok" fill="#c9480f" d="M40 66q10 6 20 0-3 9-10 9t-10-9Z"/><g class="boo">${line('M24 42l14-5M76 42l-14-5')}</g>` },
  { c: ['#62c04a', '#33862f', '#b5ea8e'],
    body: 'M50 29C66 29 70 41 79 54 93 74 88 98 50 98S7 74 21 54C30 41 34 29 50 29Z',
    back: line('M50 32V18', 6, '#33862f') + '<path fill="#8fdc63" d="M50 21C36 25 18 18 14 1 34-4 50 4 50 21Z"/><path fill="#3f9a38" d="M50 21c14 4 32-3 36-20C66-4 50 4 50 21Z"/>',
    face: eyes(eye(36, 62, 10, 1) + eye(64, 62, 10, -1) + '<path fill="#33862f" d="M25 62a11 12 0 0 1 22 0ZM53 62a11 12 0 0 1 22 0Z"/>') + dot(24, 76, 5.5, '#3f9a38', 3.6) + dot(76, 76, 5.5, '#2a7428', 3.6) + mouth(80, line('M42 79q8 7 16 0')) },
  { c: ['#ff86b5', '#d64c87', '#ffcfe1'],
    body: 'M50 36C76 36 88 51 88 70S75 98 50 98 12 89 12 70 24 36 50 36Z',
    back: '<path fill="#ff86b5" d="M26 48C14 26 16-6 29-7 43-8 47 20 45 40Z"/><path fill="#d64c87" d="M30 38C23 22 25 3 30 3c6 0 9 18 8 33Z"/><path fill="#ff86b5" d="M55 41C54 18 62 2 74 0 92-1 102 20 97 34 86 34 79 26 75 23c-1 8-1 16-3 22Z"/><path fill="#d64c87" d="M97 34C86 34 79 26 75 23c4-6 20-8 22 11Z"/>',
    face: eyes(dot(34, 63, 6, ink, 7.5) + dot(32, 60, 2.2, '#fff') + dot(66, 63, 6, ink, 7.5) + dot(64, 60, 2.2, '#fff') + line('M26 57l-5-4M74 57l5-4', 3)) + dot(24, 76, 6, '#ff5c97', 4) + dot(76, 76, 6, '#c13a74', 4) + dot(50, 70, 4, '#a82a5e', 3) + mouth(80, '<path fill="#fff" d="M45 78h10v8q-5 3-10 0Z"/>' + line('M40 76q5 5 10 0 5 5 10 0', 3)) },
  { c: ['#fff9ee', '#c9bbcf', '#ffffff'],
    body: 'M13 90V56C13 33 29 19 47 19 57 19 60 11 54 3 71 5 77 16 73 25 82 32 87 43 87 56V90Q81 102 74 95 68 88 62 94 56 101 50 94 44 88 38 94 32 101 26 95 19 88 13 90Z',
    back: dot(9, 66, 8, '#fff9ee', 6) + dot(91, 66, 8, '#c9bbcf', 6),
    face: eyes(dot(37, 50, 6, ink, 9) + dot(35, 46, 2, '#fff') + dot(63, 50, 6, ink, 9) + dot(61, 46, 2, '#fff')) + dot(26, 63, 6, '#ffb9ae', 4) + dot(74, 63, 6, '#d99aa8', 4) + mouth(71, dot(50, 69, 5, ink, 6.5)) },
]
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${CAST.map(({ c, body, back }, i) => `
  <clipPath id="k${i}"><path d="${body}"/></clipPath>
  <g id="b${i}">${back}<g clip-path="url(#k${i})"><path fill="${c[1]}" d="M0 0h100v110H0Z"/><ellipse cx="38" cy="50" rx="46" ry="43" fill="${c[0]}"/><ellipse cx="29" cy="42" rx="9" ry="5" transform="rotate(-42 29 42)" fill="${c[2]}"/></g></g>`).join('')}</defs></svg>`)
const who = (c, cls = '') => `<svg class="ch ${cls}" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><use href="#b${c}"/>${CAST[c].face}</svg>`
// every curtain shows the same pair of eyes, so it tells nothing
const CURTAIN = `<svg class="peek" viewBox="0 0 100 100" aria-hidden="true">${eyes(eye(39, 54, 9, 0) + eye(61, 54, 9, 0))}</svg>
  <svg class="curtain" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${['l', 'r'].map(s => `<g class="${s}"><g${s === 'r' ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}>
  <path fill="${s === 'l' ? '#e8492e' : '#cf3a24'}" d="M0 0H51C51 26 24 34 24 53S44 80 42 100H0Z"/><path fill="#a82a1c" d="M10 0h7C17 40 8 50 10 100H4C3 50 11 40 10 0ZM30 0h7C35 32 14 38 14 56S25 84 24 100H18C18 84 8 74 8 56S29 32 30 0Z"/></g></g>`).join('')}</svg>`
const CAT = `<svg class="cat" viewBox="0 0 60 60"><path fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" d="M44 55q16 0 12-13-3-9 1-14"/><path fill="${ink}" d="M14 60C12 44 17 36 17 32 9 28 8 18 11 5l9 7h10l9-7c3 13 2 23-6 27 8 6 15 16 13 28Z"/>${eyes(dot(19.5, 20, 3, '#ffd781') + dot(30.5, 20, 3, '#ffd781') + dot(20, 20.5, 1.2) + dot(31, 20.5, 1.2))}</svg>`

// ---- the classic look's plastic: a height map goes in, lit glossy plastic comes out. Runs once per game, look or resize, never per frame
const IVORY = [255, 241, 216], TOMATO = [236, 62, 28], DARK = [92, 44, 22]
const map = (w, h) => ({ w, h, H: new Float32Array(w * h), rgb: new Float32Array(w * h * 3), a: new Float32Array(w * h), dull: new Float32Array(w * h) })
// Raise (or sink) a rounded box with a quarter-round edge. A circle is a box with r = w / 2.
function press(m, { x, y, w, h, r }, lift, bevel, rgb) {
  r = Math.min(r, w / 2, h / 2)
  for (let py = Math.max(0, Math.floor(y)); py < Math.min(m.h, y + h); py++) for (let px = Math.max(0, Math.floor(x)); px < Math.min(m.w, x + w); px++) {
    const qx = Math.abs(px + .5 - x - w / 2) - w / 2 + r, qy = Math.abs(py + .5 - y - h / 2) - h / 2 + r
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0)
    const inside = r - Math.sqrt(ox * ox + oy * oy) - Math.min(Math.max(qx, qy), 0) + .5
    if (inside <= 0) continue
    const i = py * m.w + px, t = Math.min(1, inside / bevel), cover = Math.min(1, inside)
    m.H[i] += lift * Math.sqrt(t * (2 - t))
    m.a[i] = Math.max(m.a[i], cover)
    if (lift < 0) m.dull[i] = Math.max(m.dull[i], cover) // light does not glint inside a hole
    if (rgb) for (let k = 0; k < 3; k++) m.rgb[i * 3 + k] += (rgb[k] - m.rgb[i * 3 + k]) * cover
  }
}
// Raise whatever `draw` paints on a 2D context; the mask is softened so its edges look moulded.
function emboss(m, draw, lift, soft, rgb) {
  const c = Object.assign(document.createElement('canvas'), { width: m.w, height: m.h }).getContext('2d')
  draw(c)
  const px = c.getImageData(0, 0, m.w, m.h).data
  let a = Float32Array.from(m.a, (_, i) => px[i * 4 + 3] / 255)
  if (rgb) a.forEach((v, i) => { for (let k = 0; k < 3; k++) m.rgb[i * 3 + k] += (rgb[k] - m.rgb[i * 3 + k]) * v })
  for (const step of [1, m.w, 1, m.w]) { // a box blur with a running sum
    const b = new Float32Array(a.length), reach = soft * step
    for (let o = 0; o < step; o++) for (let sum = 0, i = o - reach; i < a.length; i += step) {
      if (i + reach < a.length) sum += a[i + reach]
      if (i - reach - step >= 0) sum -= a[i - reach - step]
      if (i >= 0) b[i] = sum / (2 * soft + 1)
    }
    a = b
  }
  a.forEach((v, i) => m.H[i] += lift * v)
}
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) } // a > b falls instead of rises

// How sunny a point of the page is: the same 120deg window bars as the body background
// (the window size is read once, not per pixel: that getter is slow)
const sun = (W = innerWidth, H = innerHeight) => (x, y) => {
  const t = ((x - W / 2) * .866 + (y - H / 2) * .5) / (W * .866 + H * .5) + .5
  return 1 - .15 * (smooth(.185, .17, t) + smooth(.4, .415, t) * smooth(.46, .445, t) + smooth(.69, .705, t))
}
// One key light from the top left with a softbox reflection, one warm bounce from the table at the bottom right.
function shoot(m, reach, { ground = 0, shine = () => 1 } = {}) {
  const { w, h, H, rgb, a, dull } = m, img = new ImageData(w, h), out = img.data, step = reach / 10
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const gx = (H[x < w - 1 ? i + 1 : i] - H[x ? i - 1 : i]) / 2, gy = (H[y < h - 1 ? i + w : i] - H[y ? i - w : i]) / 2
    const nz = 1 / Math.sqrt(1 + gx * gx + gy * gy), nx = -gx * nz, ny = -gy * nz
    let block = 0
    for (let k = 1; k <= 10; k++) {
      const sx = Math.round(x - k * step * .6), sy = Math.round(y - k * step * .8)
      if (sx < 0 || sy < 0) break
      block = Math.max(block, H[sy * w + sx] - H[i] - k * step * .75)
    }
    const shadow = Math.min(1, block / (reach * .22))
    const lit = .4 + .6 * Math.max(0, (-.42 * nx - .56 * ny + .72 * nz) / .72) * (1 - .8 * shadow)
    const toward = -2 * nz * (.6 * nx + .8 * ny), across = 2 * nz * (.8 * nx - .6 * ny)
    const box = smooth(.42, .5, toward) * smooth(.93, .85, toward) * smooth(.5, .4, Math.abs(across)) * (1 - shadow) * (1 - dull[i])
    const bounce = smooth(.35, 1, -toward) * .34
    const day = shine(x, y) * (1.06 - .2 * (x / w + y / h) / 2) // light falls off across the piece
    for (let k = 0; k < 3; k++) {
      const c = rgb[i * 3 + k] / 255, v = c * c * lit * (1 - (1 - day) * [.55, 1, 1.5][k]) + box * .8 + bounce * [1, .5, .12][k] * (.25 + c)
      out[i * 4 + k] = 255 * Math.sqrt(Math.min(1, v)) * a[i] + [96, 34, 0][k] * (1 - a[i])
    }
    out[i * 4 + 3] = 255 * Math.max(a[i], ground * shadow)
  }
  return img
}
// Give an element a moulded body, `extra` adds the details in canvas pixels. A piece that has not changed keeps its plastic for the next game
let moulded = {}
function mould(el, rgb, extra) {
  const width = el.offsetWidth, height = el.offsetHeight, { left, top } = el.getBoundingClientRect() // offset sizes ignore the open lid's rotation
  if (!width) return // hidden page: resize paints it later
  const name = el.id || el.className, key = [width, height, left, top, devicePixelRatio, S.tries, S.holes, $$('.pick', el).length].join()
  if (moulded[name]?.key === key) { if (el.firstChild !== moulded[name].canvas) el.prepend(moulded[name].canvas); return }
  const s = Math.min(Math.max(2, devicePixelRatio), Math.sqrt((innerWidth < 900 ? 1.2e6 : 2.6e6) / (width * height))) // pixel budget: a phone paints about a million
  const canvas = document.createElement('canvas')
  $(':scope > canvas', el)?.remove()
  el.prepend(canvas)
  moulded[name] = { key, canvas }
  const m = map(canvas.width = Math.round(width * s), canvas.height = Math.round(height * s))
  const r = parseFloat(getComputedStyle(el).borderRadius) * s
  press(m, { x: 0, y: 0, w: m.w, h: m.h, r }, 7 * s, 8 * s, rgb)
  extra?.(m, s, (e, grow = 0) => { const b = e.getBoundingClientRect(); return { x: (b.left - left - grow) * s, y: (b.top - top - grow) * s, w: (b.width + 2 * grow) * s, h: (b.height + 2 * grow) * s, r: 1e9 } })
  const light = sun()
  canvas.getContext('2d').putImageData(shoot(m, 16 * s, { shine: (x, y) => light(left + x / s, top + y / s) }), 0, 0)
}
const round = (b, size) => ({ x: b.x + (b.w - size) / 2, y: b.y + (b.h - size) / 2, w: size, h: size, r: size / 2 })

function mouldBoard() {
  mould($('.board'), IVORY, (m, s, at) => {
    press(m, { ...at($('.top .plate'), -3), r: 14 * s }, -6 * s, 5 * s, [244, 204, 140]) // the well under the cover
    const pins = $$('.rows .pins').map(e => at(e)), a = pins[0], z = pins.at(-1)
    const x = Math.min(a.x, z.x), y = Math.min(a.y, z.y), cell = Math.min(a.w, a.h)
    press(m, { x, y, w: Math.max(a.x + a.w, z.x + z.w) - x, h: Math.max(a.y + a.h, z.y + z.h) - y, r: cell * .22 }, -3 * s, 3 * s, TOMATO)
    for (const e of $$('.rows .floor + .floor')) { // a groove between two tries
      const b = at(e, -3), g = 2.4 * s
      press(m, b.h > b.w ? { ...b, x: b.x - g * 1.5, w: g } : { ...b, y: b.y + b.h + g / 2, h: g }, -1.6 * s, g / 2)
    }
    for (const e of $$('.board .win')) {
      const b = at(e), c = Math.min(b.w, b.h)
      press(m, round(b, c * .8), -c * .07, c * .3)
      press(m, round(b, c * .36), -c * .3, c * .1, DARK)
    }
    for (const e of $$('.rows .pins i')) { const b = at(e); press(m, round(b, b.w * .5), -b.w * .24, b.w * .25, [90, 14, 4]) }
  })
  for (const b of $$('header .btn')) mould(b, IVORY)
  mould($('.lid'), TOMATO, (m, s) => {
    const tall = m.h > m.w, short = Math.min(m.w, m.h)
    emboss(m, c => {
      c.translate(m.w / 2, m.h / 2)
      if (tall) c.rotate(-Math.PI / 2)
      c.font = `${short * .72}px Caprasimo, "Cooper Black", Georgia, serif`
      c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('Senha', 0, short * .02)
    }, short * .042, Math.round(short * .026), [255, 214, 120])
  })
}
function mouldFooter() {
  if (playing()) mould($('.tray'), IVORY, (m, s, at) => { for (const e of $$('.pick')) { const b = at(e); press(m, round(b, Math.min(b.w, b.h) * .95), -5 * s, 7 * s) } })
  else mould($('.end > span'), IVORY)
  mould($('.check, .again'), TOMATO)
}

const PEGS = [ // colour, relief colour, symbol on a 24 unit square. Same order as the cast, only the last one differs: a white peg would be lost on ivory
  [[226, 20, 36], [255, 214, 206], 'M12 20.5C2 13.500 2.500 5 7.700 5 10.300 5 12 7 12 8.500 12 7 13.700 5 16.300 5 21.500 5 22 13.500 12 20.500Z'],
  [[14, 108, 236], [206, 230, 255], 'M5 5h14v14H5Z'],
  [[255, 200, 0], [196, 88, 0], 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 3.600a5.400 5.400 0 1 1 0 10.800 5.400 5.400 0 0 1 0-10.800Z'],
  [[10, 158, 74], [206, 250, 214], 'M12 4 21 19.500H3Z'],
  [[255, 98, 160], [255, 240, 246], 'M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9Z'],
  [[104, 48, 24], [255, 206, 140], 'M9.200 4h5.600v5.200H20v5.600h-5.200V20H9.200v-5.200H4V9.200h5.200Z'],
]
function sprite(rgb, symbol, relief) {
  const n = 216, R = n / 3 * .985, m = map(n, n), disc = { x: n / 2 - R, y: n / 2 - R, w: 2 * R, h: 2 * R, r: R }
  press(m, disc, symbol ? R * .5 : R * .85, symbol ? R * .42 : R, rgb)
  if (symbol) emboss(m, c => {
    const k = R / 24 * 1.3
    c.translate(n / 2 - 12 * k, n / 2 - 12 * k); c.scale(k, k)
    c.lineWidth = 1.5; c.lineJoin = 'round'
    const p = new Path2D(symbol)
    c.fill(p); c.stroke(p)
  }, R * .09, 2, relief)
  const c = document.createElement('canvas')
  c.width = c.height = n
  c.getContext('2d').putImageData(shoot(m, R * .75, { ground: .5 }), 0, 0)
  return `url(${c.toDataURL()})`
}
// pegs and pins are photographed once, the first time the board comes out, and reused as background images
let photos
const photograph = () => { photos ??= $('#css-classic').append(PEGS.map(([rgb, relief, symbol], i) => `.c${i}{background-image:${sprite(rgb, symbol, relief)}}`).join('')
  + `.pins .b::before{background-image:${sprite([34, 26, 26])}}.pins .w::before{background-image:${sprite([246, 243, 238])}}`) ?? true }

// ---- state and rules, the same for both looks. phase: set (a friend picks the code), play, won, lost
const S = { look: 'house', lang: /^pt/i.test(navigator.language) ? 'pt' : 'en', tries: 10, colours: 6, holes: 4, repeats: false, wants: false, friend: false, code: [], rows: [], draft: [], sel: -1, phase: 'play' }
const t = key => { const v = TEXT[S.lang][key]; return v[S.look] ?? v }
const nameOf = c => t('names')[c === 5 && S.look === 'classic' ? 6 : c]
window.senha = { S, score, t, TEXT } // for the tests. It tells nothing new: the code is already in localStorage
const rand = n => Math.floor(Math.random() * n)
const blank = () => Array(S.holes).fill(null)
const playing = () => S.phase === 'play' || S.phase === 'set'
const target = () => S.draft[S.sel] === null ? S.sel : S.draft.indexOf(null)
const say = text => { $('.sr[aria-live]').textContent = text }
const sayHole = i => say(`${t('hole')(i + 1)}, ${S.draft[i] === null ? t('empty') : nameOf(S.draft[i])}`)

function start(setup) {
  Object.assign(S, setup, { rows: [], sel: -1 })
  const bag = [...Array(S.colours).keys()]
  S.code = S.friend ? [] : blank().map(() => S.repeats ? rand(S.colours) : bag.splice(rand(bag.length), 1)[0])
  S.draft = blank()
  S.phase = S.friend ? 'set' : 'play'
  build()
  say(`${t('start')}. ${hint()}`)
}
function put(c) {
  const i = target()
  if (!playing() || i < 0 || c >= S.colours || taken(c)) return
  S.draft[i] = c
  S.sel = -1
  sayHole(i)
  paint()
  if (target() < 0 && document.activeElement.matches('.win')) $('.check').focus({ preventScroll: true }) // Enter on a hole empties it, so move on
}
const taken = c => !S.repeats && S.draft.includes(c) // for the friend's code and for every try
function clear(i, sel) {
  const had = S.draft[i] !== null
  S.draft[i] = null
  S.sel = sel
  if (had) sayHole(i)
  paint()
}
let ended = -1e9
function check() {
  if (!playing() || S.draft.includes(null)) return
  const guess = S.draft
  S.draft = blank()
  if (S.phase === 'set') {
    S.code = guess
    S.phase = 'play'
    say(t('passed'))
  } else {
    S.rows.push(guess)
    const [b, w] = score(S.code, guess)
    if (b === S.holes) S.phase = 'won'
    else if (S.rows.length === S.tries) S.phase = 'lost'
    say(`${t('row')(S.rows.length)}: ${t('pins')(b, w)}. ${playing() ? '' : result()}${S.phase === 'lost' ? ' ' + codeNames() : ''}`)
    if (!playing()) ended = performance.now()
    if (S.phase === 'won') party()
  }
  paint()
}
const result = () => S.phase === 'lost' ? t('lost') : t('won')(S.rows.length)
const codeNames = () => S.code.map(nameOf).join(', ')
function hint() {
  if (S.phase === 'set') return t('pick')()
  if (!playing()) return ''
  if (S.rows.length) return S.look === 'classic' ? t('pins')(...score(S.code, S.rows.at(-1))) : ''
  return S.draft.some(c => c !== null) ? '' : S.friend ? t('passed') : t('tap')(S.holes)
}

// ---- drawing. dress() puts on a look and a language, build() makes the board once per game, paint() touches only what changed.
// Both looks use the same page: .floor > .win + .plate, first the code and then the tries from the bottom up, and a footer
const note = $('.note')
const LOOKS = {
  house: {
    sky: '#ffbf47', piece: who, corner: CAT,
    frame: (top, rows) => `${top}<div class="cornice"></div><div class="wall">${rows}</div>${$('#trees').innerHTML}`,
    built() { $('main').append(note); $$('.top .room').forEach(r => r.insertAdjacentHTML('beforeend', CURTAIN)) },
  },
  classic: {
    sky: '#ffae12', piece: c => `<i class="ch c${c}"></i>`, corner: '<div class="lid"></div>',
    frame: (top, rows) => `<div class="board">${top}<div class="rows">${rows}<div class="clip"></div></div></div>`,
    built() { $('#new').before(note); mouldBoard() },
    footer: mouldFooter,
  },
}
const look = () => LOOKS[S.look]
const pins = ([b, w]) => `<span class="pins" style="--c:${Math.ceil(S.holes / 2)}" role="img" aria-label="${t('pins')(b, w)}">${blank().map((_, i) => `<i style="--i:${i}" class="${i < b ? 'b' : i < b + w ? 'w' : ''}"></i>`).join('')}</span>`
const checkButton = () => `<button class="btn go check">${t(S.phase === 'set' ? 'hide' : 'check')}</button>`

function dress() {
  document.documentElement.lang = S.lang === 'pt' ? 'pt-BR' : 'en'
  $('meta[name=theme-color]').content = look().sky
  for (const id in LOOKS) $(`#css-${id}`).media = id === S.look ? 'all' : 'not all'
  if (S.look === 'classic') photograph()
  $$('[data-t]').forEach(el => { el.innerHTML = t(el.dataset.t) })
  $$('[data-label]').forEach(el => { el.ariaLabel = t(el.dataset.label) })
  $('.cast').innerHTML = CAST.map((_, c) => look().piece(c)).join('')
  $$('.eg').forEach(el => { el.innerHTML = [...el.dataset.eg].map(c => `<span class="room" role="img" aria-label="${nameOf(c)}">${look().piece(+c)}</span>`).join('') + (el.dataset.pins ? `<span class="pins" style="--c:2" role="img" aria-label="${t('pins')(1, 2)}"><i class="b"></i><i class="w"></i><i class="w"></i><i></i></span>` : '') })
  build()
}
const floor = (cls, label, num) => `<section class="floor ${cls}" style="--z:${S.tries + 1 - num}" aria-label="${label}"><span class="num" aria-hidden="true">${num}</span>${blank().map((_, i) => `<button class="win" style="--i:${i}"><span class="room"></span></button>`).join('')}<div class="plate"></div></section>`
function build() {
  document.body.style = `--n:${S.holes};--t:${S.tries};--k:${S.colours};--pc:${Math.ceil(S.holes / 2)}`
  $('main').className = S.look
  $('main').innerHTML = look().frame(floor('top', t('code'), ''), Array.from({ length: S.tries }, (_, r) => floor('', t('row')(r + 1), r + 1)).join(''))
  delete $('footer').dataset.key
  paint()
  look().built()
}
const set = (el, key, html) => { if (el.dataset.key !== key) { el.dataset.key = key; el.innerHTML = html(); return true } }
function paint() {
  const live = S.phase === 'set' ? 0 : S.phase === 'play' ? S.rows.length + 1 : -1, house = S.look === 'house'
  const next = target(), had = document.activeElement !== document.body
  document.body.dataset.phase = S.phase
  document.body.style.setProperty('--at', S.rows.length - !playing())
  $('.sun').style.setProperty('--used', S.rows.length / S.tries)
  $$('.floor').forEach((f, k) => { // k 0 is the code, k 1.. are the tries
    const on = k === live, seen = k ? S.rows[k - 1] : playing() ? null : S.code
    const line = on ? S.draft : seen || blank()
    f.classList.toggle('now', on)
    f.classList.toggle('later', k > 0 && !on && !seen)
    f.classList.toggle('open', !k && (on || !playing()))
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
    $('.plate', f).ariaHidden = !(on && house) && !(k && seen)
    const plate = on && house ? 'check' : !k ? 'corner' : seen ? 'pins' : 'empty' // the house has its Check button on the floor in play
    set($('.plate', f), plate, () => plate === 'check' ? checkButton() : k ? pins(seen ? score(S.code, seen) : [0, 0]) : look().corner)
  })
  if (set($('footer'), !playing() ? S.phase : house ? 'tray' : 'tray ' + S.phase, () => playing()
    ? `<div class="tray" style="--cols:${S.colours === 4 ? 2 : 3}">${CAST.slice(0, S.colours).map((_, c) => `<button class="pick" style="--i:${c}" data-c="${c}" aria-label="${nameOf(c)}">${look().piece(c)}<b aria-hidden="true">${c + 1}</b></button>`).join('')}</div>${house ? '' : checkButton()}`
    : `<div class="end"><span>${result()}${S.phase === 'lost' ? `<span class="was" role="img" aria-label="${codeNames()}">${S.code.map(c => `<span>${look().piece(c)}</span>`).join('')}</span>` : ''}</span><button class="btn go again">${t('again')}</button></div>`)) look().footer?.()
  const btn = $('.check')
  if (btn) btn.disabled = next >= 0
  $$('.pick').forEach((p, c) => { p.ariaDisabled = taken(c) }) // not disabled: it would drop the keyboard's focus
  note.textContent = hint()
  const at = document.activeElement
  if (had && (at === document.body || at.disabled)) $('.now .next, .check, .again').focus({ preventScroll: true }) // the button it was on is gone
  try { localStorage.senha = JSON.stringify(S) } catch {}
}
function party() {
  const bits = Array.from({ length: 36 }, (_, i) => `<i style="left:${rand(100)}%;background:${CAST[i % 6].c[0]};--x:${rand(120) - 60}px;--a:${rand(1400) - 700}deg;animation-delay:${900 + rand(1400)}ms"></i>`).join('')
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
  if (b.matches('.pick')) put(+b.dataset.c)
  else if (b.matches('.win')) { const i = $$('.win', b.parentNode).indexOf(b); clear(i, i) }
  else if (b.matches('.check')) check()
  else if (b.matches('.again')) { if (performance.now() - ended > 900) start() } // it is still on its way in, and the board has it where Check was
  else if (b.id === 'how') $('#help').showModal()
  else if (b.id === 'new') openSetup()
})
document.addEventListener('keydown', e => {
  if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Enter' && e.repeat) return e.preventDefault()
  if (e.key >= '1' && e.key <= '6') { e.target.closest('#how, #new')?.blur(); put(e.key - 1) } // back on the board: Enter must mean Check again
  else if (e.key === 'Backspace' && playing()) {
    const last = S.draft.findLastIndex(c => c !== null)
    if (last >= 0) clear(last, -1)
  }
  else if (e.key === 'Enter' && playing() && !S.draft.includes(null) && !e.target.closest('#how, #new, .win')) {
    e.preventDefault()
    check()
  }
})
document.addEventListener('touchstart', () => {}, { passive: true }) // without a touch listener iPhones do not show buttons as pressed
let resized
addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(remould, 120) })
function remould() { moulded = {}; if (S.look === 'classic') { mouldBoard(); mouldFooter() } }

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
  start({ tries: +form.tries.value, colours: +form.colours.value, holes: +form.holes.value, repeats: form.repeats.checked, wants, friend: form.who.value === 'friend' })
  if (e.detail) document.activeElement.blur()
  else $('.now .next').focus({ preventScroll: true })
})

// now and then somebody blinks
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
  const all = $$('.house .eyes, .tray .eyes')
  all[rand(all.length)]?.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], 200)
}, 500)

// ---- start-up
const sound = s => { // a whole game: a real look and language, full rows, and only colours that exist
  const colour = c => Number.isInteger(c) && c >= 0 && c < s.colours, row = r => r.length === s.holes && r.every(colour)
  return Object.hasOwn(LOOKS, s.look) && Object.hasOwn(TEXT, s.lang) && ['set', 'play', 'won', 'lost'].includes(s.phase)
    && s.rows.every(row) && s.draft.length === s.holes && s.draft.every(c => c === null || colour(c)) && (s.phase === 'set' || row(s.code))
}
function resume() {
  let saved
  try { saved = localStorage.senha } catch {}
  if (!saved) return false
  const fresh = { ...S }
  try {
    const s = { ...S, ...JSON.parse(saved) }
    if (!sound(s)) throw Error('not a whole game')
    Object.assign(S, s)
    dress()
    return true
  } catch (e) { // the new game that follows takes its place, so keep a copy
    console.error('The saved game could not be opened. A copy is in localStorage as senha-broken.', e)
    try { localStorage['senha-broken'] = saved } catch {}
    Object.assign(S, fresh)
    return false
  }
}
if (!resume()) {
  start()
  dress()
}
