import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_SUPPLEMENTS,
  SUPPLEMENTS,
  getAllArmaduras,
  getAllArmas,
  getAllClases,
  getArmaduras,
  getArmas,
  getClases,
  getDeidades,
  getMagicItems,
  getMonsters,
  getSpells,
  getTrasfondos,
  loadSupplements,
  saveSupplements,
  toggleSupplement,
} from './supplements'
import {
  cs3Andrik,
  cs3Armaduras,
  cs3ArmadurasPermitidas,
  cs3Armas,
  cs3ArmasPermitidas,
  cs3Clases,
  cs3DadoVida,
  cs3Deidades,
  cs3Embarcaciones,
  cs3Juramentos,
  cs3MagicItems,
  cs3MarArtico,
  cs3PenitenciaVidente,
  cs3Refuerzos,
  cs3TitulosNivel,
  cs3Trasfondos,
} from './cs3Data'
import cs3Spells from './cs3Spells.json'
import cs3Monsters from './cs3Monsters.json'
import { rollSpell } from './dice'
import { buildCreatorMesaPreset, isCs3EnabledForTable, tituloExt } from './lobbyAdmin'
import { mesaRowToCreatorPj } from './mesaToCreator'

describe('Cursed Scroll 3 (Sol de Medianoche) — data & supplements integration', () => {
  beforeEach(() => {
    const store = new Map()
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    }
  })

  it('registers CS3 in SUPPLEMENTS and defaults cs1/cs2/cs3 to false', () => {
    expect(SUPPLEMENTS.some((s) => s.id === 'cs3')).toBe(true)
    expect(DEFAULT_SUPPLEMENTS).toEqual({ cs1: false, cs2: false, cs3: false })
    expect(loadSupplements()).toEqual({ cs1: false, cs2: false, cs3: false })
  })

  it('toggles CS3 independently in localStorage', () => {
    toggleSupplement('cs3')
    expect(loadSupplements()).toEqual({ cs1: false, cs2: false, cs3: true })
    saveSupplements({ cs1: true, cs2: false, cs3: true })
    expect(loadSupplements()).toEqual({ cs1: true, cs2: false, cs3: true })
  })

  it('exposes the 2 CS3 classes (Lobo de Mar, Vidente) with full hit dice, gear perms, and titles', () => {
    const core = getClases({ cs1: false, cs2: false, cs3: false })
    const withCs3 = getClases({ cs1: false, cs2: false, cs3: true })
    expect(withCs3.length).toBe(core.length + 2)
    expect(withCs3.some((c) => c.id === 'lobo-de-mar')).toBe(true)
    expect(withCs3.some((c) => c.id === 'vidente')).toBe(true)
    expect(getAllClases().length).toBe(core.length + 8)
    for (const c of cs3Clases) {
      expect(cs3DadoVida[c.id]).toBeGreaterThanOrEqual(6)
      expect(cs3ArmasPermitidas[c.id]).toBeTruthy()
      expect(cs3ArmadurasPermitidas[c.id]).toBeTruthy()
      expect(cs3TitulosNivel[c.id]).toHaveLength(5)
    }
  })

  it('exposes 20 Vidente spells, 20 Nordic backgrounds, 3 Old Gods, 2 weapons, and Escudo redondo', () => {
    const coreSpells = getSpells({ cs1: false, cs3: false })
    const withCs3Spells = getSpells({ cs1: false, cs3: true })
    expect(cs3Spells).toHaveLength(20)
    expect(withCs3Spells.length).toBe(coreSpells.length + 20)
    expect(cs3Spells.every((s) => s.source === 'cs3' && typeof s.circulos.vidente === 'number')).toBe(true)

    expect(cs3Trasfondos).toHaveLength(20)
    expect(getTrasfondos({ cs3: true }).length).toBe(getTrasfondos({}).length + 20)

    expect(cs3Deidades).toHaveLength(3)
    expect(getDeidades({ cs3: true }).some((d) => d.nombre === 'Odín')).toBe(true)

    expect(cs3Armas).toHaveLength(2)
    expect(getArmas({ cs3: true }).some((a) => a.id === 'hachamano')).toBe(true)
    expect(getAllArmas().some((a) => a.id === 'bastoncs3')).toBe(true)

    expect(cs3Armaduras).toHaveLength(1)
    expect(getArmaduras({ cs3: true }).some((a) => a.id === 'escudoredondo')).toBe(true)
    expect(getAllArmaduras().some((a) => a.id === 'escudoredondo')).toBe(true)
  })

  it('exposes 12 CS3 monsters and 4 CS3 magic items with valid schemas', () => {
    expect(cs3Monsters).toHaveLength(12)
    const coreM = getMonsters({})
    expect(getMonsters({ cs3: true }).length).toBe(coreM.length + 12)
    for (const m of cs3Monsters) {
      expect(m.source).toBe('cs3')
      expect(typeof m.ca).toBe('number')
      expect(typeof m.pg).toBe('number')
      expect(typeof m.nv).toBe('number')
      expect(['L', 'N', 'C']).toContain(m.al)
    }
    expect(cs3Monsters.find((m) => m.id === 'cs3-valquiria')?.nv).toBe(14)

    expect(cs3MagicItems).toHaveLength(4)
    expect(getMagicItems({ cs3: true }).length).toBe(getMagicItems({}).length + 4)
    for (const item of cs3MagicItems) {
      expect(typeof item.desc).toBe('string')
      expect(Array.isArray(item.rasgos)).toBe(true)
      expect(item.rasgos.length).toBeGreaterThan(0)
    }
  })

  it('has complete CS3 tables (Penitencia, Embarcaciones, Juramentos, Refuerzos d20, Andrik, Mar Ártico d100)', () => {
    expect(cs3PenitenciaVidente).toHaveLength(5)
    expect(cs3Embarcaciones).toHaveLength(5)
    expect(cs3Juramentos).toHaveLength(3)
    expect(cs3Refuerzos).toHaveLength(20)
    expect(cs3Andrik.rumores).toHaveLength(10)
    expect(cs3Andrik.botinLoboDeMar).toHaveLength(20)
    expect(cs3MarArtico).toHaveLength(50)
    expect(cs3MarArtico[0].min).toBe(1)
    expect(cs3MarArtico[cs3MarArtico.length - 1].max).toBe(100)
  })

  it('triggers Penitencia del Vidente warning on natural 1 and supports CS3 in lobbyAdmin + mesaToCreator', () => {
    const fumble = rollSpell({ nombre: 'Cántico', circulo: 1, bonus: 2, clase: 'Vidente' }, () => 0.0)
    expect(fumble.fumble).toBe(true)
    expect(fumble.aviso1).toMatch(/Penitencia del Vidente/i)

    expect(tituloExt('lobo-de-mar', 'Legal', 7)).toBe('Jarl')
    expect(tituloExt('vidente', 'Neutral', 9)).toBe('Vidente de Freya')
    expect(isCs3EnabledForTable({ cs3: 'si' })).toBe(true)
    expect(buildCreatorMesaPreset({ id: 'm3', titulo: 'Andrik', cs3: 'si' }).cs3).toBe(true)

    const pj = mesaRowToCreatorPj({
      nombre: 'Sigurd',
      linaje: 'Humano',
      clase: 'Lobo de Mar',
      nivel: 3,
      pg: 18,
      ca: 15,
      equipo: 'Hacha de mano, Escudo redondo, Hacha de Nueve Ojos',
    })
    expect(pj.clase).toBe('lobo-de-mar')
    expect(pj.items.some((it) => it.k === 'arma' && it.id === 'hachamano')).toBe(true)
    expect(pj.items.some((it) => it.k === 'armadura' && it.id === 'escudoredondo')).toBe(true)
    expect(pj.items.some((it) => it.k === 'magico' && it.id === 'cs3-hacha-nueve-ojos')).toBe(true)
  })
})
