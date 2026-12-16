// «Crónica de batalla»: tarjeta ilustrada de un combate para compartir (MVP, caídos, recursos gastados).
import { MINUTOS_ANTORCHA, SEGUNDOS_POR_RONDA } from './combatSim'

// Reúne los datos de la tarjeta a partir de un combate con registro (resultado de simularConRegistro).
export function datosCronica(linea, grupoTexto = '') {
  const contrib = linea.contrib || {}
  const pjs = (linea.pjs || []).map((p) => {
    const c = contrib[p.nombre] || { hecho: 0, recibido: 0, kills: 0, curado: 0 }
    const estado = p.murio ? 'murio' : p.cayo ? 'cayo' : 'en pie'
    return { nombre: p.nombre, pgMax: p.pgMax, pgFinal: Math.max(0, p.pgInicial - p.pgPerdidos), estado, hecho: c.hecho, recibido: c.recibido, kills: c.kills, curado: c.curado }
  })
  const puntaje = (p) => p.hecho + p.kills * 5 + p.curado
  const orden = [...pjs].sort((a, b) => puntaje(b) - puntaje(a))
  const mvp = orden.length && puntaje(orden[0]) > 0 ? orden[0] : null
  const r = linea.recursos || {}
  return {
    resultado: linea.ganador === 'pj' ? 'Victoria' : linea.ganador === 'monstruo' ? 'Derrota' : 'Sin resolver',
    gana: linea.ganador === 'pj',
    rondas: linea.rondas,
    minutos: (linea.rondas * SEGUNDOS_POR_RONDA) / 60,
    antorchaPct: ((linea.rondas * SEGUNDOS_POR_RONDA) / 60 / MINUTOS_ANTORCHA) * 100,
    enemigos: grupoTexto,
    mvp,
    caidos: pjs.filter((p) => p.estado !== 'en pie'),
    pjs,
    bajas: pjs.reduce((a, p) => a + p.kills, 0),
    recursos: { pociones: r.pociones || 0, conjurosLanzados: r.conjurosLanzados || 0, conjurosPerdidos: r.conjurosPerdidos || 0, disparos: r.flechas || 0 },
  }
}

const ESTADO_TXT = { 'en pie': 'en pie', cayo: 'cayó y sobrevivió', murio: 'murió' }

export function textoCronica(d) {
  const l = [`⚔ CRÓNICA DE BATALLA — ${d.resultado} en ${d.rondas} ronda(s)`]
  if (d.enemigos) l.push(`Contra: ${d.enemigos}`)
  if (d.mvp) l.push(`MVP: ${d.mvp.nombre} (${d.mvp.hecho} de daño, ${d.mvp.kills} baja(s)${d.mvp.curado ? `, ${d.mvp.curado} PG curados` : ''})`)
  d.pjs.forEach((p) => l.push(`• ${p.nombre}: ${p.pgFinal}/${p.pgMax} PG, ${ESTADO_TXT[p.estado]}`))
  l.push(`Recursos: ${d.minutos.toFixed(1)} min de antorcha, ${d.recursos.pociones} poción(es), ${d.recursos.conjurosLanzados} conjuro(s) lanzado(s), ${d.recursos.conjurosPerdidos} perdido(s)`)
  return l.join('\n')
}

function cargarImagen(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function redondeado(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function retrato(ctx, img, nombre, cx, cy, r, anillo) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.clip()
  if (img) ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2)
  else {
    ctx.fillStyle = '#3a3340'
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    ctx.fillStyle = '#e4dccb'
    ctx.font = `700 ${Math.round(r * 0.8)}px Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(nombre).slice(0, 2).toUpperCase(), cx, cy)
  }
  ctx.restore()
  ctx.lineWidth = 3
  ctx.strokeStyle = anillo
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
}

// Dibuja la tarjeta en un canvas. imagenes: { nombre: HTMLImageElement|null }.
export function dibujarCronica(canvas, d, imagenes = {}) {
  const W = 1000
  const fila = 66
  const H = 226 + (d.mvp ? 116 : 0) + 34 + fila * d.pjs.length + 8 + 64 + 60
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#1b1720')
  g.addColorStop(1, '#0c0b0d')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#c9a24a'
  ctx.lineWidth = 4
  redondeado(ctx, 14, 14, W - 28, H - 28, 18)
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#c9a24a'
  ctx.font = '700 46px "UnifrakturCook", Georgia, serif'
  ctx.fillText('Crónica de batalla', W / 2, 82)
  // resultado
  const color = d.gana ? '#4caf7a' : d.resultado === 'Derrota' ? '#d9534f' : '#999'
  ctx.fillStyle = color
  redondeado(ctx, W / 2 - 150, 104, 300, 54, 12)
  ctx.fill()
  ctx.fillStyle = '#10100f'
  ctx.font = '700 32px Georgia, serif'
  ctx.fillText(`${d.resultado} · ${d.rondas} ronda${d.rondas === 1 ? '' : 's'}`, W / 2, 142)
  ctx.fillStyle = '#e4dccb'
  ctx.font = 'italic 24px Georgia, serif'
  if (d.enemigos) ctx.fillText(`Contra ${d.enemigos}`.slice(0, 70), W / 2, 196)
  // MVP
  let y = 226
  if (d.mvp) {
    ctx.fillStyle = 'rgba(201,162,74,.14)'
    redondeado(ctx, 50, y, W - 100, 96, 14)
    ctx.fill()
    retrato(ctx, imagenes[d.mvp.nombre], d.mvp.nombre, 106, y + 48, 34, '#ffd54f')
    ctx.textAlign = 'left'
    ctx.fillStyle = '#ffd54f'
    ctx.font = '700 20px Georgia, serif'
    ctx.fillText('★ MVP', 160, y + 36)
    ctx.fillStyle = '#e4dccb'
    ctx.font = '700 30px Georgia, serif'
    ctx.fillText(d.mvp.nombre, 160, y + 72)
    ctx.textAlign = 'right'
    ctx.font = '22px Georgia, serif'
    ctx.fillText(`${d.mvp.hecho} de daño · ${d.mvp.kills} baja${d.mvp.kills === 1 ? '' : 's'}${d.mvp.curado ? ` · ${d.mvp.curado} PG curados` : ''}`, W - 70, y + 58)
    y += 116
  }
  // el grupo
  ctx.textAlign = 'left'
  ctx.fillStyle = '#c9a24a'
  ctx.font = '700 22px Georgia, serif'
  ctx.fillText('El grupo', 60, y + 20)
  y += 34
  d.pjs.forEach((p) => {
    const anillo = p.estado === 'murio' ? '#777' : p.estado === 'cayo' ? '#e08a3c' : '#4a7fd9'
    retrato(ctx, imagenes[p.nombre], p.nombre, 90, y + 28, 24, anillo)
    ctx.fillStyle = p.estado === 'murio' ? '#999' : '#e4dccb'
    ctx.font = '700 24px Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText(`${p.estado === 'murio' ? '☠ ' : ''}${p.nombre}`, 130, y + 24)
    ctx.font = '17px Georgia, serif'
    ctx.fillStyle = '#a79d8a'
    ctx.fillText(ESTADO_TXT[p.estado], 130, y + 46)
    const bx = 480
    const bw = 340
    ctx.fillStyle = 'rgba(255,255,255,.12)'
    redondeado(ctx, bx, y + 18, bw, 16, 8)
    ctx.fill()
    const ratio = p.pgMax ? Math.max(0, Math.min(1, p.pgFinal / p.pgMax)) : 0
    if (ratio > 0) {
      ctx.fillStyle = ratio > 0.5 ? '#4caf7a' : ratio > 0.25 ? '#d9b44a' : '#d9534f'
      redondeado(ctx, bx, y + 18, Math.max(12, bw * ratio), 16, 8)
      ctx.fill()
    }
    ctx.textAlign = 'right'
    ctx.fillStyle = '#e4dccb'
    ctx.font = '20px Georgia, serif'
    ctx.fillText(`${p.pgFinal}/${p.pgMax} PG`, W - 60, y + 33)
    y += fila
  })
  // recursos
  y += 8
  ctx.strokeStyle = '#3a3340'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(60, y)
  ctx.lineTo(W - 60, y)
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#e4dccb'
  ctx.font = '22px Georgia, serif'
  const r = d.recursos
  ctx.fillText(`🔥 ${d.minutos.toFixed(1)} min de antorcha   🧪 ${r.pociones}   ✨ ${r.conjurosLanzados} lanzados · ${r.conjurosPerdidos} perdidos   ☠ ${d.bajas} baja${d.bajas === 1 ? '' : 's'} enemigas`, W / 2, y + 40)
  ctx.fillStyle = '#6f6759'
  ctx.font = '16px Georgia, serif'
  ctx.fillText('Sombraoscura ESP · Simulador de combate (una tirada al azar)', W / 2, H - 34)
}

// Devuelve un PNG; si una imagen externa impide exportar el canvas, lo vuelve a dibujar sin retratos.
export async function generarCronica(d, retratos = {}) {
  const canvas = document.createElement('canvas')
  const nombres = d.pjs.map((p) => p.nombre)
  const imgs = Object.fromEntries(await Promise.all(nombres.map(async (n) => [n, await cargarImagen(retratos[n])])))
  const aBlob = (c) => new Promise((resolve, reject) => { try { c.toBlob((b) => (b ? resolve(b) : reject(new Error('sin imagen'))), 'image/png') } catch (e) { reject(e) } })
  dibujarCronica(canvas, d, imgs)
  try { return await aBlob(canvas) } catch { dibujarCronica(canvas, d, {}); return aBlob(canvas) }
}
