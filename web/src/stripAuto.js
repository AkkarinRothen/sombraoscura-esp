// Autocompletado de las tiras según las reglas de Shadowdark: lógica pura (sin React).
// Los campos que el usuario edita a mano quedan en strip.manual y "recalcular" no los pisa.
import { mod as modOfScore } from './data'
import { MOD_KEYS, blankStrip, moralText, stripFromMonster } from './trackerStrips'

export const SCORE_TO_MOD_KEY = { F: 'fue', D: 'des', C: 'con', I: 'int', S: 'sab', Ca: 'car' }
// Campos que se derivan solos. La clave de `manual` es el nombre del campo ("mods.F" para cada modificador).
export const AUTO_FIELDS = ['ca', 'pg', 'moral', 'mv', ...MOD_KEYS.map((k) => `mods.${k}`)]

const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`)
const fold = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

// "+2" -> "+2"; "2" -> "+2"; "-1" -> "-1"; "14" (sin signo y >= 8) se toma como puntuación y da "+2". Vacío o texto raro: se devuelve igual.
export function normalizeMod(v) {
  const t = String(v ?? '').trim().replace(/^\+-/, '-').replace(/^−/, '-')
  if (!/^[+-]?\d{1,2}$/.test(t)) return t
  const n = parseInt(t, 10)
  if (/^\d/.test(t) && n >= 8) return sgn(modOfScore(n))
  return sgn(n)
}

export const scoreToMod = (score) => {
  const n = parseInt(score, 10)
  return Number.isNaN(n) ? null : modOfScore(n)
}

const modNum = (v) => {
  const n = parseInt(String(v ?? '').replace(/^\+-/, '-'), 10)
  return Number.isNaN(n) ? null : n
}

// Dado de vida de una clase a partir de su ficha ("1d8 por nivel" -> 8).
export function classHitDie(cl) {
  const row = (cl?.stats || []).find(([k]) => /puntos de golpe/i.test(k))
  const m = String(row?.[1] || '').match(/d(\d+)/i)
  return m ? parseInt(m[1], 10) : 0
}

// PG medios: nivel 1 = dado máximo + mod. CON (mín. 1); cada nivel extra = promedio del dado (d4 2, d6 3, d8 4). Enano +2.
export function suggestPgForClass({ hd, nivel = 1, conMod = 0, enano = false }) {
  if (!hd) return null
  const lv = Math.max(1, parseInt(nivel, 10) || 1)
  const first = Math.max(1, hd + conMod)
  return first + (lv - 1) * Math.floor((hd + 1) / 2) + (enano ? 2 : 0)
}

// Monstruos / PNJ sin clase: 1 dado de golpe d8 por nivel (media 4,5). NV 0 -> 2 PG.
export function suggestPgForNv(nv) {
  const n = parseFloat(String(nv ?? ''))
  if (Number.isNaN(n) || n < 0) return null
  return n === 0 ? 2 : Math.round(n * 4.5)
}

// CA = base de la armadura (+ mod. DES si la armadura lo permite) + escudo. "ninguna" = 10 + DES.
export function suggestCa({ armadura, escudo, desMod, armaduras }) {
  if (!armadura && !escudo) return null
  const des = desMod ?? 0
  let ca
  if (!armadura || armadura === 'ninguna') ca = 10 + des
  else {
    const a = armaduras.find((x) => x.id === armadura)
    if (!a || a.base === undefined) return null
    ca = a.base + (a.des ? des : 0)
  }
  const sh = escudo ? armaduras.find((x) => x.escudo) : null
  return ca + (escudo ? sh?.bonus ?? 2 : 0)
}

// Línea de ataque "1 Espada larga +2 (1d8)" con el bono de F o D (arma sutil: el mayor; a distancia: D).
export function weaponLine(w, mods = {}) {
  const f = modNum(mods.F) ?? 0
  const d = modNum(mods.D) ?? 0
  const ranged = w.tipo === 'AD'
  const sutil = /sutil/i.test(w.prop || '')
  const bonus = ranged ? d : sutil ? Math.max(f, d) : f
  const dado = String(w.dado || '').split('/')[0]
  const name = ranged || (w.tipo || '').includes('AD') ? `${w.nombre}${ranged ? ' (lejos)' : ''}` : w.nombre
  return `1 ${name} ${sgn(bonus)} (${dado})`
}

// Línea de conjuro con CD (10 + círculo) cuando se conoce la clase; si no, solo alcance y duración.
export function spellLine(sp, clase = '') {
  const tier = Number(sp.circulos?.[clase]) || 0
  const parts = [`${sp.nombre}${tier ? ` (círc. ${tier})` : ''}`]
  if (tier) parts.push(`CD ${10 + tier}`)
  if (sp.alcance) parts.push(sp.alcance)
  if (sp.duracion) parts.push(sp.duracion)
  return parts.join(' · ')
}

// Agrega una línea al texto multilínea sin repetirla.
export function addLine(text, line) {
  const cur = String(text || '').split('\n').map((x) => x.trim()).filter(Boolean)
  if (!line || cur.some((x) => fold(x) === fold(line))) return cur.join('\n')
  return [...cur, line].join('\n')
}

// Habilidades de clase en el formato "Título. Texto" que ya usa la tira.
export function classTraits(cl) {
  return (cl?.habilidades || []).map(([n, t]) => `${n}. ${t}`)
}

export function lineageTrait(lin) {
  return lin?.rasgo?.length === 2 ? `${lin.rasgo[0]}. ${lin.rasgo[1]}` : ''
}

// Une líneas nuevas al texto existente.
export function mergeLines(text, lines) {
  return (lines || []).reduce((acc, l) => addLine(acc, l), String(text || ''))
}

// ---- Recalcular --------------------------------------------------------------------------------
// ctx: { armaduras, clases } (listas del juego, con suplementos). opts.force pisa también los campos manuales.
export function recalcStrip(s, ctx = {}, opts = {}) {
  const manual = { ...(s.manual || {}) }
  const free = (k) => opts.force || !manual[k]
  const out = { ...s, mods: { ...blankStrip().mods, ...(s.mods || {}) } }
  const changed = []
  const set = (field, value, apply) => {
    if (value === null || value === undefined || value === '' || !free(field)) return
    if (apply() !== false) changed.push(field)
  }

  // Modificadores a partir de las puntuaciones
  for (const k of MOD_KEYS) {
    const m = scoreToMod(s.scores?.[k])
    set(`mods.${k}`, m === null ? null : sgn(m), () => {
      if (out.mods[k] === sgn(m)) return false
      out.mods[k] = sgn(m)
    })
  }

  const des = modNum(out.mods.D)
  const con = modNum(out.mods.C) ?? 0
  const cl = (ctx.clases || []).find((c) => c.id === s.clase)

  // CA desde armadura / escudo / DES
  const ca = suggestCa({ armadura: s.armadura, escudo: s.escudo, desMod: des, armaduras: ctx.armaduras || [] })
  set('ca', ca === null ? null : String(ca), () => {
    if (out.ca === String(ca)) return false
    out.ca = String(ca)
  })

  // PG: clase (dado de vida + CON) o nivel (monstruo / PNJ genérico)
  let pg = null
  if (cl) pg = suggestPgForClass({ hd: classHitDie(cl), nivel: s.nv || 1, conMod: con, enano: s.linaje === 'enano' })
  else if (s.kind !== 'pj' && s.nv !== '' && !String(s.pg || '').trim()) pg = suggestPgForNv(s.nv)
  set('pg', pg === null ? null : String(pg), () => {
    if (out.pg === String(pg)) return false
    out.pg = String(pg)
  })

  // Moral: CD 15 SAB (+ mod. SAB) para monstruos y tiras libres
  if (s.kind !== 'pj') {
    const mo = moralText(out.mods)
    set('moral', mo, () => {
      if (out.moral === mo) return false
      out.moral = mo
    })
  }
  // Movimiento por defecto
  if (s.kind !== 'pj' && !String(out.mv || '').trim()) set('mv', 'cerca', () => { out.mv = 'cerca' })

  return { strip: out, changed }
}

// ---- Rellenar desde el Bestiario ------------------------------------------------------------------
const MONSTER_FIELDS = ['nombre', 'ca', 'pg', 'nv', 'al', 'mv', 'moral', 'mods', 'ataques', 'conjuros', 'rasgos']

// Copia los datos del monstruo a la tira conservando id, imagen, encuadre, copias, nota y lo editado a mano.
export function fillFromMonster(s, m, opts = {}) {
  const src = stripFromMonster(m)
  const manual = s.manual || {}
  const next = { ...s, kind: s.kind === 'pj' ? s.kind : 'monster' }
  for (const f of MONSTER_FIELDS) {
    if (!opts.force && (manual[f] || (f === 'mods' && MOD_KEYS.some((k) => manual[`mods.${k}`])))) continue
    next[f] = f === 'mods' ? { ...src.mods } : src[f]
  }
  if (opts.force) next.manual = {}
  return next
}

// Busca el monstruo cuyo nombre coincide exactamente (sin tildes ni mayúsculas).
export function findMonsterByName(name, monsters = []) {
  const n = fold(name)
  return n ? monsters.find((m) => fold(m.nombre) === n) || null : null
}

// ¿La tira está "vacía" de estadísticas? Solo en ese caso se autocompleta sola al escribir un nombre del Bestiario.
export function isStatless(s) {
  return !s.ca && !s.pg && !s.nv && !String(s.ataques || '').trim() && !String(s.rasgos || '').trim() && !MOD_KEYS.some((k) => s.mods?.[k])
}

// Aplica clase (y linaje) a la tira: subtítulo, rasgos de clase/linaje y conjuros de conocidos no se inventan.
export function applyClassAndLineage(s, { cl, lin, nivel }) {
  const lv = Math.max(1, parseInt(nivel ?? s.nv, 10) || 1)
  const traits = []
  if (lin) traits.push(lineageTrait(lin))
  if (cl) traits.push(...classTraits(cl))
  const sub = [lin?.nombre, cl?.nombre].filter(Boolean).join(' ')
  return {
    ...s,
    clase: cl?.id || '',
    linaje: lin?.id || '',
    subtitulo: sub || s.subtitulo,
    nv: s.nv === '' ? String(lv) : s.nv,
    rasgos: mergeLines(s.rasgos, traits.filter(Boolean)),
  }
}

// Marca un campo como editado a mano (o lo suelta).
export function markManual(s, field, on = true) {
  const manual = { ...(s.manual || {}) }
  if (on) manual[field] = true
  else delete manual[field]
  return { ...s, manual }
}
