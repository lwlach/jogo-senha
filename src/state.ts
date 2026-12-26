// The one live game, with the look and language it is played in. The only file that touches storage.

import { isWhole, type Game } from './game'
import { TEXT, type Lang, type LookName, type PerLook, type Texts } from './texts'

export interface State extends Game {
  look: LookName
  lang: Lang
}

const languages = Object.keys(TEXT) as Lang[]

export const S: State = {
  look: 'house',
  lang: languages.find(l => navigator.language.toLowerCase().startsWith(l)) ?? 'en',
  tries: 10,
  colours: 6,
  holes: 4,
  repeats: false,
  wants: false,
  friend: false,
  code: [],
  rows: [],
  draft: [],
  sel: -1,
  phase: 'play',
}

/** A text in the language being used and, where it depends on it, for the look being worn. */
export function t<K extends keyof Texts>(key: K) {
  const text = TEXT[S.lang][key]
  return ((text as Partial<PerLook<unknown>>)[S.look] ?? text) as Texts[K] extends PerLook<infer T> ? T : Texts[K]
}

export const nameOf = (colour: number) => t('names')[colour]

const KEY = 'senha'
const BROKEN = 'senha-broken'

export function save() {
  try {
    localStorage[KEY] = JSON.stringify(S)
  } catch {} // storage can be full or blocked; the game goes on without it
}

/** Takes up the saved game and draws it. Returns false when there is none, or none that works. */
export function resume(draw: () => void) {
  let saved: string | undefined
  try {
    saved = localStorage[KEY]
  } catch {}
  if (!saved) return false

  const fresh = { ...S }
  try {
    const s: State = { ...S, ...JSON.parse(saved) }
    if (!(Object.hasOwn(TEXT[S.lang].names, s.look) && Object.hasOwn(TEXT, s.lang) && isWhole(s))) throw Error('not a whole game')
    Object.assign(S, s)
    draw()
    return true
  } catch (error) {
    // the new game that follows takes its place, so keep a copy
    console.error(`The saved game could not be opened. A copy is in localStorage as ${BROKEN}.`, error)
    try {
      localStorage[BROKEN] = saved
    } catch {}
    Object.assign(S, fresh)
    return false
  }
}
