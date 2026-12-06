import { describe, it, expect, beforeEach } from 'vitest'
import { suggestMonsterByLevel, upsertMonster, deleteMonster, upsertMagic, deleteMagic, loadHomebrew, importHomebrewJson, formatMonsterText, formatMagicText } from './homebrew'

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}

beforeEach(() => mem.clear())

describe('homebrew.js', () => {
  it('suggestMonsterByLevel calcula PG, CA y statblock según reglas de Shadowdark', () => {
    const nv1 = suggestMonsterByLevel(1)
    expect(nv1.pg).toBe(5)
    expect(nv1.ca).toBe(11)
    expect(nv1.stats).toContain('NV 1')

    const nv6 = suggestMonsterByLevel(6)
    expect(nv6.pg).toBe(27)
    expect(nv6.ca).toBe(15)
    expect(nv6.stats).toContain('2 ataque +4 (1d8)')
  })

  it('guarda, edita y borra monstruos y objetos mágicos', () => {
    const m = upsertMonster({ nombre: 'Rey Rata', nv: 3, ca: 13, pg: 14, al: 'C', desc: 'Roe coronas.', stats: 'CA 13, PG 14', rasgos: ['Plaga. CON CD 12.'] })
    expect(loadHomebrew().monsters).toHaveLength(1)
    expect(m.homebrew).toBe(true)

    upsertMonster({ ...m, pg: 18 })
    expect(loadHomebrew().monsters[0].pg).toBe(18)

    deleteMonster(m.id)
    expect(loadHomebrew().monsters).toHaveLength(0)

    const it = upsertMagic({ nombre: 'Anillo de Brasas', desc: 'Cálido al tacto.', rasgos: ['Beneficio. +1 CA.'] })
    expect(loadHomebrew().magic).toHaveLength(1)
    deleteMagic(it.id)
    expect(loadHomebrew().magic).toHaveLength(0)
  })

  it('importa JSON sin duplicar ids y formatea texto para WhatsApp/Discord', () => {
    const payload = JSON.stringify({
      monsters: [{ id: 'hb-m-1', nombre: 'Limo Dorado', nv: 2, ca: 11, pg: 9, al: 'N', desc: 'Brilla.', stats: 'CA 11, PG 9', rasgos: [] }],
      magic: [{ id: 'hb-i-1', nombre: 'Daga de Eco', desc: 'Susurra.', rasgos: ['Beneficio. +1 ataque.'] }],
    })
    const r1 = importHomebrewJson(payload)
    expect(r1.added).toBe(2)
    const r2 = importHomebrewJson(payload)
    expect(r2.added).toBe(0)
    expect(formatMonsterText(loadHomebrew().monsters[0])).toContain('*Limo Dorado*')
    expect(formatMagicText(loadHomebrew().magic[0])).toContain('*Daga de Eco*')
  })
})
