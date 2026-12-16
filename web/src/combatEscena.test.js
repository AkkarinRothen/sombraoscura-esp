import { describe, expect, it } from 'vitest'
import { camara, centroLuz, claseConjuro, duracionPaso, efectoConjuro, estadoVisible, narrarMesa, ordenIniciativa, radioLuz } from './combatEscena'
import { cuadriculaParaImagen, guardarMapas, leerMapas, mapaVacio, nuevoRegistroMapa, pintarZona, redimensionarMapa } from './combatMapData'

describe('efectos de conjuros', () => {
  it('clasifica los conjuros por estilo', () => {
    expect(claseConjuro('Bola de Fuego', 'dano')).toBe('fuego')
    expect(claseConjuro('Relámpago', 'dano')).toBe('rayo')
    expect(claseConjuro('Dormir', 'dormir')).toBe('sueno')
    expect(claseConjuro('Curar Heridas', 'cura')).toBe('cura')
    expect(claseConjuro('Proyectil Mágico', 'dano')).toBe('arcano')
    expect(claseConjuro('Palabra de Muerte', 'mata')).toBe('oscuro')
  })
  it('lee el efecto de cada paso', () => {
    expect(efectoConjuro({ evento: 'conjuro', conjuro: 'Bola de Fuego', ctipo: 'dano', exito: true, de: 'M' }).fase).toBe('lanza')
    expect(efectoConjuro({ evento: 'conjuro', conjuro: 'X', exito: false, de: 'M' }).fase).toBe('falla')
    const o = efectoConjuro({ evento: 'conjuroObjetivo', conjuro: 'Bola de Fuego', ctipo: 'dano', area: true, de: 'M', a: 'G' })
    expect(o).toMatchObject({ clase: 'fuego', area: true, a: 'G' })
    expect(efectoConjuro({ evento: 'cura', conjuro: 'Curar Heridas', a: 'P', de: 'S' }).clase).toBe('cura')
    expect(efectoConjuro({ evento: 'cura', conjuro: null, a: 'P' })).toBe(null)
    expect(efectoConjuro({ evento: 'dano', a: 'P' })).toBe(null)
  })
})

describe('luz, cámara y ritmo', () => {
  it('el radio de luz se achica con la antorcha', () => {
    expect(radioLuz(60)).toBeGreaterThan(radioLuz(30))
    expect(radioLuz(30)).toBeGreaterThan(radioLuz(5))
    expect(radioLuz(0)).toBeLessThan(radioLuz(5))
  })
  it('centra la luz en los PJ en pie', () => {
    const c = centroLuz([{ bando: 'pj', x: 0, y: 0 }, { bando: 'pj', x: 2, y: 2 }, { bando: 'pj', x: 9, y: 9, muerto: true }, { bando: 'monstruo', x: 5, y: 5 }])
    expect(c).toEqual({ x: 1.5, y: 1.5 })
    expect(centroLuz([])).toBe(null)
  })
  it('la cámara no se sale del mapa', () => {
    expect(camara(null, 400, 200, 56)).toEqual({ scale: 1, tx: 0, ty: 0 })
    const c = camara({ x: 0.5, y: 0.5 }, 400, 200, 56, 1.7)
    expect(c.tx).toBe(0)
    expect(c.ty).toBe(0)
    const d = camara({ x: 7, y: 3.5 }, 448, 224, 56, 1.7)
    expect(d.tx).toBeCloseTo(448 - 448 * 1.7)
    expect(d.ty).toBeCloseTo(224 - 224 * 1.7)
  })
  it('cámara lenta en críticos y caídas', () => {
    expect(duracionPaso({ critico: true }, 900)).toBeGreaterThan(900 * 2)
    expect(duracionPaso({ evento: 'caida' }, 900)).toBeGreaterThan(900 * 2)
    expect(duracionPaso({ evento: 'ataque' }, 900)).toBe(900)
  })
})

describe('iniciativa y vista de mesa', () => {
  const reg = [
    { evento: 'iniciativa', orden: ['A', 'B', 'G'], estado: [], actor: '' },
    { actor: 'B', texto: 'x', estado: [{ nombre: 'A', bando: 'pj' }, { nombre: 'B', bando: 'pj' }, { nombre: 'G', bando: 'monstruo', muerto: true }] },
  ]
  it('marca a quien actúa y a los caídos', () => {
    const o = ordenIniciativa(reg, 1)
    expect(o.map((x) => x.nombre)).toEqual(['A', 'B', 'G'])
    expect(o.find((x) => x.nombre === 'B').activo).toBe(true)
    expect(o.find((x) => x.nombre === 'G').fuera).toBe(true)
    expect(ordenIniciativa([{ texto: 'a', estado: [] }], 0)).toEqual([])
  })
  it('la narración de mesa no muestra números', () => {
    expect(narrarMesa({ evento: 'ataque', de: 'A', a: 'G', impacta: true, texto: 'd20=15 vs CA 12' })).toBe('A ataca a G: impacta')
    expect(narrarMesa({ evento: 'dano', a: 'G', dano: 7 })).not.toMatch(/\d/)
    expect(narrarMesa({ texto: 'G recibe 3 de daño (4/9 PG)' })).toBe('')
  })
  it('el estado visible de un monstruo es aproximado', () => {
    expect(estadoVisible(9, 10)).toBe('sano')
    expect(estadoVisible(5, 10)).toBe('herido')
    expect(estadoVisible(2, 10)).toBe('malherido')
    expect(estadoVisible(0, 10)).toBe('caido')
  })
})

describe('editor de mapas', () => {
  it('calcula la cuadrícula para una imagen', () => {
    expect(cuadriculaParaImagen(1000, 500, 10)).toEqual({ cols: 10, rows: 5 })
    expect(cuadriculaParaImagen(1000, 1000, 8)).toEqual({ cols: 8, rows: 8 })
    expect(cuadriculaParaImagen(1000, 100, 12).rows).toBe(2)
    expect(cuadriculaParaImagen(100, 1000, 12).rows).toBe(10)
  })
  it('redimensiona conservando terreno y fichas', () => {
    const m = { ...mapaVacio(4, 3), pos: { A: { x: 3, y: 2 }, B: { x: 0, y: 0 } } }
    m.terreno[0][0] = 'c'
    const r = redimensionarMapa(m, 3, 2)
    expect(r.cols).toBe(3)
    expect(r.rows).toBe(2)
    expect(r.terreno[0][0]).toBe('c')
    expect(r.pos).toEqual({ B: { x: 0, y: 0 } })
    expect(redimensionarMapa(m, 9, 4).terreno[3]).toHaveLength(9)
  })
  it('pinta sin muros sobre fichas', () => {
    const m = mapaVacio(3, 3)
    expect(pintarZona(m, 1, 1, 'c').terreno[1][1]).toBe('c')
    expect(pintarZona(m, 1, 1, 'm', [{ x: 1, y: 1 }])).toBe(m)
    expect(pintarZona(m, 9, 9, 'c')).toBe(m)
  })
  it('guarda y lee la biblioteca', () => {
    const mem = {}
    const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v } }
    const reg = nuevoRegistroMapa('  Cripta  ', { ...mapaVacio(4, 2), fondo: '', pos: { A: { x: 1, y: 1 } } })
    expect(reg.nombre).toBe('Cripta')
    expect(reg.pos).toBeUndefined()
    expect(guardarMapas([reg], st)).toBe(true)
    expect(leerMapas(st)).toHaveLength(1)
    expect(leerMapas({ getItem: () => '{roto' })).toEqual([])
    expect(guardarMapas([], { setItem: () => { throw new Error('lleno') } })).toBe(false)
  })
})
