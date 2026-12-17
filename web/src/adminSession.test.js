import { describe, expect, it } from 'vitest'
import { ADMIN_KEY, esAdmin, esAdminCuenta, hashCorreo } from './adminSession'

const fake = (v) => ({ getItem: (k) => (k === ADMIN_KEY ? v : null) })

describe('esAdmin', () => {
  it('solo es admin con la clave guardada en la sesión', () => {
    expect(esAdmin(fake('clave'))).toBe(true)
    expect(esAdmin(fake(''))).toBe(false)
    expect(esAdmin(fake(null))).toBe(false)
    expect(esAdmin({ getItem: () => { throw new Error('x') } })).toBe(false)
  })
})

describe('esAdminCuenta', () => {
  const g = (email, extra = {}) => ({ email, emailVerified: true, providerData: [{ providerId: 'google.com' }], ...extra })
  it('reconoce la cuenta de Google autorizada sin importar mayúsculas', async () => {
    const hashes = [await hashCorreo('Admin@Ejemplo.com')]
    expect(await esAdminCuenta(g('admin@ejemplo.com'), hashes)).toBe(true)
    expect(await esAdminCuenta(g(' ADMIN@ejemplo.com '), hashes)).toBe(true)
  })
  it('rechaza otras cuentas, sin verificar, otro proveedor o sin sesión', async () => {
    const hashes = [await hashCorreo('admin@ejemplo.com')]
    expect(await esAdminCuenta(g('otro@ejemplo.com'), hashes)).toBe(false)
    expect(await esAdminCuenta(g('admin@ejemplo.com', { emailVerified: false }), hashes)).toBe(false)
    expect(await esAdminCuenta(g('admin@ejemplo.com', { providerData: [{ providerId: 'password' }] }), hashes)).toBe(false)
    expect(await esAdminCuenta(null, hashes)).toBe(false)
  })
  it('el hash guardado no contiene el correo', async () => {
    const { ADMIN_EMAIL_HASHES } = await import('./adminSession')
    expect(ADMIN_EMAIL_HASHES.every((h) => /^[0-9a-f]{64}$/.test(h))).toBe(true)
  })
})
