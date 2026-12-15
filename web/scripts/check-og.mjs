// Verifica tras el build que dist/index.html tenga todas las etiquetas OG y que la imagen exista, pese < 300 KB y mida 1200x630.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { checkOgHtml, OG_H, OG_W } from './ogMeta.mjs'
import { OG_MAX_BYTES } from './ogImage.mjs'

const DIST = path.resolve(process.cwd(), 'dist')
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
const problems = checkOgHtml(html)
const imgUrl = html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i)?.[1] || ''
const m = imgUrl.match(/\/sombraoscura-esp\/(og\/[^?"]+)/)
if (m) {
  const file = path.join(DIST, m[1])
  if (!fs.existsSync(file)) problems.push(`no existe ${m[1]}`)
  else {
    const buf = fs.readFileSync(file)
    const meta = await sharp(buf).metadata()
    if (buf.length >= OG_MAX_BYTES) problems.push(`${m[1]} pesa ${(buf.length / 1024).toFixed(0)} KB (máx. 300)`)
    if (meta.width !== OG_W || meta.height !== OG_H) problems.push(`${m[1]} mide ${meta.width}x${meta.height}`)
  }
} else if (imgUrl) problems.push('og:image no apunta a og/*.jpg')
if (problems.length) {
  console.error('[check-og] Problemas:\n - ' + problems.join('\n - '))
  process.exit(1)
}
console.log('[check-og] OG correcto')
