import { describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import {
  STRIPS_PER_PAGE,
  blankStrip,
  expandStrips,
  loadStrips,
  paginateStrips,
  saveStrips,
  splitAttacks,
  stripFromMesaPlayer,
  stripFromMonster,
  stripFromPj,
} from './trackerStrips'

const memStorage = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }
}

describe('trackerStrips', () => {
  it('arma una tira desde un monstruo del Bestiario', () => {
    const m = monsters.find((x) => x.id === 'aboleth')
    const s = stripFromMonster(m)
    expect(s.nombre).toBe('Aboleth')
    expect(s.ca).toBe('16')
    expect(s.pg).toBe('39')
    expect(s.nv).toBe('8')
    expect(s.mods).toEqual({ F: '+4', D: '-1', C: '+3', I: '+4', S: '+2', Ca: '+2' })
    expect(s.ataques.split('\n')).toHaveLength(2)
    expect(s.rasgos.split('\n')).toHaveLength(3)
  })

  it('toda criatura del Bestiario genera una tira con nombre, CA y PG', () => {
    for (const m of monsters) {
      const s = stripFromMonster(m)
      expect(s.nombre).toBeTruthy()
      expect(s.ca, m.id).not.toBe('')
    }
  })

  it('separa ataques alternativos', () => {
    expect(splitAttacks('2 garras +3 (1d6) o 1 mordisco +4 (1d8)')).toEqual(['2 garras +3 (1d6)', '1 mordisco +4 (1d8)'])
    expect(splitAttacks('')).toEqual([])
  })

  it('arma una tira desde un personaje', () => {
    const pj = { nombre: 'Kira', nivel: 3, pg: 14, alineamiento: 'legal', talentos: [{ texto: '+1 al ataque' }], imagen: '' }
    const D = { ca: 14, m: { fue: 2, des: 0, con: 1, int: -1, sab: 0, car: 3 }, lin: { nombre: 'Elfo' }, titulo: 'Guardia' }
    const s = stripFromPj(pj, D, [{ nombre: 'Espada', atq: 'CC +2', dado: '1d8', dmg: '' }])
    expect(s).toMatchObject({ kind: 'pj', nombre: 'Kira', ca: '14', pg: '14', nv: '3', al: 'L', subtitulo: 'Elfo · Guardia' })
    expect(s.mods.Ca).toBe('+3')
    expect(s.mods.I).toBe('-1')
    expect(s.ataques).toBe('Espada CC +2 (1d8)')
    expect(s.rasgos).toBe('+1 al ataque')
  })

  it('arma una tira desde un jugador de la mesa', () => {
    const s = stripFromMesaPlayer({ nombre: 'Bran', pvMax: 9, ca: 12 })
    expect(s).toMatchObject({ nombre: 'Bran', pg: '9', ca: '12', kind: 'pj' })
  })

  it('expande copias y pagina de a cinco', () => {
    const a = blankStrip({ nombre: 'A', qty: 4 })
    const b = blankStrip({ nombre: 'B', qty: 3 })
    const strips = expandStrips([a, b])
    expect(strips).toHaveLength(7)
    expect(new Set(strips.map((s) => s.key)).size).toBe(7)
    const pages = paginateStrips(strips)
    expect(pages.map((p) => p.length)).toEqual([STRIPS_PER_PAGE, 2])
  })

  it('guarda y recarga tiras tolerando datos rotos', () => {
    const st = memStorage()
    expect(loadStrips(st)).toEqual([])
    saveStrips([blankStrip({ nombre: 'Orco', mods: { F: '+2' } })], st)
    const back = loadStrips(st)
    expect(back[0].nombre).toBe('Orco')
    expect(back[0].mods.F).toBe('+2')
    expect(back[0].mods.D).toBe('')
    st.setItem('sombraoscura_trackers_v1', '{no json')
    expect(loadStrips(st)).toEqual([])
  })
})
