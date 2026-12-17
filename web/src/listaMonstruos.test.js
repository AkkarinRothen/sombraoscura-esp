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
