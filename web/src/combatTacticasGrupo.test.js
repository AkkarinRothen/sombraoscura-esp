import { describe, expect, it } from 'vitest'
import { combatienteDePj, combatienteDeMonstruo, descansaTras, simularConRegistro, simularMuchos } from './combatSim'
import monsters from './monsters.json'
import spells from './spells.json'

const pj = (extra = {}) => ({
  nombre: 'Aria', clase: 'Guerrero', nivel: '3', pv: 30, pvMax: 30, ca: 14,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada larga +3 (1d8)', conjuros: '', equipo: '', ...extra,
})
const bicho = (id, nombre, pg = 12) => ({ id, nombre, pg, ca: 11, nv: 1, stats: `CA 11, PG ${pg}, ATQ 1 garra +2 (1d6), MV cerca, F 0, D 0, C 0, I 0, S 0, Ca 0, AL C, NV 1`, rasgos: [] })

describe('aliento contra otros bandos (criterio nuestro)', () => {
  const sabueso = monsters.find((m) => m.id === 'sabueso-infernal')
  const goblin = bicho('goblin', 'Goblin', 40)
  const correr = (opts, s) => simularConRegistro([combatienteDePj(pj()), combatienteDeMonstruo(sabueso, 'Sabueso'), combatienteDeMonstruo(goblin, 'Goblin 1'), combatienteDeMonstruo(goblin, 'Goblin 2')], opts, s)
  it('sin enemistades el aliento solo alcanza a los PJ', () => {
    for (let s = 1; s <= 12; s++) expect(correr({}, s).registro.some((e) => /^Goblin/.test(e.a || '') && e.de === 'Sabueso' && e.evento === 'dano')).toBe(false)
  })
  it('con enemistad el aliento o el daño llega a monstruos de la otra facción', () => {
    const opts = { facciones: { asignacion: { 'sabueso-infernal': 'Infierno', goblin: 'Goblins' }, enemistades: [['Infierno', 'Goblins']] } }
    let n = 0
    for (let s = 1; s <= 15; s++) n += correr(opts, s).registro.filter((e) => /usa su aliento sobre \d+ objetivos/.test(e.texto)).length
    expect(n).toBeGreaterThan(0)
  })
})

describe('tácticas del grupo (criterio nuestro)', () => {
  const grupo = () => [combatienteDePj(pj({ nombre: 'Aria', pv: 12, pvMax: 12 })), combatienteDePj(pj({ nombre: 'Bran', pv: 12, pvMax: 12 })), ...[1, 2, 3].map((i) => combatienteDeMonstruo(bicho('ogro', 'Ogro', 60), `Ogro ${i}`))]
  it('la retirada corta el combate y se cuenta aparte', () => {
    const r = simularMuchos(grupo(), { n: 200, semilla: 4, estrategiaPj: { retirada: 0.5 } })
    expect(r.retirada).toBeGreaterThan(0)
    expect(r.victoria + r.derrota + r.tablas + r.retirada).toBeCloseTo(1, 5)
    const sin = simularMuchos(grupo(), { n: 200, semilla: 4 })
    expect(sin.retirada).toBe(0)
  })
  it('quien lanza primero: los lanzadores toman las iniciativas más altas del grupo', () => {
    const mago = combatienteDePj(pj({ nombre: 'Lyra', clase: 'Mago', conjuros: 'Proyectil Mágico', mods: { F: '+0', D: '-1', C: '+0', I: '+3', S: '+0', Ca: '+0' } }), spells)
    const guerrero = combatienteDePj(pj({ nombre: 'Brienna', mods: { F: '+2', D: '+3', C: '+1', I: '+0', S: '+0', Ca: '+0' } }))
    let primero = 0
    for (let s = 1; s <= 30; s++) {
      const { registro } = simularConRegistro([mago, guerrero, combatienteDeMonstruo(bicho('x', 'Orco', 20), 'Orco')], { estrategiaPj: { orden: 'lanzadores' } }, s)
      const ini = registro.find((e) => e.evento === 'iniciativa')?.orden || []
      if (ini.indexOf('Lyra') < ini.indexOf('Brienna')) primero += 1
    }
    expect(primero).toBe(30)
  })
})

describe('descanso automático con umbrales propios', () => {
  const vivos = [{ pg: 7, pgMax: 10, conjuros: [] }]
  it('por defecto descansa por debajo del 60 % de PG', () => {
    expect(descansaTras('auto', 0, {}, vivos)).toBe(false)
    expect(descansaTras('auto', 0, {}, [{ pg: 5, pgMax: 10, conjuros: [] }])).toBe(true)
  })
  it('respeta el umbral configurado', () => {
    expect(descansaTras('auto', 0, {}, vivos, { pg: 0.8, conjuros: 0.5 })).toBe(true)
  })
})

describe('poción de curación por nivel (mesa)', () => {
  it('la tabla de la mesa por nivel', async () => {
    const { dadoPocion } = await import('./combatSim')
    expect([0, 3, 4, 6, 7, 9, 10, 12].map(dadoPocion)).toEqual(['1d6', '1d6', '2d8', '2d8', '3d10', '3d10', '4d12', '4d12'])
  })
  it('una poción sin dado en la ficha se simula y cura por nivel', () => {
    const f = pj({ nombre: 'Cora', nivel: '5', pv: 40, pvMax: 40, equipo: 'Poción de curación' })
    const c = combatienteDePj(f)
    expect(c.pociones).toEqual([{}])
    expect(c.noSimulado.join()).not.toMatch(/desconocida/)
    const alto = combatienteDePj(pj({ nombre: 'Cora', nivel: '5', pv: 100, pvMax: 100, equipo: 'Poción de curación' }))
    let bebidas = 0
    for (let s = 1; s <= 20; s++) {
      const { registro } = simularConRegistro([{ ...alto, pg: 20 }, ...[1, 2, 3].map((i) => combatienteDeMonstruo(bicho('ogro', 'Ogro', 60), `Ogro ${i}`))], {}, s)
      bebidas += registro.filter((e) => /bebe una poción/.test(e.texto)).length
    }
    expect(bebidas).toBeGreaterThan(0)
  })
})
