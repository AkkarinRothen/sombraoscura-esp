// Trae al simulador los personajes del Creador (guardados en el navegador, en la cuenta o en un JSON)
// con el mismo formato de ficha que leen los personajes de la mesa (ver leerFichasMesa).

export const ROSTER_KEY = 'sombraoscura_pjs_v1'
export const BORRADOR_KEY = 'sombraoscura_pj_v1'
export const KEY_IMPORTADOS = 'sombraoscura_sim_pjs_v1'

const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`)

export function esPjCreador(pj) {
  return !!pj && typeof pj === 'object' && !!pj.stats && typeof pj.stats === 'object' && Number.isFinite(Number(pj.stats.fue))
}

// helpers: { derivados, armasEquipo, conjurosDe, itemInfo } de Creator.jsx (se pasan para poder probarlo y cargarlo bajo demanda).
export function fichaDeCreador(pj, helpers) {
  const { derivados, armasEquipo, conjurosDe, itemInfo } = helpers
  const D = derivados(pj)
  const pg = Math.max(1, parseInt(pj.pg, 10) || 1)
  const rasgo = [
    D.lin && `${D.lin.rasgo[0]}${pj.linaje === 'elfo' ? ` (+1 ${D.agudezaEf})` : ''} (${D.lin.rasgo[1]})`,
    D.maesArma && `Maestría: ${D.maesArma} (+${D.maesBonus})`,
    ...(pj.talentos || []).map((t) => t.texto),
  ].filter(Boolean).join(' · ')
  const equipo = (pj.items || []).map((it) => {
    const inf = itemInfo(it)
    return inf ? `${inf.nombre}${it.cant > 1 ? ` ×${it.cant}` : ''}` : ''
  }).filter(Boolean).join(', ')
  const nombre = (pj.nombre || '').trim() || `${D.lin?.nombre || 'Aventurero'} ${D.cl?.nombre || ''}`.trim()
  return {
    nombre,
    linaje: D.lin?.nombre || '',
    clase: D.esNv0 ? 'Nivel 0' : (D.cl?.nombre || ''),
    nivel: String(D.nivel),
    pvMax: pg,
    pv: pg,
    ca: D.ca,
    mods: { F: sgn(D.m.fue), D: sgn(D.m.des), C: sgn(D.m.con), I: sgn(D.m.int), S: sgn(D.m.sab), Ca: sgn(D.m.car) },
    ataques: [
      ...armasEquipo(pj, D).map((a) => `${a.nombre}${a.maestra ? ' ★' : ''} ${a.atq} (${a.dado}${a.dmg})`),
      ...(D.dadosFurtivo ? [`Ataque furtivo +${D.dadosFurtivo}d`] : []),
    ].join(' · '),
    conjuros: D.atributoConj ? conjurosDe(pj).map((s) => s.nombre).join(', ') : '',
    equipo,
    rasgo,
    jugador: '',
    imagen: /^(https?:\/\/|data:image\/)/i.test(pj.imagen || '') ? pj.imagen : '',
  }
}

function leerLista(storage, key) {
  try { const a = JSON.parse(storage.getItem(key) || 'null'); return Array.isArray(a) ? a : [] } catch { return [] }
}

// Personajes guardados en este navegador: «Mis PJ» del Creador (que ya incluye los de la cuenta cuando se inició sesión),
// el borrador que está abierto y los JSON importados al simulador. Devuelve [{ origen, pj }].
export function leerPjsGuardados(storage = globalThis.localStorage) {
  if (!storage) return []
  const salida = []
  const vistos = new Set()
  const agregar = (origen, pj) => {
    if (!esPjCreador(pj)) return
    const id = pj.uid || `${pj.nombre}|${pj.clase}|${pj.nivel}`
    if (vistos.has(id)) return
    vistos.add(id)
    salida.push({ origen, pj })
  }
  leerLista(storage, ROSTER_KEY).forEach((pj) => agregar('Mis PJ', pj))
  try {
    const b = JSON.parse(storage.getItem(BORRADOR_KEY) || 'null')
    if (b && b.clase && (b.nombre || '').trim()) agregar('Borrador', b)
  } catch { /* borrador ilegible */ }
  leerLista(storage, KEY_IMPORTADOS).forEach((pj) => agregar('JSON', pj))
  return salida
}

// Acepta el texto de un archivo .json del Creador (un personaje o una lista) y devuelve los personajes válidos.
export function leerJsonPjs(texto) {
  let data
  try { data = JSON.parse(texto) } catch { return { pjs: [], invalidos: 1 } }
  const lista = Array.isArray(data) ? data : [data]
  const pjs = lista.filter(esPjCreador)
  return { pjs, invalidos: lista.length - pjs.length }
}

// Evita nombres repetidos (el motor identifica a cada combatiente por su nombre).
export function nombreUnico(nombre, usados) {
  if (!usados.has(nombre)) { usados.add(nombre); return nombre }
  let i = 2
  while (usados.has(`${nombre} (${i})`)) i += 1
  const n = `${nombre} (${i})`
  usados.add(n)
  return n
}

export async function cargarHelpersCreador() {
  const m = await import('./Creator')
  return { derivados: m.derivados, armasEquipo: m.armasEquipo, conjurosDe: m.conjurosDe, itemInfo: m.itemInfo }
}
