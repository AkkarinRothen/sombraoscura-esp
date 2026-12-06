import { describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import {
  cardDensity,
  expandDeckCards,
  mirrorRowSlots,
  paginateCards,
  parseMonsterStats,
} from './monsterCards'

describe('monsterCards', () => {
  it('parsea correctamente los 232 monstruos oficiales sin perder ATQ, MV ni modificadores', () => {
    expect(monsters.length).toBe(232)
    for (const m of monsters) {
      const p = parseMonsterStats(m)
      expect(p.structured, `Falló structured en ${m.nombre}`).toBe(true)
      expect(p.caText, `Sin CA en ${m.nombre}`).toBeTruthy()
      expect(p.atq, `Sin ATQ en ${m.nombre}`).toBeTruthy()
      expect(p.mv, `Sin MV en ${m.nombre}`).toBeTruthy()
      expect(p.mods, `Sin mods en ${m.nombre}`).not.toBeNull()
      expect(Object.keys(p.mods)).toEqual(['F', 'D', 'C', 'I', 'S', 'Ca'])
    }
  })

  it('soporta monstruos homebrew con texto de stats libre sin romperse', () => {
    const hb = {
      id: 'hb-m-test',
      nombre: 'Espectro de Niebla',
      ca: 13,
      pg: 18,
      al: 'C',
      nv: 4,
      stats: 'Velocidad espectral, inmunidad al daño no mágico',
      rasgos: ['Toque gélido. 1d8 de frío.'],
      homebrew: true,
    }
    const p = parseMonsterStats(hb)
    expect(p.structured).toBe(false)
    expect(p.caText).toBe('13')
    expect(p.pgNum).toBe(18)
    expect(p.fallbackRaw).toBe(hb.stats)
  })

  it('expande copias múltiples con numeración y omite IDs inexistentes', () => {
    const goblin = monsters.find((m) => m.id === 'goblin')
    const aboleth = monsters.find((m) => m.id === 'aboleth')
    const cards = expandDeckCards(
      [
        { id: 'goblin', qty: 3 },
        { id: 'no-existe', qty: 2 },
        { id: 'aboleth', qty: 1 },
      ],
      [goblin, aboleth]
    )
    expect(cards).toHaveLength(4)
    expect(cards[0].copyIndex).toBe(1)
    expect(cards[0].copyTotal).toBe(3)
    expect(cards[2].copyIndex).toBe(3)
    expect(cards[3].monster.id).toBe('aboleth')
    expect(cards[3].copyTotal).toBe(1)
  })

  it('pagina y espeja filas correctamente para doble faz (2x2 y 3x3)', () => {
    const items = ['A', 'B', 'C', 'D', 'E']
    const pagesA6 = paginateCards(items, 'a6')
    expect(pagesA6).toEqual([['A', 'B', 'C', 'D'], ['E']])
    expect(mirrorRowSlots(pagesA6[0], 2, 4)).toEqual(['B', 'A', 'D', 'C'])
    expect(mirrorRowSlots(pagesA6[1], 2, 4)).toEqual([null, 'E', null, null])

    const pagesPoker = paginateCards(['1', '2', '3', '4'], 'poker')
    expect(mirrorRowSlots(pagesPoker[0], 3, 9)).toEqual([
      '3', '2', '1',
      null, null, '4',
      null, null, null,
    ])
  })

  it('asigna densidad tipográfica adaptativa según largo y formato', () => {
    const goblin = monsters.find((m) => m.id === 'goblin')
    const boss = monsters.find((m) => m.nombre.includes('Obe-Ixx'))
    expect(cardDensity(goblin, 'a6', true)).toBe('normal')
    expect(cardDensity(boss, 'a6', true)).toBe('micro')
    expect(cardDensity(boss, 'poker', true)).toBe('micro')
  })
})
