// Lógica pura del creador de personajes: PG con historial y reglas de mesa,
// habilidades por categoría, validación de equipo, CA, ataque furtivo,
// lanzamiento de conjuros y validador previo a la exportación.
// No importa datos del sitio: recibe lo que necesita por parámetro (ctx / D).

export const REGLAS_DEF = {
  pgMaxN1: false, // regla de mesa: PG máximos (dado completo) en Nivel 1
  enanoVentaja: true, // los enanos tiran los PG con ventaja
  enanoBono: true, // +2 PG iniciales de enano
  conN1: true, // sumar el mod. de CON en Nivel 1
}
export const reglasDe = (pj) => ({ ...REGLAS_DEF, ...(pj?.reglas || {}) })
export const bonoEnano = (pj, reglas = reglasDe(pj)) => (pj?.linaje === 'enano' && reglas.enanoBono ? 2 : 0)

const sg = (n) => (n >= 0 ? `+${n}` : `${n}`)
const dado = (n) => 1 + Math.floor(Math.random() * n)

/** PG ganados en un nivel, con su explicación. `rng(caras)` es inyectable (tests). */
export function pgNivel({ n, dv, enano, conMod = 0, reglas = REGLAS_DEF, rng = dado }) {
  const ventaja = !!enano && reglas.enanoVentaja
  const maximo = n === 1 && reglas.pgMaxN1
  const a = maximo ? dv : rng(dv)
  const b = ventaja && !maximo ? rng(dv) : null
  const base = maximo ? dv : ventaja ? Math.max(a, b) : a
  const con = n === 1 && reglas.conN1 ? conMod : 0
  const g = n === 1 ? Math.max(1, base + con) : base
  let txt = `N${n}: `
  if (maximo) txt += `PG máximos (d${dv} = ${dv})`
  else if (ventaja) txt += `d${dv} con ventaja (${a}, ${b}) → ${base}`
  else txt += `d${dv} (${a})`
  if (n === 1 && reglas.conN1) txt += ` ${sg(conMod)} CON`
  txt += ` = ${g}`
  return { n, g, a, b, base, con, maximo, ventaja, texto: txt }
}

/** PG completos de nivel 1 a `nivel`. */
export function pgCalcular({ nivel, dv, enano, conMod, reglas = REGLAS_DEF, rng = dado }) {
  const bono = enano && reglas.enanoBono ? 2 : 0
  const det = []
  for (let n = 1; n <= nivel; n++) det.push(pgNivel({ n, dv, enano, conMod, reglas, rng }))
  const hist = det.map((x) => x.g)
  const pg = bono + hist.reduce((s, x) => s + x, 0)
  const log = `${det.map((x) => x.texto).join(' · ')}${bono ? ` · +${bono} enano` : ''} → ${pg}`
  return { pg, hist, det: det.map(({ n, g, texto }) => ({ n, g, texto })), bono, log }
}

/** Historial para mostrar y verificar. */
export function pgHistorial(pj) {
  const reglas = reglasDe(pj)
  const hist = Array.isArray(pj.pgHist) ? pj.pgHist : []
  const det = Array.isArray(pj.pgDet) ? pj.pgDet : []
  const bono = bonoEnano(pj, reglas)
  const filas = hist.map((g, i) => ({ n: i + 1, g, texto: det[i]?.texto || `N${i + 1}: ${g} PG` }))
  const suma = hist.reduce((s, x) => s + x, 0) + bono
  return { filas, bono, suma, pg: pj.pg || 0, coincide: !!pj.pg && hist.length > 0 && suma === pj.pg, tieneHist: hist.length > 0 }
}

// ---------- Habilidades por categoría ----------
const corto = (t) => (t || '').split('.')[0] + '.'
/** { linaje, clase, tiradas } con { nombre, texto } completos (nada se corta). */
export function habilidadesPj(pj, D) {
  const linaje = []
  const clase = []
  const tiradas = []
  if (D.lin) {
    linaje.push({ nombre: D.lin.rasgo[0] + (pj.linaje === 'elfo' ? ` (+1 ${D.agudezaEf})` : ''), texto: D.lin.rasgo[1] })
  }
  const yaPersonalizadas = new Set()
  if (D.maesArma) {
    clase.push({ nombre: `Maestría en armas (${D.maesArma})`, texto: `+${D.maesBonus} a ataque y daño con ese tipo de arma (+1 más la mitad del nivel).` })
    yaPersonalizadas.add('Maestría en armas')
  }
  if (pj.clase === 'guerrero' && pj.audacia) {
    clase.push({ nombre: `Audacia (${pj.audacia})`, texto: `Ventaja en pruebas de ${pj.audacia} para superar una oposición física.` })
    yaPersonalizadas.add('Audacia')
  }
  if (D.posesionBonus > 0) clase.push({ nombre: 'Posesión Demoníaca (3/día)', texto: `+${D.posesionBonus} daño durante 3 rondas.` })
  if (D.patronObj) clase.push({ nombre: `Patrón (${D.patronObj.nombre})`, texto: `${D.patronObj.epiteto}.` })
  for (const b of pj.bendiciones || []) clase.push({ nombre: 'Bendición Patronal', texto: b.texto })
  if (D.familiarObj) clase.push({ nombre: `Familiar (${D.familiarObj.nombre}${pj.familiarNombre ? ` «${pj.familiarNombre}»` : ''})`, texto: 'Habla Común y origina conjuros.' })
  if (pj.clase === 'jinete-desierto' && pj.montura) clase.push({ nombre: `Montura (${pj.montura}${pj.monturaCaracter ? `, ${pj.monturaCaracter}` : ''})`, texto: `+${D.monturaBonusCA} CA al montar.` })
  for (const b of pj.donesLoto || []) clase.push({ nombre: 'Don del Loto Negro', texto: b.texto })
  for (const [k, v] of D.cl?.habilidades || []) {
    if (yaPersonalizadas.has(k)) continue
    clase.push({ nombre: k, texto: v })
  }
  for (const t of pj.talentos || []) tiradas.push({ nombre: t.tirada ? `Talento (${t.tirada})` : 'Talento', texto: t.texto })
  return { linaje, clase, tiradas }
}
export { corto as primeraFrase }

// ---------- Equipo ----------
const nombreItem = (ctx, it) => ctx.itemInfo(it)?.nombre || it.nombre || it.id

/** Avisos de equipo: [{ nivel: 'error'|'warn', txt }]. */
export function validarEquipo(pj, D, ctx) {
  const av = []
  const items = pj.items || []
  const armasPj = items.filter((it) => it.k === 'arma').map((it) => ctx.armas.find((a) => a.id === it.id)).filter(Boolean)
  const cant = (id) => items.filter((it) => it.id === id).reduce((s, it) => s + (it.cant || 1), 0)
  const usaArco = armasPj.some((a) => /^arco/.test(a.id))
  if (usaArco && cant('flechas') === 0) av.push({ nivel: 'warn', txt: 'Llevás un arco pero no tenés flechas.' })
  if (armasPj.some((a) => a.id === 'ballesta') && cant('virotes') === 0) av.push({ nivel: 'warn', txt: 'Llevás una ballesta pero no tenés virotes.' })
  if (!armasPj.some((a) => /^arco/.test(a.id)) && cant('flechas') > 0) av.push({ nivel: 'warn', txt: 'Tenés flechas pero ningún arco.' })
  if (!armasPj.some((a) => a.id === 'ballesta') && cant('virotes') > 0) av.push({ nivel: 'warn', txt: 'Tenés virotes pero ninguna ballesta.' })
  const pAr = ctx.armasPermitidas[pj.clase]
  const pAm = ctx.armadurasPermitidas[pj.clase]
  if (pj.clase && !D.esNv0) {
    if (pAr) for (const a of armasPj) if (!pAr.includes(a.id)) av.push({ nivel: 'warn', txt: `${a.nombre}: arma no permitida para ${D.cl?.nombre || pj.clase}.` })
    if (pAm) {
      for (const it of items) {
        if (it.k !== 'armadura') continue
        if (!pAm.includes(it.id)) av.push({ nivel: 'warn', txt: `${nombreItem(ctx, it)}: armadura no permitida para ${D.cl?.nombre || pj.clase}.` })
      }
    }
  }
  if (items.filter((it) => it.k === 'armadura' && it.eq && !ctx.armaduras.find((x) => x.id === it.id)?.escudo).length > 1) av.push({ nivel: 'warn', txt: 'Hay más de una armadura equipada.' })
  if (D.usados > D.espacios) av.push({ nivel: 'error', txt: `Exceso de capacidad: ${D.usados}/${D.espacios} espacios (${D.usados - D.espacios} de más).` })
  return av
}

// ---------- CA dinámica ----------
/** Configuraciones de CA posibles con la armadura/escudo que lleva el personaje. */
export function caConfiguraciones(pj, D, ctx) {
  const items = pj.items || []
  const arm = items.filter((it) => it.k === 'armadura').map((it) => ctx.armaduras.find((x) => x.id === it.id)).filter(Boolean)
  const cuerpos = arm.filter((a) => !a.escudo)
  const escudos = arm.filter((a) => a.escudo)
  const extra = D.bonos?.ca || 0
  const dexM = D.m.des
  const filas = []
  const cuerpoCA = (c) => (c ? c.base + (c.des ? dexM : 0) : 10 + dexM)
  const detCuerpo = (c) => (c ? `${c.nombre} (${c.base}${c.des ? ` ${sg(dexM)} DES` : ''})` : `Sin armadura (10 ${sg(dexM)} DES)`)
  const opcionesCuerpo = [null, ...cuerpos]
  for (const c of opcionesCuerpo) {
    filas.push({ ca: cuerpoCA(c) + extra, det: detCuerpo(c) + (extra ? ` ${sg(extra)} otros` : '') })
    for (const e of escudos) filas.push({ ca: cuerpoCA(c) + e.bonus + extra, det: `${detCuerpo(c)} + ${e.nombre} (+${e.bonus})${extra ? ` ${sg(extra)} otros` : ''}` })
  }
  const unicas = []
  for (const f of filas) if (!unicas.some((u) => u.det === f.det)) unicas.push(f)
  return unicas
}

// ---------- Ataque furtivo ----------
/** Daño furtivo para cada arma: dado normal vs dados totales. */
export function furtivoPorArma(armasEq, dadosFurtivo) {
  if (!dadosFurtivo) return []
  return armasEq.map((a) => {
    const m = /^(\d+)d(\d+)/.exec(String(a.dado).split('/')[0])
    if (!m) return null
    const n = +m[1], caras = +m[2]
    const alt = String(a.dado).split('/')[1]
    return { nombre: a.nombre, normal: `${n}d${caras}${a.dmg || ''}`, furtivo: `${n + dadosFurtivo}d${caras}${a.dmg || ''}`, nota: alt ? `a dos manos ${alt}` : '', usa: /Sutil/.test(a.prop) ? 'FUE o DES (sutil)' : a.tipo === 'AD' ? 'DES' : 'FUE' }
  }).filter(Boolean)
}

// ---------- Lanzamiento de conjuros ----------
const ATR = { int: 'INT', sab: 'SAB', car: 'CAR' }
export function lanzamiento(pj, D) {
  if (!D.atributoConj) return null
  const car = D.m[D.atributoConj]
  const talento = (D.agudezaEf === 'conjuros' ? 1 : 0) + (D.bonos?.conj || 0)
  return { atributo: ATR[D.atributoConj], car, talento, total: car + talento }
}

/** Talentos redundantes (p. ej. ventaja con Proyectil Mágico, que ya la da). */
export function talentosRedundantes(pj) {
  const out = []
  const conj = pj.conjuros || []
  for (const t of pj.talentos || []) {
    const tx = t.texto || ''
    if (/ventaja.*proyectil m[aá]gico/i.test(tx) && conj.includes('proyectil-magico')) out.push(`«${tx}»: Proyectil Mágico ya otorga ventaja.`)
  }
  const vistos = new Set()
  for (const t of pj.talentos || []) {
    const k = (t.texto || '').trim().toLowerCase()
    if (/^\+1 a ataques|^\+2 a la caracter/.test(k)) continue
    if (vistos.has(k)) out.push(`Talento repetido: «${t.texto}».`)
    vistos.add(k)
  }
  return out
}

// ---------- Validador previo a la exportación ----------
const OK = 'ok', REV = 'revisar', ERR = 'error'
export function validarPersonaje(pj, D, ctx) {
  const c = []
  const add = (id, label, estado, detalle = '') => c.push({ id, label, estado, detalle })
  const s = pj.stats || {}
  const total = Object.values(s).reduce((a, b) => a + b, 0)
  const fuera = Object.entries(s).filter(([, v]) => !(v >= 3 && v <= 18))
  add('stats', 'Características y modificadores', fuera.length ? ERR : !pj.tirados && total === 0 ? REV : OK, fuera.length ? `Fuera de rango 3–18: ${fuera.map(([k]) => k.toUpperCase()).join(', ')}` : '')
  const eq = validarEquipo(pj, D, ctx)
  const perm = eq.filter((x) => /no permitid/.test(x.txt))
  add('perm', 'Armas y armaduras permitidas', perm.length ? REV : OK, perm.map((x) => x.txt).join(' '))
  if (!D.esNv0) {
    add('talentos', 'Cantidad de talentos', (pj.talentos || []).length === D.nTal ? OK : (pj.talentos || []).length > D.nTal ? ERR : REV, `${(pj.talentos || []).length}/${D.nTal}`)
    if (D.atributoConj) {
      const tot = D.conocidos.reduce((a, b) => a + b, 0)
      const n = (pj.conjuros || []).length
      add('conjuros', 'Cantidad de conjuros', n >= tot ? OK : REV, `${n}/${tot}`)
    }
    const falta = []
    if (pj.clase === 'guerrero' && !D.maestrias.length) falta.push('Maestría en armas')
    if (pj.clase === 'guerrero' && !pj.audacia) falta.push('Audacia')
    if (pj.clase === 'brujo' && !pj.patron) falta.push('Patrón')
    if (pj.clase === 'bruja' && !pj.familiar) falta.push('Familiar')
    if (pj.clase === 'jinete-desierto' && !pj.montura) falta.push('Montura')
    if (pj.linaje === 'elfo' && !pj.agudeza) falta.push('Agudeza de elfo (se aplicó la predeterminada)')
    add('clase', 'Habilidades de clase completas', falta.length ? REV : OK, falta.join(', '))
  }
  const muni = eq.filter((x) => /flechas|virotes/.test(x.txt))
  add('muni', 'Munición disponible', muni.length ? REV : OK, muni.map((x) => x.txt).join(' '))
  add('cap', 'Capacidad de inventario', D.usados > D.espacios ? ERR : OK, `${D.usados}/${D.espacios} espacios`)
  if (!D.esNv0) {
    const h = pgHistorial(pj)
    add('pg', 'Puntos de golpe verificados', !pj.pg ? ERR : !h.tieneHist ? REV : h.coincide ? OK : REV,
      !pj.pg ? 'Faltan PG' : !h.tieneHist ? 'Sin historial de tiradas' : h.coincide ? `${h.pg} PG = ${h.suma}` : `PG ${h.pg} ≠ historial ${h.suma} (¿editados a mano?)`)
  }
  if (!pj.nombre) add('nombre', 'Nombre del personaje', REV, 'Sin nombre')
  const red = talentosRedundantes(pj)
  if (red.length) add('red', 'Talentos redundantes', REV, red.join(' '))
  return c
}

/** Normaliza un personaje importado (JSON guardado antes o con otra versión). */
export function normalizarPj(parsed) {
  const p = { ...parsed }
  p.reglas = { ...REGLAS_DEF, ...(parsed.reglas || {}) }
  for (const k of ['talentos', 'items', 'conjuros', 'idiomas', 'pgHist', 'pgDet', 'maestrias']) if (!Array.isArray(p[k])) p[k] = []
  p.stats = { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10, ...(parsed.stats || {}) }
  for (const k of Object.keys(p.stats)) p.stats[k] = Math.min(18, Math.max(3, Math.round(+p.stats[k]) || 10))
  if (p.pgDet.length !== p.pgHist.length) p.pgDet = []
  return p
}
