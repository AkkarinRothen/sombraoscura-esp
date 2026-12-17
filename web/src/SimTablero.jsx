// Tablero de recursos y línea de tiempo de una sesión de muestra: antorcha que se consume, casillas de conjuros,
// pociones y raciones que se tachan, y el estado del grupo tras cada encuentro y descanso.
import { useEffect, useState } from 'react'
import { MINUTOS_ANTORCHA } from './combatSim'
import { MapaAnimado } from './CombatMap'

const pct = (x) => `${Math.round(x * 100)}%`
const ratioGrupo = (paso) => {
  const t = paso.pjs.reduce((a, p) => a + p.pgMax, 0) || 1
  return paso.pjs.reduce((a, p) => a + (p.muerto ? 0 : p.pg), 0) / t
}

function Antorcha({ restante, gastadas }) {
  const f = Math.max(0, Math.min(1, restante / MINUTOS_ANTORCHA))
  const alto = 70
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      <svg width="46" height="96" viewBox="0 0 46 96" role="img" aria-label={`Antorcha: quedan ${restante.toFixed(0)} de ${MINUTOS_ANTORCHA} minutos`}>
        <rect x="19" y={22 + (1 - f) * alto} width="8" height={Math.max(2, f * alto)} rx="2" fill="#8b5a2b" style={{ transition: 'all .6s' }} />
        {restante > 0 && <path d={`M23 ${4 + (1 - f) * alto} C14 ${14 + (1 - f) * alto} 16 ${20 + (1 - f) * alto} 23 ${22 + (1 - f) * alto} C30 ${20 + (1 - f) * alto} 32 ${14 + (1 - f) * alto} 23 ${4 + (1 - f) * alto}Z`} fill="#ffb347" stroke="#ff8a00" style={{ transition: 'all .6s' }} />}
        <rect x="15" y="90" width="16" height="4" rx="2" fill="#555" />
      </svg>
      <div style={{ fontSize: 13 }}>
        <div><b>{restante.toFixed(0)} min</b> en la antorcha actual</div>
        <div className="hint" style={{ margin: 0 }}>{gastadas} antorcha{gastadas === 1 ? '' : 's'} gastada{gastadas === 1 ? '' : 's'} (incluye 3 por fogata)</div>
      </div>
    </div>
  )
}

const Casilla = ({ tachada, titulo }) => (
  <span title={titulo} style={{ display: 'inline-flex', width: 16, height: 16, border: '1.5px solid var(--text)', borderRadius: 3, alignItems: 'center', justifyContent: 'center', fontSize: 12, lineHeight: 1, margin: '0 2px', color: tachada ? '#ff8a80' : 'transparent', opacity: tachada ? 0.9 : 0.6 }}>✕</span>
)

export default function SesionMuestra({ pasos, nombres, mapas = [], retratos = {}, autoInicio = false }) {
  const primerCombate = pasos.findIndex((p) => p.tipo === 'combate' && p.registro)
  const [k, setK] = useState(autoInicio && primerCombate >= 0 ? primerCombate : 0)
  const [juega, setJuega] = useState(false)
  const [enMapa, setEnMapa] = useState(autoInicio && primerCombate >= 0) // reproducir la campaña entera: cada combate animado y luego el siguiente
  const ultimo = pasos.length - 1
  useEffect(() => {
    if (!juega || enMapa) return undefined
    const t = setInterval(() => setK((v) => (v >= ultimo ? v : v + 1)), 1300)
    return () => clearInterval(t)
  }, [juega, enMapa, ultimo])
  // En el modo «campaña en el mapa» los pasos sin combate (salida, descanso) avanzan solos; los combates avanzan al terminar su animación.
  useEffect(() => {
    if (!enMapa) return undefined
    const p = pasos[Math.min(k, ultimo)]
    if (p.tipo === 'combate' && p.registro) return undefined
    if (k >= ultimo) { const f = setTimeout(() => setEnMapa(false), 0); return () => clearTimeout(f) }
    const t = setTimeout(() => setK((v) => v + 1), 1600)
    return () => clearTimeout(t)
  }, [enMapa, k, ultimo, pasos])
  const siguiente = () => { if (k >= ultimo) setEnMapa(false); else setK((v) => v + 1) }
  const empezarEnMapa = () => { setJuega(false); setK(pasos.findIndex((p) => p.tipo === 'combate' && p.registro) || 0); setEnMapa(true) }
  const corriendo = juega && k < ultimo
  const paso = pasos[Math.min(k, ultimo)]
  const colorNodo = (p) => (p.tipo === 'descanso' ? '#d9b44a' : p.tipo === 'inicio' ? '#6b8fd9' : p.ganador === 'pj' ? '#4caf7a' : '#d9534f')
  return (
    <div style={{ margin: '10px 0' }}>
      <h4 style={{ margin: '8px 0' }}>Una sesión de muestra, paso a paso</h4>
      <div role="list" aria-label="Línea de tiempo de la sesión" style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 6 }}>
        {pasos.map((p, i) => {
          const r = ratioGrupo(p)
          const sel = i === k
          return (
            <button
              type="button"
              role="listitem"
              key={i}
              onClick={() => { setJuega(false); setK(i) }}
              title={p.nombre}
              style={{ flex: '0 0 auto', width: 96, textAlign: 'center', background: sel ? 'rgba(201,162,74,.18)' : 'transparent', border: `1px solid ${sel ? 'var(--accent)' : 'var(--line)'}`, borderRadius: 8, padding: '6px 4px', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
            >
              <div style={{ width: 26, height: 26, borderRadius: '50%', background: colorNodo(p), margin: '0 auto 4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{p.tipo === 'descanso' ? '🔥' : p.tipo === 'inicio' ? '⚑' : p.ganador === 'pj' ? '⚔' : '☠'}</div>
              <div style={{ fontSize: 11, lineHeight: 1.15, height: 26, overflow: 'hidden' }}>{p.tipo === 'combate' ? `${p.e + 1}. ${nombres[p.e] || ''}` : p.nombre}</div>
              <div style={{ height: 5, background: 'rgba(255,255,255,.12)', borderRadius: 3, margin: '4px 6px 0', overflow: 'hidden' }}><div style={{ width: pct(r), height: '100%', background: r > 0.5 ? '#4caf7a' : r > 0.25 ? '#d9b44a' : '#d9534f' }} /></div>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>{pct(r)} PG</div>
            </button>
          )
        })}
      </div>
      <div className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap', margin: '6px 0' }}>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setK(Math.max(0, k - 1)) }} aria-label="Paso anterior">◀</button>
        <button type="button" className="btn sm" onClick={() => { if (k >= ultimo) setK(0); setJuega(!juega) }}>{corriendo ? '⏸ Pausa' : '▶ Reproducir'}</button>
        <button type="button" className="btn ghost sm" onClick={() => { setJuega(false); setK(Math.min(ultimo, k + 1)) }} aria-label="Paso siguiente">▶</button>
        {pasos.some((p) => p.tipo === 'combate' && p.registro) && <button type="button" className="btn ghost sm" onClick={() => (enMapa ? setEnMapa(false) : empezarEnMapa())}>{enMapa ? '⏹ Parar la campaña' : '🗺 Reproducir la campaña en el mapa'}</button>}
        <span style={{ fontSize: 14 }}><b>{paso.nombre}</b>{paso.tipo === 'combate' ? ` — ${paso.ganador === 'pj' ? 'el grupo gana' : 'el grupo cae'} en ${paso.rondas} ronda(s)` : ''} · {paso.horas.toFixed(1)} h de juego{paso.oro > 0 ? ` · tesoro: ${Math.round(paso.oro)} mo${paso.hallado ? ` (+${Math.round(paso.hallado)})` : ''}${paso.magicos ? `, ${paso.magicos} mágico(s)` : ''}` : ''}</span>
      </div>
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start', border: '1px solid var(--line)', borderRadius: 10, padding: 10, background: 'rgba(255,255,255,.03)' }}>
        <div style={{ flex: '0 0 auto' }}>
          <Antorcha restante={paso.antorchaRestante} gastadas={paso.antorchasGastadas} />
          <div style={{ marginTop: 10, fontSize: 13 }}>
            <b>Raciones comidas</b>
            <div style={{ marginTop: 4 }}>{paso.raciones > 0 ? Array.from({ length: Math.min(40, paso.raciones) }, (_, i) => <Casilla key={i} tachada titulo="Ración comida en un descanso" />) : <span className="hint">ninguna todavía</span>}</div>
          </div>
        </div>
        <div style={{ flex: '1 1 320px', minWidth: 260, display: 'grid', gap: 6 }}>
          {paso.pjs.map((p) => {
            const r = p.pgMax ? Math.max(0, p.pg) / p.pgMax : 0
            const usadas = p.pocionesIni - p.pociones
            return (
              <div key={p.nombre} style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 8, alignItems: 'center', fontSize: 13, opacity: p.muerto ? 0.45 : 1 }}>
                <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.muerto ? '☠ ' : ''}{p.nombre}</b>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ flex: 1, height: 9, background: 'rgba(255,255,255,.1)', borderRadius: 5, overflow: 'hidden' }}><div style={{ width: pct(r), height: '100%', background: r > 0.5 ? '#4caf7a' : r > 0.25 ? '#d9b44a' : '#d9534f', transition: 'width .5s' }} /></div>
                    <span style={{ minWidth: 54, textAlign: 'right' }}>{p.muerto ? 'muerto' : `${p.pg}/${p.pgMax}`}</span>
                  </div>
                  {(p.conjuros.length > 0 || p.pocionesIni > 0) && (
                    <div style={{ marginTop: 2 }}>
                      {p.conjuros.map((c, i) => <Casilla key={i} tachada={c.gastado} titulo={`${c.nombre}${c.gastado ? ' (perdido hasta descansar)' : ''}`} />)}
                      {p.pocionesIni > 0 && <span style={{ marginLeft: 8 }}>{Array.from({ length: p.pocionesIni }, (_, i) => <span key={i} title="Poción de curación" style={{ opacity: i < usadas ? 0.25 : 1, textDecoration: i < usadas ? 'line-through' : 'none' }}>🧪</span>)}</span>}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {paso.tipo === 'combate' && paso.registro && (
        <div style={{ marginTop: 12 }}>
          <h4 style={{ margin: '4px 0' }}>{paso.e + 1}. {nombres[paso.e] || 'Encuentro'} {paso.conMapa ? '— en su mapa' : '— sin mapa (rango melee)'}</h4>
          <p className="hint" style={{ margin: '2px 0 6px' }}>Entran con {pct(ratioGrupo(pasos[Math.max(0, k - 1)]))} de PG{k > 0 && pasos[k - 1].tipo === 'descanso' ? ' (tras descansar)' : ''}. Abajo, el estado tras el combate.</p>
          <MapaAnimado key={`${k}-${enMapa}`} mapa={mapas[paso.e] || null} fichas={paso.fichas} registro={paso.registro} retratos={retratos} autoPlay={enMapa} onFin={enMapa ? siguiente : undefined} />
        </div>
      )}
      <p className="hint">Es una sola tirada al azar (con semilla): las casillas tachadas son conjuros perdidos hasta descansar y las pociones bebidas. Las pociones y la munición no se recuperan al descansar.</p>
    </div>
  )
}
