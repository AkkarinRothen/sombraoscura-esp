import { ATRIBUTOS_EVENTO, EVENTOS_PLANTILLA, QUIEN_EVENTO } from './combatEventos'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '4px 6px', font: 'inherit', minWidth: 0 }

// Eventos y trampas que ocurren tras una escena (criterio nuestro): una tirada de característica y, si se falla, cuesta recursos.
export default function SimEventos({ eventos = [], onChange, etiqueta = '' }) {
  const poner = (i, cambio) => onChange(eventos.map((e, k) => (k === i ? { ...e, ...cambio } : e)))
  const n = (v) => Math.max(0, parseInt(v, 10) || 0)
  return (
    <details style={{ flexBasis: '100%' }} open={eventos.length > 0 ? undefined : false}>
      <summary>🎲 Eventos y trampas tras la escena{eventos.length ? ` (${eventos.length})` : ''}</summary>
      <p className="hint" style={{ margin: '4px 0' }}>Criterio nuestro: se resuelven al terminar el combate, antes del descanso. Cada uno pide una tirada d20 + modificador contra la CD; si se falla se pierde el daño, los conjuros y las pociones indicados (si se acierta, solo la mitad del daño cuando está en «mitad»). Los minutos y raciones se gastan siempre. Un PJ que llega a 0 PG muere (fuera del combate nadie lo estabiliza).</p>
      {eventos.map((e, i) => (
        <div key={i} className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center', border: '1px solid var(--line)', borderRadius: 8, padding: 6, marginBottom: 6 }}>
          <input aria-label={`Nombre del evento ${i + 1}${etiqueta}`} style={{ ...inp, width: 150 }} value={e.nombre || ''} placeholder="Nombre" onChange={(x) => poner(i, { nombre: x.target.value })} />
          <select aria-label="Tipo de evento" style={inp} value={e.tipo || 'trampa'} onChange={(x) => poner(i, { tipo: x.target.value })}><option value="trampa">trampa</option><option value="tirada">tirada de dificultad</option></select>
          <select aria-label="Quién tira" style={inp} value={e.quien || 'uno'} onChange={(x) => poner(i, { quien: x.target.value })}>{QUIEN_EVENTO.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
          <label>tirada de <select aria-label="Característica de la tirada" style={inp} value={e.atributo} onChange={(x) => poner(i, { atributo: x.target.value })}>{ATRIBUTOS_EVENTO.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label>CD <input aria-label="CD" type="number" min="1" max="30" style={{ ...inp, width: 56 }} value={e.cd} onChange={(x) => poner(i, { cd: Math.max(1, Math.min(30, parseInt(x.target.value, 10) || 12)) })} /></label>
          <label>daño al fallar <input aria-label="Daño al fallar" style={{ ...inp, width: 70 }} value={e.dano || ''} placeholder="2d6" onChange={(x) => poner(i, { dano: x.target.value })} /></label>
          <label>si acierta <select aria-label="Efecto si acierta" style={inp} value={e.exito || 'nada'} onChange={(x) => poner(i, { exito: x.target.value })}><option value="nada">sin daño</option><option value="mitad">mitad del daño</option></select></label>
          <label>conjuros perdidos <input aria-label="Conjuros perdidos" type="number" min="0" style={{ ...inp, width: 52 }} value={e.conjuros || 0} onChange={(x) => poner(i, { conjuros: n(x.target.value) })} /></label>
          <label>pociones <input aria-label="Pociones perdidas" type="number" min="0" style={{ ...inp, width: 52 }} value={e.pociones || 0} onChange={(x) => poner(i, { pociones: n(x.target.value) })} /></label>
          <label>minutos <input aria-label="Minutos" type="number" min="0" style={{ ...inp, width: 60 }} value={e.minutos || 0} onChange={(x) => poner(i, { minutos: n(x.target.value) })} /></label>
          <label>raciones c/PJ <input aria-label="Raciones por PJ" type="number" min="0" style={{ ...inp, width: 52 }} value={e.raciones || 0} onChange={(x) => poner(i, { raciones: n(x.target.value) })} /></label>
          <button type="button" className="btn ghost sm" onClick={() => onChange(eventos.filter((_, k) => k !== i))} aria-label={`Quitar el evento ${i + 1}`}>✕</button>
        </div>
      ))}
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <select aria-label="Agregar un evento de ejemplo" style={inp} value="" onChange={(x) => { if (x.target.value) onChange([...eventos, { ...EVENTOS_PLANTILLA[x.target.value] }]) }}>
          <option value="">+ Agregar un evento…</option>
          {Object.entries(EVENTOS_PLANTILLA).map(([k, v]) => <option key={k} value={k}>{v.nombre} ({v.tipo}, {v.atributo} CD {v.cd})</option>)}
        </select>
      </div>
    </details>
  )
}
