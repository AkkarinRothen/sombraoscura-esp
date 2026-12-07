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
  cs1ArmadurasPermitidas,
  cs1ArmasPermitidas,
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
import { rollSpell } from './dice'
import { mesaRowToCreatorPj } from './mesaToCreator'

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

    const cabConTalento = derivados({
      clase: 'caballero-san-ydris',
      linaje: 'humano',
      nivel: 3,
      alineamiento: 'Legal',
      stats: baseStats,
      items: [],
      talentos: [{ tirada: 2, texto: 'Tu bonificación de daño de Posesión Demoníaca aumenta en +1' }],
    })
    expect(cabConTalento.posesionBonus).toBe(3)
  })

  it('enforces exact CS1 armor and weapon proficiencies (Bruja cannot use Escudo)', () => {
    expect(cs1ArmadurasPermitidas.bruja).toEqual(['gambeson'])
    expect(cs1ArmadurasPermitidas.bruja).not.toContain('escudo')
    expect(cs1ArmadurasPermitidas.brujo).toContain('escudo')
    expect(cs1ArmadurasPermitidas.brujo).not.toContain('placas')
    expect(cs1ArmadurasPermitidas['caballero-san-ydris']).toBeNull()

    expect(cs1ArmasPermitidas.bruja).toEqual(['daga', 'baston'])
    expect(cs1ArmasPermitidas['caballero-san-ydris']).toContain('ballesta')
    expect(cs1ArmasPermitidas['caballero-san-ydris']).not.toContain('arcolargo')
    expect(cs1ArmasPermitidas['caballero-san-ydris']).not.toContain('arcocorto')
  })

  it('triggers Percance diabólico warning on natural 1 for Bruja and Caballero de San Ydris', () => {
    const rollOne = () => 0 // 1 + Math.floor(0 * 20) === 1
    const rBruja = rollSpell({ nombre: 'Caldero', circulo: 1, bonus: 2, clase: 'Bruja' }, rollOne)
    expect(rBruja.fumble).toBe(true)
    expect(rBruja.aviso1).toMatch(/Percance diabólico/i)

    const rCab = rollSpell({ nombre: 'Mal de Ojo', circulo: 1, bonus: 1, clase: 'Caballero de San Ydris' }, rollOne)
    expect(rCab.fumble).toBe(true)
    expect(rCab.aviso1).toMatch(/Percance diabólico/i)

    const rMago = rollSpell({ nombre: 'Proyectil Mágico', circulo: 1, bonus: 2, clase: 'Mago' }, rollOne)
    expect(rMago.aviso1).toMatch(/Incidente arcano/i)
  })

  it('round-trips CS1 characters from Mesa into Creator without losing class, spells, patron, or familiar', () => {
    const brujaPj = mesaRowToCreatorPj({
      nombre: 'Morwen',
      linaje: 'Humano',
      clase: 'Bruja',
      nivel: '3',
      alineamiento: 'Caótico',
      trasfondo: 'Nacido de brujas',
      idiomas: 'Común, Infernal, Primordial, Silvano, Élfico',
      rasgo: 'Familiar: Cuervo (Sombra) · +2 a Carisma',
      conjuros: 'Caldero, Mal de Ojo, Ojo de Gato',
      equipo: 'Bastón, Espada Esmeralda',
      pg: '9',
      car: '16 / +3',
    })
    expect(brujaPj.clase).toBe('bruja')
    expect(brujaPj.paso).toBe(7)
    expect(brujaPj.familiar).toBe('cuervo')
    expect(brujaPj.familiarNombre).toBe('Sombra')
    expect(brujaPj.conjuros).toEqual(['caldero', 'mal-de-ojo', 'ojo-de-gato'])
    expect(brujaPj.idiomas).toEqual(['Élfico'])
    expect(brujaPj.items.some((it) => it.k === 'magico' && it.id === 'cs1-espada-esmeralda')).toBe(true)

    const brujoPj = mesaRowToCreatorPj({
      nombre: 'Vex',
      linaje: 'Elfo',
      clase: 'Brujo',
      nivel: '2',
      alineamiento: 'Neutral',
      rasgo: 'Patrón: Mugdulblub · Bendición: +2 a Destreza o Constitución',
      pg: '10',
    })
    expect(brujoPj.clase).toBe('brujo')
    expect(brujoPj.paso).toBe(6)
    expect(brujoPj.patron).toBe('mugdulblub')
    expect(brujoPj.bendiciones).toHaveLength(1)

    const cabNv2 = mesaRowToCreatorPj({
      nombre: 'Sir Malakor',
      linaje: 'Humano',
      clase: 'Caballero de San Ydris',
      nivel: '2',
      pg: '12',
    })
    expect(cabNv2.clase).toBe('caballero-san-ydris')
    expect(cabNv2.paso).toBe(6)
  })
})
