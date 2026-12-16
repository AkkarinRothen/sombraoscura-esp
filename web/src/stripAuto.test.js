import { describe, expect, it } from 'vitest'
import monsters from './monsters.json'
import { armas, armaduras, clases, linajes } from './data'
import { blankStrip } from './trackerStrips'
import {
  addLine, applyClassAndLineage, classHitDie, fillFromMonster, findMonsterByName, isStatless, normalizeMod,
  recalcStrip, spellLine, suggestCa, suggestPgForClass, suggestPgForNv, weaponLine,
} from './stripAuto'

const ctx = { armaduras, clases }

describe('modificadores', () => {
  it('normaliza signos y puntuaciones', () => {
    expect(normalizeMod('2')).toBe('+2')
    expect(normalizeMod('-1')).toBe('-1')
    expect(normalizeMod('14')).toBe('+2')
    expect(normalizeMod('8')).toBe('-1')
    expect(normalizeMod('')).toBe('')
    expect(normalizeMod('abc')).toBe('abc')
  })
  it('recalcula mods desde puntuaciones y respeta lo manual', () => {
    const s = blankStrip({ scores: { F: '16', D: '8', C: '', I: '', S: '', Ca: '' }, manual: { 'mods.D': true }, mods: { F: '', D: '+5', C: '', I: '', S: '', Ca: '' } })
    const r = recalcStrip(s, ctx).strip
    expect(r.mods.F).toBe('+3')
    expect(r.mods.D).toBe('+5')
    expect(recalcStrip(s, ctx, { force: true }).strip.mods.D).toBe('-1')
  })
})

describe('CA, PG, moral', () => {
  it('CA desde armadura, DES y escudo', () => {
    expect(suggestCa({ armadura: 'malla', escudo: true, desMod: 2, armaduras })).toBe(17)
    expect(suggestCa({ armadura: 'placas', escudo: false, desMod: 3, armaduras })).toBe(15)
    expect(suggestCa({ armadura: 'ninguna', escudo: false, desMod: 1, armaduras })).toBe(11)
    expect(suggestCa({ armadura: '', escudo: false, desMod: 1, armaduras })).toBeNull()
  })
  it('PG por clase y por NV', () => {
    expect(suggestPgForClass({ hd: 8, nivel: 1, conMod: 1 })).toBe(9)
    expect(suggestPgForClass({ hd: 8, nivel: 3, conMod: 1, enano: true })).toBe(19)
    expect(suggestPgForClass({ hd: 4, nivel: 1, conMod: -3 })).toBe(1)
    expect(classHitDie(clases.find((c) => c.id === 'sacerdote'))).toBe(6)
    expect(suggestPgForNv('3')).toBe(14)
    expect(suggestPgForNv('0')).toBe(2)
  })
  it('recalcula CA, PG y moral de una tira', () => {
    const s = blankStrip({ kind: 'pj', nv: '2', clase: 'guerrero', armadura: 'malla', escudo: true, scores: { F: '', D: '14', C: '14', I: '', S: '', Ca: '' } })
    const r = recalcStrip(s, ctx).strip
    expect(r.ca).toBe('17')
    expect(r.pg).toBe('14') // 8 + CON +2, más 4 del nivel 2
    const m = recalcStrip(blankStrip({ nv: '1', mods: { F: '', D: '', C: '', I: '', S: '+1', Ca: '' } }), ctx).strip
    expect(m.moral).toBe('CD 15 SAB (+1)')
    expect(m.mv).toBe('cerca')
  })
  it('no pisa CA/PG escritos a mano', () => {
    const s = blankStrip({ kind: 'pj', clase: 'guerrero', ca: '20', pg: '50', armadura: 'malla', manual: { ca: true, pg: true } })
    const r = recalcStrip(s, ctx).strip
    expect(r.ca).toBe('20')
    expect(r.pg).toBe('50')
  })
})

describe('armas, conjuros, clase', () => {
  it('línea de arma con bono', () => {
    const mods = { F: '+2', D: '+3' }
    expect(weaponLine(armas.find((a) => a.id === 'larga'), mods)).toBe('1 Espada larga +2 (1d8)')
    expect(weaponLine(armas.find((a) => a.id === 'daga'), mods)).toBe('1 Daga +3 (1d4)')
    expect(weaponLine(armas.find((a) => a.id === 'arcocorto'), mods)).toBe('1 Arco corto (lejos) +3 (1d4)')
  })
  it('conjuro con CD y sin duplicar', () => {
    const l = spellLine({ nombre: 'Abrir', circulos: { mago: 2 }, alcance: 'Cerca', duracion: 'Instantáneo' }, 'mago')
    expect(l).toBe('Abrir (círc. 2) · CD 12 · Cerca · Instantáneo')
    expect(addLine(addLine('', l), l.toUpperCase())).toBe(l)
  })
  it('aplica clase y linaje', () => {
    const r = applyClassAndLineage(blankStrip(), { cl: clases.find((c) => c.id === 'guerrero'), lin: linajes.find((x) => x.id === 'enano'), nivel: 1 })
    expect(r.subtitulo).toBe('Enano Guerrero')
    expect(r.nv).toBe('1')
    expect(r.rasgos).toMatch(/Robusto\./)
    expect(r.rasgos).toMatch(/Maestría en armas\./)
  })
})

describe('Bestiario', () => {
  it('rellena una tira vacía y respeta la nota y lo manual', () => {
    const m = findMonsterByName('aboleth', monsters)
    expect(m).toBeTruthy()
    expect(isStatless(blankStrip())).toBe(true)
    const s = blankStrip({ nota: 'jefe', manual: { ca: true }, ca: '99' })
    const r = fillFromMonster(s, m)
    expect(r.ca).toBe('99')
    expect(r.nv).toBe('8')
    expect(r.nota).toBe('jefe')
    expect(r.id).toBe(s.id)
    expect(fillFromMonster(s, m, { force: true }).ca).toBe('16')
  })
})

describe('importar PJ de la mesa y del Creador', () => {
  it('toma imagen, conjuros con CD, idiomas, trasfondo y deja lo importado como manual', async () => {
    const { stripFromMesaPlayer, stripFromPj, mesaPortrait, resolveStripImage } = await import('./trackerStrips')
    const spells = [{ nombre: 'Proyectil Mágico', circulos: { mago: 1 }, alcance: 'Lejos', duracion: 'Instantáneo' }]
    const j = {
      nombre: 'Ilia', pvMax: 7, ca: 11, linaje: 'Elfo', clase: 'Mago', nivel: '2', alineamiento: 'Neutral', trasfondo: 'Erudita',
      idiomas: 'Común, Élfico', oro: '12 mo', deidad: 'Ord', jugador: 'Ana', imagen: 'https://drive.google.com/file/d/ABC123/view',
      mods: { F: '-1', D: '16', C: '12 (+1)', I: '+3', S: '', Ca: '' },
      conjuros: 'Proyectil Mágico, Luz', ataques: 'Daga +1 (1d4)', equipo: 'Libro\nPluma', rasgo: 'Agudeza · Visión',
    }
    const s = stripFromMesaPlayer(j, { spells })
    expect(s.image).toMatch(/drive\.google\.com/)
    expect(s.conjuros).toBe('Proyectil Mágico (círc. 1) · CD 11 · Lejos · Instantáneo\nLuz')
    expect(s.rasgos).toContain('Idiomas. Común, Élfico.')
    expect(s.nota).toContain('Trasfondo: Erudita')
    expect(s.nota).toContain('Jugador: Ana')
    expect(s.al).toBe('N')
    expect(s.mods.D).toBe('+3')
    expect(s.mods.C).toBe('+1')
    expect(s.manual.ca).toBe(true)
    expect(recalcStrip(s, ctx).strip.ca).toBe('11')
    // sin imagen: retrato de la clase
    expect(mesaPortrait({ clase: 'Mago' })).toBe('img:mago')
    expect(resolveStripImage('img:mago')).toMatch(/img\/mago\.webp$/)
    expect(mesaPortrait({ clase: 'Rara', linaje: 'Humano' })).toBe('img:humano')
    const pj = stripFromPj({ nombre: 'Bo', clase: 'guerrero', linaje: 'enano', nivel: 1, pg: 10, stats: { fue: 14, des: 10, con: 12, int: 10, sab: 10, car: 10 }, trasfondo: 'Soldado', idiomas: ['Enano'] }, { ca: 12, m: { fue: 2 }, lin: { nombre: 'Enano' }, cl: { nombre: 'Guerrero' } }, [], { oro: '5 mo', deidad: 'Gede', idiomas: ['Común', 'Enano'] })
    expect(pj.nota).toContain('Idiomas: Común, Enano')
    expect(pj.nota).toContain('Oro: 5 mo')
    expect(pj.image).toBe('img:guerrero')
    expect(pj.scores.F).toBe('14')
    expect(pj.subtitulo).toBe('Enano · Guerrero')
  })
})
