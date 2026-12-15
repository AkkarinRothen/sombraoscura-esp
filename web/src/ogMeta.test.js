import { describe, expect, it } from 'vitest'
import { applyOg, buildOg, driveImg, fmtFechaOg } from '../scripts/ogMeta.mjs'

describe('ogMeta', () => {
  it('no incluye el cupo en la vista previa y sí la fecha', () => {
    const og = buildOg({ titulo: 'Rey Goblin', subtitulo: 'Oneshot', mj: 'Akkarin', fecha: '2026-12-20', cupo: '4', descripcion: 'Una historia.' })
    expect(og.ogTitle).toBe('Rey Goblin — Oneshot')
    expect(og.ogDesc).toContain('MJ: Akkarin')
    expect(og.ogDesc).toContain('Fecha: 2026-12-20')
    expect(og.ogDesc).not.toMatch(/cupo/i)
  })
  it('formatea fechas en número de serie', () => {
    expect(fmtFechaOg('46010')).toMatch(/2025|2026/)
    expect(fmtFechaOg('sábado 20')).toBe('sábado 20')
  })
  it('usa imagen por defecto y convierte Drive', () => {
    expect(buildOg({ titulo: 'x' }).ogImage).toMatch(/guerrero\.webp$/)
    expect(driveImg('https://drive.google.com/file/d/ABC/view')).toContain('id=ABC')
  })
  it('reemplaza metas y escapa HTML', () => {
    const html = '<title>a</title><meta property="og:title" content="old" /><meta name="twitter:image" content="old" />'
    const out = applyOg(html, { ogTitle: 'A "b" <c>', ogDesc: 'd', ogImage: 'i.png' })
    expect(out).toContain('<title>A &quot;b&quot; &lt;c&gt;</title>')
    expect(out).toContain('content="A &quot;b&quot; &lt;c&gt;"')
    expect(out).toContain('name="twitter:image" content="i.png"')
  })
})
