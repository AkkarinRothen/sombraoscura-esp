// Motor del simulador de combate (Monte Carlo). Puro: sin React ni localStorage, con RNG inyectable para tests.
//
// Reglas de Shadowdark que SÍ se aplican (según el reglamento del sitio):
//  - Ataque: d20 + modificador ≥ CA. 20 natural siempre impacta y dobla los dados de daño; 1 natural siempre falla.
//  - Iniciativa: cada PJ tira d20 + DES; el MJ tira una sola vez por todos los monstruos. Empate: primero los PJ.
//  - A 0 PG un PJ cae moribundo: 1d4 rondas para morir (se asume que nadie lo estabiliza durante el combate;
//    si el combate termina antes de que acabe el contador, sobrevive). Un monstruo a 0 PG muere.
//  - Moral (opcional): tirada de SAB CD 15 del monstruo al caer el primer aliado, al caer la mitad del grupo
//    (o al quedar a la mitad de PG si está solo). Si falla, todos los que quedan huyen.
//  - Conjuros: tirada d20 + atributo ≥ 10 + círculo. Si falla (o sale 1) el conjuro se pierde hasta descansar.
//
// APROXIMACIONES (se muestran en la interfaz): sin mapa ni distancias (no hay «más cercano»: se elige al azar o al
// más débil), sin habilidades de clase (puñalada, maestría de armas, etc.), sin estados, sin efectos especiales de monstruos,
// sin curación externa, pifias de conjuro no resueltas, conjuros de área golpean a un máximo de AREA_MAX enemigos.
import { parseAttackEntry, rollDiceExpr } from './dice'
import { isSpellTrait } from './trackerStrips'
import { parseMonsterStats } from './monsterCards'

export const SEGUNDOS_POR_RONDA = 6 // Shadowdark: una ronda dura unos 6 segundos
export const MINUTOS_ANTORCHA = 60 // una antorcha dura 60 minutos de tiempo real
export const AREA_MAX = 3
export const MAX_RONDAS = 40
export const CD_MORAL = 15

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const d = (rng, n) => 1 + Math.floor(rng() * n)
const entero = (v, fb = 0) => {
  const n = parseInt(String(v ?? '').replace(/^\+-/, '-').replace(/^−/, '-'), 10)
  return Number.isNaN(n) ? fb : n
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const RANGED = /arco|ballesta|honda|dardo|jabalina|cerbatana|lanzar|disparo|piedra|arrojad/i

// Promedio aproximado de una expresión de dados (para elegir el mejor ataque).
export function promedioDado(expr) {
  const m = String(expr || '').replace(/\s+/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i)
  if (!m) {
    const n = entero(expr, 0)
    return n
  }
  return (parseInt(m[1] || '1', 10) * (parseInt(m[2], 10) + 1)) / 2 + (m[3] ? parseInt(m[3], 10) : 0)
}

// ---------------------------------------------------------------- conversión de datos a combatientes

// Ataques del bestiario: «3 zarcillos (cerca) +8 (2d8) y 1 disolución» / «… o 1 aliento de relámpagos».
// «o» = alternativas (se usa la primera simulable), «y» = ataques que se hacen todos en el turno.
export function parseAtaquesMonstruo(atq) {
  const noSimulado = []
  const alternativas = String(atq || '').split(/\s+o\s+(?=\d)/i).map((s) => s.trim()).filter(Boolean)
  let elegida = null
  alternativas.forEach((alt) => {
    const partes = alt.split(/\s+y\s+(?=\d)/i)
    const lista = []
    const extras = []
    partes.forEach((p) => {
      const mm = p.match(/([+-]\d+)\s*\(([^)]*)\)/)
      if (!mm) { extras.push(p.trim()); return }
      const pre = p.slice(0, mm.index)
      const n = Math.max(1, entero(pre.match(/^\s*(\d+)/)?.[1], 1))
      const nombre = pre.replace(/^\s*\d+\s*/, '').replace(/\([^)]*\)/g, '').trim() || 'ataque'
      const dado = mm[2].match(/\d*d\d+(?:\s*[+-]\s*\d+)?/i)?.[0]?.replace(/\s+/g, '')
      const flat = !dado && mm[2].match(/^\s*(\d+)\s*$/)?.[1]
      const dmg = dado || flat
      if (!dmg) { extras.push(p.trim()); return }
      const resto = mm[2].replace(dado || '', '').replace(/[+\s]+/g, ' ').trim()
      if (resto && dado) extras.push(`efecto de «${nombre}»: ${resto}`)
      lista.push({ nombre, n, mod: entero(mm[1]), dado: dmg, rango: RANGED.test(nombre) || /lejos/i.test(pre) })
    })
    if (!elegida && lista.length) elegida = { lista, extras }
    else if (!lista.length) noSimulado.push(alt)
    else noSimulado.push(`alternativa no usada: ${alt}`)
  })
  if (elegida) elegida.extras.forEach((e) => noSimulado.push(e))
  return { ataques: elegida ? elegida.lista : [], noSimulado }
}

const SIN_MORAL = /sin moral|nunca (huye|se rinde)|no (hace|tira|realiza)[^.]*moral|fan[aá]tic|sin miedo|inmune[^.]*miedo/i

export function combatienteDeMonstruo(m, nombre) {
  const st = parseMonsterStats(m)
  const { ataques, noSimulado } = parseAtaquesMonstruo(st.atq)
  const rasgos = Array.isArray(m.rasgos) ? m.rasgos : []
  rasgos.filter(isSpellTrait).forEach((r) => noSimulado.push(`conjuro/poder: ${String(r).split('.')[0]}`))
  const otros = rasgos.filter((r) => !isSpellTrait(r))
  if (otros.length) noSimulado.push(`rasgos sin simular: ${otros.map((r) => String(r).split('.')[0]).join(', ')}`)
  if (!ataques.length) noSimulado.push('sin ataques simulables: no hace daño en la simulación')
  const pg = Math.max(1, entero(m.pg, entero(st.pgNum, 1)))
  return {
    id: `${m.id || m.nombre}`,
    nombre: nombre || m.nombre,
    base: m.nombre,
    bando: 'monstruo',
    nv: entero(m.nv, 0),
    pgMax: pg,
    pg,
    ca: entero(st.caText, entero(m.ca, 10)),
    modD: entero(st.mods?.D, 0),
    modS: entero(st.mods?.S, 0),
    sinMoral: otros.some((r) => SIN_MORAL.test(r)),
    ataques,
    noSimulado,
  }
}

// Conjuros que el motor sabe resolver. Los demás se listan como «no simulados». Valores copiados de la descripción del conjuro.
export const CONJUROS_SIM = {
  'proyectil-magico': { tipo: 'dano', dado: '1d4', ventaja: true },
  castigo: { tipo: 'dano', dado: '1d6' },
  'bola-de-fuego': { tipo: 'dano', dado: '4d6', area: true },
  'curar-heridas': { tipo: 'cura', porNivel: true }, // 1 + nivel/2 dados d6
  'curar-en-masa': { tipo: 'cura-masa', dado: '2d6' },
  sanar: { tipo: 'cura-total', unaVez: true },
}
const ATRIBUTO_LANZAR = { mago: 'I', sacerdote: 'S' }

function leerConjuros(texto, claseKey, nivel, mods, spells, noSimulado) {
  const nombres = String(texto || '').split(/\s*[,;·\n]\s*/).map((s) => s.trim()).filter(Boolean)
  const out = []
  nombres.forEach((nm) => {
    const sp = spells.find((s) => norm(s.nombre) === norm(nm))
    if (!sp) { noSimulado.push(`conjuro «${nm}» (no está en el catálogo)`); return }
    const regla = CONJUROS_SIM[sp.id]
    const attr = ATRIBUTO_LANZAR[claseKey]
    const circulo = sp.circulos?.[claseKey]
    if (!regla || !attr || !circulo) { noSimulado.push(`conjuro «${sp.nombre}» (efecto no simulado)`); return }
    out.push({ id: sp.id, nombre: sp.nombre, cd: 10 + circulo, bono: mods[attr] || 0, nivel, ...regla, perdido: false, usado: false })
  })
  return out
}

function contarEquipo(equipo, re) {
  const items = String(equipo || '').split(/\s*[,;·\n]\s*/)
  return items.filter((s) => re.test(s))
}

// ficha: objeto de leerFichasMesa (con pv/pvMax/ca/mods/ataques/conjuros/equipo) o un PJ manual.
export function combatienteDePj(ficha, spells = []) {
  const noSimulado = []
  const mods = { F: entero(ficha.mods?.F), D: entero(ficha.mods?.D), C: entero(ficha.mods?.C), I: entero(ficha.mods?.I), S: entero(ficha.mods?.S), Ca: entero(ficha.mods?.Ca) }
  const entradas = Array.isArray(ficha.ataquesLista)
    ? ficha.ataquesLista
    : String(ficha.ataques || '').split(/\s*[·\n]\s*/).map((s) => parseAttackEntry(s)).filter(Boolean)
  let ataques = entradas
    .filter((a) => a.dados?.length)
    .map((a) => ({ nombre: a.nombre, n: 1, mod: a.atqMod ?? 0, dado: String(a.dados[0]).replace(/\s+/g, ''), rango: RANGED.test(a.nombre) }))
  if (!ataques.length) {
    ataques = [{ nombre: 'Ataque improvisado', n: 1, mod: Math.max(mods.F, mods.D), dado: '1d6', rango: false }]
    noSimulado.push('la ficha no trae ataques: se usó un ataque genérico (1d6, mejor de F/D)')
  }
  const pgMax = Math.max(1, entero(ficha.pvMax, entero(ficha.pg, 1)))
  const pg = Math.max(1, Math.min(pgMax, entero(ficha.pv, pgMax)))
  const claseKey = norm(ficha.clase).replace(/[^a-z]/g, '')
  const nivel = Math.max(1, entero(ficha.nivel, 1))
  const conjuros = leerConjuros(ficha.conjuros, claseKey, nivel, mods, spells, noSimulado)
  const equipo = String(ficha.equipo || '')
  const pociones = []
  contarEquipo(equipo, /poci[oó]n de (sanaci[oó]n|curaci[oó]n)/i).forEach((it) => {
    const dado = it.match(/(\d*d\d+)/i)?.[1]
    if (dado) pociones.push({ dado })
    else noSimulado.push(`«${it.trim()}» (cantidad de curación desconocida)`)
  })
  const flechas = equipo.match(/flechas?[^\d,;·\n]{0,8}(\d+)/i)?.[1]
  const virotes = equipo.match(/virotes?[^\d,;·\n]{0,8}(\d+)/i)?.[1]
  return {
    id: ficha.nombre,
    nombre: ficha.nombre,
    bando: 'pj',
    clase: ficha.clase || '',
    nivel,
    pgMax,
    pg,
    ca: Math.max(1, entero(ficha.ca, 10)),
    modD: mods.D,
    ataques,
    conjuros,
    pociones,
    municion: { arco: flechas != null ? entero(flechas) : null, ballesta: virotes != null ? entero(virotes) : null },
    noSimulado,
  }
}

// ---------------------------------------------------------------- simulación de un combate

const vivo = (c) => c.pg > 0 && !c.huyo && !c.muerto
const enPie = (c) => vivo(c) && !c.moribundo

function elegirObjetivo(lista, modo, rng) {
  if (!lista.length) return null
  if (modo === 'debil') return lista.reduce((a, b) => (b.pg < a.pg ? b : a))
  return lista[Math.floor(rng() * lista.length)]
}

function tirarAtaque(atq, objetivo, rng) {
  const r = d(rng, 20)
  const impacta = r === 20 || (r !== 1 && r + atq.mod >= objetivo.ca)
  if (!impacta) return 0
  const dmg = rollDiceExpr(atq.dado, r === 20 ? 2 : 1, rng)
  return dmg ? dmg.total : 0
}

function danar(obj, cant, rng) {
  if (cant <= 0 || obj.muerto) return
  obj.pg = Math.max(0, obj.pg - cant)
  if (obj.pg === 0) {
    if (obj.bando === 'pj') {
      if (!obj.moribundo) { obj.moribundo = true; obj.contador = d(rng, 4) }
    } else obj.muerto = true
  }
}

function curar(obj, cant) {
  if (obj.muerto || obj.pg >= obj.pgMax) return
  const estabaCaido = obj.moribundo
  obj.pg = Math.min(obj.pgMax, obj.pg + cant)
  if (estabaCaido && obj.pg > 0) { obj.moribundo = false; obj.contador = 0 }
}

function mejorAtaque(pj) {
  const usables = pj.ataques.filter((a) => {
    if (!a.rango) return true
    const clave = /ballesta/i.test(a.nombre) ? 'ballesta' : 'arco'
    const reserva = pj.municion[clave]
    return reserva == null || reserva > 0
  })
  const pool = usables.length ? usables : pj.ataques.filter((a) => !a.rango)
  if (!pool.length) return null
  return pool.reduce((a, b) => (promedioDado(b.dado) * (1 + b.mod / 20) > promedioDado(a.dado) * (1 + a.mod / 20) ? b : a))
}

export function simularCombate(combatientes, opts = {}, rng = Math.random) {
  const o = { moral: true, objetivoMonstruos: 'azar', objetivoPj: 'debil', ...opts }
  const cs = combatientes.map((c) => ({
    ...c,
    conjuros: (c.conjuros || []).map((s) => ({ ...s, perdido: false, usado: false })),
    pociones: (c.pociones || []).map((p) => ({ ...p })),
    municion: c.municion ? { ...c.municion } : { arco: null, ballesta: null },
    pgInicial: c.pg,
    moribundo: false, contador: 0, muerto: false, huyo: false,
  }))
  const pjs = cs.filter((c) => c.bando === 'pj')
  const mons = cs.filter((c) => c.bando === 'monstruo')
  const res = { flechas: 0, pociones: 0, conjurosLanzados: 0, conjurosPerdidos: 0, pifiasConjuro: 0 }
  if (!pjs.length || !mons.length) return { ganador: pjs.length ? 'pj' : 'monstruo', rondas: 0, pjs: [], monstruosHuyeron: false, recursos: res }

  // Iniciativa
  const iniMon = d(rng, 20) + Math.max(...mons.map((m) => m.modD || 0))
  const orden = [
    ...pjs.map((p) => ({ c: p, v: d(rng, 20) + (p.modD || 0), pri: 1 })),
    ...mons.map((m) => ({ c: m, v: iniMon, pri: 0 })),
  ].sort((a, b) => b.v - a.v || b.pri - a.pri).map((x) => x.c)

  const totalMon = mons.length
  let huboMuerteMon = false
  let mitadMon = false
  let mitadSolo = false
  let monstruosHuyeron = false

  const chequeoMoral = () => {
    if (!o.moral) return
    const activos = mons.filter(vivo)
    if (!activos.length) return
    const lider = activos[0]
    if (lider.sinMoral) return
    const r = d(rng, 20) + (lider.modS || 0)
    if (r < CD_MORAL) { activos.forEach((m) => { m.huyo = true }); monstruosHuyeron = true }
  }
  const revisarMoral = () => {
    const caidos = mons.filter((m) => !vivo(m)).length
    if (totalMon === 1) {
      const m = mons[0]
      if (!mitadSolo && vivo(m) && m.pg <= m.pgMax / 2) { mitadSolo = true; chequeoMoral() }
      return
    }
    if (!huboMuerteMon && caidos >= 1) { huboMuerteMon = true; chequeoMoral() }
    if (!mitadMon && caidos >= totalMon / 2) { mitadMon = true; chequeoMoral() }
  }

  const finalizado = () => !pjs.some(enPie) || !mons.some(vivo)

  let ronda = 0
  while (ronda < MAX_RONDAS && !finalizado()) {
    ronda += 1
    pjs.forEach((p) => {
      if (p.moribundo && !p.muerto) { p.contador -= 1; if (p.contador <= 0) p.muerto = true }
    })
    if (!pjs.some(enPie)) break
    for (const c of orden) {
      if (finalizado()) break
      if (c.bando === 'monstruo') {
        if (!vivo(c)) continue
        for (const a of c.ataques) {
          for (let i = 0; i < a.n; i++) {
            const obj = elegirObjetivo(pjs.filter(enPie), o.objetivoMonstruos, rng)
            if (!obj) break
            danar(obj, tirarAtaque(a, obj, rng), rng)
          }
        }
      } else {
        if (!enPie(c)) continue
        const enemigos = mons.filter(vivo)
        const aliadosHeridos = pjs.filter((p) => !p.muerto && p.pg < p.pgMax)
        // 1) poción si está muy herido
        if (c.pg <= c.pgMax / 3 && c.pociones.length) {
          const p = c.pociones.shift()
          curar(c, rollDiceExpr(p.dado, 1, rng)?.total || 0)
          res.pociones += 1
          continue
        }
        // 2) conjuro útil
        const disponibles = c.conjuros.filter((s) => !s.perdido && !(s.unaVez && s.usado))
        let conj = null
        const sanador = disponibles.find((s) => s.tipo === 'cura-masa' && aliadosHeridos.filter((p) => p.pg <= p.pgMax / 2).length >= 2)
          || disponibles.find((s) => (s.tipo === 'cura' || s.tipo === 'cura-total') && aliadosHeridos.some((p) => p.pg <= p.pgMax / 2))
        if (sanador) conj = sanador
        else {
          const danos = disponibles.filter((s) => s.tipo === 'dano')
          conj = danos.find((s) => s.area && enemigos.length >= 2) || danos.find((s) => !s.area) || danos[0] || null
        }
        if (conj) {
          res.conjurosLanzados += 1
          const r1 = d(rng, 20)
          const r2 = conj.ventaja ? d(rng, 20) : 0
          const r = Math.max(r1, r2)
          const ok = r === 20 || (r !== 1 && r + conj.bono >= conj.cd)
          if (!ok) {
            conj.perdido = true
            res.conjurosPerdidos += 1
            if (r === 1) res.pifiasConjuro += 1
            continue
          }
          conj.usado = true
          if (conj.tipo === 'dano') {
            const dmg = rollDiceExpr(conj.dado, 1, rng)?.total || 0
            const objs = conj.area
              ? [...enemigos].sort((a, b) => a.pg - b.pg).slice(0, AREA_MAX)
              : [elegirObjetivo(enemigos, o.objetivoPj, rng)]
            objs.forEach((m) => danar(m, conj.area ? (rollDiceExpr(conj.dado, 1, rng)?.total || 0) : dmg, rng))
          } else if (conj.tipo === 'cura') {
            const obj = aliadosHeridos.reduce((a, b) => (b.pg / b.pgMax < a.pg / a.pgMax ? b : a))
            curar(obj, rollDiceExpr(`${1 + Math.floor(conj.nivel / 2)}d6`, 1, rng)?.total || 0)
          } else if (conj.tipo === 'cura-masa') {
            aliadosHeridos.forEach((p) => curar(p, rollDiceExpr(conj.dado, 1, rng)?.total || 0))
          } else if (conj.tipo === 'cura-total') {
            const obj = aliadosHeridos.reduce((a, b) => (b.pg / b.pgMax < a.pg / a.pgMax ? b : a))
            curar(obj, obj.pgMax)
          }
          revisarMoral()
          continue
        }
        // 3) ataque con arma
        const atq = mejorAtaque(c)
        const obj = elegirObjetivo(enemigos, o.objetivoPj, rng)
        if (!atq || !obj) continue
        if (atq.rango) {
          const clave = /ballesta/i.test(atq.nombre) ? 'ballesta' : 'arco'
          if (c.municion[clave] != null) c.municion[clave] -= 1
          res.flechas += 1
        }
        danar(obj, tirarAtaque(atq, obj, rng), rng)
      }
      revisarMoral()
    }
  }

  const pjEnPie = pjs.some(enPie)
  const monVivos = mons.some(vivo)
  let ganador = 'tablas'
  if (!monVivos && pjEnPie) ganador = 'pj'
  else if (!pjEnPie) ganador = 'monstruo'
  // Si perdieron los PJ, los moribundos mueren; si ganaron, los moribundos con contador vigente se salvan.
  pjs.forEach((p) => { if (ganador === 'monstruo' && p.moribundo) p.muerto = true })
  return {
    ganador,
    rondas: ronda,
    monstruosHuyeron,
    pjs: pjs.map((p) => ({ nombre: p.nombre, pgPerdidos: p.pgInicial - p.pg, pgMax: p.pgMax, pgInicial: p.pgInicial, murio: p.muerto, cayo: p.moribundo || p.muerto })),
    recursos: res,
  }
}

// ---------------------------------------------------------------- muchas simulaciones y lectura de resultados

export function simularMuchos(combatientes, opts = {}) {
  const { n = 500, semilla = null, ...reglas } = opts
  const rng = semilla == null ? Math.random : mulberry32(semilla)
  const total = Math.max(1, n)
  let victorias = 0, tpk = 0, tablas = 0, huidas = 0, conMuerte = 0, conCaida = 0, rondasSum = 0
  const rondas = []
  const rec = { flechas: 0, pociones: 0, conjurosLanzados: 0, conjurosPerdidos: 0, pifiasConjuro: 0 }
  const porPj = {}
  for (let i = 0; i < total; i++) {
    const r = simularCombate(combatientes, reglas, rng)
    if (r.ganador === 'pj') victorias += 1
    else if (r.ganador === 'monstruo') tpk += 1
    else tablas += 1
    if (r.monstruosHuyeron) huidas += 1
    rondasSum += r.rondas
    rondas.push(r.rondas)
    Object.keys(rec).forEach((k) => { rec[k] += r.recursos[k] })
    if (r.pjs.some((p) => p.murio)) conMuerte += 1
    if (r.pjs.some((p) => p.cayo)) conCaida += 1
    r.pjs.forEach((p) => {
      const a = porPj[p.nombre] || (porPj[p.nombre] = { nombre: p.nombre, pgMax: p.pgMax, pgInicial: p.pgInicial, perdidos: 0, muertes: 0, caidas: 0 })
      a.perdidos += p.pgPerdidos
      if (p.murio) a.muertes += 1
      if (p.cayo) a.caidas += 1
    })
  }
  rondas.sort((a, b) => a - b)
  const prom = rondasSum / total
  const notas = [...new Set(combatientes.flatMap((c) => (c.noSimulado || []).map((t) => `${c.base || c.nombre}: ${t}`)))]
  const resumen = {
    n: total,
    victoria: victorias / total,
    derrota: tpk / total,
    tablas: tablas / total,
    probMuerte: conMuerte / total,
    probCaida: conCaida / total,
    huidaMonstruos: huidas / total,
    rondasProm: prom,
    rondasP90: rondas[Math.min(total - 1, Math.floor(total * 0.9))],
    pjs: Object.values(porPj).map((a) => ({
      nombre: a.nombre,
      pgMax: a.pgMax,
      pgInicial: a.pgInicial,
      pgPerdidosProm: a.perdidos / total,
      pctPerdido: a.perdidos / total / Math.max(1, a.pgInicial),
      probMuerte: a.muertes / total,
      probCaida: a.caidas / total,
    })),
    recursos: Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, v / total])),
    notas,
  }
  resumen.minutos = (prom * SEGUNDOS_POR_RONDA) / 60
  resumen.antorchas = resumen.minutos / MINUTOS_ANTORCHA
  resumen.dificultad = dificultad(resumen)
  return resumen
}

export const NIVELES_DIFICULTAD = ['facil', 'justo', 'duro', 'mortal']
export const ETIQUETA_DIFICULTAD = { facil: 'Fácil', justo: 'Justo', duro: 'Duro', mortal: 'Mortal' }

// Umbrales propios de este simulador (no son una regla de Shadowdark): se pueden ajustar aquí.
export function dificultad(r) {
  if (r.victoria >= 0.95 && r.probMuerte <= 0.05) return 'facil'
  if (r.victoria >= 0.85 && r.probMuerte <= 0.3) return 'justo'
  if (r.victoria >= 0.55) return 'duro'
  return 'mortal'
}

// grupo: [{ monstruo, cantidad }]. Devuelve combatientes de monstruos (una entrada por unidad).
export function expandirGrupo(grupo) {
  return grupo.flatMap(({ monstruo, cantidad }) => {
    const n = Math.max(1, Math.min(30, cantidad || 1))
    return Array.from({ length: n }, (_, i) => combatienteDeMonstruo(monstruo, n > 1 ? `${monstruo.nombre} ${i + 1}` : monstruo.nombre))
  })
}

// Prueba quitar o sumar una unidad de cada tipo de monstruo y mide el resultado real con el motor.
export function sugerirAjustes(pjs, grupo, opts = {}) {
  const base = simularMuchos([...pjs, ...expandirGrupo(grupo)], { ...opts, n: opts.n || 300 })
  const nivel = NIVELES_DIFICULTAD.indexOf(base.dificultad)
  const out = []
  const probar = (idx, delta) => {
    const g = grupo.map((x, i) => (i === idx ? { ...x, cantidad: x.cantidad + delta } : x)).filter((x) => x.cantidad > 0)
    if (!g.length) return
    const r = simularMuchos([...pjs, ...expandirGrupo(g)], { ...opts, n: opts.n || 300 })
    out.push({ delta, nombre: grupo[idx].monstruo.nombre, resumen: r })
  }
  if (nivel >= 2) grupo.forEach((_, i) => probar(i, -1))
  if (nivel <= 1) grupo.forEach((_, i) => probar(i, +1))
  return { base, ajustes: out }
}

// Plan de recursos de una jornada (no es una simulación: usa los promedios medidos).
export function planRecursos({ pjs, combates, minutosExploracion, dias = 1, resumen }) {
  const minCombates = (resumen?.minutos || 0) * combates
  const minutosLuz = minutosExploracion + minCombates
  return {
    minutosLuz,
    antorchas: Math.ceil(minutosLuz / MINUTOS_ANTORCHA),
    raciones: pjs * Math.max(1, dias),
    flechas: Math.ceil((resumen?.recursos?.flechas || 0) * combates),
    pociones: (resumen?.recursos?.pociones || 0) * combates,
    conjurosPerdidos: (resumen?.recursos?.conjurosPerdidos || 0) * combates,
  }
}
