import { useId, useState } from 'react'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '4px 6px', font: 'inherit', minWidth: 0 }

// Objetos que le das a un PJ solo para simular: pociones de curación (por nivel o con su dado) y equipo extra (por nombre, como en la ficha).
export default function SimObjetosPj({ nombre, extra, setExtra, objetosMagicos = [] }) {
  const id = useId()
  const [abierto, setAbierto] = useState(false)
  const e = extra || { pociones: [], equipo: '' }
  const cant = e.pociones.reduce((a, p) => a + (Number(p.cantidad) || 0), 0)
  const cambiar = (nuevo) => setExtra(nombre, nuevo)
  const fijarPocion = (i, campo, v) => cambiar({ ...e, pociones: e.pociones.map((p, k) => (k === i ? { ...p, [campo]: v } : p)) })
  return (
    <span style={{ display: 'inline-block' }}>
      <button type="button" className="btn ghost sm" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>🎒 Objetos{cant || e.equipo ? ` (${cant ? `${cant} poc.` : ''}${cant && e.equipo ? ' + ' : ''}${e.equipo ? 'equipo' : ''})` : ''}</button>
      {abierto && (
        <div style={{ border: '1px solid var(--line)', borderRadius: 8, padding: 8, margin: '4px 0', display: 'grid', gap: 6 }}>
          <b>Objetos de {nombre} para esta simulación</b>
          {e.pociones.map((p, i) => (
            <div key={i} className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span>Poción de curación</span>
              <label>dado <input placeholder="por nivel" style={{ ...inp, width: 84 }} aria-label={`Dado de la poción ${i + 1} de ${nombre}`} value={p.dado} onChange={(ev) => fijarPocion(i, 'dado', ev.target.value)} /></label>
              <label>cantidad <input type="number" min="0" max="10" style={{ ...inp, width: 60 }} aria-label={`Cantidad de la poción ${i + 1} de ${nombre}`} value={p.cantidad} onChange={(ev) => fijarPocion(i, 'cantidad', ev.target.value)} /></label>
              <button type="button" className="btn ghost sm" aria-label="Quitar la poción" onClick={() => cambiar({ ...e, pociones: e.pociones.filter((_, k) => k !== i) })}>✕</button>
            </div>
          ))}
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn ghost sm" onClick={() => cambiar({ ...e, pociones: [...e.pociones, { dado: '', cantidad: 1 }] })}>+ Poción de curación</button>
          </div>
          <label>Equipo extra (separado por comas; objetos mágicos del catálogo si «Usar objetos mágicos» está activo)
            <input list={id} style={{ ...inp, width: '100%' }} aria-label={`Equipo extra de ${nombre}`} placeholder="Escudo +1, Amuleto…" value={e.equipo} onChange={(ev) => cambiar({ ...e, equipo: ev.target.value })} />
          </label>
          <datalist id={id}>{objetosMagicos.slice(0, 200).map((o) => <option key={o.id} value={o.nombre} />)}</datalist>
          <p className="hint" style={{ margin: 0 }}>Poción de curación de la mesa: quien la bebe recupera PG según su nivel (NV 0–3: 1d6 · 4–6: 2d8 · 7–9: 3d10 · 10+: 4d12). Dejá el dado vacío para usar esa tabla, o escribí uno (ej. 2d6) para forzarlo. La bebe quien baja a un tercio de sus PG, o se la dan a un aliado caído. Vale solo para el simulador: no toca la ficha.</p>
        </div>
      )}
    </span>
  )
}
