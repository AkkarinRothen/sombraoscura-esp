import { beforeEach, describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import {
  cardDensity,
  deleteDeckPreset,
  duplicateDeckPreset,
  expandDeckCards,
  generateEncounterDeck,
  loadSavedDecks,
  mirrorRowSlots,
  paginateCards,
  parseMonsterStats,
  resolveCardImage,
  saveDeck,
  saveDeckPreset,
  updateDeckMeta,
} from './monsterCards'

function mockStorage() {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
    removeItem: (k) => { store.delete(k) },
    clear: () => { store.clear() },
  }
}

describe('monsterCards', () => {
  beforeEach(() => {
    mockStorage()
  })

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

  it('expande copias múltiples con numeración, notas e imágenes normalizadas y omite IDs inexistentes', () => {
    const goblin = monsters.find((m) => m.id === 'goblin')
    const aboleth = monsters.find((m) => m.id === 'aboleth')
    const cards = expandDeckCards(
      [
        {
          id: 'goblin',
          qty: 3,
          note: 'Lleva llave oxidada y 12 mo',
          image: 'https://drive.google.com/file/d/AbC123_xyz/view?usp=sharing',
        },
        { id: 'no-existe', qty: 2 },
        { id: 'aboleth', qty: 1 },
      ],
      [goblin, aboleth]
    )
    expect(cards).toHaveLength(4)
    expect(cards[0].copyIndex).toBe(1)
    expect(cards[0].copyTotal).toBe(3)
    expect(cards[0].note).toBe('Lleva llave oxidada y 12 mo')
    expect(cards[0].image).toBe('https://drive.google.com/thumbnail?id=AbC123_xyz&sz=w400')
    expect(cards[2].copyIndex).toBe(3)
    expect(cards[3].monster.id).toBe('aboleth')
    expect(cards[3].copyTotal).toBe(1)
  })

  it('valida resolveCardImage para Google Drive, dataURLs y rechaza esquemas inseguros', () => {
    expect(resolveCardImage('https://example.com/goblin.png')).toBe('https://example.com/goblin.png')
    expect(resolveCardImage('data:image/jpeg;base64,abc123')).toBe('data:image/jpeg;base64,abc123')
    expect(resolveCardImage('javascript:alert(1)')).toBe('')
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

  it('asigna densidad tipográfica adaptativa según largo, formato y extras', () => {
    const goblin = monsters.find((m) => m.id === 'goblin')
    const boss = monsters.find((m) => m.nombre.includes('Obe-Ixx'))
    expect(cardDensity(goblin, 'a6', true)).toBe('normal')
    expect(cardDensity(goblin, 'poker', true, { image: 'https://x/a.jpg', note: 'Lleva 50 mo y una gema roja brillante' })).toBe('compact')
    expect(cardDensity(boss, 'a6', true)).toBe('micro')
    expect(cardDensity(boss, 'poker', true)).toBe('micro')
  })

  it('genera encuentros coherentes para banda, jefe y solitario en distintos niveles', () => {
    const deterministic = () => 0.25
    const banda = generateEncounterDeck(monsters, { partyLevel: 2, difficulty: 'normal', style: 'banda', totalCards: 4, rng: deterministic })
    expect(banda.reduce((s, x) => s + x.qty, 0)).toBe(4)
    expect(banda.every((x) => monsters.some((m) => m.id === x.id))).toBe(true)

    const jefe = generateEncounterDeck(monsters, { partyLevel: 3, difficulty: 'normal', style: 'jefe', totalCards: 4, rng: deterministic })
    expect(jefe.reduce((s, x) => s + x.qty, 0)).toBe(4)
    expect(jefe[0].qty).toBe(1)

    const solo = generateEncounterDeck(monsters, { partyLevel: 5, difficulty: 'mortal', style: 'solitario', totalCards: 4, rng: deterministic })
    expect(solo).toHaveLength(1)
    expect(solo[0].qty).toBe(1)
  })

  it('guarda, duplica y borra mazos de aventura preservando notas e imágenes', () => {
    const saved = saveDeckPreset('Cripta de la Antorcha', [
      { id: 'goblin', qty: 3, note: 'Emboscada en el pasillo' },
    ])
    expect(saved).toHaveLength(1)
    expect(saved[0].name).toBe('Cripta de la Antorcha')
    expect(saved[0].items[0].note).toBe('Emboscada en el pasillo')

    const dup = duplicateDeckPreset(saved[0].id)
    expect(dup).toHaveLength(2)
    expect(dup[0].name).toBe('Cripta de la Antorcha (copia)')
    expect(dup[0].items[0].note).toBe('Emboscada en el pasillo')

    deleteDeckPreset(dup[0].id)
    expect(loadSavedDecks()).toHaveLength(1)
  })

  it('preserva espacios al escribir notas en updateDeckMeta y usa m.pg en Pantera', () => {
    saveDeck([{ id: 'goblin', qty: 1 }])
    const step1 = updateDeckMeta('goblin', { note: 'Guarda ' })
    expect(step1[0].note).toBe('Guarda ')
    const step2 = updateDeckMeta('goblin', { note: 'Guarda 12 mo' })
    expect(step2[0].note).toBe('Guarda 12 mo')

    const pantera = monsters.find((m) => m.nombre === 'Pantera')
    const st = parseMonsterStats(pantera)
    expect(st.pgText).toBe('14')
    expect(st.pgNum).toBe(14)
  })
})
