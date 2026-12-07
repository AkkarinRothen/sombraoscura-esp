import { beforeEach, describe, expect, it } from 'vitest'
import spells from './spells.json'
import treasures from './treasures.json'
import {
  addToTypedDeck,
  characterSpellDeck,
  clearTypedDeck,
  expandTypedCards,
  loadTypedDeck,
  setTypedDeckQty,
  spellSummaryMeta,
  typedCardDensity,
} from './cardDeck'
import { paginateCards } from './monsterCards'

function mockStorage() {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
    removeItem: (k) => { store.delete(k) },
    clear: () => { store.clear() },
  }
}

describe('cardDeck (Conjuros, Objetos Mágicos y Carpas)', () => {
  beforeEach(() => {
    mockStorage()
  })

  it('calcula CD y etiquetas válidas para los 85 conjuros oficiales', () => {
    expect(spells.length).toBe(85)
    for (const s of spells) {
      const meta = spellSummaryMeta(s)
      expect(meta.badges.length, `Sin badges en ${s.nombre}`).toBeGreaterThan(0)
      expect(meta.cd).toBeGreaterThanOrEqual(11)
      expect(meta.cd).toBeLessThanOrEqual(15)
    }
    const abrir = spells.find((s) => s.id === 'abrir')
    expect(spellSummaryMeta(abrir)).toEqual({ badges: ['Mago 2º'], circle: 2, cd: 12 })
  })

  it('expande y calcula densidad para conjuros y los 97 objetos mágicos', () => {
    expect(treasures.magic.length).toBe(97)
    const cards = expandTypedCards(
      [{ id: 'alfombra-voladora', qty: 2 }, { id: 'inexistente', qty: 1 }],
      treasures.magic
    )
    expect(cards).toHaveLength(2)
    expect(cards[0].copyIndex).toBe(1)
    expect(cards[1].copyIndex).toBe(2)

    for (const m of treasures.magic) {
      expect(['normal', 'compact', 'ultra', 'micro']).toContain(typedCardDensity(m, 'magic', 'poker'))
    }
  })

  it('mantiene mazos independientes en localStorage para spells y magic', () => {
    addToTypedDeck('spells', 'abrir', 2)
    addToTypedDeck('magic', 'alfombra-voladora', 1)
    expect(loadTypedDeck('spells')).toEqual([{ id: 'abrir', qty: 2 }])
    expect(loadTypedDeck('magic')).toEqual([{ id: 'alfombra-voladora', qty: 1 }])

    setTypedDeckQty('spells', 'abrir', 3)
    expect(loadTypedDeck('spells')[0].qty).toBe(3)

    clearTypedDeck('spells')
    expect(loadTypedDeck('spells')).toEqual([])
    expect(loadTypedDeck('magic')).toHaveLength(1)
  })

  it('pagina formato Carpa MJ (tent) a 2 tarjetas por hoja A4', () => {
    const pages = paginateCards(['M1', 'M2', 'M3'], 'tent')
    expect(pages).toEqual([['M1', 'M2'], ['M3']])
  })

  it('resuelve conjuros de personaje desde IDs del Creador y nombres de la Mesa sin duplicar', () => {
    const priestDeck = characterSpellDeck(['curar-heridas', 'luz'], spells, { includeTurnUndead: true })
    expect(priestDeck.map((d) => d.id)).toEqual(['expulsar-no-muertos', 'curar-heridas', 'luz'])

    const mesaDeck = characterSpellDeck(['Curar Heridas', 'Expulsar No Muertos', 'curar heridas', 'Inexistente'], spells)
    expect(mesaDeck.map((d) => d.id)).toEqual(['curar-heridas', 'expulsar-no-muertos'])
  })
})
