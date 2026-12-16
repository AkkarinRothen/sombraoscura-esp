import { describe, expect, it } from 'vitest'
import {
  combatienteDeMonstruo,
  combatienteDePj,
  dificultad,
  expandirGrupo,
  mulberry32,
  parseAtaquesMonstruo,
  planRecursos,
  simularCombate,
  simularMuchos,
  sugerirAjustes,
} from './combatSim'
import monsters from './monsters.json'
import spells from './spells.json'

const pj = (extra = {}) => ({
  nombre: 'Aria', clase: 'Guerrero', nivel: '1', pv: 8, pvMax: 8, ca: 14,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada +3 (1d8)', conjuros: '', equipo: '', ...extra,
})
const goblin = { id: 'goblin', nombre: 'Goblin', pg: 5, ca: 11, nv: 1, stats: 'CA 11, PG 5, ATQ 1 daga +1 (1d4), MV cerca, F -1, D +1, C +0, I -1, S -1, Ca -1, AL C, NV 1', rasgos: [] }

describe('parseAtaquesMonstruo', () => {
  it('lee ataques múltiples y alternativas', () => {
    const r = parseAtaquesMonstruo('3 zarcillos (cerca) +8 (2d8) y 1 disolución')
    expect(r.ataques).toEqual([{ nombre: 'zarcillos', n: 3, mod: 8, dado: '2d8', rango: false }])
    expect(r.noSimulado).toContain('1 disolución')
  })
  it('usa la primera alternativa simulable y avisa de las demás', () => {
    const r = parseAtaquesMonstruo('3 desgarros +10 (2d10) o 1 aliento de relámpagos')
    expect(r.ataques[0].dado).toBe('2d10')
    expect(r.noSimulado.join()).toMatch(/aliento/)
  })
  it('marca a distancia', () => {
    expect(parseAtaquesMonstruo('1 honda (lejos) +2 (1d4)').ataques[0].rango).toBe(true)
  })
  it('todo el bestiario se convierte sin fallar', () => {
    for (const m of monsters) {
      const c = combatienteDeMonstruo(m)
      expect(c.pg).toBeGreaterThan(0)
      expect(Number.isFinite(c.ca)).toBe(true)
    }
  })
})

describe('simulación', () => {
  it('es reproducible con semilla', () => {
    const cs = [combatienteDePj(pj()), ...expandirGrupo([{ monstruo: goblin, cantidad: 3 }])]
    const a = simularMuchos(cs, { n: 200, semilla: 7 })
    const b = simularMuchos(cs, { n: 200, semilla: 7 })
    expect(a).toEqual(b)
  })
  it('un grupo fuerte aplasta a un goblin y uno débil pierde contra muchos', () => {
    const fuerte = [1, 2, 3, 4].map((i) => combatienteDePj(pj({ nombre: `P${i}`, pv: 12, pvMax: 12 })))
    const facil = simularMuchos([...fuerte, ...expandirGrupo([{ monstruo: goblin, cantidad: 1 }])], { n: 300, semilla: 1 })
    expect(facil.victoria).toBeGreaterThan(0.95)
    const debil = simularMuchos([combatienteDePj(pj({ pv: 3, pvMax: 3 })), ...expandirGrupo([{ monstruo: goblin, cantidad: 8 }])], { n: 300, semilla: 1 })
    expect(debil.victoria).toBeLessThan(0.2)
    expect(debil.dificultad).toBe('mortal')
  })
  it('los PJ a 0 PG caen y los monstruos a 0 mueren', () => {
    const r = simularCombate([combatienteDePj(pj({ pv: 1, pvMax: 1 })), ...expandirGrupo([{ monstruo: goblin, cantidad: 6 }])], {}, mulberry32(3))
    expect(['pj', 'monstruo']).toContain(r.ganador)
    expect(r.pjs[0].pgPerdidos).toBeLessThanOrEqual(1)
  })
  it('la moral hace huir al grupo', () => {
    const mon = expandirGrupo([{ monstruo: goblin, cantidad: 4 }]).map((m) => ({ ...m, modS: -10 }))
    const p = [1, 2, 3].map((i) => combatienteDePj(pj({ nombre: `P${i}`, pv: 20, pvMax: 20 })))
    const con = simularMuchos([...p, ...mon], { n: 200, semilla: 5, moral: true })
    const sin = simularMuchos([...p, ...mon], { n: 200, semilla: 5, moral: false })
    expect(con.huidaMonstruos).toBeGreaterThan(0.9)
    expect(sin.huidaMonstruos).toBe(0)
    expect(con.rondasProm).toBeLessThan(sin.rondasProm)
  })
})

describe('recursos', () => {
  it('cuenta flechas de un arco y las limita', () => {
    const arquero = combatienteDePj(pj({ ataques: 'Arco +2 (1d6)', equipo: 'Flechas (3), Cuerda' }))
    const r = simularCombate([arquero, ...expandirGrupo([{ monstruo: { ...goblin, pg: 40 }, cantidad: 1 }])], {}, mulberry32(2))
    expect(r.recursos.flechas).toBeGreaterThan(0)
  })
  it('un mago lanza conjuros y puede perderlos al fallar', () => {
    const mago = combatienteDePj(pj({ clase: 'Mago', ataques: 'Daga +0 (1d4)', conjuros: 'Proyectil Mágico', mods: { F: '+0', D: '+1', C: '+0', I: '-5', S: '+0', Ca: '+0' } }), spells)
    expect(mago.conjuros).toHaveLength(1)
    const res = simularMuchos([mago, ...expandirGrupo([{ monstruo: { ...goblin, pg: 30 }, cantidad: 1 }])], { n: 100, semilla: 4 })
    expect(res.recursos.conjurosLanzados).toBeGreaterThan(0)
    expect(res.recursos.conjurosPerdidos).toBeGreaterThan(0)
  })
  it('un sacerdote cura y los conjuros desconocidos se marcan como no simulados', () => {
    const cl = combatienteDePj(pj({ clase: 'Sacerdote', conjuros: 'Curar Heridas, Luz', mods: { F: '+0', D: '+0', C: '+0', I: '+0', S: '+3', Ca: '+0' } }), spells)
    expect(cl.conjuros.map((s) => s.id)).toEqual(['curar-heridas'])
    expect(cl.noSimulado.join()).toMatch(/Luz/)
  })
  it('bebe pociones de curación', () => {
    const p = combatienteDePj(pj({ pv: 3, pvMax: 9, equipo: 'Poción de sanación (sana 2d6 puntos de golpe)' }))
    expect(p.pociones).toHaveLength(1)
    const res = simularMuchos([p, ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])], { n: 100, semilla: 9 })
    expect(res.recursos.pociones).toBeGreaterThan(0)
  })
  it('planifica antorchas y raciones', () => {
    const plan = planRecursos({ pjs: 4, combates: 3, minutosExploracion: 100, dias: 2, resumen: { minutos: 1, recursos: { flechas: 2, pociones: 0.5, conjurosPerdidos: 1 } } })
    expect(plan).toMatchObject({ minutosLuz: 103, antorchas: 2, raciones: 8, flechas: 6 })
  })
})

describe('dificultad y ajustes', () => {
  it('clasifica por probabilidades', () => {
    expect(dificultad({ victoria: 0.99, probMuerte: 0.01 })).toBe('facil')
    expect(dificultad({ victoria: 0.9, probMuerte: 0.2 })).toBe('justo')
    expect(dificultad({ victoria: 0.7, probMuerte: 0.6 })).toBe('duro')
    expect(dificultad({ victoria: 0.2, probMuerte: 0.9 })).toBe('mortal')
  })
  it('sugiere quitar monstruos si es mortal', () => {
    const grupo = [{ monstruo: goblin, cantidad: 8 }]
    const { base, ajustes } = sugerirAjustes([combatienteDePj(pj())], grupo, { n: 150, semilla: 11 })
    expect(base.dificultad).toBe('mortal')
    expect(ajustes[0].delta).toBe(-1)
    expect(ajustes[0].resumen.victoria).toBeGreaterThan(base.victoria)
  })
})
