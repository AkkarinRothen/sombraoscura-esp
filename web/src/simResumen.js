// Resumen en texto de lo que se va a simular (para el asistente por pasos). Funciones puras: sin React.
// Cada fila lleva el paso del asistente donde se cambia ('grupo' | 'encuentro' | 'reglas') y, si falta algo para simular, `falta: true`.

const ETQ_RETIRADA = (r) => (Number(r) > 0 ? `se retira con ${Math.round(Number(r) * 100)} % de PG` : 'pelea hasta el final')
const ETQ_CURAR = { pronto: 'cura pronto (aliados al 75 %)', normal: 'cura a la mitad (50 %)', tarde: 'cura solo a los caídos' }
const ETQ_ORDEN = { iniciativa: 'iniciativa normal', lanzadores: 'los lanzadores actúan primero', melee: 'los de cuerpo a cuerpo actúan primero' }

export function resumenSimulacion({ pjs = [], grupo = [], usarMapa = false, opts = {}, descansoAuto = null }) {
  const filas = []
  if (!pjs.length) filas.push({ paso: 'grupo', titulo: 'Grupo', texto: 'Todavía no hay personajes: leelos de la mesa, elegí uno del Creador o agregá uno a mano.', falta: true })
  else filas.push({ paso: 'grupo', titulo: 'Grupo', texto: `${pjs.length} PJ: ${pjs.map((p) => p.nombre).join(', ')}` })

  const total = grupo.reduce((a, x) => a + (x.cantidad || 0), 0)
  if (!total) filas.push({ paso: 'encuentro', titulo: 'Encuentro', texto: 'Todavía no hay monstruos: buscalos en el Bestiario o pegá una lista.', falta: true })
  else filas.push({ paso: 'encuentro', titulo: 'Encuentro', texto: `${total} monstruo${total === 1 ? '' : 's'}: ${grupo.map((x) => `${x.cantidad}× ${x.monstruo?.nombre || x.id}`).join(', ')}` })

  filas.push({ paso: 'encuentro', titulo: 'Mapa', texto: usarMapa ? 'con mapa por zonas (distancias, línea de visión)' : 'sin mapa: todos pelean a rango melee' })
  const enem = opts.facciones?.enemistades?.length || 0
  const refu = Object.keys(opts.refuerzos || {}).filter((k) => Number(opts.refuerzos[k]) > 1).length
  if (enem || refu) filas.push({ paso: 'encuentro', titulo: 'Facciones y refuerzos', texto: [enem ? `${enem} enemistad${enem === 1 ? '' : 'es'} entre monstruos` : '', refu ? `${refu} tipo${refu === 1 ? '' : 's'} de monstruo con refuerzos` : ''].filter(Boolean).join(' · ') })

  const e = { curar: 'normal', orden: 'iniciativa', retirada: 0, curaA: 'herido', conjuros: 'siempre', ...(opts.estrategiaPj || {}) }
  const tact = [ETQ_RETIRADA(e.retirada), ETQ_CURAR[e.curar] || ETQ_CURAR.normal, e.curaA === 'lanzadores' ? 'cura primero a los lanzadores' : 'cura primero al más herido', e.conjuros === 'jefe' ? 'guarda los conjuros de daño para el jefe' : 'usa los conjuros de daño siempre', ETQ_ORDEN[e.orden] || ETQ_ORDEN.iniciativa]
  filas.push({ paso: 'reglas', titulo: 'Tácticas del grupo', texto: tact.join(' · ') })

  const reglas = [`${opts.n || 500} combates`, opts.moral === false ? 'sin moral' : `moral: ${opts.moralModo === 'rendirse' ? 'se rinden' : 'huyen'}`, opts.sorpresa && opts.sorpresa !== 'ninguna' ? `sorpresa: ${opts.sorpresa === 'pj' ? 'los PJ' : 'los monstruos'}` : 'sin sorpresa']
  const pel = opts.peligros?.length || 0
  if (pel) reglas.push(`${pel} peligro${pel === 1 ? '' : 's'}`)
  filas.push({ paso: 'reglas', titulo: 'Reglas', texto: reglas.join(' · ') })
  if (descansoAuto) filas.push({ paso: null, titulo: 'Descanso automático (sesiones)', texto: `descansan con menos de ${Math.round(descansoAuto.pg * 100)} % de PG o con ${Math.round(descansoAuto.conjuros * 100)} % de conjuros gastados` })
  return { filas, listo: pjs.length > 0 && total > 0 }
}
