import { describe, expect, it, beforeEach } from 'vitest'
import {
  DEFAULT_SUPPLEMENTS,
  SUPPLEMENTS,
  getAllArmas,
  getAllClases,
  getArmas,
  getClases,
  getMagicItems,
  getMonsters,
  loadSupplements,
  saveSupplements,
  toggleSupplement,
} from './supplements'
import {
  cs2ArmadurasPermitidas,
  cs2Armas,
  cs2ArmasPermitidas,
  cs2Clases,
  cs2CombatesFoso,
  cs2DadoVida,
  cs2Djurum,
  cs2DonesLotoNegro,
  cs2EquipoMonturas,
  cs2HeridasPersistentes,
  cs2MagicItems,
  cs2Monturas,
  cs2PersonalidadMontura,
  cs2TitulosNivel,
  cs2Venenos,
} from './cs2Data'
import cs2Monsters from './cs2Monsters.json'
import { mesaRowToCreatorPj } from './mesaToCreator'
import { rollAttack, rollDiceExpr, splitDamageOptions } from './dice'
import { buildCreatorMesaPreset, isCs2EnabledForTable, tituloExt } from './lobbyAdmin'

describe('Cursed Scroll 2 (Arenas Rojas) — data & supplements integration', () => {
  beforeEach(() => {
    const store = new Map()
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    }
  })

  it('registers CS2 in SUPPLEMENTS and defaults both CS1 and CS2 to false', () => {
    expect(SUPPLEMENTS.some((s) => s.id === 'cs2')).toBe(true)
    expect(DEFAULT_SUPPLEMENTS).toMatchObject({ cs1: false, cs2: false })
    expect(loadSupplements()).toMatchObject({ cs1: false, cs2: false })
  })

  it('toggles CS2 independently of CS1 in localStorage', () => {
    toggleSupplement('cs2')
    expect(loadSupplements()).toMatchObject({ cs1: false, cs2: true })
    toggleSupplement('cs1')
    expect(loadSupplements()).toMatchObject({ cs1: true, cs2: true })
    saveSupplements({ cs1: false, cs2: true })
    expect(loadSupplements()).toMatchObject({ cs1: false, cs2: true })
  })

  it('exposes the 3 CS2 classes only when cs2 is enabled (and always in getAllClases)', () => {
    const core = getClases({ cs1: false, cs2: false })
    const withCs2 = getClases({ cs1: false, cs2: true })
    expect(withCs2.length).toBe(core.length + 3)
    const ids = withCs2.map((c) => c.id)
    expect(ids).toContain('jinete-desierto')
    expect(ids).toContain('luchador-foso')
    expect(ids).toContain('ras-godai')
    expect(getAllClases().length).toBeGreaterThanOrEqual(core.length + 6)
  })

  it('has complete hit dice, armor/weapon permissions, and level titles for all 3 CS2 classes', () => {
    for (const c of cs2Clases) {
      expect(cs2DadoVida[c.id]).toBeGreaterThanOrEqual(6)
      expect(cs2ArmadurasPermitidas[c.id]).toBeTruthy()
      expect(c.id in cs2ArmasPermitidas).toBe(true)
      expect(cs2TitulosNivel[c.id]).toHaveLength(5)
      for (const tier of cs2TitulosNivel[c.id]) {
        expect(tier).toHaveLength(3)
        expect(tier.every((t) => typeof t === 'string' && t.length > 0)).toBe(true)
      }
    }
  })

  it('exposes 9 CS2 weapons when cs2 is enabled', () => {
    const coreArmas = getArmas({ cs2: false })
    const withCs2 = getArmas({ cs2: true })
    expect(cs2Armas).toHaveLength(9)
    expect(withCs2.length).toBe(coreArmas.length + 9)
    expect(getAllArmas().length).toBeGreaterThanOrEqual(coreArmas.length + 9)
    expect(withCs2.some((a) => a.id === 'cimitarra' && a.source === 'cs2')).toBe(true)
    expect(withCs2.some((a) => a.id === 'cadenapuas' && a.source === 'cs2')).toBe(true)
  })

  it('exposes 14 CS2 monsters when cs2 is enabled with valid stat blocks', () => {
    expect(cs2Monsters).toHaveLength(14)
    const core = getMonsters({ cs1: false, cs2: false })
    const withCs2 = getMonsters({ cs1: false, cs2: true })
    expect(withCs2.length).toBe(core.length + 14)
    for (const m of cs2Monsters) {
      expect(m.source).toBe('cs2')
      expect(typeof m.ca).toBe('number')
      expect(typeof m.pg).toBe('number')
      expect(typeof m.nv).toBe('number')
      expect(['L', 'N', 'C']).toContain(m.al)
    }
    expect(cs2Monsters.find((m) => m.id === 'cs2-el-azote')?.nv).toBe(18)
  })

  it('exposes 7 CS2 magic items when cs2 is enabled with valid desc and rasgos arrays', () => {
    const core = getMagicItems({ cs1: false, cs2: false })
    const withCs2 = getMagicItems({ cs1: false, cs2: true })
    expect(cs2MagicItems).toHaveLength(7)
    expect(withCs2.length).toBe(core.length + 7)
    for (const m of cs2MagicItems) {
      expect(typeof m.desc).toBe('string')
      expect(Array.isArray(m.rasgos)).toBe(true)
      expect(m.rasgos.length).toBeGreaterThan(0)
    }
    expect(withCs2.some((m) => m.id === 'cs2-desolladora')).toBe(true)
    expect(withCs2.some((m) => m.id === 'cs2-thorgol-yunque')).toBe(true)
  })

  it('has complete CS2 tables (Black Lotus d12, Poisons d8, Mounts, Lingering Injuries d20, Pit Fighting, Djurum)', () => {
    expect(cs2DonesLotoNegro).toHaveLength(12)
    expect(cs2Venenos).toHaveLength(8)
    expect(cs2Monturas).toHaveLength(8)
    expect(cs2PersonalidadMontura).toHaveLength(4)
    expect(cs2EquipoMonturas).toHaveLength(6)
    expect(cs2HeridasPersistentes).toHaveLength(20)
    expect(cs2CombatesFoso.lugar).toHaveLength(5)
    expect(cs2CombatesFoso.publicoThraxis).toHaveLength(8)
    expect(cs2Djurum.rumores).toHaveLength(10)
    expect(cs2Djurum.manoBandidoMuerto).toHaveLength(20)
  })

  it('imports a CS2 Ras-Godai with CS2 weapon and magic item via mesaRowToCreatorPj', () => {
    const pj = mesaRowToCreatorPj({
      nombre: 'Kaelen',
      linaje: 'Humano',
      clase: 'Ras-Godai',
      nivel: 3,
      pg: 14,
      ca: 13,
      equipo: 'Cadena con púas, Desolladora, Gambesón',
      idiomas: 'Común, Infernal, Élfico',
    })
    expect(pj.clase).toBe('ras-godai')
    expect(pj.items.some((it) => it.k === 'arma' && it.id === 'cadenapuas')).toBe(true)
    expect(pj.items.some((it) => it.k === 'magico' && it.id === 'cs2-desolladora')).toBe(true)
    expect(pj.idiomas).toContain('Élfico')
    expect(pj.idiomas).not.toContain('Infernal')
  })

  it('supports flat damage weapons (Cerbatana = 1, crit = 2) and non-damage weapons (Boleadoras = —) in dice.js', () => {
    expect(splitDamageOptions('1')).toEqual(['1'])
    expect(splitDamageOptions('—')).toEqual([])
    const normHit = rollDiceExpr('1', 1)
    expect(normHit?.total).toBe(1)
    const critHit = rollDiceExpr('1', 2)
    expect(critHit?.total).toBe(2)
    const atk = rollAttack({ nombre: 'Cerbatana', atqMod: 2, dado: '1' }, () => 0.99)
    expect(atk.crit).toBe(true)
    expect(atk.dmg?.total).toBe(2)
  })

  it('supports CS2 titles and table flags in lobbyAdmin.js', () => {
    expect(tituloExt('jinete-desierto', 'Legal', 1)).toBe('Explorador')
    expect(tituloExt('luchador-foso', 'Caótico', 5)).toBe('Rufián')
    expect(tituloExt('ras-godai', 'Neutral', 9)).toBe('Loto Rojo')
    expect(isCs2EnabledForTable({ cs2: 'si' })).toBe(true)
    expect(isCs2EnabledForTable({ cs2: '' })).toBe(false)
    const preset = buildCreatorMesaPreset({ id: 'm1', titulo: 'Djurum', cs2: 'si' })
    expect(preset.cs2).toBe(true)
  })
})
