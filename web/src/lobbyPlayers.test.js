import { describe, expect, it } from 'vitest'
import { leerJugadoresMesa } from './lobbyPlayers'

const fakeStorage = (data) => ({ getItem: (k) => (k in data ? JSON.stringify(data[k]) : null) })

describe('leerJugadoresMesa', () => {
  it('usa la caché de la planilla y los PV actuales guardados', () => {
    const s = fakeStorage({
      sombraoscura_lobby_cache_v1: { personajes: [{ nombre: 'Torbin', pg: '11', ca: '15' }, { nombre: 'Nix', pg: 6, ca: 12 }] },
      sombraoscura_lobby_hp_v1: { Torbin: 4 },
    })
    expect(leerJugadoresMesa(s)).toEqual([
      { nombre: 'Torbin', pvMax: 11, pv: 4, ca: 15 },
      { nombre: 'Nix', pvMax: 6, pv: 6, ca: 12 },
    ])
  })

  it('cae al modo local si no hay caché', () => {
    const s = fakeStorage({ sombraoscura_lobby_demo_v1: [{ nombre: 'Lia', pg: 8, ca: 13 }] })
    expect(leerJugadoresMesa(s)).toEqual([{ nombre: 'Lia', pvMax: 8, pv: 8, ca: 13 }])
  })

  it('ignora entradas inválidas y devuelve vacío sin datos', () => {
    expect(leerJugadoresMesa(fakeStorage({}))).toEqual([])
    const s = fakeStorage({ sombraoscura_lobby_demo_v1: [null, { nombre: ' ' }, { nombre: 'Ok', pg: 'x' }] })
    expect(leerJugadoresMesa(s)).toEqual([{ nombre: 'Ok', pvMax: 0, pv: 0, ca: 0 }])
  })
})
