import { describe, expect, it } from 'vitest'
import { colorDe, nombreBase, retratoDe, retratosDeFichas, retratosDeTiras } from './retratos'
import { TRACKER_KEY } from './trackerStrips'

describe('retratos', () => {
  it('quita el número de los monstruos repetidos', () => {
    expect(nombreBase('Goblin 3')).toBe('Goblin')
    expect(nombreBase('Orco')).toBe('Orco')
  })
  it('usa el retrato de la clase o linaje del PJ y el del sitio para monstruos conocidos', () => {
    expect(retratoDe('Ana', 'pj', { info: { clase: 'Mago' } })).toBe('/img/mago.webp')
    expect(retratoDe('Ana', 'pj', { info: { imagen: 'https://x.test/a.png', clase: 'Mago' } })).toBe('https://x.test/a.png')
    expect(retratoDe('Goblin 2', 'monstruo')).toBe('/img/goblin.webp')
    expect(retratoDe('Dragón', 'monstruo')).toBe('')
    expect(retratoDe('Ana', 'pj', { info: { clase: 'Inventada' } })).toBe('')
  })
  it('prefiere la ilustración de una tira con el mismo nombre', () => {
    const mem = { getItem: (k) => (k === TRACKER_KEY ? JSON.stringify([{ id: 'a', nombre: 'Dragón', image: 'https://x.test/d.png' }]) : null) }
    const tiras = retratosDeTiras(mem)
    expect(retratoDe('Dragon 1', 'monstruo', { tiras })).toBe('https://x.test/d.png')
  })
  it('arma el mapa de retratos de una lista de fichas', () => {
    const m = retratosDeFichas([{ nombre: 'Ana', bando: 'pj' }, { nombre: 'Troll', bando: 'monstruo' }], { Ana: { clase: 'Guerrero' } })
    expect(m).toEqual({ Ana: '/img/guerrero.webp' })
  })
  it('el color es estable', () => {
    expect(colorDe('Orco 1', 'monstruo')).toBe(colorDe('Orco 2', 'monstruo'))
  })
})
