import { useEffect, useState } from 'react'

const KEY = 'sombraoscura_combate_v1'
const d20 = () => 1 + Math.floor(Math.random() * 20)
let seq = 0
const newId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`

function cargar() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (raw && Array.isArray(raw.filas)) return { filas: raw.filas, turno: Number(raw.turno) || 0, ronda: Number(raw.ronda) || 1 }
  } catch {}
  return { filas: [], turno: 0, ronda: 1 }
}

const num = (v, fb = 0) => {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? fb : n
}

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }

export default function CombatTracker() {
  const [{ filas, turno, ronda }, setEstado] = useState(cargar)
  const [nombre, setNombre] = useState('')
  const [pvMax, setPvMax] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [bando, setBando] = useState('monstruo')

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ filas, turno, ronda })) } catch {}
  }, [filas, turno, ronda])

  const set = (patch) => setEstado((s) => ({ ...s, ...patch }))
  const upd = (id, patch) => set({ filas: filas.map((f) => (f.id === id ? { ...f, ...patch } : f)) })

  const agregar = (e) => {
    e.preventDefault()
    const base = nombre.trim()
    if (!base) return
    const n = Math.max(1, Math.min(20, num(cantidad, 1)))
    const max = Math.max(0, num(pvMax, 0))
    const nuevas = Array.from({ length: n }, (_, i) => ({
      id: newId(),
      nombre: n > 1 ? `${base} ${i + 1}` : base,
      bando,
      ini: bando === 'monstruo' ? d20() : 0,
      pv: max,
      pvMax: max,
    }))
    set({ filas: [...filas, ...nuevas] })
    setNombre('')
  }

  const ordenar = () => {
    const orden = [...filas].sort((a, b) => b.ini - a.ini)
    set({ filas: orden, turno: 0 })
  }

  const siguiente = () => {
    if (!filas.length) return
    const sig = turno + 1
    if (sig >= filas.length) set({ turno: 0, ronda: ronda + 1 })
    else set({ turno: sig })
  }

  const quitar = (id) => {
    const idx = filas.findIndex((f) => f.id === id)
    const rest = filas.filter((f) => f.id !== id)
    const t = idx < turno ? turno - 1 : turno
    set({ filas: rest, turno: Math.max(0, Math.min(t, rest.length - 1)) })
  }

  const reiniciar = () => {
    if (filas.length && !window.confirm('¿Vaciar el combate?')) return
    setEstado({ filas: [], turno: 0, ronda: 1 })
  }

  return (
    <div className="panel">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: 0 }}>Combate — Ronda {ronda}</h2>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn ghost sm" onClick={ordenar} disabled={!filas.length}>Ordenar por iniciativa</button>
          <button type="button" className="btn" onClick={siguiente} disabled={!filas.length}>Siguiente turno ▶</button>
          <button type="button" className="btn ghost sm" onClick={reiniciar} disabled={!filas.length && ronda === 1}>Vaciar</button>
        </div>
      </div>

      <form onSubmit={agregar} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <input style={{ ...inp, flex: '2 1 160px' }} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre (p. ej. Goblin)" aria-label="Nombre" />
        <input style={{ ...inp, flex: '0 1 80px' }} type="number" min="0" value={pvMax} onChange={(e) => setPvMax(e.target.value)} placeholder="PV" aria-label="Puntos de vida máximos" />
        <input style={{ ...inp, flex: '0 1 70px' }} type="number" min="1" max="20" value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-label="Cantidad" title="Cantidad" />
        <select style={inp} value={bando} onChange={(e) => setBando(e.target.value)} aria-label="Bando">
          <option value="monstruo">Monstruo (tira d20)</option>
          <option value="pj">Jugador (iniciativa manual)</option>
        </select>
        <button type="submit" className="btn">Agregar</button>
      </form>

      {!filas.length && <p className="hint">Agregá a los jugadores y a los monstruos. Los monstruos tiran d20 de iniciativa automáticamente; en los jugadores la cargás vos. Se guarda en este navegador.</p>}

      <div style={{ display: 'grid', gap: 8 }}>
        {filas.map((f, i) => {
          const caido = f.pvMax > 0 && f.pv <= 0
          const activo = i === turno
          return (
            <div
              key={f.id}
              style={{
                display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: '8px 10px',
                border: `1px solid ${activo ? 'var(--accent)' : 'var(--line)'}`, borderRadius: 8,
                background: activo ? 'rgba(201,162,74,.12)' : 'transparent', opacity: caido ? 0.55 : 1,
              }}
              aria-current={activo ? 'true' : undefined}
            >
              <span aria-hidden="true" style={{ width: 18, color: 'var(--accent)' }}>{activo ? '▶' : ''}</span>
              <input style={{ ...inp, width: 56, textAlign: 'center' }} type="number" value={f.ini} onChange={(e) => upd(f.id, { ini: num(e.target.value) })} aria-label={`Iniciativa de ${f.nombre}`} title="Iniciativa" />
              <input style={{ ...inp, flex: '2 1 130px', textDecoration: caido ? 'line-through' : 'none' }} value={f.nombre} onChange={(e) => upd(f.id, { nombre: e.target.value })} aria-label="Nombre" />
              <span className="hint" style={{ fontSize: '.8rem' }}>{f.bando === 'pj' ? 'PJ' : 'Mon.'}</span>
              <button type="button" className="btn ghost sm" onClick={() => upd(f.id, { pv: f.pv - 1 })} aria-label={`Restar 1 PV a ${f.nombre}`}>−</button>
              <span style={{ minWidth: 64, textAlign: 'center' }} aria-label="Puntos de vida">
                <input style={{ ...inp, width: 48, textAlign: 'center' }} type="number" value={f.pv} onChange={(e) => upd(f.id, { pv: num(e.target.value) })} aria-label={`PV actuales de ${f.nombre}`} />
                {f.pvMax > 0 && <small> /{f.pvMax}</small>}
              </span>
              <button type="button" className="btn ghost sm" onClick={() => upd(f.id, { pv: f.pv + 1 })} aria-label={`Sumar 1 PV a ${f.nombre}`}>+</button>
              <button type="button" className="btn ghost sm" onClick={() => quitar(f.id)} aria-label={`Quitar a ${f.nombre}`}>✕</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
