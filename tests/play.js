// Runs inside the page, started by browser.spec.ts, which sets LOOK, LANG and TEXT. Returns ALL OK or what went wrong
const S = senha.S, $ = s => document.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], bad = []
const ok = (c, m) => { if (!c) bad.push(m) }
const key = (k, o = {}) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }))
const setup = o => { $('#new').click(); for (const k in o) $(`#setup [name=${k}][value="${o[k]}"]`).click(); $('#setup .go').click() }
const pick = (...g) => g.forEach(c => $$('.pick')[c].click())

// first visit is a playable default game in the browser's language
ok(S.look === 'house' && S.lang === 'en', 'default look and language')
ok(S.tries === 10 && S.colours === 6 && S.holes === 4 && !S.repeats && !$('dialog[open]'), 'defaults')

// look and language change at once, in the middle of a game, and the game goes on
pick(4); const kept = JSON.stringify([S.code, S.draft, S.tries]), other = Object.keys(TEXT.en.names).find(l => l !== LOOK)
$('#new').click(); for (const v of [other, LOOK]) { $(`[name=look][value=${v}]`).click(); ok($('main').className === v && S.look === v && $$('.floor').length === 11 && $('.now .win .ch'), 'wears ' + v) }
$(`[name=lang][value=${LANG}]`).click(); ok(S.lang === LANG && $('#new').textContent === TEXT[LANG].setup && document.documentElement.lang === TEXT[LANG].locale, 'speaks ' + LANG)
$('#setup .x').click(); ok(JSON.stringify([S.code, S.draft, S.tries]) === kept, 'game lost by changing the look'); key('Backspace')
ok(Object.keys(TEXT).every(l => $(`[name=lang][value=${l}]`)) && Object.keys(TEXT.en.names).every(l => $(`[name=look][value=${l}]`)), 'a language or a look has no button')
ok(!$$('[data-t], .btn').some(e => !e.textContent || /undefined|=>/.test(e.textContent)), 'empty or broken text')

// fill, empty, select, check
pick(0, 1); ok(S.draft.join() === '0,1,,', 'fills in order')
$$('.now .win')[0].click(); ok(S.draft[0] === null, 'tap empties')
$$('.now .win')[3].click(); pick(5); ok(S.draft[3] === 5, 'tap selects')
ok($('.check').disabled, 'check disabled while not full')
key('Enter'); ok(S.rows.length === 0, 'enter ignored while not full')
pick(2, 3); ok(S.draft.join() === '2,1,3,5' && !$('.check').disabled, 'full')
$$('.now .win')[0].focus(); key('Enter'); ok(S.rows.length === 0, 'enter on a filled hole must not check')
key('Backspace'); ok(S.draft[3] === null, 'backspace'); key('6'); ok(S.draft[3] === 5 && document.activeElement.matches('.check'), 'digit, and the last one moves on to Check')
S.code = [2, 3, 1, 0]; key('Enter')
ok(S.rows.length === 1 && $('.floor:nth-child(1) .pins') && $$('.floor')[1].querySelector('.pins').ariaLabel === TEXT[LANG].pins(1, 2), 'enter checks, pins')
ok($('[aria-live]').textContent.includes(senha.t('pins')(1, 2)), 'live line')
ok(LOOK === 'house' || $$('.board, .lid, .tray, .check, header .btn').every(e => $$(':scope > canvas', e).length === 1), 'plastic is painted')
ok($$('.floor')[1].querySelectorAll('.pins .b').length === 1 && $$('.floor')[1].querySelectorAll('.pins .w').length === 2 && !$('.floor.later .ch'), 'pins and past tries look as they are')

// opening and closing the dialog leaves the game alone; saved state equals live state
const before = JSON.stringify(S)
$('#new').click(); $('#setup [name=tries][value="7"]').click(); $('#setup .x').click()
ok(!$('dialog[open]') && JSON.stringify(S) === before && localStorage.senha === before, 'cancel setup')

// Enter on a look or language only closes the panel; a digit takes the keyboard back to the board
$('#new').click(); $('[name=look]:checked').focus(); key('Enter'); ok(!$('dialog[open]') && JSON.stringify(S) === before, 'enter on a look starts a new game')
$('#new').focus(); key('1'); ok(document.activeElement.id !== 'new', 'focus stuck on Setup'); key('Backspace')

// forced repeats, and codes without repeats
$('#new').click(); ok(!$('[name=repeats]').checked, 'repeats off')
$('[name=colours][value="4"]').click(); $('[name=holes][value="5"]').click(); ok($('[name=repeats]').checked && $('[name=repeats]').disabled && $$('.cast .off').length === 2, 'forced')
$('[name=holes][value="4"]').click(); ok(!$('[name=repeats]').checked && !$('[name=repeats]').disabled, 'choice kept')
$('#setup .go').click(); ok(!S.repeats && S.colours === 4, 'started without repeats')
pick(0, 0, 1, 1); ok(S.draft.join() === '0,1,,' && $('.check').disabled && $$('.pick').map(p => p.ariaDisabled).join() === 'true,true,false,false', 'a try cannot repeat a colour when the code does not')
$('.pick').focus(); key('1'); ok(S.draft.join() === '0,1,,' && document.activeElement === $('.pick'), 'a used colour stays locked for the keyboard and keeps its focus')
$$('.now .win')[0].click(); ok($('.pick').ariaDisabled === 'false', 'a colour taken out is free again')

// friend, no repeats: a used colour is locked; hidden code is not in the page
setup({ who: 'friend' }); ok(S.phase === 'set' && $('.check').textContent === senha.t('hide'), 'set phase')
pick(2, 2); ok(S.draft.filter(c => c !== null).length === 1, 'friend cannot repeat')
pick(0, 1, 3); $('.check').click(); ok(S.phase === 'play' && S.code.join() === '2,0,1,3' && !$('.top .ch'), 'hidden')
ok($('.check').textContent === senha.t('check') && $('.note').textContent === senha.t('passed'), 'says it is time to play')
ok($$('.top .win').every(w => w.ariaLabel.endsWith(senha.t('hidden'))), 'cover says hidden')
const size = () => { const b = $('main').firstElementChild.getBoundingClientRect(); return [b.width, b.height].map(Math.round).join() }, was = size()
pick(2, 0, 1, 3); $('.check').click(); if (LOOK === 'classic') ok(size() === was, 'board changes size at the end: ' + was + ' ' + size()); ok(S.phase === 'won' && $$('.top .ch').length === 4, 'won'); ok($('.again'), 'again')
key('Enter', { repeat: true }); ok(S.phase === 'won', 'held enter does not restart')

// Play again ignores a tap until it has appeared
$('.again').click(); ok(S.phase === 'won', 'invisible Play again'); await sleep(1500); ok($('.party') && $$('.top .curtain > g, .top .lid').every(e => getComputedStyle(e).transform !== 'none') && !$('.wall .curtain'), 'the code comes out, with confetti'); $('.again').click(); ok(S.phase === 'set', 'Play again')

// a near miss inside a dialog keeps it open, the backdrop closes it
$('#new').click(); const d = $('#setup'), r = d.getBoundingClientRect(), at = (x, y) => d.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail: 1 }))
at(r.left + 4, r.top + 200); ok(d.open, 'padding closes dialog'); at(r.left - 4, r.top + 200); ok(!d.open, 'backdrop does not close dialog')

// repeats can be turned on, and off survives a game where they were forced on
$('#new').click(); $('[name=repeats]').click(); $('#setup .go').click(); ok(S.repeats, 'repeats on')
pick(0, 0, 1, 1); ok(S.draft.join() === '0,0,1,1', 'a try may repeat a colour when the code may')
setup({ who: 'computer', colours: 6, holes: 4 }); $('#new').click(); if ($('[name=repeats]').checked) $('[name=repeats]').click(); $('#setup .x').click()
$('#new').click(); if ($('[name=repeats]').checked) $('[name=repeats]').click(); $('[name=colours][value="4"]').click(); $('[name=holes][value="5"]').click(); $('#setup .go').click(); ok(S.repeats, 'forced on')
setup({ colours: 6, holes: 4 }); ok(!S.repeats, 'repeats choice forgotten')

// after a tap, focus does not stay on a button, so Enter means Check; with the keyboard it moves on and is never lost
$('#new').focus(); $('#new').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); $('#setup .go').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
ok(document.activeElement === document.body, 'focus stuck on New game after a tap')
S.code = [0, 1, 2, 3]; pick(3, 2, 1, 0); $('.check').focus(); key('Enter'); ok(S.rows.length === 1 && document.activeElement.matches('.now .next'), 'focus lost after Check')

// lose
setup({ who: 'computer', tries: 6 }); S.code = [0, 1, 2, 3]
const inPlay = size(); for (let i = 0; i < 6; i++) { pick(3, 2, 1, 0); $('.check').click() }
if (LOOK === 'classic') ok(size() === inPlay, 'board changes size on a loss: ' + inPlay + ' ' + size())
ok(S.phase === 'lost' && $$('.top .ch').length === 4, 'lost')
const wasNames = [0, 1, 2, 3].map(c => senha.t('names')[c]).join(', ')
ok($$('.was .ch').length === 4 && $('.was').ariaLabel === wasNames && $('[aria-live]').textContent.endsWith(wasNames), 'the code is shown and spoken next to the result')
{ const e = $('.end').getBoundingClientRect(), box = LOOK === 'house' ? e : $('.end > span').getBoundingClientRect(); ok($$('.was > span').every(s => { const b = s.getBoundingClientRect(); return b.width >= 16 && b.left >= box.left && b.right <= box.right && b.top >= box.top && b.bottom <= box.bottom }), 'the revealed code does not fit') }

// no text spills out of its button, and the dialogs fit without scrolling on a tall enough screen
const spills = id => $$('.btn, .seg span, .end > span').forEach(e => { if (e.offsetWidth && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) bad.push(id + ' text spills: ' + e.textContent) })
spills('end'); for (const id of ['#new', '#how']) { $(id).click(); const d = $('dialog[open]'); spills(id); if (innerHeight >= 640 && d.scrollHeight > d.clientHeight) bad.push(id + ' dialog scrolls'); d.close() }

// every setup: all inside the screen, targets big enough, nothing overlapping
for (const tries of [6, 9, 12]) for (const holes of [4, 5, 6]) for (const colours of [4, 5, 6]) {
  setup({ tries, colours, holes }); S.code = Array(holes).fill(9); pick(...Array.from({ length: holes }, (_, i) => i % colours)); $('.check').click(); const id = `${tries}/${colours}/${holes} `
  const box = e => e.getBoundingClientRect()
  $$('.floor, .pick, .check, header .btn').forEach(e => { const b = box(e); if (b.left < -.5 || b.top < -.5 || b.right > innerWidth + .5 || b.bottom > innerHeight + .5) bad.push(id + 'outside ' + e.className) })
  $$('.pick, .check, header .btn').forEach(e => { const b = box(e); if (b.width < 44 || b.height < 44) bad.push(`${id}small ${e.className} ${b.width | 0}x${b.height | 0}`) })
  const c = box($$('.floor')[1].querySelector('.ch')); if (c.width < 16 || c.height < 16) bad.push(`${id}past guess ${c.width | 0}x${c.height | 0}`)
  for (const w of $$('.now .win')) { const b = box(w), x = b.left + b.width / 2, y = b.top + b.height / 2; for (const [dx, dy] of [[19, 0], [-19, 0], [0, 19], [0, -19]]) if (document.elementFromPoint(x + dx, y + dy)?.closest('button') !== w) bad.push(`${id}hole hard to hit ${b.width | 0}x${b.height | 0}`) }
  spills(id)
  const pinBoxes = $$('.floor:not(.top) .pins').map(p => $$('i', p).map(box)).filter(p => p[0].width)
  const cut = (a, b) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5
  if (pinBoxes.some((p, i) => pinBoxes[i + 1]?.some(b => p.some(a => cut(a, b))))) bad.push(id + 'pins of two tries overlap')
  for (const h of $$('header .btn')) for (const e of $$('.win, .pick, header .btn')) { const a = box(h), b = box(e); if (h !== e && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push(id + h.id + ' covers ' + e.ariaLabel) }
  for (const f of $$('.floor')) for (const p of $$('.pick')) { const a = box(f), b = box(p); if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(id + 'floor under the tray') }
  if (document.documentElement.scrollWidth > innerWidth || document.body.scrollHeight > innerHeight) bad.push(id + 'scrolls')
}
return bad.length ? [...new Set(bad)] : 'ALL OK'
