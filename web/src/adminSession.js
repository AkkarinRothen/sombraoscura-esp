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

// Cuentas de Google con permiso de admin. El repositorio es público, así que se guarda el hash SHA-256 del correo
// (en minúsculas) y no el correo. Igual que la clave, es una puerta de interfaz y no de seguridad: las acciones que
// escriben en la planilla de la mesa las sigue validando el servidor con la clave de MJ.
export const ADMIN_EMAIL_HASHES = ['f413dbaa7f68b619818dcf49d0ee973f0215336566c928abf97609d4898c4897']

export async function hashCorreo(correo) {
  const datos = new TextEncoder().encode(String(correo || '').trim().toLowerCase())
  const h = await globalThis.crypto.subtle.digest('SHA-256', datos)
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// user = usuario de Firebase. Exige ingreso con Google y correo verificado.
export async function esAdminCuenta(user, hashes = ADMIN_EMAIL_HASHES) {
  try {
    if (!user?.email || user.emailVerified === false) return false
    if (user.providerData?.length && !user.providerData.some((p) => p?.providerId === 'google.com')) return false
    return hashes.includes(await hashCorreo(user.email))
  } catch {
    return false
  }
}
