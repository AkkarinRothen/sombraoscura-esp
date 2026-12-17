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

export const ESTRATEGIA_INICIAL = { curar: 'normal', conjuros: 'siempre', curaA: 'herido', orden: 'iniciativa', retirada: 0 }

// Tácticas del grupo (criterio nuestro: las Reglas no dicen cómo se reparten los PJ en un combate).
export function EstrategiaPj({ estrategia, setEstrategia }) {
  const cambiar = (k, v) => setEstrategia({ ...estrategia, [k]: v })
  return (
    <fieldset className="sim-tactgrupo" style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '6px 10px', margin: '8px 0', minWidth: 0, flex: '1 1 100%' }}>
      <legend>Tácticas del grupo</legend>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label>Se retira <select style={inp} value={String(estrategia.retirada ?? 0)} onChange={(e) => cambiar('retirada', Number(e.target.value))}>
          <option value="0">nunca (pelea hasta el final)</option>
          <option value="0.5">si al grupo le queda el 50 % de PG</option>
          <option value="0.33">si le queda el 33 %</option>
          <option value="0.25">si le queda el 25 %</option>
        </select></label>
        <label>Curar <select style={inp} value={estrategia.curar} onChange={(e) => cambiar('curar', e.target.value)}>
          <option value="pronto">pronto (aliados al 75%)</option>
          <option value="normal">a la mitad (50%)</option>
          <option value="tarde">solo a los caídos</option>
        </select></label>
        <label>Curar primero a <select style={inp} value={estrategia.curaA || 'herido'} onChange={(e) => cambiar('curaA', e.target.value)}>
          <option value="herido">el más herido</option>
          <option value="lanzadores">los lanzadores</option>
        </select></label>
        <label>Conjuros de daño <select style={inp} value={estrategia.conjuros} onChange={(e) => cambiar('conjuros', e.target.value)}>
          <option value="siempre">usarlos siempre</option>
          <option value="jefe">guardarlos para el jefe</option>
        </select></label>
        <label>Quién actúa primero <select style={inp} value={estrategia.orden || 'iniciativa'} onChange={(e) => cambiar('orden', e.target.value)}>
          <option value="iniciativa">según la iniciativa</option>
          <option value="lanzadores">los lanzadores</option>
          <option value="melee">los de cuerpo a cuerpo</option>
        </select></label>
      </div>
      <p className="hint" style={{ margin: '4px 0 0' }}>Criterio nuestro. «Quién actúa primero» reparte entre los PJ las mismas tiradas de iniciativa (no cambia cuándo actúan respecto de los monstruos). Al retirarse el combate termina sin vencedor y los caídos se llevan a cuestas (quedan con 1 PG); en una sesión, una retirada corta la aventura.</p>
    </fieldset>
  )
}

// Cuándo descansa el grupo con la política «cuando haga falta» de las sesiones (criterio nuestro: 60 % de PG o la mitad de los conjuros).
export function DescansoAuto({ valor, setValor }) {
  return (
    <span className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <label className="hint" style={{ margin: 0 }}>Descansan con menos de <input type="number" min="10" max="100" step="5" aria-label="Porcentaje de PG para descansar" style={{ ...inp, width: 64 }} value={valor.pg} onChange={(e) => setValor({ ...valor, pg: Number(e.target.value) })} /> % de PG</label>
      <label className="hint" style={{ margin: 0 }}>o con <input type="number" min="10" max="100" step="5" aria-label="Porcentaje de conjuros gastados para descansar" style={{ ...inp, width: 64 }} value={valor.conjuros} onChange={(e) => setValor({ ...valor, conjuros: Number(e.target.value) })} /> % de conjuros gastados</label>
    </span>
  )
}
