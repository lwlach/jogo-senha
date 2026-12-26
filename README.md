# Senha

A code-breaking game for the browser, after the board game: find the hidden colours, guided by black and white pins. Two looks, English and Portuguese, no dependencies in the page.

Live at https://jogo-senha.fly.dev

## Working on it

```bash
npm install
npm run dev      # the game at http://localhost:5173, reloading as you edit
npm test         # types, build, then all tests on the built page. Needs Google Chrome
npm run deploy   # the same tests, then Fly.io
```

`vite build` puts everything back into one file, `dist/index.html`. That file is what the tests play and what goes online. Do not run `fly deploy` by hand: it would skip the tests.

## Where things are

| File | What it does | May import |
|---|---|---|
| `src/game.ts` | the rules, on one plain game object | nothing |
| `src/texts.ts` | every word, in both languages | nothing |
| `src/state.ts` | the live game, its look and language, saving and loading | `game`, `texts` |
| `src/dom.ts` | `$`, `$$`, `say()` | nothing |
| `src/looks/` | one script and one style sheet per look, behind the interface in `look.ts` | `dom` and types |
| `src/board.ts` | draws the game in the look being worn | all of the above |
| `src/setup.ts` | the Setup panel, starting a game | all of the above |
| `src/main.ts` | start-up, taps and keys | anything |

The first two know nothing about the page, which keeps the rules easy to test and to reuse. A tap goes one way: `main.ts` calls a rule in `game.ts`, which changes the game, then `paint()` draws what changed and saves.

## Adding a language

1. Add a block to `TEXT` in `src/texts.ts`. TypeScript names every text that is missing.
2. Add its radio button in `index.html`, next to EN and PT.

The tests play every language and every look in `src/texts.ts`, and complain when one has no button.

## Adding a look

1. Add its name to `LookName` in `src/texts.ts`, and the words TypeScript then asks for.
2. Write `src/looks/<name>.ts` (see `look.ts`) and `src/looks/<name>.css`. The style sheet also sets what the dialogs use: `--cream --lip --wine --wine2 --ink --red --red2 --teal --sign`.
3. Add it to `LOOKS` in `src/board.ts`.
4. In `index.html`, add `<style id="css-<name>" media="not all">` and its radio button, with `<span data-t="<name>">` as the label.
