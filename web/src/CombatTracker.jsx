import { useEffect, useMemo, useState } from 'react'
import { getMonsters, useSupplements } from './supplements'
import { leerFichasMesa, leerJugadoresMesa } from './lobbyPlayers'
import { retratosDeFichas, retratosDeTiras } from './retratos'
import { loadHomebrew } from './homebrew'
import { appendStrips, stripFromCombatRow } from './trackerStrips'
import { MapaVivo } from './CombatMap'

const KEY = 'sombraoscura_combate_v1'
const KEY_ENC = 'sombraoscura_encuentros_v1'
const d20 = () => 1 + Math.floor(Math.random() * 20)
let seq = 0
const newId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`

function leer(key, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null')
    return raw ?? fallback
  } catch {
    return fallback
  }
}

function cargar() {
  const raw = leer(KEY, null)
  if (raw && Array.isArray(raw.filas)) {
    const m = raw.mapa
    const mapa = m && m.cols > 0 && m.rows > 0 && Array.isArray(m.terreno) ? m : null
    return { filas: raw.filas, turno: Number(raw.turno) || 0, ronda: Number(raw.ronda) || 1, mapa }
  }
  return { filas: [], turno: 0, ronda: 1, mapa: null }
}

const num = (v, fb = 0) => {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? fb : n
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }

export default function CombatTracker({ onOpenStrips }) {
  const { supps } = useSupplements()
  const [{ filas, turno, ronda, mapa }, setEstado] = useState(cargar)
  const [encuentros, setEncuentros] = useState(() => {
    const e = leer(KEY_ENC, [])
    return Array.isArray(e) ? e : []
  })
  const [nombre, setNombre] = useState('')
  const [pvMax, setPvMax] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [bando, setBando] = useState('monstruo')
  const [busca, setBusca] = useState('')
  const [nombreEnc, setNombreEnc] = useState('')
  const [avisoMesa, setAvisoMesa] = useState('')
  const [avisoTiras, setAvisoTiras] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ filas, turno, ronda, mapa })) } catch {}
  }, [filas, turno, ronda, mapa])

  useEffect(() => {
    try { localStorage.setItem(KEY_ENC, JSON.stringify(encuentros)) } catch {}
  }, [encuentros])

  const monstruos = useMemo(() => getMonsters(supps), [supps])
  const resultados = useMemo(() => {
    const q = norm(busca).trim()
    if (!q) return []
    return monstruos.filter((m) => norm(m.nombre).includes(q)).slice(0, 8)
  }, [busca, monstruos])

  const set = (patch) => setEstado((s) => ({ ...s, ...patch }))
  const retratos = useMemo(() => {
    if (!mapa) return {}
    const info = Object.fromEntries(leerFichasMesa().map((f) => [f.nombre, { imagen: f.imagen, clase: f.clase, linaje: f.linaje }]))
    return retratosDeFichas(filas.map((f) => ({ nombre: f.nombre, bando: f.bando === 'pj' ? 'pj' : 'monstruo' })), info, { tiras: retratosDeTiras(), urlBase: import.meta.env.BASE_URL })
  }, [mapa, filas])
  const upd = (id, patch) => set({ filas: filas.map((f) => (f.id === id ? { ...f, ...patch } : f)) })

  const crear = (base, n, extra) => {
    const cant = Math.max(1, Math.min(20, num(n, 1)))
    return Array.from({ length: cant }, (_, i) => ({
      id: newId(),
      nombre: cant > 1 ? `${base} ${i + 1}` : base,
      bando: 'monstruo',
      ini: d20(),
      pv: 0,
      pvMax: 0,
      ca: 0,
      ...extra,
    }))
  }

  const agregar = (e) => {
    e.preventDefault()
    const base = nombre.trim()
    if (!base) return
    const max = Math.max(0, num(pvMax, 0))
    const nuevas = crear(base, cantidad, { bando, ini: bando === 'monstruo' ? d20() : 0, pv: max, pvMax: max })
    set({ filas: [...filas, ...nuevas] })
    setNombre('')
  }

  const agregarDelBestiario = (m) => {
    const pg = typeof m.pg === 'number' ? m.pg : 0
    const ca = typeof m.ca === 'number' ? m.ca : 0
    set({ filas: [...filas, ...crear(m.nombre, cantidad, { pv: pg, pvMax: pg, ca, monsterId: m.id })] })
    setBusca('')
  }

  const traerJugadores = () => {
    const jugadores = leerJugadoresMesa()
    if (!jugadores.length) {
      setAvisoMesa('No encontré jugadores guardados. Abrí primero el Lobby (inicio) para que cargue la mesa.')
      return
    }
    const existentes = new Set(filas.map((f) => f.nombre))
    const nuevos = jugadores.filter((j) => !existentes.has(j.nombre))
    set({ filas: [...filas, ...nuevos.map((j) => ({ id: newId(), bando: 'pj', ini: 0, ...j }))] })
    setAvisoMesa(nuevos.length ? `Se agregaron ${nuevos.length} jugador${nuevos.length === 1 ? '' : 'es'} de la mesa. Cargá su iniciativa.` : 'Los jugadores de la mesa ya estaban en el combate.')
  }

  // Manda combatientes a la pestaña Tiras con su PG actual (los monstruos usan sus datos del Bestiario).
  const enviarATiras = (lista) => {
    if (!lista.length) return
    const bestiario = [...loadHomebrew().monsters, ...monstruos]
    appendStrips(lista.map((f) => stripFromCombatRow(f, bestiario)))
    setAvisoTiras(lista.length)
  }

  const ordenar = () => set({ filas: [...filas].sort((a, b) => b.ini - a.ini), turno: 0 })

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
    setEstado({ filas: [], turno: 0, ronda: 1, mapa: null })
  }

  const guardarEncuentro = (e) => {
    e.preventDefault()
    const n = nombreEnc.trim()
    if (!n || !filas.length) return
    const combatientes = filas.map(({ nombre: nm, bando: b, pvMax: m, ca, monsterId }) => ({ nombre: nm, bando: b, pvMax: m, ca: ca || 0, monsterId }))
    setEncuentros((prev) => [...prev.filter((x) => x.nombre !== n), { id: newId(), nombre: n, combatientes }])
    setNombreEnc('')
  }

  const cargarEncuentro = (enc, reemplazar) => {
    const nuevas = enc.combatientes.map((c) => ({
      id: newId(),
      nombre: c.nombre,
      bando: c.bando,
      ini: c.bando === 'monstruo' ? d20() : 0,
      pv: c.pvMax,
      pvMax: c.pvMax,
      ca: c.ca || 0,
      monsterId: c.monsterId,
    }))
    if (reemplazar) setEstado({ filas: nuevas, turno: 0, ronda: 1 })
    else set({ filas: [...filas, ...nuevas] })
  }

  const borrarEncuentro = (id) => setEncuentros((prev) => prev.filter((x) => x.id !== id))

  return (
    <div className="panel">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: 0 }}>Combate — Ronda {ronda}</h2>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn ghost sm" onClick={traerJugadores}>Traer jugadores de la mesa</button>
          <button type="button" className="btn ghost sm" onClick={() => enviarATiras(filas.filter((f) => f.bando !== 'pj'))} disabled={!filas.some((f) => f.bando !== 'pj')} title="Crea una tira imprimible por cada monstruo, con su PG actual">Enviar monstruos a Tiras</button>
          <button type="button" className="btn ghost sm" onClick={ordenar} disabled={!filas.length}>Ordenar por iniciativa</button>
          <button type="button" className="btn" onClick={siguiente} disabled={!filas.length}>Siguiente turno ▶</button>
          <button type="button" className="btn ghost sm" onClick={reiniciar} disabled={!filas.length && ronda === 1}>Vaciar</button>
        </div>
      </div>

      {mapa && (
        <div style={{ marginBottom: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <b>Mapa por zonas</b>
            <button type="button" className="btn ghost sm" onClick={() => set({ mapa: null })}>Quitar mapa</button>
          </div>
          <MapaVivo retratos={retratos} mapa={mapa} filas={filas} turnoId={filas[turno]?.id} onMover={(id, x, y) => upd(id, { pos: { x, y } })} />
        </div>
      )}

      {avisoMesa && <p className="hint" role="status">{avisoMesa}</p>}
      {avisoTiras > 0 && (
        <p className="hint" role="status">
          Se {avisoTiras === 1 ? 'agregó 1 tira' : `agregaron ${avisoTiras} tiras`} a la pestaña Tiras.{' '}
          {onOpenStrips && <button type="button" className="btn ghost sm" onClick={onOpenStrips}>Ir a Tiras</button>}
        </p>
      )}

      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...inp, flex: '2 1 200px' }} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar en el Bestiario (p. ej. Goblin)" aria-label="Buscar monstruo en el Bestiario" />
          <input style={{ ...inp, flex: '0 1 70px' }} type="number" min="1" max="20" value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-label="Cantidad" title="Cantidad" />
        </div>
        {resultados.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            {resultados.map((m) => (
              <button key={m.id} type="button" className="btn ghost sm" onClick={() => agregarDelBestiario(m)} title={`Agregar ${num(cantidad, 1)} × ${m.nombre}`}>
                + {m.nombre} <small>(CA {m.ca} · PG {m.pg})</small>
              </button>
            ))}
          </div>
        )}
        {busca.trim() && !resultados.length && <p className="hint">Sin resultados en el Bestiario.</p>}
      </div>

      <form onSubmit={agregar} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <input style={{ ...inp, flex: '2 1 160px' }} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="O agregá a mano (jugador, PNJ…)" aria-label="Nombre" />
        <input style={{ ...inp, flex: '0 1 80px' }} type="number" min="0" value={pvMax} onChange={(e) => setPvMax(e.target.value)} placeholder="PV" aria-label="Puntos de vida máximos" />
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
              <label style={{ fontSize: '.8rem', color: 'var(--muted)' }}>
                CA <input style={{ ...inp, width: 46, textAlign: 'center' }} type="number" value={f.ca || 0} onChange={(e) => upd(f.id, { ca: num(e.target.value) })} aria-label={`CA de ${f.nombre}`} />
              </label>
              <button type="button" className="btn ghost sm" onClick={() => upd(f.id, { pv: f.pv - 1 })} aria-label={`Restar 1 PV a ${f.nombre}`}>−</button>
              <span style={{ minWidth: 64, textAlign: 'center' }}>
                <input style={{ ...inp, width: 48, textAlign: 'center' }} type="number" value={f.pv} onChange={(e) => upd(f.id, { pv: num(e.target.value) })} aria-label={`PV actuales de ${f.nombre}`} />
                {f.pvMax > 0 && <small> /{f.pvMax}</small>}
              </span>
              <button type="button" className="btn ghost sm" onClick={() => upd(f.id, { pv: f.pv + 1 })} aria-label={`Sumar 1 PV a ${f.nombre}`}>+</button>
              <button type="button" className="btn ghost sm" onClick={() => enviarATiras([f])} aria-label={`Enviar ${f.nombre} a Tiras`} title="Enviar a Tiras (con el PG actual)">🖨</button>
              <button type="button" className="btn ghost sm" onClick={() => quitar(f.id)} aria-label={`Quitar a ${f.nombre}`}>✕</button>
            </div>
          )
        })}
      </div>

      <h3 style={{ marginTop: 22 }}>Encuentros preparados</h3>
      <form onSubmit={guardarEncuentro} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <input style={{ ...inp, flex: '2 1 200px' }} value={nombreEnc} onChange={(e) => setNombreEnc(e.target.value)} placeholder="Nombre del encuentro (p. ej. Emboscada en el puente)" aria-label="Nombre del encuentro" />
        <button type="submit" className="btn ghost sm" disabled={!filas.length || !nombreEnc.trim()}>Guardar el combate actual</button>
      </form>
      {!encuentros.length && <p className="hint">Armá un combate arriba y guardalo para reusarlo en la mesa. Al cargarlo, los PV se restauran y los monstruos vuelven a tirar iniciativa.</p>}
      <div style={{ display: 'grid', gap: 6 }}>
        {encuentros.map((enc) => (
          <div key={enc.id} className="row" style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <span>{enc.nombre} <small className="hint">({enc.combatientes.length} combatientes)</small></span>
            <span className="row" style={{ gap: 6 }}>
              <button type="button" className="btn ghost sm" onClick={() => cargarEncuentro(enc, true)}>Cargar</button>
              <button type="button" className="btn ghost sm" onClick={() => cargarEncuentro(enc, false)}>Sumar al combate</button>
              <button type="button" className="btn ghost sm" onClick={() => borrarEncuentro(enc.id)} aria-label={`Borrar encuentro ${enc.nombre}`}>✕</button>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
