// Every word the player sees or hears. TypeScript names what is missing when a language or a look is added.

export type LookName = 'house' | 'classic'

/** For words that depend on the look being worn. */
export type PerLook<T> = Record<LookName, T>

/** A look also names its own button in Setup, under its own name. */
export interface Texts extends PerLook<string> {
  /** For the page's lang attribute. */
  locale: string

  setup: string
  how: string
  close: string
  look: string
  lang: string
  colours: string
  holes: string
  tries: string
  repeats: string
  forced: string
  who: string
  computer: string
  friend: string
  start: string

  /** How to play. These may contain <b>. */
  find: PerLook<string>
  attempt: string
  black: string
  white: string
  never: string
  got: string

  check: string
  hide: string
  again: string
  won: (tries: number) => string
  /** Followed by the code. */
  lost: string
  tap: PerLook<(holes: number) => string>
  pick: PerLook<string>
  passed: string

  /** One name per colour, in the order of the pieces. */
  names: PerLook<string[]>
  empty: string
  hidden: string
  pins: (black: number, white: number) => string
  code: string
  row: (n: number) => string
  hole: (n: number) => string
}

const en: Texts = {
  locale: 'en',

  setup: 'Setup',
  how: 'How to play',
  close: 'Close',
  look: 'Look',
  house: 'House',
  classic: 'Classic',
  lang: 'Language',
  colours: 'Colours',
  holes: 'Positions',
  tries: 'Tries',
  repeats: 'Repeated colours',
  forced: 'Always on: more positions than colours',
  who: 'Who hides the code',
  computer: 'Computer hides the code',
  friend: 'Friend sets the code',
  start: 'New game',

  find: {
    house: 'Find who hides behind the curtains, in the right order. Say the code is',
    classic: 'Find the hidden colours, in the right order. Say the code is',
  },
  attempt: 'and you try',
  black: '<b>Black pin:</b> right colour, right place. Here, red, in the first position.',
  white: '<b>White pin:</b> right colour, wrong place. Here, yellow and blue.',
  never: 'Pins never say which position they mean. No colour repeats, in the code or in your tries, unless you turn that on in Setup.',
  got: 'Got it',

  check: 'Check',
  hide: 'Hide',
  again: 'Play again',
  won: n => n === 1 ? 'Found in 1 try' : `Found in ${n} tries`,
  lost: 'Not this time. The\u00a0code\u00a0was',
  tap: {
    house: n => `Who hides behind the curtains? Tap ${['four', 'five', 'six'][n - 4]} characters`,
    classic: () => 'Tap a colour',
  },
  pick: {
    house: 'Friend’s turn: pick who hides, then tap Hide. No peeking!',
    classic: 'Friend, pick the code. No peeking!',
  },
  passed: 'Hidden. Pass it over',

  names: {
    house: ['red', 'blue', 'yellow', 'green', 'pink', 'white'],
    classic: ['red', 'blue', 'yellow', 'green', 'pink', 'brown'],
  },
  empty: 'empty',
  hidden: 'hidden',
  pins: (b, w) => `${b} black, ${w} white`,
  code: 'Hidden code',
  row: n => `Row ${n}`,
  hole: n => `position ${n}`,
}

const pt: Texts = {
  locale: 'pt-BR',

  setup: 'Ajustes',
  how: 'Como jogar',
  close: 'Fechar',
  look: 'Visual',
  house: 'Prédio',
  classic: 'Clássico',
  lang: 'Idioma',
  colours: 'Cores',
  holes: 'Posições',
  tries: 'Tentativas',
  repeats: 'Cores repetidas',
  forced: 'Sempre ligado: mais posições que cores',
  who: 'Quem esconde a senha',
  computer: 'Computador esconde a senha',
  friend: 'Amigo escolhe a senha',
  start: 'Novo jogo',

  find: {
    house: 'Descubra quem está atrás das cortinas, na ordem certa. Digamos que a senha seja',
    classic: 'Descubra as cores escondidas, na ordem certa. Digamos que a senha seja',
  },
  attempt: 'e você tente',
  black: '<b>Pino preto:</b> cor certa, posição certa. Aqui, o vermelho, na primeira posição.',
  white: '<b>Pino branco:</b> cor certa, posição errada. Aqui, o amarelo e o azul.',
  never: 'Os pinos nunca dizem a que posição se referem. Nenhuma cor se repete, nem na senha nem nas tentativas, a não ser que você ligue isso nos Ajustes.',
  got: 'Entendi',

  check: 'Testar',
  hide: 'Pronto',
  again: 'Jogar de novo',
  won: n => n === 1 ? 'Senha descoberta em 1 tentativa' : `Senha descoberta em ${n} tentativas`,
  lost: 'Não foi dessa vez. A\u00a0senha\u00a0era',
  tap: {
    house: n => `Quem está atrás das cortinas? Toque em ${['quatro', 'cinco', 'seis'][n - 4]} personagens`,
    classic: () => 'Toque em uma cor',
  },
  pick: {
    house: 'Vez do amigo: escolha quem se esconde e toque em Pronto. Sem espiar!',
    classic: 'Amigo, escolha a senha. Sem espiar!',
  },
  passed: 'Senha escondida. Passe a vez',

  names: {
    house: ['vermelho', 'azul', 'amarelo', 'verde', 'rosa', 'branco'],
    classic: ['vermelho', 'azul', 'amarelo', 'verde', 'rosa', 'marrom'],
  },
  empty: 'vazia',
  hidden: 'escondida',
  pins: (b, w) => `${b} ${b === 1 ? 'preto' : 'pretos'}, ${w} ${w === 1 ? 'branco' : 'brancos'}`,
  code: 'Senha escondida',
  row: n => `Linha ${n}`,
  hole: n => `posição ${n}`,
}

export const TEXT = { en, pt }
export type Lang = keyof typeof TEXT
