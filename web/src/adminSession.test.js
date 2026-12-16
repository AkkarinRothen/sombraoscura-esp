import { describe, expect, it } from 'vitest'
import { ADMIN_KEY, esAdmin } from './adminSession'

const fake = (v) => ({ getItem: (k) => (k === ADMIN_KEY ? v : null) })

describe('esAdmin', () => {
  it('solo es admin con la clave guardada en la sesión', () => {
    expect(esAdmin(fake('clave'))).toBe(true)
    expect(esAdmin(fake(''))).toBe(false)
    expect(esAdmin(fake(null))).toBe(false)
    expect(esAdmin({ getItem: () => { throw new Error('x') } })).toBe(false)
  })
})
