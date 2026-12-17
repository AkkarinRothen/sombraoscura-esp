import { useState } from 'react'
import { MapaAnimado } from './CombatMap'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }
const quien = (l) => (l.ganador === 'pj' ? 'ganan los PJ' : l.ganador === 'retirada' ? 'el grupo se retira' : l.ganador === 'monstruo' ? 'ganan los monstruos' : 'sin resolver')

// Dos corridas del mismo grupo lado a lado: otra tirada del mismo encuentro, o el mismo grupo contra otro encuentro guardado.
export default function SimComparar({ lineaA, escenarios, generar, retratos }) {
  const [modo, setModo] = useState('semilla')
  const [b, setB] = useState(null)
  const [nonce, setNonce] = useState(0)
  const comparar = () => { setB(generar(modo === 'semilla' ? { otraSemilla: true } : { escenarioId: modo })); setNonce((n) => n + 1) }
  const dibujar = (l, id, titulo) => (
    <div style={{ minWidth: 0 }}>
      <h4 style={{ margin: '4px 0' }}>{titulo}: {quien(l)} en {l.rondas} ronda(s)</h4>
      {l.mapaUsado && <MapaAnimado key={`${id}-${nonce}`} mapa={l.mapaUsado.mapa} fichas={l.mapaUsado.fichas} registro={l.registro} retratos={retratos} autoPlay={nonce > 0} etiqueta={titulo} titulo={`combate-${id}`} />}
    </div>
  )
  return (
    <details className="sim-comparar" style={{ margin: '8px 0' }}>
      <summary>Comparar con otra corrida (lado a lado)</summary>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '6px 0' }}>
        <label>Comparar con <select aria-label="Corrida B" style={inp} value={modo} onChange={(e) => setModo(e.target.value)}>
          <option value="semilla">otra tirada del mismo encuentro</option>
          {escenarios.map((e) => <option key={e.id} value={e.id}>el encuentro guardado «{e.nombre}»</option>)}
        </select></label>
        <button type="button" className="btn sm" onClick={comparar}>{b ? '↻ Volver a comparar' : 'Comparar'}</button>
        {b && <button type="button" className="btn ghost sm" onClick={() => setNonce((n) => n + 1)}>▶ Reproducir las dos desde el inicio</button>}
        {b && <button type="button" className="btn ghost sm" onClick={() => setB(null)}>Cerrar</button>}
      </div>
      {!b && <p className="hint">Útil para ver cuánto cambia el resultado entre dos tiradas, o cómo le va al mismo grupo contra dos encuentros distintos. Cada animación tiene sus propios controles.</p>}
      {b && (
        <div className="sim-comparar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
          {dibujar(lineaA, 'A', 'A (actual)')}
          {dibujar(b, 'B', 'B')}
        </div>
      )}
    </details>
  )
}
