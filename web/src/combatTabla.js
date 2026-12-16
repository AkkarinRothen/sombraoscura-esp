// Funciones que puede ejecutar el simulador, tanto en un Web Worker como (si no hay Worker) en el hilo principal.
import { acumular, compararEstrategias, crearAcumulador, equilibrar, mulberry32, resumirAcumulador, simularCampana, sugerirAjustes } from './combatSim'
import { generarEncuentro } from './combatGen'

const LOTE = 250

export const TABLA = {
  simularMuchos({ combatientes, opts }, progreso) {
    const { n = 500, semilla = null, ...reglas } = opts
    const rng = semilla == null ? Math.random : mulberry32(semilla)
    const acc = crearAcumulador()
    const total = Math.max(1, n)
    for (let hecho = 0; hecho < total;) {
      const k = Math.min(LOTE, total - hecho)
      acumular(acc, combatientes, reglas, k, rng)
      hecho += k
      if (progreso) progreso(hecho / total)
    }
    return resumirAcumulador(acc, combatientes)
  },
  equilibrar: ({ pjs, grupo, opts }) => equilibrar(pjs, grupo, opts, 'justo'),
  sugerirAjustes: ({ pjs, grupo, opts }) => sugerirAjustes(pjs, grupo, opts),
  simularCampana: ({ pjs, encuentros, opts }) => simularCampana(pjs, encuentros, opts),
  compararEstrategias: ({ combatientes, opts }) => compararEstrategias(combatientes, opts),
  generarEncuentro: ({ pjs, entorno, bestiario, opts, semilla }) => generarEncuentro(pjs, entorno, bestiario, opts, semilla == null ? Math.random : mulberry32(semilla)),
}
