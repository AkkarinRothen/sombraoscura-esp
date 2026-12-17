import { describe, expect, it } from 'vitest'
import { codificarGif, indicesFotogramas, posicionesCuadro, tamanoCuadro } from './exportarAnimacion'

describe('indicesFotogramas', () => {
  it('devuelve todos si son pocos y reparte parejo si son muchos', () => {
    expect(indicesFotogramas(3)).toEqual([0, 1, 2])
    const r = indicesFotogramas(1000, 50)
    expect(r.length).toBeLessThanOrEqual(50)
    expect(r[0]).toBe(0)
    expect(r.at(-1)).toBe(999)
    expect(indicesFotogramas(0)).toEqual([])
  })
})

describe('codificarGif', () => {
  it('arma un GIF89a válido con cabecera, bucle y final', () => {
    const px = new Uint8ClampedArray(4 * 4 * 4)
    for (let i = 0; i < 16; i++) { px[i * 4] = i * 16; px[i * 4 + 1] = 255 - i * 16; px[i * 4 + 2] = 40; px[i * 4 + 3] = 255 }
    const g = codificarGif([px, px], 4, 4, 30)
    expect(String.fromCharCode(...g.slice(0, 6))).toBe('GIF89a')
    expect(g[6] | (g[7] << 8)).toBe(4)
    expect(g.at(-1)).toBe(0x3b)
    expect(Buffer.from(g).toString('latin1')).toContain('NETSCAPE2.0')
  })
})

describe('posicionesCuadro / tamanoCuadro', () => {
  const vista = { cols: 4, rows: 2, terreno: [Array(4).fill('l'), Array(4).fill('l')] }
  const fichas = [{ nombre: 'A', bando: 'pj' }, { nombre: 'B', bando: 'monstruo' }]
  const cuadro = { estado: [{ nombre: 'A', x: 1, y: 1 }, { nombre: 'B', x: 1, y: 1 }] }
  it('agrupa las fichas que comparten casilla', () => {
    const l = posicionesCuadro(vista, fichas, cuadro, true)
    expect(l.map((f) => f.n)).toEqual([2, 2])
    expect(posicionesCuadro(vista, fichas, cuadro, false).map((f) => [f.x, f.y])).toEqual([[0, 1], [0, 0]])
  })
  it('limita el ancho', () => { expect(tamanoCuadro({ cols: 20, rows: 3 }).W).toBeLessThanOrEqual(640 + 20 * 28) })
})
