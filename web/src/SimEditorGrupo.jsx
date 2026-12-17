import { useState } from 'react'
import { sugerencias } from './listaMonstruos'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }
const MAX = 30

// Selector con búsqueda: escribís y tocás el monstruo del Bestiario. Sirve para agregar o para cambiar uno.
function Buscador({ bestiario, alElegir, etiqueta, placeholder, autoFoco = false }) {
  const [q, setQ] = useState('')
  const op = q.trim().length >= 2 ? sugerencias(q, bestiario, 6, true) : []
  return (
    <div style={{ position: 'relative', display: 'inline-block', minWidth: 200 }}>
      <input aria-label={etiqueta} autoFocus={autoFoco} style={{ ...inp, width: '100%' }} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && op[0]) { e.preventDefault(); alElegir(op[0]); setQ('') } else if (e.key === 'Escape') setQ('') }} />
      {op.length > 0 && (
        <ul role="listbox" aria-label="Monstruos del Bestiario" style={{ position: 'absolute', zIndex: 20, left: 0, top: '100%', margin: '2px 0 0', padding: 4, listStyle: 'none', background: 'var(--panel, var(--bg))', border: '1px solid var(--line)', borderRadius: 6, minWidth: 240, boxShadow: '0 6px 18px rgba(0,0,0,.5)' }}>
          {op.map((m) => (
            <li key={m.id} role="option" aria-selected="false">
              <button type="button" onClick={() => { alElegir(m); setQ('') }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px', minHeight: 40, background: 'transparent', color: 'var(--text)', border: 0, borderRadius: 4, font: 'inherit', cursor: 'pointer' }}>
                {m.nombre} <span className="hint" style={{ margin: 0 }}>NV {m.nv} · PG {m.pg} · CA {m.ca}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Edita un grupo [{ monstruo, cantidad }]: cantidad con −/+ o escrita, cambiar por otro monstruo, quitar y agregar.
export default function EditorGrupo({ grupo, bestiario, onChange, vacio = 'Todavía no hay monstruos.' }) {
  const [cambiando, setCambiando] = useState(null)
  const fijar = (lista) => onChange(lista.filter((x) => x.cantidad > 0))
  const cant = (i, n) => fijar(grupo.map((x, k) => (k === i ? { ...x, cantidad: Math.min(MAX, n) } : x)))
  const sumar = (m) => {
    const i = grupo.findIndex((x) => x.monstruo.id === m.id)
    fijar(i < 0 ? [...grupo, { monstruo: m, cantidad: 1 }] : grupo.map((x, k) => (k === i ? { ...x, cantidad: Math.min(MAX, x.cantidad + 1) } : x)))
  }
  const cambiar = (i, m) => {
    const otro = grupo.findIndex((x, k) => k !== i && x.monstruo.id === m.id)
    const cantidad = grupo[i].cantidad
    if (otro >= 0) fijar(grupo.filter((_, k) => k !== i).map((x, k) => (x.monstruo.id === m.id ? { ...x, cantidad: Math.min(MAX, x.cantidad + cantidad) } : x)))
    else fijar(grupo.map((x, k) => (k === i ? { ...x, monstruo: m } : x)))
    setCambiando(null)
  }
  return (
    <div style={{ display: 'grid', gap: 4 }}>
      {!grupo.length && <p className="hint" style={{ margin: 0 }}>{vacio}</p>}
      {grupo.map((x, i) => (
        <div key={x.monstruo.id} className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn ghost sm" onClick={() => cant(i, x.cantidad - 1)} aria-label={`Menos ${x.monstruo.nombre}`}>−</button>
          <input type="number" min="1" max={MAX} aria-label={`Cantidad de ${x.monstruo.nombre}`} style={{ ...inp, width: 56 }} value={x.cantidad} onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) cant(i, n) }} />
          <button type="button" className="btn ghost sm" onClick={() => cant(i, x.cantidad + 1)} aria-label={`Más ${x.monstruo.nombre}`}>+</button>
          <span>{x.monstruo.nombre}</span>
          {cambiando === i
            ? <><Buscador bestiario={bestiario} autoFoco etiqueta={`Cambiar ${x.monstruo.nombre} por`} placeholder="Cambiar por… (escribí el nombre)" alElegir={(m) => cambiar(i, m)} /><button type="button" className="btn ghost sm" onClick={() => setCambiando(null)}>Cancelar</button></>
            : <button type="button" className="btn ghost sm" onClick={() => setCambiando(i)} aria-label={`Cambiar ${x.monstruo.nombre} por otro monstruo`}>Cambiar</button>}
          <button type="button" className="btn ghost sm" onClick={() => fijar(grupo.filter((_, k) => k !== i))} aria-label={`Quitar ${x.monstruo.nombre}`}>✕ Quitar</button>
        </div>
      ))}
      <div className="row" style={{ gap: 6, alignItems: 'center' }}>
        <Buscador bestiario={bestiario} etiqueta="Agregar monstruo" placeholder="+ Agregar monstruo… (escribí el nombre)" alElegir={sumar} />
      </div>
    </div>
  )
}
