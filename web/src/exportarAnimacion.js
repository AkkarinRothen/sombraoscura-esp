// Exporta la animación del combate: dibuja cada cuadro del registro en un <canvas> y lo guarda como GIF (codificador propio, sin librerías)
// o como video WebM (MediaRecorder). El dibujo es una versión simplificada del mapa animado, pensada para compartir.
import { colorDe, nombreBase } from './retratos'
import { iconoDe } from './iconos'
import { posSinMapa } from './combatEscena'

const TERRENO = { l: '#1b1a22', c: '#25523a', m: '#3b3a41', e: '#6a4a2d' }

/** Cuadros que se exportan: como mucho `max`, repartidos parejo y siempre incluyendo el primero y el último. */
export function indicesFotogramas(n, max = 120) {
  if (n <= 0) return []
  if (n <= max) return Array.from({ length: n }, (_, i) => i)
  const out = []
  for (let k = 0; k < max; k++) out.push(Math.round((k * (n - 1)) / (max - 1)))
  return [...new Set(out)]
}

/** Posición en casillas de cada ficha en un cuadro (con mapa: la del registro; sin mapa: monstruos arriba y PJ abajo). */
export function posicionesCuadro(vista, fichas, cuadro, conMapa) {
  const porNombre = Object.fromEntries((cuadro.estado || []).map((e) => [e.nombre, e]))
  const idx = { pj: 0, monstruo: 0 }
  const lista = fichas.filter((f) => porNombre[f.nombre]).map((f) => {
    const e = porNombre[f.nombre]
    if (conMapa) return { ...f, x: e.x, y: e.y, e }
    const k = f.bando === 'pj' ? 'pj' : 'monstruo'
    const n = idx[k]++
    return { ...f, ...posSinMapa(vista, k, n), e }
  })
  const celdas = {}
  lista.forEach((f) => { (celdas[`${f.x},${f.y}`] ||= []).push(f) })
  lista.forEach((f) => { const c = celdas[`${f.x},${f.y}`]; f.i = c.indexOf(f); f.n = c.length })
  return lista
}

function partirTexto(ctx, texto, ancho) {
  const palabras = String(texto || '').split(/\s+/)
  const lineas = []
  let actual = ''
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p
    if (ctx.measureText(prueba).width > ancho && actual) { lineas.push(actual); actual = p } else actual = prueba
  }
  if (actual) lineas.push(actual)
  return lineas
}

/** Tamaño del cuadro exportado para un mapa: ancho 640 como máximo, con una franja inferior para el texto. */
export function tamanoCuadro(vista, maxAncho = 640) {
  const celda = Math.max(28, Math.min(56, Math.floor(maxAncho / vista.cols)))
  return { celda, W: vista.cols * celda, H: vista.rows * celda + 74 }
}

/** Dibuja el cuadro `i` del registro. `imgs`: { nombre: HTMLImageElement } con los retratos ya cargados. */
export function dibujarCuadro(ctx, { vista, conMapa, fichas, registro, i, imgs = {}, etiqueta = '' }) {
  const { celda, W, H } = tamanoCuadro(vista)
  const cuadro = registro[i]
  ctx.fillStyle = '#12101a'
  ctx.fillRect(0, 0, W, H)
  vista.terreno.forEach((fila, y) => fila.forEach((t, x) => {
    ctx.fillStyle = TERRENO[t] || TERRENO.l
    ctx.fillRect(x * celda, y * celda, celda, celda)
    ctx.strokeStyle = 'rgba(255,255,255,.10)'
    ctx.strokeRect(x * celda + 0.5, y * celda + 0.5, celda - 1, celda - 1)
  }))
  const lista = posicionesCuadro(vista, fichas, cuadro, conMapa)
  const sitio = (f) => {
    const lado = f.n > 1 ? celda * 0.46 : celda * 0.72
    const x = f.n > 1 ? f.x * celda + 2 + (f.i % 2) * (celda / 2 - 1) : f.x * celda + (celda - lado) / 2
    const y = f.n > 1 ? f.y * celda + 2 + (Math.floor(f.i / 2) % 2) * (celda / 2 - 1) : f.y * celda + (celda - lado - 6) / 2
    return { x, y, lado, cx: x + lado / 2, cy: y + lado / 2 }
  }
  const pos = Object.fromEntries(lista.map((f) => [f.nombre, sitio(f)]))
  if (cuadro.de && cuadro.a && cuadro.de !== cuadro.a && pos[cuadro.de] && pos[cuadro.a]) {
    ctx.strokeStyle = cuadro.evento === 'cura' ? '#8be0a8' : '#ffd54f'
    ctx.lineWidth = 2.5
    ctx.setLineDash([6, 4])
    ctx.beginPath(); ctx.moveTo(pos[cuadro.de].cx, pos[cuadro.de].cy); ctx.lineTo(pos[cuadro.a].cx, pos[cuadro.a].cy); ctx.stroke()
    ctx.setLineDash([])
  }
  for (const f of lista) {
    const { x, y, lado, cx, cy } = pos[f.nombre]
    const e = f.e
    const apagada = e.muerto || e.huyo || e.ausente
    ctx.globalAlpha = apagada ? 0.35 : e.caido || e.dormido ? 0.75 : 1
    ctx.save()
    ctx.beginPath(); ctx.arc(cx, cy, lado / 2, 0, Math.PI * 2); ctx.clip()
    ctx.fillStyle = colorDe(f.nombre, f.bando)
    ctx.fillRect(x, y, lado, lado)
    const img = imgs[f.nombre]
    if (img && img.complete && img.naturalWidth) ctx.drawImage(img, x, y, lado, lado)
    else {
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `${Math.round(lado * 0.55)}px sans-serif`
      ctx.fillText(iconoDe(f.nombre, f.bando, f.clase) || nombreBase(f.nombre).slice(0, 2), cx, cy + 1)
    }
    ctx.restore()
    const rol = cuadro.de === f.nombre ? '#ffd54f' : cuadro.a === f.nombre && cuadro.de ? '#ff5252' : null
    ctx.lineWidth = rol ? 3.5 : 2.5
    ctx.strokeStyle = rol || (f.bando === 'pj' ? '#4a7fd9' : '#c0504d')
    ctx.beginPath(); ctx.arc(cx, cy, lado / 2, 0, Math.PI * 2); ctx.stroke()
    if (e.muerto) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(lado * 0.6)}px sans-serif`; ctx.fillText('✝', cx, cy) }
    if (e.pgMax > 0) {
      const r = Math.max(0, Math.min(1, e.pg / e.pgMax))
      ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(x, y + lado + 2, lado, 5)
      ctx.fillStyle = r > 0.5 ? '#4caf7a' : r > 0.25 ? '#d9b44a' : '#d9534f'; ctx.fillRect(x, y + lado + 2, lado * r, 5)
    }
    ctx.globalAlpha = 1
  }
  if (cuadro.a && pos[cuadro.a] && (cuadro.dano || cuadro.cura)) {
    const { cx, cy, lado } = pos[cuadro.a]
    const curar = cuadro.evento === 'cura'
    ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'
    const t = curar ? `+${cuadro.cura || cuadro.dano}` : `−${cuadro.dano}`
    ctx.strokeText(t, cx, cy - lado / 2 - 4); ctx.fillStyle = curar ? '#8be0a8' : '#ff8a80'; ctx.fillText(t, cx, cy - lado / 2 - 4)
  }
  // Banner y texto
  const rotulo = `${etiqueta ? `${etiqueta} · ` : ''}Ronda ${cuadro.ronda ?? ''}`
  ctx.font = 'bold 12px sans-serif'
  ctx.fillStyle = 'rgba(10,10,20,.8)'; ctx.fillRect(6, 6, ctx.measureText(rotulo).width + 14, 22)
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
  ctx.fillText(rotulo, 13, 17)
  const baseY = vista.rows * celda
  ctx.fillStyle = '#0c0a12'; ctx.fillRect(0, baseY, W, H - baseY)
  ctx.fillStyle = '#e8e2d0'; ctx.font = '13px sans-serif'; ctx.textBaseline = 'top'
  partirTexto(ctx, cuadro.texto, W - 16).slice(0, 3).forEach((l, k) => ctx.fillText(l, 8, baseY + 8 + k * 17))
  ctx.fillStyle = '#7d766a'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'
  ctx.fillText('Sombraoscura ESP · simulador', W - 8, H - 14)
}

/** Carga los retratos disponibles; los que fallan se ignoran (se dibujan con su icono). */
export async function cargarRetratos(retratos) {
  const out = {}
  await Promise.all(Object.entries(retratos || {}).map(([nombre, src]) => new Promise((res) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => { out[nombre] = img; res() }
    img.onerror = () => res()
    img.src = src
  })))
  return out
}

// ---------------------------------------------------------------- GIF (paleta fija 3-3-2, LZW)

function lzw(indices) {
  const MIN = 8
  const clear = 1 << MIN
  const fin = clear + 1
  const bytes = []
  let acum = 0
  let nbits = 0
  let tam = MIN + 1
  let dic = new Map()
  let sig = fin + 1
  const emitir = (cod) => {
    acum |= cod << nbits
    nbits += tam
    while (nbits >= 8) { bytes.push(acum & 255); acum >>>= 8; nbits -= 8 }
  }
  emitir(clear)
  let pref = indices[0]
  for (let i = 1; i < indices.length; i++) {
    const c = indices[i]
    const clave = (pref << 8) | c
    const hallado = dic.get(clave)
    if (hallado !== undefined) { pref = hallado; continue }
    emitir(pref)
    if (sig < 4096) {
      dic.set(clave, sig++)
      if (sig > (1 << tam) && tam < 12) tam++
    } else { emitir(clear); dic = new Map(); sig = fin + 1; tam = MIN + 1 }
    pref = c
  }
  emitir(pref)
  emitir(fin)
  if (nbits > 0) bytes.push(acum & 255)
  return bytes
}

/** Codifica cuadros RGBA (ImageData.data) como GIF animado. `retrasoCs` en centésimas de segundo (un número o uno por cuadro). */
export function codificarGif(cuadros, ancho, alto, retrasoCs = 60) {
  const out = []
  const w16 = (v) => out.push(v & 255, (v >> 8) & 255)
  out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61)
  w16(ancho); w16(alto)
  out.push(0xf7, 0, 0) // tabla global de 256 colores
  for (let k = 0; k < 256; k++) out.push(Math.round(((k >> 5) & 7) * 255 / 7), Math.round(((k >> 2) & 7) * 255 / 7), Math.round((k & 3) * 255 / 3))
  out.push(0x21, 0xff, 0x0b, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0) // repetir siempre
  cuadros.forEach((px, n) => {
    const idx = new Uint8Array(ancho * alto)
    for (let p = 0, q = 0; p < idx.length; p++, q += 4) idx[p] = (px[q] & 0xe0) | ((px[q + 1] & 0xe0) >> 3) | (px[q + 2] >> 6)
    out.push(0x21, 0xf9, 4, 0) // control de gráfico: sin transparencia ni descarte
    w16(Array.isArray(retrasoCs) ? retrasoCs[n] : retrasoCs); out.push(0, 0)
    out.push(0x2c); w16(0); w16(0); w16(ancho); w16(alto); out.push(0)
    out.push(8)
    const datos = lzw(idx)
    for (let i = 0; i < datos.length; i += 255) { const trozo = datos.slice(i, i + 255); out.push(trozo.length, ...trozo) }
    out.push(0)
  })
  out.push(0x3b)
  return new Uint8Array(out)
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

/** Genera el GIF del combate. progreso(0..1) opcional; cancelado() opcional. Devuelve un Blob. */
export async function exportarGif(datos, { max = 120, msPorCuadro = 700, progreso, cancelado } = {}) {
  const { vista } = datos
  const { W, H } = tamanoCuadro(vista)
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const imgs = await cargarRetratos(datos.retratos)
  const ids = indicesFotogramas(datos.registro.length, max)
  const cuadros = []
  for (let k = 0; k < ids.length; k++) {
    if (cancelado?.()) return null
    dibujarCuadro(ctx, { ...datos, i: ids[k], imgs })
    cuadros.push(ctx.getImageData(0, 0, W, H).data)
    progreso?.((k + 1) / (ids.length + 1))
    if (k % 6 === 5) await esperar(0)
  }
  const retraso = cuadros.map((_, k) => (k === cuadros.length - 1 ? 250 : Math.max(8, Math.round(msPorCuadro / 10))))
  const bytes = codificarGif(cuadros, W, H, retraso)
  progreso?.(1)
  return new Blob([bytes], { type: 'image/gif' })
}

/** Graba la animación como video WebM en tiempo real (un cuadro cada `msPorCuadro`). Devuelve un Blob o null si el navegador no puede. */
export async function exportarWebm(datos, { max = 120, msPorCuadro = 450, progreso, cancelado } = {}) {
  if (typeof MediaRecorder === 'undefined') return null
  const { vista } = datos
  const { W, H } = tamanoCuadro(vista)
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const imgs = await cargarRetratos(datos.retratos)
  const ids = indicesFotogramas(datos.registro.length, max)
  dibujarCuadro(ctx, { ...datos, i: ids[0], imgs })
  const tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported?.(t))
  if (!tipo) return null
  const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 2_500_000 })
  const trozos = []
  rec.ondataavailable = (e) => { if (e.data.size) trozos.push(e.data) }
  const listo = new Promise((res) => { rec.onstop = res })
  rec.start()
  for (let k = 0; k < ids.length; k++) {
    if (cancelado?.()) { rec.stop(); await listo; return null }
    dibujarCuadro(ctx, { ...datos, i: ids[k], imgs })
    progreso?.((k + 1) / ids.length)
    await esperar(k === ids.length - 1 ? msPorCuadro * 3 : msPorCuadro)
  }
  rec.stop()
  await listo
  return new Blob(trozos, { type: tipo })
}

/** Una imagen PNG (data URL) de un cuadro del registro, para el informe imprimible. */
export async function imagenCuadro(datos, i) {
  const { W, H } = tamanoCuadro(datos.vista)
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  dibujarCuadro(canvas.getContext('2d'), { ...datos, i, imgs: await cargarRetratos(datos.retratos) })
  return canvas.toDataURL('image/png')
}

export function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
