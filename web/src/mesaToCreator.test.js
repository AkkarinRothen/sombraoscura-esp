import { describe, it, expect } from 'vitest'
import { parseOroToCopper, copperToOroObj, mesaRowToCreatorPj } from './mesaToCreator'
import { derivados, armasEquipo } from './Creator'

describe('mesaToCreator.js', () => {
  it('convierte textos de oro a monedas de cobre y viceversa', () => {
    expect(parseOroToCopper('15 mo 5 mp')).toBe(1550)
    expect(parseOroToCopper('42 mo 5 mp 3 mc')).toBe(4253)
    expect(parseOroToCopper('10 mo')).toBe(1000)
    expect(parseOroToCopper('0 mo')).toBe(0)
    expect(parseOroToCopper('25')).toBe(2500)
    expect(copperToOroObj(1553)).toEqual({ mo: 15, mp: 5, mc: 3 })
  })

  it('convierte a Jorbin Ironhelm preservando CA 15, Maestría en Hacha y 20 espacios', () => {
    const row = {
      nombre: 'Jorbin Ironhelm',
      linaje: 'Enano',
      clase: 'Guerrero',
      nivel: '2',
      trasfondo: 'Soldado',
      alineamiento: 'Legal',
      deidad: 'Santa Terragnis',
      rasgo: 'Robusto (Empieza con +2 PG. Tira puntos de golpe por nivel con ventaja.) · Talento 1er Nivel - 2+ FUE · Maestría: Hacha de guerra (+2)',
      fue: '17 / +3', des: '10 / +0', con: '16 / +3', int: '9 / -1', sab: '12 / +1', car: '11 / +0',
      pg: '8', ca: '15',
      equipo: 'Antorcha, Raciones (3), Hacha de guerra, Cota de malla, Escudo, Lanza, Abrojos (una bolsa), Gancho de escalada, Cuerda, 20 m, Pedernal y acero, Pértiga, Mochila',
      idiomas: 'Común, Enano',
      oro: '10 mo',
    }
    const pj = mesaRowToCreatorPj(row)
    const D = derivados(pj)
    expect(pj.linaje).toBe('enano')
    expect(pj.clase).toBe('guerrero')
    expect(pj.stats.fue).toBe(17)
    expect(pj.maestrias).toEqual(['hacha'])
    expect(pj.oro0).toBe(1000)
    expect(D.ca).toBe(15)
    expect(D.espacios).toBe(20)
    const hacha = armasEquipo(pj, D).find((a) => a.id === 'hacha')
    expect(hacha.atq).toBe('CC +5')
    expect(hacha.dmg).toBe(' +2')
  })

  it('convierte un Sacerdote con conjuros y bono de lanzamiento', () => {
    const row = {
      nombre: 'Elbin Grizzlegut',
      linaje: 'Enano',
      clase: 'Sacerdote',
      nivel: '2',
      trasfondo: 'Acólito',
      alineamiento: 'Legal',
      deidad: 'Santa Terragnis',
      rasgo: 'Robusto (Empieza con +2 PG.) · +1 en pruebas de lanzamiento de conjuros',
      fue: '15 / +2', des: '9 / -1', con: '10 / +0', int: '12 / +1', sab: '17 / +3', car: '8 / -1',
      pg: '13', ca: '14',
      equipo: 'Maza, Cota de malla, Escudo, Kit de incursor',
      conjuros: 'Curar Heridas, Escudo de Fe, Expulsar No Muertos, Luz',
      idiomas: 'Común, Enano, Celestial',
      oro: '10 mo',
    }
    const pj = mesaRowToCreatorPj(row)
    const D = derivados(pj)
    expect(pj.bonos.conj).toBe(1)
    expect(pj.conjuros).not.toContain('expulsar-no-muertos')
    expect(pj.conjuros).toHaveLength(3)
    expect(pj.idiomas).toEqual(['Celestial'])
    expect(D.ca).toBe(14)
    expect(D.usados).toBe(11) // Maza 1 + Cota 2 + Escudo 1 + Kit 7
  })
})
