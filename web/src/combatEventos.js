// Eventos no combativos entre escenas (criterio nuestro: el manual no trae un sistema de trampas ni de eventos para simular).
// Un evento pide una tirada de característica (d20 + modificador contra una CD) y, si se falla, cuesta recursos: PG, conjuros, pociones.
// Pase lo que pase puede costar tiempo (minutos → antorchas) y raciones. Puro y con RNG inyectable.
import { rollDiceExpr } from './dice'

export const ATRIBUTOS_EVENTO = [['F', 'Fuerza'], ['D', 'Destreza'], ['C', 'Constitución'], ['I', 'Inteligencia'], ['S', 'Sabiduría'], ['Ca', 'Carisma']]
export const QUIEN_EVENTO = [
  ['uno', 'uno al azar tira y sufre las consecuencias'],
  ['todos', 'cada PJ tira y sufre las suyas'],
  ['mejor', 'tira el de mejor modificador por todo el grupo'],
]

// Plantillas de partida; la CD y los dados son orientativos y se ajustan en la interfaz.
export const EVENTOS_PLANTILLA = {
  dardos: { nombre: 'Trampa de dardos', tipo: 'trampa', atributo: 'D', cd: 12, quien: 'uno', dano: '1d6', exito: 'nada', conjuros: 0, pociones: 0, minutos: 0, raciones: 0 },
  techo: { nombre: 'Techo que se derrumba', tipo: 'trampa', atributo: 'D', cd: 12, quien: 'todos', dano: '2d6', exito: 'mitad', conjuros: 0, pociones: 0, minutos: 10, raciones: 0 },
  gas: { nombre: 'Gas venenoso', tipo: 'trampa', atributo: 'C', cd: 12, quien: 'todos', dano: '1d6', exito: 'mitad', conjuros: 1, pociones: 0, minutos: 0, raciones: 0 },
  cerradura: { nombre: 'Cerradura difícil', tipo: 'tirada', atributo: 'D', cd: 15, quien: 'mejor', dano: '', exito: 'nada', conjuros: 0, pociones: 0, minutos: 10, raciones: 0 },
  marcha: { nombre: 'Travesía agotadora', tipo: 'tirada', atributo: 'C', cd: 12, quien: 'todos', dano: '1d4', exito: 'nada', conjuros: 0, pociones: 0, minutos: 60, raciones: 1 },
  rio: { nombre: 'Río helado', tipo: 'tirada', atributo: 'F', cd: 13, quien: 'todos', dano: '1d6', exito: 'nada', conjuros: 0, pociones: 1, minutos: 20, raciones: 0 },
}

const entero = (v, fb = 0) => { const n = parseInt(v, 10); return Number.isNaN(n) ? fb : n }
const modDe = (p, atr) => entero(p[`mod${atr}`], 0)
export const eventoValido = (e) => !!e && typeof e === 'object' && ATRIBUTOS_EVENTO.some(([k]) => k === e.atributo)

/**
 * Resuelve los eventos de una escena para el grupo `vivos`. Devuelve los PJ que quedan (los que llegan a 0 PG mueren: criterio nuestro,
 * no hay quien los estabilice fuera del combate) y lo que costó. No modifica `vivos`.
 */
export function resolverEventos(eventos, vivos, rng = Math.random) {
  let grupo = vivos.map((p) => ({ ...p, conjuros: (p.conjuros || []).map((c) => ({ ...c })), pociones: (p.pociones || []).map((x) => ({ ...x })) }))
  const out = { vivos: grupo, muertos: [], pgPerdidos: 0, conjuros: 0, pociones: 0, minutos: 0, raciones: 0, tiradas: 0, fallos: 0, detalle: [] }
  ;(Array.isArray(eventos) ? eventos : []).filter(eventoValido).forEach((ev) => {
    if (!grupo.length) return
    const cd = entero(ev.cd, 12)
    const nombre = ev.nombre || (ev.tipo === 'trampa' ? 'Trampa' : 'Tirada de dificultad')
    out.minutos += Math.max(0, entero(ev.minutos))
    out.raciones += Math.max(0, entero(ev.raciones)) * grupo.length
    const tira = (p) => 1 + Math.floor(rng() * 20) + modDe(p, ev.atributo)
    const quien = ev.quien === 'todos' || ev.quien === 'mejor' ? ev.quien : 'uno'
    let tiradores
    let afectados
    if (quien === 'todos') { tiradores = grupo; afectados = null } // cada uno sufre solo la suya
    else if (quien === 'mejor') { tiradores = [grupo.reduce((a, b) => (modDe(b, ev.atributo) > modDe(a, ev.atributo) ? b : a))]; afectados = grupo }
    else { const p = grupo[Math.floor(rng() * grupo.length)]; tiradores = [p]; afectados = [p] }
    let fallos = 0
    tiradores.forEach((p) => {
      out.tiradas += 1
      const ok = tira(p) >= cd
      if (!ok) { fallos += 1; out.fallos += 1 }
      const objetivos = afectados || [p]
      if (ok && ev.exito !== 'mitad') return
      objetivos.forEach((o) => {
        if (!ok) {
          for (let i = 0; i < Math.max(0, entero(ev.conjuros)); i++) {
            const c = o.conjuros.find((x) => !x.perdido && !x.usadoUnaVez)
            if (c) { c.perdido = true; out.conjuros += 1 }
          }
          for (let i = 0; i < Math.max(0, entero(ev.pociones)); i++) if (o.pociones.length) { o.pociones.shift(); out.pociones += 1 }
        }
        if (ev.dano) {
          const bruto = rollDiceExpr(ev.dano, 1, rng)?.total || 0
          const dano = ok ? Math.floor(bruto / 2) : bruto
          const antes = Math.max(0, o.pg)
          o.pg = Math.max(0, o.pg - dano)
          out.pgPerdidos += antes - o.pg
        }
      })
    })
    out.detalle.push({ nombre, tiradas: tiradores.length, fallos })
    const caidos = grupo.filter((p) => p.pg <= 0)
    caidos.forEach((p) => { out.muertos.push(p.nombre); p.muerto = true })
    grupo = grupo.filter((p) => p.pg > 0)
  })
  out.vivos = grupo
  return out
}
