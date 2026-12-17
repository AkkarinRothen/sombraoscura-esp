import { describe, it, expect } from 'vitest'
import { leerLista, leerLinea, textoLista } from './listaMonstruos'

const B = [
  { id: 'a', nombre: 'Goblin' }, { id: 'b', nombre: 'Ogro' }, { id: 'c', nombre: 'Esqueleto' },
  { id: 'd', nombre: 'Minotauro' }, { id: 'e', nombre: 'Chamán Goblin' }, { id: 'f', nombre: 'Araña Gigante' },
]
describe('lista de monstruos', () => {
  it('lee cantidades en varios formatos', () => {
    expect(leerLinea('3x Goblin')).toEqual({ cantidad: 3, nombre: 'Goblin' })
    expect(leerLinea('Ogro x2')).toEqual({ cantidad: 2, nombre: 'Ogro' })
    expect(leerLinea('Ogro (4)')).toEqual({ cantidad: 4, nombre: 'Ogro' })
    expect(leerLinea('Ogro')).toEqual({ cantidad: 1, nombre: 'Ogro' })
  })
  it('separa por coma, punto y coma o línea y suma repetidos', () => {
    const r = leerLista('3 Goblin, 1 ogro\n2 goblin; Minotauro', B)
    expect(r.grupo.map((x) => [x.monstruo.nombre, x.cantidad])).toEqual([['Goblin', 5], ['Ogro', 1], ['Minotauro', 1]])
    expect(r.noReconocidos).toEqual([])
  })
  it('tolera tildes, plurales y errores chicos; avisa lo no reconocido', () => {
    const r = leerLista('2 goblins, esqueléto, 1 Minotauró, 2 Dragón rojo, 1 chaman goblin', B)
    expect(r.grupo.map((x) => x.monstruo.nombre).sort()).toEqual(['Chamán Goblin', 'Esqueleto', 'Goblin', 'Minotauro'])
    expect(r.noReconocidos).toEqual(['Dragón rojo'])
  })
  it('avisa si el nombre es ambiguo', () => {
    const r = leerLista('Araña, 1 Goblin', [...B, { id: 'g', nombre: 'Araña Gigante Negra' }])
    expect(r.ambiguos.length).toBe(1)
  })
  it('copiar y pegar es ida y vuelta', () => {
    const g = [{ monstruo: B[0], cantidad: 3 }, { monstruo: B[4], cantidad: 1 }]
    expect(leerLista(textoLista(g), B).grupo.map((x) => [x.monstruo.id, x.cantidad])).toEqual([['a', 3], ['e', 1]])
  })
})

import { leerEscenas, textoEscenas } from './listaMonstruos'
describe('escenas encadenadas', () => {
  it('una escena por línea con nombre opcional', () => {
    const r = leerEscenas('Entrada: 3 Goblin\n1) 1 Ogro, Esqueleto x2\nLiche', B)
    expect(r.escenas.map((e) => e.nombre)).toEqual(['Entrada', '1× Ogro, 2× Esqueleto'])
    expect(r.escenas.length).toBe(2)
    expect(r.noReconocidos).toEqual(['Liche (escena 3)'])
  })
  it('encabezados y bloques', () => {
    const a = leerEscenas('# Cueva\n3 Goblin\n1 Chamán Goblin\n\n# Guarida\nMinotauro', B)
    expect(a.escenas.map((e) => [e.nombre, e.grupo.length])).toEqual([['Cueva', 2], ['Guarida', 1]])
    const b = leerEscenas('3 Goblin\n1 Ogro\n\nMinotauro', B)
    expect(b.escenas.length).toBe(2)
    expect(b.escenas[0].grupo.length).toBe(2)
  })
  it('ida y vuelta', () => {
    const e = [{ nombre: 'Cueva', grupo: [{ monstruo: B[0], cantidad: 3 }] }, { nombre: 'Guarida', grupo: [{ monstruo: B[3], cantidad: 1 }] }]
    const r = leerEscenas(textoEscenas(e), B)
    expect(r.escenas.map((x) => [x.nombre, x.grupo[0].cantidad])).toEqual([['Cueva', 3], ['Guarida', 1]])
  })
})

import { tokenActual, sugerencias, aplicarSugerencia } from './listaMonstruos'
describe('encabezados de escena tolerantes', () => {
  const nombres = (t) => leerEscenas(t, B).escenas.map((e) => [e.nombre, e.grupo.map((g) => g.cantidad + g.monstruo.nombre).join('+')])
  it('#Escena 1 sin espacio, con espacio, con ## y dos puntos', () => {
    const esp = [['Escena 1', '3Goblin'], ['Escena 2', '1Ogro']]
    for (const t of ['#Escena 1\n3 Goblin\n#Escena 2\n1 Ogro', '# Escena 1\n3 Goblin\n# Escena 2\n1 Ogro', '## Escena 1:\n3 Goblin\n## Escena 2:\n1 Ogro', 'Escena 1\n3 Goblin\nEscena 2\n1 Ogro', 'Escena 1: 3 Goblin\nEscena 2: 1 Ogro', '#Escena 1 3 Goblin\n#Escena 2 1 Ogro']) expect(nombres(t)).toEqual(esp)
  })
  it('monstruos en la misma línea del encabezado y varios encabezados en una línea', () => {
    expect(nombres('#Escena 1: 3 Goblin, 1 Ogro\n#Escena 2: 2 Esqueleto')).toEqual([['Escena 1', '3Goblin+1Ogro'], ['Escena 2', '2Esqueleto']])
    expect(nombres('#Escena 1 - 3 Goblin #Escena 2 - 1 Ogro')).toEqual([['Escena 1', '3Goblin'], ['Escena 2', '1Ogro']])
  })
  it('informa el modo y avisa encabezados sin monstruos', () => {
    expect(leerEscenas('#A\n3 Goblin\n#B\n1 Ogro', B).modo).toBe('encabezados')
    expect(leerEscenas('3 Goblin\n1 Ogro', B).modo).toBe('lineas')
    expect(leerEscenas('#A\n3 Goblin\n#B\nDragón', B).noReconocidos.length).toBeGreaterThan(0)
  })
})
describe('autocompletado', () => {
  it('toma la palabra bajo el cursor ignorando la cantidad', () => {
    const t = '3 Goblin\n2 esq'
    expect(tokenActual(t, t.length)).toMatchObject({ consulta: 'esq' })
    const tk = tokenActual('1 Ogro, 4 gob', 13)
    expect(tk.consulta).toBe('gob')
  })
  it('sin sugerencias para encabezados, una letra o nombre exacto', () => {
    expect(tokenActual('#Esc', 4)).toBeNull()
    expect(tokenActual('3 g', 3)).toBeNull()
    expect(sugerencias('goblin', B)).toEqual([])
  })
  it('ordena por coincidencia y reemplaza solo el nombre, conservando la cantidad', () => {
    expect(sugerencias('gob', B).map((m) => m.nombre)).toEqual(['Goblin', 'Chamán Goblin'])
    const t = '3 gob, 1 Ogro'
    const tk = tokenActual(t, 5)
    expect(aplicarSugerencia(t, tk, 'Goblin').texto).toBe('3 Goblin, 1 Ogro')
  })
})
