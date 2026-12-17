// Copia texto al portapapeles con respaldo: navigator.clipboard (solo en https/localhost con permiso),
// luego document.execCommand('copy') sobre un textarea, y si todo falla selecciona el texto para Ctrl+C.
// Devuelve 'ok' o 'manual'.
export async function copiarTexto(texto, campo = null) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(texto)
      return 'ok'
    }
  } catch { /* cae al respaldo */ }
  const previo = document.activeElement
  const el = campo || Object.assign(document.createElement('textarea'), { value: texto })
  if (!campo) {
    el.setAttribute('readonly', '')
    el.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(el)
  }
  let ok = false
  try {
    el.focus()
    el.select()
    el.setSelectionRange?.(0, texto.length)
    ok = document.execCommand('copy')
  } catch { ok = false }
  if (!campo) { el.remove(); previo?.focus?.() }
  if (!ok && campo) { campo.focus(); campo.select() } // queda seleccionado para Ctrl+C
  return ok ? 'ok' : 'manual'
}
