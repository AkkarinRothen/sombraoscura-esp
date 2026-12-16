// Tiras plegables de seguimiento de combate (estilo "carpa"): lógica pura.
// Cada tira tiene lado MJ (stats de Shadowdark, rotado 180°) y lado jugadores (nombre + ilustración).
import { parseMonsterStats, resolveCardImage } from './monsterCards'

export const TRACKER_KEY = 'sombraoscura_trackers_v1'
export const STRIPS_PER_PAGE = 5
export const MOD_KEYS = ['F', 'D', 'C', 'I', 'S', 'Ca']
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
    nv: '',
    al: '',
    mv: '',
    mods: { F: '', D: '', C: '', I: '', S: '', Ca: '' },
    ataques: '',
    rasgos: '',
    nota: '',
    image: '',
    qty: 1,
    ...patch,
  }
}

// Separa "2 tentáculos +5 (1d8) o 1 cola +5 (3d6)" en una línea por ataque.
export function splitAttacks(atq) {
  return String(atq || '')
    .split(/\s+o\s+(?=\d)/i)
    .map((x) => x.trim())
    .filter(Boolean)
}

export function stripFromMonster(m) {
  const st = parseMonsterStats(m)
  return blankStrip({
    kind: 'monster',
    nombre: m.nombre || '',
    ca: st.caText === '—' ? '' : st.caText,
    pg: st.pgText === '—' ? '' : st.pgText,
    nv: m.nv === undefined || m.nv === null ? '' : String(m.nv),
    al: m.al || '',
    mv: st.mv || '',
    mods: st.mods ? { ...st.mods } : { F: '', D: '', C: '', I: '', S: '', Ca: '' },
    ataques: st.atq ? splitAttacks(st.atq).join('\n') : (st.structured ? '' : st.fallbackRaw),
    rasgos: (Array.isArray(m.rasgos) ? m.rasgos : []).join('\n'),
  })
}

// pj: personaje guardado del Creador; D: resultado de derivados(); armas: resultado de armasEquipo()
export function stripFromPj(pj, D, armas = []) {
  const m = D?.m || {}
  const ataques = armas.map((a) => `${a.nombre} ${a.atq} (${a.dado}${a.dmg || ''})`.replace(/\s+/g, ' ').trim())
  return blankStrip({
    kind: 'pj',
    nombre: pj.nombre || '',
    subtitulo: [D?.lin?.nombre, D?.titulo].filter(Boolean).join(' · '),
    ca: D ? String(D.ca) : '',
    pg: pj.pg ? String(pj.pg) : '',
    nv: String(pj.nivel ?? 1),
    al: pj.alineamiento ? String(pj.alineamiento).charAt(0).toUpperCase() : '',
    mods: {
      F: sgn(m.fue ?? 0), D: sgn(m.des ?? 0), C: sgn(m.con ?? 0),
      I: sgn(m.int ?? 0), S: sgn(m.sab ?? 0), Ca: sgn(m.car ?? 0),
    },
    ataques: ataques.join('\n'),
    rasgos: (pj.talentos || []).map((t) => t.texto || t.nombre || '').filter(Boolean).join('\n'),
    image: /^data:image\//i.test(pj.imagen || '') || /^https?:\/\//i.test(pj.imagen || '') ? pj.imagen : '',
  })
}

export function stripFromMesaPlayer(j) {
  return blankStrip({
    kind: 'pj',
    nombre: j.nombre,
    ca: j.ca ? String(j.ca) : '',
    pg: j.pvMax ? String(j.pvMax) : '',
  })
}

// Normaliza la tira para imprimir (líneas, imagen resuelta, copias acotadas).
export function renderData(s) {
  return {
    ...s,
    ataquesList: lines(s.ataques),
    rasgosList: lines(s.rasgos),
    imageSrc: resolveCardImage(s.image),
    copies: Math.max(1, Math.min(20, parseInt(s.qty, 10) || 1)),
  }
}

export function expandStrips(strips) {
  const out = []
  for (const s of strips || []) {
    const r = renderData(s)
    for (let i = 1; i <= r.copies; i++) out.push({ ...r, key: `${s.id}::${i}`, copyIndex: i, copyTotal: r.copies })
  }
  return out
}

export function paginateStrips(strips, perPage = STRIPS_PER_PAGE) {
  const pages = []
  for (let i = 0; i < strips.length; i += perPage) pages.push(strips.slice(i, i + perPage))
  return pages
}

export function loadStrips(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(TRACKER_KEY) || 'null')
    if (!Array.isArray(raw)) return []
    return raw.filter((s) => s && typeof s === 'object').map((s) => blankStrip({ ...s, mods: { ...blankStrip().mods, ...(s.mods || {}) } }))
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
