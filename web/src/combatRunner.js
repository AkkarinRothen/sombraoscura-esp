// Lado de la pantalla: manda el trabajo al Web Worker y devuelve una promesa. Sin Worker (pruebas, navegadores viejos) corre en el mismo hilo.
import { TABLA } from './combatTabla'

let worker = null
let seq = 0
const pendientes = new Map()

function crear() {
  const w = new Worker(new URL('./combatWorker.js', import.meta.url), { type: 'module' })
  w.onmessage = (e) => {
    const { id, progreso, resultado, error } = e.data
    const p = pendientes.get(id)
    if (!p) return
    if (progreso != null) { p.onProgreso?.(progreso); return }
    pendientes.delete(id)
    if (error) p.reject(new Error(error))
    else p.resolve(resultado)
  }
  w.onerror = (e) => {
    pendientes.forEach((p) => p.reject(new Error(e.message || 'Error en el segundo plano')))
    pendientes.clear()
    worker = null
  }
  return w
}

export function cancelarTodo() {
  if (worker) { worker.terminate(); worker = null }
  pendientes.forEach((p) => p.reject(new Error('cancelado')))
  pendientes.clear()
}

export function ejecutar(fn, args, onProgreso) {
  if (typeof Worker === 'undefined') {
    return new Promise((resolve, reject) => {
      try { resolve(TABLA[fn](args, onProgreso)) } catch (err) { reject(err) }
    })
  }
  if (!worker) worker = crear()
  const id = ++seq
  return new Promise((resolve, reject) => {
    pendientes.set(id, { resolve, reject, onProgreso })
    worker.postMessage({ id, fn, args })
  })
}
