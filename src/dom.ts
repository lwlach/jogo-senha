/** The first match. Typed as always there: write $('.x')?. where it may not be. */
export const $ = <E extends HTMLElement = HTMLElement>(selector: string, el: ParentNode = document) => el.querySelector(selector) as E

export const $$ = <E extends HTMLElement = HTMLElement>(selector: string, el: ParentNode = document) => [...el.querySelectorAll<E>(selector)]

/** Tells screen readers. */
export const say = (text: string) => { $('.sr[aria-live]').textContent = text }
