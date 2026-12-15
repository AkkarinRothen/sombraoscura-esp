// Construcción pura de las etiquetas Open Graph de la mesa (usada por sync-og.mjs y testeada en src/ogMeta.test.js).
// La vista previa es "evergreen": no incluye el cupo (cambia seguido y las apps de chat cachean la imagen/texto);
// el cupo en vivo va en el texto de la invitación y en la página.

import { inviteHash, parseFechaMesa } from '../src/invitacion.js'

export const SITE_URL = 'https://akkarinrothen.github.io/sombraoscura-esp/'
export const FALLBACK_IMAGE = `${SITE_URL}img/guerrero.webp`

export function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function driveImg(url) {
  const s = String(url || '').trim()
  if (!s) return ''
  const m = s.match(/drive\.google\.com\/file\/d\/([^/]+)/i) || s.match(/drive\.google\.com\/open\?id=([^&]+)/i)
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1200` : s
}

// Fecha legible para la vista previa: "sáb 20 dic · 21:00 h" (la hora solo si la planilla la trae).
export function fmtFechaOg(raw) {
  const s = String(raw || '').trim()
  const f = parseFechaMesa(s)
  if (!f) return s
  const dt = new Date(Date.UTC(f.y, f.m - 1, f.d, f.h, f.mi))
  const dia = dt.toLocaleString('es-AR', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
  return f.hasTime ? `${dia} · ${String(f.h).padStart(2, '0')}:${String(f.mi).padStart(2, '0')} h` : dia
}

export const OG_W = 1200
export const OG_H = 630

/** Etiquetas OG de una mesa. `imageUrl` pisa la imagen (la generada en el build); sin ella se usa la portada. */
export function buildOg(p, { imageUrl } = {}) {
  const tieneFecha = p.fecha && p.fecha.toLowerCase() !== 'por definir'
  const fechaFmt = tieneFecha ? fmtFechaOg(p.fecha) : ''
  const ogTitle = [p.titulo, fechaFmt || p.subtitulo].filter(Boolean).join(' — ')
  const extras = [
    p.subtitulo && fechaFmt && p.subtitulo,
    p.mj && `MJ: ${p.mj}`,
    fechaFmt && `🗓 ${fechaFmt}`,
    p.duracion,
  ].filter(Boolean).join(' · ')
  const descBase = p.descripcion ? (p.descripcion.length > 150 ? `${p.descripcion.slice(0, 147)}…` : p.descripcion) : ''
  const ogDesc = [extras, descBase, 'Elegí tu personaje y reservá tu lugar.'].filter(Boolean).join(' — ')
  const ogImage = imageUrl || driveImg(p.portada) || FALLBACK_IMAGE
  const ogImageAlt = `Invitación a «${p.titulo}»${fechaFmt ? `, ${fechaFmt}` : ''}${p.mj ? `, con ${p.mj}` : ''}`
  return { ogTitle, ogDesc, ogImage, ogImageAlt, fechaFmt, hash: inviteHash(p) }
}

export function applyOg(html, { ogTitle, ogDesc, ogImage, ogImageAlt, ogUrl }) {
  let out = html
  const setMeta = (attr, key, val) => {
    const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`, 'i')
    if (re.test(out)) out = out.replace(re, (_, a, b) => `${a}${esc(val)}${b}`)
  }
  out = out.replace(/<title>[^<]*<\/title>/i, () => `<title>${esc(ogTitle)}</title>`)
  setMeta('name', 'description', ogDesc)
  setMeta('property', 'og:title', ogTitle)
  setMeta('property', 'og:description', ogDesc)
  setMeta('property', 'og:image', ogImage)
  setMeta('name', 'twitter:title', ogTitle)
  setMeta('name', 'twitter:description', ogDesc)
  setMeta('name', 'twitter:image', ogImage)
  if (ogImageAlt) {
    setMeta('property', 'og:image:alt', ogImageAlt)
    setMeta('name', 'twitter:image:alt', ogImageAlt)
  }
  if (ogUrl) setMeta('property', 'og:url', ogUrl)
  return out
}

export const REQUIRED_OG = [
  ['property', 'og:title'], ['property', 'og:description'], ['property', 'og:image'], ['property', 'og:url'],
  ['property', 'og:image:width'], ['property', 'og:image:height'], ['property', 'og:image:alt'],
  ['name', 'twitter:card'], ['name', 'twitter:title'], ['name', 'twitter:description'], ['name', 'twitter:image'],
  ['name', 'description'],
]

/** Devuelve la lista de problemas de las etiquetas OG de un HTML (vacía si está todo bien). */
export function checkOgHtml(html) {
  const problems = []
  for (const [attr, key] of REQUIRED_OG) {
    const m = html.match(new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`, 'i'))
    if (!m || !m[1].trim()) problems.push(`falta ${key}`)
  }
  const img = html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i)?.[1]
  if (img && !/^https:\/\//.test(img)) problems.push('og:image debe ser una URL https absoluta')
  if (!/<meta\s+name="twitter:card"\s+content="summary_large_image"/i.test(html)) problems.push('twitter:card debe ser summary_large_image')
  return problems
}
