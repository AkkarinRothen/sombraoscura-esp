import { describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import cs1Monsters from './cs1Monsters.json'
import cs2Monsters from './cs2Monsters.json'
import cs3Monsters from './cs3Monsters.json'
import spells from './spells.json'
import cs1Spells from './cs1Spells.json'
import cs3Spells from './cs3Spells.json'
import treasures from './treasures.json'

const noVacio = (s) => typeof s === 'string' && s.trim().length > 0
const numOAsterisco = (v) => (Number.isInteger(v) && v >= 0) || v === '*'
const idsUnicos = (arr) => new Set(arr.map((x) => x.id)).size === arr.length

describe('validación de datos: monstruos', () => {
  const sets = { core: monsters, cs1: cs1Monsters, cs2: cs2Monsters, cs3: cs3Monsters }
  for (const [nombre, lista] of Object.entries(sets)) {
    it(`${nombre}: ids únicos y campos obligatorios`, () => {
      expect(lista.length).toBeGreaterThan(0)
      expect(idsUnicos(lista)).toBe(true)
      for (const m of lista) {
        expect(noVacio(m.id), `id de ${m.nombre}`).toBe(true)
        expect(noVacio(m.nombre), `nombre de ${m.id}`).toBe(true)
        expect(Number.isInteger(m.ca) && m.ca >= 0, `CA de ${m.id}`).toBe(true)
        expect(numOAsterisco(m.pg), `PG de ${m.id}`).toBe(true)
        expect(numOAsterisco(m.nv), `NV de ${m.id}`).toBe(true)
        expect(['L', 'N', 'C'], `alineamiento de ${m.id}`).toContain(m.al)
        expect(noVacio(m.stats), `stats de ${m.id}`).toBe(true)
        expect(Array.isArray(m.rasgos), `rasgos de ${m.id}`).toBe(true)
      }
    })
  }

  it('los ids de monstruos no se repiten entre manual y suplementos', () => {
    const todos = [...monsters, ...cs1Monsters, ...cs2Monsters, ...cs3Monsters]
    expect(idsUnicos(todos)).toBe(true)
  })
})

describe('validación de datos: conjuros', () => {
  const sets = { core: spells, cs1: cs1Spells, cs3: cs3Spells }
  for (const [nombre, lista] of Object.entries(sets)) {
    it(`${nombre}: ids únicos, círculos 1-5 y descripción`, () => {
      expect(lista.length).toBeGreaterThan(0)
      expect(idsUnicos(lista)).toBe(true)
      for (const s of lista) {
        expect(noVacio(s.nombre), `nombre de ${s.id}`).toBe(true)
        const circulos = Object.entries(s.circulos || {})
        expect(circulos.length, `círculos de ${s.id}`).toBeGreaterThan(0)
        for (const [clase, nivel] of circulos) {
          expect(noVacio(clase)).toBe(true)
          expect(Number.isInteger(nivel) && nivel >= 1 && nivel <= 5, `círculo de ${s.id}/${clase}`).toBe(true)
        }
        expect(noVacio(s.duracion), `duración de ${s.id}`).toBe(true)
        expect(noVacio(s.alcance), `alcance de ${s.id}`).toBe(true)
        expect(noVacio(s.desc), `descripción de ${s.id}`).toBe(true)
      }
    })
  }
})

describe('validación de datos: tesoros', () => {
  it('cada tabla cubre del 1 al 100 sin huecos ni solapes', () => {
    for (const [tabla, filas] of Object.entries(treasures.tablas)) {
      const vistos = new Set()
      for (const f of filas) {
        expect(Number.isInteger(f.min) && Number.isInteger(f.max) && f.min <= f.max, `rango en ${tabla}`).toBe(true)
        expect(noVacio(f.texto), `texto en ${tabla} (${f.rango})`).toBe(true)
        for (let n = f.min; n <= f.max; n++) {
          expect(vistos.has(n), `solape en ${tabla}: ${n}`).toBe(false)
          vistos.add(n)
        }
      }
      for (let n = 1; n <= 100; n++) expect(vistos.has(n), `hueco en ${tabla}: ${n}`).toBe(true)
    }
  })

  it('objetos mágicos: ids únicos y campos obligatorios', () => {
    expect(idsUnicos(treasures.magic)).toBe(true)
    for (const o of treasures.magic) {
      expect(noVacio(o.nombre), `nombre de ${o.id}`).toBe(true)
      expect(noVacio(o.desc), `descripción de ${o.id}`).toBe(true)
      expect(Array.isArray(o.rasgos), `rasgos de ${o.id}`).toBe(true)
    }
  })
})
