import { TACTICAS, tacticaAutomatica } from './combatTactics'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }

// Táctica de cada tipo de monstruo: automática según cantidad y tipo, y editable.
export function TacticasMonstruos({ grupo, usar, setUsar, tacticas, setTacticas }) {
  const total = grupo.reduce((a, x) => a + x.cantidad, 0)
  return (
    <div style={{ marginTop: 10 }}>
      <label className="row" style={{ gap: 6, alignItems: 'center' }}>
        <input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} /> Tácticas de monstruos por tipo y cantidad
      </label>
      {usar && grupo.length > 0 && (
        <div style={{ display: 'grid', gap: 6, marginTop: 6 }}>
          {grupo.map((x) => {
            const auto = tacticaAutomatica(x.monstruo, x.cantidad, total, grupo.length > 1)
            return (
              <div key={x.monstruo.id} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <b>{x.cantidad}× {x.monstruo.nombre}</b>
                <select style={inp} aria-label={`Táctica de ${x.monstruo.nombre}`} value={tacticas[x.monstruo.id] || ''} onChange={(e) => setTacticas({ ...tacticas, [x.monstruo.id]: e.target.value })}>
                  <option value="">Automática: {TACTICAS[auto.clave].nombre}</option>
                  {Object.entries(TACTICAS).map(([k, t]) => <option key={k} value={k}>{t.nombre}</option>)}
                </select>
                <span className="hint" style={{ margin: 0 }}>{auto.motivo}</span>
              </div>
            )
          })}
          <p className="hint" style={{ margin: 0 }}>Criterio nuestro (ni las Reglas ni el Bestiario describen comportamiento): hordas de 4 o más y bestias rodean, lanzadores y jefes (NV 6+ acompañados) esperan atrás y enfocan al lanzador, el resto enfoca al más herido. «Espera atrás» solo cuenta con mapa.</p>
        </div>
      )}
    </div>
  )
}

export function EstrategiaPj({ estrategia, setEstrategia }) {
  return (
    <>
      <label>Curar <select style={inp} value={estrategia.curar} onChange={(e) => setEstrategia({ ...estrategia, curar: e.target.value })}>
        <option value="pronto">pronto (aliados al 75%)</option>
        <option value="normal">a la mitad (50%)</option>
        <option value="tarde">solo a los caídos</option>
      </select></label>
      <label>Conjuros de daño <select style={inp} value={estrategia.conjuros} onChange={(e) => setEstrategia({ ...estrategia, conjuros: e.target.value })}>
        <option value="siempre">usarlos siempre</option>
        <option value="jefe">guardarlos para el jefe</option>
      </select></label>
    </>
  )
}
