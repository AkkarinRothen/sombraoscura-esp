import { describe, expect, it } from 'vitest'
import { combatienteDePj, modoEntre, recuperarEntre, simularCampana, simularSesionMuestra } from './combatSim'

const pj = (extra = {}) => ({
  nombre: 'Aria', clase: 'Guerrero', nivel: '3', pv: 12, pvMax: 12, ca: 12,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada larga +3 (1d8)', conjuros: '', equipo: 'Poción de curación 1d6, Flechas 10', ...extra,
})
const orco = { id: 'o', nombre: 'Orco', pg: 9, ca: 11, nv: 1, stats: 'CA 11, PG 9, ATQ 1 hacha +3 (1d8), MV cerca, F 0, D 0, C 0, I 0, S 0, Ca 0, AL C, NV 1', rasgos: [] }
const grupo = () => [combatienteDePj(pj()), combatienteDePj(pj({ nombre: 'Bruno' }))]
const escenas = (extra = {}) => Array.from({ length: 4 }, () => ({ grupo: [{ monstruo: orco, cantidad: 2 }], minutos: 5, ...extra }))
const muestra = (entreEscenas, e = escenas()) => simularSesionMuestra(grupo(), e, { semilla: 11, descanso: 'sin', entreEscenas })

describe('qué pasa entre escenas encadenadas (criterio nuestro)', () => {
  it('la escena puede anular el modo global; lo desconocido es «seguir»', () => {
    expect(modoEntre({}, 'vida')).toBe('vida')
    expect(modoEntre({ entre: 'todo' }, 'vida')).toBe('todo')
    expect(modoEntre({ entre: 'global' }, 'vida')).toBe('vida')
    expect(modoEntre({ entre: 'seguir' }, 'todo')).toBe('seguir')
    expect(modoEntre({}, undefined)).toBe('seguir')
    expect(modoEntre({}, 'xyz')).toBe('seguir')
  })
  it('«vida» cura los PG pero no devuelve conjuros, pociones ni munición; «todo» sí', () => {
    const base = grupo()
    const gastado = [{ ...base[0], pg: 3, pociones: [], municion: { arco: 2, ballesta: null }, conjuros: [{ nombre: 'X', perdido: true }] }]
    const vida = recuperarEntre(gastado, base, 'vida')[0]
    expect(vida.pg).toBe(vida.pgMax)
    expect(vida.pociones).toHaveLength(0)
    expect(vida.municion.arco).toBe(2)
    expect(vida.conjuros[0].perdido).toBe(true)
    const todo = recuperarEntre(gastado, base, 'todo')[0]
    expect(todo.pg).toBe(todo.pgMax)
    expect(todo.pociones).toHaveLength(base[0].pociones.length)
    expect(todo.municion.arco).toBe(base[0].municion.arco)
    expect(recuperarEntre(gastado, base, 'seguir')).toBe(gastado)
  })
  it('en la sesión de muestra «seguir» no agrega pasos y los otros modos sí, con el grupo curado', () => {
    expect(muestra('seguir').pasos.some((p) => p.tipo === 'recupera')).toBe(false)
    const v = muestra('vida')
    const rec = v.pasos.filter((p) => p.tipo === 'recupera')
    expect(rec.length).toBeGreaterThan(0)
    rec.forEach((p) => p.pjs.filter((x) => !x.muerto).forEach((x) => expect(x.pg).toBe(x.pgMax)))
    expect(v.pasos.find((p) => p.tipo === 'recupera').nombre).toBe('Recuperan toda la vida')
    expect(muestra('todo').pasos.find((p) => p.tipo === 'recupera').nombre).toBe('Recuperan vida y recursos')
  })
  it('no recupera tras la última escena', () => {
    const p = muestra('vida').pasos
    expect(p.at(-1).tipo).not.toBe('recupera')
  })
  it('una escena puede tener su propio modo', () => {
    const e = escenas(); e[0].entre = 'todo'
    const p = muestra('seguir', e).pasos.filter((x) => x.tipo === 'recupera')
    expect(p).toHaveLength(1)
    expect(p[0].e).toBe(0)
  })
  it('recuperar la vida entre escenas mejora (o iguala) las chances de superar la aventura', () => {
    const dura = Array.from({ length: 6 }, () => ({ grupo: [{ monstruo: orco, cantidad: 3 }], minutos: 5 }))
    const seguir = simularCampana(grupo(), dura, { n: 300, semilla: 4, descanso: 'sin', entreEscenas: 'seguir' })
    const vida = simularCampana(grupo(), dura, { n: 300, semilla: 4, descanso: 'sin', entreEscenas: 'vida' })
    const todo = simularCampana(grupo(), dura, { n: 300, semilla: 4, descanso: 'sin', entreEscenas: 'todo' })
    expect(vida.completas).toBeGreaterThanOrEqual(seguir.completas)
    expect(todo.completas).toBeGreaterThanOrEqual((vida.completas) - 0.03)
  })
})
