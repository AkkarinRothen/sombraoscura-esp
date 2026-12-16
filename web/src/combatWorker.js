// Web Worker: ejecuta las simulaciones pesadas sin trabar la pantalla.
import { TABLA } from './combatTabla'

self.onmessage = (e) => {
  const { id, fn, args } = e.data
  try {
    const out = TABLA[fn](args, (p) => self.postMessage({ id, progreso: p }))
    self.postMessage({ id, resultado: out })
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) })
  }
}
