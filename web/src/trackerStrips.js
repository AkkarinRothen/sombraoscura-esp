// Tiras plegables de seguimiento de combate (estilo "carpa"): lógica pura.
// Cada tira tiene lado MJ (stats de Shadowdark, rotado 180°) y lado jugadores (nombre + ilustración).
import { parseMonsterStats, resolveCardImage } from './monsterCards'

export const SETS_KEY = 'sombraoscura_strip_sets_v1'
export const IMG_CACHE_KEY = 'sombraoscura_strip_imgs_v1'
export const EXPORT_FORMAT = 'sombraoscura-tiras'

export const TRACKER_KEY = 'sombraoscura_trackers_v1'
export const STRIPS_PER_PAGE = 5
export const MOD_KEYS = ['F', 'D', 'C', 'I', 'S', 'Ca']
// Etiqueta visible: «Ca» (Carisma) se confundía con «CA» (armadura).
export const MOD_LABELS = { F: 'F', D: 'D', C: 'C', I: 'I', S: 'S', Ca: 'Car' }
// Puntuación a partir del modificador (10 + 2×mod, mínimo 3), como la tabla de Shadowdark.
export function scoreFromMod(mod) {
  const n = parseInt(String(mod ?? '').trim().replace(/^\+-/, '-').replace(/^−/, '-'), 10)
  return Number.isNaN(n) ? '' : String(Math.max(3, 10 + 2 * n))
}
export const AL_OPTIONS = [['', '—'], ['L', 'Legal'], ['N', 'Neutral'], ['C', 'Caótico']]

let seq = 0
const newId = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`

const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`)
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean)

export function blankStrip(patch = {}) {
  return {
    id: newId(),
    kind: 'blank', // blank | monster | pj
    nombre: '',
    subtitulo: '',
    ca: '',
    pg: '',
    pgActual: '',
    nv: '',
    al: '',
    mv: '',
    moral: '',
    mods: { F: '', D: '', C: '', I: '', S: '', Ca: '' },
    ataques: '',
    conjuros: '',
    rasgos: '',
    equipo: '',
    nota: '',
    image: '',
    crop: { z: 1, x: 50, y: 50, fit: false },
    clase: '',
    linaje: '',
    armadura: '',
    escudo: false,
    scores: { F: '', D: '', C: '', I: '', S: '', Ca: '' },
    manual: {},
    qty: 1,
    ...patch,
  }
}

export function normalizeStrip(s) {
  const b = blankStrip()
  return blankStrip({ ...s, mods: { ...b.mods, ...(s.mods || {}) }, scores: { ...b.scores, ...(s.scores || {}) }, manual: { ...(s.manual || {}) }, crop: { ...b.crop, ...(s.crop || {}) } })
}

// Separa "2 tentáculos +5 (1d8) o 1 cola +5 (3d6)" en una línea por ataque.
export function splitAttacks(atq) {
  return String(atq || '')
    .split(/\s+o\s+(?=\d)/i)
    .map((x) => x.trim())
    .filter(Boolean)
}

// Un rasgo es "conjuro" si el Bestiario lo marca como tal (p. ej. "Rayo Mágico (Conjuro INT). CD 11. …").
export const isSpellTrait = (r) => /\(\s*conjuro\b/i.test(String(r))

export function moralText(mods) {
  const s = mods?.S
  return s ? `CD 15 SAB (${s})` : 'CD 15 SAB'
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

export function stripFromMonster(m) {
  const st = parseMonsterStats(m)
  const traits = Array.isArray(m.rasgos) ? m.rasgos : []
  const mods = st.mods ? { ...st.mods } : { F: '', D: '', C: '', I: '', S: '', Ca: '' }
  // El bestiario solo trae el modificador: la puntuación se deriva (10 + 2×mod, mínimo 3), que respeta la tabla de Shadowdark.
  const scores = Object.fromEntries(MOD_KEYS.map((k) => [k, scoreFromMod(mods[k])]))
  return blankStrip({
    kind: 'monster',
    nombre: m.nombre || '',
    ca: st.caText === '—' ? '' : st.caText,
    pg: st.pgText === '—' ? '' : st.pgText,
    nv: m.nv === undefined || m.nv === null ? '' : String(m.nv),
    al: m.al || '',
    mv: st.mv || '',
    moral: moralText(st.mods),
    mods,
    scores,
    ataques: st.atq ? splitAttacks(st.atq).join('\n') : (st.structured ? '' : st.fallbackRaw),
    conjuros: traits.filter(isSpellTrait).join('\n'),
    rasgos: traits.filter((r) => !isSpellTrait(r)).join('\n'),
  })
}

// pj: personaje guardado del Creador; D: resultado de derivados(); armas: resultado de armasEquipo()
// extra: { conjuros: string[], equipo: string[], idiomas: string[], oro: string, deidad: string } ya resueltos por quien llama.
export function stripFromPj(pj, D, armas = [], extra = {}) {
  const m = D?.m || {}
  const ataques = armas.map((a) => `${a.nombre} ${a.atq} (${a.dado}${a.dmg || ''})`.replace(/\s+/g, ' ').trim())
  const stats = pj.stats || {}
  const clean = (v) => (v === undefined || v === null || v === '' ? '' : String(v))
  const notas = [
    pj.trasfondo && `Trasfondo: ${pj.trasfondo}`,
    extra.deidad && `Deidad: ${extra.deidad}`,
    (extra.idiomas || []).length && `Idiomas: ${extra.idiomas.join(', ')}`,
    extra.oro && `Oro: ${extra.oro}`,
    pj.alineamiento && `Alineamiento: ${pj.alineamiento}`,
  ].filter(Boolean).join(' · ')
  const pg = pj.pg ? String(pj.pg) : ''
  const ca = D ? String(D.ca) : ''
  return blankStrip({
    kind: 'pj',
    nombre: pj.nombre || '',
    subtitulo: [D?.lin?.nombre, D?.cl?.nombre, D?.titulo].filter(Boolean).join(' · '),
    ca,
    pg,
    nv: String(pj.nivel ?? 1),
    al: pj.alineamiento ? String(pj.alineamiento).charAt(0).toUpperCase() : '',
    mv: 'cerca',
    clase: clean(pj.clase),
    linaje: clean(pj.linaje),
    scores: { F: clean(stats.fue), D: clean(stats.des), C: clean(stats.con), I: clean(stats.int), S: clean(stats.sab), Ca: clean(stats.car) },
    // lo importado del Creador manda: "Recalcular" no lo pisa salvo que se pida
    manual: { ...(ca ? { ca: true } : {}), ...(pg ? { pg: true } : {}), mv: true, ...Object.fromEntries(MOD_KEYS.map((k) => [`mods.${k}`, true])) },
    mods: {
      F: sgn(m.fue ?? 0), D: sgn(m.des ?? 0), C: sgn(m.con ?? 0),
      I: sgn(m.int ?? 0), S: sgn(m.sab ?? 0), Ca: sgn(m.car ?? 0),
    },
    ataques: ataques.join('\n'),
    conjuros: (extra.conjuros || []).filter(Boolean).join('\n'),
    rasgos: (pj.talentos || []).map((t) => t.texto || t.nombre || '').filter(Boolean).join('\n'),
    equipo: (extra.equipo || []).filter(Boolean).join(', '),
    nota: notas.slice(0, 200),
    image: isImgRef(pj.imagen || '') ? pj.imagen : (pj.clase && PORTRAITS.includes(slugName(pj.clase)) ? `img:${slugName(pj.clase)}` : ''),
  })
}

// "14 (+2)" -> "+2"; "+2" -> "+2"; "16" -> "+3"; vacío -> "".
function mesaMod(raw) {
  const t = String(raw ?? '').trim()
  if (!t) return ''
  const par = t.match(/\(([+-−]?\d+)\)/)
  const base = par ? par[1] : t
  const n = parseInt(String(base).replace(/^−/, '-').replace(/^\+-/, '-'), 10)
  if (Number.isNaN(n)) return t
  if (!par && /^\d/.test(String(base).trim()) && n >= 8) return sgn(n <= 3 ? -4 : n <= 5 ? -3 : n <= 7 ? -2 : n <= 9 ? -1 : n <= 11 ? 0 : n <= 13 ? 1 : n <= 15 ? 2 : n <= 17 ? 3 : 4)
  return sgn(n)
}

// j: jugador de la mesa. Si trae la ficha completa (leerFichasMesa) la tira también lleva atributos, ataques, conjuros,
// equipo, idioma, trasfondo, retrato, etc. extra.spells: lista de conjuros del juego para completar círculo y CD.
export function stripFromMesaPlayer(j, extra = {}) {
  const mods = Object.fromEntries(MOD_KEYS.map((k) => [k, mesaMod(j.mods?.[k])]))
  // "14 (+2)" -> puntuación 14; si la planilla solo trae el modificador, la puntuación se deriva (10 + 2×mod).
  const scores = Object.fromEntries(MOD_KEYS.map((k) => {
    const raw = String(j.mods?.[k] ?? '').trim()
    const m = raw.match(/^(\d{1,2})(\s*\(|$)/)
    // un número suelto menor que 8 es un modificador, no una puntuación (coherente con mesaMod)
    return [k, m && (m[2] || Number(m[1]) >= 8) ? m[1] : scoreFromMod(mods[k])]
  }))
  const sub = [j.linaje, j.clase, j.titulo && j.titulo !== j.clase ? j.titulo : ''].filter(Boolean).join(' ')
  const claseKey = slugName(j.clase)
  const spells = extra.spells || []
  const conjuros = String(j.conjuros || '').split(/\s*(?:\n|·|,(?![^(]*\)))\s*/).map((x) => x.trim()).filter(Boolean).map((name) => {
    const bare = name.replace(/\([^)]*\)/g, '').trim()
    const sp = spells.find((x) => slugName(x.nombre) === slugName(bare))
    return sp ? spellLine(sp, claseKey) : name
  })
  const rasgos = [
    ...String(j.rasgo || '').split(/\s*·\s*|\n/).map((x) => x.trim()).filter(Boolean),
    j.idiomas ? `Idiomas. ${String(j.idiomas).replace(/\.$/, '')}.` : '',
  ].filter(Boolean)
  const notas = [
    j.trasfondo && `Trasfondo: ${j.trasfondo}`,
    j.deidad && `Deidad: ${j.deidad}`,
    j.oro && `Oro: ${j.oro}`,
    j.jugador && `Jugador: ${j.jugador}`,
  ].filter(Boolean).join(' · ')
  const al = String(j.alineamiento || '').trim().charAt(0).toUpperCase()
  return blankStrip({
    kind: 'pj',
    nombre: j.nombre,
    subtitulo: sub,
    ca: j.ca ? String(j.ca) : '',
    pg: j.pvMax ? String(j.pvMax) : '',
    nv: j.nivel ? String(j.nivel) : '',
    al: ['L', 'N', 'C'].includes(al) ? al : '',
    mv: 'cerca',
    manual: { ...(j.ca ? { ca: true } : {}), ...(j.pvMax ? { pg: true } : {}), mv: true, ...Object.fromEntries(MOD_KEYS.filter((k) => mods[k]).map((k) => [`mods.${k}`, true])) },
    mods,
    scores,
    ataques: splitList(j.ataques).join('\n'),
    conjuros: conjuros.join('\n'),
    rasgos: rasgos.join('\n'),
    equipo: String(j.equipo || '').replace(/\s*\n\s*/g, ', '),
    nota: notas.slice(0, 200),
    image: mesaPortrait(j),
  })
}

// Separa por saltos de línea o " · " (los ataques/conjuros de la planilla vienen en una sola celda).
const splitList = (t) => String(t || '').split(/\s*(?:\n|·)\s*/).map((x) => x.trim()).filter(Boolean)

const modNum = (v) => {
  const n = parseInt(String(v ?? '').replace(/^\+-/, '-'), 10)
  return Number.isNaN(n) ? null : n
}

// "2 tentáculos (cerca) +5 (1d8 + maldición)" -> partes. Si falta el bono pero hay daño, se calcula
// con el modificador de F (cuerpo a cuerpo) o D (a distancia) y se marca como calculado.
export function parseAttack(line, mods = {}) {
  const text = String(line || '').trim()
  const m = text.match(/^(\d+)\s+(.+?)(?:\s*\(([^()]*)\))?(?:\s+([+-]\d+))?(?:\s*\(([^()]*\d+d\d+[^()]*)\))?\s*$/i)
  if (!m) return { text, n: 0, name: text, range: '', bonus: '', dmg: '', computed: false }
  let [, n, name, range, bonus, dmg] = m
  if (!dmg && range && /\d+d\d+/i.test(range)) {
    dmg = range
    range = ''
  }
  let b = bonus || ''
  let computed = false
  if (!b && dmg) {
    const ranged = /distancia|lejos|arco|ballesta|honda|jabalina|arroj|disparo|dardo/i.test(`${name} ${range || ''}`)
    const mod = modNum(ranged ? mods?.D : mods?.F)
    if (mod !== null) {
      b = sgn(mod)
      computed = true
    }
  }
  return { text, n: parseInt(n, 10), name: name.trim(), range: range || '', bonus: b, dmg: dmg || '', computed }
}

// Retratos incluidos en el sitio (public/img). "img:guerrero" se resuelve contra la base del sitio.
export const PORTRAITS = ['bruja', 'brujo', 'caballero-san-ydris', 'elfo', 'enano', 'goblin', 'guerrero', 'humano', 'jinete-desierto', 'ladron', 'lobo-de-mar', 'luchador-foso', 'mago', 'mediano', 'ras-godai', 'sacerdote', 'semiorco', 'vidente']
const slugName = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const isImgRef = (v) => /^data:image\//i.test(v) || /^https?:\/\//i.test(v)

// Imagen de un PJ de la mesa: la de la planilla (URL / Drive / data), el retrato del sitio que nombre la columna,
// o el retrato de su clase o linaje.
export function mesaPortrait(j) {
  const raw = String(j?.imagen || '').trim()
  if (isImgRef(raw)) return raw
  for (const c of [raw, j?.clase, j?.linaje]) {
    const k = slugName(c)
    if (PORTRAITS.includes(k)) return `img:${k}`
  }
  return ''
}

// Resuelve la imagen de una tira: "cloud:ID" usa el mapa de imágenes ya descargadas.
export function resolveStripImage(raw, imgs = {}) {
  const s = String(raw || '').trim()
  if (s.startsWith('cloud:')) return imgs[s.slice(6)] || ''
  if (s.startsWith('img:')) return PORTRAITS.includes(s.slice(4)) ? `${import.meta.env.BASE_URL}img/${s.slice(4)}.webp` : ''
  return resolveCardImage(s)
}

export function cropStyle(crop) {
  const z = Math.max(1, Math.min(3, Number(crop?.z) || 1))
  const x = Math.max(0, Math.min(100, Number(crop?.x ?? 50)))
  const y = Math.max(0, Math.min(100, Number(crop?.y ?? 50)))
  return {
    objectFit: crop?.fit ? 'contain' : 'cover',
    objectPosition: `${x}% ${y}%`,
    transform: z > 1 ? `scale(${z})` : undefined,
    transformOrigin: `${x}% ${y}%`,
  }
}

// Normaliza la tira para imprimir (líneas, imagen resuelta, copias acotadas).
// Peso aproximado del texto del lado MJ, en caracteres con las líneas rellenadas hasta el ancho de una tira
// de 5 por hoja (~34 caracteres). Sirve para decidir cuánto espacio libre queda y qué tamaño de letra usar.
const LINE_CHARS = 34
export function textWeight(s) {
  const wrap = (txt) => lines(txt).reduce((n, l) => n + Math.max(1, Math.ceil(l.length / LINE_CHARS)) * LINE_CHARS, 0)
  const atq = lines(s.ataques).reduce((n, l) => n + Math.max(1, Math.ceil(l.length / LINE_CHARS)) * LINE_CHARS + 20, 0)
  const conj = lines(s.conjuros).length ? wrap(s.conjuros) + LINE_CHARS : 0
  return atq + conj + wrap(s.rasgos) + wrap(s.equipo) + wrap(s.nota)
}

// Tamaño del texto largo (conjuros, talentos, equipo, notas) según cuánto hay: con poco texto crece, con mucho se achica un poco.
export function textScale(weight) {
  if (weight <= 220) return 1.35
  if (weight <= 340) return 1.2
  if (weight <= 460) return 1.1
  if (weight <= 700) return 1
  return 0.92
}

export function renderData(s, imgs = {}) {
  const weight = textWeight(s)
  const scores = Object.fromEntries(MOD_KEYS.map((k) => [k, s.scores?.[k] || scoreFromMod(s.mods?.[k])]))
  return {
    ...s,
    scores,
    weight,
    textK: textScale(weight),
    ataquesList: lines(s.ataques),
    ataquesParsed: lines(s.ataques).map((l) => parseAttack(l, s.mods)),
    conjurosList: lines(s.conjuros),
    rasgosList: lines(s.rasgos),
    equipoText: String(s.equipo || '').trim(),
    imageSrc: resolveStripImage(s.image, imgs),
    copies: Math.max(1, Math.min(20, parseInt(s.qty, 10) || 1)),
  }
}

export function expandStrips(strips, imgs = {}) {
  const out = []
  for (const s of strips || []) {
    const r = renderData(s, imgs)
    for (let i = 1; i <= r.copies; i++) out.push({ ...r, key: `${s.id}::${i}`, copyIndex: i, copyTotal: r.copies })
  }
  return out
}

// Orden de impresión: PJ, PNJ (tiras en blanco) y monstruos; estable, así que el orden de la lista se respeta dentro de cada grupo.
const KIND_ORDER = ['pj', 'blank', 'monster']
export function groupStrips(strips) {
  const rank = (s) => { const i = KIND_ORDER.indexOf(s.kind); return i < 0 ? KIND_ORDER.length : i }
  return strips.map((s, i) => [s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([s]) => s)
}

// Con keepTogether, las copias de una misma criatura no se parten entre hojas (si caben en una hoja).
export function paginateStrips(strips, perPage = STRIPS_PER_PAGE, keepTogether = false) {
  const pages = []
  if (!keepTogether) {
    for (let i = 0; i < strips.length; i += perPage) pages.push(strips.slice(i, i + perPage))
    return pages
  }
  let cur = []
  for (let i = 0; i < strips.length;) {
    const id = strips[i].id
    let j = i
    while (j < strips.length && strips[j].id === id && id !== undefined) j++
    if (j === i) j = i + 1
    const run = strips.slice(i, j)
    if (run.length <= perPage && cur.length + run.length > perPage) {
      pages.push(cur)
      cur = []
    }
    for (const s of run) {
      if (cur.length === perPage) {
        pages.push(cur)
        cur = []
      }
      cur.push(s)
    }
    i = j
  }
  if (cur.length) pages.push(cur)
  return pages
}

export function loadStrips(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(TRACKER_KEY) || 'null')
    if (!Array.isArray(raw)) return []
    return raw.filter((s) => s && typeof s === 'object').map((s) => normalizeStrip(s))
  } catch {
    return []
  }
}

export function saveStrips(list, storage = globalThis.localStorage) {
  try {
    storage?.setItem(TRACKER_KEY, JSON.stringify(list))
  } catch {
    // almacenamiento lleno (imágenes grandes): se ignora, la sesión sigue funcionando
  }
}

// ---- Opciones de impresión -------------------------------------------------------------------
export const PAPERS = { a4: { label: 'A4', w: 297, h: 210 }, letter: { label: 'Carta', w: 279.4, h: 215.9 } }
export const PER_PAGE_OPTIONS = [5, 3, 2]
export const STRIP_STYLES = {
  classic: { label: 'Clásico', hint: 'El diseño de siempre' },
  compact: { label: 'Compacto', hint: 'Letra y cajas más chicas: entra más texto' },
  notes: { label: 'Con espacio para notas', hint: 'Recorta el texto y deja renglones para anotar a mano' },
}
export const FIELD_OPTIONS = [
  ['mods', 'Modificadores'],
  ['meta', 'AL / MV / Moral'],
  ['ataques', 'Ataques'],
  ['conjuros', 'Conjuros'],
  ['rasgos', 'Rasgos / talentos'],
  ['equipo', 'Equipo (PJ)'],
  ['track', 'Casillas de PG y condiciones'],
  ['fill', 'Usar el espacio libre del lado MJ para casillas de PG y condiciones'],
  ['nota', 'Nota del MJ'],
]
export const DEFAULT_FIELDS = { mods: true, meta: true, ataques: true, conjuros: true, rasgos: true, equipo: true, nota: true, track: false, fill: true }
export const DEFAULT_PRINT = { paper: 'a4', perPage: 5, ink: 'color', style: 'classic', guides: true, group: true, fields: DEFAULT_FIELDS }
export const PRINT_KEY = 'sombraoscura_strip_print_v1'
const MARGIN = 7

export function cleanFields(f = {}) {
  const src = f && typeof f === 'object' ? f : {}
  return Object.fromEntries(Object.keys(DEFAULT_FIELDS).map((k) => [k, src[k] === undefined ? DEFAULT_FIELDS[k] : Boolean(src[k])]))
}

export function cleanPrintOptions(o = {}) {
  return {
    paper: PAPERS[o.paper] ? o.paper : DEFAULT_PRINT.paper,
    perPage: PER_PAGE_OPTIONS.includes(Number(o.perPage)) ? Number(o.perPage) : DEFAULT_PRINT.perPage,
    ink: o.ink === 'bw' ? 'bw' : 'color',
    style: STRIP_STYLES[o.style] ? o.style : 'classic',
    guides: o.guides !== false,
    group: o.group !== false,
    fields: cleanFields(o.fields),
  }
}

// Medidas (mm) de la hoja y de cada tira. Con menos tiras por hoja cada una es más ancha y la letra crece.
// El estilo compacto reduce la letra; "notes" la deja como el clásico y reserva renglones al final.
export function printLayout(opts) {
  const o = cleanPrintOptions(opts)
  const pg = PAPERS[o.paper]
  const usableW = pg.w - MARGIN * 2
  const stripH = Math.floor(pg.h - MARGIN * 2 - 4)
  const width = Math.min(o.perPage === 5 ? 56 : o.perPage === 3 ? 88 : 120, Math.floor(usableW / o.perPage))
  const base = o.perPage === 5 ? 1 : o.perPage === 3 ? 1.3 : 1.5
  const k = o.style === 'compact' ? Math.round(base * 0.85 * 100) / 100 : base
  return { ...o, pageW: pg.w, pageH: pg.h, margin: MARGIN, stripW: width, stripH, k, pageRule: `@page { size: ${pg.w}mm ${pg.h}mm; margin: ${MARGIN}mm; }` }
}

export function loadPrintOptions(storage = globalThis.localStorage) {
  try {
    return cleanPrintOptions(JSON.parse(storage?.getItem(PRINT_KEY) || 'null') || {})
  } catch {
    return { ...DEFAULT_PRINT }
  }
}

export function savePrintOptions(o, storage = globalThis.localStorage) {
  try {
    storage?.setItem(PRINT_KEY, JSON.stringify(cleanPrintOptions(o)))
  } catch { /* sin almacenamiento */ }
}

// ---- Sets guardados, export/import ------------------------------------------------------------
export function newSet(name, strips, print) {
  return { id: newId(), name: String(name || '').trim().slice(0, 80) || 'Set sin nombre', strips: strips || [], print: cleanPrintOptions(print), updatedAt: Date.now() }
}

export function cleanSet(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.strips)) return null
  const strips = raw.strips
    .filter((s) => s && typeof s === 'object')
    .map((s) => normalizeStrip(s))
  return {
    id: String(raw.id || newId()).slice(0, 120),
    name: String(raw.name || 'Set importado').trim().slice(0, 80) || 'Set importado',
    strips,
    print: cleanPrintOptions(raw.print),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  }
}

export function loadSets(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(SETS_KEY) || 'null')
    return Array.isArray(raw) ? raw.map(cleanSet).filter(Boolean) : []
  } catch {
    return []
  }
}

export function saveSets(list, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SETS_KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function mergeSets(local = [], cloud = []) {
  const map = new Map()
  for (const s of local) map.set(s.id, s)
  for (const s of cloud) {
    const cur = map.get(s.id)
    if (!cur || (s.updatedAt || 0) >= (cur.updatedAt || 0)) map.set(s.id, s)
  }
  return [...map.values()].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
}

// Las imágenes "cloud:ID" se embeben (imgs = id -> data URL) para que el archivo sirva en cualquier cuenta.
export function exportSetJson(set, imgs = {}) {
  const strips = (set.strips || []).map((s) => {
    if (String(s.image || '').startsWith('cloud:')) return { ...s, image: imgs[s.image.slice(6)] || '' }
    return s
  })
  return JSON.stringify({ format: EXPORT_FORMAT, version: 1, set: { ...set, strips } }, null, 2)
}

export function parseSetJson(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido')
  }
  const raw = data?.format === EXPORT_FORMAT ? data.set : Array.isArray(data) ? { name: 'Tiras importadas', strips: data } : null
  const set = cleanSet(raw)
  if (!set) throw new Error('El archivo no parece un set de tiras de Sombraoscura')
  // id nuevo: importar nunca pisa un set existente
  return { ...set, id: newId(), updatedAt: Date.now() }
}

// ---- Desde el tracker de Combate ---------------------------------------------------------------
// fila: { nombre, bando, pv, pvMax, ca, monsterId }; monsters: lista del Bestiario (incluye homebrew)
export function stripFromCombatRow(fila, monsters = []) {
  const m = fila.monsterId ? monsters.find((x) => x.id === fila.monsterId) : null
  const base = m ? stripFromMonster(m) : blankStrip({ kind: fila.bando === 'pj' ? 'pj' : 'blank' })
  const hasPv = Number(fila.pvMax) > 0
  return {
    ...base,
    nombre: fila.nombre || base.nombre,
    ca: fila.ca ? String(fila.ca) : base.ca,
    pg: hasPv ? String(fila.pvMax) : base.pg,
    pgActual: hasPv ? String(Math.max(0, Number(fila.pv) || 0)) : '',
  }
}

export function appendStrips(list, storage = globalThis.localStorage) {
  const cur = loadStrips(storage)
  saveStrips([...cur, ...list], storage)
  return list.length
}

// ---- Reordenar ---------------------------------------------------------------------------------
// Mueve la tira `id` a la posición de la tira `targetId` (antes de ella). Si no existen, devuelve la lista igual.
export function moveStrip(list, id, targetId) {
  const from = list.findIndex((s) => s.id === id)
  const to = list.findIndex((s) => s.id === targetId)
  if (from < 0 || to < 0 || from === to) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function shiftStrip(list, id, delta) {
  const from = list.findIndex((s) => s.id === id)
  const to = from + delta
  if (from < 0 || to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

// ---- Plantillas de encuentro -------------------------------------------------------------------
export const ENCOUNTERS_KEY = 'sombraoscura_strip_encounters_v1'
const NUM_WORDS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }
const fold = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const singular = (w) => w.replace(/(ces)$/, 'z').replace(/(es)$/, '').replace(/s$/, '')
const stem = (t) => fold(t).split(/\s+/).map(singular).join(' ')

// "3 goblins y un jefe" -> [{ qty: 3, text: 'goblins' }, { qty: 1, text: 'jefe' }]
export function parseEncounterText(text) {
  const parts = String(text || '').split(/\s*(?:,|;|\by\b|\be\b|\+|\n)\s*/i).map((x) => x.trim()).filter(Boolean)
  const out = []
  for (const part of parts) {
    const m = part.match(/^(\d{1,2}|[a-záéíóú]+)\s*[x×]?\s+(.+)$/i)
    let qty = 1
    let name = part
    if (m) {
      const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : NUM_WORDS[fold(m[1])]
      if (n) {
        qty = n
        name = m[2]
      }
    }
    name = name.replace(/^(el|la|los|las|un|una)\s+/i, '').trim()
    if (name) out.push({ qty: Math.max(1, Math.min(20, qty)), text: name })
  }
  return out
}

// Busca el monstruo cuyo nombre coincide con el texto (exacto > empieza con > contiene), tolerando plurales.
export function matchMonster(text, monsters) {
  const t = stem(text)
  if (!t) return null
  const scored = monsters.map((m) => {
    const n = stem(m.nombre)
    if (n === t) return [3, m]
    if (n.startsWith(t) || t.startsWith(n)) return [2, m]
    if (n.includes(t)) return [1, m]
    return [0, m]
  }).filter(([sc]) => sc > 0)
  scored.sort((a, b) => b[0] - a[0] || a[1].nombre.length - b[1].nombre.length)
  return scored[0]?.[1] || null
}

// Plantilla: { id, name, items: [{ monsterId, qty }] }. Devuelve las tiras (una por monstruo, con qty copias) y lo no encontrado.
export function stripsFromEncounter(items, monsters) {
  const strips = []
  const missing = []
  for (const it of items || []) {
    const m = monsters.find((x) => x.id === it.monsterId)
    if (!m) {
      missing.push(it.monsterId || it.text || '?')
      continue
    }
    strips.push({ ...stripFromMonster(m), qty: Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1)) })
  }
  return { strips, missing }
}

export function itemsFromText(text, monsters) {
  const items = []
  const missing = []
  for (const p of parseEncounterText(text)) {
    const m = matchMonster(p.text, monsters)
    if (m) items.push({ monsterId: m.id, qty: p.qty })
    else missing.push(p.text)
  }
  return { items, missing }
}

export function newEncounter(name, items) {
  return {
    id: newId(),
    name: String(name || '').trim().slice(0, 80) || 'Encuentro sin nombre',
    items: (items || []).map((i) => ({ monsterId: String(i.monsterId), qty: Math.max(1, Math.min(20, parseInt(i.qty, 10) || 1)) })),
    updatedAt: Date.now(),
  }
}

export function loadEncounters(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(ENCOUNTERS_KEY) || 'null')
    if (!Array.isArray(raw)) return []
    return raw.filter((e) => e && typeof e === 'object' && Array.isArray(e.items)).map((e) => ({ ...newEncounter(e.name, e.items), id: String(e.id || newId()), updatedAt: Number(e.updatedAt) || 0 }))
  } catch {
    return []
  }
}

export function saveEncounters(list, storage = globalThis.localStorage) {
  try {
    storage?.setItem(ENCOUNTERS_KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

// ---- Biblioteca de ilustraciones ---------------------------------------------------------------
// Une las imágenes de la caché (nube) y las locales embebidas en tiras: [{ ref, src, names }].
// `ref` es el valor que se guarda en strip.image ("cloud:ID" o la data URL).
export function buildImageLibrary(imgs = {}, strips = []) {
  const byRef = new Map()
  const add = (ref, src) => { if (src && !byRef.has(ref)) byRef.set(ref, { ref, src, names: [] }) }
  for (const id of Object.keys(imgs).reverse()) add(`cloud:${id}`, imgs[id])
  for (const s of strips) {
    const v = String(s.image || '')
    if (/^data:image\//i.test(v)) add(v, v)
  }
  for (const s of strips) {
    const e = byRef.get(String(s.image || ''))
    if (e) e.names.push(s.nombre || '(sin nombre)')
  }
  return [...byRef.values()]
}

export function filterImageLibrary(lib, q) {
  const nq = fold(q)
  if (!nq) return lib
  return lib.filter((e) => e.names.some((n) => fold(n).includes(nq)))
}

// ---- Seguimiento a mano: casillas de PG y condiciones -------------------------------------------
export const CONDITIONS = ['Aturdido', 'Cegado', 'Envenenado', 'Paralizado', 'Asustado', 'Caído']
export const MAX_HP_BOXES = 40

// Cantidad de casillas de PG a imprimir ("39" -> 39, "1d8" o vacío -> 0). Acotada para que entren en la tira.
export function hpBoxCount(pg) {
  const m = String(pg ?? '').trim().match(/^\d{1,3}$/)
  return m ? Math.min(MAX_HP_BOXES, parseInt(m[0], 10)) : 0
}

// ---- Edición de la lista ---------------------------------------------------------------------------
export function duplicateStrip(list, id) {
  const i = list.findIndex((s) => s.id === id)
  if (i < 0) return list
  const copy = { ...normalizeStrip(list[i]), id: newId() }
  const next = [...list]
  next.splice(i + 1, 0, copy)
  return next
}

const numLevel = (s) => {
  const n = parseFloat(String(s.nv ?? ''))
  return Number.isNaN(n) ? -1 : n
}

export function sortStrips(list, by = 'nombre') {
  const key = {
    nombre: (a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'),
    nv: (a, b) => numLevel(b) - numLevel(a) || String(a.nombre).localeCompare(String(b.nombre), 'es'),
    tipo: (a, b) => ['pj', 'monster', 'blank'].indexOf(a.kind) - ['pj', 'monster', 'blank'].indexOf(b.kind) || String(a.nombre).localeCompare(String(b.nombre), 'es'),
  }[by] || (() => 0)
  return [...list].sort(key)
}

// ---- Plantillas de PNJ -------------------------------------------------------------------------------
// Arquetipos genéricos con estadísticas sugeridas al estilo de los PNJ de Shadowdark (NV 0-1, pocos PG).
// Son un punto de partida: se pueden editar en la tira. (Guardia, Bandido, Acólito y Cultista ya están en el Bestiario.)
export const NPC_TEMPLATES = [
  { id: 'aldeano', nombre: 'Aldeano', nv: '0', ca: '10', pg: '2', al: 'N', mods: { F: '+0', D: '+0', C: '+0', I: '+0', S: '+0', Ca: '+0' }, ataques: '1 herramienta o garrote +0 (1d4)', rasgos: 'Huye ante el peligro (moral CD 12).' },
  { id: 'mercader', nombre: 'Mercader', nv: '0', ca: '10', pg: '3', al: 'N', mods: { F: '+0', D: '+0', C: '+0', I: '+1', S: '+1', Ca: '+2' }, ataques: '1 daga +0 (1d4)', rasgos: 'Regatea. Lleva monedas y mercancía; paga por protección.' },
  { id: 'tabernero', nombre: 'Tabernero', nv: '0', ca: '10', pg: '4', al: 'N', mods: { F: '+1', D: '+0', C: '+1', I: '+0', S: '+1', Ca: '+1' }, ataques: '1 garrote bajo la barra +1 (1d4)', rasgos: 'Conoce rumores del pueblo.' },
  { id: 'noble', nombre: 'Noble', nv: '1', ca: '11', pg: '4', al: 'L', mods: { F: '+0', D: '+1', C: '+0', I: '+1', S: '+0', Ca: '+2' }, ataques: '1 estoque +1 (1d6)', rasgos: 'Acompañado por 1d4 guardias. Soborno o intimidación con ventaja social.' },
  { id: 'explorador', nombre: 'Explorador', nv: '1', ca: '12', pg: '5', al: 'N', mods: { F: '+0', D: '+2', C: '+0', I: '+0', S: '+1', Ca: '+0' }, ataques: '1 daga +1 (1d4) o 1 arco corto (lejos) +2 (1d4)', rasgos: 'Sigilo: ventaja al esconderse en el campo.' },
  { id: 'ladron', nombre: 'Ladrón', nv: '1', ca: '12', pg: '4', al: 'C', mods: { F: '+0', D: '+2', C: '+0', I: '+0', S: '+0', Ca: '+0' }, ataques: '1 daga +2 (1d4)', rasgos: 'Ataque furtivo. Hace un dado adicional de daño si el objetivo no lo detecta.' },
  { id: 'sacerdote-pnj', nombre: 'Sacerdote', nv: '2', ca: '12', pg: '9', al: 'L', mods: { F: '+0', D: '+0', C: '+1', I: '+0', S: '+2', Ca: '+1' }, ataques: '1 maza +1 (1d6)', rasgos: 'Toque Sanador (Conjuro SAB). CD 11. Cura a una criatura hasta cerca 1d4 PG.' },
  { id: 'veterano', nombre: 'Soldado veterano', nv: '2', ca: '15', pg: '10', al: 'N', mods: { F: '+2', D: '+0', C: '+1', I: '+0', S: '+0', Ca: '+0' }, ataques: '1 espada +3 (1d8)', rasgos: 'Cota de malla y escudo. Moral CD 12.' },
]

export function stripFromNpcTemplate(t) {
  return blankStrip({
    kind: 'blank',
    nombre: t.nombre,
    subtitulo: 'PNJ · estadísticas sugeridas (editables)',
    ca: t.ca,
    pg: t.pg,
    nv: t.nv,
    al: t.al,
    mv: 'cerca',
    moral: 'CD 15 SAB',
    mods: { ...t.mods },
    ataques: t.ataques,
    rasgos: t.rasgos,
  })
}

// ¿Sobra espacio en el lado MJ para las casillas de PG y condiciones? Con tiras más anchas entra más texto por línea y con letra
// más grande menos; la cota (~260) sale de medir el bloque de casillas (unos 18 mm) contra el alto útil del lado MJ.
export function hasRoomForTrack(weight, layout) {
  const w = Number(layout?.stripW) || 56
  const k = Number(layout?.k) || 1
  return (weight * k * k * 56) / w <= 260
}
