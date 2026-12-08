import { describe, expect, it } from 'vitest'
import {
  appendItemToEquipo,
  applyGroupRewards,
  arePlayerSubmissionsEnabled,
  buildAssignCharacterPayload,
  buildCreatorMesaPreset,
  buildFallenCharacterPayload,
  buildLockPartidaPatch,
  buildReviveCharacterPayload,
  buildTableBackup,
  canPlayerReserve,
  creatorJsonToMesaRow,
  duplicateCharacterPayload,
  formatTorchCountdown,
  isCs1EnabledForTable,
  isFallenCharacter,
  isHiddenCharacter,
  isPendingCharacter,
  isTableLocked,
  occupiedCharacters,
  parseAllowedClasses,
  parseNivelInicio,
  parseTableBackup,
  parseTableMagicItems,
  parseTorchRemainingMs,
  serializeAllowedClasses,
  serializeTableMagicItems,
  tituloExt,
} from './lobbyAdmin'
import { mergeHomebrewMagic } from './homebrew'

describe('Lobby Admin — Bloques 1 a 4 y Solicitudes con Aprobación', () => {
  it('parses table flags (bloqueada, cs1, envios_pj, oculto, pendiente)', () => {
    expect(isTableLocked({})).toBe(false)
    expect(isTableLocked({ bloqueada: 'si' })).toBe(true)
    expect(isTableLocked({ bloqueada: 'SÍ' })).toBe(true)
    expect(isCs1EnabledForTable({ cs1: 'si' })).toBe(true)
    expect(isCs1EnabledForTable({ cs1: '' })).toBe(false)
    expect(arePlayerSubmissionsEnabled({ envios_pj: 'si' })).toBe(true)
    expect(arePlayerSubmissionsEnabled({ envios_pj: '' })).toBe(false)
    expect(isHiddenCharacter({ oculto: 'si' })).toBe(true)
    expect(isHiddenCharacter({ oculto: '' })).toBe(false)
    expect(isPendingCharacter({ estado: 'pendiente' })).toBe(true)
    expect(isPendingCharacter({ estado: '' })).toBe(false)
  })

  it('blocks regular players when table is locked or full, while allowing Admin overrides', () => {
    expect(canPlayerReserve({ tomado: false, mesaLlena: false, mesaBloqueada: false, isAdmin: false })).toBe(true)
    expect(canPlayerReserve({ tomado: false, mesaLlena: false, mesaBloqueada: true, isAdmin: false })).toBe(false)
    expect(canPlayerReserve({ tomado: false, mesaLlena: true, mesaBloqueada: false, isAdmin: false })).toBe(false)
    expect(canPlayerReserve({ tomado: false, mesaLlena: true, mesaBloqueada: true, isAdmin: true })).toBe(true)
  })

  it('excludes hidden and pending characters from occupiedCharacters', () => {
    const chars = [
      { id: 1, nombre: 'Torbin', jugador: 'Rurik' },
      { id: 2, nombre: 'Nix', jugador: '' },
      { id: 3, nombre: 'Clara', jugador: 'Gash', oculto: 'si' },
      { id: 4, nombre: 'Morwen', jugador: 'Lucho', estado: 'pendiente' },
    ]
    expect(occupiedCharacters(chars).map((c) => c.id)).toEqual([1])
  })

  it('builds lock patch, quick-assign, and clean duplicate payloads', () => {
    expect(buildLockPartidaPatch({ titulo: 'Goblin King' }, true).bloqueada).toBe('si')
    expect(buildAssignCharacterPayload({ id: 2, nombre: 'Nix', jugador: '' }, '  Lucho  ').jugador).toBe('Lucho')

    const dup = duplicateCharacterPayload({ id: 7, nombre: 'Torbin', jugador: 'Rurik', oculto: 'si', estado: 'pendiente', pg: '11' })
    expect(dup.id).toBeUndefined()
    expect(dup.nombre).toBe('Torbin (copia)')
    expect(dup.jugador).toBe('')
    expect(dup.oculto).toBe('')
    expect(dup.estado).toBe('')
    expect(dup.pg).toBe('11')
  })

  it('applies group XP and Gold rewards (both split pool and per-character)', () => {
    const pjs = [
      { id: 1, nombre: 'A', px: '2', oro: '10 mo' },
      { id: 2, nombre: 'B', px: '', oro: '' },
      { id: 3, nombre: 'C', px: '5', oro: '5 mo' },
    ]
    const split = applyGroupRewards(pjs, [1, 2], { pxAdd: 4, goldMo: 30, splitGold: true })
    expect(split).toHaveLength(2)
    expect(split[0].updated.px).toBe('6')
    expect(split[0].updated.oro).toBe('25 mo')
    expect(split[1].updated.px).toBe('4')
    expect(split[1].updated.oro).toBe('15 mo')

    const each = applyGroupRewards(pjs, [3], { pxAdd: 2, goldMo: 10, splitGold: false })
    expect(each[0].updated.px).toBe('7')
    expect(each[0].updated.oro).toBe('15 mo')
  })

  it('appends loot items cleanly and resolves CS1 titles', () => {
    expect(appendItemToEquipo('', 'Espada Esmeralda')).toBe('Espada Esmeralda')
    expect(appendItemToEquipo('Daga, Antorcha', 'Espada Esmeralda')).toBe('Daga, Antorcha, Espada Esmeralda')
    expect(tituloExt('caballero-san-ydris', 'Caótico', 7)).toBe('Guardia Negro')
    expect(tituloExt('bruja', 'Neutral', 9)).toBe('Baba')
  })

  it('converts Creator JSON (including CS1 Bruja) into Mesa row and round-trips full table backups', () => {
    const row = creatorJsonToMesaRow(
      {
        nombre: 'Morwen',
        linaje: 'humano',
        clase: 'bruja',
        nivel: 3,
        alineamiento: 'Caótico',
        familiar: 'cuervo',
        familiarNombre: 'Sombra',
        stats: { fue: 8, des: 12, con: 10, int: 11, sab: 12, car: 16 },
        pg: 9,
        oro0: 1500,
        conjuros: ['caldero', 'mal-de-ojo'],
        talentos: [{ tirada: 5, texto: '+2 a Carisma' }],
        idiomas: ['Élfico'],
        items: [{ k: 'kit', id: 'kit', cant: 1 }],
      },
      { jugador: 'Lucho', estado: 'pendiente' }
    )
    expect(row.clase).toBe('Bruja')
    expect(row.titulo).toBe('Maleficio')
    expect(row.estado).toBe('pendiente')
    expect(row.jugador).toBe('Lucho')
    expect(row.conjuros).toBe('Caldero, Mal de Ojo')
    expect(row.idiomas).toContain('Infernal')
    expect(row.idiomas).toContain('Élfico')

    const bk = buildTableBackup({ titulo: 'Test', cs1: 'si' }, [{ id: 1, ...row }])
    const parsed = parseTableBackup(JSON.stringify(bk))
    expect(parsed.partida.cs1).toBe('si')
    expect(parsed.personajes).toHaveLength(1)
    expect(parsed.personajes[0].id).toBeUndefined()
  })

  it('parses campaign starting level, builds Creator preset, and round-trips shared Table Homebrew magic items', () => {
    expect(parseNivelInicio({})).toBeNull()
    expect(parseNivelInicio({ nivel_inicio: '' })).toBeNull()
    expect(parseNivelInicio({ nivel_inicio: '0' })).toBe(0)
    expect(parseNivelInicio({ nivel_inicio: '3' })).toBe(3)
    expect(parseNivelInicio({ nivel_inicio: '99' })).toBeNull()

    const preset = buildCreatorMesaPreset({ titulo: 'Rey Goblin', nivel_inicio: '2', cs1: 'si', envios_pj: 'si' })
    expect(preset).toEqual({ titulo: 'Rey Goblin', nivel: 2, cs1: true, cs2: false, cs3: false, envios_pj: true, clasesPermitidas: null })

    const items = [
      { id: 'hb-espada-sol', nombre: 'Espada del Sol', desc: 'Hoja dorada.', rasgos: ['Facultad. +1 al ataque.'] },
    ]
    const raw = serializeTableMagicItems(items)
    const back = parseTableMagicItems(raw)
    expect(back).toHaveLength(1)
    expect(back[0].tableShared).toBe(true)
    expect(back[0].homebrew).toBe(true)
    expect(back[0].nombre).toBe('Espada del Sol')

    const merged = mergeHomebrewMagic(
      [{ id: 'hb-espada-sol', nombre: 'Espada del Sol', homebrew: true }],
      back
    )
    expect(merged).toHaveLength(1)
  })

  it('handles Bloque 8: allowed classes, synchronized torch countdown, and Fallen Hall lifecycle', () => {
    expect(parseAllowedClasses({})).toBeNull()
    expect(parseAllowedClasses({ clases_permitidas: 'guerrero, bruja, invalida, bruja' })).toEqual(['guerrero', 'bruja'])
    expect(serializeAllowedClasses(['bruja', 'brujo', 'bruja'])).toBe('bruja,brujo')

    const preset = buildCreatorMesaPreset({ titulo: 'Diablería', nivel_inicio: '1', cs1: 'si', clases_permitidas: 'bruja,brujo' })
    expect(preset.clasesPermitidas).toEqual(['bruja', 'brujo'])

    const now = 1_700_000_000_000
    expect(parseTorchRemainingMs({}, now)).toBeNull()
    expect(parseTorchRemainingMs({ antorcha_fin: String(now + 125_000) }, now)).toBe(125_000)
    expect(parseTorchRemainingMs({ antorcha_fin: String(now - 5000) }, now)).toBe(0)
    expect(formatTorchCountdown(125_000)).toBe('02:05')
    expect(formatTorchCountdown(0)).toBe('00:00')

    const fallen = buildFallenCharacterPayload({ id: 9, nombre: 'Torbin', jugador: 'Rurik' }, 'Aplastado por una trampa', '07/12/2026')
    expect(isFallenCharacter(fallen)).toBe(true)
    expect(fallen.causa_muerte).toBe('Aplastado por una trampa')
    expect(occupiedCharacters([fallen])).toHaveLength(0)

    const revived = buildReviveCharacterPayload(fallen)
    expect(isFallenCharacter(revived)).toBe(false)
    expect(revived.causa_muerte).toBe('')
  })
})
