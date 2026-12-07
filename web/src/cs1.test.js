import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_SUPPLEMENTS,
  SUPPLEMENTS_STORAGE_KEY,
  getClases,
  getMagicItems,
  getMonsters,
  getSpells,
  getTrasfondos,
  loadSupplements,
  saveSupplements,
  toggleSupplement,
} from './supplements'
import {
  cs1Clases,
  cs1CrepusculoEncuentros,
  cs1CrepusculoRumores,
  cs1CrepusculoZonas,
  cs1MagicItems,
  cs1Patrones,
  cs1Percances,
  cs1SharedSpellCircles,
  cs1TesoroDiabolico,
  cs1TitulosNivel,
  cs1Trasfondos,
} from './cs1Data'
import cs1Spells from './cs1Spells.json'
import cs1Monsters from './cs1Monsters.json'
import { characterSpellDeck, spellSummaryMeta } from './cardDeck'
import { derivados } from './Creator'

function coversRange2to12(rows) {
  const covered = new Set()
  for (const [rg] of rows) {
    const [a, b] = rg.split('-').map(Number)
    for (let n = a; n <= (b ?? a); n++) covered.add(n)
  }
  for (let n = 2; n <= 12; n++) {
    if (!covered.has(n)) return false
  }
  return true
}

const store = new Map()
const mockStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)) },
  removeItem: (k) => { store.delete(k) },
  clear: () => { store.clear() },
}
globalThis.localStorage = mockStorage

describe('Supplements state & persistence', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defaults to CS1 hidden (false)', () => {
    expect(DEFAULT_SUPPLEMENTS.cs1).toBe(false)
    expect(loadSupplements().cs1).toBe(false)
  })

  it('persists toggle state in localStorage', () => {
    const on = toggleSupplement('cs1')
    expect(on.cs1).toBe(true)
    expect(JSON.parse(localStorage.getItem(SUPPLEMENTS_STORAGE_KEY)).cs1).toBe(true)
    const off = toggleSupplement('cs1')
    expect(off.cs1).toBe(false)
  })

  it('recovers cleanly from invalid JSON in storage', () => {
    localStorage.setItem(SUPPLEMENTS_STORAGE_KEY, '{broken')
    expect(loadSupplements()).toEqual(DEFAULT_SUPPLEMENTS)
    saveSupplements({ cs1: true })
    expect(loadSupplements().cs1).toBe(true)
  })
})

describe('Cursed Scroll 1 data integrity & merging', () => {
  it('merges classes, backgrounds, spells, monsters and magic items only when cs1 is enabled', () => {
    expect(getClases({ cs1: false })).toHaveLength(4)
    expect(getClases({ cs1: true })).toHaveLength(7)

    expect(getTrasfondos({ cs1: false })).toHaveLength(20)
    expect(getTrasfondos({ cs1: true })).toHaveLength(40)

    const coreSpells = getSpells({ cs1: false })
    const allSpells = getSpells({ cs1: true })
    expect(allSpells.length).toBe(coreSpells.length + cs1Spells.length)
    expect(new Set(allSpells.map((s) => s.id)).size).toBe(allSpells.length)

    const witchSpells = allSpells.filter((s) => s.circulos.bruja)
    expect(witchSpells).toHaveLength(46)
    expect(Object.keys(cs1SharedSpellCircles)).toHaveLength(10)
    expect(cs1Spells).toHaveLength(36)

    const coreMon = getMonsters({ cs1: false })
    const allMon = getMonsters({ cs1: true })
    expect(allMon.length).toBe(coreMon.length + 14)
    expect(new Set(allMon.map((m) => m.id)).size).toBe(allMon.length)
    expect(cs1Monsters).toHaveLength(14)

    const coreMag = getMagicItems({ cs1: false })
    const allMag = getMagicItems({ cs1: true })
    expect(allMag.length).toBe(coreMag.length + cs1MagicItems.length)
    expect(new Set(allMag.map((m) => m.id)).size).toBe(allMag.length)
  })

  it('validates CS1 classes, patrons, mishaps, treasures and Gloaming tables', () => {
    expect(cs1Clases.map((c) => c.id)).toEqual(['caballero-san-ydris', 'brujo', 'bruja'])
    for (const c of cs1Clases) {
      expect(coversRange2to12(c.talentos)).toBe(true)
      expect(cs1TitulosNivel[c.id]).toHaveLength(5)
      for (const row of cs1TitulosNivel[c.id]) expect(row).toHaveLength(3)
    }

    expect(cs1Patrones).toHaveLength(6)
    for (const p of cs1Patrones) {
      expect(coversRange2to12(p.bendiciones)).toBe(true)
    }

    expect(cs1Trasfondos).toHaveLength(20)
    expect(cs1Percances['1-3']).toHaveLength(12)
    expect(cs1Percances['4-5']).toHaveLength(12)
    expect(cs1TesoroDiabolico).toHaveLength(20)

    expect(cs1CrepusculoRumores).toHaveLength(10)
    expect(Object.keys(cs1CrepusculoZonas)).toEqual(['Bosque', 'Pantano', 'Camino', 'Agua'])
    for (const arr of Object.values(cs1CrepusculoZonas)) expect(arr).toHaveLength(8)
    for (const arr of Object.values(cs1CrepusculoEncuentros)) expect(arr).toHaveLength(8)
  })
})

describe('CS1 cardDeck & Creator derivados integration', () => {
  it('labels Witch spells properly in spellSummaryMeta and characterSpellDeck', () => {
    const allSpells = getSpells({ cs1: true })
    const caldero = allSpells.find((s) => s.id === 'caldero')
    const meta = spellSummaryMeta(caldero)
    expect(meta.badges).toEqual(['Bruja 1º'])
    expect(meta.cd).toBe(11)

    const deck = characterSpellDeck(['caldero', 'mal-de-ojo'], allSpells)
    expect(deck.map((d) => d.id)).toEqual(['caldero', 'mal-de-ojo'])
  })

  it('computes derivados accurately for Bruja, Brujo and Caballero de San Ydris', () => {
    const baseStats = { fue: 14, des: 12, con: 12, int: 10, sab: 10, car: 16 }

    const bruja = derivados({
      clase: 'bruja',
      linaje: 'humano',
      nivel: 1,
      alineamiento: 'Caótico',
      familiar: 'cuervo',
      stats: baseStats,
      items: [],
      talentos: [],
    })
    expect(bruja.atributoConj).toBe('car')
    expect(bruja.conocidos[0]).toBe(3)
    expect(bruja.familiarObj?.nombre).toBe('Cuervo')
    expect(bruja.titulo).toBe('Susurrador')

    const cabNv1 = derivados({
      clase: 'caballero-san-ydris',
      linaje: 'humano',
      nivel: 1,
      alineamiento: 'Caótico',
      stats: baseStats,
      items: [],
      talentos: [],
    })
    expect(cabNv1.atributoConj).toBeNull()
    expect(cabNv1.posesionBonus).toBe(1)
    expect(cabNv1.titulo).toBe('Traidor')

    const cabNv7 = derivados({
      clase: 'caballero-san-ydris',
      linaje: 'humano',
      nivel: 7,
      alineamiento: 'Caótico',
      stats: baseStats,
      items: [],
      talentos: [],
    })
    expect(cabNv7.atributoConj).toBe('car')
    expect(cabNv7.conocidos.slice(0, 2)).toEqual([3, 2])
    expect(cabNv7.posesionBonus).toBe(4)
    expect(cabNv7.titulo).toBe('Guardia Negro')

    const brujo = derivados({
      clase: 'brujo',
      linaje: 'elfo',
      nivel: 3,
      alineamiento: 'Neutral',
      patron: 'mugdulblub',
      stats: baseStats,
      items: [],
      talentos: [],
    })
    expect(brujo.atributoConj).toBeNull()
    expect(brujo.patronObj?.nombre).toBe('Mugdulblub')
    expect(brujo.titulo).toBe('Canalizador')
  })
})
