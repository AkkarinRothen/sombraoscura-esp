import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { applyOg, buildOg, checkOgHtml, driveImg, fmtFechaOg } from '../scripts/ogMeta.mjs'
import { buildOgSvg, OG_MAX_BYTES, renderOgImage, wrapText } from '../scripts/ogImage.mjs'
import { parsePartidaGviz } from '../scripts/ogSheet.mjs'

const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')

describe('ogMeta', () => {
  it('título con fecha y hora, descripción con MJ y sin cupo', () => {
    const og = buildOg({ titulo: 'Rey Goblin', subtitulo: 'Oneshot', mj: 'Akkarin', fecha: '2026-12-20 21:00', cupo: '4', descripcion: 'Una historia.' })
    expect(og.ogTitle).toMatch(/^Rey Goblin — .*20.*21:00 h$/)
    expect(og.ogDesc).toContain('MJ: Akkarin')
    expect(og.ogDesc).toContain('Oneshot')
    expect(og.ogDesc).not.toMatch(/cupo/i)
  })
  it('sin fecha usa el subtítulo en el título', () => {
    expect(buildOg({ titulo: 'Rey Goblin', subtitulo: 'Oneshot', fecha: 'Por definir' }).ogTitle).toBe('Rey Goblin — Oneshot')
  })
  it('formatea fechas en número de serie y deja texto libre', () => {
    expect(fmtFechaOg('46010')).toMatch(/2025|dic|ene/i)
    expect(fmtFechaOg('46010.875')).toMatch(/21:00 h/)
    expect(fmtFechaOg('sábado 20')).toBe('sábado 20')
  })
  it('usa imagen por defecto, la generada y convierte Drive', () => {
    expect(buildOg({ titulo: 'x' }).ogImage).toMatch(/guerrero\.webp$/)
    expect(buildOg({ titulo: 'x' }, { imageUrl: 'https://a/b.jpg' }).ogImage).toBe('https://a/b.jpg')
    expect(driveImg('https://drive.google.com/file/d/ABC/view')).toContain('id=ABC')
  })
  it('reemplaza metas, alt y escapa HTML', () => {
    const html = '<title>a</title><meta property="og:title" content="old" /><meta name="twitter:image" content="old" /><meta property="og:image:alt" content="old" />'
    const out = applyOg(html, { ogTitle: 'A "b" <c>', ogDesc: 'd', ogImage: 'i.png', ogImageAlt: 'alt' })
    expect(out).toContain('<title>A &quot;b&quot; &lt;c&gt;</title>')
    expect(out).toContain('name="twitter:image" content="i.png"')
    expect(out).toContain('og:image:alt" content="alt"')
  })
})

describe('etiquetas OG en index.html y tras applyOg', () => {
  it('el index.html fuente tiene todas las etiquetas', () => {
    expect(checkOgHtml(indexHtml)).toEqual([])
  })
  it('siguen completas tras sincronizar con la planilla', () => {
    const og = buildOg({ titulo: 'Rey Goblin', fecha: '46010.875', mj: 'Akk' }, { imageUrl: 'https://akkarinrothen.github.io/sombraoscura-esp/og/mesa.jpg?v=x' })
    const out = applyOg(indexHtml, { ...og, ogUrl: 'https://akkarinrothen.github.io/sombraoscura-esp/' })
    expect(checkOgHtml(out)).toEqual([])
    expect(out).toContain('og/mesa.jpg?v=x')
  })
  it('detecta etiquetas faltantes', () => {
    expect(checkOgHtml('<html></html>').length).toBeGreaterThan(5)
  })
})

describe('tarjeta OG', () => {
  it('parte títulos largos en líneas', () => {
    expect(wrapText('La Cripta del Rey Goblin Olvidado de las Sombras', 22, 2)).toHaveLength(2)
    expect(wrapText('uno dos', 22, 2)).toEqual(['uno dos'])
  })
  it('el SVG escapa texto', () => {
    expect(buildOgSvg({ titulo: 'A <b> & "c"', mj: 'X' })).toContain('A &lt;b&gt; &amp; &quot;c&quot;')
  })
  it('genera JPEG 1200x630 de menos de 300 KB', async () => {
    const cover = fs.readFileSync(new URL('../public/img/guerrero.webp', import.meta.url))
    const jpg = await renderOgImage({ titulo: 'Rey Goblin', subtitulo: 'Oneshot', fechaFmt: 'sáb 20 dic · 21:00 h', mj: 'Akkarin' }, cover)
    const meta = await sharp(jpg).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(['jpeg', 1200, 630])
    expect(jpg.length).toBeLessThan(OG_MAX_BYTES)
  })
})

describe('planilla', () => {
  it('pide la hoja sin autodetectar encabezados (gviz los fusionaba y se perdían titulo/subtitulo/mj)', () => {
    const src = fs.readFileSync(new URL('../scripts/ogSheet.mjs', import.meta.url), 'utf8')
    expect(src).toContain('headers=0')
  })
  it('parsea la hoja Partida', () => {
    const t = 'google.visualization.Query.setResponse({"table":{"rows":[{"c":[{"v":"campo"},{"v":"valor"}]},{"c":[{"v":"Titulo"},{"v":" Rey "}]}]}});'
    expect(parsePartidaGviz(t)).toEqual({ titulo: 'Rey' })
  })
})
