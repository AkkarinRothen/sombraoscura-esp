import { describe, it, expect } from 'vitest'
import { REGLAS_DEF, pgNivel, pgCalcular, pgHistorial, furtivoPorArma, normalizarPj, validarEquipo, caConfiguraciones, lanzamiento } from './pjReglas'

const fijo = (...v) => { let i = 0; return () => v[i++] }

describe('PG con historial y reglas de mesa', () => {
  it('enano Jorbin: N1 máximos 8+3, +2 enano, N2 con ventaja', () => {
    const r = pgCalcular({ nivel: 2, dv: 8, enano: true, conMod: 3, reglas: { ...REGLAS_DEF, pgMaxN1: true }, rng: fijo(3, 4) })
    // N1 = 8+3 = 11 (sin tiradas), N2: ventaja (3,4) → 4
    expect(r.hist).toEqual([11, 4])
    expect(r.bono).toBe(2)
    expect(r.pg).toBe(17)
    expect(r.log).toContain('PG máximos')
  })
  it('sin regla de mesa: tirada normal + CON, mínimo 1', () => {
    expect(pgNivel({ n: 1, dv: 4, enano: false, conMod: -3, rng: fijo(2) }).g).toBe(1)
    expect(pgNivel({ n: 2, dv: 6, enano: false, conMod: 3, rng: fijo(5) }).g).toBe(5) // CON solo en N1
  })
  it('reglas desactivables: sin ventaja ni bono de enano ni CON', () => {
    const reglas = { ...REGLAS_DEF, enanoVentaja: false, enanoBono: false, conN1: false }
    const r = pgCalcular({ nivel: 1, dv: 8, enano: true, conMod: 3, reglas, rng: fijo(5) })
    expect(r.pg).toBe(5)
  })
  it('historial verifica la suma', () => {
    const pj = { linaje: 'enano', pg: 17, pgHist: [11, 4], pgDet: [] }
    expect(pgHistorial(pj).coincide).toBe(true)
    expect(pgHistorial({ ...pj, pg: 15 }).coincide).toBe(false)
  })
})

describe('ataque furtivo, lanzamiento y normalización', () => {
  it('daño furtivo por arma', () => {
    const r = furtivoPorArma([{ nombre: 'Daga', dado: '1d4', dmg: '', prop: 'Sutil', tipo: 'CC/AD' }, { nombre: 'Ballesta', dado: '1d6', dmg: '', prop: 'A dos manos', tipo: 'AD' }], 3)
    expect(r[0]).toMatchObject({ normal: '1d4', furtivo: '4d4' })
    expect(r[1]).toMatchObject({ normal: '1d6', furtivo: '4d6', usa: 'DES' })
  })
  it('lanzamiento = característica + talento', () => {
    const D = { atributoConj: 'int', m: { int: 2 }, agudezaEf: 'conjuros', bonos: { conj: 1 } }
    expect(lanzamiento({}, D)).toMatchObject({ car: 2, talento: 2, total: 4 })
    expect(lanzamiento({}, { ...D, atributoConj: null })).toBeNull()
  })
  it('normalizarPj completa campos faltantes', () => {
    const p = normalizarPj({ stats: { fue: 40 } })
    expect(p.stats.fue).toBe(18)
    expect(p.items).toEqual([])
    expect(p.reglas.conN1).toBe(true)
  })
})

describe('validación de equipo y CA', () => {
  const armas = [{ id: 'arcocorto', nombre: 'Arco corto' }, { id: 'ballesta', nombre: 'Ballesta' }, { id: 'daga', nombre: 'Daga' }]
  const armaduras = [{ id: 'malla', nombre: 'Cota de malla', base: 13, des: true }, { id: 'escudo', nombre: 'Escudo', bonus: 2, escudo: true }]
  const ctx = { armas, armaduras, armasPermitidas: { mago: ['daga'] }, armadurasPermitidas: { mago: [] }, itemInfo: (it) => ({ nombre: it.id }) }
  const D = { esNv0: false, cl: { nombre: 'Mago' }, usados: 12, espacios: 10, avisoEscudo2M: [], m: { des: 1 }, bonos: {} }
  it('arco sin flechas, arma/armadura no permitida y exceso', () => {
    const pj = { clase: 'mago', items: [{ k: 'arma', id: 'arcocorto', cant: 1 }, { k: 'armadura', id: 'malla', cant: 1 }] }
    const t = validarEquipo(pj, D, ctx).map((x) => x.txt).join('|')
    expect(t).toMatch(/sin flechas|no tenés flechas/)
    expect(t).toMatch(/Arco corto: arma no permitida/)
    expect(t).toMatch(/malla: armadura no permitida/)
    expect(t).toMatch(/Exceso de capacidad: 12\/10/)
  })
  it('CA con cota de malla y escudo', () => {
    const pj = { items: [{ k: 'armadura', id: 'malla' }, { k: 'armadura', id: 'escudo' }] }
    const cas = caConfiguraciones(pj, D, ctx).map((c) => c.ca)
    expect(cas).toEqual([11, 13, 14, 16])
  })
})
