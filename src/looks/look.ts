/**
 * What a look must provide. Every look dresses the same page: .floor elements, first the code and then the tries from
 * the bottom up, each with one .win per hole and a .plate at its end. A look never reads the game, only the page.
 */
export interface Look {
  /** Colour of the browser's bar. */
  sky: string
  /** HTML of one piece, with class "ch". */
  piece(colour: number): string
  /** HTML at the end of the code's floor. */
  corner: string
  /** Builds the board's HTML around its floors. */
  frame(code: string, tries: string): string
  /** The Check button sits on the row in play instead of under the tray. */
  checkInRow?: boolean
  /** The note repeats the pins of the last try. */
  pinsInNote?: boolean

  /** The look has just been put on. */
  worn?(): void
  /** A new board is on the page. The look also decides where the note goes. */
  built(note: HTMLElement): void
  /** The tray, or the result that takes its place, is new. */
  footer?(): void

  // These two reach every look, also the ones not being worn, so that none keeps something outdated.
  /** The window changed size. */
  resized?(worn: boolean): void
  /** The font of the sign arrived. */
  signReady?(worn: boolean): void
}
