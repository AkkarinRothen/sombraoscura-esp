// Pegar y copiar la lista de monstruos de un encuentro como texto ("3 Goblin, 1 Ogro").
// Puro: no toca el DOM. Tolera mayúsculas, tildes, plurales simples y nombres parecidos.

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim()

function distancia(a, b) {
  const m = a.length
  const n = b.length
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[n]
}

// Separa "3x Goblin", "3 Goblin", "Goblin x3", "Goblin (3)" o "Goblin" (=1).
export function leerLinea(linea) {
  let t = String(linea || '').trim()
  if (!t) return null
  let cantidad = 1
  let m = t.match(/^(\d{1,3})\s*[x×*]?\s+(.+)$/i) || t.match(/^(\d{1,3})\s*[x×*]\s*(.+)$/i)
  if (m) { cantidad = Number(m[1]); t = m[2] } else {
    m = t.match(/^(.+?)\s*[x×*]\s*(\d{1,3})$/i) || t.match(/^(.+?)\s*\(\s*(\d{1,3})\s*\)$/)
    if (m) { cantidad = Number(m[2]); t = m[1] }
  }
  const nombre = t.trim()
  return nombre ? { cantidad: Math.max(1, Math.min(30, cantidad)), nombre } : null
}

export function buscarMonstruo(nombre, bestiario) {
  const q = norm(nombre)
  if (!q) return { m: null }
  const lista = bestiario.map((m) => ({ m, n: norm(m.nombre) }))
  const exacto = lista.filter((x) => x.n === q)
  if (exacto.length) return { m: exacto[0].m }
  const variantes = [q]
  if (q.endsWith('es')) variantes.push(q.slice(0, -2))
  if (q.endsWith('s')) variantes.push(q.slice(0, -1))
  for (const v of variantes) {
    const e = lista.filter((x) => x.n === v)
    if (e.length) return { m: e[0].m, aprox: true }
  }
  const empieza = lista.filter((x) => variantes.some((v) => x.n.startsWith(v) || v.startsWith(x.n)) && x.n.length >= 3)
  if (empieza.length === 1) return { m: empieza[0].m, aprox: true }
  const contiene = lista.filter((x) => variantes.some((v) => v.length >= 4 && x.n.includes(v)))
  if (contiene.length === 1) return { m: contiene[0].m, aprox: true }
  const cand = empieza.length > 1 ? empieza : contiene.length > 1 ? contiene : null
  if (cand) return { m: null, ambiguos: cand.slice(0, 4).map((x) => x.m.nombre) }
  let mejor = null
  let dMejor = Infinity
  let empate = false
  for (const x of lista) {
    for (const v of variantes) {
      const d = distancia(v, x.n)
      if (d < dMejor) { dMejor = d; mejor = x; empate = false } else if (d === dMejor && x !== mejor) empate = true
    }
  }
  const tope = Math.max(1, Math.floor(q.length * 0.25))
  if (mejor && !empate && dMejor <= tope) return { m: mejor.m, aprox: true }
  return { m: null }
}

export function leerLista(texto, bestiario) {
  const partes = String(texto || '').split(/[\n;,]+/).map(leerLinea).filter(Boolean)
  const cuentas = new Map()
  const noReconocidos = []
  const ambiguos = []
  const aproximados = []
  for (const p of partes) {
    const r = buscarMonstruo(p.nombre, bestiario)
    if (!r.m) {
      if (r.ambiguos) ambiguos.push(`${p.nombre} (¿${r.ambiguos.join(', ')}?)`)
      else noReconocidos.push(p.nombre)
      continue
    }
    if (r.aprox) aproximados.push(`${p.nombre} → ${r.m.nombre}`)
    const previo = cuentas.get(r.m.id)
    cuentas.set(r.m.id, { monstruo: r.m, cantidad: Math.min(30, (previo?.cantidad || 0) + p.cantidad) })
  }
  return { grupo: [...cuentas.values()], noReconocidos, ambiguos, aproximados }
}

export function textoLista(grupo) {
  return grupo.map((x) => `${x.cantidad} ${x.monstruo.nombre}`).join('\n')
}

// Varias escenas de una vez (encuentros encadenados). Formatos aceptados:
//  - con encabezados: «# Cripta», «#Escena 1», «## Escena 2:», «[Cripta]» o simplemente «Escena 1» / «Encuentro 2» / «Sala 3»
//    en su propia línea, y debajo los monstruos. Los monstruos también pueden ir en la misma línea del encabezado
//    («#Escena 1: 3 Goblin, 1 Ogro» o «#Escena 1 - 3 Goblin») y varios encabezados pueden ir en una sola línea;
//  - bloques separados por una línea en blanco;
//  - una escena por línea, con nombre opcional: «Cripta: 3 Esqueleto, 1 Liche» (también «1) …»).
// Devuelve además `modo`: 'encabezados' | 'bloques' | 'lineas'.
const PALABRA_ESCENA = '(?:escenas?|encuentros?|salas?|habitaci[oó]n(?:es)?|scenes?|rooms?)'
const RE_ENC_ESCENA = new RegExp(`^\\s*(${PALABRA_ESCENA}\\s*\\d+)\\s*(?:[:.\\-–—)]\\s*|\\s+)?(.*)$`, 'i')
const RE_SEP = /^(.*?)\s*(?:[:\-–—])\s*(.+)$/

// ¿La línea abre una escena? Devuelve { nombre, resto } o null.
function leerEncabezado(linea) {
  const l = String(linea).trim()
  if (!l) return null
  let t = null
  if (/^#+/.test(l)) t = l.replace(/^#+\s*/, '')
  else if (/^\[.+\]/.test(l)) {
    const m = l.match(/^\[([^\]]+)\]\s*[:\-–—]?\s*(.*)$/)
    return { nombre: m[1].trim(), resto: m[2].trim() }
  } else {
    const m = l.match(RE_ENC_ESCENA)
    if (!m) return null
    // «Escena 1: 3 Goblin» o «Escena 1 3 Goblin» o «Escena 1»; pero no «Escena 2 Goblin x3» mal leído: el número ya se consumió
    return { nombre: m[1].replace(/\s+/g, ' ').trim(), resto: m[2].trim() }
  }
  t = t.replace(/[:\s]+$/, '')
  const m = t.match(RE_ENC_ESCENA)
  if (m) return { nombre: m[1].replace(/\s+/g, ' ').trim(), resto: m[2].trim() }
  const sep = t.match(RE_SEP)
  if (sep && /\d|x|×/i.test(sep[2])) return { nombre: sep[1].trim(), resto: sep[2].trim() }
  return { nombre: t.trim(), resto: '' }
}

export function leerEscenas(texto, bestiario) {
  const crudo = String(texto || '').replace(/\r/g, '')
  // varios «#Escena» en una sola línea: se parten en líneas aparte
  const normal = crudo.replace(/[ \t]*(#+)(?=[^#\s])/g, '\n$1').replace(/[ \t]*(#+)[ \t]+(?=\S)/g, (m0, h, off, todo) => (off === 0 || todo[off - 1] === '\n' ? m0 : `\n${h} `))
  const lineas = normal.split('\n')
  const crudas = []
  let modo = 'lineas'
  if (lineas.some((l) => leerEncabezado(l))) {
    modo = 'encabezados'
    let act = null
    for (const l of lineas) {
      const h = leerEncabezado(l)
      if (h) { act = { nombre: h.nombre, txt: h.resto ? [h.resto] : [], encabezado: true }; crudas.push(act) } else if (l.trim()) { if (!act) { act = { nombre: '', txt: [] }; crudas.push(act) } act.txt.push(l) }
    }
  } else {
    const bloques = normal.split(/\n\s*\n/).map((b) => b.split('\n').filter((x) => x.trim())).filter((b) => b.length)
    if (bloques.length > 1) { modo = 'bloques'; bloques.forEach((b) => crudas.push({ nombre: '', txt: b })) } else lineas.filter((l) => l.trim()).forEach((l) => crudas.push({ nombre: '', txt: [l] }))
  }
  const escenas = []
  const noReconocidos = []
  const ambiguos = []
  const aproximados = []
  crudas.forEach((c, i) => {
    let nombre = c.nombre
    let cuerpo = c.txt.join('\n')
    const primera = c.txt[0] || ''
    const m = !nombre && c.txt.length === 1 ? primera.match(/^\s*(?:\d+\s*[.)]\s+)?([^:,;\d][^:]*?)\s*:\s*(.+)$/) : null
    if (m) { nombre = m[1].trim(); cuerpo = m[2] } else cuerpo = cuerpo.replace(/^\s*\d+\s*[.)]\s+/gm, '')
    const r = leerLista(cuerpo, bestiario)
    r.noReconocidos.forEach((x) => noReconocidos.push(`${x} (escena ${i + 1})`))
    r.ambiguos.forEach((x) => ambiguos.push(`${x} (escena ${i + 1})`))
    r.aproximados.forEach((x) => aproximados.push(x))
    if (r.grupo.length) escenas.push({ nombre: nombre || r.grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', '), grupo: r.grupo })
    else if (c.encabezado) noReconocidos.push(`${nombre || `escena ${i + 1}`}: sin monstruos reconocidos`)
  })
  return { escenas, noReconocidos, ambiguos, aproximados, modo }
}

// --- Autocompletado: la palabra que se está escribiendo en el cuadro de texto ---
// Devuelve { ini, fin, prefijo, consulta } o null. El tramo va desde el último separador (salto de línea, coma o punto y coma)
// antes del cursor hasta el siguiente; se ignora la cantidad inicial («3 Gob…») y lo que haya antes de «Nombre:».
export function tokenActual(texto, cursor) {
  const t = String(texto || '')
  const c = Math.max(0, Math.min(cursor ?? t.length, t.length))
  let ini = Math.max(t.lastIndexOf('\n', c - 1), t.lastIndexOf(',', c - 1), t.lastIndexOf(';', c - 1)) + 1
  let fin = t.slice(c).search(/[\n,;]/)
  fin = fin < 0 ? t.length : c + fin
  const seg = t.slice(ini, fin)
  if (/^\s*(#|\[)/.test(seg)) return null
  let off = 0
  const dp = seg.lastIndexOf(':')
  if (dp >= 0 && dp < c - ini) off = dp + 1
  const resto = seg.slice(off)
  const m = resto.match(/^(\s*(?:\d{1,3}\s*[x×*]?\s*)?)(.*?)(\s*(?:[x×*]\s*\d{1,3}|\(\s*\d{1,3}\s*\))?\s*)$/)
  if (!m) return null
  const consulta = m[2].trim()
  if (consulta.length < 2) return null
  return { ini: ini + off + m[1].length, fin: ini + off + m[1].length + m[2].length, consulta }
}

export function sugerencias(consulta, bestiario, max = 6, incluirExacto = false) {
  const q = norm(consulta)
  if (q.length < 2) return []
  const puntuados = []
  for (const m of bestiario) {
    const n = norm(m.nombre)
    if (n === q && !incluirExacto) return []
    let pts = -1
    if (n === q) pts = 0
    else if (n.startsWith(q)) pts = 0
    else if (n.split(' ').some((w) => w.startsWith(q))) pts = 1
    else if (n.includes(q)) pts = 2
    else if (q.length >= 4 && distancia(q, n.slice(0, q.length)) <= 1) pts = 3
    if (pts >= 0) puntuados.push({ m, pts, n })
  }
  return puntuados.sort((a, b) => a.pts - b.pts || a.n.length - b.n.length || a.n.localeCompare(b.n)).slice(0, max).map((x) => x.m)
}

export function aplicarSugerencia(texto, tok, nombre) {
  const t = String(texto)
  return { texto: t.slice(0, tok.ini) + nombre + t.slice(tok.fin), cursor: tok.ini + nombre.length }
}

export function textoEscenas(escenas) {
  return escenas.map((e, i) => `# ${e.nombre || `Escena ${i + 1}`}\n${textoLista(e.grupo)}`).join('\n\n')
}
