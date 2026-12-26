// The rules of Senha. This file knows nothing about the page, so it can be tested and reused anywhere.
// A colour is a number from 0 up. A game is one plain object, changed in place.

export interface Setup {
  tries: number
  /** How many different colours are in play. */
  colours: number
  /** Length of the code. */
  holes: number
  /** Whether a colour may be used twice, in the code and in every try. */
  repeats: boolean
  /** The player's own choice of repeats, kept while more holes than colours force them on. */
  wants: boolean
  /** A friend sets the code instead of the computer. */
  friend: boolean
}

export interface Game extends Setup {
  code: number[]
  rows: number[][]
  /** The row being filled. null is an empty hole. */
  draft: (number | null)[]
  /** The empty hole the player chose for the next colour, or -1. */
  sel: number
  /** 'set' is while a friend picks the code. */
  phase: 'set' | 'play' | 'won' | 'lost'
}

export type Pins = [black: number, white: number]

/** Black: right colour, right place. White: right colour, wrong place. */
export function score(code: number[], guess: number[]): Pins {
  const count = (row: number[], colour: number) => row.filter(c => c === colour).length
  const black = code.filter((c, i) => c === guess[i]).length
  const both = [...new Set(code)].reduce((sum, c) => sum + Math.min(count(code, c), count(guess, c)), 0)
  return [black, both - black]
}

export const emptyRow = (g: Setup): null[] => Array(g.holes).fill(null)

/** Starts a new game in the same object, with the same setup unless told otherwise. */
export function start(g: Game, setup: Partial<Setup> = {}) {
  Object.assign(g, setup)
  g.code = g.friend ? [] : randomCode(g)
  g.rows = []
  g.draft = emptyRow(g)
  g.sel = -1
  g.phase = g.friend ? 'set' : 'play'
}

function randomCode({ colours, holes, repeats }: Setup) {
  const random = (n: number) => Math.floor(Math.random() * n)
  const left = Array.from({ length: colours }, (_, c) => c)
  return Array.from({ length: holes }, () => repeats ? random(colours) : left.splice(random(left.length), 1)[0])
}

export const playing = (g: Game) => g.phase === 'play' || g.phase === 'set'

/** The hole the next colour goes into, or -1 when the row is full. */
export const target = (g: Game) => g.draft[g.sel] === null ? g.sel : g.draft.indexOf(null)

/** Without repeats, a colour can be in the row only once: in the friend's code and in every try. */
export const taken = (g: Game, colour: number) => !g.repeats && g.draft.includes(colour)

/** Puts a colour in the row. Returns the hole it went into, or -1 if it cannot go anywhere. */
export function put(g: Game, colour: number) {
  const hole = target(g)
  if (!playing(g) || hole < 0 || colour >= g.colours || taken(g, colour)) return -1
  g.draft[hole] = colour
  g.sel = -1
  return hole
}

/** Empties a hole. The next colour goes there if it is also chosen. Returns whether there was a colour in it. */
export function clear(g: Game, hole: number, choose: boolean) {
  const had = g.draft[hole] !== null
  g.draft[hole] = null
  g.sel = choose ? hole : -1
  return had
}

/** Ends the row: hides the friend's code, or scores the try. Returns null while the row is not full. */
export function check(g: Game): 'hidden' | Pins | null {
  const row = g.draft.filter(c => c !== null)
  if (!playing(g) || row.length < g.holes) return null
  g.draft = emptyRow(g)
  if (g.phase === 'set') {
    g.code = row
    g.phase = 'play'
    return 'hidden'
  }
  g.rows.push(row)
  const pins = score(g.code, row)
  if (pins[0] === g.holes) g.phase = 'won'
  else if (g.rows.length === g.tries) g.phase = 'lost'
  return pins
}

/** Whether something read from storage is a whole game: full rows, and only colours that exist. May throw on nonsense. */
export function isWhole(g: Game) {
  const real = (c: unknown) => Number.isInteger(c) && (c as number) >= 0 && (c as number) < g.colours
  const full = (row: number[]) => row.length === g.holes && row.every(real)
  return ['set', 'play', 'won', 'lost'].includes(g.phase)
    && g.rows.every(full)
    && g.draft.length === g.holes && g.draft.every(c => c === null || real(c))
    && (g.phase === 'set' || full(g.code))
}
