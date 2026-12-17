import { describe, expect, it } from 'vitest'
import {
  equilibrar,
  simularCampana,
  compararSesion,
  simularSesionMuestra,
  histograma,
  descansaTras,
  combatienteDeMonstruo,
  combatienteDePj,
  dificultad,
  expandirGrupo,
  mulberry32,
  parseAtaquesMonstruo,
  planRecursos,
  simularConRegistro,
  simularCombate,
  simularMuchos,
  sugerirAjustes,
} from './combatSim'
import { PLANTILLAS, aMapaMotor, efectoDe, mapaDePlantilla } from './combatMapData'
import { informeHtml } from './combatReport'
import { ESTRATEGIAS_PJ, tacticaAutomatica } from './combatTactics'
import { entradasDeEntorno, generarEncuentro } from './combatGen'
import monsters from './monsters.json'
import spells from './spells.json'

const pj = (extra = {}) => ({
  nombre: 'Aria', clase: 'Guerrero', nivel: '1', pv: 8, pvMax: 8, ca: 14,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada +3 (1d8)', conjuros: '', equipo: '', ...extra,
})
const goblin = { id: 'goblin', nombre: 'Goblin', pg: 5, ca: 11, nv: 1, stats: 'CA 11, PG 5, ATQ 1 daga +1 (1d4), MV cerca, F -1, D +1, C +0, I -1, S -1, Ca -1, AL C, NV 1', rasgos: [] }

describe('parseAtaquesMonstruo', () => {
  it('lee ataques múltiples y alternativas', () => {
    const r = parseAtaquesMonstruo('3 zarcillos (cerca) +8 (2d8) y 1 disolución')
    expect(r.ataques).toEqual([{ nombre: 'zarcillos', n: 3, mod: 8, dado: '2d8', rango: false }])
    expect(r.noSimulado).toContain('1 disolución')
  })
  it('usa la primera alternativa simulable y avisa de las demás', () => {
    const r = parseAtaquesMonstruo('3 desgarros +10 (2d10) o 1 aliento de relámpagos')
    expect(r.ataques[0].dado).toBe('2d10')
    expect(r.noSimulado.join()).toMatch(/aliento/)
  })
  it('marca a distancia', () => {
    expect(parseAtaquesMonstruo('1 honda (lejos) +2 (1d4)').ataques[0].rango).toBe(true)
  })
  it('todo el bestiario se convierte sin fallar', () => {
    for (const m of monsters) {
      const c = combatienteDeMonstruo(m)
      expect(c.pg).toBeGreaterThan(0)
      expect(Number.isFinite(c.ca)).toBe(true)
    }
  })
})

describe('simulación', () => {
  it('es reproducible con semilla', () => {
    const cs = [combatienteDePj(pj()), ...expandirGrupo([{ monstruo: goblin, cantidad: 3 }])]
    const a = simularMuchos(cs, { n: 200, semilla: 7 })
    const b = simularMuchos(cs, { n: 200, semilla: 7 })
    expect(a).toEqual(b)
  })
  it('un grupo fuerte aplasta a un goblin y uno débil pierde contra muchos', () => {
    const fuerte = [1, 2, 3, 4].map((i) => combatienteDePj(pj({ nombre: `P${i}`, pv: 12, pvMax: 12 })))
    const facil = simularMuchos([...fuerte, ...expandirGrupo([{ monstruo: goblin, cantidad: 1 }])], { n: 300, semilla: 1 })
    expect(facil.victoria).toBeGreaterThan(0.95)
    const debil = simularMuchos([combatienteDePj(pj({ pv: 3, pvMax: 3 })), ...expandirGrupo([{ monstruo: goblin, cantidad: 8 }])], { n: 300, semilla: 1 })
    expect(debil.victoria).toBeLessThan(0.2)
    expect(debil.dificultad).toBe('mortal')
  })
  it('los PJ a 0 PG caen y los monstruos a 0 mueren', () => {
    const r = simularCombate([combatienteDePj(pj({ pv: 1, pvMax: 1 })), ...expandirGrupo([{ monstruo: goblin, cantidad: 6 }])], {}, mulberry32(3))
    expect(['pj', 'monstruo']).toContain(r.ganador)
    expect(r.pjs[0].pgPerdidos).toBeLessThanOrEqual(1)
  })
  it('la moral hace huir al grupo', () => {
    const mon = expandirGrupo([{ monstruo: goblin, cantidad: 4 }]).map((m) => ({ ...m, modS: -10 }))
    const p = [1, 2, 3].map((i) => combatienteDePj(pj({ nombre: `P${i}`, pv: 20, pvMax: 20 })))
    const con = simularMuchos([...p, ...mon], { n: 200, semilla: 5, moral: true })
    const sin = simularMuchos([...p, ...mon], { n: 200, semilla: 5, moral: false })
    expect(con.huidaMonstruos).toBeGreaterThan(0.9)
    expect(sin.huidaMonstruos).toBe(0)
    expect(con.rondasProm).toBeLessThan(sin.rondasProm)
  })
})

describe('recursos', () => {
  it('cuenta flechas de un arco y las limita', () => {
    const arquero = combatienteDePj(pj({ ataques: 'Arco +2 (1d6)', equipo: 'Flechas (3), Cuerda' }))
    const r = simularCombate([arquero, ...expandirGrupo([{ monstruo: { ...goblin, pg: 40 }, cantidad: 1 }])], {}, mulberry32(2))
    expect(r.recursos.flechas).toBeGreaterThan(0)
  })
  it('un mago lanza conjuros y puede perderlos al fallar', () => {
    const mago = combatienteDePj(pj({ clase: 'Mago', ataques: 'Daga +0 (1d4)', conjuros: 'Proyectil Mágico', mods: { F: '+0', D: '+1', C: '+0', I: '-5', S: '+0', Ca: '+0' } }), spells)
    expect(mago.conjuros).toHaveLength(1)
    const res = simularMuchos([mago, ...expandirGrupo([{ monstruo: { ...goblin, pg: 30 }, cantidad: 1 }])], { n: 100, semilla: 4 })
    expect(res.recursos.conjurosLanzados).toBeGreaterThan(0)
    expect(res.recursos.conjurosPerdidos).toBeGreaterThan(0)
  })
  it('un sacerdote cura y los conjuros desconocidos se marcan como no simulados', () => {
    const cl = combatienteDePj(pj({ clase: 'Sacerdote', conjuros: 'Curar Heridas, Luz', mods: { F: '+0', D: '+0', C: '+0', I: '+0', S: '+3', Ca: '+0' } }), spells)
    expect(cl.conjuros.map((s) => s.id)).toEqual(['curar-heridas'])
    expect(cl.noSimulado.join()).toMatch(/Luz/)
  })
  it('bebe pociones de curación', () => {
    const p = combatienteDePj(pj({ pv: 3, pvMax: 9, equipo: 'Poción de sanación (sana 2d6 puntos de golpe)' }))
    expect(p.pociones).toHaveLength(1)
    const res = simularMuchos([p, ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])], { n: 100, semilla: 9 })
    expect(res.recursos.pociones).toBeGreaterThan(0)
  })
  it('planifica antorchas y raciones', () => {
    const plan = planRecursos({ pjs: 4, combates: 3, minutosExploracion: 100, dias: 2, resumen: { minutos: 1, recursos: { flechas: 2, pociones: 0.5, conjurosPerdidos: 1 } } })
    expect(plan).toMatchObject({ minutosLuz: 103, antorchas: 2, raciones: 8, flechas: 6 })
  })
})

describe('dificultad y ajustes', () => {
  it('clasifica por probabilidades', () => {
    expect(dificultad({ victoria: 0.99, probMuerte: 0.01 })).toBe('facil')
    expect(dificultad({ victoria: 0.9, probMuerte: 0.2 })).toBe('justo')
    expect(dificultad({ victoria: 0.7, probMuerte: 0.6 })).toBe('duro')
    expect(dificultad({ victoria: 0.2, probMuerte: 0.9 })).toBe('mortal')
  })
  it('sugiere quitar monstruos si es mortal', () => {
    const grupo = [{ monstruo: goblin, cantidad: 10 }]
    const { base, ajustes } = sugerirAjustes([combatienteDePj(pj()), combatienteDePj(pj({ nombre: 'Bo' }))], grupo, { n: 300, semilla: 11 })
    expect(base.dificultad).toBe('mortal')
    expect(ajustes[0].delta).toBe(-1)
    expect(ajustes[0].resumen.victoria).toBeGreaterThanOrEqual(base.victoria)
  })
})

describe('reglas del sitio y poderes', () => {
  const grupoPj = (n = 3, extra = {}) => Array.from({ length: n }, (_, i) => combatienteDePj(pj({ nombre: `P${i + 1}`, pv: 15, pvMax: 15, ...extra })))
  const mon = (extra = {}) => ({ ...goblin, ...extra })

  it('lee veneno, furia, inmunidad a moral y solo daño mágico del Bestiario', () => {
    const arana = combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Araña Gigante'))
    expect(arana.veneno).toEqual({ cd: 12, tipo: 'paralisis', dado: '1d4', horas: true })
    const orco = combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Orco'))
    expect(orco.furia).toEqual({ dado: '1d4', rondas: 3 })
    expect(orco.sinMoral).toBe(true)
    expect(combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Esqueleto')).sinMoral).toBe(true)
    expect(combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Archidiablo')).soloMagico).toBe(true)
  })
  it('un monstruo que solo recibe daño mágico es invulnerable a armas normales', () => {
    const inmune = mon({ pg: 10, ca: 8, rasgos: ['Resistencia. Solo recibe daño mágico.'] })
    const r = simularMuchos([...grupoPj(2), ...expandirGrupo([{ monstruo: inmune, cantidad: 1 }])], { n: 50, semilla: 2 })
    expect(r.victoria).toBe(0)
    const magico = grupoPj(2, { ataques: 'Espada ✨ +3 (1d8)' })
    expect(simularMuchos([...magico, ...expandirGrupo([{ monstruo: inmune, cantidad: 1 }])], { n: 50, semilla: 2 }).victoria).toBeGreaterThan(0.5)
  })
  it('el veneno paralizante vuelve más peligroso al monstruo', () => {
    const sin = mon({ pg: 12, ca: 12, stats: 'CA 12, PG 12, ATQ 1 mordisco +4 (1d6), MV cerca, F +0, D +1, C +0, I +0, S +0, Ca +0, AL N, NV 2', rasgos: [] })
    const con = { ...sin, rasgos: ['Veneno. CD 20 CON o paraliza durante 1d4 horas.'] }
    const a = simularMuchos([...grupoPj(2), ...expandirGrupo([{ monstruo: sin, cantidad: 2 }])], { n: 300, semilla: 3, moral: false })
    const b = simularMuchos([...grupoPj(2), ...expandirGrupo([{ monstruo: con, cantidad: 2 }])], { n: 300, semilla: 3, moral: false })
    expect(b.victoria).toBeLessThan(a.victoria)
  })
  it('la sorpresa de los PJ ayuda y la de los monstruos perjudica', () => {
    const e = [...grupoPj(3), ...expandirGrupo([{ monstruo: mon({ pg: 14, nv: 3 }), cantidad: 3 }])]
    const base = simularMuchos(e, { n: 400, semilla: 4, moral: false })
    const pjSorp = simularMuchos(e, { n: 400, semilla: 4, moral: false, sorpresa: 'pj' })
    const monSorp = simularMuchos(e, { n: 400, semilla: 4, moral: false, sorpresa: 'monstruos' })
    expect(pjSorp.victoria).toBeGreaterThanOrEqual(base.victoria)
    expect(monSorp.victoria).toBeLessThanOrEqual(base.victoria)
  })
  it('el ladrón suma ataque furtivo solo en el turno de sorpresa', () => {
    const ladron = combatienteDePj(pj({ clase: 'Ladrón', nivel: '4', ataques: 'Daga +4 (1d4)' }))
    const objetivo = mon({ pg: 40, ca: 1, nv: 5 })
    const mide = (sorpresa) => simularCombate([ladron, ...expandirGrupo([{ monstruo: objetivo, cantidad: 1 }])], { sorpresa, moral: false }, mulberry32(8)).rondas
    expect(mide('pj')).toBeLessThanOrEqual(mide('ninguna') + 1)
  })
  it('estabilizar a los moribundos reduce las muertes', () => {
    const e = [...grupoPj(3, { pv: 6, pvMax: 6 }), ...expandirGrupo([{ monstruo: mon({ pg: 18, nv: 3, stats: 'CA 12, PG 18, ATQ 1 maza +4 (1d8), MV cerca, F +1, D +0, C +1, I +0, S +0, Ca +0, AL N, NV 3', rasgos: [] }), cantidad: 2 }])]
    const con = simularMuchos(e, { n: 500, semilla: 6, estabilizar: true })
    const sin = simularMuchos(e, { n: 500, semilla: 6, estabilizar: false })
    expect(con.recursos.estabilizaciones).toBeGreaterThan(0)
    expect(sin.recursos.estabilizaciones).toBe(0)
  })
  it('nuevos conjuros: dormir, buffs de CA y daño de área', () => {
    const mago = combatienteDePj(pj({ clase: 'Mago', nivel: '3', ataques: 'Daga +0 (1d4)', conjuros: 'Dormir, Armadura de Mago, Manos Ardientes', mods: { F: '+0', D: '+1', C: '+0', I: '+9', S: '+0', Ca: '+0' } }), spells)
    expect(mago.conjuros.map((s) => s.id)).toEqual(['dormir', 'armadura-de-mago', 'manos-ardientes'])
    const guerreros = grupoPj(2, { pv: 10, pvMax: 10 })
    const sinDormir = combatienteDePj(pj({ nombre: 'M2', clase: 'Mago', nivel: '3', ataques: 'Daga +0 (1d4)', conjuros: 'Armadura de Mago', mods: { F: '+0', D: '+1', C: '+0', I: '+9', S: '+0', Ca: '+0' } }), spells)
    const enc = expandirGrupo([{ monstruo: mon({ nv: 1 }), cantidad: 6 }])
    const con = simularMuchos([...guerreros, { ...mago, conjuros: mago.conjuros.filter((s) => s.id === 'dormir') }, ...enc], { n: 400, semilla: 12, moral: false })
    const sin = simularMuchos([...guerreros, { ...sinDormir, nombre: 'M1' }, ...enc], { n: 400, semilla: 12, moral: false })
    expect(con.recursos.conjurosLanzados).toBeGreaterThan(0)
    expect(con.victoria).toBeGreaterThan(sin.victoria)
  })
})

describe('registro', () => {
  it('devuelve la línea de tiempo y coincide con la simulación sin registro', () => {
    const cs = [combatienteDePj(pj()), ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])]
    const a = simularConRegistro(cs, {}, 21)
    const b = simularCombate(cs, {}, mulberry32(21))
    expect(a.ganador).toBe(b.ganador)
    expect(a.rondas).toBe(b.rondas)
    expect(a.registro[0].texto).toMatch(/^Iniciativa/)
    expect(a.registro.some((e) => /ataca a/.test(e.texto))).toBe(true)
    expect(a.registro.some((e) => /Ronda 1/.test(e.texto))).toBe(true)
  })
})

describe('mapa por zonas', () => {
  const fila = (cols, c) => Array.from({ length: cols }, () => c)
  const mapaLibre = (cols = 8, rows = 3) => ({ cols, rows, terreno: Array.from({ length: rows }, () => fila(cols, 'l')), posiciones: {} })
  const monstruo = (extra = {}) => ({ ...goblin, pg: 6, ca: 8, stats: 'CA 8, PG 6, ATQ 1 maza +2 (1d6), MV cerca, F +0, D +0, C +0, I +0, S +0, Ca +0, AL N, NV 1', ...extra })
  const arquero = (n = 'Arq') => combatienteDePj(pj({ nombre: n, pv: 20, pvMax: 20, ataques: 'Arco +4 (1d6)', equipo: '' }))
  const espadachin = (n = 'Esp') => combatienteDePj(pj({ nombre: n, pv: 20, pvMax: 20, ataques: 'Espada +4 (1d8)' }))

  it('sin mapa nada cambia: todos están a rango melee', () => {
    const e = [espadachin(), ...expandirGrupo([{ monstruo: monstruo(), cantidad: 2 }])]
    const r = simularConRegistro(e, {}, 1)
    expect(r.registro.some((x) => /se mueve/.test(x.texto))).toBe(false)
  })
  it('el cuerpo a cuerpo debe acercarse y tarda más rondas que sin mapa', () => {
    const e = [espadachin(), ...expandirGrupo([{ monstruo: monstruo(), cantidad: 1 }])]
    const sin = simularMuchos(e, { n: 200, semilla: 3, moral: false })
    const con = simularMuchos(e, { n: 200, semilla: 3, moral: false, mapa: mapaLibre() })
    expect(con.rondasProm).toBeGreaterThan(sin.rondasProm + 1)
  })
  it('el arquero castiga a los monstruos que deben cruzar el mapa', () => {
    const mons = expandirGrupo([{ monstruo: monstruo({ pg: 14 }), cantidad: 3 }])
    const sin = simularMuchos([arquero(), ...mons], { n: 300, semilla: 4, moral: false })
    const con = simularMuchos([arquero(), ...mons], { n: 300, semilla: 4, moral: false, mapa: mapaLibre() })
    expect(con.pjs[0].pgPerdidosProm).toBeLessThan(sin.pjs[0].pgPerdidosProm)
  })
  it('el paso estrecho limita cuántos monstruos llegan a la vez', () => {
    const cols = 5
    const terreno = [fila(cols, 'm'), fila(cols, 'l'), fila(cols, 'm')]
    terreno[1][2] = 'e'
    const mapa = { cols, rows: 3, terreno, posiciones: { Esp: { x: 4, y: 1 } } }
    const mons = expandirGrupo([{ monstruo: monstruo({ pg: 40, ca: 5 }), cantidad: 4 }])
    mons.forEach((m, i) => { mapa.posiciones[m.nombre] = { x: i % 2, y: 1 } })
    const abierto = { cols, rows: 3, terreno: terreno.map((f) => f.map(() => 'l')), posiciones: mapa.posiciones }
    const duro = combatienteDePj(pj({ nombre: 'Esp', pv: 300, pvMax: 300, ataques: 'Espada +4 (1d8)' }))
    const a = simularMuchos([duro, ...mons], { n: 200, semilla: 5, moral: false, mapa })
    const b = simularMuchos([duro, ...mons], { n: 200, semilla: 5, moral: false, mapa: abierto })
    expect(a.pjs[0].pgPerdidosProm).toBeLessThan(b.pjs[0].pgPerdidosProm)
  })
  it('la cobertura da desventaja a quien ataca al cubierto', () => {
    const base = mapaLibre(1, 1)
    const cub = { ...base, terreno: [['c']] }
    const mons = expandirGrupo([{ monstruo: monstruo({ pg: 30, ca: 10 }), cantidad: 1 }])
    const atq = { ...mons[0], ataques: [{ nombre: 'maza', n: 3, mod: 3, dado: '1d6', rango: false }] }
    const a = simularMuchos([espadachin(), atq], { n: 400, semilla: 6, moral: false, mapa: base })
    const b = simularMuchos([espadachin(), atq], { n: 400, semilla: 6, moral: false, mapa: cub })
    expect(b.pjs[0].pgPerdidosProm).toBeLessThan(a.pjs[0].pgPerdidosProm)
  })
  it('la velocidad doble llega antes y el registro guarda el estado de cada ficha', () => {
    const rapido = combatienteDeMonstruo({ ...monstruo(), stats: monstruo().stats.replace('MV cerca', 'MV doble cerca') })
    expect(rapido.vel).toBe(2)
    const r = simularConRegistro([espadachin(), rapido], { mapa: mapaLibre(8, 1), moral: false }, 2)
    expect(r.registro.at(-1).estado.find((x) => x.nombre === 'Esp')).toMatchObject({ x: expect.any(Number), pg: expect.any(Number) })
  })
})

describe('plantillas, informe y poderes nuevos', () => {
  it('las plantillas son rectangulares y sin caracteres raros', () => {
    for (const k of Object.keys(PLANTILLAS)) {
      const m = mapaDePlantilla(k)
      expect(m.terreno.every((f) => f.length === m.cols && f.every((t) => 'lcme'.includes(t)))).toBe(true)
    }
  })
  it('el informe HTML escapa texto y trae el resumen', () => {
    const cs = [combatienteDePj(pj({ nombre: '<b>Aria</b>' })), ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])]
    const res = simularMuchos(cs, { n: 50, semilla: 1 })
    const html = informeHtml({ res, grupo: ['<b>Aria</b>'], encuentro: ['2× Goblin'], reglas: { moral: true, estabilizar: true, sorpresa: 'ninguna' } })
    expect(html).toContain('&lt;b&gt;Aria')
    expect(html).not.toContain('<b>Aria</b></p>')
    expect(html).toContain('Victoria del grupo')
  })
  it('lee regeneración, aliento y sentidos agudos del Bestiario', () => {
    const troll = combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Troll'))
    expect(troll.regenera).toBe('2d6')
    const dragon = combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Dragón de Fuego'))
    expect(dragon.aliento).toEqual({ cd: 15, dado: '6d10' })
    expect(combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Goblin')).noSorprendible).toBe(true)
    expect(combatienteDeMonstruo(monsters.find((m) => m.nombre === 'Golem de Arcilla')).soloMagico).toBe(true)
  })
  it('el aliento hace daño de área y la regeneración alarga el combate', () => {
    const dragon = combatienteDeMonstruo({ ...goblin, nombre: 'Dragoncillo', pg: 200, ca: 5, stats: 'CA 5, PG 200, ATQ 1 mordisco +2 (1d4), MV cerca, F +0, D +0, C +0, I +0, S +0, Ca +0, AL N, NV 5', rasgos: ['Aliento de fuego. Llena un área. CD 30 DES o 6d10 de daño.'] })
    const r = simularConRegistro([...[1, 2, 3].map((i) => combatienteDePj(pj({ nombre: `P${i}`, pv: 100, pvMax: 100 }))), dragon], { moral: false }, 3)
    expect(r.registro.some((e) => /usa su aliento/.test(e.texto))).toBe(true)
    const base = { ...goblin, pg: 30, ca: 8, stats: 'CA 8, PG 30, ATQ 1 maza +0 (1d4), MV cerca, F +0, D +0, C +0, I +0, S +0, Ca +0, AL N, NV 2', rasgos: [] }
    const reg = { ...base, rasgos: ['Regeneración. Recupera 1d6 PG perdidos al inicio de su turno.'] }
    const pjs = [combatienteDePj(pj({ pv: 100, pvMax: 100 }))]
    const a = simularMuchos([...pjs, ...expandirGrupo([{ monstruo: base, cantidad: 1 }])], { n: 200, semilla: 2, moral: false })
    const b = simularMuchos([...pjs, ...expandirGrupo([{ monstruo: reg, cantidad: 1 }])], { n: 200, semilla: 2, moral: false })
    expect(b.rondasProm).toBeGreaterThan(a.rondasProm)
  })
  it('un muro bloquea los disparos y la línea de visión se puede apagar', () => {
    const terreno = [['l', 'm', 'l']]
    const mapa = { cols: 3, rows: 1, terreno, posiciones: { Arq: { x: 0, y: 0 } } }
    const mon = expandirGrupo([{ monstruo: { ...goblin, pg: 8, ca: 5 }, cantidad: 1 }])
    mapa.posiciones[mon[0].nombre] = { x: 2, y: 0 }
    const arq = combatienteDePj(pj({ nombre: 'Arq', ataques: 'Arco +4 (1d6)' }))
    const con = simularConRegistro([arq, mon[0]], { mapa, moral: false }, 5)
    expect(con.registro.some((e) => /Arq ataca/.test(e.texto))).toBe(false)
    const dispara = (lineaVision) => simularConRegistro([arq, mon[0]], { mapa, moral: false, lineaVision }, 5).registro.find((e) => /Arq ataca/.test(e.texto))
    expect(dispara(false)?.estado.find((x) => x.nombre === 'Arq').x).toBe(0)
  })
  it('el ladrón usa los dados de furtivo de la ficha y el elfo suma +1 a conjuros', () => {
    const l = combatienteDePj(pj({ clase: 'Ladrón', nivel: '3', ataques: 'Daga +3 (1d4) · Ataque furtivo: +3 dados de arma' }))
    expect(l.furtivo).toBe(3)
    expect(l.ataques).toHaveLength(1)
    const e = combatienteDePj(pj({ clase: 'Mago', conjuros: 'Proyectil Mágico', rasgo: 'Agudeza (+1 conjuros)', mods: { F: '+0', D: '+0', C: '+0', I: '+2', S: '+0', Ca: '+0' } }), spells)
    expect(e.conjuros[0].bono).toBe(3)
  })
})

describe('contribución, equilibrio y campaña', () => {
  const grupo4 = () => [1, 2, 3, 4].map((i) => combatienteDePj(pj({ nombre: `P${i}`, pv: 12, pvMax: 12 })))
  it('reparte daño hecho y recibido por PJ', () => {
    const cs = [...grupo4(), ...expandirGrupo([{ monstruo: goblin, cantidad: 4 }])]
    const r = simularMuchos(cs, { n: 200, semilla: 1 })
    const hecho = r.pjs.reduce((a, p) => a + p.danoHecho, 0)
    expect(hecho).toBeGreaterThan(10)
    expect(r.pjs.reduce((a, p) => a + p.muertesCausadas, 0)).toBeGreaterThan(2)
    expect(r.pjs.every((p) => p.danoRecibido >= 0)).toBe(true)
  })
  it('equilibrar lleva un encuentro mortal a justo quitando monstruos', () => {
    const r = equilibrar(grupo4(), [{ monstruo: goblin, cantidad: 20 }], { n: 200, semilla: 3 })
    expect(r.alcanzado).toBe(true)
    expect(r.grupo[0].cantidad).toBeLessThan(20)
    expect(r.pasos.length).toBeGreaterThan(0)
    expect(r.pasos[0].delta).toBe(-1)
  })
  it('equilibrar sube un encuentro fácil', () => {
    const r = equilibrar(grupo4(), [{ monstruo: goblin, cantidad: 1 }], { n: 200, semilla: 3 })
    expect(r.grupo[0].cantidad).toBeGreaterThan(1)
  })
  it('la campaña arrastra el desgaste y el descanso lo recupera', () => {
    const enc = (descansoDespues) => [
      { grupo: [{ monstruo: { ...goblin, pg: 9, ca: 12 }, cantidad: 4 }], descansoDespues, minutos: 10 },
      { grupo: [{ monstruo: { ...goblin, pg: 9, ca: 12 }, cantidad: 4 }], descansoDespues: false, minutos: 10 },
    ]
    const sin = simularCampana(grupo4(), enc(false), { n: 300, semilla: 8 })
    const con = simularCampana(grupo4(), enc(true), { n: 300, semilla: 8 })
    expect(con.completas).toBeGreaterThanOrEqual(sin.completas)
    expect(con.recursos.raciones).toBeGreaterThan(0)
    expect(sin.recursos.raciones).toBe(0)
    expect(con.recursos.antorchas).toBeGreaterThan(sin.recursos.antorchas)
    expect(sin.porEncuentro[1].llega).toBeLessThanOrEqual(1)
  })
  it('los conjuros perdidos se arrastran hasta descansar', () => {
    const mago = combatienteDePj(pj({ nombre: 'M', clase: 'Mago', ataques: 'Daga +0 (1d4)', conjuros: 'Proyectil Mágico', mods: { F: '+0', D: '+0', C: '+0', I: '-9', S: '+0', Ca: '+0' } }), spells)
    const unico = (descanso) => simularCampana([mago], [
      { grupo: [{ monstruo: { ...goblin, pg: 40, ca: 5 }, cantidad: 1 }], descansoDespues: descanso },
      { grupo: [{ monstruo: { ...goblin, pg: 40, ca: 5 }, cantidad: 1 }] },
    ], { n: 100, semilla: 2 })
    expect(unico(false).recursos.conjurosPerdidos).toBeLessThan(unico(true).recursos.conjurosPerdidos)
  })
})

describe('tácticas, estrategias, series y generador', () => {
  const grupoPj = (n = 3) => Array.from({ length: n }, (_, i) => combatienteDePj(pj({ nombre: `P${i + 1}`, pv: 14, pvMax: 14 })))
  it('asigna táctica por cantidad y tipo, y se puede editar', () => {
    const orco = monsters.find((m) => m.nombre === 'Orco')
    expect(tacticaAutomatica(orco, 6, 6, false).clave).toBe('rodear')
    const arch = monsters.find((m) => m.nombre === 'Archimago')
    expect(['jefe', 'lanzador']).toContain(tacticaAutomatica(arch, 1, 4, true).clave)
    const ex = expandirGrupo([{ monstruo: goblin, cantidad: 2 }], { goblin: 'cobarde' })
    expect(ex[0].tacticaClave).toBe('cobarde')
    expect(expandirGrupo([{ monstruo: goblin, cantidad: 2 }])[0].tactica).toBeUndefined()
  })
  it('los cobardes huyen antes y los valientes nunca', () => {
    const base = (t) => simularMuchos([...grupoPj(4), ...expandirGrupo([{ monstruo: { ...goblin, pg: 8 }, cantidad: 6 }], { goblin: t })], { n: 300, semilla: 2 })
    expect(base('cobarde').huidaMonstruos).toBeGreaterThan(base('rodear').huidaMonstruos)
    expect(base('valiente').huidaMonstruos).toBe(0)
  })
  it('el jefe espera atrás con mapa', () => {
    const mapa = { cols: 8, rows: 3, terreno: Array.from({ length: 3 }, () => Array(8).fill('l')), posiciones: { F: { x: 0, y: 1 }, 'Goblin 1': { x: 2, y: 0 }, 'Goblin 2': { x: 2, y: 1 }, 'Goblin 3': { x: 2, y: 2 } } }
    const cs = [combatienteDePj(pj({ nombre: 'F', pv: 60, pvMax: 60 })), ...expandirGrupo([{ monstruo: { ...goblin, pg: 30, ca: 12 }, cantidad: 3 }], { goblin: 'jefe' })]
    const r = simularConRegistro(cs, { mapa, moral: false }, 4)
    expect(r.registro.some((e) => /espera atrás/.test(e.texto))).toBe(true)
  })
  it('las estrategias de PJ cambian el resultado y la serie de PG baja', () => {
    const mago = (extra) => combatienteDePj(pj({ nombre: 'Mg', clase: 'Mago', pv: 8, pvMax: 8, ataques: 'Daga +0 (1d4)', conjuros: 'Bola de Fuego', mods: { F: '+0', D: '+0', C: '+0', I: '+9', S: '+0', Ca: '+0' }, ...extra }), spells)
    const mons = [{ monstruo: { ...goblin, pg: 6 }, cantidad: 6 }]
    const a = simularMuchos([mago(), ...grupoPj(2), ...expandirGrupo(mons)], { n: 300, semilla: 3, estrategiaPj: ESTRATEGIAS_PJ.base })
    const b = simularMuchos([mago(), ...grupoPj(2), ...expandirGrupo(mons)], { n: 300, semilla: 3, estrategiaPj: ESTRATEGIAS_PJ.ahorrar })
    expect(a.recursos.conjurosLanzados).toBeGreaterThan(b.recursos.conjurosLanzados)
    expect(a.serie[0]).toEqual({ pj: 1, mon: 1 })
    expect(a.serie.at(-1).mon).toBeLessThan(0.5)
  })
  it('el generador reconoce criaturas del Bestiario en el entorno y equilibra', () => {
    const entradas = entradasDeEntorno('Cripta', monsters)
    expect(entradas.length).toBeGreaterThan(2)
    const e = entradasDeEntorno('Ártico', monsters).find((x) => /bandidos/.test(x.texto))
    expect(e?.unidades.map((u) => u.monstruo.nombre)).toContain('Bandido')
    const r = generarEncuentro(grupoPj(4), 'Bosque', monsters, { n: 100, semilla: 5 }, mulberry32(9))
    expect(r).not.toBeNull()
    expect(r.grupo.length).toBeGreaterThan(0)
    expect(['facil', 'justo', 'duro', 'mortal']).toContain(r.resumen.dificultad)
  })
})

describe('ejecución en segundo plano (modo sin Worker)', () => {
  it('la tabla da el mismo resultado que simularMuchos y reporta progreso', async () => {
    const { ejecutar } = await import('./combatRunner')
    const cs = [combatienteDePj(pj()), ...expandirGrupo([{ monstruo: goblin, cantidad: 3 }])]
    const avances = []
    const r = await ejecutar('simularMuchos', { combatientes: cs, opts: { n: 600, semilla: 5 } }, (p) => avances.push(p))
    expect(r.n).toBe(600)
    expect(avances.at(-1)).toBe(1)
    expect(avances.length).toBeGreaterThan(1)
    expect(r.victoria).toBeCloseTo(simularMuchos(cs, { n: 600, semilla: 5 }).victoria, 10)
  })
  it('compara estrategias de los PJ', async () => {
    const { ejecutar } = await import('./combatRunner')
    const cs = [combatienteDePj(pj()), ...expandirGrupo([{ monstruo: goblin, cantidad: 3 }])]
    const lista = await ejecutar('compararEstrategias', { combatientes: cs, opts: { n: 100, semilla: 2 } })
    expect(lista.map((x) => x.clave)).toContain('ahorrar')
    expect(lista.every((x) => x.resumen.n === 100)).toBe(true)
  })
})

describe('sesión continua con y sin descanso', () => {
  const g4 = () => Array.from({ length: 4 }, (_, i) => combatienteDePj(pj({ nombre: `S${i + 1}`, pv: 12, pvMax: 12 })))
  const sesion = () => Array.from({ length: 5 }, () => ({ grupo: [{ monstruo: { ...goblin, pg: 9, ca: 12 }, cantidad: 4 }], minutos: 10 }))
  it('las políticas de descanso deciden dónde se descansa', () => {
    expect(descansaTras('sin', 0, {}, [])).toBe(false)
    expect(descansaTras('siempre', 0, {}, [])).toBe(true)
    expect(descansaTras([1, 3], 1, {}, [])).toBe(true)
    expect(descansaTras([1, 3], 2, {}, [])).toBe(false)
    expect(descansaTras('plan', 0, { descansoDespues: true }, [])).toBe(true)
    const herido = [{ pg: 3, pgMax: 12, conjuros: [] }]
    const sano = [{ pg: 12, pgMax: 12, conjuros: [] }]
    expect(descansaTras('auto', 0, {}, herido)).toBe(true)
    expect(descansaTras('auto', 0, {}, sano)).toBe(false)
  })
  it('mide encuentros superados, rondas, horas y dónde cae el grupo', () => {
    const r = simularCampana(g4(), sesion(), { n: 200, semilla: 5, descanso: 'sin' })
    expect(r.superadosProm).toBeGreaterThan(0)
    expect(r.superadosProm).toBeLessThanOrEqual(5)
    expect(r.rondasProm).toBeGreaterThan(0)
    expect(r.caida).toHaveLength(6)
    expect(r.caida.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5)
    expect(r.caida[5]).toBeCloseTo(r.completas, 5)
    expect(r.recursos.descansos).toBe(0)
    expect(r.porEncuentro[0].pgAlLlegar).toBeCloseTo(1, 5)
  })
  it('descansar siempre aguanta al menos tanto como no descansar y cuenta las horas', () => {
    const sin = simularCampana(g4(), sesion(), { n: 300, semilla: 5, descanso: 'sin' })
    const con = simularCampana(g4(), sesion(), { n: 300, semilla: 5, descanso: 'siempre' })
    expect(con.superadosProm).toBeGreaterThanOrEqual(sin.superadosProm)
    expect(con.recursos.descansos).toBeGreaterThan(0)
    expect(con.horasProm).toBeGreaterThan(sin.horasProm)
    expect(con.recursos.raciones).toBeGreaterThan(0)
  })
  it('compara políticas y propone el mejor lugar para un único descanso', () => {
    const r = compararSesion(g4(), sesion(), { n: 150, semilla: 7 })
    expect(r.politicas.map((p) => p.clave)).toEqual(['sin', 'auto', 'siempre'])
    expect(r.unSolo).toHaveLength(4)
    expect(r.mejorUno.despuesDe).toBeGreaterThanOrEqual(0)
    expect(r.mejorUno.despuesDe).toBeLessThan(4)
  })
})

describe('datos para los gráficos', () => {
  const g = () => Array.from({ length: 3 }, (_, i) => combatienteDePj(pj({ nombre: `V${i + 1}`, pv: 12, pvMax: 12 })))
  it('agrupa las rondas en un histograma', () => {
    const h = histograma([1, 2, 2, 3, 30], 5)
    expect(h).toEqual([0, 1, 2, 1, 0, 1])
  })
  it('el resumen trae histograma y daño por zona con mapa', () => {
    const mapa = aMapaMotor(mapaDePlantilla('abierto'), [...g().map((p) => ({ nombre: p.nombre, bando: 'pj' })), { nombre: 'Goblin 1', bando: 'monstruo' }, { nombre: 'Goblin 2', bando: 'monstruo' }])
    const r = simularMuchos([...g(), ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])], { n: 100, semilla: 3, mapa })
    expect(r.histRondas.reduce((a, b) => a + b, 0)).toBe(100)
    const total = Object.values(r.calor).reduce((a, [x, y]) => a + x + y, 0)
    expect(total).toBeGreaterThan(0)
    expect(Object.keys(r.calor).every((k) => /^\d+,\d+$/.test(k))).toBe(true)
  })
  it('sin mapa no hay mapa de calor', () => {
    const r = simularMuchos([...g(), ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])], { n: 50, semilla: 3 })
    expect(Object.keys(r.calor)).toHaveLength(0)
  })
  it('el registro marca ataques y daños para animarlos', () => {
    const r = simularConRegistro([...g(), ...expandirGrupo([{ monstruo: goblin, cantidad: 2 }])], {}, 4)
    const ev = r.registro.filter((e) => e.evento)
    expect(ev.some((e) => e.evento === 'ataque')).toBe(true)
    expect(ev.some((e) => e.evento === 'dano' && e.dano > 0)).toBe(true)
  })
  it('la sesión de muestra con mapa guarda el registro y las fichas de cada combate', () => {
    const fichas = (grupo) => [...g().map((p) => ({ nombre: p.nombre, bando: 'pj' })), ...Array.from({ length: 2 }, (_, i) => ({ nombre: `Goblin ${i + 1}`, bando: 'monstruo' }))]
    const mapa = aMapaMotor(mapaDePlantilla('pilares'), fichas())
    const sesion = Array.from({ length: 2 }, () => ({ grupo: [{ monstruo: { ...goblin, pg: 9, ca: 12 }, cantidad: 2 }], minutos: 10, mapa }))
    const r = simularSesionMuestra(g(), sesion, { semilla: 4, descanso: 'siempre' })
    const combates = r.pasos.filter((p) => p.tipo === 'combate')
    expect(combates).toHaveLength(2)
    combates.forEach((c) => {
      expect(c.conMapa).toBe(true)
      expect(c.registro.length).toBeGreaterThan(2)
      expect(c.registro.some((e) => e.estado?.length)).toBe(true)
      expect(c.fichas.filter((f) => f.bando === 'pj').length).toBeGreaterThan(0)
    })
    expect(r.pasos[0].registro).toBeUndefined()
  })
  it('la sesión de muestra deja una foto tras cada encuentro y descanso', () => {
    const sesion = Array.from({ length: 4 }, () => ({ grupo: [{ monstruo: { ...goblin, pg: 9, ca: 12 }, cantidad: 3 }], minutos: 20 }))
    const r = simularSesionMuestra(g(), sesion, { semilla: 2, descanso: 'siempre' })
    expect(r.pasos[0].tipo).toBe('inicio')
    expect(r.pasos.some((p) => p.tipo === 'descanso')).toBe(true)
    const ult = r.pasos[r.pasos.length - 1]
    expect(ult.antorchasGastadas).toBeGreaterThan(0)
    expect(ult.pjs).toHaveLength(3)
    expect(ult.antorchaRestante).toBeLessThanOrEqual(60)
    expect(ult.horas).toBeGreaterThan(0)
  })
})

describe('efectos de la animación', () => {
  it('traduce los eventos del registro a efectos sobre el objetivo', () => {
    expect(efectoDe({ evento: 'ataque', a: 'X', impacta: false }, 1).texto).toBe('Falla')
    expect(efectoDe({ evento: 'ataque', a: 'X', impacta: true, critico: true }, 1).texto).toBe('¡CRÍTICO!')
    expect(efectoDe({ evento: 'dano', a: 'X', dano: 7 }, 2).texto).toBe('−7')
    expect(efectoDe({ evento: 'cura', a: 'X', cura: 3 }, 3).tipo).toBe('cura')
    expect(efectoDe({ evento: 'muerte', a: 'X' }, 4).texto).toBe('✝')
    expect(efectoDe({ texto: 'algo' }, 5)).toBe(null)
  })
})
