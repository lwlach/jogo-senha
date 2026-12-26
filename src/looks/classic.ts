// The classic look: a moulded plastic board on a sunny table. classic.css lays it out, plastic.ts paints it.

import { $, $$ } from '../dom'
import type { Look } from './look'
import { emboss, forget, mould, photo, press, type Box, type RGB } from './plastic'

const IVORY: RGB = [255, 241, 216]
const TOMATO: RGB = [236, 62, 28]
const DARK: RGB = [92, 44, 22]

// The same order as the characters of the house. Only the last differs: a white peg would be lost on ivory
const PEGS: { rgb: RGB; symbol: { path: string; rgb: RGB } }[] = [
  { rgb: [226, 20, 36], symbol: { rgb: [255, 214, 206], path: 'M12 20.5C2 13.500 2.500 5 7.700 5 10.300 5 12 7 12 8.500 12 7 13.700 5 16.300 5 21.500 5 22 13.500 12 20.500Z' } },
  { rgb: [14, 108, 236], symbol: { rgb: [206, 230, 255], path: 'M5 5h14v14H5Z' } },
  { rgb: [255, 200, 0], symbol: { rgb: [196, 88, 0], path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 3.600a5.400 5.400 0 1 1 0 10.800 5.400 5.400 0 0 1 0-10.800Z' } },
  { rgb: [10, 158, 74], symbol: { rgb: [206, 250, 214], path: 'M12 4 21 19.500H3Z' } },
  { rgb: [255, 98, 160], symbol: { rgb: [255, 240, 246], path: 'M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9Z' } },
  { rgb: [104, 48, 24], symbol: { rgb: [255, 206, 140], path: 'M9.200 4h5.600v5.200H20v5.600h-5.200V20H9.200v-5.200H4V9.200h5.200Z' } },
]

/** Pegs and pins are photographed once, the first time the board comes out, and reused as background images. */
let photographed = false
function photograph() {
  if (photographed) return
  const pegs = PEGS.map(({ rgb, symbol }, i) => `.c${i}{background-image:${photo(rgb, symbol)}}`)
  const black = `.pins .b::before{background-image:${photo([34, 26, 26])}}`
  const white = `.pins .w::before{background-image:${photo([246, 243, 238])}}`
  $('#css-classic').append([...pegs, black, white].join(''))
  photographed = true
}

const circle = (b: Box, size: number): Box => ({ x: b.x + (b.w - size) / 2, y: b.y + (b.h - size) / 2, w: size, h: size, r: size / 2 })

function mouldBoard() {
  mould($('.board'), IVORY, (m, s, find) => {
    press(m, { ...find($('.top .plate'), -3), r: 14 * s }, -6 * s, 5 * s, [244, 204, 140]) // the well under the cover

    // the panel behind the pins, from the first try to the last
    const pins = $$('.rows .pins').map(e => find(e)), a = pins[0], z = pins[pins.length - 1]
    const x = Math.min(a.x, z.x), y = Math.min(a.y, z.y)
    const panel = { x, y, w: Math.max(a.x + a.w, z.x + z.w) - x, h: Math.max(a.y + a.h, z.y + z.h) - y, r: Math.min(a.w, a.h) * .22 }
    press(m, panel, -3 * s, 3 * s, TOMATO)

    for (const e of $$('.rows .floor + .floor')) { // a groove between two tries
      const b = find(e, -3), g = 2.4 * s
      const groove = b.h > b.w ? { ...b, x: b.x - g * 1.5, w: g } : { ...b, y: b.y + b.h + g / 2, h: g }
      press(m, groove, -1.6 * s, g / 2)
    }
    for (const e of $$('.board .win')) {
      const b = find(e), c = Math.min(b.w, b.h)
      press(m, circle(b, c * .8), -c * .07, c * .3)
      press(m, circle(b, c * .36), -c * .3, c * .1, DARK)
    }
    for (const e of $$('.rows .pins i')) {
      const b = find(e)
      press(m, circle(b, b.w * .5), -b.w * .24, b.w * .25, [90, 14, 4])
    }
  })
  for (const button of $$('header .btn')) mould(button, IVORY)
  mouldLid()
}

function mouldLid() {
  mould($('.lid'), TOMATO, m => {
    const short = Math.min(m.w, m.h)
    emboss(m, c => {
      c.translate(m.w / 2, m.h / 2)
      if (m.h > m.w) c.rotate(-Math.PI / 2)
      c.font = `${short * .72}px Caprasimo, "Cooper Black", Georgia, serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('Senha', 0, short * .02)
    }, short * .042, Math.round(short * .026), [255, 214, 120])
  })
}

function mouldFooter() {
  const tray = $('.tray')
  if (tray) mould(tray, IVORY, (m, s, find) => {
    for (const e of $$('.pick')) {
      const b = find(e)
      press(m, circle(b, Math.min(b.w, b.h) * .95), -5 * s, 7 * s)
    }
  })
  else mould($('.end > span'), IVORY)
  mould($('.check, .again'), TOMATO)
}

export const classic: Look = {
  sky: '#ffae12',
  piece: colour => `<i class="ch c${colour}"></i>`,
  corner: '<div class="lid"></div>',
  frame: (code, tries) => `<div class="board">${code}<div class="rows">${tries}<div class="clip"></div></div></div>`,
  pinsInNote: true,

  worn: photograph,
  built(note) {
    $('#new').before(note)
    mouldBoard()
  },
  footer: mouldFooter,

  resized(worn) {
    forget()
    if (worn) {
      mouldBoard()
      mouldFooter()
    }
  },
  signReady(worn) {
    forget('lid') // the only place where the font is painted
    if (worn) mouldBoard()
  },
}
