import { describe, expect, it } from 'vitest'
import {
  buildAssignCharacterPayload,
  buildLockPartidaPatch,
  canPlayerReserve,
  isTableLocked,
  occupiedCharacters,
} from './lobbyAdmin'

describe('Lobby Admin — Bloque 1 (Bloqueo, Liberar todos y Asignar rápido)', () => {
  it('parses table lock flags cleanly from Google Sheet strings and booleans', () => {
    expect(isTableLocked({})).toBe(false)
    expect(isTableLocked({ bloqueada: '' })).toBe(false)
    expect(isTableLocked({ bloqueada: 'no' })).toBe(false)
    expect(isTableLocked({ bloqueada: 'si' })).toBe(true)
    expect(isTableLocked({ bloqueada: 'SÍ' })).toBe(true)
    expect(isTableLocked({ bloqueada: 'true' })).toBe(true)
    expect(isTableLocked({ bloqueada: '1' })).toBe(true)
    expect(isTableLocked({ bloqueada: true })).toBe(true)
  })

  it('blocks regular players when table is locked or full, while allowing Admin overrides', () => {
    expect(canPlayerReserve({ tomado: false, mesaLlena: false, mesaBloqueada: false, isAdmin: false })).toBe(true)
    expect(canPlayerReserve({ tomado: false, mesaLlena: false, mesaBloqueada: true, isAdmin: false })).toBe(false)
    expect(canPlayerReserve({ tomado: false, mesaLlena: true, mesaBloqueada: false, isAdmin: false })).toBe(false)
    expect(canPlayerReserve({ tomado: true, mesaLlena: false, mesaBloqueada: false, isAdmin: false })).toBe(false)

    // Admin can assign/reassign regardless of lock, cap, or occupancy
    expect(canPlayerReserve({ tomado: false, mesaLlena: true, mesaBloqueada: true, isAdmin: true })).toBe(true)
    expect(canPlayerReserve({ tomado: true, mesaLlena: true, mesaBloqueada: true, isAdmin: true })).toBe(true)
  })

  it('finds all occupied characters for bulk release', () => {
    const chars = [
      { id: 1, nombre: 'Torbin', jugador: 'Rurik' },
      { id: 2, nombre: 'Nix', jugador: '' },
      { id: 3, nombre: 'Clara', jugador: '  Gash  ' },
      { id: 4, nombre: 'Willow', jugador: '   ' },
    ]
    expect(occupiedCharacters(chars).map((c) => c.id)).toEqual([1, 3])
  })

  it('builds lock patch and quick-assign payloads preserving all other fields', () => {
    const locked = buildLockPartidaPatch({ titulo: 'Goblin King', cupo: '4' }, true)
    expect(locked).toEqual({ titulo: 'Goblin King', cupo: '4', bloqueada: 'si' })

    const unlocked = buildLockPartidaPatch(locked, false)
    expect(unlocked.bloqueada).toBe('')

    const assigned = buildAssignCharacterPayload({ id: 2, nombre: 'Nix', jugador: '' }, '  Lucho  ')
    expect(assigned).toEqual({ id: 2, nombre: 'Nix', jugador: 'Lucho' })

    const cleared = buildAssignCharacterPayload(assigned, '   ')
    expect(cleared.jugador).toBe('')
  })
})
