// Encuentros aleatorios a medida: toma las tablas de encuentros por entorno (gmData), reconoce qué criaturas del Bestiario
// nombra cada entrada y ajusta las cantidades con el simulador hasta que el encuentro sea «Justo» para el grupo.
import gmData from './gmData.json'
import { rollDiceExpr } from './dice'
import { equilibrar } from './combatSim'

export const ENTORNOS = Object.keys(gmData.encuentros)

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const palabras = (s) => norm(s).replace(/[^a-zñ0-9 ]/g, ' ').split(/\s+/).filter(Boolean)

// Variantes de escritura entre las tablas y el Bestiario («trol» / «Troll»).
const ALIAS = { trol: 'troll', trols: 'troll', troles: 'troll' }
const casiIgual = (a, b) => a === b || ALIAS[a] === b

const singulares = (w) => [w, w.endsWith('es') ? w.slice(0, -2) : null, w.endsWith('s') ? w.slice(0, -1) : null].filter(Boolean)
const NUMEROS = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }

// Cantidad escrita justo antes del nombre: «3d6», «2», «un», «dos». Sin número: 1.
function cantidadAntes(ws, idx) {
  for (let j = idx - 1; j >= Math.max(0, idx - 3); j--) {
    if (/^\d*d\d+$/.test(ws[j])) return ws[j].startsWith('d') ? `1${ws[j]}` : ws[j]
    if (/^\d+$/.test(ws[j])) return ws[j]
    if (NUMEROS[ws[j]]) return String(NUMEROS[ws[j]])
  }
  return '1'
}

export function entradasDeEntorno(entorno, bestiario) {
  const tabla = gmData.encuentros[entorno] || []
  const nombres = bestiario.map((m) => ({ m, ws: palabras(m.nombre) })).filter((x) => x.ws.length)
  return tabla.map((e) => {
    const ws = palabras(e.texto)
    const unidades = []
    nombres.forEach(({ m, ws: nw }) => {
      const idxs = nw.map((n) => ws.findIndex((w) => singulares(w).some((v) => casiIgual(v, n))))
      if (idxs.some((i) => i < 0)) return
      if (unidades.some((u) => u.monstruo.nombre.length >= m.nombre.length && norm(u.monstruo.nombre).includes(norm(m.nombre)))) return
      unidades.push({ monstruo: m, cantidad: cantidadAntes(ws, Math.min(...idxs)) })
    })
    // Si una criatura es parte del nombre de otra más larga ya reconocida, se queda la más larga.
    const filtradas = unidades.filter((u) => !unidades.some((o) => o !== u && o.monstruo.nombre.length > u.monstruo.nombre.length && norm(o.monstruo.nombre).includes(norm(u.monstruo.nombre))))
    return { texto: e.texto, unidades: filtradas }
  }).filter((e) => e.unidades.length)
}

export function generarEncuentro(pjs, entorno, bestiario, opts = {}, rng = Math.random, { intentos = 10 } = {}) {
  const nivel = pjs.length ? pjs.reduce((a, p) => a + (p.nivel || 1), 0) / pjs.length : 1
  const entradas = entradasDeEntorno(entorno, bestiario)
    .filter((e) => e.unidades.every((u) => (parseInt(u.monstruo.nv, 10) || 0) <= nivel + 4)) // criterio nuestro: no más de 4 niveles sobre el grupo
  if (!entradas.length) return null
  let mejor = null
  for (let i = 0; i < intentos; i++) {
    const entrada = entradas[Math.floor(rng() * entradas.length)]
    const grupo = entrada.unidades.map((u) => ({ monstruo: u.monstruo, cantidad: Math.max(1, Math.min(30, rollDiceExpr(u.cantidad, 1, rng)?.total || 1)) }))
    const r = equilibrar(pjs, grupo, { ...opts, n: opts.n || 150 }, 'justo', 10)
    const dist = Math.abs(r.resumen.victoria - 0.9)
    if (!mejor || (r.alcanzado && !mejor.alcanzado) || (r.alcanzado === mejor.alcanzado && dist < mejor.dist)) mejor = { entrada, ...r, dist, intentos: i + 1 }
    if (r.alcanzado) break
  }
  return mejor
}
