import { describe, expect, it } from 'vitest'
import { EVENTOS_PLANTILLA, resolverEventos } from './combatEventos'
import { combatienteDePj, mulberry32, simularCampana, simularSesionMuestra } from './combatSim'
import { informeSesionHtml } from './combatReport'

const ficha = (nombre, extra = {}) => ({ nombre, clase: 'Guerrero', nivel: '3', pv: 30, pvMax: 30, ca: 14, mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' }, ataques: 'Espada +3 (1d8)', conjuros: '', equipo: '', ...extra })
const goblin = { id: 'goblin', nombre: 'Goblin', pg: 5, ca: 11, nv: 1, stats: 'CA 11, PG 5, ATQ 1 daga +1 (1d4), MV cerca, F -1, D +1, C +0, I -1, S -1, Ca -1, AL C, NV 1', rasgos: [] }
const grupoPj = () => [combatienteDePj(ficha('A')), combatienteDePj(ficha('B'))]

describe('eventos y trampas', () => {
  it('una trampa con CD imposible hace daño a todos y una con CD 1 no lo hace', () => {
    const dura = { ...EVENTOS_PLANTILLA.techo, cd: 30, exito: 'nada', dano: '1d6+0' }
    const r = resolverEventos([dura], grupoPj(), mulberry32(1))
    expect(r.fallos).toBe(2)
    expect(r.pgPerdidos).toBeGreaterThan(1)
    expect(r.vivos.every((p) => p.pg < 30)).toBe(true)
    const facil = resolverEventos([{ ...dura, cd: 1 }], grupoPj(), mulberry32(1))
    expect(facil.pgPerdidos).toBe(0)
  })
  it('«mitad» reduce el daño al acertar, y los costos de tiempo y raciones se pagan siempre', () => {
    const ev = { ...EVENTOS_PLANTILLA.techo, cd: 1, exito: 'mitad', dano: '4d6', minutos: 15, raciones: 1 }
    const r = resolverEventos([ev], grupoPj(), mulberry32(3))
    expect(r.fallos).toBe(0)
    expect(r.pgPerdidos).toBeGreaterThan(0)
    expect(r.minutos).toBe(15)
    expect(r.raciones).toBe(2)
  })
  it('hace perder conjuros y pociones al fallar y no modifica el grupo original', () => {
    const mago = combatienteDePj(ficha('Mg', { clase: 'Mago', conjuros: 'Proyectil Mágico', equipo: 'Poción de curación 1d6' }), [{ id: 'proyectil-magico', nombre: 'Proyectil Mágico', circulo: 1, alcance: 'Cerca', descripcion: 'daño 1d4' }])
    const antes = JSON.stringify(mago.conjuros)
    const r = resolverEventos([{ ...EVENTOS_PLANTILLA.gas, cd: 30, conjuros: 1, pociones: 1, dano: '' }], [mago], mulberry32(2))
    expect(r.pociones).toBe(mago.pociones.length ? 1 : 0)
    expect(JSON.stringify(mago.conjuros)).toBe(antes)
  })
  it('un PJ que llega a 0 PG muere', () => {
    const debil = combatienteDePj(ficha('D', { pv: 2, pvMax: 2 }))
    const r = resolverEventos([{ ...EVENTOS_PLANTILLA.techo, cd: 30, dano: '10d6', quien: 'todos' }], [debil], mulberry32(4))
    expect(r.muertos).toEqual(['D'])
    expect(r.vivos).toHaveLength(0)
  })
})

describe('corridas de la aventura', () => {
  const encuentros = (eventos) => [
    { nombre: 'Entrada', grupo: [{ monstruo: goblin, cantidad: 2 }], eventos },
    { nombre: 'Cripta', grupo: [{ monstruo: goblin, cantidad: 3 }] },
  ]
  it('da estadísticas por escena y el evento las endurece', () => {
    const base = simularCampana(grupoPj(), encuentros([]), { n: 60, semilla: 5 })
    expect(base.porEncuentro[0].rondas).toBeGreaterThan(0)
    expect(base.porEncuentro[0].pgPerdidos).toBeGreaterThanOrEqual(0)
    expect(base.porEncuentro[0].evento).toBeNull()
    const dura = simularCampana(grupoPj(), encuentros([{ ...EVENTOS_PLANTILLA.techo, cd: 30, exito: 'nada', dano: '3d6' }]), { n: 60, semilla: 5 })
    expect(dura.porEncuentro[0].evento.pgPerdidos).toBeGreaterThan(0)
    expect(dura.porEncuentro[0].evento.fallos).toBe(1)
    expect(dura.pjs.reduce((a, p) => a + p.pgFinalProm, 0)).toBeLessThan(base.pjs.reduce((a, p) => a + p.pgFinalProm, 0))
    expect(dura.caida).toHaveLength(3)
    expect(dura.caida.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5)
  })
  it('la sesión de muestra agrega un paso de evento', () => {
    const r = simularSesionMuestra(grupoPj(), encuentros([{ ...EVENTOS_PLANTILLA.dardos }]), { semilla: 3 })
    expect(r.pasos.some((p) => p.tipo === 'evento' && /dardos/i.test(p.nombre))).toBe(true)
  })
  it('el resumen en HTML trae la tabla por escena y escapa los nombres', () => {
    const res = { ...simularCampana(grupoPj(), encuentros([{ ...EVENTOS_PLANTILLA.dardos }]), { n: 30, semilla: 1 }), nombres: ['<b>Entrada</b>', 'Cripta'] }
    const html = informeSesionHtml({ res, grupo: ['A', 'B'] })
    expect(html).toContain('Por escena')
    expect(html).toContain('&lt;b&gt;Entrada&lt;/b&gt;')
    expect(html).toContain('Evento tras la escena')
    expect(html).not.toContain('window.print')
    expect(informeSesionHtml({ res, imprimir: true })).toContain('window.print')
  })
})
