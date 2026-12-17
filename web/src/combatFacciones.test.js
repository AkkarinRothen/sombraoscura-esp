import { describe, expect, it } from 'vitest'
import { combatienteDePj, combatienteDeMonstruo, simularConRegistro } from './combatSim'

const pj = (extra = {}) => ({
  nombre: 'Aria', clase: 'Guerrero', nivel: '3', pv: 60, pvMax: 60, ca: 14,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada larga +3 (1d8)', conjuros: '', equipo: '', ...extra,
})
const bicho = (id, nombre, pg = 12) => ({ id, nombre, pg, ca: 11, nv: 1, stats: `CA 11, PG ${pg}, ATQ 1 garra +2 (1d6), MV cerca, F 0, D 0, C 0, I 0, S 0, Ca 0, AL C, NV 1`, rasgos: [] })
const mons = (...l) => l.map(([m, n]) => Array.from({ length: n }, (_, i) => combatienteDeMonstruo(m, n > 1 ? `${m.nombre} ${i + 1}` : m.nombre))).flat()
const hada = bicho('hada', 'Hada')
const goblin = bicho('goblin', 'Goblin')

describe('facciones enemigas entre monstruos (criterio nuestro)', () => {
  const ataquesEntreMonstruos = (r) => r.registro.filter((e) => e.evento === 'dano' && /^(Hada|Goblin)/.test(e.a) && /^(Hada|Goblin)/.test(e.actor || '')).length
  const correr = (opts, semilla = 3) => simularConRegistro([combatienteDePj(pj()), ...mons([hada, 2], [goblin, 2])], opts, semilla)
  it('sin enemistades los monstruos nunca se atacan entre sí', () => {
    let n = 0
    for (let s = 1; s <= 10; s++) n += correr({}, s).registro.filter((e) => e.evento === 'dano' && /^(Hada|Goblin)/.test(e.a)).filter((e) => /^(Hada|Goblin)/.test(e.actor)).length
    expect(n).toBe(0)
  })
  it('con Hadas enemigas de Goblins se atacan entre sí', () => {
    const opts = { facciones: { asignacion: { hada: 'Hadas', goblin: 'Goblins' }, enemistades: [['Hadas', 'Goblins']] } }
    let n = 0
    for (let s = 1; s <= 10; s++) n += correr(opts, s).registro.filter((e) => e.evento === 'dano' && /^(Hada|Goblin)/.test(e.a) && /^(Hada|Goblin)/.test(e.actor)).length
    expect(n).toBeGreaterThan(0)
  })
  it('una enemistad entre facciones distintas no vuelve hostiles a los de la misma facción', () => {
    const opts = { facciones: { asignacion: { hada: 'Hadas', goblin: 'Hadas' }, enemistades: [['Hadas', 'Goblins']] } }
    let n = 0
    for (let s = 1; s <= 10; s++) n += correr(opts, s).registro.filter((e) => e.evento === 'dano' && /^(Hada|Goblin)/.test(e.a) && /^(Hada|Goblin)/.test(e.actor)).length
    expect(n).toBe(0)
  })
  it('las enemistades dividen la atención: los PJ reciben menos daño que sin ellas', () => {
    const daño = (opts) => { let t = 0; for (let s = 1; s <= 30; s++) t += correr(opts, s).pjs[0].pgPerdidos; return t }
    const conEnemistad = daño({ facciones: { asignacion: { hada: 'Hadas', goblin: 'Goblins' }, enemistades: [['Hadas', 'Goblins']] } })
    expect(conEnemistad).toBeLessThan(daño({}))
  })
})

describe('refuerzos que llegan en la ronda N (criterio nuestro)', () => {
  const run = (refuerzos, semilla = 2) => simularConRegistro([combatienteDePj(pj({ pv: 200, pvMax: 200 })), ...mons([goblin, 1], [hada, 1])], { refuerzos }, semilla)
  it('el refuerzo no actúa ni se puede atacar antes de llegar, y el combate no termina antes', () => {
    const r = run({ hada: 4 })
    const llegada = r.registro.find((e) => e.evento === 'refuerzos')
    expect(llegada).toBeTruthy()
    expect(llegada.ronda).toBe(4)
    expect(r.registro.filter((e) => e.ronda < 4 && (e.actor === 'Hada' || e.a === 'Hada'))).toHaveLength(0)
    expect(r.rondas).toBeGreaterThanOrEqual(4)
    expect(r.ganador).toBe('pj')
  })
  it('sin refuerzos todos entran en la ronda 1', () => {
    expect(run({}).registro.some((e) => e.evento === 'refuerzos')).toBe(false)
  })
  it('la moral no cuenta a los refuerzos pendientes como bajas', () => {
    const r = run({ hada: 6 })
    expect(r.registro.filter((e) => /Moral de los monstruos/.test(e.texto)).length).toBeLessThanOrEqual(1)
  })
})
