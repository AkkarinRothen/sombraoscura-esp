import { describe, it, expect, beforeEach } from 'vitest'
import { derivados, armasEquipo, conjurosDe, itemInfo } from './Creator'
import { fichaDeCreador, leerPjsGuardados, leerJsonPjs, nombreUnico, esPjCreador, ROSTER_KEY, BORRADOR_KEY, KEY_IMPORTADOS } from './pjCreador'
import { combatienteDePj, modDe } from './combatSim'

const helpers = { derivados, armasEquipo, conjurosDe, itemInfo }
const pjBase = (extra = {}) => ({
  uid: 'u1', nombre: 'Brann', nivel: 3, clase: 'guerrero', linaje: 'enano', pg: 24,
  stats: { fue: 16, des: 12, con: 14, int: 8, sab: 10, car: 9 },
  items: [{ k: 'arma', id: 'bastarda', cant: 1 }, { k: 'armadura', id: 'malla', cant: 1, eq: true }],
  talentos: [], bonos: { atq: 0, ca: 0, conj: 0 }, maestrias: [], conjuros: [], ...extra,
})
const memoria = (datos) => ({ getItem: (k) => (k in datos ? datos[k] : null) })

describe('modDe', () => {
  it('lee los formatos de la ficha', () => {
    expect(modDe('+2')).toBe(2)
    expect(modDe('-1')).toBe(-1)
    expect(modDe('14 / +2')).toBe(2)
    expect(modDe('8 / -1')).toBe(-1)
    expect(modDe('16 (+3)')).toBe(3)
    expect(modDe('14')).toBe(2)
    expect(modDe('')).toBe(0)
    expect(modDe(undefined)).toBe(0)
  })
})

describe('fichaDeCreador', () => {
  it('genera una ficha que el simulador entiende', () => {
    const f = fichaDeCreador(pjBase(), helpers)
    expect(f.nombre).toBe('Brann')
    expect(f.pvMax).toBe(24)
    expect(f.mods.F).toBe('+3')
    const c = combatienteDePj(f, [])
    expect(c.pgMax).toBe(24)
    expect(c.nivel).toBe(3)
    expect(c.ca).toBeGreaterThanOrEqual(10)
    expect(c.ataques.length).toBeGreaterThan(0)
    expect(c.modC).toBe(2)
  })
  it('usa 1 PG como mínimo y pone nombre si falta', () => {
    const f = fichaDeCreador(pjBase({ nombre: '', pg: 0 }), helpers)
    expect(f.pvMax).toBe(1)
    expect(f.nombre.length).toBeGreaterThan(0)
  })
})

describe('personajes guardados', () => {
  beforeEach(() => {})
  it('une Mis PJ, el borrador y los importados sin repetir', () => {
    const a = pjBase()
    const b = pjBase({ uid: 'u2', nombre: 'Lia', clase: 'mago' })
    const st = memoria({
      [ROSTER_KEY]: JSON.stringify([a, { basura: true }]),
      [BORRADOR_KEY]: JSON.stringify(pjBase({ uid: 'u3', nombre: 'Borra' })),
      [KEY_IMPORTADOS]: JSON.stringify([a, b]),
    })
    const l = leerPjsGuardados(st)
    expect(l.map((x) => x.pj.nombre)).toEqual(['Brann', 'Borra', 'Lia'])
    expect(l[0].origen).toBe('Mis PJ')
  })
  it('tolera almacenamiento vacío o roto', () => {
    expect(leerPjsGuardados(memoria({}))).toEqual([])
    expect(leerPjsGuardados(memoria({ [ROSTER_KEY]: '{no' }))).toEqual([])
    expect(leerPjsGuardados(null)).toEqual([])
  })
})

describe('leerJsonPjs', () => {
  it('acepta uno o varios y cuenta los inválidos', () => {
    expect(leerJsonPjs(JSON.stringify(pjBase())).pjs).toHaveLength(1)
    const r = leerJsonPjs(JSON.stringify([pjBase(), { nombre: 'x' }]))
    expect(r.pjs).toHaveLength(1)
    expect(r.invalidos).toBe(1)
    expect(leerJsonPjs('no es json').invalidos).toBe(1)
    expect(esPjCreador(null)).toBe(false)
  })
})

describe('nombreUnico', () => {
  it('numera los repetidos', () => {
    const usados = new Set()
    expect(nombreUnico('Ana', usados)).toBe('Ana')
    expect(nombreUnico('Ana', usados)).toBe('Ana (2)')
    expect(nombreUnico('Ana', usados)).toBe('Ana (3)')
  })
})
