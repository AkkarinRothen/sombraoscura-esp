// Motor del simulador de combate (Monte Carlo). Puro: sin React ni localStorage, con RNG inyectable para tests.
//
// Reglas aplicadas (tomadas de la pestaña Reglas del sitio, «Combate y muerte» y «Magia»):
//  - Ataque: d20 + modificador ≥ CA. 20 natural siempre impacta y dobla los dados de daño (o el efecto numérico de un conjuro); 1 natural falla.
//  - Iniciativa: todos tiran DES; el MJ usa el mayor modificador de DES de los monstruos y tira una vez. Empate: primero los PJ.
//  - Sorpresa (opcional): quien sorprende actúa un turno completo antes de la iniciativa y ataca con ventaja.
//  - 0 PG: el PJ queda moribundo y muere en 1d4 + CON (mín. 1) rondas. En cada turno suyo, 20 natural con 1d20 = se levanta con 1 PG.
//    Un aliado puede estabilizarlo con INT CD 15 (opcional). Curación o poción lo levantan. Un monstruo a 0 PG muere.
//  - Moral (opcional): al caer la mitad de los monstruos (o llegar a la mitad de PG si es uno solo), SAB CD 15 o huyen todos.
//  - Conjuros: d20 + atributo ≥ 10 + círculo. Si falla, no se puede volver a lanzar hasta descansar. Beber una poción no consume la acción.
//  - Talentos de clase que aparecen en la ficha (maestría de armas ★) ya vienen sumados en el ataque; no se vuelven a sumar.
//
// APROXIMACIONES (se muestran en la interfaz): sin mapa ni distancias (no hay «más cercano»: se elige al azar o al más débil),
// sin cobertura, sin habilidades de clase salvo Ataque furtivo del Ladrón (solo en sorpresa), sin estados salvo los listados,
// efectos de monstruos solo los que el motor reconoce (veneno, furia, inmunidad a moral, «solo daño mágico»), pifias de conjuro
// sin resolver, conjuros de área golpean hasta AREA_MAX enemigos, y quien estabiliza lo hace sin importar la distancia.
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

const SIN_MORAL = /sin moral|nunca (huye|se rinde)|no (hace|tira|realiza)[^.]*moral|fan[aá]tic|sin miedo|inmune[^.]*(moral|miedo)/i
const SOLO_MAGICO = /solo recibe da[ñn]o (de fuentes )?m[aá]gic/i

// Interpreta los rasgos del Bestiario que el motor sabe resolver. El resto queda en `noSimulado`.
function leerRasgos(rasgos, noSimulado) {
  const out = { sinMoral: false, soloMagico: false, furia: null, veneno: null }
  rasgos.forEach((r) => {
    const txt = String(r)
    const titulo = txt.split(/[.(]/)[0].trim()
    let manejado = false
    if (SIN_MORAL.test(txt)) { out.sinMoral = true; manejado = true }
    if (SOLO_MAGICO.test(txt)) { out.soloMagico = true; manejado = true }
    const furia = /^furia/i.test(titulo) && txt.match(/\+\s*(\d*d\d+)\s*de da[ñn]o\s*\((\d+) rondas?\)/i)
    if (furia) { out.furia = { dado: furia[1], rondas: parseInt(furia[2], 10) }; manejado = true }
    const ven = /^veneno/i.test(titulo) && txt.match(/CD\s*(\d+)\s*CON\s*o\s*([^.]*(?:\.[^.]+)?)/i)
    if (ven) {
      const cd = parseInt(ven[1], 10)
      const efecto = ven[2]
      const dano = efecto.match(/recibe\s*(\d*d\d+)\s*de da[ñn]o/i)?.[1]
      const cae = efecto.match(/(?:cae|baja) a 0 PG(?: en (\d*d\d+) rondas)?/i)
      const para = efecto.match(/paraliz\w*\s+durante\s+(\d*d\d+)\s+(rondas|horas)/i)
      if (dano) { out.veneno = { cd, tipo: 'dano', dado: dano }; manejado = true }
      else if (cae) { out.veneno = { cd, tipo: 'cero', dado: cae[1] || '' }; manejado = true }
      else if (para) { out.veneno = { cd, tipo: 'paralisis', dado: para[1], horas: para[2] === 'horas' }; manejado = true }
    }
    if (!manejado && /^resistencia/i.test(titulo) && !/solo recibe/i.test(txt)) noSimulado.push(`resistencia (afecta solo a conjuros de ese elemento): ${txt.replace(/^Resistencia\.\s*/i, '')}`)
    else if (!manejado) noSimulado.push(`rasgo: ${titulo}`)
  })
  return out
}

export function combatienteDeMonstruo(m, nombre) {
  const st = parseMonsterStats(m)
  const { ataques, noSimulado } = parseAtaquesMonstruo(st.atq)
  const rasgos = Array.isArray(m.rasgos) ? m.rasgos : []
  rasgos.filter(isSpellTrait).forEach((r) => noSimulado.push(`conjuro/poder: ${String(r).split('.')[0]}`))
  const poderes = leerRasgos(rasgos.filter((r) => !isSpellTrait(r)), noSimulado)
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
    ...poderes,
    ataques,
    noSimulado,
  }
}

// Conjuros que el motor sabe resolver (valores copiados de la descripción del conjuro). Los demás se listan como «no simulados».
export const CONJUROS_SIM = {
  'proyectil-magico': { tipo: 'dano', dado: '1d4', ventaja: true },
  castigo: { tipo: 'dano', dado: '1d6' },
  'golpe-flamigero': { tipo: 'dano', dado: '2d6' },
  'bola-de-fuego': { tipo: 'dano', dado: '4d6', area: true },
  'manos-ardientes': { tipo: 'dano', dado: '1d6', area: true },
  relampago: { tipo: 'dano', dado: '3d6', area: true },
  desintegrar: { tipo: 'dano', dado: '3d8', mataHasta: 5 }, // NV 5 o menos muere
  'palabra-de-muerte': { tipo: 'mata', mataHasta: 9 },
  dormir: { tipo: 'dormir', hastaNv: 2 },
  'curar-heridas': { tipo: 'cura' }, // 1 + nivel/2 dados d6
  'curar-en-masa': { tipo: 'cura-masa', dado: '2d6' },
  sanar: { tipo: 'cura-total' },
  'escudo-de-fe': { tipo: 'buff-ca', suma: 2, rondas: 5 },
  'armadura-de-mago': { tipo: 'buff-ca', fija: 14, fijaCrit: 18, rondas: 10 },
  'piel-petrea': { tipo: 'buff-ca', fija: 17, fijaCrit: 20, rondas: 10 },
  'imagen-de-espejo': { tipo: 'imagenes', rondas: 5 },
}
const ATRIBUTO_LANZAR = { mago: 'I', sacerdote: 'S', vidente: 'S', bruja: 'Ca' }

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
    out.push({ id: sp.id, nombre: sp.nombre, cd: 10 + circulo, bono: mods[attr] || 0, nivel, ...regla, perdido: false })
  })
  return out
}

function contarEquipo(equipo, re) {
  return String(equipo || '').split(/\s*[,;·\n]\s*/).filter((s) => re.test(s))
}


// ficha: objeto de leerFichasMesa (con pv/pvMax/ca/mods/ataques/conjuros/equipo) o un PJ manual.
export function combatienteDePj(ficha, spells = []) {
  const noSimulado = []
  const mods = { F: entero(ficha.mods?.F), D: entero(ficha.mods?.D), C: entero(ficha.mods?.C), I: entero(ficha.mods?.I), S: entero(ficha.mods?.S), Ca: entero(ficha.mods?.Ca) }
  const entradas = String(ficha.ataques || '').split(/\s*[·\n]\s*/).map((s) => parseAttackEntry(s)).filter(Boolean)
  let ataques = entradas
    .filter((a) => a.dados?.length)
    .map((a) => ({ nombre: a.nombre, n: 1, mod: a.atqMod ?? 0, dado: String(a.dados[0]).replace(/\s+/g, ''), rango: RANGED.test(a.nombre), magica: /✨|m[aá]gic/i.test(a.nombre) }))
  if (!ataques.length) {
    ataques = [{ nombre: 'Ataque improvisado', n: 1, mod: Math.max(mods.F, mods.D), dado: '1d6', rango: false, magica: false }]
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
    claseKey,
    nivel,
    pgMax,
    pg,
    ca: Math.max(1, entero(ficha.ca, 10)),
    modD: mods.D,
    modC: mods.C,
    modI: mods.I,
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
const puedeActuar = (c) => enPie(c) && !c.paralizado && !c.dormido

function elegirObjetivo(lista, modo, rng) {
  if (!lista.length) return null
  if (modo === 'debil') return lista.reduce((a, b) => (b.pg < a.pg ? b : a))
  return lista[Math.floor(rng() * lista.length)]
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

const DEFAULTS = { moral: true, objetivoMonstruos: 'azar', objetivoPj: 'debil', sorpresa: 'ninguna', estabilizar: true }

export function simularCombate(combatientes, opts = {}, rng = Math.random) {
  const o = { ...DEFAULTS, ...opts }
  const cs = combatientes.map((c) => ({
    ...c,
    conjuros: (c.conjuros || []).map((s) => ({ ...s, perdido: false, usado: false })),
    pociones: (c.pociones || []).map((p) => ({ ...p })),
    municion: c.municion ? { ...c.municion } : { arco: null, ballesta: null },
    pgInicial: c.pg,
    moribundo: false, estable: false, contador: 0, muerto: false, huyo: false, dormido: false,
    paralizado: 0, venenoCero: 0, buff: null, imagenes: 0, imagenesHasta: 0, furiaHasta: 0, furiaUsada: false,
  }))
  const pjs = cs.filter((c) => c.bando === 'pj')
  const mons = cs.filter((c) => c.bando === 'monstruo')
  const res = { flechas: 0, pociones: 0, conjurosLanzados: 0, conjurosPerdidos: 0, pifiasConjuro: 0, estabilizaciones: 0 }
  if (!pjs.length || !mons.length) return { ganador: pjs.length ? 'pj' : 'monstruo', rondas: 0, pjs: [], monstruosHuyeron: false, recursos: res }

  let ronda = 0
  const reg = (texto) => { if (o.registro) o.registro.push({ ronda, texto }) }
  let sorpresaActiva = false // durante el turno de sorpresa los blancos están «desprevenidos»
  const caDe = (c) => {
    if (!c.buff || ronda > c.buff.hasta) return c.ca
    return c.buff.fija != null ? Math.max(c.ca, c.buff.fija) : c.ca + c.buff.suma
  }

  const danar = (obj, cant) => {
    if (cant <= 0 || obj.muerto) return
    obj.dormido = false
    obj.pg = Math.max(0, obj.pg - cant)
    reg(`${obj.nombre} recibe ${cant} de daño (${obj.pg}/${obj.pgMax} PG)`)
    if (obj.pg === 0) {
      if (obj.bando === 'pj') {
        if (!obj.moribundo) {
          obj.moribundo = true; obj.estable = false; obj.contador = Math.max(1, d(rng, 4) + (obj.modC || 0))
          reg(`${obj.nombre} cae a 0 PG: moribundo, muere en ${obj.contador} ronda(s)`)
        }
      } else { obj.muerto = true; reg(`${obj.nombre} muere`) }
    }
  }
  const curar = (obj, cant) => {
    if (obj.muerto || obj.pg >= obj.pgMax) return
    obj.pg = Math.min(obj.pgMax, obj.pg + cant)
    reg(`${obj.nombre} recupera ${cant} PG (${obj.pg}/${obj.pgMax})`)
    if (obj.moribundo && obj.pg > 0) { obj.moribundo = false; obj.estable = false; obj.contador = 0 }
  }

  const atacar = (atacante, atq, obj, ventaja) => {
    if (obj.imagenes > 0 && ronda <= obj.imagenesHasta) { obj.imagenes -= 1; reg(`${atacante.nombre} ataca a ${obj.nombre}: falla y se evapora una imagen`); return }
    const r1 = d(rng, 20)
    const r = ventaja ? Math.max(r1, d(rng, 20)) : r1
    const impacta = r === 20 || (r !== 1 && r + atq.mod >= caDe(obj))
    reg(`${atacante.nombre} ataca a ${obj.nombre} con ${atq.nombre}: d20=${r}${ventaja ? ' (ventaja)' : ''} ${atq.mod >= 0 ? '+' : ''}${atq.mod} vs CA ${caDe(obj)} → ${impacta ? (r === 20 ? 'crítico' : 'impacta') : 'falla'}`)
    if (!impacta) return
    const mult = r === 20 ? 2 : 1
    if (atacante.bando === 'pj' && obj.soloMagico && !atq.magica) { reg(`${obj.nombre} solo recibe daño mágico: sin efecto`); return }
    let dmg = rollDiceExpr(atq.dado, mult, rng)?.total || 0
    if (atacante.bando === 'pj' && atacante.claseKey === 'ladron' && sorpresaActiva) {
      const lado = atq.dado.match(/d(\d+)/i)?.[1]
      if (lado) dmg += rollDiceExpr(`${1 + Math.floor(atacante.nivel / 2)}d${lado}`, mult, rng)?.total || 0
    }
    if (atacante.bando === 'monstruo' && atacante.furia && ronda <= atacante.furiaHasta) dmg += rollDiceExpr(atacante.furia.dado, mult, rng)?.total || 0
    danar(obj, dmg)
    const v = atacante.veneno
    if (v && atacante.bando === 'monstruo' && obj.bando === 'pj' && !obj.muerto) {
      const salva = d(rng, 20) + (obj.modC || 0) >= v.cd
      if (!salva) {
        reg(`${obj.nombre} falla la salvación de CON contra el veneno de ${atacante.nombre}`)
        if (v.tipo === 'dano') danar(obj, rollDiceExpr(v.dado, 1, rng)?.total || 0)
        else if (v.tipo === 'cero') { if (v.dado) obj.venenoCero = Math.max(1, rollDiceExpr(v.dado, 1, rng)?.total || 1); else danar(obj, obj.pg) }
        else if (v.tipo === 'paralisis') obj.paralizado = v.horas ? Infinity : (rollDiceExpr(v.dado, 1, rng)?.total || 1)
      }
    }
  }

  // Iniciativa
  const iniMon = d(rng, 20) + Math.max(...mons.map((m) => m.modD || 0))
  const orden = [
    ...pjs.map((p) => ({ c: p, v: d(rng, 20) + (p.modD || 0), pri: 1 })),
    ...mons.map((m) => ({ c: m, v: iniMon, pri: 0 })),
  ].sort((a, b) => b.v - a.v || b.pri - a.pri).map((x) => x.c)

  reg(`Iniciativa: ${orden.map((c) => c.nombre).join(' → ')}${o.sorpresa !== 'ninguna' ? ` (sorpresa: ${o.sorpresa === 'pj' ? 'los PJ' : 'los monstruos'})` : ''}`)
  const totalMon = mons.length
  let mitadMon = false
  let mitadSolo = false
  let monstruosHuyeron = false
  const chequeoMoral = () => {
    if (!o.moral) return
    const activos = mons.filter(vivo)
    if (!activos.length || activos.some((m) => m.sinMoral || (m.furiaUsada && m.furia))) return
    const r = d(rng, 20) + (activos[0].modS || 0)
    reg(`Moral de los monstruos: d20=${r - (activos[0].modS || 0)} ${(activos[0].modS || 0) >= 0 ? '+' : ''}${activos[0].modS || 0} vs CD ${CD_MORAL} → ${r < CD_MORAL ? 'huyen' : 'aguantan'}`)
    if (r < CD_MORAL) { activos.forEach((m) => { m.huyo = true }); monstruosHuyeron = true }
  }
  const revisarMoral = () => {
    if (totalMon === 1) {
      const m = mons[0]
      if (!mitadSolo && vivo(m) && m.pg <= m.pgMax / 2) { mitadSolo = true; chequeoMoral() }
      return
    }
    if (!mitadMon && mons.filter((m) => !vivo(m)).length >= totalMon / 2) { mitadMon = true; chequeoMoral() }
  }
  const finalizado = () => !pjs.some(enPie) || !mons.some(vivo)

  const turnoMonstruo = (c, ventaja) => {
    if (c.furia && !c.furiaUsada) { reg(`${c.nombre} entra en furia`); c.furiaUsada = true; c.furiaHasta = ronda + c.furia.rondas - 1 }
    for (const a of c.ataques) {
      for (let i = 0; i < a.n; i++) {
        const obj = elegirObjetivo(pjs.filter(enPie), o.objetivoMonstruos, rng)
        if (!obj) return
        atacar(c, a, obj, ventaja)
      }
    }
  }

  const turnoPj = (c, ventaja) => {
    const enemigos = mons.filter(vivo)
    const heridos = pjs.filter((p) => !p.muerto && p.pg < p.pgMax)
    // Beber una poción no consume la acción: primero a un aliado moribundo, si no a sí mismo si está muy herido.
    const caido = pjs.find((p) => p.moribundo && !p.muerto)
    if (caido && c.pociones.length) {
      reg(`${c.nombre} da una poción a ${caido.nombre}`)
      curar(caido, rollDiceExpr(c.pociones.shift().dado, 1, rng)?.total || 0)
      res.pociones += 1
    } else if (c.pg <= c.pgMax / 3 && c.pociones.length) {
      reg(`${c.nombre} bebe una poción`)
      curar(c, rollDiceExpr(c.pociones.shift().dado, 1, rng)?.total || 0)
      res.pociones += 1
    }
    // Conjuros
    const disponibles = c.conjuros.filter((s) => !s.perdido && !s.usadoUnaVez)
    const graves = heridos.filter((p) => p.pg <= p.pgMax / 2)
    let conj = disponibles.find((s) => s.tipo === 'cura-masa' && graves.length >= 2)
      || disponibles.find((s) => (s.tipo === 'cura' || s.tipo === 'cura-total') && graves.length)
    const dormibles = enemigos.filter((m) => m.nv <= 2 && !m.dormido)
    if (!conj && !c.buffActivo) conj = disponibles.find((s) => (s.tipo === 'buff-ca' || s.tipo === 'imagenes') && enemigos.length && ronda <= 1)
    if (!conj) conj = disponibles.find((s) => s.tipo === 'dormir' && dormibles.length >= 2)
    if (!conj) conj = disponibles.find((s) => s.tipo === 'mata' && enemigos.some((m) => m.nv <= s.mataHasta))
    if (!conj) {
      const danos = disponibles.filter((s) => s.tipo === 'dano')
      conj = danos.find((s) => s.area && enemigos.length >= 2) || danos.find((s) => !s.area) || danos[0] || null
    }
    // Estabilizar a un aliado moribundo (acción) si no hay curación a mano.
    const sin = pjs.find((p) => p.moribundo && !p.estable && !p.muerto)
    if (o.estabilizar && sin && !(conj && (conj.tipo === 'cura' || conj.tipo === 'cura-total' || conj.tipo === 'cura-masa'))) {
      res.estabilizaciones += 1
      const t = d(rng, 20) + (c.modI || 0)
      reg(`${c.nombre} intenta estabilizar a ${sin.nombre}: ${t} vs CD 15 → ${t >= 15 ? 'lo logra' : 'falla'}`)
      if (t >= 15) sin.estable = true
      return
    }
    if (conj) {
      res.conjurosLanzados += 1
      const r1 = d(rng, 20)
      const r = conj.ventaja ? Math.max(r1, d(rng, 20)) : r1
      const exito = r === 20 || (r !== 1 && r + conj.bono >= conj.cd)
      reg(`${c.nombre} lanza ${conj.nombre}: d20=${r} ${conj.bono >= 0 ? '+' : ''}${conj.bono} vs CD ${conj.cd} → ${exito ? 'éxito' : 'falla y pierde el conjuro'}`)
      if (!exito) {
        conj.perdido = true
        res.conjurosPerdidos += 1
        if (r === 1) res.pifiasConjuro += 1
        return
      }
      const mult = r === 20 ? 2 : 1
      const tira = (expr) => rollDiceExpr(expr, mult, rng)?.total || 0
      if (conj.tipo === 'dano') {
        const objs = conj.area ? [...enemigos].sort((a, b) => a.pg - b.pg).slice(0, AREA_MAX) : [elegirObjetivo(enemigos, o.objetivoPj, rng)]
        objs.forEach((m) => { if (conj.mataHasta != null && m.nv <= conj.mataHasta) danar(m, m.pg); else danar(m, tira(conj.dado)) })
      } else if (conj.tipo === 'mata') {
        const m = enemigos.filter((x) => x.nv <= conj.mataHasta).sort((a, b) => b.pg - a.pg)[0]
        if (m) danar(m, m.pg)
      } else if (conj.tipo === 'dormir') {
        dormibles.slice(0, c.nivel).forEach((m) => { m.dormido = true; reg(`${m.nombre} se duerme`) })
      } else if (conj.tipo === 'cura') {
        const obj = heridos.reduce((a, b) => (b.pg / b.pgMax < a.pg / a.pgMax ? b : a))
        curar(obj, tira(`${1 + Math.floor(c.nivel / 2)}d6`))
      } else if (conj.tipo === 'cura-masa') {
        heridos.forEach((p) => curar(p, tira(conj.dado)))
      } else if (conj.tipo === 'cura-total') {
        const obj = heridos.reduce((a, b) => (b.pg / b.pgMax < a.pg / a.pgMax ? b : a))
        curar(obj, obj.pgMax)
        conj.usadoUnaVez = true
      } else if (conj.tipo === 'buff-ca') {
        c.buff = { suma: conj.suma, fija: r === 20 ? conj.fijaCrit : conj.fija, hasta: ronda + conj.rondas - 1 }
        c.buffActivo = true
      } else if (conj.tipo === 'imagenes') {
        c.imagenes = Math.max(1, Math.floor(c.nivel / 2))
        c.imagenesHasta = ronda + conj.rondas - 1
        c.buffActivo = true
      }
      return
    }
    const atq = mejorAtaque(c)
    const obj = elegirObjetivo(enemigos, o.objetivoPj, rng)
    if (!atq || !obj) return
    if (atq.rango) {
      const clave = /ballesta/i.test(atq.nombre) ? 'ballesta' : 'arco'
      if (c.municion[clave] != null) c.municion[clave] -= 1
      res.flechas += 1
    }
    atacar(c, atq, obj, ventaja)
  }

  const turno = (c, ventajaPj, ventajaMon) => {
    if (finalizado()) return
    if (c.bando === 'monstruo') {
      if (!vivo(c) || c.dormido || c.paralizado) return
      turnoMonstruo(c, ventajaMon)
    } else {
      if (c.moribundo && !c.muerto && !c.estable && d(rng, 20) === 20) { c.pg = 1; c.moribundo = false; c.contador = 0; reg(`${c.nombre} saca 20 natural y se levanta con 1 PG`) }
      if (!puedeActuar(c)) return
      turnoPj(c, ventajaPj)
    }
    revisarMoral()
  }

  // Turno de sorpresa: quien sorprende actúa antes de la iniciativa y con ventaja.
  if (o.sorpresa === 'pj' || o.sorpresa === 'monstruos') {
    sorpresaActiva = o.sorpresa === 'pj'
    const bando = o.sorpresa === 'pj' ? 'pj' : 'monstruo'
    orden.filter((c) => c.bando === bando).forEach((c) => turno(c, o.sorpresa === 'pj', o.sorpresa === 'monstruos'))
    sorpresaActiva = false
    ronda = 0
  }

  while (ronda < MAX_RONDAS && !finalizado()) {
    ronda += 1
    pjs.forEach((p) => {
      if (p.moribundo && !p.muerto && !p.estable) { p.contador -= 1; if (p.contador <= 0) { p.muerto = true; reg(`${p.nombre} muere desangrado`) } }
      if (p.paralizado > 0 && p.paralizado !== Infinity) p.paralizado -= 1
      if (p.venenoCero > 0) { p.venenoCero -= 1; if (p.venenoCero === 0 && vivo(p)) danar(p, p.pg) }
    })
    if (!pjs.some(enPie)) break
    reg(`— Ronda ${ronda} —`)
    for (const c of orden) turno(c, false, false)
  }

  const pjEnPie = pjs.some(enPie)
  let ganador = 'tablas'
  if (!mons.some(vivo) && pjEnPie) ganador = 'pj'
  else if (!pjEnPie) ganador = 'monstruo'
  // Si perdieron los PJ, los moribundos sin estabilizar mueren; si ganaron, los moribundos con contador vigente se salvan.
  pjs.forEach((p) => { if (ganador === 'monstruo' && p.moribundo && !p.estable) p.muerto = true })
  return {
    ganador,
    rondas: ronda + (o.sorpresa !== 'ninguna' ? 1 : 0),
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
  const rec = { flechas: 0, pociones: 0, conjurosLanzados: 0, conjurosPerdidos: 0, pifiasConjuro: 0, estabilizaciones: 0 }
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

// Un combate completo con su registro paso a paso (para la vista «línea de tiempo»).
export function simularConRegistro(combatientes, opts = {}, semilla = null) {
  const registro = []
  const rng = semilla == null ? Math.random : mulberry32(semilla)
  const r = simularCombate(combatientes, { ...opts, registro }, rng)
  return { ...r, registro }
}
