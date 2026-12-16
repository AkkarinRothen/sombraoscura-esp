// Retratos para las fichas del simulador: reutiliza las ilustraciones de las tiras de seguimiento y los retratos del sitio.
import { IMG_CACHE_KEY, PORTRAITS, loadStrips, resolveStripImage } from './trackerStrips'

const fold = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const slug = (t) => fold(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// «Goblin 3» → «Goblin» (los monstruos repetidos se numeran en el simulador).
export const nombreBase = (n) => String(n || '').replace(/\s+\d+$/, '').trim()

function leerCache(storage) {
  try { const o = JSON.parse(storage?.getItem(IMG_CACHE_KEY) || '{}'); return o && typeof o === 'object' ? o : {} } catch { return {} }
}

// Mapa nombre (sin tildes ni mayúsculas) → imagen de las tiras guardadas en este navegador.
export function retratosDeTiras(storage = globalThis.localStorage) {
  const out = {}
  if (!storage) return out
  const imgs = leerCache(storage)
  loadStrips(storage).forEach((s) => {
    if (!s.image || !s.nombre) return
    const src = resolveStripImage(s.image, imgs)
    if (src && !out[fold(s.nombre)]) out[fold(s.nombre)] = src
  })
  return out
}

// info: { imagen, clase, linaje } de un PJ. Devuelve una URL o '' (entonces la ficha usa sus iniciales).
export function retratoDe(nombre, bando, { tiras = {}, info = null, urlBase = '/' } = {}) {
  const k = fold(nombreBase(nombre))
  if (tiras[fold(nombre)]) return tiras[fold(nombre)]
  if (tiras[k]) return tiras[k]
  const img = (slugName) => `${urlBase}img/${slugName}.webp`
  if (bando === 'pj') {
    const raw = String(info?.imagen || '').trim()
    if (/^(https?:\/\/|data:image\/)/i.test(raw)) return raw
    for (const c of [raw, info?.clase, info?.linaje]) {
      const s = slug(c)
      if (PORTRAITS.includes(s)) return img(s)
    }
    return ''
  }
  const s = slug(nombreBase(nombre))
  return PORTRAITS.includes(s) ? img(s) : ''
}

// Resuelve el retrato de cada ficha de un mapa: [{ nombre, bando }] → { nombre: src }.
export function retratosDeFichas(fichas, infoPj = {}, opciones = {}) {
  return Object.fromEntries(fichas.map((f) => [f.nombre, retratoDe(f.nombre, f.bando, { ...opciones, info: infoPj[f.nombre] })]).filter(([, v]) => v))
}

// Color estable para las iniciales de quien no tiene retrato.
export function colorDe(nombre, bando) {
  let h = 0
  for (const ch of nombreBase(nombre)) h = (h * 31 + ch.charCodeAt(0)) % 360
  return bando === 'pj' ? `hsl(${200 + (h % 40)} 55% 38%)` : `hsl(${(h % 30) - 5} 55% 38%)`
}
