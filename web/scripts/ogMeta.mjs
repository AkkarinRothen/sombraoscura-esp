// Construcción pura de las etiquetas Open Graph de la mesa (usada por sync-og.mjs y testeada en src/ogMeta.test.js).
// La vista previa es "evergreen": no incluye el cupo (cambia seguido y las apps de chat cachean la imagen/texto);
// el cupo en vivo va en el texto de la invitación y en la página.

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

// La planilla puede entregar la fecha como número de serie (p. ej. 46010 o 46010.8333).
export function fmtFechaOg(raw) {
  const s = String(raw || '').trim()
  if (!/^\d{5}(?:\.\d+)?$/.test(s)) return s
  const serial = parseFloat(s)
  if (serial < 30000 || serial > 70000) return s
  const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000))
  const hasTime = dt.getUTCHours() !== 0 || dt.getUTCMinutes() !== 0
  return dt.toLocaleString('es-AR', hasTime
    ? { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
    : { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function buildOg(p) {
  const ogTitle = p.subtitulo ? `${p.titulo} — ${p.subtitulo}` : p.titulo
  const extras = [
    p.mj && `MJ: ${p.mj}`,
    p.fecha && p.fecha.toLowerCase() !== 'por definir' && `Fecha: ${fmtFechaOg(p.fecha)}`,
    p.duracion,
  ].filter(Boolean).join(' · ')
  const descBase = p.descripcion ? (p.descripcion.length > 170 ? `${p.descripcion.slice(0, 167)}…` : p.descripcion) : ''
  const ogDesc = [descBase, extras, 'Elegí tu personaje y reservá tu lugar.'].filter(Boolean).join(' — ')
  const ogImage = driveImg(p.portada) || FALLBACK_IMAGE
  return { ogTitle, ogDesc, ogImage }
}

export function applyOg(html, { ogTitle, ogDesc, ogImage }) {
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
  return out
}
