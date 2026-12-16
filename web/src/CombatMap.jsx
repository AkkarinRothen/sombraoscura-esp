import { useEffect, useRef, useState } from 'react'
import { TERRENOS, posicionPorDefecto } from './combatSim'
import { MAPA_TAMANOS, PLANTILLAS, efectoDe, mapaDePlantilla, mapaVacio } from './combatMapData'
import { colorDe } from './retratos'

const CELDA = 56
const COLOR_TERRENO = { l: 'transparent', c: 'rgba(76,175,122,.28)', m: '#3a3a3f', e: 'rgba(217,180,74,.3)' }
const ICONO = { l: '', c: '🌿', m: '', e: '⇹' }

const corto = (n) => n.replace(/\s+(\d+)$/, '$1').slice(0, 3)

function Rejilla({ mapa, ancho, alto, onCelda, onDropCelda, children }) {
  const fondo = mapa.fondo ? { backgroundImage: `url(${mapa.fondo})`, backgroundSize: '100% 100%' } : null
  return (
    <div style={{ overflowX: 'auto' }}>
      <style>{ESTILOS}</style>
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

const ESTILOS = `
@keyframes simflota { 0% { opacity: 0; transform: translate(-50%, 4px) scale(.7) } 15% { opacity: 1; transform: translate(-50%, -4px) scale(1.15) } 100% { opacity: 0; transform: translate(-50%, -34px) scale(1) } }
@keyframes simgolpe { 0%, 100% { transform: translateX(0) } 20% { transform: translateX(-4px) } 40% { transform: translateX(4px) } 60% { transform: translateX(-3px) } 80% { transform: translateX(2px) } }
@keyframes simpulso { 0%, 100% { box-shadow: 0 0 0 0 rgba(217,83,79,.7) } 50% { box-shadow: 0 0 0 5px rgba(217,83,79,0) } }
.sim-flota { position: absolute; left: 50%; top: -8px; font-weight: 800; font-size: 14px; text-shadow: 0 1px 2px #000, 0 0 4px #000; white-space: nowrap; pointer-events: none; animation: simflota 1.1s ease-out forwards; z-index: 5 }
.sim-golpe { animation: simgolpe .35s ease-in-out }
.sim-caido { animation: simpulso 1.2s infinite }
@media (prefers-reduced-motion: reduce) { .sim-flota { animation: none; opacity: 1; transform: translate(-50%, -26px) } .sim-golpe, .sim-caido { animation: none } }
`

const COLOR_EFECTO = { dano: '#ff6b5e', critico: '#ffb347', falla: '#c8c8c8', cura: '#5fd38d', caida: '#ff8a65', muerte: '#e0e0e0', impacto: '#ffd54f' }

// Ficha del mapa: retrato (o iniciales), anillo del bando, barra de PG y efectos de combate.
function Ficha({ f, x, y, i = 0, n = 1, seleccionada, onClick, draggable, onDragStart, estado, retrato, efecto }) {
  const pjBando = f.bando === 'pj'
  const lado = n > 1 ? 26 : 40
  const left = n > 1 ? x * CELDA + 2 + (i % 2) * 27 : x * CELDA + (CELDA - lado) / 2
  const top = n > 1 ? y * CELDA + 2 + (Math.floor(i / 2) % 2) * 29 : y * CELDA + (CELDA - lado - 6) / 2
  const anillo = pjBando ? '#4a7fd9' : '#c0504d'
  const muerto = estado?.muerto
  const apagada = estado && (muerto || estado.huyo)
  const ratio = estado && estado.pgMax > 0 ? Math.max(0, Math.min(1, estado.pg / estado.pgMax)) : null
  const colorBarra = ratio == null ? '' : ratio > 0.5 ? '#4caf7a' : ratio > 0.25 ? '#d9b44a' : '#d9534f'
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={onClick}
      title={`${f.nombre}${estado ? ` · ${estado.pg}/${estado.pgMax} PG` : ''}`}
      className={efecto?.golpe ? 'sim-golpe' : undefined}
      style={{ position: 'absolute', left, top, width: lado, cursor: onClick ? 'grab' : 'default', transition: 'left .6s ease-in-out, top .6s ease-in-out, opacity .4s', opacity: apagada ? 0.3 : estado && (estado.caido || estado.dormido) ? 0.75 : 1, zIndex: seleccionada ? 3 : 1 }}
    >
      <div
        className={estado?.caido && !muerto ? 'sim-caido' : undefined}
        style={{
          width: lado, height: lado, borderRadius: '50%', boxSizing: 'border-box', overflow: 'hidden', position: 'relative',
          background: retrato ? `url(${retrato}) center/cover no-repeat` : colorDe(f.nombre, f.bando),
          border: seleccionada ? '3px solid #ffd54f' : `2.5px solid ${anillo}`, filter: muerto ? 'grayscale(1)' : undefined,
          color: '#fff', fontSize: n > 1 ? 10 : 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {!retrato && !muerto && !estado?.huyo && !estado?.dormido && corto(f.nombre)}
        {(muerto || estado?.huyo || estado?.dormido) && <span style={{ background: 'rgba(0,0,0,.55)', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: n > 1 ? 13 : 18 }}>{muerto ? '✝' : estado.huyo ? '↯' : 'z'}</span>}
      </div>
      {ratio != null && (
        <div style={{ height: 5, marginTop: 2, background: 'rgba(0,0,0,.6)', borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(255,255,255,.25)' }}>
          <div style={{ width: `${ratio * 100}%`, height: '100%', background: colorBarra, transition: 'width .5s' }} />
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

export function MapaEditor({ mapa, setMapa, fichas, posiciones, retratos = {} }) {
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
      <p className="hint">Azul = PJ, rojo = monstruos. Arrastrá una ficha, o tocala y tocá una zona. La imagen de fondo se estira sobre toda la rejilla (elegí una con proporción parecida). Cada zona equivale a «cerca» (~9 m): en la misma zona se pelea cuerpo a cuerpo y un movimiento recorre una zona.</p>
    </div>
  )
}

export function MapaAnimado({ mapa, fichas, registro, retratos = {}, conLog = true }) {
  const [i, setI] = useState(0)
  const [juega, setJuega] = useState(false)
  const [vel, setVel] = useState(900)
  const refLog = useRef(null)
  const ultimo = registro.length - 1
  useEffect(() => {
    if (!juega) return undefined
    const t = setInterval(() => setI((v) => (v >= ultimo ? v : v + 1)), vel)
    return () => clearInterval(t)
  }, [juega, ultimo, vel])
  const actual = Math.min(i, ultimo)
  useEffect(() => {
    const el = refLog.current?.querySelector('[data-actual="1"]')
    if (el && refLog.current) refLog.current.scrollTop = Math.max(0, el.offsetTop - refLog.current.clientHeight / 2)
  }, [actual])
  // Sin mapa: dos filas (monstruos arriba, PJ abajo) en lugar de zonas.
  const cuantos = { pj: fichas.filter((f) => f.bando === 'pj').length, monstruo: fichas.filter((f) => f.bando !== 'pj').length }
  const vista = mapa || { cols: Math.max(3, Math.min(10, Math.max(cuantos.pj, cuantos.monstruo))), rows: 2, terreno: [Array(10).fill('l'), Array(10).fill('l')] }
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
  const ef = efectoDe(cuadro, actual)
  const alto = vista.rows * CELDA
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '0 1 auto', maxWidth: '100%' }}>
          <Rejilla mapa={vista} ancho={cols * CELDA} alto={alto}>
            <svg width={cols * CELDA} height={alto} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
              {a && b && <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ef?.tipo === 'falla' ? '#bbb' : '#ffd54f'} strokeWidth="2.5" strokeDasharray="5 3" />}
            </svg>
            {lista.map((f) => <Ficha key={f.nombre} f={f} x={f.x} y={f.y} i={f.i} n={f.n} estado={porNombre[f.nombre]} retrato={retratos[f.nombre]} efecto={ef && ef.key && cuadro.a === f.nombre ? ef : null} />)}
          </Rejilla>
        </div>
        {conLog && (
          <ol ref={refLog} aria-label="Registro de tiradas" style={{ flex: '1 1 260px', minWidth: 220, margin: 0, padding: '4px 8px 4px 22px', maxHeight: Math.max(alto, 220), overflow: 'auto', fontSize: 13, border: '1px solid var(--line)', borderRadius: 6, position: 'relative' }}>
            {registro.map((e, k) => {
              const ronda = e.texto.startsWith('—')
              return (
                <li
                  key={k}
                  data-actual={k === actual ? '1' : '0'}
                  onClick={() => { setJuega(false); setI(k) }}
                  style={{ cursor: 'pointer', listStyle: ronda ? 'none' : undefined, marginLeft: ronda ? -14 : 0, fontWeight: ronda || k === actual ? 700 : 400, marginTop: ronda ? 6 : 0, opacity: k > actual ? 0.4 : 1, background: k === actual ? 'rgba(201,162,74,.22)' : undefined, borderRadius: 3, color: e.evento === 'dano' || e.evento === 'muerte' ? '#ff8a80' : e.evento === 'cura' ? '#8be0a8' : undefined }}
                >{e.texto}</li>
              )
            })}
          </ol>
        )}
      </div>
      <div className="row" style={{ gap: 6, margin: '8px 0', flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(0) }} aria-label="Al inicio">⏮</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(Math.max(0, actual - 1)) }} aria-label="Paso atrás">◀</button>
        <button type="button" className="btn sm" onClick={() => { if (fin) setI(0); setJuega(!juega) }}>{juega ? '⏸ Pausa' : '▶ Reproducir'}</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setI(Math.min(ultimo, actual + 1)) }} aria-label="Paso adelante">▶</button>
        <input type="range" min="0" max={ultimo} value={actual} onChange={(e) => { setJuega(false); setI(Number(e.target.value)) }} aria-label="Paso del combate" style={{ flex: '1 1 160px' }} />
        <label className="hint" style={{ margin: 0 }}>velocidad <select value={vel} onChange={(e) => setVel(Number(e.target.value))} style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6 }}><option value={1600}>lenta</option><option value={900}>normal</option><option value={450}>rápida</option></select></label>
        <span className="hint" style={{ margin: 0 }}>{actual + 1}/{registro.length}</span>
      </div>
      <p style={{ margin: '4px 0', minHeight: 22 }}><b>Ronda {cuadro.ronda}:</b> {cuadro.texto}</p>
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
