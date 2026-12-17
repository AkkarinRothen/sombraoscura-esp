import { describe, expect, it } from 'vitest'
import spells from './spells.json'
import { celdaLibreCerca, combatienteDePj, expandirGrupo, simularConRegistro } from './combatSim'
import { aMapaMotor, mapaVacio, resolverPosiciones } from './combatMapData'

const pj = (nombre, extra = {}) => ({
  nombre, clase: 'Guerrero', nivel: '3', pv: 30, pvMax: 30, ca: 14,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada +3 (1d8)', conjuros: '', equipo: '', ...extra,
})
const goblin = { id: 'goblin', nombre: 'Goblin', pg: 5, ca: 11, nv: 1, stats: 'CA 11, PG 5, ATQ 1 daga +1 (1d4), MV cerca, F -1, D +1, C +0, I -1, S -1, Ca -1, AL C, NV 1', rasgos: [] }
const lobo = { id: 'lobo', nombre: 'Lobo', pg: 6, ca: 12, nv: 1, stats: 'CA 12, PG 6, ATQ 1 mordisco +2 (1d4), MV doble cerca, F +1, D +2, C +1, I -3, S +1, Ca -2, AL N, NV 1', rasgos: [] }

const solapadas = (registro) => {
  const malas = []
  registro.forEach((e, i) => {
    const vistas = {}
    e.estado.filter((f) => f.pg > 0 && !f.caido && !f.muerto && !f.huyo && !f.ausente).forEach((f) => { (vistas[`${f.x},${f.y}`] ||= []).push(f.nombre) })
    Object.values(vistas).filter((l) => l.length > 1).forEach((l) => malas.push(`${i}: ${l.join('+')}`))
  })
  return malas
}

describe('una ficha por casilla', () => {
  it('celdaLibreCerca busca la casilla libre más próxima y esquiva muros', () => {
    const terreno = [['l', 'm', 'l'], ['l', 'l', 'l']]
    expect(celdaLibreCerca(terreno, 3, 2, { x: 0, y: 0 }, new Set())).toEqual({ x: 0, y: 0 })
    expect(celdaLibreCerca(terreno, 3, 2, { x: 0, y: 0 }, new Set(['0,0']))).toEqual({ x: 0, y: 1 })
    expect(celdaLibreCerca(terreno, 3, 2, { x: 1, y: 0 }, new Set())).not.toEqual({ x: 1, y: 0 })
  })
  it('resolverPosiciones no pone dos fichas en la misma casilla aunque estén guardadas ahí', () => {
    const mapa = { ...mapaVacio(8, 4), pos: { A: { x: 2, y: 1 }, B: { x: 2, y: 1 }, C: { x: 2, y: 1 } } }
    const fichas = [{ nombre: 'A', bando: 'pj' }, { nombre: 'B', bando: 'pj' }, { nombre: 'C', bando: 'monstruo' }, { nombre: 'D', bando: 'monstruo' }]
    const p = resolverPosiciones(mapa, fichas)
    expect(new Set(Object.values(p).map((q) => `${q.x},${q.y}`)).size).toBe(4)
    expect(p.A).toEqual({ x: 2, y: 1 })
  })
  it('en el combate nadie comparte casilla, ni al moverse ni al llegar los refuerzos', () => {
    const mapa = mapaVacio(8, 4)
    const cs = [pj('A'), pj('B'), pj('C')].map((p) => combatienteDePj(p)).concat(...expandirGrupo([{ monstruo: goblin, cantidad: 8 }, { monstruo: lobo, cantidad: 3 }]))
    const fichas = cs.map((c) => ({ nombre: c.nombre, bando: c.bando }))
    const r = simularConRegistro(cs, { mapa: aMapaMotor(mapa, fichas), moral: false, refuerzos: { lobo: 2 } }, 7)
    expect(r.registro.length).toBeGreaterThan(10)
    expect(solapadas(r.registro)).toEqual([])
  })
})

describe('lanzadores', () => {
  it('un mago con conjuros de daño se acerca a alcance de conjuro y no pelea cuerpo a cuerpo mientras le queden', () => {
    const mago = combatienteDePj(pj('Mg', { clase: 'Mago', nivel: '3', pv: 40, pvMax: 40, ataques: 'Daga +0 (1d4)', conjuros: 'Proyectil Mágico, Bola de Fuego', mods: { F: '+0', D: '+0', C: '+0', I: '+3', S: '+0', Ca: '+0' } }), spells)
    const cs = [mago, ...expandirGrupo([{ monstruo: { ...goblin, pg: 40 }, cantidad: 2 }])]
    const mapa = { ...mapaVacio(12, 3), pos: { Mg: { x: 0, y: 1 }, 'Goblin 1': { x: 11, y: 0 }, 'Goblin 2': { x: 11, y: 2 } } }
    const r = simularConRegistro(cs, { mapa: aMapaMotor(mapa, cs.map((c) => ({ nombre: c.nombre, bando: c.bando }))), moral: false }, 5)
    const lanza = r.registro.findIndex((e) => /^Mg lanza/.test(e.texto))
    const ataca = r.registro.findIndex((e) => /^Mg ataca/.test(e.texto))
    expect(lanza).toBeGreaterThan(-1)
    expect(ataca === -1 || ataca > lanza).toBe(true)
  })
})
