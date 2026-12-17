import { useEffect, useRef, useState } from 'react'
import { TERRENOS, posicionPorDefecto } from './combatSim'
import { MAPA_TAMANOS, PLANTILLAS, cuadriculaParaImagen, efectoDe, guardarMapas, leerMapas, mapaDePlantilla, mapaVacio, nuevoRegistroMapa, pintarZona, redimensionarMapa } from './combatMapData'
import { ZOOM_MAX, ZOOM_MIN, acotarZoom, camara, centroLuz, duracionPaso, efectoConjuro, estadoVisible, marcasPasos, narrarMesa, ordenIniciativa, radioLuz, rastros } from './combatEscena'
import { colorDe } from './retratos'
import { iconoDe } from './iconos'
import { descargarBlob, exportarGif, exportarWebm } from './exportarAnimacion'

const CELDA = 56
// Texturas del terreno con CSS (sin imágenes): suelo, vegetación (cobertura), piedra (muro) y tablones (paso estrecho).
const TEXTURA = {
  l: { backgroundColor: 'rgba(255,255,255,.015)', backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 5px, transparent 5px 10px)' },
  c: { backgroundColor: 'rgba(30,70,45,.55)', backgroundImage: 'radial-gradient(circle at 28% 34%, rgba(90,190,130,.6) 0 7px, transparent 8px), radial-gradient(circle at 66% 62%, rgba(60,150,100,.65) 0 9px, transparent 10px), radial-gradient(circle at 58% 22%, rgba(110,205,145,.45) 0 5px, transparent 6px)' },
  m: { backgroundColor: '#3b3a41', backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 13px, #1f1e23 13px 15px), repeating-linear-gradient(90deg, transparent 0 26px, #1f1e23 26px 28px), linear-gradient(135deg, rgba(255,255,255,.08), rgba(0,0,0,.25))' },
  e: { backgroundColor: 'rgba(120,80,45,.7)', backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,.28) 0 2px, transparent 2px 11px), linear-gradient(180deg, rgba(255,220,160,.12), rgba(0,0,0,.2))' },
}
const ICONO = { l: '', c: '🌿', m: '', e: '⇹' }

const corto = (n) => n.replace(/\s+(\d+)$/, '$1').slice(0, 3)

function Rejilla({ mapa, ancho, alto, onCelda, onDropCelda, onCeldaDown, onCeldaEnter, children }) {
  const fondo = mapa.fondo ? { backgroundImage: `url(${mapa.fondo})`, backgroundSize: '100% 100%' } : null
  return (
    <div style={{ overflowX: 'auto' }}>
      <style>{ESTILOS}</style>
      <div style={{ position: 'relative', width: ancho, height: alto, border: '1px solid var(--line)', borderRadius: 6, ...fondo }}>
        {mapa.terreno.map((fila, y) => fila.map((t, x) => (
          <div
            key={`${x},${y}`}
            onClick={onCelda ? () => onCelda(x, y) : undefined}
            onPointerDown={onCeldaDown ? (e) => onCeldaDown(x, y, e) : undefined}
            onPointerEnter={onCeldaEnter ? () => onCeldaEnter(x, y) : undefined}
            onDragOver={onDropCelda ? (e) => e.preventDefault() : undefined}
            onDrop={onDropCelda ? (e) => onDropCelda(e, x, y) : undefined}
            title={`Zona ${x + 1},${y + 1} · ${TERRENOS[t]}`}
            style={{ position: 'absolute', left: x * CELDA, top: y * CELDA, width: CELDA, height: CELDA, boxSizing: 'border-box', border: '1px solid var(--line)', ...(mapa.fondo && t === 'l' ? { background: 'transparent' } : TEXTURA[t]), fontSize: 12, opacity: mapa.fondo && t !== 'm' ? 0.85 : 1, touchAction: onCeldaDown ? 'none' : undefined, cursor: onCelda ? 'pointer' : 'default' }}
          >
            <span style={{ position: 'absolute', right: 3, bottom: 1, opacity: 0.7 }}>{ICONO[t]}</span>
          </div>
        )))}
        {children}
      </div>
    </div>
  )
}

const ESTILOS = `
@keyframes simflota { 0% { opacity: 0; transform: translate(-50%, 4px) scale(.7) } 15% { opacity: 1; transform: translate(-50%, -4px) scale(1.15) } 100% { opacity: 0; transform: translate(-50%, -34px) scale(1) } }
@keyframes simgolpe { 0%, 100% { transform: translateX(0) } 20% { transform: translateX(-4px) } 40% { transform: translateX(4px) } 60% { transform: translateX(-3px) } 80% { transform: translateX(2px) } }
@keyframes simpulso { 0%, 100% { box-shadow: 0 0 0 0 rgba(217,83,79,.7) } 50% { box-shadow: 0 0 0 5px rgba(217,83,79,0) } }
.sim-flota { position: absolute; left: 50%; top: -8px; font-weight: 800; font-size: 14px; text-shadow: 0 1px 2px #000, 0 0 4px #000; white-space: nowrap; pointer-events: none; animation: simflota 1.1s ease-out forwards; z-index: 5 }
.sim-golpe { animation: simgolpe .35s ease-in-out }
.sim-caido { animation: simpulso 1.2s infinite }
@keyframes simexplota { 0% { opacity: .95; transform: scale(.15) } 60% { opacity: .85 } 100% { opacity: 0; transform: scale(1.25) } }
@keyframes simrayo { 0%, 100% { opacity: 0 } 10%, 40%, 70% { opacity: 1 } 25%, 55% { opacity: .3 } }
@keyframes simsube { 0% { opacity: 0; transform: translateY(6px) } 30% { opacity: 1 } 100% { opacity: 0; transform: translateY(-26px) } }
@keyframes simaura { 0% { opacity: .9; transform: scale(.3) } 100% { opacity: 0; transform: scale(1.5) } }
.sim-fx { position: absolute; pointer-events: none; z-index: 6; border-radius: 50% }
.sim-fx-explota { animation: simexplota 1s ease-out forwards }
.sim-fx-aura { animation: simaura 1s ease-out forwards }
.sim-fx-sube { animation: simsube 1.4s ease-out forwards; font-weight: 800; text-shadow: 0 0 6px #000 }
.sim-fx-rayo { animation: simrayo .8s linear forwards }
.sim-area { position: absolute; pointer-events: none; z-index: 2; border-radius: 50%; border: 2px dashed; opacity: .9 }
.sim-mesa-punto { position: absolute; right: -2px; top: -2px; width: 9px; height: 9px; border-radius: 50%; border: 1px solid #000 }
@keyframes simlapida { 0% { transform: scale(2.2); opacity: 0 } 60% { transform: scale(.9); opacity: 1 } 100% { transform: scale(1) } }
.sim-lapida { animation: simlapida .6s ease-out }
.sim-estela { position: absolute; left: 0; top: 0; height: 100%; background: #fff3c4; transition: width 1.1s ease-in .35s }
/* Fuera del recuadro que recorta y hace scroll, para que el mini-mapa no se mueva con el zoom */
.sim-mini-caja { position: absolute; right: 8px; bottom: 8px; z-index: 8; border: 1px solid rgba(255,255,255,.35); border-radius: 4px; overflow: hidden; line-height: 0 }
@keyframes simrastro { 0% { opacity: .95 } 100% { opacity: .15 } }
@keyframes simrol { 0%, 100% { box-shadow: 0 0 0 2px var(--rol), 0 0 10px 2px var(--rol) } 50% { box-shadow: 0 0 0 4px var(--rol), 0 0 16px 4px var(--rol) } }
.sim-rol { animation: simrol 1s ease-in-out infinite }
.sim-rastro { animation: simrastro 1.6s ease-out forwards }
.sim-rol-etq { position: absolute; left: 50%; bottom: calc(100% + 1px); transform: translateX(-50%); font-size: 10px; font-weight: 800; padding: 0 4px; border-radius: 4px; color: #111; white-space: nowrap; pointer-events: none; z-index: 6 }
.sim-mapa-foco:focus-visible { outline: 2px solid #ffd54f; outline-offset: 2px }
.sim-marcas { position: relative; height: 18px; margin: -4px 0 6px }
.sim-marca { position: absolute; top: 0; transform: translateX(-50%); font-size: 11px; line-height: 14px; min-width: 14px; padding: 0 2px; border: 0; border-radius: 3px; background: transparent; color: var(--text); cursor: pointer }
.sim-marca:hover, .sim-marca[aria-current="true"] { background: rgba(201,162,74,.35) }
.sim-banner { position: absolute; left: 6px; top: 6px; z-index: 2; padding: 2px 8px; border-radius: 12px; background: rgba(10,10,20,.78); color: #fff; font-size: 12px; font-weight: 700; pointer-events: none; border: 1px solid rgba(255,255,255,.25) }
@media (prefers-reduced-motion: reduce) { .sim-rol, .sim-rastro, .sim-lapida { animation: none } .sim-estela { transition: none } }
@media (prefers-reduced-motion: reduce) { .sim-fx { animation: none !important; opacity: .6 } }
@media (prefers-reduced-motion: reduce) { .sim-flota { animation: none; opacity: 1; transform: translate(-50%, -26px) } .sim-golpe, .sim-caido { animation: none } }
`

const COLOR_EFECTO = { dano: '#ff6b5e', critico: '#ffb347', falla: '#c8c8c8', cura: '#5fd38d', caida: '#ff8a65', muerte: '#e0e0e0', impacto: '#ffd54f' }

// Ficha del mapa: retrato (o iniciales), anillo del bando, barra de PG y efectos de combate.
function Ficha({ f, x, y, i = 0, n = 1, seleccionada, onClick, draggable, onDragStart, estado, retrato, efecto, mesa = false, rol }) {
  const pjBando = f.bando === 'pj'
  const lado = n > 1 ? 26 : 40
  const left = n > 1 ? x * CELDA + 2 + (i % 2) * 27 : x * CELDA + (CELDA - lado) / 2
  const top = n > 1 ? y * CELDA + 2 + (Math.floor(i / 2) % 2) * 29 : y * CELDA + (CELDA - lado - 6) / 2
  const anillo = pjBando ? '#4a7fd9' : '#c0504d'
  const muerto = estado?.muerto
  const apagada = estado && (muerto || estado.huyo || estado.ausente)
  const ratio = estado && estado.pgMax > 0 ? Math.max(0, Math.min(1, estado.pg / estado.pgMax)) : null
  const secreto = mesa && !pjBando // en la vista de mesa los monstruos no muestran números ni barra
  const vis = secreto && estado ? estadoVisible(estado.pg, estado.pgMax) : null
  const colorBarra = ratio == null ? '' : ratio > 0.5 ? '#4caf7a' : ratio > 0.25 ? '#d9b44a' : '#d9534f'
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={onClick}
      title={`${f.nombre}${estado && !secreto ? ` · ${estado.pg}/${estado.pgMax} PG` : ''}`}
      className={efecto?.golpe ? 'sim-golpe' : undefined}
      style={{ position: 'absolute', left, top, width: lado, cursor: onClick ? 'grab' : 'default', transition: 'left .6s ease-in-out, top .6s ease-in-out, opacity .4s', opacity: apagada ? 0.3 : estado && (estado.caido || estado.dormido) ? 0.75 : 1, zIndex: seleccionada ? 3 : 1 }}
    >
      <div
        className={[estado?.caido && !muerto ? 'sim-caido' : '', rol ? 'sim-rol' : ''].filter(Boolean).join(' ') || undefined}
        style={{
          '--rol': rol === 'atacante' ? '#ffd54f' : '#ff5252',
          width: lado, height: lado, borderRadius: '50%', boxSizing: 'border-box', overflow: 'hidden', position: 'relative',
          background: retrato ? `url(${retrato}) center/cover no-repeat` : colorDe(f.nombre, f.bando),
          border: seleccionada ? '3px solid #ffd54f' : `2.5px solid ${anillo}`, filter: muerto ? 'grayscale(1)' : undefined,
          color: '#fff', fontSize: n > 1 ? 10 : 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {!retrato && !muerto && !estado?.huyo && !estado?.ausente && !estado?.dormido && (iconoDe(f.nombre, f.bando, f.clase) ? <span aria-hidden="true" style={{ fontSize: n > 1 ? 15 : 21, lineHeight: 1 }}>{iconoDe(f.nombre, f.bando, f.clase)}</span> : corto(f.nombre))}
        {(muerto || estado?.huyo || estado?.ausente || estado?.dormido) && <span className={muerto ? 'sim-lapida' : undefined} style={{ background: 'rgba(0,0,0,.55)', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: n > 1 ? 13 : 18 }}>{muerto ? '✝' : estado.huyo ? '↯' : estado.ausente ? '⏳' : 'z'}</span>}
      </div>
      {rol && n <= 1 && <span className="sim-rol-etq" style={{ background: rol === 'atacante' ? '#ffd54f' : '#ff8a80' }}>{rol === 'atacante' ? '⚔ ataca' : '🎯 objetivo'}</span>}
      {vis && <span className="sim-mesa-punto" title={vis} style={{ background: vis === 'sano' ? '#4caf7a' : vis === 'herido' ? '#d9b44a' : '#d9534f' }} />}
      {ratio != null && !secreto && (
        <div style={{ height: 5, marginTop: 2, background: 'rgba(0,0,0,.6)', borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(255,255,255,.25)', position: 'relative' }}>
          <div className="sim-estela" style={{ width: `${ratio * 100}%` }} />
          <div style={{ width: `${ratio * 100}%`, height: '100%', background: colorBarra, transition: 'width .35s ease-out, background .35s', position: 'relative' }} />
        </div>
      )}
      {efecto?.texto && <span key={efecto.key} className="sim-flota" style={{ color: COLOR_EFECTO[efecto.tipo] || '#fff', fontSize: efecto.tipo === 'critico' ? 17 : 14 }}>{efecto.texto}</span>}
    </div>
  )
}

// Agrupa las fichas que comparten zona para repartirlas dentro de la celda.
function conDesvio(lista) {
  const cuenta = {}
  const total = {}
  lista.forEach((f) => { const k = `${f.x},${f.y}`; total[k] = (total[k] || 0) + 1 })
  return lista.map((f) => {
    const k = `${f.x},${f.y}`
    const i = cuenta[k] || 0
    cuenta[k] = i + 1
    return { ...f, i, n: total[k] }
  })
}

// Reduce la imagen elegida (máx. 1000 px, JPEG) para que quepa en el almacenamiento del navegador.
export function reducirImagen(archivo, max = 1000) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.7))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No pude leer la imagen')) }
    img.src = url
  })
}

const selEstilo = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '4px 6px' }

// Lee una imagen elegida por el usuario, la reduce y devuelve también su tamaño (para ajustar la cuadrícula).
function leerImagenMapa(archivo) {
  return reducirImagen(archivo).then((src) => new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ src, ancho: img.width, alto: img.height })
    img.onerror = () => resolve({ src, ancho: 0, alto: 0 })
    img.src = src
  }))
}

// Biblioteca de mapas guardados (terreno + imagen de fondo) en este navegador.
function BibliotecaMapas({ mapa, setMapa }) {
  const [lista, setLista] = useState(() => leerMapas())
  const [nombre, setNombre] = useState('')
  const [aviso, setAviso] = useState('')
  const guardar = () => {
    const reg = nuevoRegistroMapa(nombre, mapa)
    const nueva = [reg, ...lista].slice(0, 12)
    if (guardarMapas(nueva)) { setLista(nueva); setNombre(''); setAviso(`«${reg.nombre}» guardado`) } else setAviso('No hay espacio: probá sin imagen de fondo o borrá algún mapa.')
  }
  const cargar = (id) => {
    const m = lista.find((x) => x.id === id)
    if (m) setMapa({ cols: m.cols, rows: m.rows, terreno: m.terreno, fondo: m.fondo || '', fondoAR: m.fondoAR, pos: {} })
  }
  const borrar = (id) => {
    const nueva = lista.filter((x) => x.id !== id)
    guardarMapas(nueva)
    setLista(nueva)
  }
  return (
    <details style={{ margin: '6px 0' }}>
      <summary>Biblioteca de mapas ({lista.length})</summary>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center', margin: '6px 0' }}>
        <input aria-label="Nombre del mapa" style={{ ...selEstilo, width: 160 }} placeholder="Nombre del mapa" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button type="button" className="btn ghost sm" onClick={guardar}>Guardar este mapa</button>
        {aviso && <span className="hint" style={{ margin: 0 }}>{aviso}</span>}
      </div>
      {!lista.length && <p className="hint">Todavía no guardaste mapas. Se guardan el terreno y la imagen de fondo (no las fichas).</p>}
      <div style={{ display: 'grid', gap: 4 }}>
        {lista.map((m) => (
          <div key={m.id} className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <b>{m.nombre}</b>
            <span className="hint" style={{ margin: 0 }}>{m.cols} × {m.rows} zonas{m.fondo ? ' · con imagen' : ''}</span>
            <button type="button" className="btn ghost sm" onClick={() => cargar(m.id)}>Cargar</button>
            <button type="button" className="btn ghost sm" onClick={() => borrar(m.id)} aria-label={`Borrar ${m.nombre}`}>✕</button>
          </div>
        ))}
      </div>
    </details>
  )
}

export function MapaEditor({ mapa, setMapa, fichas, posiciones, retratos = {} }) {
  const [pincel, setPincel] = useState('mover')
  const [sel, setSel] = useState('')
  const [pintando, setPintando] = useState(false)
  const [colsAuto, setColsAuto] = useState(10)
  const ancho = mapa.cols * CELDA
  const alto = mapa.rows * CELDA
  useEffect(() => {
    const fin = () => setPintando(false)
    window.addEventListener('pointerup', fin)
    window.addEventListener('pointercancel', fin)
    return () => { window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin) }
  }, [])
  const colocar = (nombre, x, y) => {
    if (mapa.terreno[y][x] === 'm') return
    setMapa({ ...mapa, pos: { ...posiciones, [nombre]: { x, y } } })
  }
  const clicCelda = (x, y) => {
    if (pincel === 'mover' && sel) { colocar(sel, x, y); setSel('') }
  }
  // Pincel: se pinta al apretar y al arrastrar por encima de otras zonas.
  const pintar = (x, y) => setMapa(pintarZona(mapa, x, y, pincel, Object.values(posiciones)))
  const bajar = (x, y) => { if (pincel !== 'mover') { setPintando(true); pintar(x, y) } }
  const entrar = (x, y) => { if (pintando && pincel !== 'mover') pintar(x, y) }
  const soltar = (e, x, y) => {
    e.preventDefault()
    const nombre = e.dataTransfer.getData('text/plain')
    if (nombre) { colocar(nombre, x, y); setSel('') }
  }
  const rellenar = () => { if (pincel !== 'mover') setMapa({ ...mapa, terreno: mapa.terreno.map((f) => f.map(() => pincel)), pos: pincel === 'm' ? {} : mapa.pos }) }
  const ajustarImagen = (ancho0, alto0, cols) => {
    const g = cuadriculaParaImagen(ancho0, alto0, cols)
    return redimensionarMapa(mapa, g.cols, g.rows)
  }
  const lista = conDesvio(fichas.map((f) => ({ ...f, ...posiciones[f.nombre] })))
  return (
    <div>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 8, alignItems: 'center' }}>
        <div className="seg">
          {[['mover', 'Mover fichas'], ['l', 'Libre'], ['c', 'Cobertura'], ['m', 'Muro'], ['e', 'Paso estrecho']].map(([k, n]) => (
            <button type="button" key={k} className={pincel === k ? 'on' : ''} onClick={() => setPincel(k)}>{n}</button>
          ))}
        </div>
        {pincel !== 'mover' && <button type="button" className="btn ghost sm" onClick={rellenar} title="Pinta todo el mapa con el pincel elegido">Rellenar todo</button>}
        <select aria-label="Tamaño del mapa" value={MAPA_TAMANOS[`${mapa.cols}x${mapa.rows}`] ? `${mapa.cols}x${mapa.rows}` : ''} onChange={(e) => { if (!e.target.value) return; const [c, r] = MAPA_TAMANOS[e.target.value]; setMapa({ ...redimensionarMapa(mapa, c, r) }) }} style={selEstilo}>
          <option value="">Tamaño {mapa.cols} × {mapa.rows}</option>
          {Object.keys(MAPA_TAMANOS).map((k) => <option key={k} value={k}>{k.replace('x', ' × ')} zonas</option>)}
        </select>
        <label className="hint" style={{ margin: 0 }}>Columnas <input type="range" min="3" max="14" value={mapa.cols} onChange={(e) => setMapa(redimensionarMapa(mapa, Number(e.target.value), mapa.rows))} aria-label="Columnas" style={{ width: 80, verticalAlign: 'middle' }} /> {mapa.cols}</label>
        <label className="hint" style={{ margin: 0 }}>Filas <input type="range" min="2" max="10" value={mapa.rows} onChange={(e) => setMapa(redimensionarMapa(mapa, mapa.cols, Number(e.target.value)))} aria-label="Filas" style={{ width: 70, verticalAlign: 'middle' }} /> {mapa.rows}</label>
        <select aria-label="Plantilla de mapa" value="" onChange={(e) => { if (e.target.value) setMapa({ ...mapaDePlantilla(e.target.value), fondo: mapa.fondo, fondoAR: mapa.fondoAR }) }} style={selEstilo}>
          <option value="">Plantilla…</option>
          {Object.entries(PLANTILLAS).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
        </select>
        <button type="button" className="btn ghost sm" onClick={() => setMapa({ ...mapa, pos: {} })}>Reubicar fichas</button>
        <button type="button" className="btn ghost sm" onClick={() => setMapa({ ...mapa, terreno: mapaVacio(mapa.cols, mapa.rows).terreno })}>Limpiar terreno</button>
      </div>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 8, alignItems: 'center' }}>
        <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
          {mapa.fondo ? 'Cambiar mapa propio…' : 'Usar un mapa propio (imagen)…'}
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              const im = await leerImagenMapa(f)
              const base = im.ancho ? ajustarImagen(im.ancho, im.alto, colsAuto) : mapa
              setMapa({ ...base, fondo: im.src, fondoAR: im.ancho ? im.alto / im.ancho : undefined })
            } catch { /* imagen ilegible: se ignora */ }
          }} />
        </label>
        <label className="hint" style={{ margin: 0 }}>Cuadrícula automática: <select aria-label="Zonas de ancho de la imagen" value={colsAuto} onChange={(e) => { const c = Number(e.target.value); setColsAuto(c); if (mapa.fondoAR) setMapa(ajustarImagen(1, mapa.fondoAR, c)) }} style={selEstilo}>{[6, 8, 10, 12, 14].map((c) => <option key={c} value={c}>{c} zonas de ancho</option>)}</select></label>
        {mapa.fondo && <button type="button" className="btn ghost sm" onClick={() => setMapa({ ...mapa, fondo: '', fondoAR: undefined })}>Quitar imagen</button>}
      </div>
      <BibliotecaMapas mapa={mapa} setMapa={setMapa} />
      <Rejilla mapa={mapa} ancho={ancho} alto={alto} onCelda={clicCelda} onDropCelda={soltar} onCeldaDown={pincel !== 'mover' ? bajar : undefined} onCeldaEnter={pincel !== 'mover' ? entrar : undefined}>
        {lista.map((f) => (
          <Ficha
            key={f.nombre}
            f={f}
            x={f.x}
            y={f.y}
            i={f.i}
            n={f.n}
            retrato={retratos[f.nombre]}
            seleccionada={sel === f.nombre}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', f.nombre)}
            onClick={(e) => { e.stopPropagation(); if (pincel === 'mover') setSel(sel === f.nombre ? '' : f.nombre) }}
          />
        ))}
      </Rejilla>
      <p className="hint">Azul = PJ, rojo = monstruos. Con un pincel elegido, apretá y arrastrá para pintar varias zonas. Para mover una ficha, arrastrala o tocala y tocá una zona. Con una imagen propia la cuadrícula se ajusta sola a su proporción (elegí cuántas zonas de ancho) y la imagen se estira sobre toda la rejilla. Cada zona equivale a «cerca» (~9 m): en la misma zona se pelea cuerpo a cuerpo y un movimiento recorre una zona.</p>
    </div>
  )
}

const COLOR_FX = { fuego: ['#fff3b0', '#ff8a00', '#c62828'], rayo: ['#ffffff', '#ffe66d', '#6c8cff'], sueno: ['#e6d9ff', '#9b7be0', '#4b2f8f'], cura: ['#eaffef', '#5fd38d', '#1b7a45'], sagrado: ['#fffbe0', '#ffd54f', '#b8860b'], arcano: ['#e3f0ff', '#6aa9ff', '#2a4fb0'], oscuro: ['#d9c7ff', '#6b3fa0', '#1a0a2e'] }

// Capa de efectos de conjuros: aura del lanzador, explosión/rayo/sueño/curación en el objetivo y el área marcada en el mapa.
function EfectosConjuro({ fx, posDe, k }) {
  if (!fx) return null
  const c = COLOR_FX[fx.clase] || COLOR_FX.arcano
  const centro = (n) => { const e = posDe[n]; return e ? { x: e.x * CELDA + CELDA / 2, y: e.y * CELDA + CELDA / 2 } : null }
  const de = fx.de ? centro(fx.de) : null
  const a = fx.a ? centro(fx.a) : null
  const disco = (p, d, extra = {}) => ({ left: p.x - d / 2, top: p.y - d / 2, width: d, height: d, background: `radial-gradient(circle, ${c[0]} 0%, ${c[1]} 40%, ${c[2]} 70%, transparent 72%)`, ...extra })
  if (fx.fase === 'lanza' && de) {
    return (
      <>
        <div key={`${k}a`} className="sim-fx sim-fx-aura" style={disco(de, CELDA * 1.1)} />
        <span key={`${k}t`} className="sim-fx sim-fx-sube" style={{ left: de.x - 14, top: de.y - 30, color: c[1], fontSize: 18 }}>✦</span>
      </>
    )
  }
  if (fx.fase === 'falla' && de) return <span key={`${k}f`} className="sim-fx sim-fx-sube" style={{ left: de.x - 12, top: de.y - 30, fontSize: 18 }}>💨</span>
  if (!a) return null
  const dAreaPx = CELDA * 2.1
  const marca = fx.area ? <div key={`${k}m`} className="sim-area" style={{ left: a.x - dAreaPx / 2, top: a.y - dAreaPx / 2, width: dAreaPx, height: dAreaPx, borderColor: c[1], background: `${c[1]}22` }} /> : null
  if (fx.clase === 'rayo' || fx.clase === 'arcano') {
    const pts = []
    if (de) {
      const dx = a.x - de.x
      const dy = a.y - de.y
      const L = Math.hypot(dx, dy) || 1
      for (let t = 0; t <= 1.001; t += 0.2) pts.push(`${(de.x + dx * t + (t > 0 && t < 1 ? (((Math.round(t * 5) % 2) ? 1 : -1) * dy * 8) / L : 0)).toFixed(1)},${(de.y + dy * t + (t > 0 && t < 1 ? (((Math.round(t * 5) % 2) ? -1 : 1) * dx * 8) / L : 0)).toFixed(1)}`)
    }
    return (
      <>
        {marca}
        {de && <svg key={`${k}r`} className="sim-fx sim-fx-rayo" width="100%" height="100%" style={{ left: 0, top: 0, borderRadius: 0 }}><polyline points={pts.join(' ')} fill="none" stroke={c[1]} strokeWidth={fx.clase === 'rayo' ? 4 : 3} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 6px ${c[1]})` }} /></svg>}
        <div key={`${k}x`} className="sim-fx sim-fx-explota" style={disco(a, CELDA * (fx.area ? 1.8 : 1))} />
      </>
    )
  }
  if (fx.clase === 'sueno') {
    return (
      <>
        {marca}
        <div key={`${k}a`} className="sim-fx sim-fx-aura" style={disco(a, CELDA * 1.1)} />
        <span key={`${k}z`} className="sim-fx sim-fx-sube" style={{ left: a.x - 14, top: a.y - 30, color: c[0], fontSize: 20 }}>z Z</span>
      </>
    )
  }
  if (fx.clase === 'cura' || fx.clase === 'sagrado') {
    return (
      <>
        {marca}
        <div key={`${k}a`} className="sim-fx sim-fx-aura" style={disco(a, CELDA * 1.2)} />
        <span key={`${k}c`} className="sim-fx sim-fx-sube" style={{ left: a.x - 8, top: a.y - 30, color: c[1], fontSize: 22 }}>{fx.clase === 'cura' ? '✚' : '✧'}</span>
      </>
    )
  }
  return (
    <>
      {marca}
      <div key={`${k}x`} className="sim-fx sim-fx-explota" style={disco(a, CELDA * (fx.area ? 2 : 1.1))} />
    </>
  )
}

// Mini-mapa: vista general con las fichas y el recuadro de lo que se ve ahora (cámara o zoom). Tocarlo lleva la vista a ese punto.
function MiniMapa({ vista, lista, estado, vis, onIr }) {
  const W = 128
  const k = W / vista.cols
  const H = vista.rows * k
  const col = { l: 'rgba(255,255,255,.06)', c: 'rgba(60,150,100,.55)', m: '#4a4952', e: 'rgba(160,110,60,.7)' }
  const ir = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    onIr?.(((e.clientX - r.left) / r.width) * vista.cols, ((e.clientY - r.top) / r.height) * vista.rows)
  }
  return (
    <svg className="sim-mini" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mini-mapa" onClick={ir} style={{ cursor: 'pointer' }}>
      <rect width={W} height={H} fill="rgba(8,8,16,.82)" />
      {vista.terreno.map((fila, y) => fila.map((t, x) => (t !== 'l' ? <rect key={`${x},${y}`} x={x * k} y={y * k} width={k} height={k} fill={col[t]} /> : null)))}
      {lista.map((f) => {
        const e = estado[f.nombre]
        const apagada = e && (e.muerto || e.huyo || e.ausente)
        return <circle key={f.nombre} cx={(f.x + 0.5) * k} cy={(f.y + 0.5) * k} r={Math.max(2.2, k * 0.3)} fill={f.bando === 'pj' ? '#4a7fd9' : '#d9534f'} opacity={apagada ? 0.25 : 1} />
      })}
      {vis && <rect x={vis.x * k} y={vis.y * k} width={vis.w * k} height={vis.h * k} fill="none" stroke="#ffd54f" strokeWidth="1.5" />}
    </svg>
  )
}

export function MapaAnimado({ mapa, fichas, registro, retratos = {}, onCronica, autoPlay = false, onFin, onCuadro, etiqueta, onImprimir, titulo }) {
  const [i, setI] = useState(0)
  const [juega, setJuega] = useState(autoPlay)
  const [vel, setVel] = useState(900)
  const [camOn, setCamOn] = useState(false)
  const [luzOn, setLuzOn] = useState(false)
  const [antorcha, setAntorcha] = useState(60)
  const [mesa, setMesa] = useState(false)
  const [pantalla, setPantalla] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [rastroOn, setRastroOn] = useState(true)
  const [miniOn, setMiniOn] = useState(true)
  const [exp, setExp] = useState(null)
  const cancelExp = useRef(false)
  const refTab = useRef(null)
  const [scr, setScr] = useState({ l: 0, t: 0, w: 0, h: 0 })
  const refLog = useRef(null)
  const raiz = useRef(null)
  const refFila = useRef(null)
  const [anchoFila, setAnchoFila] = useState(0)
  useEffect(() => {
    const el = refFila.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => setAnchoFila(el.clientWidth))
    ro.observe(el)
    setAnchoFila(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const ultimo = registro.length - 1
  const actual = Math.min(i, ultimo)
  const corriendo = juega && actual < ultimo
  useEffect(() => {
    if (!corriendo) return undefined
    const t = setTimeout(() => setI((v) => Math.min(ultimo, v + 1)), duracionPaso(registro[actual], vel))
    return () => clearTimeout(t)
  }, [corriendo, actual, ultimo, vel, registro])
  useEffect(() => {
    const el = refTab.current
    if (el) setScr({ l: el.scrollLeft, t: el.scrollTop, w: el.clientWidth, h: el.clientHeight })
  }, [zoom, anchoFila])
  const refCuadro = useRef(onCuadro)
  useEffect(() => { refCuadro.current = onCuadro })
  useEffect(() => { refCuadro.current?.(actual) }, [actual])
  const refFin = useRef(onFin)
  useEffect(() => { refFin.current = onFin })
  useEffect(() => {
    if (!juega || actual < ultimo || !refFin.current) return undefined
    const t = setTimeout(() => refFin.current?.(), 1500)
    return () => clearTimeout(t)
  }, [juega, actual, ultimo])
  useEffect(() => {
    const f = () => setPantalla(document.fullscreenElement === raiz.current)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  useEffect(() => {
    const el = refLog.current?.querySelector('[data-actual="1"]')
    if (el && refLog.current) refLog.current.scrollTop = Math.max(0, el.offsetTop - refLog.current.clientHeight / 2)
  }, [actual])
  const exportar = async (tipo) => {
    cancelExp.current = false
    setExp({ texto: tipo === 'gif' ? 'Generando el GIF…' : 'Grabando el video (se graba en tiempo real)…', p: 0 })
    try {
      const datos = { vista: vistaExp, conMapa: !!mapa, fichas, registro, retratos, etiqueta: etiqueta || '' }
      const op = { progreso: (p) => setExp((e) => (e ? { ...e, p } : e)), cancelado: () => cancelExp.current }
      const blob = tipo === 'gif' ? await exportarGif(datos, op) : await exportarWebm(datos, op)
      if (blob) descargarBlob(blob, `${(titulo || 'combate').replace(/[^\w-]+/g, '-')}.${tipo === 'gif' ? 'gif' : 'webm'}`)
      else if (!cancelExp.current) setExp({ texto: 'Este navegador no puede grabar video: usá el GIF.', p: 1, fin: true })
    } catch { setExp({ texto: 'No se pudo generar el archivo.', p: 1, fin: true }) }
    setExp((e) => (e?.fin ? e : null))
  }
  const proyectar = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else { setMesa(true); await raiz.current?.requestFullscreen() }
    } catch { /* sin pantalla completa */ }
  }
  // Sin mapa: dos filas (monstruos arriba, PJ abajo) en lugar de zonas.
  const cuantos = { pj: fichas.filter((f) => f.bando === 'pj').length, monstruo: fichas.filter((f) => f.bando !== 'pj').length }
  const vista = mapa || { cols: Math.max(3, Math.min(10, Math.max(cuantos.pj, cuantos.monstruo))), rows: 2, terreno: [Array(10).fill('l'), Array(10).fill('l')] }
  const vistaExp = vista
  const cols = vista.cols
  const cuadro = registro[actual]
  const fin = actual >= ultimo
  const porNombre = Object.fromEntries(cuadro.estado.map((e) => [e.nombre, e]))
  const idx = { pj: 0, monstruo: 0 }
  const base = fichas.filter((f) => porNombre[f.nombre]).map((f) => {
    const e = porNombre[f.nombre]
    if (mapa) return { ...f, x: e.x, y: e.y }
    const k = f.bando === 'pj' ? 'pj' : 'monstruo'
    const n = idx[k]++
    return { ...f, x: n % cols, y: (k === 'pj' ? 1 : 0) }
  })
  const lista = conDesvio(base)
  const posDe = Object.fromEntries(lista.map((f) => [f.nombre, f]))
  const centro = (n) => { const e = posDe[n]; return e ? [e.x * CELDA + CELDA / 2, e.y * CELDA + CELDA / 2] : null }
  const a = cuadro.de && centro(cuadro.de)
  const b = cuadro.a && centro(cuadro.a)
  const ef0 = efectoDe(cuadro, actual)
  const bandoDe = (n) => fichas.find((f) => f.nombre === n)?.bando
  const ef = ef0 && mesa && bandoDe(cuadro.a) !== 'pj' && ['dano', 'critico', 'cura'].includes(ef0.tipo) ? { ...ef0, texto: ef0.tipo === 'cura' ? '' : '💥' } : ef0
  const fx = efectoConjuro(cuadro)
  const alto = vista.rows * CELDA
  const ancho = cols * CELDA
  // El tablero se ajusta al ancho disponible: se achica si no entra y se agranda un poco cuando es muy chico (el registro va al lado si hay lugar, si no debajo).
  const disponible = anchoFila ? (mesa || anchoFila >= ancho + 232 ? anchoFila - (mesa ? 0 : 232) : anchoFila) : ancho
  const ajuste = anchoFila ? Math.max(0.4, Math.min(ancho <= 640 ? 1.5 : 1, disponible / ancho)) : 1
  const escala = ajuste * zoom
  const rastrosAhora = rastroOn && mapa ? rastros(registro, actual).map((r) => ({ ...r, de: [r.desde[0] * CELDA + CELDA / 2, r.desde[1] * CELDA + CELDA / 2], a: [r.hasta[0] * CELDA + CELDA / 2, r.hasta[1] * CELDA + CELDA / 2], bando: bandoDe(r.nombre) })) : []
  const marcas = marcasPasos(registro)
  const mapaGrande = !!mapa && cols * vista.rows >= 60
  const rolDe = (n) => (cuadro.de === n && cuadro.a && cuadro.a !== n ? 'atacante' : cuadro.a === n && cuadro.de && cuadro.de !== n ? 'objetivo' : undefined)
  const teclas = (e) => {
    if (e.target.closest('input, select, textarea, button')) return
    const k = e.key
    if (k === ' ') { e.preventDefault(); if (fin) setI(0); setJuega(!corriendo) }
    else if (k === 'ArrowRight') { e.preventDefault(); setJuega(false); setI(Math.min(ultimo, actual + 1)) }
    else if (k === 'ArrowLeft') { e.preventDefault(); setJuega(false); setI(Math.max(0, actual - 1)) }
    else if (k === 'Home') { e.preventDefault(); setJuega(false); setI(0) }
    else if (k === 'End') { e.preventDefault(); setI(ultimo) }
    else if (k === '+' || k === '=') setZoom((z) => acotarZoom(z + 0.2))
    else if (k === '-') setZoom((z) => acotarZoom(z - 0.2))
    else if (k === '0') setZoom(1)
  }
  // Cámara y luz
  const foco = posDe[cuadro.actor] || posDe[cuadro.de] || posDe[cuadro.a]
  const cam = camOn && foco ? camara({ x: foco.x + 0.5, y: foco.y + 0.5 }, ancho, alto, CELDA, 1.7) : { scale: 1, tx: 0, ty: 0 }
  const visible = camOn && foco ? { x: -cam.tx / cam.scale / CELDA, y: -cam.ty / cam.scale / CELDA, w: cols / cam.scale, h: vista.rows / cam.scale }
    : zoom > 1 && scr.w ? { x: scr.l / escala / CELDA, y: scr.t / escala / CELDA, w: scr.w / escala / CELDA, h: scr.h / escala / CELDA } : null
  const irMini = (cx, cy) => {
    const el = refTab.current
    if (!el || camOn) return
    el.scrollTo({ left: cx * CELDA * escala - el.clientWidth / 2, top: cy * CELDA * escala - el.clientHeight / 2, behavior: 'smooth' })
  }
  const restan = Math.max(0, antorcha - ((cuadro.ronda || 1) - 1) * 0.1)
  const cl = luzOn && mapa ? centroLuz(cuadro.estado) : null
  const rpx = radioLuz(restan) * CELDA
  const orden = ordenIniciativa(registro, actual)
  const lenta = duracionPaso(cuadro, vel) > vel * 2
  const pasoTexto = mesa ? narrarMesa(cuadro) : cuadro.texto
  return (
    <div ref={raiz} className="sim-mapa-foco" tabIndex={0} onKeyDown={teclas} aria-label="Mapa animado. Espacio reproduce o pausa, flechas avanzan o retroceden, más y menos acercan." style={pantalla ? { background: 'var(--bg)', padding: 24, overflow: 'auto', minHeight: '100vh', zoom: 1.5 } : undefined}>
      {orden.length > 0 && (
        <div role="list" aria-label="Orden de iniciativa" style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '0 0 8px', overflowX: 'auto' }}>
          <span className="hint" style={{ margin: 0 }}>Turnos</span>
          {orden.map((o) => (
            <div key={o.nombre} role="listitem" title={`${o.nombre}${o.activo ? ' (actúa)' : ''}`} style={{ flex: '0 0 auto', width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', background: retratos[o.nombre] ? `url(${retratos[o.nombre]}) center/cover` : colorDe(o.nombre, o.bando), border: `${o.activo ? 3 : 2}px solid ${o.activo ? '#ffd54f' : o.bando === 'pj' ? '#4a7fd9' : '#c0504d'}`, opacity: o.fuera ? 0.3 : 1, transform: o.activo ? 'scale(1.2)' : 'none', transition: 'transform .3s', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: '#fff' }}>
              {!retratos[o.nombre] && corto(o.nombre)}
            </div>
          ))}
        </div>
      )}
      <div ref={refFila} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '0 1 auto', maxWidth: '100%', width: ancho * escala + 2, position: 'relative' }}>
         <div style={{ width: '100%', height: alto * escala + 2, borderRadius: 6, overflow: zoom > 1 ? 'auto' : 'hidden' }} ref={refTab} onScroll={(e) => setScr({ l: e.currentTarget.scrollLeft, t: e.currentTarget.scrollTop, w: e.currentTarget.clientWidth, h: e.currentTarget.clientHeight })}>
         <div style={{ width: ancho, height: alto, transformOrigin: '0 0', transform: escala === 1 ? undefined : `scale(${escala})` }}>
          <div style={{ transformOrigin: '0 0', transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.scale})`, transition: 'transform .7s ease-in-out', filter: lenta ? 'saturate(1.3) contrast(1.05)' : undefined }}>
            <Rejilla mapa={vista} ancho={ancho} alto={alto}>
              <svg width={ancho} height={alto} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
                <defs>
                  <marker id="sim-flecha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke" /></marker>
                </defs>
                {rastrosAhora.map((r) => (
                  <g key={`${actual}-${r.nombre}`} className="sim-rastro">
                    <line x1={r.de[0]} y1={r.de[1]} x2={r.a[0]} y2={r.a[1]} stroke={r.bando === 'pj' ? '#7fb0ff' : '#ff9a96'} strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" markerEnd="url(#sim-flecha)" />
                    <circle cx={r.de[0]} cy={r.de[1]} r="13" fill="none" stroke={r.bando === 'pj' ? '#7fb0ff' : '#ff9a96'} strokeWidth="2" strokeDasharray="3 3" />
                  </g>
                ))}
                {a && b && !fx && <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ef?.tipo === 'falla' ? '#bbb' : ef?.tipo === 'cura' ? '#8be0a8' : ef?.tipo === 'critico' ? '#ff5252' : '#ffd54f'} strokeWidth="2.5" strokeDasharray="5 3" markerEnd="url(#sim-flecha)" />}
              </svg>
              {lista.map((f) => <Ficha key={f.nombre} f={f} x={f.x} y={f.y} i={f.i} n={f.n} mesa={mesa} estado={porNombre[f.nombre]} retrato={retratos[f.nombre]} efecto={ef && ef.key && cuadro.a === f.nombre && ef.texto ? ef : null} rol={rolDe(f.nombre)} />)}
              <EfectosConjuro fx={fx} posDe={posDe} k={actual} />
              {cl && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none', background: `radial-gradient(circle at ${cl.x * CELDA}px ${cl.y * CELDA}px, rgba(0,0,0,0) ${rpx * 0.5}px, rgba(2,2,14,.84) ${rpx}px)`, transition: 'background .6s' }} />}
            </Rejilla>
          </div>
         </div>
         </div>
         {miniOn && mapa && (mapaGrande || zoom > 1 || camOn) && <div className="sim-mini-caja"><MiniMapa vista={vista} lista={lista} estado={porNombre} vis={visible} onIr={irMini} /></div>}
         <div className="sim-banner" aria-hidden="true">{etiqueta ? `${etiqueta} · ` : ''}Ronda {cuadro.ronda}</div>
        </div>
        {!mesa && (
          <ol ref={refLog} aria-label="Registro de tiradas" style={{ flex: '1 1 260px', minWidth: 220, margin: 0, padding: '4px 8px 4px 22px', maxHeight: Math.max(alto, 220), overflow: 'auto', fontSize: 13, border: '1px solid var(--line)', borderRadius: 6, position: 'relative' }}>
            {registro.map((e, k) => {
              const ronda = e.texto.startsWith('—')
              return (
                <li
                  key={k}
                  data-actual={k === actual ? '1' : '0'}
                  onClick={() => { setJuega(false); setI(k) }}
                  style={{ cursor: 'pointer', listStyle: ronda ? 'none' : undefined, marginLeft: ronda ? -14 : 0, fontWeight: ronda || k === actual ? 700 : 400, marginTop: ronda ? 6 : 0, opacity: k > actual ? 0.4 : 1, background: k === actual ? 'rgba(201,162,74,.22)' : undefined, borderRadius: 3, color: e.evento === 'dano' || e.evento === 'muerte' ? '#ff8a80' : e.evento === 'cura' ? '#8be0a8' : e.evento === 'conjuro' || e.evento === 'conjuroObjetivo' ? '#b9a3ff' : undefined }}
                >{e.texto}</li>
              )
            })}
          </ol>
        )}
      </div>
      <div className="row" style={{ gap: 6, margin: '8px 0', flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(0) }} aria-label="Al inicio">⏮</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(Math.max(0, actual - 1)) }} aria-label="Paso atrás">◀</button>
        <button type="button" className="btn sm" onClick={() => { if (fin) setI(0); setJuega(!corriendo) }}>{corriendo ? '⏸ Pausa' : '▶ Reproducir'}</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(Math.min(ultimo, actual + 1)) }} aria-label="Paso adelante">▶</button>
        <button type="button" className="btn ghost sm" onClick={() => setI(ultimo)} aria-label="Saltar al final de este combate" title="Salta al final de este combate (en la campaña sigue con el siguiente)">⏭ Al final</button>
        <input type="range" min="0" max={ultimo} value={actual} onChange={(e) => { setJuega(false); setI(Number(e.target.value)) }} aria-label="Paso del combate" style={{ flex: '1 1 160px' }} />
        <label className="hint" style={{ margin: 0 }}>velocidad <select value={vel} onChange={(e) => setVel(Number(e.target.value))} style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6 }}><option value={1600}>lenta</option><option value={900}>normal</option><option value={450}>rápida</option></select></label>
        <span className="hint" style={{ margin: 0 }}>{actual + 1}/{registro.length}</span>
      </div>
      {marcas.length > 0 && ultimo > 0 && (
        <div className="sim-marcas" role="group" aria-label="Momentos clave del combate">
          {marcas.map((m) => (
            <button key={m.k} type="button" className="sim-marca" aria-current={m.k === actual ? 'true' : undefined} title={m.titulo} aria-label={m.titulo} style={{ left: `${(m.k / ultimo) * 100}%`, fontWeight: m.tipo === 'ronda' ? 700 : 400, color: m.tipo === 'muerte' || m.tipo === 'caida' ? '#ff8a80' : m.tipo === 'cura' ? '#8be0a8' : undefined }} onClick={() => { setJuega(false); setI(m.k) }}>{m.simbolo}</button>
          ))}
        </div>
      )}
      <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center', margin: '4px 0' }}>
        <span className="row" style={{ gap: 4 }} role="group" aria-label="Zoom del mapa">
          <button type="button" className="btn ghost sm" onClick={() => setZoom((z) => acotarZoom(z - 0.2))} disabled={zoom <= ZOOM_MIN} aria-label="Alejar">−</button>
          <button type="button" className="btn ghost sm" onClick={() => setZoom(1)} title="Ajustar al ancho disponible" aria-label="Ajustar zoom">{Math.round(zoom * 100)}%</button>
          <button type="button" className="btn ghost sm" onClick={() => setZoom((z) => acotarZoom(z + 0.2))} disabled={zoom >= ZOOM_MAX} aria-label="Acercar">＋</button>
        </span>
        {mapa && <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={miniOn} onChange={(e) => setMiniOn(e.target.checked)} /> Mini-mapa</label>}
        {mapa && <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={rastroOn} onChange={(e) => setRastroOn(e.target.checked)} /> Rastros de movimiento</label>}
        <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={camOn} onChange={(e) => setCamOn(e.target.checked)} /> Cámara que sigue al que actúa</label>
        {mapa && <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={luzOn} onChange={(e) => setLuzOn(e.target.checked)} /> Luz de antorcha</label>}
        {luzOn && mapa && <label className="hint" style={{ margin: 0 }}>Antorcha: {restan.toFixed(0)} min <input type="range" min="0" max="60" value={antorcha} onChange={(e) => setAntorcha(Number(e.target.value))} aria-label="Minutos de antorcha" style={{ width: 110, verticalAlign: 'middle' }} /></label>}
        <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={mesa} onChange={(e) => setMesa(e.target.checked)} /> Vista de mesa (sin datos del MJ)</label>
        <button type="button" className="btn ghost sm" onClick={proyectar}>{pantalla ? 'Salir de pantalla completa' : '📽 Proyectar a la mesa'}</button>
        <span className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center' }} role="group" aria-label="Exportar la animación">
          <span className="hint" style={{ margin: 0 }}>Exportar:</span>
          <button type="button" className="btn ghost sm" onClick={() => exportar('gif')} disabled={!!exp && !exp.fin} title="GIF animado del combate (hasta 120 cuadros)">GIF</button>
          <button type="button" className="btn ghost sm" onClick={() => exportar('webm')} disabled={!!exp && !exp.fin} title="Video WebM, grabado en tiempo real">Video</button>
          {onImprimir && <button type="button" className="btn ghost sm" onClick={onImprimir} title="Abre el informe con un cuadro del combate y el diálogo de impresión: elegí «Guardar como PDF»">Informe PDF</button>}
        </span>
        {onCronica && !mesa && <button type="button" className="btn ghost sm" onClick={onCronica}>Crónica de batalla (imagen)</button>}
      </div>
      {exp && (
        <div role="status" style={{ margin: '4px 0' }}>
          <span>{exp.texto} {!exp.fin && exp.p > 0 ? `${Math.round(exp.p * 100)} %` : ''}</span>{' '}
          {exp.fin ? <button type="button" className="btn ghost sm" onClick={() => setExp(null)}>Cerrar</button> : <button type="button" className="btn ghost sm" onClick={() => { cancelExp.current = true }}>Cancelar</button>}
          {!exp.fin && <progress value={exp.p} max="1" style={{ width: '100%' }} />}
        </div>
      )}
      {luzOn && mapa && <p className="hint" style={{ margin: '2px 0' }}>La luz es ilustrativa: el radio se achica con los minutos que quedan en la antorcha (la antorcha del juego ilumina «cerca»). No cambia el resultado de la simulación.</p>}
      <p style={{ margin: '4px 0', minHeight: 22 }} role="status">
        {cuadro.de && cuadro.a && cuadro.de !== cuadro.a && !mesa && (
          <span style={{ marginRight: 8, padding: '1px 8px', borderRadius: 10, background: 'rgba(255,213,79,.18)', border: '1px solid rgba(255,213,79,.5)', whiteSpace: 'nowrap' }}>
            <b>{cuadro.de}</b> {cuadro.evento === 'cura' ? '✚' : '⚔'} <b>{cuadro.a}</b>{cuadro.dano ? <b style={{ color: cuadro.evento === 'cura' ? '#8be0a8' : '#ff8a80' }}> · {cuadro.evento === 'cura' ? '+' : '−'}{cuadro.dano}</b> : null}
          </span>
        )}
        <b>Ronda {cuadro.ronda}:</b> {pasoTexto}{lenta ? ' ⏱' : ''}
      </p>
      <p className="hint" style={{ margin: '0 0 4px' }}>Atajos (con el mapa enfocado): Espacio reproduce/pausa · ←/→ paso a paso · Inicio/Fin · +/− zoom · 0 ajusta.</p>
    </div>
  )
}

// Mapa del Combate en vivo: las fichas son las filas del tracker (cada una con su `pos`) y se arrastran durante la partida.
export function MapaVivo({ mapa, filas, turnoId, onMover, retratos = {} }) {
  const [sel, setSel] = useState('')
  const lado = { pj: 0, monstruo: 0 }
  const lista = conDesvio(filas.map((f) => {
    const idx = lado[f.bando === 'pj' ? 'pj' : 'monstruo']++
    const pos = f.pos && f.pos.x < mapa.cols && f.pos.y < mapa.rows ? f.pos : posicionPorDefecto(f.bando === 'pj' ? 'pj' : 'monstruo', idx, mapa.cols, mapa.rows)
    return { ...f, ...pos }
  }))
  const mover = (id, x, y) => {
    if (mapa.terreno[y]?.[x] === 'm') return
    onMover(id, x, y)
    setSel('')
  }
  return (
    <div>
      <Rejilla
        mapa={mapa}
        ancho={mapa.cols * CELDA}
        alto={mapa.rows * CELDA}
        onCelda={(x, y) => { if (sel) mover(sel, x, y) }}
        onDropCelda={(e, x, y) => { const id = e.dataTransfer.getData('text/plain'); if (id) mover(id, x, y) }}
      >
        {lista.map((f) => (
          <Ficha
            key={f.id}
            f={{ nombre: f.nombre, bando: f.bando === 'pj' ? 'pj' : 'monstruo' }}
            x={f.x}
            y={f.y}
            i={f.i}
            n={f.n}
            retrato={retratos[f.nombre]}
            seleccionada={sel === f.id || turnoId === f.id}
            estado={{ pg: f.pv, pgMax: f.pvMax, muerto: f.pvMax > 0 && f.pv <= 0, caido: false, huyo: false, dormido: false }}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', f.id)}
            onClick={(e) => { e.stopPropagation(); setSel(sel === f.id ? '' : f.id) }}
          />
        ))}
      </Rejilla>
      <p className="hint">Arrastrá las fichas o tocá una ficha y luego una zona. El borde amarillo marca a quien le toca. Las fichas con 0 PV aparecen apagadas.</p>
    </div>
  )
}
