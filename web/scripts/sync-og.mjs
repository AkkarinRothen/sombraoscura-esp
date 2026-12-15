import fs from 'node:fs'
import path from 'node:path'
import { applyOg, buildOg } from './ogMeta.mjs'

const SHEET_ID = '1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA'
const DIST_HTML = path.resolve(process.cwd(), 'dist', 'index.html')

async function run() {
  if (!fs.existsSync(DIST_HTML)) return
  try {
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=Partida`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return
    const text = await res.text()
    const match = text.match(/setResponse\(([\s\S]+)\);?\s*$/)
    if (!match) return
    const json = JSON.parse(match[1])
    const rows = json?.table?.rows || []
    const p = {}
    for (const r of rows) {
      const k = String(r?.c?.[0]?.v || '').trim().toLowerCase()
      const v = r?.c?.[1]?.v
      if (k && k !== 'campo' && v != null && String(v).trim()) p[k] = String(v).trim()
    }
    if (!p.titulo) return

    const html = applyOg(fs.readFileSync(DIST_HTML, 'utf8'), buildOg(p))
    fs.writeFileSync(DIST_HTML, html, 'utf8')
    console.log(`[sync-og] Updated dist/index.html OG tags for "${p.titulo}"`)
  } catch (err) {
    console.warn('[sync-og] Skipped live OG sync:', err.message)
  }
}

run()
