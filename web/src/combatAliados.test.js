import { describe, expect, it } from 'vitest'
import { combatienteDePj, combatienteDeMonstruo, simularConRegistro, simularMuchos } from './combatSim'

const pj = (extra = {}) => ({ nombre: 'Aria', clase: 'Guerrero', nivel: '3', pv: 30, pvMax: 30, ca: 14, mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' }, ataques: 'Espada larga +3 (1d8)', conjuros: '', equipo: '', ...extra })
const bicho = (id, nombre, pg = 12) => ({ id, nombre, pg, ca: 11, nv: 1, stats: `CA 11, PG ${pg}, ATQ 1 garra +2 (1d6), MV cerca, F 0, D 0, C 0, I 0, S 0, Ca 0, AL C, NV 1`, rasgos: [] })
const hada = bicho('hada', 'Hada', 30)
const goblin = bicho('goblin', 'Goblin', 14)
const cs = () => [combatienteDePj(pj()), combatienteDeMonstruo(hada, 'Hada'), ...[1, 2, 3].map((i) => combatienteDeMonstruo(goblin, `Goblin ${i}`))]
const opts = { facciones: { asignacion: { hada: 'Hadas', goblin: 'Goblins' }, aliadasPj: ['Hadas'] } }

describe('facción aliada de los PJ (criterio nuestro)', () => {
  it('la facción aliada pelea contra los demás monstruos y nunca contra los PJ', () => {
    let hadaGolpeaGoblin = 0
    for (let s = 1; s <= 15; s++) {
      const { registro } = simularConRegistro(cs(), opts, s)
      expect(registro.some((e) => e.evento === 'dano' && e.a === 'Aria' && e.actor === 'Hada')).toBe(false)
      expect(registro.some((e) => e.evento === 'dano' && e.a === 'Hada' && e.actor === 'Aria')).toBe(false)
      hadaGolpeaGoblin += registro.filter((e) => e.evento === 'dano' && /^Goblin/.test(e.a) && e.actor === 'Hada').length
    }
    expect(hadaGolpeaGoblin).toBeGreaterThan(0)
  })
  it('con aliados el grupo gana más y el combate acaba cuando caen los enemigos', () => {
    const sin = simularMuchos(cs(), { n: 200, semilla: 2 }).victoria
    const con = simularMuchos(cs(), { ...opts, n: 200, semilla: 2 }).victoria
    expect(con).toBeGreaterThan(sin)
  })
  it('sin la marca todo sigue igual que antes', () => {
    const a = simularMuchos(cs(), { n: 100, semilla: 5 })
    const b = simularMuchos(cs(), { n: 100, semilla: 5, facciones: { asignacion: { hada: 'Hadas' }, aliadasPj: [] } })
    expect(b.victoria).toBe(a.victoria)
  })
})
