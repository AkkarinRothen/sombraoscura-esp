// Tarjeta Open Graph 1200x630 generada en el build: portada + título, fecha y MJ.
// Salida JPEG (WhatsApp/Telegram/Discord no leen WebP de forma confiable en og:image) y < 300 KB.
import sharp from 'sharp'
import { OG_H, OG_W, esc } from './ogMeta.mjs'

export const OG_MAX_BYTES = 300 * 1024

/** Parte un texto en líneas de hasta `max` caracteres (máx. `maxLines`, con "…" si se corta). */
export function wrapText(text, max, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let cur = ''
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w } else cur = cur ? `${cur} ${w}` : w
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[.,;:\s]+$/, '').slice(0, max - 1)}…`
    return kept
  }
  return lines
}

/** SVG superpuesto a la portada (degradado oscuro + textos). */
export function buildOgSvg({ titulo, subtitulo, fechaFmt, mj, marca = 'SOMBRAOSCURA · SHADOWDARK EN ESPAÑOL' }) {
  const size = String(titulo || '').length > 28 ? 64 : 80
  const tLines = wrapText(titulo, size > 70 ? 22 : 30, 2)
  const lh = size * 1.1
  const baseY = 420 - (tLines.length - 1) * lh
  const titleSvg = tLines.map((l, i) =>
    `<text x="64" y="${Math.round(baseY + i * lh)}" font-size="${size}" font-weight="700" fill="#f4ecd8">${esc(l)}</text>`).join('')
  const sub = subtitulo ? `<text x="64" y="${Math.round(baseY + (tLines.length - 1) * lh + 48)}" font-size="34" fill="#d8c9a3" font-style="italic">${esc(wrapText(subtitulo, 52, 1)[0])}</text>` : ''
  const info = [fechaFmt, mj && `MJ: ${mj}`].filter(Boolean).join('   ·   ')
  const infoSvg = info ? `<text x="64" y="568" font-size="36" font-weight="600" fill="#e8b84a">${esc(info)}</text>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0b0d" stop-opacity="0.7"/><stop offset="0.18" stop-color="#0c0b0d" stop-opacity="0.3"/><stop offset="0.3" stop-color="#0c0b0d" stop-opacity="0.1"/><stop offset="0.75" stop-color="#0c0b0d" stop-opacity="0.88"/><stop offset="1" stop-color="#0c0b0d" stop-opacity="0.96"/></linearGradient></defs>
<rect width="${OG_W}" height="${OG_H}" fill="url(#g)"/>
<rect x="0" y="0" width="${OG_W}" height="8" fill="#e8b84a"/>
<text x="64" y="76" font-size="26" letter-spacing="4" fill="#e8b84a" font-weight="700">${esc(marca)}</text>
${titleSvg}${sub}${infoSvg}
</svg>`
}

/** Genera el JPEG. `cover` es un Buffer de imagen (o null para fondo liso). Devuelve Buffer < OG_MAX_BYTES. */
export async function renderOgImage(card, cover) {
  let base
  try {
    if (!cover) throw new Error('sin portada')
    base = await sharp(cover).resize(OG_W, OG_H, { fit: 'cover', position: 'attention' }).toBuffer()
  } catch {
    base = await sharp({ create: { width: OG_W, height: OG_H, channels: 3, background: '#1a171c' } }).png().toBuffer()
  }
  const overlay = Buffer.from(buildOgSvg(card))
  let out
  for (const quality of [82, 74, 66, 58, 50, 42]) {
    out = await sharp(base).composite([{ input: overlay }]).jpeg({ quality, mozjpeg: true }).toBuffer()
    if (out.length < OG_MAX_BYTES) break
  }
  return out
}
