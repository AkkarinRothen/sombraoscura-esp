import { describe, expect, it } from 'vitest'
import { coberturaBestiario, simularCampana, simularSesionMuestra, combatienteDeMonstruo, combatienteDePj, expandirGrupo, leerConjuroMonstruo, mulberry32, simularCombate, simularConRegistro, simularMuchos } from './combatSim'
import { aMapaMotor, mapaDePlantilla } from './combatMapData'
import { objetosDeEquipo } from './combatObjetos'
import monsters from './monsters.json'
import spells from './spells.json'
import treasures from './treasures.json'

const pj = (extra = {}) => ({
  nombre: 'Aria', clase: 'Guerrero', nivel: '3', pv: 20, pvMax: 20, ca: 14,
  mods: { F: '+2', D: '+1', C: '+1', I: '+0', S: '+0', Ca: '+0' },
  ataques: 'Espada larga +3 (1d8)', conjuros: '', equipo: '', ...extra,
})
const mon = (nombre) => monsters.find((m) => m.nombre === nombre)
const objetos = treasures.magic
const registroDe = (cs, opts = {}, semilla = 1) => simularConRegistro(cs, opts, semilla)

describe('poderes de monstruos del Bestiario', () => {
  it('un ataque de «1 + veneno» hace 1 de daño (antes no hacía nada)', () => {
    const c = combatienteDeMonstruo(mon('Araña'))
    expect(c.ataques[0].dado).toBe('1')
    expect(c.veneno?.tipo).toBe('dano')
    expect(c.noSimulado.join()).not.toMatch(/sin ataques simulables/)
  })
  it('lee los conjuros de monstruos con números explícitos', () => {
    expect(leerConjuroMonstruo('Rayo Mágico (Conjuro INT). CD 11. 1d4 de daño a un objetivo hasta lejos.')).toMatchObject({ tipo: 'dano', dado: '1d4', cd: 11, alcance: 'Lejos', area: false })
    expect(leerConjuroMonstruo('Explosión flamígera (conjuro INT). CD 14. 4d6 de daño a todos los que se encuentren en un área de tamaño “cerca”, hasta rango lejos.')).toMatchObject({ tipo: 'dano', area: true })
    expect(leerConjuroMonstruo('Toque Sanador (Conjuro SAB). CD 11. Cura a una criatura hasta cerca 1d4 PG.')).toMatchObject({ tipo: 'cura', dado: '1d4' })
    expect(leerConjuroMonstruo('Rayo mortal (conjuro INT). CD 15. Un objetivo de NV 9 o menor a rango cerca, CD 15 CON o 0 PG.')).toMatchObject({ tipo: 'mata-salva', hastaNv: 9, cdSalva: 15 })
    expect(leerConjuroMonstruo('Flotar (conjuro INT). CD 11. Vuela.')).toBe(null)
  })
  it('un lanzador puro (sin ataques) hace daño con sus conjuros', () => {
    const mago = combatienteDeMonstruo(mon('Mago'))
    expect(mago.ataques).toHaveLength(0)
    expect(mago.lanzaN).toBeGreaterThan(0)
    const r = registroDe([combatienteDePj(pj()), mago], {}, 3)
    expect(r.registro.some((e) => e.evento === 'conjuro' && e.de === 'Mago')).toBe(true)
    expect(r.registro.some((e) => /Mago →/.test(e.texto) || /recibe \d+ de daño/.test(e.texto))).toBe(true)
  })
  it('la inmunidad al fuego anula la bola de fuego', () => {
    const azer = combatienteDeMonstruo(mon('Azer'))
    expect(azer.inmune).toContain('fuego')
    const mago = combatienteDePj(pj({ nombre: 'Mira', clase: 'Mago', ataques: 'Daga +0 (1d4)', conjuros: 'Bola de fuego', mods: { F: '0', D: '0', C: '0', I: '+4', S: '0', Ca: '0' } }), spells)
    const r = simularConRegistro([mago, azer], { semilla: 1 }, 5)
    const lanza = r.registro.some((e) => e.evento === 'conjuro' && e.conjuro === 'Bola de fuego')
    if (lanza) expect(r.registro.some((e) => /inmune al daño de fuego/.test(e.texto))).toBe(true)
  })
  it('la carga necesita mapa y multiplica el daño', () => {
    const mino = combatienteDeMonstruo(mon('Minotauro'))
    expect(mino.carga.mult).toBe(2)
    const cs = [combatienteDePj(pj({ pv: 60, pvMax: 60, ataques: 'Arco largo +2 (1d6)' })), mino]
    const mapa = { cols: 8, rows: 1, terreno: [Array(8).fill('l')], pos: { Aria: { x: 0, y: 0 }, Minotauro: { x: 2, y: 0 } } }
    const r = simularConRegistro(cs, { mapa: aMapaMotor(mapa, cs.map((c) => ({ nombre: c.nombre, bando: c.bando }))) }, 2)
    expect(r.registro.some((e) => /carga contra Aria/.test(e.texto))).toBe(true)
  })
  it('el agarre deja al PJ sujeto y su turno se va en liberarse', () => {
    const pulpo = combatienteDeMonstruo(mon('Pulpo Gigante'))
    expect(pulpo.agarre).toMatchObject({ cd: 15, auto: true })
    const debil = combatienteDePj(pj({ mods: { F: '-4', D: '0', C: '0', I: '0', S: '0', Ca: '0' }, pv: 40, pvMax: 40 }))
    const r = registroDe([debil, pulpo], {}, 4)
    expect(r.registro.some((e) => /queda agarrado por Pulpo Gigante/.test(e.texto))).toBe(true)
    expect(r.registro.some((e) => /intenta liberarse de Pulpo Gigante/.test(e.texto))).toBe(true)
    expect(r.registro.some((e) => /impacta \(agarrado\)/.test(e.texto))).toBe(true)
  })
  it('el veneno de sueño saca del combate a quien falla', () => {
    const drow = combatienteDeMonstruo(mon('Drow'))
    expect(drow.veneno).toMatchObject({ tipo: 'paralisis', horas: true })
  })
})

describe('objetos mágicos de la ficha', () => {
  const base = (equipo, extra = {}) => combatienteDePj(pj({ equipo, ...extra }), spells, objetos)
  it('reconoce los objetos nombrados en el equipo', () => {
    expect(objetosDeEquipo('Espada de los Ancestros, 3 antorchas, Brazales de Defensa', objetos).map((o) => o.id)).toEqual(['espada-de-los-ancestros', 'brazales-de-defensa'])
  })
  it('un arma +2 suma al ataque y al daño y cuenta como mágica', () => {
    const c = base('Espada de los Ancestros')
    expect(c.ataques[0].mod).toBe(5)
    expect(c.ataques[0].dado).toBe('1d8+2')
    expect(c.ataques[0].magica).toBe(true)
  })
  it('sin catálogo no cambia nada', () => {
    const c = combatienteDePj(pj({ equipo: 'Espada de los Ancestros' }), spells)
    expect(c.ataques[0].mod).toBe(3)
  })
  it('suma la CA de armaduras y accesorios', () => {
    expect(base('Brazales de Defensa').ca).toBe(15)
    expect(base('Armadura de Santa Terragnis').ca).toBe(17)
  })
  it('los amuletos que fijan una característica en 18 suben el modificador', () => {
    const c = base('Amuleto de Vitalidad')
    expect(c.modC).toBe(4)
  })
  it('el anillo de bola de fuego da un conjuro de un solo uso que no falla', () => {
    const c = base('Anillo de Bola de Fuego')
    const bola = c.conjuros.find((s) => s.id === 'bola-de-fuego')
    expect(bola).toMatchObject({ auto: true, unaVez: true, area: true })
    const r = registroDe([c, ...expandirGrupo([{ monstruo: { id: 'g', nombre: 'Goblin', pg: 30, ca: 11, nv: 1, stats: 'CA 11, PG 30, ATQ 1 daga +1 (1d4), MV cerca, F 0, D 0, C 0, I 0, S 0, Ca 0, AL C, NV 1', rasgos: [] }, cantidad: 3 }])], {}, 3)
    expect(r.registro.filter((e) => e.evento === 'conjuro' && e.conjuro === 'Bola de fuego (anillo)').length).toBe(1)
  })
  it('avisa de lo que no simula', () => {
    const c = base('Anillo de Invisibilidad')
    expect(c.noSimulado.join()).toMatch(/Anillo de Invisibilidad/)
  })
})

describe('conjuros nuevos', () => {
  const sacerdote = (cj) => combatienteDePj(pj({ nombre: 'Fray', clase: 'Sacerdote', nivel: '3', ataques: 'Maza +2 (1d6)', conjuros: cj, mods: { F: '+1', D: '0', C: '+1', I: '0', S: '+4', Ca: '0' } }), spells)
  const mago = (cj) => combatienteDePj(pj({ nombre: 'Mira', clase: 'Mago', nivel: '5', ataques: 'Daga +0 (1d4)', conjuros: cj, mods: { F: '0', D: '+1', C: '+1', I: '+4', S: '0', Ca: '0' } }), spells)
  const troll = { id: 't', nombre: 'Troll', pg: 40, ca: 12, nv: 5, stats: 'CA 12, PG 40, ATQ 2 garras +4 (1d8), MV cerca, F +3, D 0, C +3, I -2, S 0, Ca -2, AL C, NV 5', rasgos: [] }
  it('lee Arma sagrada, Flecha ácida e Inmovilizar monstruo', () => {
    expect(sacerdote('Arma sagrada').conjuros[0]).toMatchObject({ tipo: 'buff-arma', atq: 1, dano: 1 })
    expect(mago('Flecha ácida').conjuros[0]).toMatchObject({ tipo: 'concentra-dano', dado: '1d6' })
    expect(mago('Inmovilizar monstruo').conjuros[0]).toMatchObject({ tipo: 'concentra-para' })
  })
  it('Arma sagrada mejora los ataques del lanzador unas rondas', () => {
    const r = registroDe([sacerdote('Arma sagrada'), ...expandirGrupo([{ monstruo: troll, cantidad: 1 }])], {}, 6)
    expect(r.registro.some((e) => e.evento === 'conjuro' && /arma sagrada/i.test(e.conjuro))).toBe(true)
  })
  it('la concentración se repite cada turno y la flecha ácida hiere cada ronda', () => {
    let visto = false
    for (let s = 1; s <= 12 && !visto; s++) {
      const r = registroDe([mago('Flecha ácida'), combatienteDePj(pj({ pv: 40, pvMax: 40 })), ...expandirGrupo([{ monstruo: troll, cantidad: 1 }])], {}, s)
      visto = r.registro.some((e) => /mantiene la concentración de Flecha Ácida/i.test(e.texto)) && r.registro.some((e) => /Troll recibe \d+ de daño/.test(e.texto))
    }
    expect(visto).toBe(true)
  })
  it('Inmovilizar monstruo deja al objetivo sin turnos mientras dure', () => {
    let visto = false
    for (let s = 1; s <= 15 && !visto; s++) {
      const r = registroDe([mago('Inmovilizar monstruo'), combatienteDePj(pj({ pv: 40, pvMax: 40 })), ...expandirGrupo([{ monstruo: troll, cantidad: 1 }])], {}, s)
      visto = r.registro.some((e) => /queda inmovilizado mientras Mira se concentre/.test(e.texto))
    }
    expect(visto).toBe(true)
  })
})

describe('peligros', () => {
  const trol = { id: 't', nombre: 'Troll', pg: 40, ca: 12, nv: 5, stats: 'CA 12, PG 40, ATQ 2 garras +4 (1d8), MV cerca, F +3, D 0, C +3, I -2, S 0, Ca -2, AL C, NV 5', rasgos: [] }
  const grupo = () => [combatienteDePj(pj({ pv: 40, pvMax: 40 })), ...expandirGrupo([{ monstruo: trol, cantidad: 1 }])]
  it('la caída hace 1d6 por cada 3 metros a los PJ', () => {
    const r = registroDe(grupo(), { peligros: [{ tipo: 'caida', metros: 9, quien: 'pj' }] }, 2)
    expect(r.registro.some((e) => /Peligro: caída de 9 m \(3d6/.test(e.texto))).toBe(true)
    expect(r.registro.some((e) => e.evento === 'dano' && e.a === 'Aria' && e.ronda === 1)).toBe(true)
  })
  it('la trampa pide salvación y aplica su efecto', () => {
    const r = registroDe(grupo(), { peligros: [{ tipo: 'trampa', nombre: 'Dardos', cd: 30, salva: 'D', efecto: 'dano', dano: '2d6', quien: 'pj' }] }, 2)
    expect(r.registro.some((e) => /Peligro: Dardos/.test(e.texto))).toBe(true)
    expect(r.registro.some((e) => /sufre el efecto/.test(e.texto))).toBe(true)
  })
  it('sin luz los PJ atacan con desventaja', () => {
    const r = registroDe(grupo(), { peligros: [{ tipo: 'oscuridad', desde: 1 }] }, 2)
    expect(r.registro.some((e) => /Aria ataca a Troll.*desventaja, oscuridad/.test(e.texto))).toBe(true)
  })
  it('la oscuridad empeora el resultado', () => {
    const a = simularMuchos(grupo(), { n: 300, semilla: 4 })
    const b = simularMuchos(grupo(), { n: 300, semilla: 4, peligros: [{ tipo: 'oscuridad', desde: 1 }] })
    expect(b.victoria).toBeLessThanOrEqual(a.victoria)
  })
})

describe('moral: huir o rendirse', () => {
  const g = { id: 'g', nombre: 'Goblin', pg: 3, ca: 9, nv: 1, stats: 'CA 9, PG 3, ATQ 1 daga +0 (1d4), MV cerca, F 0, D 0, C 0, I 0, S -4, Ca 0, AL C, NV 1', rasgos: [] }
  const cs = () => [combatienteDePj(pj({ pv: 40, pvMax: 40, ataques: 'Espada +6 (2d8)' })), ...expandirGrupo([{ monstruo: g, cantidad: 4 }])]
  it('por defecto huyen (Reglas) y no se cuentan rendiciones', () => {
    const r = simularMuchos(cs(), { n: 300, semilla: 8 })
    expect(r.huidaMonstruos).toBeGreaterThan(0)
    expect(r.rendicionMonstruos).toBe(0)
  })
  it('con «rendirse» se cuentan aparte, con los mismos resultados del combate', () => {
    const huir = simularMuchos(cs(), { n: 300, semilla: 8 })
    const rinde = simularMuchos(cs(), { n: 300, semilla: 8, moralModo: 'rendirse' })
    expect(rinde.rendicionMonstruos).toBeGreaterThan(0)
    expect(rinde.huidaMonstruos).toBeCloseTo(huir.huidaMonstruos, 5)
    expect(rinde.victoria).toBeCloseTo(huir.victoria, 5)
  })
})

describe('todo el Bestiario sigue siendo simulable', () => {
  it('cada monstruo pelea contra un PJ sin romper el motor', () => {
    const rng = mulberry32(11)
    for (const m of monsters) {
      const c = combatienteDeMonstruo(m)
      const r = simularCombate([combatienteDePj(pj({ pv: 30, pvMax: 30 })), c], { registro: [] }, rng)
      expect(['pj', 'monstruo', 'tablas']).toContain(r.ganador)
    }
  })
})

describe('aventura: tesoro y sesiones', () => {
  const g = { id: 'g', nombre: 'Goblin', pg: 3, ca: 9, nv: 1, stats: 'CA 9, PG 3, ATQ 1 daga +0 (1d4), MV cerca, F 0, D 0, C 0, I 0, S -4, Ca 0, AL C, NV 1', rasgos: [] }
  const pjs = () => [combatienteDePj(pj({ pv: 40, pvMax: 40 })), combatienteDePj(pj({ nombre: 'Bruno', pv: 40, pvMax: 40 }))]
  const aventura = (tesoro) => Array.from({ length: 4 }, () => ({ grupo: [{ monstruo: g, cantidad: 2 }], minutos: 15, tesoro }))
  it('sin tesoro configurado no hay oro; con tesoro sí, y los errantes dan menos', () => {
    const sin = simularCampana(pjs(), aventura(null), { n: 200, semilla: 3 })
    const guarida = simularCampana(pjs(), aventura({ tiradas: 2, prob: 1 }), { n: 200, semilla: 3 })
    const errante = simularCampana(pjs(), aventura({ tiradas: 2, prob: 0.5 }), { n: 200, semilla: 3 })
    expect(sin.oro.prom).toBe(0)
    expect(guarida.oro.prom).toBeGreaterThan(0)
    expect(errante.oro.prom).toBeLessThan(guarida.oro.prom)
    expect(guarida.oro.p90).toBeGreaterThanOrEqual(guarida.oro.p10)
  })
  it('estima cuántas sesiones rinde según los minutos reales', () => {
    const r = simularCampana(pjs(), aventura(null), { n: 100, semilla: 2, minPorRonda: 3, minSesion: 60 })
    expect(r.sesiones.minutosReales).toBeGreaterThanOrEqual(60) // 4 × 15 min de exploración
    expect(r.sesiones.prom).toBeCloseTo(r.sesiones.minutosReales / 60, 5)
    const larga = simularCampana(pjs(), aventura(null), { n: 100, semilla: 2, minPorRonda: 3, minSesion: 240 })
    expect(larga.sesiones.prom).toBeLessThan(r.sesiones.prom)
  })
  it('la sesión de muestra acumula el tesoro hallado', () => {
    const r = simularSesionMuestra(pjs(), aventura({ tiradas: 3, prob: 1 }), { semilla: 5, descanso: 'siempre' })
    const combates = r.pasos.filter((p) => p.tipo === 'combate')
    expect(combates.at(-1).oro).toBeGreaterThan(0)
  })
})

describe('cobertura del Bestiario', () => {
  it('lista lo que falta y cuenta los monstruos completos', () => {
    const c = coberturaBestiario(monsters, spells)
    expect(c.total).toBe(monsters.length)
    expect(c.completos).toBeGreaterThan(0)
    expect(c.pendientes.length).toBeGreaterThan(0)
    expect(c.conjuros.simulados).toContain('Arma Sagrada')
    expect(c.conjuros.simulados.length + c.conjuros.sinSimular.length).toBe(spells.length)
  })
})
