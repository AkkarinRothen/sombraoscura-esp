// Tesoro y tiempo de juego de una aventura (varios encuentros seguidos).
// Tesoro: tablas «Tesoros» del sitio (d100 por nivel de la tabla 0-3, 4-6, 7-9, 10+). La página dice «usá la tabla que coincida con el nivel del
// monstruo derrotado» y «los monstruos errantes solo tienen un 50% de llevar tesoro»; cuántas tiradas da una guarida es criterio nuestro (se elige en la interfaz).
// Conversión de monedas (criterio nuestro, estándar de Shadowdark): 1 mo = 10 mp = 100 mc.
import treasures from './treasures.json'

export const TIERS_TESORO = ['0-3', '4-6', '7-9', '10+']
export const tierDeNv = (nv) => (nv <= 3 ? '0-3' : nv <= 6 ? '4-6' : nv <= 9 ? '7-9' : '10+')

// «(150 mo)», «1.200 mo», «60 mp en una bota podrida», «10 mc en una bolsa»: valor en monedas de oro.
export function valorEnOro(texto) {
  const m = String(texto || '').match(/(\d[\d.]*)\s*(mo|mp|mc)\b/i)
  if (!m) return 0
  const n = parseFloat(m[1].replace(/\./g, ''))
  if (Number.isNaN(n)) return 0
  return m[2].toLowerCase() === 'mo' ? n : m[2].toLowerCase() === 'mp' ? n / 10 : n / 100
}

export function tirarTesoro(nvMax, rng) {
  const tabla = treasures.tablas[tierDeNv(nvMax)]
  const dado = 1 + Math.floor(rng() * 100)
  const fila = tabla.find((r) => dado >= r.min && dado <= r.max) || tabla[0]
  return { texto: fila.texto, oro: valorEnOro(fila.texto), magico: /m[aá]gic|facultad|virtud|defecto/i.test(fila.texto) }
}

// Percentil (0-1) de una lista de números.
export function percentil(lista, p) {
  if (!lista.length) return 0
  const o = [...lista].sort((a, b) => a - b)
  return o[Math.min(o.length - 1, Math.floor(p * o.length))]
}

export const MIN_POR_RONDA = 3 // criterio nuestro: minutos reales de mesa por ronda de combate
export const MIN_SESION = 180 // criterio nuestro: una sesión de 3 horas
