// Glossy plastic, painted by the page itself: a height map goes in, a lit picture comes out.
// It runs once per game, look or window size, never per frame.

import { $, $$ } from '../dom'

export type RGB = [number, number, number]

/** What is being moulded: per pixel its height, colour, coverage, and whether it is too deep to glint. */
interface Mould {
  w: number
  h: number
  height: Float32Array
  rgb: Float32Array
  cover: Float32Array
  dull: Float32Array
}

/** A rounded box. A circle is a box with r = w / 2. */
export interface Box { x: number; y: number; w: number; h: number; r: number }

const blank = (w: number, h: number): Mould => ({
  w,
  h,
  height: new Float32Array(w * h),
  rgb: new Float32Array(w * h * 3),
  cover: new Float32Array(w * h),
  dull: new Float32Array(w * h),
})

function canvasOf(w: number, h: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  return { canvas, paint: canvas.getContext('2d')! }
}

/** Raises (or sinks) a rounded box with a quarter-round edge. */
export function press(m: Mould, { x, y, w, h, r }: Box, lift: number, bevel: number, rgb?: RGB) {
  r = Math.min(r, w / 2, h / 2)
  const right = Math.min(m.w, x + w), bottom = Math.min(m.h, y + h)
  for (let py = Math.max(0, Math.floor(y)); py < bottom; py++) {
    for (let px = Math.max(0, Math.floor(x)); px < right; px++) {
      const qx = Math.abs(px + .5 - x - w / 2) - w / 2 + r
      const qy = Math.abs(py + .5 - y - h / 2) - h / 2 + r
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0)
      const inside = r - Math.sqrt(ox * ox + oy * oy) - Math.min(Math.max(qx, qy), 0) + .5
      if (inside <= 0) continue
      const i = py * m.w + px, t = Math.min(1, inside / bevel), cover = Math.min(1, inside)
      m.height[i] += lift * Math.sqrt(t * (2 - t))
      m.cover[i] = Math.max(m.cover[i], cover)
      if (lift < 0) m.dull[i] = Math.max(m.dull[i], cover) // light does not glint inside a hole
      if (rgb) for (let k = 0; k < 3; k++) m.rgb[i * 3 + k] += (rgb[k] - m.rgb[i * 3 + k]) * cover
    }
  }
}

/** Raises whatever `draw` paints. The mask is softened so its edges look moulded. */
export function emboss(m: Mould, draw: (c: CanvasRenderingContext2D) => void, lift: number, soft: number, rgb: RGB) {
  const { paint } = canvasOf(m.w, m.h)
  draw(paint)
  const drawn = paint.getImageData(0, 0, m.w, m.h).data
  let mask = Float32Array.from(m.cover, (_, i) => drawn[i * 4 + 3] / 255)
  mask.forEach((v, i) => { for (let k = 0; k < 3; k++) m.rgb[i * 3 + k] += (rgb[k] - m.rgb[i * 3 + k]) * v })
  for (const step of [1, m.w, 1, m.w]) mask = blur(mask, step, soft)
  mask.forEach((v, i) => { m.height[i] += lift * v })
}

/** A box blur along one direction, with a running sum so its cost does not grow with `soft`. */
function blur(a: Float32Array, step: number, soft: number) {
  const b = new Float32Array(a.length), reach = soft * step
  for (let first = 0; first < step; first++) {
    let sum = 0
    for (let i = first - reach; i < a.length; i += step) {
      if (i + reach < a.length) sum += a[i + reach]
      if (i - reach - step >= 0) sum -= a[i - reach - step]
      if (i >= 0) b[i] = sum / (2 * soft + 1)
    }
  }
  return b
}

/** Goes smoothly from 0 at a to 1 at b. With a > b it falls instead of rising. */
function smooth(a: number, b: number, x: number) {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

/** How sunny a point of the page is: the same 120deg window bars as the body's background in classic.css. */
function sunlight() {
  const W = innerWidth, H = innerHeight // read once, not per pixel: these getters are slow
  return (x: number, y: number) => {
    const t = ((x - W / 2) * .866 + (y - H / 2) * .5) / (W * .866 + H * .5) + .5
    return 1 - .15 * (smooth(.185, .17, t) + smooth(.4, .415, t) * smooth(.46, .445, t) + smooth(.69, .705, t))
  }
}

/** One key light from the top left with a softbox reflection, one warm bounce from the table at the bottom right. */
function shoot(m: Mould, reach: number, ground: number, sunny: (x: number, y: number) => number) {
  const { w, h, height, rgb, cover, dull } = m
  const image = new ImageData(w, h), out = image.data, step = reach / 10
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      // the slope, and from it the direction this point faces
      const gx = (height[x < w - 1 ? i + 1 : i] - height[x ? i - 1 : i]) / 2
      const gy = (height[y < h - 1 ? i + w : i] - height[y ? i - w : i]) / 2
      const nz = 1 / Math.sqrt(1 + gx * gx + gy * gy), nx = -gx * nz, ny = -gy * nz
      // anything higher towards the light casts a shadow
      let block = 0
      for (let k = 1; k <= 10; k++) {
        const sx = Math.round(x - k * step * .6), sy = Math.round(y - k * step * .8)
        if (sx < 0 || sy < 0) break
        block = Math.max(block, height[sy * w + sx] - height[i] - k * step * .75)
      }
      const shadow = Math.min(1, block / (reach * .22))
      const lit = .4 + .6 * Math.max(0, (-.42 * nx - .56 * ny + .72 * nz) / .72) * (1 - .8 * shadow)
      const toward = -2 * nz * (.6 * nx + .8 * ny), across = 2 * nz * (.8 * nx - .6 * ny)
      const glint = smooth(.42, .5, toward) * smooth(.93, .85, toward) * smooth(.5, .4, Math.abs(across)) * (1 - shadow) * (1 - dull[i])
      const bounce = smooth(.35, 1, -toward) * .34
      const day = sunny(x, y) * (1.06 - .2 * (x / w + y / h) / 2) // light falls off across the piece
      for (let k = 0; k < 3; k++) {
        const c = rgb[i * 3 + k] / 255
        const v = c * c * lit * (1 - (1 - day) * [.55, 1, 1.5][k]) + glint * .8 + bounce * [1, .5, .12][k] * (.25 + c)
        out[i * 4 + k] = 255 * Math.sqrt(Math.min(1, v)) * cover[i] + [96, 34, 0][k] * (1 - cover[i])
      }
      out[i * 4 + 3] = 255 * Math.max(cover[i], ground * shadow)
    }
  }
  return image
}

/** Finds the box of an element inside the one being moulded, in canvas pixels, grown on every side by `grow`. */
export type Find = (el: Element, grow?: number) => Box

/** The plastic already painted, by element. A piece that has not changed keeps it for the next game. */
let painted: Record<string, { key: string; canvas: HTMLCanvasElement }> = {}

/** Forgets the plastic of one element, or of all. */
export function forget(name?: string) {
  if (name) delete painted[name]
  else painted = {}
}

/** Gives an element a moulded body. `details` adds to it, with `s` canvas pixels to a page pixel. */
export function mould(el: HTMLElement, rgb: RGB, details?: (m: Mould, s: number, find: Find) => void) {
  const width = el.offsetWidth, height = el.offsetHeight // these ignore the open lid's rotation
  const { left, top } = el.getBoundingClientRect()
  if (!width) return // hidden page: resizing paints it later

  const name = el.id || el.className
  const pieces = [$$('.floor').length, $$('.win').length, $$('.pick', el).length]
  const key = [width, height, left, top, devicePixelRatio, ...pieces].join()
  const kept = painted[name]
  if (kept?.key === key) {
    if (el.firstChild !== kept.canvas) el.prepend(kept.canvas)
    return
  }

  const budget = innerWidth < 900 ? 1.2e6 : 2.6e6 // pixels: a phone paints about a million
  const s = Math.min(Math.max(2, devicePixelRatio), Math.sqrt(budget / (width * height)))
  const { canvas, paint } = canvasOf(Math.round(width * s), Math.round(height * s))
  $(':scope > canvas', el)?.remove()
  el.prepend(canvas)
  painted[name] = { key, canvas }

  const m = blank(canvas.width, canvas.height)
  press(m, { x: 0, y: 0, w: m.w, h: m.h, r: parseFloat(getComputedStyle(el).borderRadius) * s }, 7 * s, 8 * s, rgb)
  details?.(m, s, (inner, grow = 0) => {
    const b = inner.getBoundingClientRect()
    return { x: (b.left - left - grow) * s, y: (b.top - top - grow) * s, w: (b.width + 2 * grow) * s, h: (b.height + 2 * grow) * s, r: 1e9 }
  })
  const sunny = sunlight()
  paint.putImageData(shoot(m, 16 * s, 0, (x, y) => sunny(left + x / s, top + y / s)), 0, 0)
}

/** A picture of one round peg, with a symbol raised on its head or without, as a CSS url(). */
export function photo(rgb: RGB, symbol?: { path: string; rgb: RGB }) {
  const n = 216, R = n / 3 * .985 // the peg fills two thirds, the rest is for its shadow
  const m = blank(n, n)
  press(m, { x: n / 2 - R, y: n / 2 - R, w: 2 * R, h: 2 * R, r: R }, symbol ? R * .5 : R * .85, symbol ? R * .42 : R, rgb)
  if (symbol) emboss(m, c => {
    const k = R / 24 * 1.3 // symbols are drawn on a 24 unit square
    c.translate(n / 2 - 12 * k, n / 2 - 12 * k)
    c.scale(k, k)
    c.lineWidth = 1.5
    c.lineJoin = 'round'
    const shape = new Path2D(symbol.path)
    c.fill(shape)
    c.stroke(shape)
  }, R * .09, 2, symbol.rgb)
  const { canvas, paint } = canvasOf(n, n)
  paint.putImageData(shoot(m, R * .75, .5, () => 1), 0, 0)
  return `url(${canvas.toDataURL()})`
}
