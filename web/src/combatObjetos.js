// Objetos mágicos que el simulador sabe aplicar a un PJ (leídos del texto del Equipo de la ficha y del catálogo de Tesoros).
// Solo se aplican efectos con números explícitos en el texto del objeto; el resto se avisa como «no simulado».
// Restricciones de alineamiento, clase o linaje no se comprueban (se asume que el PJ puede usarlo).

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()

// «Tu estadística de X pasa a ser 18 (+4)»: sube el modificador a +4 si era menor.
export const OBJETO_ATRIBUTO = {
  'amuleto-de-vitalidad': 'C',
  'sombrero-de-intelecto': 'I',
  'diadema-de-sabiduria': 'S',
  'colgante-del-encanto': 'Ca',
  'guantes-de-destreza': 'D',
  'guanteletes-del-forzudo': 'F',
}
export const OBJETO_CA = { 'brazales-de-defensa': 1, 'yelmo-astado-de-ramlaat': 1 }
export const OBJETO_DANO = {
  'brazales-de-arqueria': { rango: true, n: 1 }, // +1 de daño con armas a distancia
  'armadura-del-oni': { rango: false, n: 1 }, // +1 de daño con armas cuerpo a cuerpo
}
// Objetos con efecto propio implementado en el motor.
export const OBJETO_ESPECIAL = ['anillo-de-bola-de-fuego', 'anillo-de-ramlaat']

const ARMADURA = /gambes|placas|cota de malla|cuero|armadura|escudo|malla|coraza/i

// «Bonificación. Espada larga +2. +2 si es empuñada por…»: devuelve { tipo, nombre, n } o null.
export function leerBonificacion(item) {
  const r = (item.rasgos || []).find((x) => /^bonificaci[oó]n/i.test(String(x)))
  if (!r) return null
  const m = String(r).match(/^Bonificaci[oó]n\.\s*([^+]+?)\s*\+(\d+)/i)
  if (!m) return null
  const nombre = m[1].trim()
  return { tipo: ARMADURA.test(nombre) ? 'armadura' : 'arma', nombre, n: parseInt(m[2], 10) }
}

// Objetos del catálogo que aparecen nombrados en el texto del equipo («Espada de los Ancestros, 3 antorchas…»).
export function objetosDeEquipo(equipo, catalogo) {
  const partes = String(equipo || '').split(/\s*[,;·\n]\s*/).map(norm).filter(Boolean)
  const ordenados = [...(catalogo || [])].sort((a, b) => b.nombre.length - a.nombre.length)
  const usados = new Set()
  const out = []
  partes.forEach((parte, i) => {
    const it = ordenados.find((o) => !usados.has(o.id) && parte.includes(norm(o.nombre)))
    if (it) { usados.add(it.id); out.push(it); partes[i] = '' }
  })
  return out
}

export function sumarAlDado(dado, n) {
  const m = String(dado || '').replace(/\s+/g, '').match(/^(\d*d\d+|\d+)([+-]\d+)?$/i)
  if (!m || !n) return dado
  const b = (m[2] ? parseInt(m[2], 10) : 0) + n
  return b ? `${m[1]}${b > 0 ? '+' : ''}${b}` : m[1]
}

// ¿El nombre del arma del objeto («Espada larga», «Arco largo») corresponde a un ataque de la ficha («Espada larga +3 (1d8)»)?
export function coincideArma(nombreArma, nombreAtaque) {
  const a = norm(nombreArma)
  const t = norm(nombreAtaque)
  if (!a || !t) return false
  return t.includes(a) || a.includes(t) || a.split(' ').every((w) => t.includes(w))
}
