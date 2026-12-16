// Lee los personajes de la mesa que el Lobby ya dejó guardados en el navegador
// (caché de la planilla o modo local) para usarlos en el tracker de combate.
const CACHE_KEY = 'sombraoscura_lobby_cache_v1'
const DEMO_KEY = 'sombraoscura_lobby_demo_v1'
const HP_KEY = 'sombraoscura_lobby_hp_v1'

function leerJson(storage, key) {
  try {
    return JSON.parse(storage.getItem(key) || 'null')
  } catch {
    return null
  }
}

const entero = (v) => {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? 0 : n
}

export function leerJugadoresMesa(storage = globalThis.localStorage) {
  if (!storage) return []
  const cache = leerJson(storage, CACHE_KEY)
  const demo = leerJson(storage, DEMO_KEY)
  const lista = Array.isArray(cache?.personajes) && cache.personajes.length
    ? cache.personajes
    : Array.isArray(demo) ? demo : []
  const hp = leerJson(storage, HP_KEY) || {}
  return lista
    .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim())
    .map((p) => {
      const max = Math.max(0, entero(p.pg))
      const actual = hp[p.nombre] != null ? entero(hp[p.nombre]) : max
      return { nombre: p.nombre.trim(), pvMax: max, pv: actual, ca: Math.max(0, entero(p.ca)) }
    })
}

const txt = (v) => String(v ?? '').trim()

// Igual que leerJugadoresMesa pero conserva los datos de la ficha (atributos, ataques, conjuros, equipo…)
// para armar tiras completas. Los campos ausentes quedan como cadenas vacías.
export function leerFichasMesa(storage = globalThis.localStorage) {
  if (!storage) return []
  const cache = leerJson(storage, CACHE_KEY)
  const demo = leerJson(storage, DEMO_KEY)
  const lista = Array.isArray(cache?.personajes) && cache.personajes.length
    ? cache.personajes
    : Array.isArray(demo) ? demo : []
  const base = Object.fromEntries(leerJugadoresMesa(storage).map((j) => [j.nombre, j]))
  return lista
    .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim())
    .map((p) => ({
      ...base[p.nombre.trim()],
      linaje: txt(p.linaje),
      clase: txt(p.clase),
      nivel: txt(p.nivel),
      mods: { F: txt(p.fue), D: txt(p.des), C: txt(p.con), I: txt(p.int), S: txt(p.sab), Ca: txt(p.car) },
      ataques: txt(p.ataques),
      conjuros: txt(p.conjuros),
      equipo: txt(p.equipo),
      rasgo: txt(p.rasgo),
      imagen: txt(p.imagen),
      alineamiento: txt(p.alineamiento),
      deidad: txt(p.deidad),
      titulo: txt(p.titulo),
      trasfondo: txt(p.trasfondo),
      idiomas: txt(p.idiomas),
      oro: txt(p.oro),
      historia: txt(p.historia),
      jugador: txt(p.jugador),
    }))
}
