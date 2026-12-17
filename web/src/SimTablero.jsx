// Tablero de recursos y línea de tiempo de una sesión de muestra: antorcha que se consume, casillas de conjuros,
// pociones y raciones que se tachan, y el estado del grupo tras cada encuentro y descanso.
import { useEffect, useState } from 'react'
import { MINUTOS_ANTORCHA } from './combatSim'
import { MapaAnimado } from './CombatMap'
import { estresGrupo, pjsEnCuadro } from './combatDesgaste'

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


// Panel del grupo: desgaste («estrés»), recursos y estado de cada PJ en el momento que se está viendo; más la evolución del desgaste en toda la aventura.
function PanelDesgaste({ pasos, k, paso, pjs }) {
  const e = estresGrupo(pjs)
  const serie = pasos.map((p, i) => (i === k ? e.valor : estresGrupo(p.pjs).valor))
  const W = 260
  const H = 56
  const x = (i) => (pasos.length > 1 ? 6 + (i * (W - 12)) / (pasos.length - 1) : W / 2)
  const y = (v) => H - 6 - v * (H - 12)
  const pico = Math.max(...serie)
  return (
    <aside className="sim-escena-panel" aria-label="Desgaste y recursos del grupo" style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 10, background: 'rgba(255,255,255,.03)', display: 'grid', gap: 10 }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <b>Desgaste del grupo</b>
          <span style={{ color: e.nivel.color, fontWeight: 700 }}>{Math.round(e.valor * 100)}% · {e.nivel.etiqueta}</span>
        </div>
        <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(e.valor * 100)} aria-label="Desgaste del grupo" style={{ height: 10, background: 'rgba(255,255,255,.1)', borderRadius: 5, overflow: 'hidden', margin: '4px 0' }}>
          <div style={{ width: pct(e.valor), height: '100%', background: e.nivel.color, transition: 'width .4s' }} />
        </div>
        <div className="hint" style={{ margin: 0, fontSize: 12 }}>
          PG perdidos {pct(e.pgPerdido)}{e.conjuros.total > 0 ? ` · conjuros ${e.conjuros.gastados}/${e.conjuros.total}` : ''}{e.pociones.total > 0 ? ` · pociones ${e.pociones.usadas}/${e.pociones.total}` : ''}
        </div>
      </div>
      <div style={{ display: 'grid', gap: 6 }}>
        {pjs.map((p) => {
          const r = p.pgMax ? Math.max(0, p.pg) / p.pgMax : 0
          const usadas = (p.pocionesIni || 0) - p.pociones
          const m = p.municion || {}
          const mi = p.municionIni || {}
          return (
            <div key={p.nombre} style={{ fontSize: 13, opacity: p.muerto ? 0.45 : 1 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <b style={{ flex: '0 0 84px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={p.nombre}>{p.muerto ? '☠ ' : p.caido ? '⚠ ' : ''}{p.nombre}</b>
                <div style={{ flex: 1, height: 9, background: 'rgba(255,255,255,.1)', borderRadius: 5, overflow: 'hidden' }}><div style={{ width: pct(r), height: '100%', background: r > 0.5 ? '#4caf7a' : r > 0.25 ? '#d9b44a' : '#d9534f', transition: 'width .4s' }} /></div>
                <span style={{ minWidth: 46, textAlign: 'right' }}>{p.muerto ? 'muerto' : `${Math.max(0, p.pg)}/${p.pgMax}`}</span>
              </div>
              {(p.conjuros.length > 0 || (p.pocionesIni || 0) > 0 || mi.arco != null || mi.ballesta != null) && (
                <div style={{ marginTop: 2, paddingLeft: 92, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
                  {p.conjuros.map((c, i) => <Casilla key={i} tachada={c.gastado} titulo={`${c.nombre}${c.gastado ? ' (perdido hasta descansar)' : ''}`} />)}
                  {(p.pocionesIni || 0) > 0 && <span style={{ marginLeft: 6 }}>{Array.from({ length: p.pocionesIni }, (_, i) => <span key={i} title="Poción de curación" style={{ opacity: i < usadas ? 0.25 : 1, textDecoration: i < usadas ? 'line-through' : 'none' }}>🧪</span>)}</span>}
                  {mi.arco != null && <span style={{ marginLeft: 6 }} title="Flechas">🏹 {m.arco ?? mi.arco}/{mi.arco}</span>}
                  {mi.ballesta != null && <span style={{ marginLeft: 6 }} title="Virotes">🎯 {m.ballesta ?? mi.ballesta}/{mi.ballesta}</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Antorcha restante={paso.antorchaRestante} gastadas={paso.antorchasGastadas} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 13 }}>
        <span><b>Raciones comidas:</b> {paso.raciones > 0 ? paso.raciones : 'ninguna'}</span>
        <span><b>Tiempo:</b> {paso.horas.toFixed(1)} h</span>
        {paso.oro > 0 && <span><b>Tesoro:</b> {Math.round(paso.oro).toLocaleString('es')} mo{paso.magicos > 0 ? ` + ${paso.magicos} mágico${paso.magicos === 1 ? '' : 's'}` : ''}</span>}
      </div>
      {pasos.length > 2 && (
        <div>
          <b style={{ fontSize: 13 }}>Desgaste a lo largo de la aventura</b>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Desgaste por paso; pico ${Math.round(pico * 100)}%`} style={{ display: 'block', marginTop: 2 }}>
            <line x1="0" x2={W} y1={y(0.75)} y2={y(0.75)} stroke="#d9534f" strokeOpacity=".3" strokeDasharray="3 3" />
            <polyline points={serie.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" />
            {serie.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === k ? 5 : 3} fill={estresGrupo(pasos[i].pjs).nivel.color} stroke={i === k ? '#fff' : 'none'} strokeWidth="1.5"><title>{`${pasos[i].nombre}: ${Math.round(v * 100)}%`}</title></circle>)}
          </svg>
          <div className="hint" style={{ margin: 0, fontSize: 12 }}>Pico {Math.round(pico * 100)}%. Los descansos lo bajan. Medidor propio (criterio nuestro): PG perdidos 60 %, conjuros 25 %, pociones 15 %.</div>
        </div>
      )}
    </aside>
  )
}

export default function SesionMuestra({ pasos, nombres, mapas = [], retratos = {}, autoInicio = false }) {
  const primerCombate = pasos.findIndex((p) => p.tipo === 'combate' && p.registro)
  const [k, setK] = useState(autoInicio && primerCombate >= 0 ? primerCombate : 0)
  const [juega, setJuega] = useState(false)
  const [enMapa, setEnMapa] = useState(autoInicio && primerCombate >= 0)
  const [cuadro, setCuadro] = useState({ k: -1, idx: 0 }) // reproducir la campaña entera: cada combate animado y luego el siguiente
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
  const idxCuadro = cuadro.k === k ? cuadro.idx : 0
  const pjsVivos = paso.tipo === 'combate' && paso.registro ? pjsEnCuadro(paso, pasos[Math.max(0, k - 1)], idxCuadro) : paso.pjs
  const colorNodo = (p) => (p.tipo === 'evento' ? '#e0883a' : p.tipo === 'descanso' ? '#d9b44a' : p.tipo === 'recupera' ? '#7bc4c4' : p.tipo === 'inicio' ? '#6b8fd9' : p.ganador === 'pj' ? '#4caf7a' : '#d9534f')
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
              <div style={{ width: 26, height: 26, borderRadius: '50%', background: colorNodo(p), margin: '0 auto 4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{p.tipo === 'evento' ? '🎲' : p.tipo === 'descanso' ? '🔥' : p.tipo === 'recupera' ? '✨' : p.tipo === 'inicio' ? '⚑' : p.ganador === 'pj' ? '⚔' : p.ganador === 'retirada' ? '↩' : '☠'}</div>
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
        <span style={{ fontSize: 14 }}><b>{paso.nombre}</b>{paso.tipo === 'evento' ? ` — ${paso.resumen}` : ''}{paso.tipo === 'combate' ? ` — ${paso.ganador === 'pj' ? 'el grupo gana' : paso.ganador === 'retirada' ? 'el grupo se retira' : 'el grupo cae'} en ${paso.rondas} ronda(s)` : ''} · {paso.horas.toFixed(1)} h de juego{paso.oro > 0 ? ` · tesoro: ${Math.round(paso.oro)} mo${paso.hallado ? ` (+${Math.round(paso.hallado)})` : ''}${paso.magicos ? `, ${paso.magicos} mágico(s)` : ''}` : ''}</span>
      </div>
      <div className="sim-escena-wrap">
        <div className="sim-escena">
          <div className="sim-escena-mapa">
            {paso.tipo === 'combate' && paso.registro ? (
              <>
                <h4 style={{ margin: '4px 0' }}>{paso.e + 1}. {nombres[paso.e] || 'Encuentro'} {paso.conMapa ? '— en su mapa' : '— sin mapa (rango melee)'}</h4>
                <p className="hint" style={{ margin: '2px 0 6px' }}>Entran con {pct(ratioGrupo(pasos[Math.max(0, k - 1)]))} de PG{k > 0 && pasos[k - 1].tipo === 'descanso' ? ' (tras descansar)' : ''}. El panel del grupo se actualiza a medida que avanza la animación.</p>
                <MapaAnimado key={`${k}-${enMapa}`} mapa={mapas[paso.e] || null} fichas={paso.fichas} registro={paso.registro} retratos={retratos} autoPlay={enMapa} onFin={enMapa ? siguiente : undefined} onCuadro={(i) => setCuadro({ k, idx: i })} etiqueta={`Escena ${paso.e + 1}/${nombres.length || paso.e + 1}${nombres[paso.e] ? `: ${nombres[paso.e]}` : ''}`} />
              </>
            ) : (
              <div className="sim-vacio"><p><b>{paso.nombre}</b></p><p className="hint">{paso.tipo === 'descanso' ? 'El grupo descansa: recupera PG y conjuros, y gasta raciones y antorchas.' : paso.tipo === 'recupera' ? `${paso.nombre} entre escenas (criterio nuestro: no gasta tiempo, raciones ni antorchas).` : 'Estado del grupo al salir.'} Elegí un combate en la línea de tiempo para verlo en el mapa.</p></div>
            )}
          </div>
          <PanelDesgaste pasos={pasos} k={k} paso={paso} pjs={pjsVivos} />
        </div>
      </div>
      <p className="hint">Es una sola tirada al azar (con semilla): las casillas tachadas son conjuros perdidos hasta descansar y las pociones bebidas. Las pociones y la munición no se recuperan al descansar.</p>
    </div>
  )
}
