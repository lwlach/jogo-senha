// usage: node shot.mjs page.html 390x844 out.png ["js to run, may await"] [dark|light] [reduce]
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const [page, size, out, js = '', scheme = 'light', reduce = ''] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
const dir = mkdtempSync(join(tmpdir(), 'shot-'))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))
const die = setTimeout(() => { console.error('TIMEOUT'); chrome.kill('SIGKILL'); process.exit(1) }, 60000)
try {
  const pf = join(dir, 'DevToolsActivePort')
  while (!existsSync(pf) || !readFileSync(pf, 'utf8').includes('\n')) await sleep(50)
  const port = readFileSync(pf, 'utf8').split('\n')[0]
  let tab
  while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'))) await sleep(50)
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let id = 0; const wait = {}
  ws.onmessage = m => { const d = JSON.parse(m.data)
    if (d.id) return wait[d.id]?.(d)
    if (d.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR:', d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)
    if (d.method === 'Runtime.consoleAPICalled') console.log('console.' + d.params.type, ...d.params.args.map(a => a.value ?? a.description)) }
  const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })) })
  await send('Runtime.enable'); await send('Page.enable')
  const mobile = width < 768
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile })
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] })
  await send('Page.navigate', { url: pathToFileURL(resolve(page)).href })
  await send('Runtime.evaluate', { awaitPromise: true, expression: `new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r)).then(() => document.fonts.ready)` }); await sleep(500)
  if (js) { const r = await send('Runtime.evaluate', { expression: `(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));${js}})()`, awaitPromise: true, returnByValue: true, userGesture: true })
    console.log('result:', JSON.stringify(r.result?.exceptionDetails?.exception?.description ?? r.result?.result?.value)); await sleep(300) }
  const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(out, Buffer.from(s.result.data, 'base64'))
  ws.close()
} finally { clearTimeout(die); const gone = new Promise(r => chrome.on('exit', r)); chrome.kill(); await gone; try { rmSync(dir, { recursive: true, force: true }) } catch {} }
