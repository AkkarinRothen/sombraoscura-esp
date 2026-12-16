// El modo MJ/admin se activa en el Lobby con la clave de la mesa y vive en sessionStorage (por pestaña del navegador).
// Es una puerta de interfaz, no de seguridad: el sitio es estático y todo el código llega al navegador.
export const ADMIN_KEY = 'sombraoscura_mj_key'

export function esAdmin(storage = globalThis.sessionStorage) {
  try {
    return !!storage?.getItem(ADMIN_KEY)
  } catch {
    return false
  }
}
