// Post-build: escribe en dist/ las etiquetas OG de la mesa (desde la planilla) y la tarjeta 1200x630.
// Mesas extra (opcional): variable OG_EXTRA_SHEETS="slug:SHEET_ID,otra:SHEET_ID" -> dist/m/<slug>/index.html con su propia vista previa.
import fs from 'node:fs'
import path from 'node:path'
import { applyOg, buildOg, driveImg, SITE_URL } from './ogMeta.mjs'
import { renderOgImage } from './ogImage.mjs'
import { fetchBuffer, fetchPartida } from './ogSheet.mjs'

const SHEET_ID = '1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA'
const DIST = path.resolve(process.cwd(), 'dist')
const DIST_HTML = path.join(DIST, 'index.html')

async function cardFor(p, file) {
  const cover = (p.portada && await fetchBuffer(driveImg(p.portada)))
    || fs.readFileSync(path.join(DIST, 'img', 'guerrero.webp'))
  const { fechaFmt } = buildOg(p)
  const jpg = await renderOgImage({ titulo: p.titulo, subtitulo: p.subtitulo, fechaFmt, mj: p.mj }, cover)
  fs.mkdirSync(path.join(DIST, 'og'), { recursive: true })
  fs.writeFileSync(path.join(DIST, 'og', file), jpg)
  return jpg.length
}

async function run() {
  if (!fs.existsSync(DIST_HTML)) return
  try {
    // Imagen por defecto (la usa el index.html si la planilla no responde).
    await cardFor({ titulo: 'Sombraoscura', subtitulo: 'Mesa de Shadowdark en español' }, 'default.jpg')
  } catch (err) {
    console.warn('[sync-og] No se pudo generar og/default.jpg:', err.message)
  }
  const base = fs.readFileSync(DIST_HTML, 'utf8')

  try {
    const p = await fetchPartida(SHEET_ID)
    if (!p) return
    const og0 = buildOg(p)
    const bytes = await cardFor(p, 'mesa.jpg')
    const og = buildOg(p, { imageUrl: `${SITE_URL}og/mesa.jpg?v=${og0.hash}` })
    fs.writeFileSync(DIST_HTML, applyOg(base, { ...og, ogUrl: SITE_URL }), 'utf8')
    console.log(`[sync-og] OG de "${p.titulo}" (${(bytes / 1024).toFixed(0)} KB)`)
  } catch (err) {
    console.warn('[sync-og] Se omite la sincronización OG en vivo:', err.message)
  }

  for (const entry of String(process.env.OG_EXTRA_SHEETS || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const [slug, id] = entry.split(':')
    if (!/^[a-z0-9-]+$/i.test(slug || '') || !id) { console.warn(`[sync-og] OG_EXTRA_SHEETS inválido: ${entry}`); continue }
    try {
      const p = await fetchPartida(id)
      if (!p) continue
      await cardFor(p, `${slug}.jpg`)
      const url = `${SITE_URL}m/${slug}/`
      const og = buildOg(p, { imageUrl: `${SITE_URL}og/${slug}.jpg?v=${buildOg(p).hash}` })
      let html = applyOg(base, { ...og, ogUrl: url })
      // La app lee ?sheet= y ?v= para elegir la planilla; el fragmento no llega a los rastreadores.
      const dest = `${SITE_URL}?sheet=${encodeURIComponent(id)}#/unirse`
      html = html.replace('<head>', `<head>\n    <meta http-equiv="refresh" content="0;url=${dest}" />\n    <link rel="canonical" href="${url}" />`)
      html = html.replace('<body>', `<body>\n    <script>location.replace(${JSON.stringify(dest)})</script>`)
      fs.mkdirSync(path.join(DIST, 'm', slug), { recursive: true })
      fs.writeFileSync(path.join(DIST, 'm', slug, 'index.html'), html, 'utf8')
      console.log(`[sync-og] Mesa extra /m/${slug}/ (${p.titulo})`)
    } catch (err) {
      console.warn(`[sync-og] Mesa ${slug} omitida:`, err.message)
    }
  }
}

run()
