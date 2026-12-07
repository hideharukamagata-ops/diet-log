// public/icon.svg から、ホーム画面用の PNG アイコンを作る（アイコンを変えたときだけ手で実行する）。
// ライブラリを増やさないように、Windows に入っている Microsoft Edge で描いて保存する。
//   node scripts/make-icons.mjs [Edge の場所]
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const EDGE = process.argv[2] ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9360
const SIZES = [
  { file: 'apple-touch-icon.png', size: 180 }, // iPhone のホーム画面
  { file: 'pwa-192x192.png', size: 192 },
  { file: 'pwa-512x512.png', size: 512 },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8')
const svgUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const edge = spawn(
  EDGE,
  ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'icons-'))}`, 'about:blank'],
  { stdio: 'ignore' },
)

try {
  let wsUrl
  for (let i = 0; i < 50 && !wsUrl; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl
    } catch {
      // Edge の起動を待つ
    }
    if (!wsUrl) await sleep(200)
  }
  if (!wsUrl) throw new Error('Edge に接続できませんでした')

  const ws = new WebSocket(wsUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let nextId = 1
  const pending = new Map()
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data)
    if (pending.has(m.id)) {
      pending.get(m.id)(m)
      pending.delete(m.id)
    }
  })
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++
      pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)))
      ws.send(JSON.stringify({ id, method, params }))
    })

  for (const { file, size } of SIZES) {
    await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false })
    const html = `<html><body style="margin:0"><img src="${svgUrl}" width="${size}" height="${size}" style="display:block"></body></html>`
    await send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(html).toString('base64')}` })
    await sleep(500)
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: size, height: size, scale: 1 },
    })
    writeFileSync(new URL(`../public/${file}`, import.meta.url), Buffer.from(data, 'base64'))
    console.log(`作成: public/${file}（${size}×${size}）`)
  }
  ws.close()
} finally {
  edge.kill()
}
