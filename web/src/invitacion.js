// Helpers puros para armar la invitación de la mesa: URL, textos (largo/corto),
// estado del cupo y archivo de calendario (.ics).

export const SITE_URL = 'https://akkarinrothen.github.io/sombraoscura-esp/'

/** Hash corto y estable de los datos que cambian la vista previa (título/fecha/portada).
 *  Sirve de "cache-buster" para que WhatsApp/Telegram vuelvan a leer la vista previa. */
export function inviteHash(partida = {}) {
  const src = [partida.titulo, partida.subtitulo, partida.fecha, partida.portada].map((v) => String(v || '')).join('|')
  let h = 5381
  for (let i = 0; i < src.length; i++) h = ((h << 5) + h + src.charCodeAt(i)) >>> 0
  return h.toString(36)
}

/** URL de invitación: abre directo la selección de personaje (#/unirse). */
export function buildInviteUrl(base, partida = {}) {
  const root = String(base || SITE_URL).split('#')[0].split('?')[0]
  return `${root}?v=${inviteHash(partida)}#/unirse`
}

/** Estado legible del cupo. tone: 'open' | 'full' | 'closed'. */
export function estadoMesa({ bloqueada, cupoMax, tomados, disponibles, personajes }) {
  const libres = cupoMax > 0 ? Math.max(0, cupoMax - tomados) : disponibles
  const llena = cupoMax > 0 ? tomados >= cupoMax : disponibles <= 0
  const total = cupoMax > 0 ? `${tomados}/${cupoMax}` : `${tomados}`
  if (bloqueada) {
    return { tone: 'closed', libres, llena, short: `🔒 Inscripciones cerradas (${total})`, long: `Cerradas por el MJ (${total} jugadores)` }
  }
  if (llena) {
    return { tone: 'full', libres: 0, llena: true, short: `🔒 Mesa completa (${total})`, long: `Mesa completa (${total})` }
  }
  const lugares = `${libres} ${libres === 1 ? 'lugar libre' : 'lugares libres'}`
  return cupoMax > 0
    ? { tone: 'open', libres, llena: false, short: `🕯 ${total} jugadores · ${lugares}`, long: `${total} jugadores (${lugares})` }
    : { tone: 'open', libres, llena: false, short: `🕯 ${disponibles} de ${personajes} personajes disponibles`, long: `${disponibles} de ${personajes} personajes disponibles` }
}

/** Texto completo (formato WhatsApp). Con withUrl:false se omite el enlace (para navigator.share, que lo pasa aparte). */
export function buildInviteText({ partida, fechaFmt, estado, url, withUrl = true }) {
  const cupoLinea = estado.tone === 'closed'
    ? `🔒 *Inscripciones:* ${estado.long}`
    : estado.tone === 'full'
      ? `🔒 *Cupo:* ${estado.long}`
      : `🕯 *${/personajes/.test(estado.long) ? 'Personajes' : 'Cupo'}:* ${estado.long}`
  const lines = [
    `⚔ *${partida.titulo}*`,
    partida.subtitulo ? `_${partida.subtitulo}_` : '',
    '',
    partida.descripcion || '',
    '',
    fechaFmt ? `🗓 *Fecha:* ${fechaFmt}` : '',
    partida.duracion ? `⏱ *Duración:* ${partida.duracion}` : '',
    partida.tono ? `🎭 *Tono:* ${partida.tono}` : '',
    partida.mj ? `👑 *MJ:* ${partida.mj}` : '',
    cupoLinea,
    '',
    ...(withUrl ? ['👉 Elegí tu personaje y reservá tu lugar acá:', url] : ['👉 Elegí tu personaje y reservá tu lugar:']),
  ]
  return lines.filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== '')).join('\n').trim()
}

/** Variante corta, sin formato especial: sirve igual en Discord, Telegram o un SMS. */
export function buildInviteShort({ partida, fechaFmt, estado, url }) {
  const head = [`⚔ ${partida.titulo}`, fechaFmt, estado.short].filter(Boolean).join(' · ')
  return `${head}\n👉 ${url}`
}

/* ---------- Fecha → calendario ---------- */

/**
 * Interpreta el campo `fecha` de la planilla. Devuelve null si no es una fecha.
 * kind 'floating': hora "de pared" sin zona (se importa en la hora local de quien lo abre).
 * kind 'instant': momento absoluto (UTC).
 */
export function parseFechaMesa(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return null
  if (/^\d{5}(?:\.\d+)?$/.test(s)) {
    const serial = parseFloat(s)
    if (serial < 30000 || serial > 70000) return null
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000))
    if (Number.isNaN(dt.getTime())) return null
    return {
      kind: 'floating',
      y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(),
      h: dt.getUTCHours(), mi: dt.getUTCMinutes(),
      hasTime: dt.getUTCHours() !== 0 || dt.getUTCMinutes() !== 0,
    }
  }
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?(Z|[+-]\d{2}:?\d{2})?$/)
  if (iso && !iso[6]) {
    const hasTime = iso[4] != null
    return { kind: 'floating', y: +iso[1], m: +iso[2], d: +iso[3], h: hasTime ? +iso[4] : 0, mi: hasTime ? +iso[5] : 0, hasTime }
  }
  if (/GMT|^\d{4}-\d{2}-\d{2}T/i.test(s)) {
    const dt = new Date(s)
    if (Number.isNaN(dt.getTime())) return null
    return { kind: 'floating', y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), h: dt.getHours(), mi: dt.getMinutes(), hasTime: dt.getHours() !== 0 || dt.getMinutes() !== 0 }
  }
  return null
}

/** Duración en horas a partir de textos como "1 sesión (~3–4 horas)". Toma el mayor número; por defecto 4. */
export function parseDuracionHoras(raw) {
  const m = String(raw || '').match(/(\d+(?:[.,]\d+)?)\s*(?:h|hs|horas?)\b/i)
  const range = String(raw || '').match(/(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)\s*(?:h|hs|horas?)\b/i)
  const v = range ? Math.max(parseFloat(range[1].replace(',', '.')), parseFloat(range[2].replace(',', '.')))
    : m ? parseFloat(m[1].replace(',', '.')) : 4
  return v > 0 && v <= 24 ? v : 4
}

const p2 = (n) => String(n).padStart(2, '0')
const stamp = ({ y, m, d, h, mi }) => `${y}${p2(m)}${p2(d)}T${p2(h)}${p2(mi)}00`
const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1')

function addMinutes(f, mins) {
  const dt = new Date(Date.UTC(f.y, f.m - 1, f.d, f.h, f.mi + mins))
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h: dt.getUTCHours(), mi: dt.getUTCMinutes() }
}

function foldLine(line) {
  const out = []
  let rest = line
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ` ${rest.slice(74)}` }
  out.push(rest)
  return out.join('\r\n')
}

/** Genera el contenido .ics del evento, o null si la fecha no se puede interpretar. */
export function buildIcs({ partida, url, now = new Date() }) {
  const f = parseFechaMesa(partida.fecha)
  if (!f) return null
  const desc = [partida.subtitulo, partida.descripcion, partida.mj && `MJ: ${partida.mj}`, url && `Elegí tu personaje: ${url}`].filter(Boolean).join('\n')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sombraoscura//Mesa//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:mesa-${inviteHash(partida)}@sombraoscura-esp`,
    `DTSTAMP:${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}T${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}Z`,
  ]
  if (f.hasTime) {
    lines.push(`DTSTART:${stamp(f)}`, `DTEND:${stamp(addMinutes(f, Math.round(parseDuracionHoras(partida.duracion) * 60)))}`)
  } else {
    const next = addMinutes({ ...f, h: 0, mi: 0 }, 24 * 60)
    lines.push(`DTSTART;VALUE=DATE:${stamp(f).slice(0, 8)}`, `DTEND;VALUE=DATE:${stamp(next).slice(0, 8)}`)
  }
  lines.push(
    `SUMMARY:${icsEsc(`⚔ ${partida.titulo}`)}`,
    `DESCRIPTION:${icsEsc(desc)}`,
    ...(url ? [`URL:${url}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  )
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}
