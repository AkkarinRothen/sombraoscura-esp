import { describe, expect, it } from 'vitest'
import { acotarZoom, marcasPasos, rastros } from './combatEscena'

const reg = [
  { ronda: 1, texto: '— Ronda 1 —', estado: [{ nombre: 'A', x: 0, y: 0 }, { nombre: 'B', x: 3, y: 1 }] },
  { ronda: 1, texto: 'A se mueve', estado: [{ nombre: 'A', x: 1, y: 0 }, { nombre: 'B', x: 3, y: 1 }] },
  { ronda: 1, texto: 'B cae', evento: 'caida', estado: [{ nombre: 'A', x: 1, y: 0 }, { nombre: 'B', x: 3, y: 1, ausente: true }] },
  { ronda: 2, texto: '— Ronda 2 —', estado: [{ nombre: 'A', x: 1, y: 0 }] },
  { ronda: 2, texto: 'B muere', evento: 'muerte', estado: [{ nombre: 'A', x: 1, y: 0 }] },
]

describe('rastros', () => {
  it('detecta quien se movió', () => {
    expect(rastros(reg, 1)).toEqual([{ nombre: 'A', desde: [0, 0], hasta: [1, 0] }])
  })
  it('sin movimiento o en el primer cuadro devuelve vacío', () => {
    expect(rastros(reg, 0)).toEqual([])
    expect(rastros(reg, 2)).toEqual([])
  })
})

describe('marcasPasos', () => {
  it('marca rondas y hechos clave', () => {
    const m = marcasPasos(reg)
    expect(m.map((x) => [x.k, x.tipo])).toEqual([[0, 'ronda'], [2, 'caida'], [3, 'ronda'], [4, 'muerte']])
  })
})

describe('acotarZoom', () => {
  it('limita el zoom', () => {
    expect(acotarZoom(5)).toBe(1.8)
    expect(acotarZoom(0.1)).toBe(0.6)
    expect(acotarZoom(1.234)).toBe(1.23)
  })
})

import { vistaSinMapa, posSinMapa } from './combatEscena'
describe('escena sin mapa', () => {
  it('reparte las fichas en filas sin superponerlas', () => {
    const v = vistaSinMapa(5, 12)
    expect(v.cols).toBe(8)
    expect(v.filasM).toBe(2)
    expect(v.rows).toBe(v.filasM + v.filasP)
    const vistos = new Set()
    for (let n = 0; n < 12; n++) { const p = posSinMapa(v, 'monstruo', n); vistos.add(`${p.x},${p.y}`); expect(p.y).toBeLessThan(v.filasM) }
    for (let n = 0; n < 5; n++) { const p = posSinMapa(v, 'pj', n); vistos.add(`${p.x},${p.y}`); expect(p.y).toBeGreaterThanOrEqual(v.filasM) }
    expect(vistos.size).toBe(17)
  })
})
