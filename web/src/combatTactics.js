// Tácticas de los monstruos según su tipo y cuántos son. CRITERIO NUESTRO (el Bestiario y las Reglas no describen comportamiento):
// se decide por la cantidad de unidades, el nivel, la inteligencia (mod. de INT) y si lanza conjuros. Todo es editable en la interfaz.
import { isSpellTrait } from './trackerStrips'
import { parseMonsterStats } from './monsterCards'

export const TACTICAS = {
  rodear: { nombre: 'Rodear: atacan al más cercano', objetivo: 'cercano', espera: false },
  debil: { nombre: 'Enfocar al más herido', objetivo: 'debil', espera: false },
  lanzador: { nombre: 'Enfocar al lanzador de conjuros', objetivo: 'lanzador', espera: false },
  jefe: { nombre: 'Jefe: espera atrás y enfoca al lanzador', objetivo: 'lanzador', espera: true },
  cobarde: { nombre: 'Cobarde: huye al caer 1/3 del grupo', objetivo: 'cercano', espera: false, moralFraccion: 1 / 3 },
  valiente: { nombre: 'Valiente: nunca huye', objetivo: 'cercano', espera: false, valiente: true },
  azar: { nombre: 'Al azar', objetivo: 'azar', espera: false },
}

// Devuelve { clave, motivo } con la táctica sugerida para un tipo de monstruo.
export function tacticaAutomatica(monstruo, cantidad, totalUnidades, hayOtrosTipos) {
  const st = parseMonsterStats(monstruo)
  const inteligencia = parseInt(String(st.mods?.I ?? '0').replace('+-', '-'), 10) || 0
  const nv = parseInt(monstruo.nv, 10) || 0
  const lanzador = (monstruo.rasgos || []).some(isSpellTrait)
  if (lanzador) return { clave: nv >= 4 ? 'jefe' : 'lanzador', motivo: 'lanza conjuros' }
  if (nv >= 6 && totalUnidades >= 2) return { clave: 'jefe', motivo: `NV ${nv} acompañado: lidera desde atrás` }
  if (cantidad >= 4) return { clave: 'rodear', motivo: `horda de ${cantidad}` }
  if (inteligencia <= -2) return { clave: 'rodear', motivo: 'bestia (INT baja)' }
  return { clave: 'debil', motivo: hayOtrosTipos ? 'inteligente en grupo mixto' : 'inteligente' }
}

// Estrategias de los PJ para comparar (criterio nuestro).
export const ESTRATEGIAS_PJ = {
  base: { nombre: 'Base (más herido, curar a la mitad)', objetivo: 'debil', curar: 'normal', conjuros: 'siempre' },
  amenaza: { nombre: 'Enfocar al más peligroso (mayor NV)', objetivo: 'amenaza', curar: 'normal', conjuros: 'siempre' },
  cercano: { nombre: 'Atacar al más cercano', objetivo: 'cercano', curar: 'normal', conjuros: 'siempre' },
  curarPronto: { nombre: 'Curar pronto (aliados al 75%)', objetivo: 'debil', curar: 'pronto', conjuros: 'siempre' },
  curarTarde: { nombre: 'Curar solo a los caídos', objetivo: 'debil', curar: 'tarde', conjuros: 'siempre' },
  ahorrar: { nombre: 'Guardar conjuros de daño para el jefe', objetivo: 'amenaza', curar: 'normal', conjuros: 'jefe' },
}
