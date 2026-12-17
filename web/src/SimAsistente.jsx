import { resumenSimulacion } from './simResumen'

export const PASOS_ASISTENTE = [
  ['grupo', '1. Grupo'],
  ['encuentro', '2. Escenas'],
  ['reglas', '3. Reglas'],
  ['resumen', '4. Simular'],
]

// Barra de pasos del asistente: sustituye a las pestañas de la izquierda. El mapa cuenta como parte del paso 2.
export function PasosAsistente({ paso, setPaso, hechos = {} }) {
  const actual = paso === 'mapa' ? 'encuentro' : paso
  const i = PASOS_ASISTENTE.findIndex(([k]) => k === actual)
  return (
    <nav aria-label="Pasos para preparar la simulación" className="sim-pasos">
      <ol style={{ display: 'flex', gap: 6, listStyle: 'none', margin: 0, padding: 0, flexWrap: 'wrap' }}>
        {PASOS_ASISTENTE.map(([k, nombre], j) => (
          <li key={k} style={{ flex: '1 1 90px' }}>
            <button type="button" className={`sim-paso${k === actual ? ' activo' : ''}`} aria-current={k === actual ? 'step' : undefined} onClick={() => setPaso(k)}>
              {nombre}{hechos[k] ? ' ✓' : ''}
            </button>
          </li>
        ))}
      </ol>
      <div className="row" style={{ gap: 8, justifyContent: 'space-between', margin: '8px 0 0' }}>
        <button type="button" className="btn ghost sm" onClick={() => setPaso(PASOS_ASISTENTE[Math.max(0, i - 1)][0])} disabled={i <= 0}>← Atrás</button>
        <button type="button" className="btn sm" onClick={() => setPaso(PASOS_ASISTENTE[Math.min(PASOS_ASISTENTE.length - 1, i + 1)][0])} disabled={i >= PASOS_ASISTENTE.length - 1}>Siguiente →</button>
      </div>
    </nav>
  )
}

// Último paso: qué se va a simular, con enlaces para corregir cada cosa, y el botón de simular.
export function ResumenSimulacion({ datos, irA, simular, deshabilitado }) {
  const { filas, listo } = resumenSimulacion(datos)
  return (
    <div>
      <h3>Resumen antes de simular</h3>
      <dl className="sim-resumen" style={{ margin: 0, display: 'grid', gap: 6 }}>
        {filas.map((f, k) => (
          <div key={k} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
            <dt style={{ fontWeight: 700, color: f.falta ? '#ff8a80' : undefined }}>{f.titulo}{f.falta ? ' — falta' : ''}</dt>
            <dd style={{ margin: 0 }}>{f.texto} {f.paso && <button type="button" className="btn ghost sm" onClick={() => irA(f.paso)}>Cambiar</button>}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">Para encadenar escenas (sesión con descansos, y con cuántos PG o conjuros gastados descansan) usá la pestaña «Sesión» de la derecha.</p>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        <button type="button" className="btn" onClick={simular} disabled={!listo || deshabilitado}>Simular combate ⚔</button>
        {!listo && <span className="hint" style={{ margin: 0 }}>Completá lo que falta para poder simular.</span>}
      </div>
    </div>
  )
}
