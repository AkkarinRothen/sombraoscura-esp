// Ayudas puras para la escena animada del simulador: efectos de conjuros, luz de antorcha, cámara, ritmo e iniciativa.

/** Escena sin mapa (criterio nuestro): monstruos arriba y PJ abajo, en tantas filas como hagan falta (máx. 8 por fila) para que no se amontonen. */
export function vistaSinMapa(nPj, nMon) {
  const cols = Math.max(3, Math.min(8, Math.max(nPj, nMon)))
  const filasM = Math.max(1, Math.ceil(nMon / cols))
  const filasP = Math.max(1, Math.ceil(nPj / cols))
  const rows = filasM + filasP
  return { cols, rows, filasM, filasP, terreno: Array.from({ length: rows }, () => Array(cols).fill('l')) }
}
/** Posición de la ficha número `n` de su bando en la vista sin mapa. */
export function posSinMapa(vista, bando, n) {
  const fila = Math.floor(n / vista.cols)
  return { x: n % vista.cols, y: bando === 'pj' ? (vista.filasM ?? 1) + fila : fila }
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Estilo visual de un conjuro según su nombre y tipo (solo es presentación, no cambia el resultado).
export function claseConjuro(nombre, ctipo) {
  const n = norm(nombre)
  if (/relampago|rayo|trueno|descarga/.test(n)) return 'rayo'
  if (/bola de fuego|fuego|llama|ardiente|incinera|flamigero/.test(n)) return 'fuego'
  if (ctipo === 'dormir' || /dormir|sueno/.test(n)) return 'sueno'
  if (/cura|sana|sanar|curar/.test(n) || ctipo === 'cura' || ctipo === 'cura-masa' || ctipo === 'cura-total') return 'cura'
  if (/castigo|fe|sagrad|expulsar|divin/.test(n)) return 'sagrado'
  if (ctipo === 'mata' || /muerte|desintegr/.test(n)) return 'oscuro'
  return 'arcano'
}

// Efecto de conjuro para un paso del registro, o null: { clase, area, de, a, fase }.
export function efectoConjuro(cuadro) {
  if (!cuadro) return null
  if (cuadro.evento === 'conjuro') return { clase: claseConjuro(cuadro.conjuro, cuadro.ctipo), area: false, de: cuadro.de, a: null, fase: cuadro.exito ? 'lanza' : 'falla' }
  if (cuadro.evento === 'conjuroObjetivo') return { clase: claseConjuro(cuadro.conjuro, cuadro.ctipo), area: !!cuadro.area, de: cuadro.de, a: cuadro.a, fase: 'impacta' }
  if (cuadro.evento === 'cura' && cuadro.conjuro) return { clase: 'cura', area: false, de: cuadro.de || null, a: cuadro.a, fase: 'impacta' }
  return null
}

// Radio de luz (en zonas) de la antorcha según los minutos que le quedan. Es una ilustración: la antorcha del juego ilumina «cerca».
export function radioLuz(minRestantes, total = 60) {
  const f = Math.max(0, Math.min(1, minRestantes / total))
  if (minRestantes <= 0) return 0.6
  return 1.1 + 3.4 * f
}

// Centro de la luz: la media de las posiciones de los PJ en pie (en zonas, con 0,5 de centrado de celda).
export function centroLuz(estado) {
  const vivos = (estado || []).filter((e) => e.bando === 'pj' && !e.muerto && !e.huyo)
  const lista = vivos.length ? vivos : (estado || []).filter((e) => e.bando === 'pj')
  if (!lista.length) return null
  return { x: lista.reduce((a, e) => a + e.x, 0) / lista.length + 0.5, y: lista.reduce((a, e) => a + e.y, 0) / lista.length + 0.5 }
}

// Cámara: acerca la vista al que actúa. Devuelve { scale, tx, ty } para `translate(tx,ty) scale(scale)` con origen arriba a la izquierda.
export function camara(punto, ancho, alto, celda, zoom = 1.7) {
  if (!punto || zoom <= 1) return { scale: 1, tx: 0, ty: 0 }
  const px = punto.x * celda
  const py = punto.y * celda
  const tx = Math.min(0, Math.max(ancho - ancho * zoom, ancho / 2 - px * zoom))
  const ty = Math.min(0, Math.max(alto - alto * zoom, alto / 2 - py * zoom))
  return { scale: zoom, tx, ty }
}

// Cuánto dura un paso de la reproducción: cámara lenta en críticos, caídas y muertes.
export function duracionPaso(cuadro, base = 900) {
  if (!cuadro) return base
  if (cuadro.critico || cuadro.evento === 'caida' || cuadro.evento === 'muerte') return Math.round(base * 2.4)
  if (cuadro.evento === 'conjuro' || cuadro.evento === 'conjuroObjetivo') return Math.round(base * 1.4)
  return base
}

// Orden de iniciativa visible en el paso i: [{ nombre, activo, fuera }].
export function ordenIniciativa(registro, i) {
  const ini = registro.find((e) => e.evento === 'iniciativa')
  if (!ini) return []
  const cuadro = registro[Math.min(i, registro.length - 1)]
  const est = Object.fromEntries((cuadro?.estado || []).map((e) => [e.nombre, e]))
  return ini.orden.map((nombre) => {
    const e = est[nombre]
    return { nombre, bando: e?.bando, activo: !!cuadro?.actor && cuadro.actor === nombre, fuera: !!e && (e.muerto || e.huyo) }
  })
}

// Texto para la mesa: cuenta lo que pasa sin tiradas, CA ni PG de los monstruos.
export function narrarMesa(cuadro) {
  if (!cuadro) return ''
  switch (cuadro.evento) {
    case 'ataque': return `${cuadro.de} ataca a ${cuadro.a}: ${cuadro.impacta ? (cuadro.critico ? '¡golpe crítico!' : 'impacta') : 'falla'}`
    case 'dano': return `${cuadro.a} recibe un golpe`
    case 'cura': return `${cuadro.a} se recupera`
    case 'caida': return `${cuadro.a} cae inconsciente`
    case 'muerte': return `${cuadro.a} muere`
    case 'conjuro': return `${cuadro.de} lanza ${cuadro.conjuro}${cuadro.exito ? '' : ' y el conjuro falla'}`
    default: return cuadro.texto && /se mueve|huye|aguantan|se duerme|entra en furia|bebe/.test(cuadro.texto) && !/\d/.test(cuadro.texto) ? cuadro.texto : ''
  }
}

// Estado aproximado de un monstruo para la vista de mesa (sin números).
export function estadoVisible(pg, pgMax) {
  if (pgMax <= 0) return 'sano'
  const r = pg / pgMax
  if (r <= 0) return 'caido'
  if (r > 0.66) return 'sano'
  if (r > 0.33) return 'herido'
  return 'malherido'
}

// ── Ayudas de la vista animada en mapa ─────────────────────────────────────

/** Quién se movió entre el cuadro anterior y el actual: [{ nombre, desde:[x,y], hasta:[x,y] }]. */
export function rastros(registro, i) {
  if (!registro || i <= 0 || !registro[i] || !registro[i - 1]) return []
  const antes = Object.fromEntries((registro[i - 1].estado || []).map((e) => [e.nombre, e]))
  const out = []
  for (const e of registro[i].estado || []) {
    const p = antes[e.nombre]
    if (!p || p.x == null || e.x == null || e.ausente || p.ausente) continue
    if (p.x !== e.x || p.y !== e.y) out.push({ nombre: e.nombre, desde: [p.x, p.y], hasta: [e.x, e.y] })
  }
  return out
}

const MARCA_EVENTO = { muerte: '☠', caida: '⚠', cura: '✚', refuerzos: '⚑' }

/** Marcas para la barra de pasos: inicio de cada ronda y hechos clave (muertes, caídas, curas, refuerzos). */
export function marcasPasos(registro) {
  const out = []
  let ronda = null
  registro.forEach((e, k) => {
    if (e.texto && e.texto.startsWith('—') && e.ronda !== ronda) {
      ronda = e.ronda
      out.push({ k, tipo: 'ronda', simbolo: String(e.ronda ?? ''), titulo: `Ronda ${e.ronda ?? ''}` })
    } else if (MARCA_EVENTO[e.evento]) {
      out.push({ k, tipo: e.evento, simbolo: MARCA_EVENTO[e.evento], titulo: e.texto })
    }
  })
  return out
}

export const ZOOM_MIN = 0.6
export const ZOOM_MAX = 1.8
export function acotarZoom(z) {
  return Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z)) * 100) / 100
}
