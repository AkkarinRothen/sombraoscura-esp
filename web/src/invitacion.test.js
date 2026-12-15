import { describe, expect, it } from 'vitest'
import { buildIcs, buildInviteShort, buildInviteText, buildInviteUrl, estadoMesa, inviteHash, parseDuracionHoras, parseFechaMesa } from './invitacion'

const partida = { titulo: 'Rey Goblin', subtitulo: 'Oneshot', descripcion: 'Una historia, con comas; y más.', mj: 'Akkarin', fecha: '2026-12-20T20:00', duracion: '1 sesión (~3–4 horas)' }

describe('invitacion', () => {
  it('URL directa a #/unirse con hash estable', () => {
    const u = buildInviteUrl('https://x.github.io/app/?foo=1#/otra', partida)
    expect(u).toBe(`https://x.github.io/app/?v=${inviteHash(partida)}#/unirse`)
    expect(inviteHash(partida)).not.toBe(inviteHash({ ...partida, fecha: '2026-12-21' }))
  })
  it('estado de la mesa', () => {
    expect(estadoMesa({ bloqueada: true, cupoMax: 4, tomados: 1, disponibles: 3, personajes: 4 }).tone).toBe('closed')
    expect(estadoMesa({ bloqueada: false, cupoMax: 4, tomados: 4, disponibles: 0, personajes: 6 }).tone).toBe('full')
    const open = estadoMesa({ bloqueada: false, cupoMax: 4, tomados: 3, disponibles: 3, personajes: 6 })
    expect(open.tone).toBe('open')
    expect(open.long).toContain('1 lugar libre')
  })
  it('textos largo y corto', () => {
    const estado = estadoMesa({ bloqueada: false, cupoMax: 4, tomados: 2, disponibles: 3, personajes: 6 })
    const url = 'https://x/?v=1#/unirse'
    const largo = buildInviteText({ partida, fechaFmt: 'sáb 20 dic', estado, url })
    expect(largo).toContain('*Rey Goblin*')
    expect(largo.endsWith(url)).toBe(true)
    expect(buildInviteText({ partida, fechaFmt: '', estado, url, withUrl: false })).not.toContain(url)
    const corto = buildInviteShort({ partida, fechaFmt: 'sáb 20 dic', estado, url })
    expect(corto).not.toContain('*')
    expect(corto.split('\n')).toHaveLength(2)
  })
  it('parsea fechas', () => {
    expect(parseFechaMesa('2026-12-20T20:00')).toMatchObject({ y: 2026, m: 12, d: 20, h: 20, hasTime: true })
    expect(parseFechaMesa('2026-12-20')).toMatchObject({ hasTime: false })
    expect(parseFechaMesa('46010.8333')?.hasTime).toBe(true)
    expect(parseFechaMesa('por definir')).toBeNull()
    expect(parseFechaMesa('')).toBeNull()
  })
  it('duración en horas', () => {
    expect(parseDuracionHoras('1 sesión (~3–4 horas)')).toBe(4)
    expect(parseDuracionHoras('2 hs')).toBe(2)
    expect(parseDuracionHoras('')).toBe(4)
  })
  it('genera .ics con hora y de día completo', () => {
    const ics = buildIcs({ partida, url: 'https://x/#/unirse', now: new Date('2026-12-15T10:00:00Z') })
    expect(ics).toContain('DTSTART:20261220T200000')
    expect(ics).toContain('DTEND:20261221T000000')
    expect(ics).toContain('DTSTAMP:20261215T100000Z')
    expect(ics).toContain('\\,')
    expect(ics.endsWith('\r\n')).toBe(true)
    const day = buildIcs({ partida: { ...partida, fecha: '2026-12-20' } })
    expect(day).toContain('DTSTART;VALUE=DATE:20261220')
    expect(day).toContain('DTEND;VALUE=DATE:20261221')
    expect(buildIcs({ partida: { ...partida, fecha: 'por definir' } })).toBeNull()
  })
})
