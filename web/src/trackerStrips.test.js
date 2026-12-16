import { describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import {
  STRIPS_PER_PAGE,
  MOD_LABELS,
  groupStrips,
  hasRoomForTrack,
  renderData,
  textScale,
  textWeight,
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
  NPC_TEMPLATES,
  buildImageLibrary,
  duplicateStrip,
  stripFromNpcTemplate,
  filterImageLibrary,
  hpBoxCount,
  sortStrips,
  itemsFromText,
  loadEncounters,
  moveStrip,
  newEncounter,
  parseEncounterText,
  saveEncounters,
  shiftStrip,
  stripsFromEncounter,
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
    expect(cleanPrintOptions({ paper: "x", perPage: 9, ink: "bw" })).toMatchObject({ paper: "a4", perPage: 5, ink: "bw", style: "classic" })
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

describe('trackerStrips: segunda tanda', () => {
  const bestiary = monsters.slice(0, 400)

  it('parsea un encuentro escrito en lenguaje natural', () => {
    expect(parseEncounterText('3 goblins y un jefe')).toEqual([{ qty: 3, text: 'goblins' }, { qty: 1, text: 'jefe' }])
    expect(parseEncounterText('dos lobos, 4 esqueletos + el aboleth')).toEqual([
      { qty: 2, text: 'lobos' }, { qty: 4, text: 'esqueletos' }, { qty: 1, text: 'aboleth' },
    ])
    expect(parseEncounterText('')).toEqual([])
  })

  it('arma las tiras de un encuentro con sus copias', () => {
    const { items, missing } = itemsFromText('2 aboleth y 3 criaturaquenoexiste', monsters)
    expect(items).toEqual([{ monsterId: 'aboleth', qty: 2 }])
    expect(missing).toEqual(['criaturaquenoexiste'])
    const { strips, missing: m2 } = stripsFromEncounter([...items, { monsterId: 'nada', qty: 1 }], monsters)
    expect(strips).toHaveLength(1)
    expect(strips[0]).toMatchObject({ nombre: 'Aboleth', qty: 2 })
    expect(m2).toEqual(['nada'])
    expect(expandStrips(strips)).toHaveLength(2)
    expect(bestiary.length).toBeGreaterThan(0)
  })

  it('guarda plantillas y tolera datos rotos', () => {
    const st = memStorage()
    const enc = newEncounter('Puente', [{ monsterId: 'aboleth', qty: 99 }])
    expect(enc.items[0].qty).toBe(20)
    saveEncounters([enc], st)
    expect(loadEncounters(st)[0]).toMatchObject({ name: 'Puente', items: [{ monsterId: 'aboleth', qty: 20 }] })
    st.setItem('sombraoscura_strip_encounters_v1', 'xx')
    expect(loadEncounters(st)).toEqual([])
  })

  it('aplica estilo y campos a las opciones de impresión', () => {
    const o = cleanPrintOptions({ style: 'compact', fields: { ataques: false } })
    expect(o.style).toBe('compact')
    expect(o.fields).toMatchObject({ ataques: false, mods: true, equipo: true })
    expect(cleanPrintOptions({ style: 'raro' }).style).toBe('classic')
    expect(printLayout({ style: 'compact' }).k).toBeLessThan(printLayout({}).k)
  })

  it('suma conjuros y equipo a la tira de un PJ y de un jugador de la mesa', () => {
    const pj = { nombre: 'Kira', nivel: 2, pg: 9, talentos: [] }
    const D = { ca: 12, m: { fue: 0, des: 0, con: 0, int: 2, sab: 0, car: 0 } }
    const s = stripFromPj(pj, D, [], { conjuros: ['Luz (círc. 1)', 'Escudo (círc. 1)'], equipo: ['Antorcha ×2', 'Cuerda'] })
    expect(s.conjuros).toBe('Luz (círc. 1)\nEscudo (círc. 1)')
    expect(s.equipo).toBe('Antorcha ×2, Cuerda')
    const j = stripFromMesaPlayer({ nombre: 'Bran', pvMax: 9, ca: 12, linaje: 'Enano', clase: 'Guerrero', nivel: '3', mods: { F: '+3' }, ataques: 'Hacha +4 (1d8) · Daga +1 (1d4)', conjuros: '', equipo: 'Cuerda\nAntorcha' })
    expect(j).toMatchObject({ subtitulo: 'Enano Guerrero', nv: '3', equipo: 'Cuerda, Antorcha' })
    expect(j.mods.F).toBe('+3')
    expect(j.ataques.split('\n')).toHaveLength(2)
  })

  it('reordena tiras', () => {
    const [a, b, c] = ['A', 'B', 'C'].map((n) => blankStrip({ nombre: n }))
    expect(moveStrip([a, b, c], c.id, a.id).map((s) => s.nombre)).toEqual(['C', 'A', 'B'])
    expect(moveStrip([a, b, c], a.id, c.id).map((s) => s.nombre)).toEqual(['B', 'C', 'A'])
    expect(shiftStrip([a, b, c], b.id, 1).map((s) => s.nombre)).toEqual(['A', 'C', 'B'])
    expect(shiftStrip([a, b, c], a.id, -1).map((s) => s.nombre)).toEqual(['A', 'B', 'C'])
  })

  it('arma la biblioteca de ilustraciones y la filtra por nombre', () => {
    const strips = [blankStrip({ nombre: 'Orco', image: 'cloud:a' }), blankStrip({ nombre: 'Lobo', image: 'data:image/jpeg;base64,ZZ' })]
    const lib = buildImageLibrary({ a: 'data:image/jpeg;base64,AA', b: 'data:image/jpeg;base64,BB' }, strips)
    expect(lib.map((e) => e.ref)).toEqual(['cloud:b', 'cloud:a', 'data:image/jpeg;base64,ZZ'])
    expect(lib.find((e) => e.ref === 'cloud:a').names).toEqual(['Orco'])
    expect(filterImageLibrary(lib, 'lob')).toHaveLength(1)
    expect(filterImageLibrary(lib, '')).toHaveLength(3)
  })

  it('cuenta casillas de PG y duplica / ordena tiras', () => {
    expect(hpBoxCount('39')).toBe(39)
    expect(hpBoxCount('250')).toBe(40)
    expect(hpBoxCount('1d8')).toBe(0)
    expect(hpBoxCount('')).toBe(0)
    expect(cleanPrintOptions({}).fields.track).toBe(false)
    const a = blankStrip({ nombre: 'Orco', nv: '2' })
    const b = blankStrip({ nombre: 'Ala', nv: '5', kind: 'pj' })
    const d = duplicateStrip([a, b], a.id)
    expect(d.map((x) => x.nombre)).toEqual(['Orco', 'Orco', 'Ala'])
    expect(d[1].id).not.toBe(a.id)
    expect(sortStrips([a, b], 'nombre').map((x) => x.nombre)).toEqual(['Ala', 'Orco'])
    expect(sortStrips([a, b], 'nv').map((x) => x.nombre)).toEqual(['Ala', 'Orco'])
    expect(sortStrips([a, b], 'tipo')[0].kind).toBe('pj')
  })

  it('guías de corte y plantillas de PNJ', () => {
    expect(cleanPrintOptions({}).guides).toBe(true)
    expect(cleanPrintOptions({ guides: false }).guides).toBe(false)
    expect(new Set(NPC_TEMPLATES.map((t) => t.id)).size).toBe(NPC_TEMPLATES.length)
    for (const t of NPC_TEMPLATES) {
      const s = stripFromNpcTemplate(t)
      expect(s.nombre).toBeTruthy()
      expect(s.ca).not.toBe('')
      expect(s.pg).not.toBe('')
      expect(Object.keys(s.mods)).toHaveLength(6)
      // el ataque se interpreta bien (bono + daño) para la tira
      expect(parseAttack(s.ataques.split('\n')[0], s.mods).dmg).toMatch(/\d+d\d+/)
    }
  })
})

describe('mejoras de tiras: puntuaciones, orden y espacio', () => {
  it('deriva la puntuación del modificador si la planilla no la trae', () => {
    const s = stripFromMesaPlayer({ nombre: 'Ana', mods: { F: '+2', D: '-1', C: '0', I: '14 (+2)', S: '+0', Ca: '+1' } })
    expect(s.scores).toEqual({ F: '14', D: '8', C: '10', I: '14', S: '10', Ca: '12' })
  })

  it('renderData completa puntuaciones faltantes y etiqueta Carisma como Car', () => {
    const r = renderData(blankStrip({ mods: { F: '+1', D: '', C: '', I: '', S: '', Ca: '+3' } }))
    expect(r.scores.F).toBe('12')
    expect(r.scores.Ca).toBe('16')
    expect(MOD_LABELS.Ca).toBe('Car')
  })

  it('agrupa PJ, PNJ y monstruos conservando el orden interno', () => {
    const l = [{ id: 'm1', kind: 'monster' }, { id: 'p1', kind: 'pj' }, { id: 'n1', kind: 'blank' }, { id: 'm2', kind: 'monster' }, { id: 'p2', kind: 'pj' }]
    expect(groupStrips(l).map((s) => s.id)).toEqual(['p1', 'p2', 'n1', 'm1', 'm2'])
  })

  it('no parte las copias de una criatura entre hojas', () => {
    const l = [{ id: 'a' }, { id: 'a' }, { id: 'a' }, { id: 'b' }, { id: 'b' }, { id: 'b' }]
    expect(paginateStrips(l, 5, true).map((p) => p.map((s) => s.id).join(''))).toEqual(['aaa', 'bbb'])
    expect(paginateStrips(l, 5).map((p) => p.length)).toEqual([5, 1])
  })

  it('detecta espacio libre y agranda el texto según la cantidad', () => {
    expect(hasRoomForTrack(textWeight(blankStrip({ ataques: '1 mordisco +1 (1d4)' })), { stripW: 56, k: 1 })).toBe(true)
    expect(hasRoomForTrack(textWeight(blankStrip({ rasgos: 'x'.repeat(600) })), { stripW: 56, k: 1 })).toBe(false)
    expect(textScale(100)).toBeGreaterThan(textScale(900))
  })
})
