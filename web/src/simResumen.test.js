import { describe, expect, it } from 'vitest'
import { resumenSimulacion } from './simResumen'

describe('resumenSimulacion', () => {
  it('avisa lo que falta', () => {
    const r = resumenSimulacion({})
    expect(r.listo).toBe(false)
    expect(r.filas.filter((f) => f.falta).map((f) => f.paso)).toEqual(['grupo', 'encuentro'])
  })
  it('describe grupo, encuentro, tácticas y reglas', () => {
    const r = resumenSimulacion({ pjs: [{ nombre: 'Aria' }, { nombre: 'Bran' }], grupo: [{ cantidad: 3, monstruo: { nombre: 'Goblin' } }], opts: { n: 300, moral: true, moralModo: 'rendirse', estrategiaPj: { retirada: 0.25, curaA: 'lanzadores', orden: 'lanzadores' }, peligros: [{}] } })
    expect(r.listo).toBe(true)
    const txt = r.filas.map((f) => f.texto).join('\n')
    expect(txt).toMatch(/2 PJ: Aria, Bran/)
    expect(txt).toMatch(/3× Goblin/)
    expect(txt).toMatch(/se retira con 25 % de PG/)
    expect(txt).toMatch(/lanzadores actúan primero/)
    expect(txt).toMatch(/300 combates · moral: se rinden/)
    expect(txt).toMatch(/1 peligro/)
  })
})
