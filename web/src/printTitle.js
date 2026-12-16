// Nombres de archivo descriptivos para descargas e impresión a PDF.
// El navegador usa document.title como nombre sugerido al "Guardar como PDF".

export function slugify(s, fallback = 'archivo') {
  const out = String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return out || fallback
}

export function fechaIso(d = new Date()) {
  return d.toISOString().slice(0, 10)
}

// Imprime con un título temporal y lo restaura al terminar.
export function printConTitulo(titulo, printFn = () => window.print()) {
  const previo = document.title
  const limpio = String(titulo || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (limpio) document.title = limpio
  let restaurado = false
  const restaurar = () => {
    if (restaurado) return
    restaurado = true
    document.title = previo
    window.removeEventListener('afterprint', restaurar)
  }
  window.addEventListener('afterprint', restaurar)
  try {
    printFn()
  } finally {
    setTimeout(restaurar, 1500)
  }
}

export function tituloPersonaje(p) {
  const nombre = p?.nombre || 'Personaje'
  const det = [p?.linaje, p?.clase, p?.nivel ? `nivel ${p.nivel}` : ''].filter(Boolean).join(' ')
  return `${nombre}${det ? ' - ' + det : ''} - Hoja de personaje Shadowdark`
}
