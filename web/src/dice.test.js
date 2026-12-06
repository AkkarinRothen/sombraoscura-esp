import { describe, it, expect } from 'vitest'
import { rollD20, rollDiceExpr, splitDamageOptions, parseAttackEntry, rollAttack, rollSpell } from './dice'

const seq = (vals) => {
  let i = 0
  return () => vals[i++ % vals.length]
}

describe('dice.js — tiradas de ataque, daño y conjuros', () => {
  it('rollD20 respeta normal, ventaja y desventaja', () => {
    expect(rollD20('norm', seq([0.95])).usado).toBe(20)
    expect(rollD20('norm', seq([0.95])).crit).toBe(true)
    expect(rollD20('norm', seq([0.0])).fumble).toBe(true)
    expect(rollD20('vent', seq([0.1, 0.8])).usado).toBe(17)
    expect(rollD20('desv', seq([0.1, 0.8])).usado).toBe(3)
  })

  it('rollDiceExpr suma dados y duplica cantidad de dados en crítico (×2)', () => {
    const norm = rollDiceExpr('1d8 +2', 1, seq([0.5])) // d8 = 5, +2 = 7
    expect(norm.total).toBe(7)
    expect(norm.count).toBe(1)

    const crit = rollDiceExpr('1d8 +2', 2, seq([0.5, 0.5])) // 2d8 = 5+5, +2 = 12 (bono NO se duplica)
    expect(crit.total).toBe(12)
    expect(crit.count).toBe(2)
  })

  it('splitDamageOptions soporta armas versátiles con bono compartido o separado', () => {
    expect(splitDamageOptions('1d8/1d10 +1')).toEqual(['1d8+1', '1d10+1'])
    expect(splitDamageOptions('1d8+1 / 1d10+1')).toEqual(['1d8+1', '1d10+1'])
    expect(splitDamageOptions('1d6')).toEqual(['1d6'])
  })

  it('parseAttackEntry interpreta ataques guardados en Google Sheet', () => {
    expect(parseAttackEntry('Hacha de guerra ★ +3 (1d8+1 / 1d10+1)')).toEqual({
      nombre: 'Hacha de guerra ★',
      atqMod: 3,
      dados: ['1d8+1', '1d10+1'],
      raw: 'Hacha de guerra ★ +3 (1d8+1 / 1d10+1)',
    })
    expect(parseAttackEntry('Espada larga +2 (1d8)')).toEqual({
      nombre: 'Espada larga',
      atqMod: 2,
      dados: ['1d8'],
      raw: 'Espada larga +2 (1d8)',
    })
  })

  it('rollAttack duplica los dados de daño automáticamente con 20 natural', () => {
    const res = rollAttack({ nombre: 'Espada larga', atqMod: 3, dado: '1d8+1', modo: 'norm' }, seq([0.99, 0.5, 0.5]))
    expect(res.crit).toBe(true)
    expect(res.total).toBe(23)
    expect(res.dmg.count).toBe(2)
    expect(res.dmg.total).toBe(11)
  })

  it('rollSpell calcula CD 10 + círculo y detecta éxito, fallo y 1 natural', () => {
    const ok = rollSpell({ nombre: 'Proyectil mágico', circulo: 1, bonus: 3, clase: 'Mago' }, seq([0.45])) // d20=10 + 3 = 13 >= 11
    expect(ok.cd).toBe(11)
    expect(ok.exito).toBe(true)

    const fail = rollSpell({ nombre: 'Bola de fuego', circulo: 3, bonus: 2, clase: 'Mago' }, seq([0.0])) // d20=1
    expect(fail.cd).toBe(13)
    expect(fail.exito).toBe(false)
    expect(fail.fumble).toBe(true)
    expect(fail.aviso1).toMatch(/Incidente arcano/i)

    const sacFail = rollSpell({ nombre: 'Curar heridas', circulo: 1, bonus: 2, clase: 'Sacerdote' }, seq([0.0]))
    expect(sacFail.aviso1).toMatch(/penitencia/i)
  })
})
