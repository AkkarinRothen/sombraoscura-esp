import { describe, expect, it } from 'vitest'
import { iconoDe } from './iconos'
import monsters from './monsters.json'

describe('iconoDe', () => {
  it('elige por nombre de monstruo y por clase', () => {
    expect(iconoDe('Esqueleto 2', 'monstruo')).toBe('💀')
    expect(iconoDe('Dragón de Fuego', 'monstruo')).toBe('🐉')
    expect(iconoDe('Goblin 1', 'monstruo')).toBe('👺')
    expect(iconoDe('Lyra', 'pj', 'Mago')).toBe('🪄')
    expect(iconoDe('Brienna', 'pj', 'Guerrera')).toBe('⚔️')
  })
  it('todo el bestiario tiene un icono', () => {
    for (const m of monsters) expect(iconoDe(m.nombre, 'monstruo')).toBeTruthy()
  })
})
