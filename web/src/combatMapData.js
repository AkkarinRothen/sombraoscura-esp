import { posicionPorDefecto } from './combatSim'

export const MAPA_TAMANOS = { '6x3': [6, 3], '8x4': [8, 4], '10x5': [10, 5] }
export function mapaVacio(cols = 8, rows = 4) {
  return { cols, rows, terreno: Array.from({ length: rows }, () => Array(cols).fill('l')), pos: {} }
}

// Posición de cada ficha: la que el usuario fijó o la que le corresponde por defecto (PJ a la izquierda, monstruos a la derecha).
export function resolverPosiciones(mapa, fichas) {
  const lado = { pj: 0, monstruo: 0 }
  const out = {}
  fichas.forEach((f) => {
    const guardada = mapa.pos[f.nombre]
    const ok = guardada && guardada.x < mapa.cols && guardada.y < mapa.rows && mapa.terreno[guardada.y]?.[guardada.x] !== 'm'
    out[f.nombre] = ok ? guardada : posicionPorDefecto(f.bando, lado[f.bando], mapa.cols, mapa.rows)
    lado[f.bando] += 1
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

