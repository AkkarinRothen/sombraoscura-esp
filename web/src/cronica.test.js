import { describe, expect, it } from 'vitest'
import { datosCronica, textoCronica } from './cronica'
import { simularConRegistro, combatienteDePj, combatienteDeMonstruo } from './combatSim'

const linea = {
  ganador: 'pj', rondas: 5,
  pjs: [
    { nombre: 'Ana', pgMax: 20, pgInicial: 20, pgPerdidos: 5, murio: false, cayo: false },
    { nombre: 'Beto', pgMax: 12, pgInicial: 12, pgPerdidos: 12, murio: true, cayo: true },
    { nombre: 'Cira', pgMax: 10, pgInicial: 10, pgPerdidos: 10, murio: false, cayo: true },
  ],
  contrib: { Ana: { hecho: 20, recibido: 5, kills: 3, curado: 0 }, Beto: { hecho: 4, recibido: 12, kills: 0, curado: 0 }, Cira: { hecho: 0, recibido: 10, kills: 0, curado: 8 } },
  recursos: { pociones: 1, conjurosLanzados: 2, conjurosPerdidos: 1, flechas: 0 },
}

describe('crónica de batalla', () => {
  it('elige al MVP y a los caídos', () => {
    const d = datosCronica(linea, '3× Goblin')
    expect(d.resultado).toBe('Victoria')
    expect(d.mvp.nombre).toBe('Ana')
    expect(d.caidos.map((p) => p.nombre)).toEqual(['Beto', 'Cira'])
    expect(d.pjs[1].estado).toBe('murio')
    expect(d.pjs[2].estado).toBe('cayo')
    expect(d.bajas).toBe(3)
    expect(d.minutos).toBeCloseTo(0.5)
  })
  it('sin daño no hay MVP', () => {
    const d = datosCronica({ ...linea, contrib: {} })
    expect(d.mvp).toBe(null)
  })
  it('el texto compartible resume el combate', () => {
    const t = textoCronica(datosCronica(linea, '3× Goblin'))
    expect(t).toContain('Victoria en 5 ronda(s)')
    expect(t).toContain('MVP: Ana')
    expect(t).toContain('Beto: 0/12 PG, murió')
  })
  it('funciona con un combate simulado de verdad', () => {
    const pj = combatienteDePj({ nombre: 'Aria', clase: 'Guerrero', nivel: '1', pv: 10, pvMax: 10, ca: 14, mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' }, ataques: 'Espada +3 (1d8)', conjuros: '', equipo: '' })
    const gob = combatienteDeMonstruo({ id: 'g', nombre: 'Goblin', pg: 5, ca: 11, nv: 1, stats: 'CA 11, PG 5, ATQ 1 daga +1 (1d4), MV cerca, F -1, D +1, C +0, I -1, S -1, Ca -1, AL C, NV 1', rasgos: [] })
    const r = simularConRegistro([pj, gob], {}, 3)
    const d = datosCronica(r, '1× Goblin')
    expect(d.pjs).toHaveLength(1)
    expect(d.rondas).toBeGreaterThan(0)
  })
})
