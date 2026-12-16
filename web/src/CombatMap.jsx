import { useEffect, useState } from 'react'
import { TERRENOS, posicionPorDefecto } from './combatSim'
import { MAPA_TAMANOS, PLANTILLAS, mapaDePlantilla, mapaVacio } from './combatMapData'

const CELDA = 56
const COLOR_TERRENO = { l: 'transparent', c: 'rgba(76,175,122,.28)', m: '#3a3a3f', e: 'rgba(217,180,74,.3)' }
const ICONO = { l: '', c: '🌿', m: '', e: '⇹' }

const corto = (n) => n.replace(/\s+(\d+)$/, '$1').slice(0, 3)

function Rejilla({ mapa, ancho, alto, onCelda, onDropCelda, children }) {
  const fondo = mapa.fondo ? { backgroundImage: `url(${mapa.fondo})`, backgroundSize: '100% 100%' } : null
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ position: 'relative', width: ancho, height: alto, border: '1px solid var(--line)', borderRadius: 6, ...fondo }}>
        {mapa.terreno.map((fila, y) => fila.map((t, x) => (
          <div
            key={`${x},${y}`}
            onClick={onCelda ? () => onCelda(x, y) : undefined}
            onDragOver={onDropCelda ? (e) => e.preventDefault() : undefined}
            onDrop={onDropCelda ? (e) => onDropCelda(e, x, y) : undefined}
            title={`Zona ${x + 1},${y + 1} · ${TERRENOS[t]}`}
            style={{ position: 'absolute', left: x * CELDA, top: y * CELDA, width: CELDA, height: CELDA, boxSizing: 'border-box', border: '1px solid var(--line)', background: mapa.fondo && t === 'l' ? 'transparent' : COLOR_TERRENO[t], fontSize: 12, opacity: t === 'm' ? 1 : 0.95, cursor: onCelda ? 'pointer' : 'default' }}
          >
            <span style={{ position: 'absolute', right: 3, bottom: 1, opacity: 0.7 }}>{ICONO[t]}</span>
          </div>
        )))}
        {children}
      </div>
    </div>
  )
}

function Ficha({ f, x, y, dx, dy, seleccionada, onClick, draggable, onDragStart, estado }) {
  const color = f.bando === 'pj' ? '#4a7fd9' : '#c0504d'
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={onClick}
      title={`${f.nombre}${estado ? ` · ${estado.pg}/${estado.pgMax} PG` : ''}`}
      style={{
        position: 'absolute', left: x * CELDA + 8 + dx, top: y * CELDA + 8 + dy, width: 30, height: 30, borderRadius: '50%', background: color,
        color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: onClick ? 'grab' : 'default',
        border: seleccionada ? '3px solid #ffd54f' : '2px solid rgba(255,255,255,.6)', transition: 'left .35s, top .35s, opacity .3s',
        opacity: estado ? (estado.muerto || estado.huyo ? 0.25 : estado.caido || estado.dormido ? 0.55 : 1) : 1, boxSizing: 'border-box',
      }}
    >
      {estado?.muerto ? '✝' : estado?.huyo ? '↯' : estado?.dormido ? 'z' : corto(f.nombre)}
    </div>
  )
}

// Desplaza un poco las fichas que comparten zona para que se vean todas.
function conDesvio(lista) {
  const cuenta = {}
  return lista.map((f) => {
    const k = `${f.x},${f.y}`
    const i = cuenta[k] || 0
    cuenta[k] = i + 1
    return { ...f, dx: (i % 2) * 14 - 4, dy: Math.floor(i / 2) * 12 - 4 }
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

export function MapaEditor({ mapa, setMapa, fichas, posiciones }) {
  const [pincel, setPincel] = useState('mover')
  const [sel, setSel] = useState('')
  const ancho = mapa.cols * CELDA
  const alto = mapa.rows * CELDA
  const colocar = (nombre, x, y) => {
    if (mapa.terreno[y][x] === 'm') return
    setMapa({ ...mapa, pos: { ...posiciones, [nombre]: { x, y } } })
  }
  const clicCelda = (x, y) => {
    if (pincel === 'mover') {
      if (sel) { colocar(sel, x, y); setSel('') }
      return
    }
    if (pincel === 'm' && Object.values(posiciones).some((p) => p.x === x && p.y === y)) return
    const terreno = mapa.terreno.map((f, j) => (j === y ? f.map((t, i) => (i === x ? pincel : t)) : f))
    setMapa({ ...mapa, terreno })
  }
  const soltar = (e, x, y) => {
    e.preventDefault()
    const nombre = e.dataTransfer.getData('text/plain')
    if (nombre) { colocar(nombre, x, y); setSel('') }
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
        <select aria-label="Tamaño del mapa" value={`${mapa.cols}x${mapa.rows}`} onChange={(e) => { const [c, r] = MAPA_TAMANOS[e.target.value]; setMapa({ ...mapaVacio(c, r), fondo: mapa.fondo }) }} style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '4px 6px' }}>
          {Object.keys(MAPA_TAMANOS).map((k) => <option key={k} value={k}>{k.replace('x', ' × ')} zonas</option>)}
        </select>
        <select aria-label="Plantilla de mapa" value="" onChange={(e) => { if (e.target.value) setMapa({ ...mapaDePlantilla(e.target.value), fondo: mapa.fondo }) }} style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '4px 6px' }}>
          <option value="">Plantilla…</option>
          {Object.entries(PLANTILLAS).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
        </select>
        <button type="button" className="btn ghost sm" onClick={() => setMapa({ ...mapa, pos: {} })}>Reubicar fichas</button>
        <button type="button" className="btn ghost sm" onClick={() => setMapa({ ...mapa, terreno: mapaVacio(mapa.cols, mapa.rows).terreno })}>Limpiar terreno</button>
        <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
          {mapa.fondo ? 'Cambiar imagen de fondo' : 'Imagen de fondo…'}
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try { setMapa({ ...mapa, fondo: await reducirImagen(f) }) } catch { /* imagen ilegible: se ignora */ }
          }} />
        </label>
        {mapa.fondo && <button type="button" className="btn ghost sm" onClick={() => setMapa({ ...mapa, fondo: '' })}>Quitar fondo</button>}
      </div>
      <Rejilla mapa={mapa} ancho={ancho} alto={alto} onCelda={clicCelda} onDropCelda={soltar}>
        {lista.map((f) => (
          <Ficha
            key={f.nombre}
            f={f}
            x={f.x}
            y={f.y}
            dx={f.dx}
            dy={f.dy}
            seleccionada={sel === f.nombre}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', f.nombre)}
            onClick={(e) => { e.stopPropagation(); if (pincel === 'mover') setSel(sel === f.nombre ? '' : f.nombre) }}
          />
        ))}
      </Rejilla>
      <p className="hint">Azul = PJ, rojo = monstruos. Arrastrá una ficha, o tocala y tocá una zona. La imagen de fondo se estira sobre toda la rejilla (elegí una con proporción parecida). Cada zona equivale a «cerca» (~9 m): en la misma zona se pelea cuerpo a cuerpo y un movimiento recorre una zona.</p>
    </div>
  )
}

export function MapaAnimado({ mapa, fichas, registro }) {
  const [i, setI] = useState(0)
  const [juega, setJuega] = useState(false)
  const ultimo = registro.length - 1
  useEffect(() => {
    if (!juega) return undefined
    const t = setInterval(() => setI((v) => (v >= ultimo ? v : v + 1)), 800)
    return () => clearInterval(t)
  }, [juega, ultimo])
  const cuadro = registro[Math.min(i, ultimo)]
  const fin = i >= ultimo
  const porNombre = Object.fromEntries(cuadro.estado.map((e) => [e.nombre, e]))
  const lista = conDesvio(fichas.map((f) => ({ ...f, ...porNombre[f.nombre] })).filter((f) => porNombre[f.nombre]))
  const centro = (n) => { const e = porNombre[n]; return e ? [e.x * CELDA + CELDA / 2, e.y * CELDA + CELDA / 2] : null }
  const a = cuadro.de && centro(cuadro.de)
  const b = cuadro.a && centro(cuadro.a)
  return (
    <div>
      <Rejilla mapa={mapa} ancho={mapa.cols * CELDA} alto={mapa.rows * CELDA}>
        <svg width={mapa.cols * CELDA} height={mapa.rows * CELDA} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
          {a && b && <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#ffd54f" strokeWidth="2" strokeDasharray="4 3" />}
        </svg>
        {lista.map((f) => <Ficha key={f.nombre} f={f} x={f.x} y={f.y} dx={f.dx} dy={f.dy} estado={porNombre[f.nombre]} />)}
      </Rejilla>
      <div className="row" style={{ gap: 6, margin: '8px 0', flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(0) }}>⏮</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(Math.max(0, i - 1)) }}>◀</button>
        <button type="button" className="btn sm" onClick={() => { if (fin) setI(0); setJuega(!juega) }}>{juega ? '⏸ Pausa' : '▶ Reproducir'}</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(Math.min(ultimo, i + 1)) }}>▶</button>
        <input type="range" min="0" max={ultimo} value={Math.min(i, ultimo)} onChange={(e) => { setJuega(false); setI(Number(e.target.value)) }} aria-label="Paso del combate" style={{ flex: '1 1 160px' }} />
        <span className="hint" style={{ margin: 0 }}>{Math.min(i, ultimo) + 1}/{registro.length}</span>
      </div>
      <p style={{ margin: '4px 0', minHeight: 22 }}><b>Ronda {cuadro.ronda}:</b> {cuadro.texto}</p>
    </div>
  )
}

// Mapa del Combate en vivo: las fichas son las filas del tracker (cada una con su `pos`) y se arrastran durante la partida.
export function MapaVivo({ mapa, filas, turnoId, onMover }) {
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
            dx={f.dx}
            dy={f.dy}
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
