// The house look: every colour is a character, every try a floor, and the code hides behind the curtains on top.
// Light comes from the upper left. All artwork is drawn on a 100 unit square.

import { $, $$ } from '../dom'
import type { Look } from './look'

interface Character {
  /** Shade, light and highlight of the body: lit ellipse on shade colour, plus a highlight. */
  c: [light: string, shade: string, highlight: string]
  /** Outline of the body. */
  body: string
  /** What sticks out behind it: horns, ears, leaves. */
  back: string
  /** Eyes and mouth. .ok is the everyday mouth, .yay is for a won game, .boo for a lost one. */
  face: string
}

const ink = '#2b0f1e'

const line = (d: string, width = 4, colour = ink) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

const dot = (x: number, y: number, r: number, colour = ink, ry = r) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${colour}"/>`

const eye = (x: number, y: number, r: number, look = 0) =>
  dot(x, y, r, '#fff', r * 1.12) + dot(x + look, y + 1.5, r * .56) + dot(x + look - 2, y - 1, r * .18, '#fff')

/** Whatever is in here blinks. */
const eyes = (svg: string) => `<g class="eyes">${svg}</g>`

const mouth = (y: number, ok: string) => `<g class="ok">${ok}</g>
  <path class="yay" fill="${ink}" d="M35 ${y - 4}q15 5 30 0-1 17-15 17T35 ${y - 4}Z"/>
  <path class="boo" d="M39 ${y + 5}q11-10 22 0" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`

const CAST: Character[] = [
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

/** The bodies are drawn once and used by every copy of a character. */
const BODIES = CAST.map(({ c: [light, shade, highlight], body, back }, i) => `
  <clipPath id="k${i}"><path d="${body}"/></clipPath>
  <g id="b${i}">${back}<g clip-path="url(#k${i})">
    <path fill="${shade}" d="M0 0h100v110H0Z"/>
    <ellipse cx="38" cy="50" rx="46" ry="43" fill="${light}"/>
    <ellipse cx="29" cy="42" rx="9" ry="5" transform="rotate(-42 29 42)" fill="${highlight}"/>
  </g></g>`).join('')

const curtainHalf = (side: 'l' | 'r') => `<g class="${side}"><g${side === 'r' ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}>
  <path fill="${side === 'l' ? '#e8492e' : '#cf3a24'}" d="M0 0H51C51 26 24 34 24 53S44 80 42 100H0Z"/>
  <path fill="#a82a1c" d="M10 0h7C17 40 8 50 10 100H4C3 50 11 40 10 0ZM30 0h7C35 32 14 38 14 56S25 84 24 100H18C18 84 8 74 8 56S29 32 30 0Z"/>
</g></g>`

/** Every curtain shows the same pair of eyes, so it tells nothing. */
const CURTAIN = `<svg class="peek" viewBox="0 0 100 100" aria-hidden="true">${eyes(eye(39, 54, 9) + eye(61, 54, 9))}</svg>
  <svg class="curtain" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${curtainHalf('l')}${curtainHalf('r')}</svg>`

const CAT = `<svg class="cat" viewBox="0 0 60 60"><path fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" d="M44 55q16 0 12-13-3-9 1-14"/><path fill="${ink}" d="M14 60C12 44 17 36 17 32 9 28 8 18 11 5l9 7h10l9-7c3 13 2 23-6 27 8 6 15 16 13 28Z"/>${eyes(dot(19.5, 20, 3, '#ffd781') + dot(30.5, 20, 3, '#ffd781') + dot(20, 20.5, 1.2) + dot(31, 20.5, 1.2))}</svg>`

export const house: Look = {
  sky: '#ffbf47',
  piece: colour => `<svg class="ch" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><use href="#b${colour}"/>${CAST[colour].face}</svg>`,
  corner: CAT,
  frame: (code, tries) => `${code}<div class="cornice"></div><div class="wall">${tries}</div>${$('#trees').innerHTML}`,
  checkInRow: true,

  worn() {
    if (!$('#bodies')) document.body.insertAdjacentHTML('afterbegin', `<svg id="bodies" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${BODIES}</defs></svg>`)
  },
  built(note) {
    $('main').append(note)
    for (const room of $$('.top .room')) room.insertAdjacentHTML('beforeend', CURTAIN)
  },
}
