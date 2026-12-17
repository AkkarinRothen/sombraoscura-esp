import { describe, expect, it } from 'vitest'
import { aplicarObjetosExtra, excluidosDePreset, faltantesDePreset, presetDeSeleccion } from './simPresets'
import { combatienteDePj } from './combatSim'

describe('presets de jugadores', () => {
  it('guarda los incluidos y reconstruye los excluidos', () => {
    const mesa = ['Aria', 'Bran', 'Cora']
    const preset = { pjs: presetDeSeleccion(mesa, { Bran: true }) }
    expect(preset.pjs).toEqual(['Aria', 'Cora'])
    expect(excluidosDePreset(preset, mesa)).toEqual({ Bran: true })
    expect(excluidosDePreset(preset, ['Aria', 'Bran', 'Cora', 'Dex'])).toEqual({ Bran: true, Dex: true })
  })
  it('avisa de los que ya no están', () => { expect(faltantesDePreset({ pjs: ['Aria', 'Zed'] }, ['Aria'])).toEqual(['Zed']) })
})

describe('objetos extra', () => {
  const ficha = { nombre: 'Aria', pv: 10, pvMax: 10, ca: 12, nivel: 1, mods: {}, ataques: 'Espada +2 (1d8)', conjuros: '', equipo: 'Cuerda' }
  it('suma pociones con dado y equipo', () => {
    const { ficha: f, pociones } = aplicarObjetosExtra(ficha, { pociones: [{ dado: '1d6', cantidad: 2 }, { dado: 'rara', cantidad: 0 }], equipo: 'Escudo +1' })
    expect(f.equipo).toBe('Cuerda, Escudo +1')
    expect(pociones).toEqual([{ dado: '1d6' }, { dado: '1d6' }])
    const pj = combatienteDePj(f)
    pj.pociones.push(...pociones)
    expect(pj.pociones).toHaveLength(2)
    expect(aplicarObjetosExtra(ficha, { pociones: [{ dado: '', cantidad: 1 }] }).pociones).toEqual([{}])
  })
  it('sin extra no cambia nada', () => { expect(aplicarObjetosExtra(ficha, null).ficha).toBe(ficha) })
})
