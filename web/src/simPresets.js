// Presets de jugadores del simulador y objetos extra por PJ. Todo se guarda en este navegador (localStorage).
export const KEY_PRESETS_PJ = 'sombraoscura_sim_presets_pj_v1'
export const KEY_EXCLUIDOS = 'sombraoscura_sim_excluidos_v1'
export const KEY_OBJETOS_PJ = 'sombraoscura_sim_objetos_v1'

export function leerJson(clave, vacio, storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage?.getItem(clave) || 'null'); return v ?? vacio } catch { return vacio }
}
export function guardarJson(clave, valor, storage = globalThis.localStorage) {
  try { storage?.setItem(clave, JSON.stringify(valor)) } catch { /* sin almacenamiento */ }
}

/** Preset a partir de la selección actual: los PJ de la mesa que NO están excluidos. */
export function presetDeSeleccion(nombresMesa, excluidos) {
  return nombresMesa.filter((n) => !excluidos[n])
}

/** Excluidos que resultan de aplicar un preset: todos los de la mesa que no figuran en él. Los nombres que ya no existen se ignoran. */
export function excluidosDePreset(preset, nombresMesa) {
  const dentro = new Set(preset.pjs || [])
  return Object.fromEntries(nombresMesa.filter((n) => !dentro.has(n)).map((n) => [n, true]))
}

/** Nombres del preset que ya no están en la mesa (para avisar). */
export const faltantesDePreset = (preset, nombresMesa) => (preset.pjs || []).filter((n) => !nombresMesa.includes(n))

/** Objetos extra de un PJ: { pociones: [{ dado?, cantidad }], equipo: 'texto' } (dado vacío = por nivel). Devuelve la ficha con el equipo ampliado y las pociones a agregar. */
export function aplicarObjetosExtra(ficha, extra) {
  if (!extra) return { ficha, pociones: [] }
  const texto = String(extra.equipo || '').trim()
  const equipo = texto ? [ficha.equipo, texto].filter(Boolean).join(', ') : ficha.equipo
  // Sin dado (o con uno ilegible) la poción cura según el nivel de quien la bebe.
  const pociones = (extra.pociones || []).flatMap((p) => {
    const dado = String(p.dado || '').match(/\d*d\d+/i)?.[0]
    return Array.from({ length: Math.max(0, Math.min(10, Math.floor(Number(p.cantidad) || 0))) }, () => (dado ? { dado } : {}))
  })
  return { ficha: { ...ficha, equipo }, pociones }
}
