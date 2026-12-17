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
// Añadidos (criterio nuestro donde se indica): objetos mágicos del Equipo, peligros (oscuridad, caídas, trampas), conjuros de concentración,
// poderes de monstruos (veneno/sueño, agarre, carga, chillido, inmunidades, conjuros) y rendición de los monstruos al fallar la moral.
//
// APROXIMACIONES (se muestran en la interfaz): sin mapa ni distancias (no hay «más cercano»: se elige al azar o al más débil),
// sin cobertura, sin habilidades de clase salvo Ataque furtivo del Ladrón (solo en sorpresa), sin estados salvo los listados,
// efectos de monstruos solo los que el motor reconoce (veneno, furia, inmunidad a moral, «solo daño mágico»), pifias de conjuro
// sin resolver, conjuros de área golpean hasta AREA_MAX enemigos, y quien estabiliza lo hace sin importar la distancia.
import { parseAttackEntry, rollDiceExpr } from './dice'
import { isSpellTrait } from './trackerStrips'
import { parseMonsterStats } from './monsterCards'
import { ESTRATEGIAS_PJ, TACTICAS, tacticaAutomatica } from './combatTactics'
import { resolverEventos } from './combatEventos'
import { MIN_POR_RONDA, MIN_SESION, percentil, tirarTesoro } from './combatAventura'
import { OBJETO_ATRIBUTO, OBJETO_CA, OBJETO_DANO, OBJETO_ESPECIAL, coincideArma, leerBonificacion, objetosDeEquipo, sumarAlDado } from './combatObjetos'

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
// Modificador de una característica tal como lo guarda la ficha: «+2», «-1», «14 / +2», «14 (+2)» o solo el valor «14».
export function modDe(v) {
  const s = String(v ?? '').trim().replace(/^−/, '-')
  if (!s) return 0
  const par = s.match(/^(\d{1,2})\s*(?:\/|\()\s*([+\-−]?\d+)\s*\)?$/)
  if (par) return parseInt(par[2].replace('−', '-'), 10) || 0
  if (/^\d{1,2}$/.test(s) && parseInt(s, 10) >= 5) return Math.floor((parseInt(s, 10) - 10) / 2)
  return entero(s)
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
      const flat = !dado && mm[2].match(/^\s*(\d+)\s*(?:\+|$)/)?.[1] // «1» o «1 + veneno»
      const dmg = dado || flat
      if (!dmg) { extras.push(p.trim()); return }
      const resto = mm[2].replace(dado || flat || '', '').replace(/[+\s]+/g, ' ').trim()
      if (resto && dmg) extras.push(`efecto de «${nombre}»: ${resto}`)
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
const SOLO_MAGICO = /solo (recibe )?da[ñn]o (de fuentes )?m[aá]gic|inmune[^.]*fuentes no m[aá]gicas/i
const ELEMENTOS = { fuego: /fuego/i, frio: /fr[ií]o/i, electricidad: /electricidad|relámpago|rayo/i, acido: /[aá]cido/i }
// Rasgos que no cambian el resultado de un combate: se muestran aparte para no confundirlos con lo que sí falta simular.
const SIN_EFECTO_COMBATE = /^(sigiloso|telepat|corrosivo|maldici|enfermedad|deseo|cambio de forma|cambiar aspecto)/i

// Interpreta los rasgos del Bestiario que el motor sabe resolver. El resto queda en `noSimulado`.
function leerRasgos(rasgos, noSimulado) {
  const out = { sinMoral: false, soloMagico: false, furia: null, veneno: null, regenera: null, aliento: null, noSorprendible: false, inmune: [], soloElem: null, carga: null, agarre: null, chillido: null }
  rasgos.forEach((r) => {
    const txt = String(r)
    const titulo = txt.split(/[.(]/)[0].trim()
    let manejado = false
    if (SIN_MORAL.test(txt)) { out.sinMoral = true; manejado = true }
    if (SOLO_MAGICO.test(txt)) { out.soloMagico = true; manejado = true }
    // Inmunidades elementales: anulan los conjuros de daño de ese elemento. «Solo recibe daño por fuego»: las armas no lo dañan.
    const solo = txt.match(/solo (?:recibe )?da[ñn]o (?:por|del?) (fuego|fr[ií]o|electricidad|[aá]cido)/i)
    if (solo) { out.soloElem = Object.keys(ELEMENTOS).find((k) => ELEMENTOS[k].test(solo[1])); manejado = true }
    const inm = txt.match(/inmune[^.]*/i)
    if (inm && !/fuentes no m/i.test(inm[0])) {
      const els = Object.keys(ELEMENTOS).filter((k) => ELEMENTOS[k].test(inm[0]))
      if (els.length) { out.inmune.push(...els); manejado = true }
    }
    const carga = /^carga/i.test(titulo) && txt.match(/(?:x|×)\s*(\d)/i)
    if (carga) { out.carga = { mult: parseInt(carga[1], 10) }; manejado = true }
    if (/^(agarr|apresar)/i.test(titulo)) {
      const cd = txt.match(/CD\s*(\d+)/i)?.[1]
      if (cd) { out.agarre = { cd: parseInt(cd, 10), auto: /autom[aá]ticamente/i.test(txt) }; manejado = true }
    }
    if (/^chillido/i.test(titulo)) {
      const ch = txt.match(/CD\s*(\d+)\s*SAB[^.]*desventaja[^.]*?(\d*d\d+)\s*rondas/i)
      if (ch) { out.chillido = { cd: parseInt(ch[1], 10), dado: ch[2] }; manejado = true }
    }
    if (!manejado && SIN_EFECTO_COMBATE.test(titulo)) { noSimulado.push(`sin efecto en el combate: ${titulo}`); return }
    const furia = /^furia/i.test(titulo) && txt.match(/\+\s*(\d*d\d+)\s*de da[ñn]o\s*\((\d+) rondas?\)/i)
    if (furia) { out.furia = { dado: furia[1], rondas: parseInt(furia[2], 10) }; manejado = true }
    if (/^regenera/i.test(titulo)) {
      const dado = txt.match(/recupera\s+(\d*d\d+)\s+PG/i)?.[1]
      if (dado) {
        out.regenera = dado
        manejado = true
        if (/cauteriz|fuego o [aá]cido/i.test(txt)) noSimulado.push('regeneración: no se detiene con fuego o ácido (aquí siempre regenera)')
      }
    }
    if (/^aliento/i.test(titulo)) {
      const al = txt.match(/CD\s*(\d+)\s*DES\s*o\s*(\d*d\d+)\s*de da[ñn]o/i)
      if (al) { out.aliento = { cd: parseInt(al[1], 10), dado: al[2] }; manejado = true; if (/congelado|\by\b[^.]*durante/i.test(txt)) noSimulado.push(`${titulo}: efecto adicional (${txt.split('de daño')[1]?.trim().replace(/\.$/, '') || 'estado'}) no simulado`) }
    }
    if (/no puede ser sorprendido/i.test(txt)) { out.noSorprendible = true; manejado = true }
    const ven = /^(veneno|toxina)/i.test(titulo) && txt.match(/CD\s*(\d+)\s*CON\s*o\s*([^.]*(?:\.[^.]+)?)/i)
    if (ven) {
      const cd = parseInt(ven[1], 10)
      const efecto = ven[2]
      const dano = efecto.match(/recibe\s*(\d*d\d+)\s*de da[ñn]o/i)?.[1]
      const cae = efecto.match(/(?:cae|baja) a 0 PG(?: en (\d*d\d+) rondas)?/i)
      const para = efecto.match(/paraliz\w*\s+(?:durante\s+)?(\d*d\d+)\s+(rondas|horas|asaltos)/i)
      const sueno = efecto.match(/(?:sue[ñn]o|inconsciente|dormid)[^.]*?(?:durante\s+)?(\d*d\d+)\s+(rondas|horas)/i)
      if (dano) { out.veneno = { cd, tipo: 'dano', dado: dano }; manejado = true }
      else if (cae) { out.veneno = { cd, tipo: 'cero', dado: cae[1] || '' }; manejado = true }
      else if (para) { out.veneno = { cd, tipo: 'paralisis', dado: para[1], horas: para[2] === 'horas' }; manejado = true }
      else if (sueno) { out.veneno = { cd, tipo: 'paralisis', dado: sueno[1], horas: sueno[2] === 'horas' }; manejado = true } // criterio nuestro: sueño o inconsciencia = fuera del combate
      else if (/sue[ñn]o|inconsciente/i.test(efecto)) { out.veneno = { cd, tipo: 'paralisis', dado: '1d4', horas: true }; manejado = true }
    }
    if (!manejado && /^resistencia/i.test(titulo) && !/solo recibe/i.test(txt)) noSimulado.push(`resistencia (afecta solo a conjuros de ese elemento): ${txt.replace(/^Resistencia\.\s*/i, '')}`)
    else if (!manejado) noSimulado.push(`rasgo: ${titulo}`)
  })
  return out
}

// Conjuros de monstruos del Bestiario («Rayo Mágico (Conjuro INT). CD 11. 1d4 de daño a un objetivo hasta lejos.»).
// Se simulan los de daño, curación, parálisis por rondas, «0 PG si falla CON» y «armas en llamas»; los demás se listan como no simulados.
export function leerConjuroMonstruo(txt) {
  const t = String(txt)
  const nombre = t.split(/\s*\(/)[0].trim()
  const cd = parseInt(t.match(/CD\s*(\d+)/i)?.[1] ?? '', 10)
  if (!nombre || Number.isNaN(cd)) return null
  const alcance = /hasta lejos|a una distancia lejos|lejos/i.test(t) ? 'Lejos' : /melee|cuerpo a cuerpo/i.test(t) ? 'Melee' : 'Cerca'
  const cuerpo = t.replace(/^[^.]*\.\s*CD\s*\d+\.?\s*/i, '')
  const extras = []
  let spec = null
  const mata = cuerpo.match(/NV\s*(\d+)\s*o\s*men[oa]r?[^.]*?CD\s*(\d+)\s*CON\s*o\s*(?:cae a )?0 PG/i)
  const cura = cuerpo.match(/^Cura a una criatura[^.]*?(\d*d\d+)\s*PG/i)
  const arma = cuerpo.match(/armas se prenden[^.]*?(\d*d\d+)[^.]*?durante\s+(\d+)\s+rondas/i)
  const para = cuerpo.match(/paralizado\s+(?:durante\s+)?(\d*d\d+)\s+rondas/i)
  const dano = cuerpo.match(/(\d*d\d+)\s*de da[ñn]o/i)
  if (mata) spec = { tipo: 'mata-salva', hastaNv: parseInt(mata[1], 10), cdSalva: parseInt(mata[2], 10) }
  else if (cura) spec = { tipo: 'cura', dado: cura[1] }
  else if (arma) spec = { tipo: 'buff-arma', dadoExtra: arma[1], rondas: parseInt(arma[2], 10), atq: 0, dano: 0 }
  else if (para && !/concentraci/i.test(cuerpo)) spec = { tipo: 'paraliza', dado: para[1] }
  else if (dano) {
    spec = { tipo: 'dano', dado: dano[1], area: /todos los que|todos los enemigos|los enemigos|[aá]rea de tama[ñn]o/i.test(cuerpo) }
    const ad = cuerpo.replace(dano[0], '').match(/desventaja[^.]*|CD\s*\d+\s*CON[^.]*/i)
    if (ad) extras.push(`efecto adicional de «${nombre}»: ${ad[0].trim()}`)
  }
  if (!spec) return null
  return { nombre, cd, alcance, ...spec, extras }
}

export function combatienteDeMonstruo(m, nombre) {
  const st = parseMonsterStats(m)
  const { ataques, noSimulado } = parseAtaquesMonstruo(st.atq)
  const rasgos = Array.isArray(m.rasgos) ? m.rasgos : []
  const conjurosMon = []
  rasgos.filter(isSpellTrait).forEach((r) => {
    const cj = leerConjuroMonstruo(r)
    if (cj) { conjurosMon.push({ ...cj, perdido: false }); cj.extras.forEach((e) => noSimulado.push(e)) }
    else noSimulado.push(`conjuro/poder: ${String(r).split('.')[0]}`)
  })
  const cast = String(st.atq || '').match(/(\d+)\s+conjuros?\s*\+(\d+)/i)
  const poderes = leerRasgos(rasgos.filter((r) => !isSpellTrait(r)), noSimulado)
  if (!ataques.length && !conjurosMon.length) noSimulado.push('sin ataques simulables: no hace daño en la simulación')
  const pg = Math.max(1, entero(m.pg, entero(st.pgNum, 1)))
  // Lo que ya se interpretó (conjuros, veneno, agarre) no se repite como «efecto no simulado».
  const cubierto = (n) => (conjurosMon.length && /^\d+ conjuros? \+\d+$/i.test(n))
    || (poderes.veneno && /^efecto de «[^»]+»: veneno$/i.test(n))
    || (poderes.agarre && /^efecto de «[^»]+»: agarrar?$/i.test(n))
  for (let i = noSimulado.length - 1; i >= 0; i--) if (cubierto(noSimulado[i])) noSimulado.splice(i, 1)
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
    modC: entero(st.mods?.C, 0),
    modF: entero(st.mods?.F, 0),
    conjuros: conjurosMon,
    lanzaN: cast && conjurosMon.length ? parseInt(cast[1], 10) : 0,
    lanzaBono: cast ? parseInt(cast[2], 10) : 0,
    vel: /doble/i.test(st.mv) ? 2 : /^lejos/i.test(st.mv) ? 99 : 1,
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
  // Nuevos (valores copiados de la descripción del conjuro):
  'arma-sagrada': { tipo: 'buff-arma', atq: 1, dano: 1, rondas: 5 },
  'arma-purificadora': { tipo: 'buff-arma', dadoExtra: '1d4', rondas: 5, atq: 0, dano: 0 }, // el 1d6 contra no muertos no se simula
  'armas-de-ira': { tipo: 'buff-arma', atq: 2, dano: 2, dadoExtra: '1d8', rondas: 10 },
  'flecha-acida': { tipo: 'concentra-dano', dado: '1d6' },
  'inmovilizar-monstruo': { tipo: 'concentra-para', nvSalva: 9, atributo: 'F' },
  confusion: { tipo: 'concentra-para', nvSalva: 9, atributo: 'S' }, // criterio nuestro: sin acciones ≈ paralizado (no simula el movimiento al azar)
}
// Elemento del daño de los conjuros (para las inmunidades del Bestiario).
const ELEMENTO_CONJURO = { 'bola-de-fuego': 'fuego', 'manos-ardientes': 'fuego', relampago: 'electricidad' }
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
    out.push({ id: sp.id, nombre: sp.nombre, cd: 10 + circulo, bono: mods[attr] || 0, nivel, alcance: sp.alcance || '', elem: ELEMENTO_CONJURO[sp.id] || null, ...regla, perdido: false })
  })
  return out
}

// Poción de curación de la mesa: quien la bebe recupera PG según su nivel (NV 0–3: 1d6 · 4–6: 2d8 · 7–9: 3d10 · 10+: 4d12).
export function dadoPocion(nivel) {
  const n = Number(nivel) || 0
  return n >= 10 ? '4d12' : n >= 7 ? '3d10' : n >= 4 ? '2d8' : '1d6'
}
function contarEquipo(equipo, re) {
  return String(equipo || '').split(/\s*[,;·\n]\s*/).filter((s) => re.test(s))
}


// ficha: objeto de leerFichasMesa (con pv/pvMax/ca/mods/ataques/conjuros/equipo) o un PJ manual.
// objetos: catálogo de objetos mágicos (Tesoros). Si se pasa, los que aparecen en el Equipo de la ficha se aplican (ver combatObjetos.js).
export function combatienteDePj(ficha, spells = [], objetos = null) {
  const noSimulado = []
  const mods = { F: modDe(ficha.mods?.F), D: modDe(ficha.mods?.D), C: modDe(ficha.mods?.C), I: modDe(ficha.mods?.I), S: modDe(ficha.mods?.S), Ca: modDe(ficha.mods?.Ca) }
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
  // Bonos de linaje ya sumados por el Creador en la línea de ataque (Poderoso, Agudeza a distancia). El +1 de Agudeza a conjuros no está en la ficha numérica: se lee del rasgo.
  if (/agudeza\s*\(\+1\s*conjuros\)/i.test(String(ficha.rasgo || ''))) { mods.I += 1; mods.S += 1; mods.Ca += 1 }
  const furtivo = String(ficha.ataques || '').match(/ataque furtivo:\s*\+(\d+)/i)?.[1]
  const conjuros = leerConjuros(ficha.conjuros, claseKey, nivel, mods, spells, noSimulado)
  const equipo = String(ficha.equipo || '')
  // Objetos mágicos del Equipo (criterio nuestro: la ficha numérica no los incluye; si ya sumaste su bono, quitá el objeto del equipo).
  let caExtra = 0
  let frenesi = null
  const hechos = objetos ? objetosDeEquipo(equipo, objetos) : []
  hechos.forEach((it) => {
    let aplicado = false
    const bon = leerBonificacion(it)
    if (bon?.tipo === 'armadura') { caExtra += bon.n; aplicado = true }
    if (bon?.tipo === 'arma') {
      const coinciden = ataques.filter((a) => coincideArma(bon.nombre, a.nombre))
      coinciden.forEach((a) => { a.mod += bon.n; a.dado = sumarAlDado(a.dado, bon.n); a.magica = true })
      if (coinciden.length) aplicado = true
      else noSimulado.push(`objeto «${it.nombre}»: ningún ataque de la ficha coincide con «${bon.nombre}» (no se suma)`)
    }
    if (OBJETO_CA[it.id]) { caExtra += OBJETO_CA[it.id]; aplicado = true }
    if (OBJETO_DANO[it.id]) {
      const { rango, n } = OBJETO_DANO[it.id]
      ataques.filter((a) => !!a.rango === rango).forEach((a) => { a.dado = sumarAlDado(a.dado, n) })
      aplicado = true
    }
    const attr = OBJETO_ATRIBUTO[it.id]
    if (attr && (mods[attr] ?? 0) < 4) {
      const delta = 4 - mods[attr]
      mods[attr] = 4
      if (attr === 'F') ataques.filter((a) => !a.rango).forEach((a) => { a.mod += delta })
      if (attr === 'D') ataques.filter((a) => a.rango).forEach((a) => { a.mod += delta })
      conjuros.forEach((c) => { if (ATRIBUTO_LANZAR[claseKey] === attr) c.bono += delta })
      aplicado = true
    }
    if (it.id === 'anillo-de-bola-de-fuego') {
      conjuros.push({ id: 'bola-de-fuego', nombre: 'Bola de fuego (anillo)', cd: 0, bono: 0, nivel, alcance: 'Lejos', elem: 'fuego', ...CONJUROS_SIM['bola-de-fuego'], auto: true, unaVez: true, perdido: false })
      aplicado = true
    }
    if (it.id === 'anillo-de-ramlaat') { frenesi = { rondas: 5 }; aplicado = true }
    const facultad = (it.rasgos || []).some((x) => /^facultad/i.test(String(x)))
    const solo = OBJETO_ATRIBUTO[it.id] || OBJETO_CA[it.id] || OBJETO_DANO[it.id] || OBJETO_ESPECIAL.includes(it.id)
    if (!aplicado) noSimulado.push(`objeto «${it.nombre}»: efecto no simulado`)
    else if (facultad && !solo) noSimulado.push(`objeto «${it.nombre}»: solo se suma la bonificación; su facultad especial no se simula`)
  })
  const pociones = []
  contarEquipo(equipo, /poci[oó]n de (sanaci[oó]n|curaci[oó]n)/i).forEach((it) => {
    const dado = it.match(/(\d*d\d+)/i)?.[1]
    pociones.push(dado ? { dado } : {}) // sin dado en la ficha: cura según el nivel de quien la bebe (tabla de la mesa)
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
    furtivo: furtivo ? parseInt(furtivo, 10) : null,
    noSorprendible: /sentidos agudizados|imposible sorprender/i.test(`${ficha.rasgo || ''} ${ficha.equipo || ''}`),
    pgMax,
    pg,
    ca: Math.max(1, entero(ficha.ca, 10) + caExtra),
    modD: mods.D,
    modC: mods.C,
    modI: mods.I,
    modF: mods.F,
    modS: mods.S,
    modCa: mods.Ca,
    frenesi,
    objetosAplicados: hechos.map((it) => it.nombre),
    ataques,
    conjuros,
    pociones,
    municion: { arco: flechas != null ? entero(flechas) : null, ballesta: virotes != null ? entero(virotes) : null },
    noSimulado,
  }
}

// ---------------------------------------------------------------- simulación de un combate

const vivo = (c) => c.pg > 0 && !c.huyo && !c.muerto && !c.ausente // ausente = refuerzo que todavía no llegó
const enPie = (c) => vivo(c) && !c.moribundo
const puedeActuar = (c) => enPie(c) && !c.paralizado && !c.dormido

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

// Posición inicial por defecto: PJ a la izquierda, monstruos a la derecha.
export function posicionPorDefecto(bando, idx, cols, rows) {
  const col = Math.floor(idx / rows)
  return { x: bando === 'pj' ? Math.min(cols - 1, col) : Math.max(0, cols - 1 - col), y: idx % rows }
}
export const TERRENOS = { l: 'Libre', c: 'Cobertura', m: 'Muro', e: 'Paso estrecho' }
// Cada ficha ocupa su propia casilla (criterio nuestro): melee = casilla contigua, Cerca = hasta 2 casillas, Lejos = todo lo visible.
const MELEE = 1
const alcanceZonas = (txt) => (/melee/i.test(txt) ? MELEE : /cerca/i.test(txt) ? 2 : 99)

/** Casilla libre más próxima a `desde` (no muro, no en `ocupadas`, que es un Set de "x,y"); `desde` mismo si está libre. */
export function celdaLibreCerca(terreno, cols, rows, desde, ocupadas) {
  const clave = (x, y) => `${x},${y}`
  const bien = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && terreno?.[y]?.[x] !== 'm' && !ocupadas.has(clave(x, y))
  const x0 = Math.max(0, Math.min(cols - 1, desde.x))
  const y0 = Math.max(0, Math.min(rows - 1, desde.y))
  if (bien(x0, y0)) return { x: x0, y: y0 }
  for (let r = 1; r <= Math.max(cols, rows); r++) {
    const cands = []
    for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) if (Math.max(Math.abs(x - x0), Math.abs(y - y0)) === r && bien(x, y)) cands.push({ x, y })
    if (cands.length) return cands.sort((a, b) => a.y - b.y || a.x - b.x)[0]
  }
  return { x: x0, y: y0 } // el mapa está lleno: no queda otra que compartir
}

const DEFAULTS = { moral: true, objetivoMonstruos: 'azar', objetivoPj: 'debil', sorpresa: 'ninguna', estabilizar: true, mapa: null, estrategiaPj: null }

export function simularCombate(combatientes, opts = {}, rng = Math.random) {
  const o = { ...DEFAULTS, ...opts }
  const estr = { objetivo: o.objetivoPj, curar: 'normal', conjuros: 'siempre', curaA: 'herido', orden: 'iniciativa', retirada: 0, ...(o.estrategiaPj || {}) }
  const umbralRetirada = Math.max(0, Math.min(0.9, Number(estr.retirada) || 0))
  const cs = combatientes.map((c) => ({
    ...c,
    conjuros: (c.conjuros || []).map((s) => ({ ...s, perdido: !!s.perdido, usadoUnaVez: !!s.usadoUnaVez })),
    pociones: (c.pociones || []).map((p) => ({ ...p })),
    municion: c.municion ? { ...c.municion } : { arco: null, ballesta: null },
    pgInicial: c.pg,
    moribundo: false, estable: false, contador: 0, muerto: false, huyo: false, dormido: false,
    paralizado: 0, venenoCero: 0, buff: null, imagenes: 0, imagenesHasta: 0, furiaHasta: 0, furiaUsada: false,
    concentra: null, buffArma: null, buffArmaUsado: false, frenesiHasta: 0, frenesiUsado: !!c.frenesiUsado, agarrado: null, desvHasta: 0,
    paralizadoPor: null, paralizadoSalva: null, rindio: false, cargaUsada: false, chillidoUsado: false,
  }))
  const peligros = Array.isArray(o.peligros) ? o.peligros : []
  // Facciones (criterio nuestro: el Bestiario no las define). Por defecto todos los monstruos son una sola facción aliada y enemiga de los PJ.
  // Con enemistades [[A, B]] los monstruos de A y de B se atacan entre sí además de atacar a los PJ.
  const fac = o.facciones || {}
  const enemistades = Array.isArray(fac.enemistades) ? fac.enemistades.filter((p) => Array.isArray(p) && p[0] && p[1] && p[0] !== p[1]) : []
  cs.forEach((c) => {
    if (c.bando !== 'monstruo') return
    c.faccion = fac.asignacion?.[c.id] || 'Monstruos'
    c.aliadoPj = Array.isArray(fac.aliadasPj) && fac.aliadasPj.includes(c.faccion) // criterio nuestro: facción aliada de los PJ, pelea a su lado
    // Refuerzos (criterio nuestro): el tipo de monstruo entra en la ronda N (1 = desde el inicio).
    const llega = Math.floor(Number(o.refuerzos?.[c.id]) || 1)
    c.llega = Math.max(1, Math.min(20, llega))
    c.ausente = c.llega > 1
  })
  const hostil = (a, b) => a !== b && (!!a.aliadoPj !== !!b.aliadoPj || (a.faccion !== b.faccion && enemistades.some(([x, y]) => (x === a.faccion && y === b.faccion) || (y === a.faccion && x === b.faccion))))
  const malos = cs.filter((c) => c.bando === 'monstruo' && !c.aliadoPj) // los monstruos contra los que pelea el grupo (sin los aliados de los PJ)
  const mapa = o.mapa && o.mapa.cols > 0 && o.mapa.rows > 0 ? o.mapa : null
  const COLS = mapa ? mapa.cols : 1
  const ROWS = mapa ? mapa.rows : 1
  const lado = { pj: 0, monstruo: 0 }
  const usadas = new Set() // casillas ya tomadas al colocar: una ficha por casilla
  cs.forEach((c) => {
    const p = mapa?.posiciones?.[c.nombre]
    c.pos = mapa ? (p ? { x: p.x, y: p.y } : posicionPorDefecto(c.bando, lado[c.bando], COLS, ROWS)) : { x: 0, y: 0 }
    if (mapa) { c.pos = celdaLibreCerca(mapa.terreno, COLS, ROWS, c.pos, usadas); usadas.add(`${c.pos.x},${c.pos.y}`) }
    lado[c.bando] += 1
    c.vel = Math.min(COLS + ROWS, Math.max(1, c.vel || 1))
  })
  const pjs = cs.filter((c) => c.bando === 'pj')
  const mons = cs.filter((c) => c.bando === 'monstruo')
  const contrib = Object.fromEntries(pjs.map((p) => [p.nombre, { hecho: 0, recibido: 0, kills: 0, curado: 0 }]))
  let critActual = false
  let actorActual = ''
  let conjuroActual = null
  const calor = {} // daño recibido por zona: "x,y" → [PJ, monstruos]
  const res = { flechas: 0, pociones: 0, conjurosLanzados: 0, conjurosPerdidos: 0, pifiasConjuro: 0, estabilizaciones: 0 }
  if (!pjs.length || !mons.length) return { ganador: pjs.length ? 'pj' : 'monstruo', rondas: 0, pjs: [], monstruosHuyeron: false, recursos: res, contrib, serie: [{ pj: 1, mon: 1 }], pjsFinal: [] }

  let ronda = 0
  const reg = (texto, extra) => {
    if (!o.registro) return
    const estado = cs.map((c) => ({ nombre: c.nombre, bando: c.bando, x: c.pos.x, y: c.pos.y, pg: c.pg, pgMax: c.pgMax, caido: !!c.moribundo, muerto: !!c.muerto, huyo: !!c.huyo, dormido: !!c.dormido, ausente: !!c.ausente }))
    o.registro.push({ ronda, texto, actor: actorActual, ...extra, estado })
  }

  // Movimiento por zonas. Aproximaciones nuestras (las Reglas solo dicen: Melee 1,5 m, Cerca ≈ 9 m = un movimiento, Lejos = lo visible;
  // turno = 1 acción + 1 movimiento, o 2 movimientos sin acción): casilla = una ficha; melee = casilla contigua; Cerca = hasta 2 casillas; a distancia dispara a cualquier zona (sin línea de visión).
  const terr = (x, y) => mapa?.terreno?.[y]?.[x] || 'l' // l libre, c cobertura, m muro, e paso estrecho
  const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
  const ocupa = (c) => vivo(c) && !c.moribundo
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  const alcanceDesde = (c, pasos) => {
    const out = [{ x: c.pos.x, y: c.pos.y, pasos: 0 }]
    if (!mapa) return out
    const vistos = new Set([`${c.pos.x},${c.pos.y}`])
    let frontera = [c.pos]
    for (let p = 1; p <= pasos && frontera.length; p++) {
      const sig = []
      for (const f of frontera) {
        for (const [dx, dy] of DIRS) {
          const nx = f.x + dx
          const ny = f.y + dy
          const key = `${nx},${ny}`
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || vistos.has(key)) continue
          const t = terr(nx, ny)
          if (t === 'm') continue
          if (t === 'e' && cs.some((x) => x !== c && ocupa(x) && x.pos.x === nx && x.pos.y === ny)) continue
          vistos.add(key)
          sig.push({ x: nx, y: ny })
          if (!cs.some((x) => x !== c && ocupa(x) && x.pos.x === nx && x.pos.y === ny)) out.push({ x: nx, y: ny, pasos: p }) // se pasa por las casillas ocupadas, pero no se termina el movimiento en ellas
        }
      }
      frontera = sig
    }
    return out
  }
  // Una ficha por casilla: en un paso estrecho solo cabe una, y el cuerpo a cuerpo es contra las casillas contiguas.
  // Línea de visión (criterio nuestro): un muro entre dos zonas bloquea los ataques y conjuros a distancia; el cuerpo a cuerpo no la necesita.
  const visible = (a, b) => {
    if (!mapa || o.lineaVision === false) return true
    const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n)
      const y = Math.round(a.y + ((b.y - a.y) * i) / n)
      if (terr(x, y) === 'm') return false
    }
    return true
  }
  const dentroAlcance = (pos, obj, alcZ) => {
    if (alcZ > MELEE && !visible(pos, obj.pos)) return false
    return cheb(pos, obj.pos) <= alcZ
  }
  const hayCelda = (celdas, obj, alcZ) => celdas.some((k) => dentroAlcance(k, obj, alcZ))
  const mover = (c, k) => {
    if (k.x === c.pos.x && k.y === c.pos.y) return
    c.pos = { x: k.x, y: k.y }
    reg(`${c.nombre} se mueve a la zona ${k.x + 1},${k.y + 1}`)
  }
  const acercarA = (c, obj, alcZ, celdas) => {
    const ok = celdas.filter((k) => dentroAlcance(k, obj, alcZ)).sort((a, b) => a.pasos - b.pasos)
    if (ok.length) mover(c, ok[0])
  }
  const distDesde = (pos) => {
    const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(Infinity))
    dist[pos.y][pos.x] = 0
    let fr = [pos]
    while (fr.length) {
      const sig = []
      for (const f of fr) {
        for (const [dx, dy] of DIRS) {
          const nx = f.x + dx
          const ny = f.y + dy
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || dist[ny][nx] !== Infinity || terr(nx, ny) === 'm') continue
          dist[ny][nx] = dist[f.y][f.x] + 1
          sig.push({ x: nx, y: ny })
        }
      }
      fr = sig
    }
    return dist
  }
  const avanzar = (c, obj, celdas) => {
    const dist = distDesde(obj.pos)
    const mejor = [...celdas].sort((a, b) => dist[a.y][a.x] - dist[b.y][b.x] || a.pasos - b.pasos)[0]
    if (mejor && dist[mejor.y][mejor.x] < dist[c.pos.y][c.pos.x]) mover(c, mejor)
  }
  const masCercano = (lista, c) => {
    const m = Math.min(...lista.map((x) => cheb(x.pos, c.pos)))
    const cands = lista.filter((x) => cheb(x.pos, c.pos) === m)
    return cands[Math.floor(rng() * cands.length)]
  }
  const elegir = (lista, modo, c) => {
    if (!lista.length) return null
    if (modo === 'debil') return lista.reduce((a, b) => (b.pg < a.pg ? b : a))
    if (modo === 'cercano') return masCercano(lista, c)
    if (modo === 'amenaza') return lista.reduce((a, b) => (b.nv > a.nv || (b.nv === a.nv && b.pg < a.pg) ? b : a))
    if (modo === 'lanzador') {
      const casters = lista.filter((x) => x.conjuros?.length)
      return casters.length ? casters.reduce((a, b) => (b.pg < a.pg ? b : a)) : lista.reduce((a, b) => (b.pg < a.pg ? b : a))
    }
    return lista[Math.floor(rng() * lista.length)]
  }
  let sorpresaActiva = false // durante el turno de sorpresa de los PJ los blancos están «desprevenidos»
  let enSorpresa = false // turno de sorpresa de cualquier bando
  const caDe = (c) => {
    if (!c.buff || ronda > c.buff.hasta) return c.ca
    return c.buff.fija != null ? Math.max(c.ca, c.buff.fija) : c.ca + c.buff.suma
  }

  const danar = (obj, cant, de) => {
    if (cant <= 0 || obj.muerto) return
    obj.dormido = false
    const real = Math.min(cant, obj.pg)
    if (obj.bando === 'pj') contrib[obj.nombre].recibido += real
    else if (de?.bando === 'pj') { contrib[de.nombre].hecho += real; if (real >= obj.pg) contrib[de.nombre].kills += 1 }
    obj.pg = Math.max(0, obj.pg - cant)
    if (mapa) { const k = `${obj.pos.x},${obj.pos.y}`; const h = calor[k] || (calor[k] = [0, 0]); h[obj.bando === 'pj' ? 0 : 1] += real }
    reg(`${obj.nombre} recibe ${cant} de daño (${obj.pg}/${obj.pgMax} PG)`, { evento: 'dano', a: obj.nombre, dano: real, critico: critActual })
    if (obj.concentra && obj.pg > 0) probarConcentracion(obj)
    if (obj.pg === 0) {
      if (obj.bando === 'pj') {
        if (!obj.moribundo) {
          obj.moribundo = true; obj.estable = false; obj.contador = Math.max(1, d(rng, 4) + (obj.modC || 0))
          reg(`${obj.nombre} cae a 0 PG: moribundo, muere en ${obj.contador} ronda(s)`, { evento: 'caida', a: obj.nombre })
        }
      } else { obj.muerto = true; reg(`${obj.nombre} muere`, { evento: 'muerte', a: obj.nombre }) }
    }
  }
  const curar = (obj, cant, por) => {
    if (obj.muerto || obj.pg >= obj.pgMax) return
    const antes = obj.pg
    obj.pg = Math.min(obj.pgMax, obj.pg + cant)
    if (por && contrib[por.nombre]) contrib[por.nombre].curado += obj.pg - antes
    reg(`${obj.nombre} recupera ${cant} PG (${obj.pg}/${obj.pgMax})`, { evento: 'cura', a: obj.nombre, cura: obj.pg - antes, conjuro: conjuroActual?.nombre || null, de: por?.nombre })
    if (obj.moribundo && obj.pg > 0) { obj.moribundo = false; obj.estable = false; obj.contador = 0 }
  }

  // Peligros (criterio nuestro salvo lo que cita la pestaña Reglas): oscuridad total = desventaja en tareas de vista (aquí, ataques de los PJ);
  // caída = 1d6 por cada 3 m (Reglas); trampa/veneno = salvación + efecto que fija quien arma el escenario (los venenos de CS2 traen sus valores).
  const oscuro = (c) => c.bando === 'pj' && peligros.some((h) => h.tipo === 'oscuridad' && Math.max(1, ronda) >= (h.desde || 1))
  const terminarConcentracion = (c, motivo) => {
    const k = c.concentra
    if (!k) return
    c.concentra = null
    if (k.objetivo && k.objetivo.paralizadoPor === c.nombre) { k.objetivo.paralizado = 0; k.objetivo.paralizadoPor = null; k.objetivo.paralizadoSalva = null }
    reg(`${c.nombre} deja de concentrarse en ${k.conj.nombre}${motivo ? ` (${motivo})` : ''}`)
  }
  // Reglas: al empezar tu turno o al recibir daño repites la prueba de lanzamiento; si fallas termina (con 1 natural pierdes el conjuro).
  const probarConcentracion = (c) => {
    const k = c.concentra
    if (!k) return true
    const r = d(rng, 20)
    const ok = r === 20 || (r !== 1 && r + k.conj.bono >= k.conj.cd)
    reg(`${c.nombre} mantiene la concentración de ${k.conj.nombre}: d20=${r} ${k.conj.bono >= 0 ? '+' : ''}${k.conj.bono} vs CD ${k.conj.cd} → ${ok ? 'sigue' : 'se rompe'}`)
    if (!ok) { if (r === 1) k.conj.perdido = true; terminarConcentracion(c) } else k.ultima = r + k.conj.bono
    return ok
  }
  const afectadosPor = (quien) => cs.filter((c) => vivo(c) && (quien === 'todos' || (quien === 'monstruo' ? c.bando === 'monstruo' : c.bando === 'pj')))
  const aplicarPeligro = (h) => {
    if (h.tipo === 'caida') {
      const dados = Math.max(1, Math.round((h.metros || 3) / 3))
      reg(`Peligro: caída de ${h.metros || 3} m (${dados}d6 por cada afectado)`)
      afectadosPor(h.quien || 'pj').forEach((c) => danar(c, rollDiceExpr(`${dados}d6`, 1, rng)?.total || 0, null))
    } else if (h.tipo === 'trampa') {
      reg(`Peligro: ${h.nombre || 'trampa'} (${h.salva === 'D' ? 'DES' : 'CON'} CD ${h.cd})`)
      afectadosPor(h.quien || 'pj').forEach((c) => {
        const mod = h.salva === 'D' ? (c.modD || 0) : (c.modC || 0)
        const t = d(rng, 20) + mod
        const ok = t >= h.cd
        reg(`${c.nombre}: salvación ${h.salva === 'D' ? 'DES' : 'CON'} ${t} vs CD ${h.cd} → ${ok ? 'se libra' : 'sufre el efecto'}`, { a: c.nombre })
        if (ok) return
        if (h.efecto === 'dano') danar(c, rollDiceExpr(h.dano || '1d6', 1, rng)?.total || 0, null)
        else if (h.efecto === 'cero') danar(c, c.pg, null)
        else if (h.efecto === 'paralisis') c.paralizado = h.horas ? Infinity : Math.max(1, rollDiceExpr(h.dado || '1d4', 1, rng)?.total || 1)
      })
    }
  }

  const atacar = (atacante, atq, obj, ventaja, multDano = 1) => {
    if (obj.imagenes > 0 && ronda <= obj.imagenesHasta) { obj.imagenes -= 1; reg(`${atacante.nombre} ataca a ${obj.nombre}: falla y se evapora una imagen`, { de: atacante.nombre, a: obj.nombre, evento: 'ataque', impacta: false }); return }
    if (ventaja && enSorpresa && obj.noSorprendible) ventaja = false
    const cubierto = terr(obj.pos.x, obj.pos.y) === 'c'
    if (!atq.rango && atacante.bando === 'monstruo' && obj.frenesiHasta > 0 && ronda <= obj.frenesiHasta) ventaja = true // frenesí del PJ: los enemigos tienen ventaja en melee
    const oscura = oscuro(atacante)
    const asustado = atacante.desvHasta > 0 && ronda <= atacante.desvHasta
    const desv = cubierto || oscura || asustado
    const modo = ventaja && !desv ? 'ventaja' : desv && !ventaja ? 'desventaja' : 'normal'
    const motivoDesv = [cubierto && 'cobertura', oscura && 'oscuridad', asustado && 'miedo'].filter(Boolean).join(', ')
    const bonoArma = atacante.buffArma && ronda <= atacante.buffArma.hasta ? atacante.buffArma : null
    const modAtq = atq.mod + (bonoArma?.atq || 0)
    const r1 = d(rng, 20)
    const r = modo === 'normal' ? r1 : modo === 'ventaja' ? Math.max(r1, d(rng, 20)) : Math.min(r1, d(rng, 20))
    const auto = !!(atacante.agarre?.auto && obj.agarrado?.por === atacante.nombre) // «impacta automáticamente» a quien tiene agarrado
    const impacta = auto || r === 20 || (r !== 1 && r + modAtq >= caDe(obj))
    reg(`${atacante.nombre} ataca a ${obj.nombre} con ${atq.nombre}: d20=${r}${modo === 'normal' ? '' : ` (${modo}${motivoDesv ? `, ${motivoDesv}` : ''})`} ${modAtq >= 0 ? '+' : ''}${modAtq} vs CA ${caDe(obj)} → ${auto ? 'impacta (agarrado)' : impacta ? (r === 20 ? 'crítico' : 'impacta') : 'falla'}`, { de: atacante.nombre, a: obj.nombre, evento: 'ataque', impacta, critico: r === 20 })
    if (!impacta) return
    const mult = r === 20 ? 2 : 1
    if (atacante.bando === 'pj' && obj.soloMagico && !atq.magica) { reg(`${obj.nombre} solo recibe daño mágico: sin efecto`); return }
    if (atacante.bando === 'pj' && obj.soloElem) { reg(`${obj.nombre} solo recibe daño de ${obj.soloElem}: el arma no le hace nada`); return }
    const frenesi = atacante.frenesiHasta > 0 && ronda <= atacante.frenesiHasta && !atq.rango ? 2 : 1
    let dmg = rollDiceExpr(atq.dado, mult * multDano * frenesi, rng)?.total || 0
    if (bonoArma) dmg += (bonoArma.dano || 0) + (bonoArma.dadoExtra ? rollDiceExpr(bonoArma.dadoExtra, mult, rng)?.total || 0 : 0)
    if (atacante.bando === 'pj' && atacante.claseKey === 'ladron' && sorpresaActiva && !obj.noSorprendible) {
      const lado = atq.dado.match(/d(\d+)/i)?.[1]
      if (lado) dmg += rollDiceExpr(`${atacante.furtivo ?? 1 + Math.floor(atacante.nivel / 2)}d${lado}`, mult, rng)?.total || 0
    }
    if (atacante.bando === 'monstruo' && atacante.furia && ronda <= atacante.furiaHasta) dmg += rollDiceExpr(atacante.furia.dado, mult, rng)?.total || 0
    critActual = r === 20
    danar(obj, dmg, atacante)
    critActual = false
    const ag = atacante.agarre
    if (ag && atacante.bando === 'monstruo' && obj.bando === 'pj' && !obj.muerto && !obj.agarrado) {
      const t = d(rng, 20) + (obj.modF || 0)
      reg(`${obj.nombre}: FUE ${t} vs CD ${ag.cd} → ${t >= ag.cd ? 'se zafa' : `queda agarrado por ${atacante.nombre}`}`, { de: atacante.nombre, a: obj.nombre })
      if (t < ag.cd) obj.agarrado = { por: atacante.nombre, cd: ag.cd }
    }
    const v = atacante.veneno
    if (v && atacante.bando === 'monstruo' && obj.bando === 'pj' && !obj.muerto) {
      const salva = d(rng, 20) + (obj.modC || 0) >= v.cd
      if (!salva) {
        reg(`${obj.nombre} falla la salvación de CON contra el veneno de ${atacante.nombre}`)
        if (v.tipo === 'dano') danar(obj, rollDiceExpr(v.dado, 1, rng)?.total || 0, atacante)
        else if (v.tipo === 'cero') { if (v.dado) obj.venenoCero = Math.max(1, rollDiceExpr(v.dado, 1, rng)?.total || 1); else danar(obj, obj.pg, atacante) }
        else if (v.tipo === 'paralisis') obj.paralizado = v.horas ? Infinity : (rollDiceExpr(v.dado, 1, rng)?.total || 1)
      }
    }
  }

  // Iniciativa
  const iniMon = d(rng, 20) + Math.max(...mons.map((m) => m.modD || 0))
  // Táctica «quién actúa primero» (criterio nuestro): se reparten las mismas tiradas de iniciativa de los PJ, pero los lanzadores (o los de melee) toman las más altas.
  const tiradasPj = pjs.map((p) => d(rng, 20) + (p.modD || 0))
  if (estr.orden === 'lanzadores' || estr.orden === 'melee') {
    const sorted = [...tiradasPj].sort((a, b) => b - a)
    const pref = (p) => { const l = p.conjuros?.length ? 1 : 0; return estr.orden === 'lanzadores' ? -l : l }
    const idx = pjs.map((_, k) => k).sort((a, b) => pref(pjs[a]) - pref(pjs[b]) || tiradasPj[b] - tiradasPj[a])
    idx.forEach((k, pos) => { tiradasPj[k] = sorted[pos] })
  }
  const orden = [
    ...pjs.map((p, k) => ({ c: p, v: tiradasPj[k], pri: 1 })),
    ...mons.map((m) => ({ c: m, v: iniMon, pri: 0 })),
  ].sort((a, b) => b.v - a.v || b.pri - a.pri).map((x) => x.c)

  reg(`Iniciativa: ${orden.map((c) => c.nombre).join(' → ')}${o.sorpresa !== 'ninguna' ? ` (sorpresa: ${o.sorpresa === 'pj' ? 'los PJ' : 'los monstruos'})` : ''}`, { evento: 'iniciativa', orden: orden.map((c) => c.nombre) })
  const totalMon = malos.length
  let mitadMon = false
  let mitadSolo = false
  let monstruosHuyeron = false
  let monstruosRindieron = false
  const chequeoMoral = () => {
    if (!o.moral) return
    const activos = malos.filter(vivo)
    if (!activos.length || activos.some((m) => m.sinMoral || m.tactica?.valiente || (m.furiaUsada && m.furia))) return
    const r = d(rng, 20) + (activos[0].modS || 0)
    // Reglas: fallar SAB CD 15 = huyen. «Rendirse» es una variante nuestra (criterio nuestro): el resultado en el combate es el mismo, pero se cuentan aparte.
    const rinde = o.moralModo === 'rendirse'
    reg(`Moral de los monstruos: d20=${r - (activos[0].modS || 0)} ${(activos[0].modS || 0) >= 0 ? '+' : ''}${activos[0].modS || 0} vs CD ${CD_MORAL} → ${r < CD_MORAL ? (rinde ? 'se rinden' : 'huyen') : 'aguantan'}`)
    if (r < CD_MORAL) { activos.forEach((m) => { m.huyo = true; if (rinde) m.rindio = true }); monstruosHuyeron = true; if (rinde) monstruosRindieron = true }
  }
  const revisarMoral = () => {
    const umbral = Math.min(0.5, ...malos.map((m) => m.tactica?.moralFraccion ?? 0.5))
    if (totalMon === 1) {
      const m = malos[0]
      if (!mitadSolo && vivo(m) && m.pg <= m.pgMax * (1 - umbral)) { mitadSolo = true; chequeoMoral() }
      return
    }
    if (!mitadMon && malos.filter((m) => !vivo(m) && !m.ausente).length >= totalMon * umbral) { mitadMon = true; chequeoMoral() }
  }
  let retirada = false
  const finalizado = () => retirada || !pjs.some(enPie) || !malos.some((m) => vivo(m) || m.ausente)
  const pgPjIni = pjs.reduce((a, p) => a + p.pg, 0) || 1
  const pgMonIni = malos.reduce((a, m) => a + m.pg, 0) || 1
  const serie = []
  const foto = () => serie.push({ pj: pjs.reduce((a, p) => a + (p.muerto ? 0 : p.pg), 0) / pgPjIni, mon: malos.reduce((a, m) => a + (vivo(m) ? m.pg : 0), 0) / pgMonIni })
  foto()

  // Conjuros de monstruos: usan 1 conjuro por «conjuro +N» del Bestiario (criterio nuestro: prefieren matar > curar > daño de área/individual > paralizar;
  // los lanzadores gastan el turno en el conjuro y, si fallan la tirada, pierden ese conjuro el resto del combate).
  // Blancos de poderes y conjuros de un monstruo: los PJ y los monstruos de facciones enemigas (sin enemistades, solo los PJ).
  const blancosDe = (c) => [...(c.aliadoPj ? [] : pjs.filter(enPie)), ...mons.filter((m) => vivo(m) && !m.muerto && hostil(c, m))]
  const nivelDe = (x) => x.nivel ?? x.nv ?? 0
  const lanzarMonstruo = (c) => {
    let hizo = false
    for (let i = 0; i < c.lanzaN; i++) {
      const objetivos = blancosDe(c)
      if (!objetivos.length) break
      const disp = c.conjuros.filter((s) => !s.perdido)
      const alc1 = alcanceDesde(c, c.vel)
      const alcanzables = (s) => objetivos.filter((p) => hayCelda(alc1, p, alcanceZonas(s.alcance)))
      const heridos = mons.filter((m) => vivo(m) && !hostil(c, m) && m.pg <= m.pgMax / 2)
      const prom = (s) => promedioDado(s.dado) * (s.area ? Math.min(2, alcanzables(s).length) : 1)
      let conj = disp.find((s) => s.tipo === 'mata-salva' && alcanzables(s).some((p) => nivelDe(p) <= s.hastaNv))
        || (heridos.length ? disp.find((s) => s.tipo === 'cura') : null)
        || disp.filter((s) => s.tipo === 'dano' && alcanzables(s).length).sort((a, b) => prom(b) - prom(a))[0]
        || disp.find((s) => s.tipo === 'paraliza' && alcanzables(s).some((p) => !p.paralizado))
        || (c.ataques.length && !c.buffArmaUsado && ronda <= 1 ? disp.find((s) => s.tipo === 'buff-arma') : null)
      if (!conj) break
      const r = d(rng, 20)
      const exito = r === 20 || (r !== 1 && r + c.lanzaBono >= conj.cd)
      reg(`${c.nombre} lanza ${conj.nombre}: d20=${r} ${c.lanzaBono >= 0 ? '+' : ''}${c.lanzaBono} vs CD ${conj.cd} → ${exito ? 'éxito' : 'falla y pierde el conjuro'}`, { evento: 'conjuro', conjuro: conj.nombre, ctipo: conj.tipo, de: c.nombre })
      hizo = true
      if (!exito) { conj.perdido = true; continue }
      const mult = r === 20 ? 2 : 1
      const modoObj = c.tactica?.objetivo || o.objetivoMonstruos
      if (conj.tipo === 'dano') {
        const cand = alcanzables(conj)
        const principal = elegir(cand, modoObj, c)
        acercarA(c, principal, alcanceZonas(conj.alcance), alc1)
        const objs = conj.area ? (mapa ? objetivos.filter((p) => cheb(p.pos, principal.pos) <= 1) : [...objetivos].sort((a, b) => a.pg - b.pg).slice(0, AREA_MAX)) : [principal]
        objs.forEach((p) => { reg(`${c.nombre} → ${p.nombre}`, { de: c.nombre, a: p.nombre, evento: 'conjuroObjetivo', conjuro: conj.nombre, ctipo: 'dano', area: !!conj.area }); if (p.bando !== 'pj' && p.inmune?.includes(conj.elem)) { reg(`${p.nombre} es inmune al daño de ${conj.elem}: sin efecto`); return } danar(p, rollDiceExpr(conj.dado, mult, rng)?.total || 0, c) })
      } else if (conj.tipo === 'mata-salva') {
        const p = alcanzables(conj).filter((x) => nivelDe(x) <= conj.hastaNv).sort((a, b) => b.pg - a.pg)[0]
        if (p) {
          const t = d(rng, 20) + (p.modC || 0)
          reg(`${p.nombre}: salvación CON ${t} vs CD ${conj.cdSalva} → ${t >= conj.cdSalva ? 'resiste' : 'cae a 0 PG'}`, { de: c.nombre, a: p.nombre })
          if (t < conj.cdSalva) danar(p, p.pg, c)
        }
      } else if (conj.tipo === 'cura') {
        const h = heridos.reduce((a, b) => (b.pg / b.pgMax < a.pg / a.pgMax ? b : a))
        h.pg = Math.min(h.pgMax, h.pg + (rollDiceExpr(conj.dado, mult, rng)?.total || 0))
        reg(`${h.nombre} recupera PG (${h.pg}/${h.pgMax})`, { evento: 'cura', a: h.nombre, de: c.nombre })
      } else if (conj.tipo === 'paraliza') {
        const p = alcanzables(conj).find((x) => !x.paralizado)
        if (p) { p.paralizado = Math.max(1, rollDiceExpr(conj.dado, 1, rng)?.total || 1); reg(`${p.nombre} queda paralizado ${p.paralizado} ronda(s)`, { de: c.nombre, a: p.nombre }) }
      } else if (conj.tipo === 'buff-arma') {
        c.buffArma = { atq: 0, dano: 0, dadoExtra: conj.dadoExtra, hasta: ronda + conj.rondas - 1 }
        c.buffArmaUsado = true
        reg(`${c.nombre} prende en llamas sus armas (+${conj.dadoExtra} de daño, ${conj.rondas} rondas)`)
        break
      }
    }
    return hizo
  }

  // ---- mapa por zonas (cada zona ≈ «cerca»; misma zona = rango melee) ----
  const turnoMonstruo = (c, ventaja) => {
    if (c.furia && !c.furiaUsada) { reg(`${c.nombre} entra en furia`); c.furiaUsada = true; c.furiaHasta = ronda + c.furia.rondas - 1 }
    if (c.regenera && c.pg < c.pgMax) {
      const cura = rollDiceExpr(c.regenera, 1, rng)?.total || 0
      c.pg = Math.min(c.pgMax, c.pg + cura)
      reg(`${c.nombre} regenera ${cura} PG (${c.pg}/${c.pgMax})`)
    }
    const objetivos = c.aliadoPj ? [] : pjs.filter(enPie)
    const blancos = [...objetivos, ...mons.filter((m) => vivo(m) && hostil(c, m))] // PJ y monstruos de facciones enemigas
    if (c.aliento && !c.alientoUsado) {
      const area = blancos.filter((p) => dentroAlcance(c.pos, p, 2))
      if (area.length >= 2) {
        c.alientoUsado = true
        reg(`${c.nombre} usa su aliento sobre ${area.length} ${area.every((p) => p.bando === 'pj') ? 'PJ' : 'objetivos'}`)
        area.forEach((p) => {
          const t = d(rng, 20) + (p.modD || 0)
          reg(`${p.nombre}: salvación DES ${t} vs CD ${c.aliento.cd} → ${t >= c.aliento.cd ? 'se libra' : 'recibe el daño'}`, { de: c.nombre, a: p.nombre })
          if (t < c.aliento.cd) danar(p, rollDiceExpr(c.aliento.dado, 1, rng)?.total || 0, c)
        })
        return
      }
    }
    if (c.chillido && !c.chillidoUsado) { // criterio nuestro: lo usa una vez, en cuanto hay PJ a rango doble cerca
      const area = blancos.filter((p) => dentroAlcance(c.pos, p, 2))
      if (area.length) {
        c.chillidoUsado = true
        reg(`${c.nombre} suelta su chillido sobre ${area.length} ${area.every((p) => p.bando === 'pj') ? 'PJ' : 'objetivos'}`)
        area.forEach((p) => {
          const t = d(rng, 20) + (p.modS || 0)
          const ok = t >= c.chillido.cd
          reg(`${p.nombre}: salvación SAB ${t} vs CD ${c.chillido.cd} → ${ok ? 'resiste' : 'queda con desventaja'}`, { de: c.nombre, a: p.nombre })
          if (!ok) p.desvHasta = ronda + (rollDiceExpr(c.chillido.dado, 1, rng)?.total || 1) - 1
        })
        return
      }
    }
    if (c.conjuros?.length && c.lanzaN > 0 && lanzarMonstruo(c)) return
    if (c.carga && mapa && objetivos.length && c.ataques.some((a) => !a.rango)) {
      // Carga (Bestiario): mueve hasta doble cerca en línea recta y hace 1 ataque con el daño multiplicado. Solo con mapa y si no empezó en melee.
      const alc2 = alcanceDesde(c, 2 * c.vel)
      const cargables = objetivos.filter((p) => !dentroAlcance(c.pos, p, MELEE) && hayCelda(alc2, p, MELEE))
      if (cargables.length) {
        const obj = elegir(cargables, c.tactica?.objetivo || o.objetivoMonstruos, c)
        reg(`${c.nombre} carga contra ${obj.nombre} (daño ×${c.carga.mult})`)
        acercarA(c, obj, MELEE, alc2)
        atacar(c, c.ataques.find((a) => !a.rango), obj, ventaja, c.carga.mult)
        return
      }
    }
    if (!blancos.length || !c.ataques.length) return
    const alcZ = c.ataques.some((a) => !a.rango) ? MELEE : 99
    const alc1 = alcanceDesde(c, c.vel)
    const candidatos = blancos.filter((p) => hayCelda(alc1, p, alcZ))
    if (!candidatos.length) { avanzar(c, masCercano(blancos, c), alcanceDesde(c, 2 * c.vel)); return }
    const modoObj = c.tactica?.objetivo || o.objetivoMonstruos
    if (c.tactica?.espera && mapa && mons.filter(vivo).length > totalMon / 2 && !blancos.some((p) => dentroAlcance(c.pos, p, alcZ))) {
      reg(`${c.nombre} espera atrás mientras su grupo combate`)
      return
    }
    acercarA(c, elegir(candidatos, modoObj, c), alcZ, alc1)
    for (const a of c.ataques) {
      for (let i = 0; i < a.n; i++) {
        const posibles = blancos.filter(vivo).filter((p) => !p.moribundo).filter((p) => dentroAlcance(c.pos, p, a.rango ? 99 : MELEE))
        const obj = elegir(posibles, modoObj, c)
        if (!obj) break
        atacar(c, a, obj, ventaja)
      }
    }
  }

  const turnoPj = (c, ventaja) => {
    const enemigos = malos.filter(vivo)
    // Concentración: repite la prueba al empezar el turno (Reglas) y aplica el daño por ronda de «Flecha ácida».
    if (c.concentra) {
      if (!vivo(c.concentra.objetivo)) terminarConcentracion(c, 'el objetivo ya no está')
      else if (probarConcentracion(c) && c.concentra?.conj.tipo === 'concentra-dano') danar(c.concentra.objetivo, rollDiceExpr(c.concentra.conj.dado, 1, rng)?.total || 0, c)
    }
    // Agarrado (Bestiario): su turno se va en una prueba de FUE para liberarse (criterio nuestro: gasta la acción).
    if (c.agarrado) {
      const g = cs.find((x) => x.nombre === c.agarrado.por)
      if (!g || !vivo(g) || g.dormido || g.paralizado) c.agarrado = null
      else {
        const t = d(rng, 20) + (c.modF || 0)
        reg(`${c.nombre} intenta liberarse de ${g.nombre}: FUE ${t} vs CD ${c.agarrado.cd} → ${t >= c.agarrado.cd ? 'se libera' : 'sigue agarrado'}`, { de: c.nombre, a: g.nombre })
        if (t >= c.agarrado.cd) c.agarrado = null
        return
      }
    }
    // Frenesí del Anillo de Ramlaat: doble daño cuerpo a cuerpo 5 rondas, sin conjuros y con los enemigos en ventaja (una vez por descanso).
    if (c.frenesi && !c.frenesiUsado && enemigos.length && ronda >= 1 && c.ataques.some((a) => !a.rango)) {
      c.frenesiUsado = true
      c.frenesiHasta = ronda + c.frenesi.rondas - 1
      reg(`${c.nombre} entra en frenesí (daño doble en melee ${c.frenesi.rondas} rondas, sin conjuros)`)
    }
    const frenetico = c.frenesiHasta > 0 && ronda <= c.frenesiHasta
    const heridos = pjs.filter((p) => !p.muerto && p.pg < p.pgMax)
    const alc1 = alcanceDesde(c, c.vel)
    // Beber una poción no consume la acción: primero a un aliado moribundo (a rango melee), si no a sí mismo si está muy herido.
    const caido = pjs.find((p) => p.moribundo && !p.muerto && dentroAlcance(c.pos, p, MELEE))
    if (caido && c.pociones.length) {
      reg(`${c.nombre} da una poción a ${caido.nombre}`)
      curar(caido, rollDiceExpr(c.pociones.shift().dado || dadoPocion(caido.nivel), 1, rng)?.total || 0, c)
      res.pociones += 1
    } else if (c.pg <= c.pgMax / 3 && c.pociones.length) {
      reg(`${c.nombre} bebe una poción`)
      curar(c, rollDiceExpr(c.pociones.shift().dado || dadoPocion(c.nivel), 1, rng)?.total || 0, c)
      res.pociones += 1
    }
    // Conjuros (solo los que tienen un blanco al alcance, moviéndose una vez si hace falta)
    const disponibles = frenetico ? [] : c.conjuros.filter((s) => !s.perdido && !s.usadoUnaVez)
    const umbralCura = { pronto: 0.75, normal: 0.5, tarde: 0 }[estr.curar] ?? 0.5
    const graves = heridos.filter((p) => p.pg <= p.pgMax * umbralCura)
    const gravesCerca = graves.filter((p) => dentroAlcance(c.pos, p, 2))
    const gravesAlcance = graves.filter((p) => hayCelda(alc1, p, MELEE))
    // A quién curar primero (criterio nuestro): el más herido, o los lanzadores antes que el resto.
    const elegirCura = (lista) => {
      const base = estr.curaA === 'lanzadores' && lista.some((p) => p.conjuros?.length) ? lista.filter((p) => p.conjuros?.length) : lista
      return base.reduce((a, b) => (b.pg / b.pgMax < a.pg / a.pgMax ? b : a))
    }
    let conj = disponibles.find((s) => s.tipo === 'cura-masa' && gravesCerca.length >= 2)
      || disponibles.find((s) => (s.tipo === 'cura' || s.tipo === 'cura-total') && gravesAlcance.length)
    const dormibles = enemigos.filter((m) => m.nv <= 2 && !m.dormido && dentroAlcance(c.pos, m, 2))
    if (!conj && !c.buffActivo) conj = disponibles.find((s) => (s.tipo === 'buff-ca' || s.tipo === 'imagenes') && enemigos.length && ronda <= 1)
    if (!conj) conj = disponibles.find((s) => s.tipo === 'dormir' && dormibles.length >= 2)
    if (!conj && !c.buffArmaUsado && enemigos.length && ronda <= 1) conj = disponibles.find((s) => s.tipo === 'buff-arma')
    const enemigosLibres = (s) => enemigos.filter((m) => !m.paralizado && !m.dormido && hayCelda(alc1, m, alcanceZonas(s.alcance)))
    if (!conj && !c.concentra) conj = disponibles.find((s) => s.tipo === 'concentra-para' && enemigosLibres(s).length) || disponibles.find((s) => s.tipo === 'concentra-dano' && enemigos.some((m) => hayCelda(alc1, m, alcanceZonas(s.alcance))))
    const alcanzables = (s) => enemigos.filter((m) => hayCelda(alc1, m, alcanceZonas(s.alcance)))
    if (!conj) conj = disponibles.find((s) => s.tipo === 'mata' && alcanzables(s).some((m) => m.nv <= s.mataHasta))
    // «Guardar para el jefe»: sin un enemigo claramente más fuerte (o sin emergencia) no gastan conjuros de daño.
    const maxNv = Math.max(0, ...enemigos.map((m) => m.nv))
    const minNv = Math.min(99, ...enemigos.map((m) => m.nv))
    const hayJefe = maxNv > minNv || enemigos.length === 1
    const emergencia = pjs.reduce((a, p) => a + p.pg, 0) <= pjs.reduce((a, p) => a + p.pgMax, 0) / 2
    const puedeDano = (s) => estr.conjuros !== 'jefe' || emergencia || (!s.area && hayJefe && alcanzables(s).some((m) => m.nv >= maxNv))
    if (!conj) {
      const danos = disponibles.filter((s) => s.tipo === 'dano' && alcanzables(s).length && puedeDano(s))
      conj = danos.find((s) => s.area && alcanzables(s).length >= 2) || danos.find((s) => !s.area) || danos[0] || null
    }
    // Estabilizar a un aliado moribundo (acción) si no hay curación a mano y se puede llegar a él.
    const sin = pjs.find((p) => p.moribundo && !p.estable && !p.muerto && hayCelda(alc1, p, MELEE))
    if (o.estabilizar && sin && !(conj && (conj.tipo === 'cura' || conj.tipo === 'cura-total' || conj.tipo === 'cura-masa'))) {
      acercarA(c, sin, MELEE, alc1)
      res.estabilizaciones += 1
      const t = d(rng, 20) + (c.modI || 0)
      reg(`${c.nombre} intenta estabilizar a ${sin.nombre}: ${t} vs CD 15 → ${t >= 15 ? 'lo logra' : 'falla'}`, { de: c.nombre, a: sin.nombre })
      if (t >= 15) sin.estable = true
      return
    }
    if (conj) {
      res.conjurosLanzados += 1
      const r1 = conj.auto ? 10 : d(rng, 20) // los conjuros de objetos (anillo) no tiran: salen siempre
      const r = conj.ventaja ? Math.max(r1, d(rng, 20)) : r1
      const exito = !!conj.auto || r === 20 || (r !== 1 && r + conj.bono >= conj.cd)
      if (exito && conj.unaVez) conj.usadoUnaVez = true
      reg(`${c.nombre} lanza ${conj.nombre}: d20=${r} ${conj.bono >= 0 ? '+' : ''}${conj.bono} vs CD ${conj.cd} → ${exito ? 'éxito' : 'falla y pierde el conjuro'}`, { evento: 'conjuro', conjuro: conj.nombre, ctipo: conj.tipo, area: !!conj.area, exito, de: c.nombre })
      conjuroActual = exito ? conj : null
      if (!exito) {
        conj.perdido = true
        res.conjurosPerdidos += 1
        if (r === 1) res.pifiasConjuro += 1
        return
      }
      const mult = r === 20 ? 2 : 1
      const tira = (expr) => rollDiceExpr(expr, mult, rng)?.total || 0
      if (conj.tipo === 'dano') {
        const cand = alcanzables(conj)
        const principal = elegir(estr.conjuros === 'jefe' && !conj.area ? cand.filter((m) => m.nv >= maxNv) : cand, estr.objetivo, c) || elegir(cand, estr.objetivo, c)
        acercarA(c, principal, alcanceZonas(conj.alcance), alc1)
        const objs = conj.area
          ? (mapa ? enemigos.filter((m) => cheb(m.pos, principal.pos) <= 1) : [...enemigos].sort((a, b) => a.pg - b.pg).slice(0, AREA_MAX))
          : [principal]
        objs.forEach((m) => { reg(`${c.nombre} → ${m.nombre}`, { de: c.nombre, a: m.nombre, evento: 'conjuroObjetivo', conjuro: conj.nombre, ctipo: 'dano', area: !!conj.area }); if (conj.elem && m.inmune?.includes(conj.elem)) { reg(`${m.nombre} es inmune al daño de ${conj.elem}: sin efecto`); return } if (m.soloElem && m.soloElem !== conj.elem) { reg(`${m.nombre} solo recibe daño de ${m.soloElem}: sin efecto`); return } if (conj.mataHasta != null && m.nv <= conj.mataHasta) danar(m, m.pg, c); else danar(m, tira(conj.dado), c) })
      } else if (conj.tipo === 'mata') {
        const m = alcanzables(conj).filter((x) => x.nv <= conj.mataHasta).sort((a, b) => b.pg - a.pg)[0]
        if (m) { acercarA(c, m, alcanceZonas(conj.alcance), alc1); danar(m, m.pg, c) }
      } else if (conj.tipo === 'dormir') {
        dormibles.slice(0, c.nivel).forEach((m) => { m.dormido = true; reg(`${m.nombre} se duerme`, { evento: 'conjuroObjetivo', conjuro: conj.nombre, ctipo: 'dormir', de: c.nombre, a: m.nombre }) })
      } else if (conj.tipo === 'cura') {
        const obj = elegirCura(gravesAlcance)
        acercarA(c, obj, MELEE, alc1)
        curar(obj, tira(`${1 + Math.floor(c.nivel / 2)}d6`), c)
      } else if (conj.tipo === 'cura-masa') {
        heridos.filter((p) => dentroAlcance(c.pos, p, 2)).forEach((p) => curar(p, tira(conj.dado), c))
      } else if (conj.tipo === 'cura-total') {
        const obj = elegirCura(gravesAlcance)
        acercarA(c, obj, MELEE, alc1)
        curar(obj, obj.pgMax, c)
        conj.usadoUnaVez = true
      } else if (conj.tipo === 'buff-ca') {
        c.buff = { suma: conj.suma, fija: r === 20 ? conj.fijaCrit : conj.fija, hasta: ronda + conj.rondas - 1 }
        c.buffActivo = true
      } else if (conj.tipo === 'buff-arma') {
        c.buffArma = { atq: conj.atq || 0, dano: conj.dano || 0, dadoExtra: conj.dadoExtra, hasta: ronda + conj.rondas - 1 }
        c.buffArmaUsado = true
      } else if (conj.tipo === 'concentra-para' || conj.tipo === 'concentra-dano') {
        const cand = conj.tipo === 'concentra-para' ? enemigosLibres(conj) : enemigos.filter((m) => hayCelda(alc1, m, alcanceZonas(conj.alcance)))
        const obj = cand.reduce((a, b) => (b.nv > a.nv || (b.nv === a.nv && b.pg > a.pg) ? b : a))
        acercarA(c, obj, alcanceZonas(conj.alcance), alc1)
        c.concentra = { conj, objetivo: obj, ultima: r + conj.bono }
        if (conj.tipo === 'concentra-dano') danar(obj, tira(conj.dado), c)
        else {
          obj.paralizado = Infinity
          obj.paralizadoPor = c.nombre
          obj.paralizadoSalva = obj.nv >= conj.nvSalva ? { atributo: conj.atributo, cd: r + conj.bono } : null
          reg(`${obj.nombre} queda inmovilizado mientras ${c.nombre} se concentre`, { evento: 'conjuroObjetivo', conjuro: conj.nombre, ctipo: 'dormir', de: c.nombre, a: obj.nombre })
        }
      } else if (conj.tipo === 'imagenes') {
        c.imagenes = Math.max(1, Math.floor(c.nivel / 2))
        c.imagenesHasta = ronda + conj.rondas - 1
        c.buffActivo = true
      }
      conjuroActual = null
      return
    }
    // Un lanzador con conjuros de daño sin gastar no se mete a pelear cuerpo a cuerpo (criterio nuestro): se acerca hasta quedar a alcance de conjuro, a 2 casillas del enemigo, y lanza el próximo turno.
    if (mapa && enemigos.length && estr.conjuros !== 'jefe' && disponibles.some((s) => s.tipo === 'dano' || s.tipo === 'concentra-dano')) {
      const objM = masCercano(enemigos, c)
      if (cheb(c.pos, objM.pos) > 2) {
        const dist = distDesde(objM.pos)
        const celdasM = alcanceDesde(c, c.vel).filter((k) => cheb(k, objM.pos) >= 2)
        const mejor = [...celdasM].sort((a, b) => dist[a.y][a.x] - dist[b.y][b.x] || a.pasos - b.pasos)[0]
        if (mejor && dist[mejor.y][mejor.x] < dist[c.pos.y][c.pos.x]) mover(c, mejor)
        return
      }
    }
    const atq = mejorAtaque(c)
    if (!atq || !enemigos.length) return
    const alcZ = atq.rango ? 99 : MELEE
    const candidatos = enemigos.filter((m) => hayCelda(alc1, m, alcZ))
    if (!candidatos.length) { avanzar(c, masCercano(enemigos, c), alcanceDesde(c, 2 * c.vel)); return }
    const obj = elegir(candidatos, estr.objetivo, c)
    acercarA(c, obj, alcZ, alc1)
    if (atq.rango) {
      const clave = /ballesta/i.test(atq.nombre) ? 'ballesta' : 'arco'
      if (c.municion[clave] != null) c.municion[clave] -= 1
      res.flechas += 1
    }
    atacar(c, atq, obj, ventaja)
  }

  // Retirada del grupo (criterio nuestro): si los PG del grupo bajan del umbral y quedan monstruos, abandonan el combate cargando a los caídos.
  const revisarRetirada = () => {
    if (!umbralRetirada || retirada || finalizado() || !malos.some(vivo)) return
    const act = pjs.filter((p) => !p.muerto)
    const max = act.reduce((a, p) => a + p.pgMax, 0) || 1
    const ratio = act.reduce((a, p) => a + p.pg, 0) / max
    if (ratio <= umbralRetirada) {
      retirada = true
      reg(`El grupo se retira (le quedan ${Math.round(ratio * 100)} % de los PG; umbral ${Math.round(umbralRetirada * 100)} %)`, { evento: 'retirada' })
    }
  }

  const turno = (c, ventajaPj, ventajaMon) => {
    if (finalizado()) return
    actorActual = c.nombre
    if (c.bando === 'monstruo') {
      // Un monstruo de NV alto inmovilizado por concentración puede intentar liberarse al empezar su turno (prueba contra la última del lanzador).
      if (c.paralizadoSalva && vivo(c)) {
        const sv = c.paralizadoSalva
        const t = d(rng, 20) + (sv.atributo === 'S' ? c.modS : c.modF) || 0
        reg(`${c.nombre} intenta liberarse: ${sv.atributo === 'S' ? 'SAB' : 'FUE'} ${t} vs ${sv.cd} → ${t >= sv.cd ? 'se libera' : 'sigue inmóvil'}`, { de: c.nombre })
        if (t >= sv.cd) { const lanz = cs.find((x) => x.nombre === c.paralizadoPor); if (lanz?.concentra) lanz.concentra = null; c.paralizado = 0; c.paralizadoPor = null; c.paralizadoSalva = null }
      }
      if (!vivo(c) || c.dormido || c.paralizado) return
      turnoMonstruo(c, ventajaMon)
    } else {
      if (c.concentra && !enPie(c)) terminarConcentracion(c, 'cae')
      if (c.moribundo && !c.muerto && !c.estable && d(rng, 20) === 20) { c.pg = 1; c.moribundo = false; c.contador = 0; reg(`${c.nombre} saca 20 natural y se levanta con 1 PG`) }
      if (!puedeActuar(c)) return
      turnoPj(c, ventajaPj)
    }
    revisarMoral()
    revisarRetirada()
  }

  // Turno de sorpresa: quien sorprende actúa antes de la iniciativa y con ventaja.
  if (o.sorpresa === 'pj' || o.sorpresa === 'monstruos') {
    sorpresaActiva = o.sorpresa === 'pj'
    enSorpresa = true
    const bando = o.sorpresa === 'pj' ? 'pj' : 'monstruo'
    orden.filter((c) => c.bando === bando).forEach((c) => turno(c, o.sorpresa === 'pj', o.sorpresa === 'monstruos'))
    sorpresaActiva = false
    enSorpresa = false
    ronda = 0
  }

  while (ronda < MAX_RONDAS && !finalizado()) {
    ronda += 1
    pjs.forEach((p) => {
      if (p.moribundo && !p.muerto && !p.estable) { p.contador -= 1; if (p.contador <= 0) { p.muerto = true; reg(`${p.nombre} muere desangrado`, { evento: 'muerte', a: p.nombre }) } }
      if (p.paralizado > 0 && p.paralizado !== Infinity) p.paralizado -= 1
      if (p.venenoCero > 0) { p.venenoCero -= 1; if (p.venenoCero === 0 && vivo(p)) danar(p, p.pg) }
    })
    mons.forEach((m) => { if (m.paralizado > 0 && m.paralizado !== Infinity) m.paralizado -= 1 })
    if (!pjs.some(enPie)) break
    reg(`— Ronda ${ronda} —`)
    const llegan = mons.filter((m) => m.ausente && m.llega <= ronda)
    if (llegan.length) {
      llegan.forEach((m) => {
        m.ausente = false
        if (mapa) { // el refuerzo entra en una casilla libre: la más próxima a la que tenía asignada
          const tomadas = new Set(cs.filter((x) => x !== m && x.pg > 0 && !x.huyo && !x.muerto && !x.ausente && !x.moribundo).map((x) => `${x.pos.x},${x.pos.y}`))
          m.pos = celdaLibreCerca(mapa.terreno, COLS, ROWS, m.pos, tomadas)
        }
      })
      reg(`Llegan refuerzos: ${[...new Set(llegan.map((m) => m.base || m.nombre))].join(', ')}`, { evento: 'refuerzos' })
    }
    peligros.filter((h) => (h.tipo === 'caida' || h.tipo === 'trampa') && (h.ronda || 1) === ronda).forEach(aplicarPeligro)
    for (const c of orden) turno(c, false, false)
    foto()
  }

  const pjEnPie = pjs.some(enPie)
  let ganador = 'tablas'
  if (!malos.some(vivo) && pjEnPie) ganador = 'pj'
  else if (!pjEnPie) ganador = 'monstruo'
  else if (retirada) ganador = 'retirada'
  // Si perdieron los PJ, los moribundos sin estabilizar mueren; si ganaron, los moribundos con contador vigente se salvan.
  pjs.forEach((p) => { if (ganador === 'monstruo' && p.moribundo && !p.estable) p.muerto = true })
  return {
    ganador,
    rondas: ronda + (o.sorpresa !== 'ninguna' ? 1 : 0),
    monstruosHuyeron,
    monstruosRindieron,
    pjs: pjs.map((p) => ({ nombre: p.nombre, pgPerdidos: p.pgInicial - p.pg, pgMax: p.pgMax, pgInicial: p.pgInicial, murio: p.muerto, cayo: p.moribundo || p.muerto })),
    recursos: res,
    contrib,
    calor,
    serie,
    pjsFinal: pjs.map((p) => ({
      ...p,
      pg: p.moribundo && !p.muerto ? Math.max(1, p.pg) : p.pg, // aproximación: quien sobrevive moribundo queda con 1 PG
      moribundo: false, estable: false, contador: 0, dormido: false, paralizado: 0, venenoCero: 0, buff: null, buffActivo: false, imagenes: 0, huyo: false,
      concentra: null, buffArma: null, buffArmaUsado: false, frenesiHasta: 0, agarrado: null, desvHasta: 0, paralizadoPor: null, paralizadoSalva: null,
    })),
  }
}

// ---------------------------------------------------------------- muchas simulaciones y lectura de resultados

// Cuántos combates duraron 1, 2, 3… rondas (las de más de 20 se agrupan en la última).
export function histograma(rondas, tope = 20) {
  const h = Array(tope + 1).fill(0)
  rondas.forEach((r) => { h[Math.min(tope, Math.max(0, r))] += 1 })
  return h
}

export function crearAcumulador() {
  return {
    n: 0, victorias: 0, tpk: 0, tablas: 0, retiradas: 0, huidas: 0, rendidos: 0, conMuerte: 0, conCaida: 0, rondasSum: 0, rondas: [],
    rec: { flechas: 0, pociones: 0, conjurosLanzados: 0, conjurosPerdidos: 0, pifiasConjuro: 0, estabilizaciones: 0 },
    porPj: {},
    calor: {},
    serie: { pj: [], mon: [], finPj: 0, finMon: 0 },
  }
}

export function acumular(acc, combatientes, reglas, k, rng) {
  for (let i = 0; i < k; i++) {
    const r = simularCombate(combatientes, reglas, rng)
    acc.n += 1
    if (r.ganador === 'pj') acc.victorias += 1
    else if (r.ganador === 'monstruo') acc.tpk += 1
    else if (r.ganador === 'retirada') acc.retiradas += 1
    else acc.tablas += 1
    if (r.monstruosHuyeron) acc.huidas += 1
    if (r.monstruosRindieron) acc.rendidos += 1
    acc.rondasSum += r.rondas
    acc.rondas.push(r.rondas)
    Object.entries(r.calor || {}).forEach(([k, v]) => { const h = acc.calor[k] || (acc.calor[k] = [0, 0]); h[0] += v[0]; h[1] += v[1] })
    Object.keys(acc.rec).forEach((key) => { acc.rec[key] += r.recursos[key] })
    if (r.pjs.some((p) => p.murio)) acc.conMuerte += 1
    if (r.pjs.some((p) => p.cayo)) acc.conCaida += 1
    r.pjs.forEach((p) => {
      const a = acc.porPj[p.nombre] || (acc.porPj[p.nombre] = { nombre: p.nombre, pgMax: p.pgMax, pgInicial: p.pgInicial, perdidos: 0, muertes: 0, caidas: 0, hecho: 0, recibido: 0, kills: 0, curado: 0 })
      const c = r.contrib[p.nombre] || {}
      a.hecho += c.hecho || 0
      a.recibido += c.recibido || 0
      a.kills += c.kills || 0
      a.curado += c.curado || 0
      a.perdidos += p.pgPerdidos
      if (p.murio) a.muertes += 1
      if (p.cayo) a.caidas += 1
    })
    // Serie de PG por ronda: los combates que terminan antes mantienen su último valor.
    const sr = acc.serie
    const largo = r.serie.length
    while (sr.pj.length < largo) { sr.pj.push(sr.finPj); sr.mon.push(sr.finMon) }
    for (let j = 0; j < sr.pj.length; j++) {
      const f = r.serie[Math.min(j, largo - 1)]
      sr.pj[j] += f.pj
      sr.mon[j] += f.mon
    }
    sr.finPj += r.serie[largo - 1].pj
    sr.finMon += r.serie[largo - 1].mon
  }
  return acc
}

export function resumirAcumulador(acc, combatientes) {
  const total = Math.max(1, acc.n)
  const rondas = [...acc.rondas].sort((a, b) => a - b)
  const prom = acc.rondasSum / total
  const notas = [...new Set(combatientes.flatMap((c) => (c.noSimulado || []).map((t) => `${c.base || c.nombre}: ${t}`)))]
  const resumen = {
    n: total,
    victoria: acc.victorias / total,
    derrota: acc.tpk / total,
    tablas: acc.tablas / total,
    retirada: acc.retiradas / total,
    probMuerte: acc.conMuerte / total,
    probCaida: acc.conCaida / total,
    huidaMonstruos: acc.huidas / total,
    rendicionMonstruos: acc.rendidos / total,
    rondasProm: prom,
    histRondas: histograma(acc.rondas),
    calor: Object.fromEntries(Object.entries(acc.calor).map(([k, v]) => [k, [v[0] / total, v[1] / total]])),
    rondasP90: rondas[Math.min(total - 1, Math.floor(total * 0.9))],
    pjs: Object.values(acc.porPj).map((a) => ({
      nombre: a.nombre,
      pgMax: a.pgMax,
      pgInicial: a.pgInicial,
      pgPerdidosProm: a.perdidos / total,
      pctPerdido: a.perdidos / total / Math.max(1, a.pgInicial),
      probMuerte: a.muertes / total,
      probCaida: a.caidas / total,
      danoHecho: a.hecho / total,
      danoRecibido: a.recibido / total,
      muertesCausadas: a.kills / total,
      curacion: a.curado / total,
    })),
    recursos: Object.fromEntries(Object.entries(acc.rec).map(([k, v]) => [k, v / total])),
    serie: acc.serie.pj.map((v, i) => ({ pj: v / total, mon: acc.serie.mon[i] / total })),
    notas,
  }
  resumen.minutos = (prom * SEGUNDOS_POR_RONDA) / 60
  resumen.antorchas = resumen.minutos / MINUTOS_ANTORCHA
  resumen.dificultad = dificultad(resumen)
  return resumen
}

export function simularMuchos(combatientes, opts = {}) {
  const { n = 500, semilla = null, ...reglas } = opts
  const rng = semilla == null ? Math.random : mulberry32(semilla)
  const acc = acumular(crearAcumulador(), combatientes, reglas, Math.max(1, n), rng)
  return resumirAcumulador(acc, combatientes)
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
// tacticas: null = sin tácticas por tipo (se usa el objetivo global); objeto { idMonstruo: clave } = editadas, el resto automático.
export function expandirGrupo(grupo, tacticas = null) {
  const total = grupo.reduce((a, x) => a + Math.max(1, x.cantidad || 1), 0)
  return grupo.flatMap(({ monstruo, cantidad }) => {
    const n = Math.max(1, Math.min(30, cantidad || 1))
    const clave = tacticas ? (tacticas[monstruo.id] && TACTICAS[tacticas[monstruo.id]] ? tacticas[monstruo.id] : tacticaAutomatica(monstruo, n, total, grupo.length > 1).clave) : null
    return Array.from({ length: n }, (_, i) => {
      const c = combatienteDeMonstruo(monstruo, n > 1 ? `${monstruo.nombre} ${i + 1}` : monstruo.nombre)
      if (clave) { c.tactica = TACTICAS[clave]; c.tacticaClave = clave }
      return c
    })
  })
}

// Prueba quitar o sumar una unidad de cada tipo de monstruo y mide el resultado real con el motor.
export function sugerirAjustes(pjs, grupo, opts = {}) {
  const base = simularMuchos([...pjs, ...expandirGrupo(grupo, opts.tacticas)], { ...opts, n: opts.n || 300 })
  const nivel = NIVELES_DIFICULTAD.indexOf(base.dificultad)
  const out = []
  const probar = (idx, delta) => {
    const g = grupo.map((x, i) => (i === idx ? { ...x, cantidad: x.cantidad + delta } : x)).filter((x) => x.cantidad > 0)
    if (!g.length) return
    const r = simularMuchos([...pjs, ...expandirGrupo(g, opts.tacticas)], { ...opts, n: opts.n || 300 })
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

// Equilibrio automático: prueba quitar o sumar una unidad de un monstruo, paso a paso, hasta llegar al nivel buscado («justo»).
export function equilibrar(pjs, grupo, opts = {}, objetivo = 'justo', maxPasos = 12) {
  const meta = NIVELES_DIFICULTAD.indexOf(objetivo)
  const sim = (g) => simularMuchos([...pjs, ...expandirGrupo(g, opts.tacticas)], { ...opts, n: opts.n || 200 })
  let actual = grupo.map((x) => ({ ...x }))
  let res = sim(actual)
  const pasos = []
  for (let i = 0; i < maxPasos; i++) {
    const nivel = NIVELES_DIFICULTAD.indexOf(res.dificultad)
    if (nivel === meta) break
    const delta = nivel > meta ? -1 : 1
    let mejor = null
    actual.forEach((x, idx) => {
      if (delta > 0 && x.cantidad >= 30) return
      const g = actual.map((y, j) => (j === idx ? { ...y, cantidad: y.cantidad + delta } : y)).filter((y) => y.cantidad > 0)
      if (!g.length) return
      const r = sim(g)
      // Se prefiere el cambio que deja la victoria más cerca de 90% (centro de «justo»).
      const dist = Math.abs(r.victoria - 0.9)
      if (!mejor || dist < mejor.dist) mejor = { g, r, dist, nombre: x.monstruo.nombre }
    })
    if (!mejor) break
    pasos.push({ delta, nombre: mejor.nombre, resumen: mejor.r })
    actual = mejor.g
    res = mejor.r
  }
  return { grupo: actual, resumen: res, pasos, alcanzado: res.dificultad === objetivo }
}

// Campaña: varios encuentros seguidos. Los PG, conjuros perdidos, pociones y munición se arrastran; el descanso (Reglas: 1 ración, 8 h)
// recupera PG y conjuros. Quien sobrevive moribundo queda con 1 PG (aproximación). Las pociones y la munición no se recuperan.
// encuentros: [{ grupo, mapa?, descansoDespues, minutos }]
// ¿Descansa el grupo tras el encuentro e? politica: 'plan' (lo marcado en cada encuentro), 'sin', 'siempre',
// 'auto' (criterio nuestro: media de PG < 60% o la mitad de los conjuros gastados) o una lista de posiciones (0 = tras el primero).
export function descansaTras(politica, e, enc, vivos, auto = {}) {
  if (politica === 'sin') return false
  if (politica === 'siempre') return true
  if (Array.isArray(politica)) return politica.includes(e)
  if (politica === 'auto') {
    if (!vivos.length) return false
    const ratio = vivos.reduce((a, p) => a + p.pg, 0) / vivos.reduce((a, p) => a + p.pgMax, 0)
    const conj = vivos.flatMap((p) => p.conjuros)
    const gastados = conj.filter((c) => c.perdido || c.usadoUnaVez).length
    const { pg = 0.6, conjuros = 0.5 } = auto || {}
    return ratio < pg || (conj.length > 0 && gastados / conj.length >= conjuros)
  }
  return !!enc.descansoDespues
}

export const HORAS_DESCANSO = 8 // Reglas: un descanso son 8 horas y 1 ración por PJ

// Qué pasa entre escenas encadenadas (criterio nuestro: las Reglas solo hablan del descanso de 8 h y 1 ración, que ya está aparte):
//  'seguir' = el grupo sigue en las mismas condiciones en que terminó la escena anterior (PG, conjuros, pociones y munición arrastrados);
//  'vida'   = recuperan todos los PG, pero no los recursos;
//  'todo'   = recuperan todos los PG y todos los recursos (conjuros, pociones, munición, habilidades «una vez por descanso»).
// Es una recuperación entre escenas que no gasta tiempo, raciones ni antorchas; los descansos de las Reglas se siguen marcando aparte.
export const MODOS_ENTRE_ESCENAS = [
  ['seguir', 'Siguen en las mismas condiciones'],
  ['vida', 'Recuperan toda la vida'],
  ['todo', 'Recuperan toda la vida y los recursos'],
]
export function modoEntre(enc, global) {
  const m = enc?.entre && enc.entre !== 'global' ? enc.entre : global
  return m === 'vida' || m === 'todo' ? m : 'seguir'
}
export function recuperarEntre(vivos, base, modo) {
  if (modo === 'seguir') return vivos
  return vivos.map((p) => {
    const b = base.find((x) => x.nombre === p.nombre)
    const r = { ...p, pg: p.pgMax }
    if (modo === 'todo' && b) {
      r.conjuros = b.conjuros.map((c) => ({ ...c, perdido: false, usadoUnaVez: false }))
      r.pociones = b.pociones.map((x) => ({ ...x }))
      r.municion = { ...b.municion }
      r.frenesiUsado = false
    }
    return r
  })
}

export function simularCampana(pjs, encuentros, opts = {}) {
  const { n = 200, semilla = null, descanso = 'plan', entreEscenas = 'seguir', ...reglas } = opts
  const rng = semilla == null ? Math.random : mulberry32(semilla)
  const total = Math.max(1, n)
  const E = encuentros.length
  const gan = encuentros.map(() => 0)
  const llega = encuentros.map(() => 0)
  const descansa = encuentros.map(() => 0)
  const entra = encuentros.map(() => 0) // suma de la fracción de PG del grupo al llegar a cada encuentro
  const porE = encuentros.map(() => ({ rondas: 0, pgPerdidos: 0, bajas: 0, pociones: 0, disparos: 0, conjuros: 0, evPg: 0, evBajas: 0, evConjuros: 0, evPociones: 0, evMinutos: 0, evTiradas: 0, evFallos: 0 }))
  const cae = Array(E + 1).fill(0) // cae[e] = sesiones que terminan en derrota en el encuentro e; cae[E] = completas
  const muertes = Object.fromEntries(pjs.map((p) => [p.nombre, 0]))
  const pgFinal = Object.fromEntries(pjs.map((p) => [p.nombre, 0]))
  const rec = { raciones: 0, antorchas: 0, pociones: 0, flechas: 0, conjurosPerdidos: 0, descansos: 0, oro: 0, magicos: 0 }
  const { minPorRonda = MIN_POR_RONDA, minSesion = MIN_SESION } = reglas
  const oroPorSim = []
  const realPorSim = []
  const pgTotal = pjs.reduce((a, p) => a + p.pgMax, 0) || 1
  let completas = 0
  let sinBajas = 0
  let superados = 0
  let rondasTot = 0
  let minutosTot = 0
  let horasTot = 0
  for (let i = 0; i < total; i++) {
    let vivos = pjs.map((p) => ({ ...p, conjuros: p.conjuros.map((c) => ({ ...c })), pociones: p.pociones.map((x) => ({ ...x })), municion: { ...p.municion } }))
    let minutos = 0
    let ok = true
    let descansos = 0
    let rondas = 0
    let oro = 0
    let real = 0 // minutos reales de mesa: combate (minPorRonda) + exploración (1 h de juego = 1 h real)
    let cayoEn = E
    for (let e = 0; e < E && ok; e++) {
      llega[e] += 1
      entra[e] += vivos.reduce((a, p) => a + p.pg, 0) / pgTotal
      const enc = encuentros[e]
      const r = simularCombate([...vivos, ...expandirGrupo(enc.grupo, reglas.tacticas)], { ...reglas, mapa: enc.mapa || null }, rng)
      rondas += r.rondas
      minutos += (r.rondas * SEGUNDOS_POR_RONDA) / 60 + (enc.minutos || 0)
      real += r.rondas * minPorRonda + (enc.minutos || 0)
      rec.pociones += r.recursos.pociones
      rec.flechas += r.recursos.flechas
      rec.conjurosPerdidos += r.recursos.conjurosPerdidos
      const pe = porE[e]
      pe.rondas += r.rondas
      pe.pgPerdidos += (vivos.reduce((a, p) => a + p.pg, 0) - r.pjsFinal.reduce((a, p) => a + Math.max(0, p.pg), 0)) / pgTotal
      pe.bajas += r.pjsFinal.filter((p) => p.muerto).length
      pe.pociones += r.recursos.pociones
      pe.disparos += r.recursos.flechas
      pe.conjuros += r.recursos.conjurosPerdidos
      vivos = r.pjsFinal.filter((p) => !p.muerto)
      if (r.ganador !== 'pj') { ok = false; cayoEn = e; break }
      gan[e] += 1
      const tt = enc.tesoro
      if (tt?.tiradas > 0) {
        const nvMax = Math.max(0, ...enc.grupo.map((x) => x.monstruo?.nv || 0))
        for (let t = 0; t < tt.tiradas; t++) {
          if (rng() >= (tt.prob ?? 1)) continue
          const tr = tirarTesoro(nvMax, rng)
          oro += tr.oro
          if (tr.magico) rec.magicos += 1
        }
      }
      if (enc.eventos?.length) { // eventos y trampas tras la escena (criterio nuestro): cuestan PG, conjuros, pociones, tiempo y raciones
        const ev = resolverEventos(enc.eventos, vivos, rng)
        pe.evPg += ev.pgPerdidos / pgTotal
        pe.evBajas += ev.muertos.length
        pe.evConjuros += ev.conjuros
        pe.evPociones += ev.pociones
        pe.evMinutos += ev.minutos
        pe.evTiradas += ev.tiradas
        pe.evFallos += ev.fallos
        minutos += ev.minutos
        real += ev.minutos
        rec.raciones += ev.raciones
        rec.pociones += ev.pociones
        rec.conjurosPerdidos += ev.conjuros
        vivos = ev.vivos
        if (!vivos.length) { ok = false; cayoEn = e; break }
      }
      if (e < E - 1 && descansaTras(descanso, e, enc, vivos, reglas.descansoAuto)) {
        descansos += 1
        descansa[e] += 1
        rec.raciones += vivos.length
        vivos = vivos.map((p) => ({ ...p, pg: p.pgMax, frenesiUsado: false, conjuros: p.conjuros.map((c) => ({ ...c, perdido: false, usadoUnaVez: false })) }))
      }
      if (e < E - 1) vivos = recuperarEntre(vivos, pjs, modoEntre(enc, entreEscenas))
    }
    rec.descansos += descansos
    rec.antorchas += Math.ceil(minutos / MINUTOS_ANTORCHA) + 3 * descansos // fogata: 3 antorchas por descanso (Reglas)
    cae[cayoEn] += 1
    superados += ok ? E : cayoEn
    rondasTot += rondas
    minutosTot += minutos
    horasTot += minutos / 60 + descansos * HORAS_DESCANSO
    rec.oro += oro
    oroPorSim.push(oro)
    realPorSim.push(real)
    if (ok) completas += 1
    const vivosNombres = new Set(vivos.map((p) => p.nombre))
    if (ok && vivosNombres.size === pjs.length) sinBajas += 1
    pjs.forEach((p) => {
      if (!vivosNombres.has(p.nombre)) muertes[p.nombre] += 1
      else pgFinal[p.nombre] += vivos.find((v) => v.nombre === p.nombre).pg
    })
  }
  return {
    n: total,
    completas: completas / total,
    sinBajas: sinBajas / total,
    superadosProm: superados / total, // encuentros superados antes de caer (o todos)
    rondasProm: rondasTot / total,
    minutosProm: minutosTot / total, // combate + exploración, sin contar las horas de descanso
    horasProm: horasTot / total, // incluye las 8 h de cada descanso
    caida: cae.map((c) => c / total),
    porEncuentro: encuentros.map((_, e) => {
      const q = porE[e]
      const L = llega[e] || 1 // los promedios por escena se calculan sobre las corridas que llegaron a ella
      return {
        llega: llega[e] / total, gana: gan[e] / total, descansa: descansa[e] / total, pgAlLlegar: llega[e] ? entra[e] / llega[e] : 0,
        rondas: q.rondas / L, pgPerdidos: q.pgPerdidos / L, bajas: q.bajas / L, pociones: q.pociones / L, disparos: q.disparos / L, conjurosPerdidos: q.conjuros / L,
        evento: encuentros[e].eventos?.length ? { pgPerdidos: q.evPg / L, bajas: q.evBajas / L, conjuros: q.evConjuros / L, pociones: q.evPociones / L, minutos: q.evMinutos / L, fallos: q.evTiradas ? q.evFallos / q.evTiradas : 0 } : null,
      }
    }),
    pjs: pjs.map((p) => ({ nombre: p.nombre, pgMax: p.pgMax, probMuerte: muertes[p.nombre] / total, pgFinalProm: pgFinal[p.nombre] / total })),
    recursos: Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, v / total])),
    oro: { prom: rec.oro / total, p10: percentil(oroPorSim, 0.1), p90: percentil(oroPorSim, 0.9) },
    // Cuántas sesiones de mesa rinde (minutos reales ÷ duración de la sesión): criterio nuestro, se ajusta en la interfaz.
    sesiones: { prom: realPorSim.reduce((a, b) => a + b, 0) / total / minSesion, p10: percentil(realPorSim, 0.1) / minSesion, p90: percentil(realPorSim, 0.9) / minSesion, minutosReales: realPorSim.reduce((a, b) => a + b, 0) / total, minSesion, minPorRonda },
  }
}

// Compara la misma sesión con distintas políticas de descanso y busca dónde conviene descansar.
// Cada política es una simulación completa con las mismas semillas, así que son comparables entre sí.
export function compararSesion(pjs, encuentros, opts = {}) {
  const E = encuentros.length
  const base = { ...opts, n: opts.n || 300 }
  const correr = (descanso) => simularCampana(pjs, encuentros, { ...base, descanso })
  const politicas = [
    { clave: 'sin', nombre: 'Sin descanso', resumen: correr('sin') },
    { clave: 'auto', nombre: 'Descansar cuando haga falta', nota: 'criterio nuestro: media de PG < 60% o la mitad de los conjuros gastados', resumen: correr('auto') },
    { clave: 'siempre', nombre: 'Descansar tras cada encuentro', resumen: correr('siempre') },
  ]
  if (encuentros.some((e) => e.descansoDespues)) politicas.push({ clave: 'plan', nombre: 'Tu plan (descansos marcados)', resumen: correr('plan') })
  // Un solo descanso, probado tras cada encuentro menos el último.
  const unSolo = []
  for (let k = 0; k < E - 1; k++) unSolo.push({ despuesDe: k, resumen: correr([k]) })
  const mejorUno = unSolo.length ? unSolo.reduce((m, x) => (x.resumen.completas > m.resumen.completas + 1e-9 || (Math.abs(x.resumen.completas - m.resumen.completas) < 1e-9 && x.resumen.superadosProm > m.resumen.superadosProm) ? x : m)) : null
  return { politicas, unSolo, mejorUno, encuentros: E }
}

// Una sesión de muestra (una sola tirada, con semilla) mostrando el estado del grupo y los recursos tras cada encuentro y cada descanso.
// Sirve para el tablero de recursos y la línea de tiempo. La antorcha dura 60 min y cada descanso gasta 3 antorchas de fogata (Reglas).
export function simularSesionMuestra(pjs, encuentros, opts = {}) {
  const { semilla = null, descanso = 'plan', entreEscenas = 'seguir', ...reglas } = opts
  const rng = semilla == null ? Math.random : mulberry32(semilla)
  let vivos = pjs.map((p) => ({ ...p, conjuros: p.conjuros.map((c) => ({ ...c })), pociones: p.pociones.map((x) => ({ ...x })), municion: { ...p.municion } }))
  const muertos = new Set()
  let oro = 0
  let magicos = 0
  let minutos = 0
  let raciones = 0
  let descansos = 0
  const foto = () => ({
    minutos,
    antorchaRestante: minutos > 0 && minutos % MINUTOS_ANTORCHA === 0 ? 0 : MINUTOS_ANTORCHA - (minutos % MINUTOS_ANTORCHA),
    antorchasGastadas: Math.ceil(minutos / MINUTOS_ANTORCHA) + 3 * descansos,
    raciones,
    oro,
    magicos,
    horas: minutos / 60 + descansos * HORAS_DESCANSO,
    pjs: pjs.map((p) => {
      const v = vivos.find((x) => x.nombre === p.nombre)
      const conj = v ? v.conjuros : p.conjuros
      return {
        nombre: p.nombre,
        pg: v ? v.pg : 0,
        pgMax: p.pgMax,
        muerto: muertos.has(p.nombre),
        conjuros: conj.map((c) => ({ nombre: c.nombre, gastado: !!(c.perdido || c.usadoUnaVez) })),
        pociones: v ? v.pociones.length : 0,
        pocionesIni: p.pociones.length,
        municion: v ? { ...v.municion } : { ...p.municion },
        municionIni: { ...p.municion },
      }
    }),
  })
  const pasos = [{ tipo: 'inicio', nombre: 'Salida', ...foto() }]
  let completa = true
  for (let e = 0; e < encuentros.length; e++) {
    const enc = encuentros[e]
    const combatientes = [...vivos, ...expandirGrupo(enc.grupo, reglas.tacticas)]
    const registro = []
    const r = simularCombate(combatientes, { ...reglas, mapa: enc.mapa || null, registro }, rng)
    minutos += (r.rondas * SEGUNDOS_POR_RONDA) / 60 + (enc.minutos || 0)
    const finales = r.pjsFinal
    finales.forEach((p) => { if (p.muerto) muertos.add(p.nombre) })
    vivos = finales.filter((p) => !p.muerto)
    const gana = r.ganador === 'pj'
    // registro y fichas permiten animar el combate de este paso sobre el mapa del encuentro (si lo tiene).
    pasos.push({ tipo: 'combate', e, nombre: enc.nombre || `Encuentro ${e + 1}`, ganador: r.ganador, rondas: r.rondas, conMapa: !!enc.mapa, fichas: combatientes.map((c) => ({ nombre: c.nombre, bando: c.bando, clase: c.clase })), registro, ...foto() })
    if (!gana) { completa = false; break }
    if (enc.tesoro?.tiradas > 0) {
      const nvMax = Math.max(0, ...enc.grupo.map((x) => x.monstruo?.nv || 0))
      let hallado = 0
      for (let t = 0; t < enc.tesoro.tiradas; t++) {
        if (rng() >= (enc.tesoro.prob ?? 1)) continue
        const tr = tirarTesoro(nvMax, rng)
        oro += tr.oro
        hallado += tr.oro
        if (tr.magico) magicos += 1
      }
      pasos[pasos.length - 1].oro = oro
      pasos[pasos.length - 1].magicos = magicos
      pasos[pasos.length - 1].hallado = hallado
    }
    if (enc.eventos?.length) {
      const ev = resolverEventos(enc.eventos, vivos, rng)
      ev.muertos.forEach((n) => muertos.add(n))
      minutos += ev.minutos
      raciones += ev.raciones
      vivos = ev.vivos
      pasos.push({ tipo: 'evento', e, nombre: ev.detalle.map((x) => x.nombre).join(', ') || 'Evento', resumen: `${ev.fallos} de ${ev.tiradas} tiradas falladas · −${Math.round(ev.pgPerdidos)} PG${ev.conjuros ? ` · ${ev.conjuros} conjuro(s) perdido(s)` : ''}${ev.pociones ? ` · ${ev.pociones} poción(es)` : ''}${ev.muertos.length ? ` · mueren: ${ev.muertos.join(', ')}` : ''}`, ...foto() })
      if (!vivos.length) { completa = false; break }
    }
    if (e < encuentros.length - 1 && descansaTras(descanso, e, enc, vivos, reglas.descansoAuto)) {
      descansos += 1
      raciones += vivos.length
      vivos = vivos.map((p) => ({ ...p, pg: p.pgMax, frenesiUsado: false, conjuros: p.conjuros.map((c) => ({ ...c, perdido: false, usadoUnaVez: false })) }))
      pasos.push({ tipo: 'descanso', e, nombre: 'Descanso (8 h)', ...foto() })
    }
    const modo = modoEntre(enc, entreEscenas)
    if (e < encuentros.length - 1 && modo !== 'seguir') {
      vivos = recuperarEntre(vivos, pjs, modo)
      pasos.push({ tipo: 'recupera', e, nombre: modo === 'todo' ? 'Recuperan vida y recursos' : 'Recuperan toda la vida', ...foto() })
    }
  }
  return { pasos, completa }
}

// Corre las mismas simulaciones con cada estrategia de los PJ para compararlas.
export function compararEstrategias(combatientes, opts = {}) {
  return Object.entries(ESTRATEGIAS_PJ).map(([clave, estrategia]) => ({
    clave,
    nombre: estrategia.nombre,
    resumen: simularMuchos(combatientes, { ...opts, n: opts.n || 300, estrategiaPj: estrategia }),
  }))
}

// Cobertura: qué poderes del Bestiario y qué conjuros de PJ sabe resolver el simulador y qué queda sin simular (para mostrarlo en la ayuda).
export function coberturaBestiario(bestiario, catalogoConjuros = []) {
  const grupos = new Map()
  let completos = 0
  let sinEfecto = 0
  bestiario.forEach((m) => {
    const c = combatienteDeMonstruo(m)
    const pend = c.noSimulado.filter((n) => !/^sin efecto en el combate/.test(n))
    sinEfecto += c.noSimulado.length - pend.length
    if (!pend.length) completos += 1
    new Set(pend.map((n) => {
      const mm = n.match(/^(rasgo|conjuro\/poder): (.+?)(?: \(.*)?$/i)
      if (mm) return `${mm[1] === 'rasgo' ? 'Rasgo' : 'Conjuro o poder'} «${mm[2]}»`
      if (/^efecto de «/i.test(n)) return `Efecto adicional: ${n.replace(/^efecto de «[^»]*»:\s*/i, '').slice(0, 40)}`
      if (/^alternativa no usada/i.test(n)) return 'Ataque alternativo (se usa solo el primero)'
      if (/^resistencia/i.test(n)) return 'Resistencia especial (solo se anulan conjuros elementales)'
      return n.slice(0, 60)
    })).forEach((k) => {
      const g = grupos.get(k) || { clave: k, cantidad: 0, ejemplos: [] }
      g.cantidad += 1
      if (g.ejemplos.length < 3) g.ejemplos.push(m.nombre)
      grupos.set(k, g)
    })
  })
  const pendientes = [...grupos.values()].sort((a, b) => b.cantidad - a.cantidad || a.clave.localeCompare(b.clave))
  const simulados = catalogoConjuros.filter((sp) => CONJUROS_SIM[sp.id] && Object.keys(sp.circulos || {}).some((k) => ATRIBUTO_LANZAR[k])).map((sp) => sp.nombre)
  const sinSimular = catalogoConjuros.filter((sp) => !CONJUROS_SIM[sp.id]).map((sp) => sp.nombre)
  return { total: bestiario.length, completos, sinEfecto, pendientes, conjuros: { simulados, sinSimular } }
}
