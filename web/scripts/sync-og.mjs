import fs from 'node:fs'
import path from 'node:path'

const SHEET_ID = '1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA'
const SITE_URL = 'https://akkarinrothen.github.io/sombraoscura-esp/'
const DIST_HTML = path.resolve(process.cwd(), 'dist', 'index.html')

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function driveImg(url) {
  const s = String(url || '').trim()
  if (!s) return ''
  const m = s.match(/drive\.google\.com\/file\/d\/([^/]+)/i) || s.match(/drive\.google\.com\/open\?id=([^&]+)/i)
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1200` : s
}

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

    const ogTitle = p.subtitulo ? `${p.titulo} — ${p.subtitulo}` : p.titulo
    const extras = [
      p.mj && `MJ: ${p.mj}`,
      p.fecha && p.fecha.toLowerCase() !== 'por definir' && `Fecha: ${p.fecha}`,
      p.duracion,
      p.cupo && `Cupo: ${p.cupo} jugadores`,
    ].filter(Boolean).join(' · ')
    const descBase = p.descripcion ? (p.descripcion.length > 170 ? `${p.descripcion.slice(0, 167)}…` : p.descripcion) : ''
    const ogDesc = [descBase, extras, 'Elegí tu personaje y reservá tu lugar.'].filter(Boolean).join(' — ')
    const ogImage = driveImg(p.portada) || `${SITE_URL}img/guerrero.webp`

    let html = fs.readFileSync(DIST_HTML, 'utf8')
    const setMeta = (attr, key, val) => {
      const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`, 'i')
      if (re.test(html)) html = html.replace(re, `$1${esc(val)}$2`)
    }
    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${esc(ogTitle)}</title>`)
    setMeta('name', 'description', ogDesc)
    setMeta('property', 'og:title', ogTitle)
    setMeta('property', 'og:description', ogDesc)
    setMeta('property', 'og:image', ogImage)
    setMeta('name', 'twitter:title', ogTitle)
    setMeta('name', 'twitter:description', ogDesc)
    setMeta('name', 'twitter:image', ogImage)

    fs.writeFileSync(DIST_HTML, html, 'utf8')
    console.log(`[sync-og] Updated dist/index.html OG tags for "${p.titulo}"`)
  } catch (err) {
    console.warn('[sync-og] Skipped live OG sync:', err.message)
  }
}

run()
