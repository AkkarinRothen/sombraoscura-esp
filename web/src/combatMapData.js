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

