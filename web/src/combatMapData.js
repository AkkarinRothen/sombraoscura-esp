import { celdaLibreCerca, posicionPorDefecto } from './combatSim'

export const MAPA_TAMANOS = { '6x3': [6, 3], '8x4': [8, 4], '10x5': [10, 5] }
export function mapaVacio(cols = 8, rows = 4) {
  return { cols, rows, terreno: Array.from({ length: rows }, () => Array(cols).fill('l')), pos: {} }
}

// Posición de cada ficha: la que el usuario fijó o la que le corresponde por defecto (PJ a la izquierda, monstruos a la derecha).
export function resolverPosiciones(mapa, fichas) {
  const lado = { pj: 0, monstruo: 0 }
  const out = {}
  const usadas = new Set()
  // Una ficha por casilla: primero respetan su sitio las que tienen una posición guardada; el resto va a su sitio por defecto o a la casilla libre más cercana.
  const guardadaDe = (f) => { const g = mapa.pos?.[f.nombre]; return g && g.x < mapa.cols && g.y < mapa.rows && mapa.terreno[g.y]?.[g.x] !== 'm' ? g : null }
  fichas.forEach((f) => { const g = guardadaDe(f); if (g && !usadas.has(`${g.x},${g.y}`)) { out[f.nombre] = { x: g.x, y: g.y }; usadas.add(`${g.x},${g.y}`) } })
  fichas.forEach((f) => {
    const n = lado[f.bando]++
    if (out[f.nombre]) return
    const base = guardadaDe(f) || posicionPorDefecto(f.bando, n, mapa.cols, mapa.rows)
    const p = celdaLibreCerca(mapa.terreno, mapa.cols, mapa.rows, base, usadas)
    out[f.nombre] = p
    usadas.add(`${p.x},${p.y}`)
  })
  return out
}

export function aMapaMotor(mapa, fichas) {
  return { cols: mapa.cols, rows: mapa.rows, terreno: mapa.terreno, posiciones: resolverPosiciones(mapa, fichas) }
}


// Plantillas de terreno (l libre, c cobertura, m muro, e paso estrecho).
export const PLANTILLAS = {
  abierto: { nombre: 'Campo abierto', filas: ['llllllll', 'llllllll', 'llllllll', 'llllllll'] },
  puerta: { nombre: 'Puerta en un muro', filas: ['lllmllll', 'lllellll', 'lllmllll', 'lllmllll'] },
  pilares: { nombre: 'Sala con pilares', filas: ['lllllcll', 'lllmllll', 'llllmlll', 'llclllll'] },
  barricada: { nombre: 'Barricada central', filas: ['lllcllll', 'lllcllll', 'lllcllll', 'lllcllll'] },
  pasillo: { nombre: 'Pasillo con cuello de botella', filas: ['mmmmmmmmmm', 'llllllllll', 'lllllellll', 'llllllllll', 'mmmmmmmmmm'] },
}

export function mapaDePlantilla(clave) {
  const filas = PLANTILLAS[clave].filas
  return { cols: filas[0].length, rows: filas.length, terreno: filas.map((f) => f.split('')), pos: {} }
}

// Qué efecto mostrar sobre el objetivo en cada paso del registro.
export function efectoDe(cuadro, i) {
  if (!cuadro?.evento || !cuadro.a) return null
  const key = `${i}-${cuadro.evento}`
  if (cuadro.evento === 'ataque') return cuadro.impacta ? { tipo: cuadro.critico ? 'critico' : 'impacto', texto: cuadro.critico ? '¡CRÍTICO!' : '¡Impacto!', key, golpe: true } : { tipo: 'falla', texto: 'Falla', key }
  if (cuadro.evento === 'dano') return { tipo: cuadro.critico ? 'critico' : 'dano', texto: `−${cuadro.dano}`, key, golpe: true }
  if (cuadro.evento === 'cura') return { tipo: 'cura', texto: `+${cuadro.cura}`, key }
  if (cuadro.evento === 'caida') return { tipo: 'caida', texto: '¡Cae!', key }
  if (cuadro.evento === 'muerte') return { tipo: 'muerte', texto: '✝', key }
  return null
}


// Cuadrícula automática para una imagen propia: con `cols` zonas de ancho, las filas siguen la proporción de la imagen.
export function cuadriculaParaImagen(ancho, alto, cols = 10) {
  const c = Math.max(3, Math.min(14, Math.round(cols)))
  if (!(ancho > 0) || !(alto > 0)) return { cols: c, rows: Math.max(2, Math.round(c / 2)) }
  return { cols: c, rows: Math.max(2, Math.min(10, Math.round((c * alto) / ancho))) }
}

// Cambia el tamaño conservando el terreno que cabe (lo nuevo es libre) y las fichas que siguen dentro.
export function redimensionarMapa(mapa, cols, rows) {
  const c = Math.max(3, Math.min(14, cols))
  const r = Math.max(2, Math.min(10, rows))
  const terreno = Array.from({ length: r }, (_, y) => Array.from({ length: c }, (_, x) => mapa.terreno[y]?.[x] || 'l'))
  const pos = Object.fromEntries(Object.entries(mapa.pos || {}).filter(([, p]) => p.x < c && p.y < r && terreno[p.y][p.x] !== 'm'))
  return { ...mapa, cols: c, rows: r, terreno, pos }
}

// Pinta una zona con el pincel; los muros no se ponen sobre una ficha.
export function pintarZona(mapa, x, y, pincel, ocupadas = []) {
  if (!mapa.terreno[y] || mapa.terreno[y][x] == null || mapa.terreno[y][x] === pincel) return mapa
  if (pincel === 'm' && ocupadas.some((p) => p.x === x && p.y === y)) return mapa
  return { ...mapa, terreno: mapa.terreno.map((f, j) => (j === y ? f.map((t, i) => (i === x ? pincel : t)) : f)) }
}

// Biblioteca de mapas guardados en este navegador.
export const KEY_MAPAS = 'sombraoscura_sim_mapas_v1'
export function leerMapas(storage = globalThis.localStorage) {
  try {
    const a = JSON.parse(storage?.getItem(KEY_MAPAS) || '[]')
    return Array.isArray(a) ? a.filter((m) => m && m.id && Array.isArray(m.terreno) && m.cols > 0 && m.rows > 0) : []
  } catch { return [] }
}
export function guardarMapas(lista, storage = globalThis.localStorage) {
  try { storage.setItem(KEY_MAPAS, JSON.stringify(lista)); return true } catch { return false }
}
export function nuevoRegistroMapa(nombre, mapa) {
  const { pos: _pos, ...resto } = mapa
  return { id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, nombre: String(nombre || 'Mapa sin nombre').trim().slice(0, 40) || 'Mapa sin nombre', ...resto }
}
