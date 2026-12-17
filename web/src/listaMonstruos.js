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
//  - con encabezados: «# Cripta» (o «[Cripta]») y debajo los monstruos;
//  - bloques separados por una línea en blanco;
//  - una escena por línea, con nombre opcional: «Cripta: 3 Esqueleto, 1 Liche» (también «1) …»).
export function leerEscenas(texto, bestiario) {
  const lineas = String(texto || '').replace(/\r/g, '').split('\n')
  const esEnc = (l) => /^\s*(#+\s*.+|\[.+\])\s*$/.test(l)
  const crudas = []
  if (lineas.some(esEnc)) {
    let act = null
    for (const l of lineas) {
      if (esEnc(l)) { act = { nombre: l.trim().replace(/^#+\s*/, '').replace(/^\[|\]$/g, '').trim(), txt: [] }; crudas.push(act) } else if (l.trim()) { if (!act) { act = { nombre: '', txt: [] }; crudas.push(act) } act.txt.push(l) }
    }
  } else {
    const bloques = String(texto || '').replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.split('\n').filter((x) => x.trim())).filter((b) => b.length)
    if (bloques.length > 1) bloques.forEach((b) => crudas.push({ nombre: '', txt: b }))
    else lineas.filter((l) => l.trim()).forEach((l) => crudas.push({ nombre: '', txt: [l] }))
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
  })
  return { escenas, noReconocidos, ambiguos, aproximados }
}

export function textoEscenas(escenas) {
  return escenas.map((e, i) => `# ${e.nombre || `Escena ${i + 1}`}\n${textoLista(e.grupo)}`).join('\n\n')
}
