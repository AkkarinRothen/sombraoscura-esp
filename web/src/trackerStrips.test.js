import { describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import {
  STRIPS_PER_PAGE,
  appendStrips,
  blankStrip,
  cleanPrintOptions,
  cropStyle,
  exportSetJson,
  loadSets,
  mergeSets,
  newSet,
  parseAttack,
  parseSetJson,
  printLayout,
  resolveStripImage,
  saveSets,
  stripFromCombatRow,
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

describe('trackerStrips: mejoras', () => {
  it('calcula el bono de ataque que falta y respeta el que viene', () => {
    const mods = { F: '+3', D: '+1' }
    expect(parseAttack('2 tentáculos (cerca) +5 (1d8 + maldición)', mods)).toMatchObject({ n: 2, name: 'tentáculos', range: 'cerca', bonus: '+5', dmg: '1d8 + maldición', computed: false })
    expect(parseAttack('1 garra (1d6)', mods)).toMatchObject({ bonus: '+3', computed: true })
    expect(parseAttack('1 arco (lejos) (1d6)', mods)).toMatchObject({ bonus: '+1', computed: true })
    expect(parseAttack('1 aliento de fuego', mods)).toMatchObject({ bonus: '', computed: false })
  })

  it('separa conjuros de rasgos y propone moral', () => {
    const s = stripFromMonster(monsters.find((x) => x.id === 'acolito'))
    expect(s.conjuros).toMatch(/Toque Sanador/)
    expect(s.rasgos).toBe('')
    expect(s.moral).toBe('CD 15 SAB (+2)')
    expect(s.mv).toBe('cerca')
  })

  it('calcula la hoja según papel y tiras por hoja', () => {
    expect(printLayout({}).stripW).toBe(56)
    expect(printLayout({ perPage: 3 }).stripW).toBe(88)
    expect(printLayout({ paper: 'letter', perPage: 5 }).stripW).toBeLessThanOrEqual(Math.floor((279.4 - 14) / 5))
    expect(printLayout({ paper: 'letter' }).pageRule).toContain('279.4mm 215.9mm')
    expect(cleanPrintOptions({ paper: 'x', perPage: 9, ink: 'bw' })).toEqual({ paper: 'a4', perPage: 5, ink: 'bw' })
    expect(paginateStrips([1, 2, 3, 4, 5, 6, 7], 3).map((p) => p.length)).toEqual([3, 3, 1])
  })

  it('exporta e importa sets embebiendo imágenes de la nube', () => {
    const set = newSet('Puente', [blankStrip({ nombre: 'Orco', image: 'cloud:abc' })], { perPage: 3 })
    const back = parseSetJson(exportSetJson(set, { abc: 'data:image/jpeg;base64,AAAA' }))
    expect(back.name).toBe('Puente')
    expect(back.id).not.toBe(set.id)
    expect(back.strips[0].image).toBe('data:image/jpeg;base64,AAAA')
    expect(back.print.perPage).toBe(3)
    expect(() => parseSetJson('{no')).toThrow()
    expect(() => parseSetJson('{"a":1}')).toThrow()
  })

  it('guarda sets locales y mezcla con la nube por fecha', () => {
    const st = memStorage()
    const a = { ...newSet('A', []), updatedAt: 1 }
    saveSets([a], st)
    expect(loadSets(st)).toHaveLength(1)
    const merged = mergeSets([a], [{ ...a, name: 'A2', updatedAt: 5 }, { ...newSet('B', []), updatedAt: 3 }])
    expect(merged.map((x) => x.name)).toEqual(['A2', 'B'])
  })

  it('envía filas del combate con su PG actual', () => {
    const gob = monsters.find((x) => x.id === 'aboleth')
    const s = stripFromCombatRow({ nombre: 'Aboleth 2', bando: 'monstruo', pv: 12, pvMax: 39, ca: 16, monsterId: 'aboleth' }, [gob])
    expect(s).toMatchObject({ nombre: 'Aboleth 2', pg: '39', pgActual: '12', kind: 'monster' })
    expect(s.ataques).toMatch(/tentáculos/)
    const libre = stripFromCombatRow({ nombre: 'Bandido', bando: 'monstruo', pv: 0, pvMax: 0, ca: 0 }, [])
    expect(libre.pgActual).toBe('')
    const st = memStorage()
    appendStrips([s], st)
    appendStrips([libre], st)
    expect(loadStrips(st).map((x) => x.nombre)).toEqual(['Aboleth 2', 'Bandido'])
  })

  it('encuadra la ilustración con límites', () => {
    expect(cropStyle({ z: 9, x: -5, y: 50 })).toMatchObject({ transform: 'scale(3)', objectPosition: '0% 50%', objectFit: 'cover' })
    expect(cropStyle({ fit: true }).objectFit).toBe('contain')
    expect(cropStyle(undefined).transform).toBeUndefined()
    expect(resolveStripImage('cloud:x', { x: 'data:image/png;base64,AA' })).toBe('data:image/png;base64,AA')
    expect(resolveStripImage('cloud:y', {})).toBe('')
  })
})
