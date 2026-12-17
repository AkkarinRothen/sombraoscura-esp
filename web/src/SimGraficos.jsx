// Gráficos del simulador en SVG/CSS simples (sin librerías): semáforo de dificultad, barras de resultado,
// histograma de rondas, mapa de calor del daño y columnas para comparar políticas de descanso.
import { useState } from 'react'
import { ETIQUETA_DIFICULTAD, NIVELES_DIFICULTAD } from './combatSim'

const COLOR = { facil: '#4caf7a', justo: '#d9b44a', duro: '#e08a3c', mortal: '#d9534f' }
const EXPLICA = {
  facil: 'El grupo casi siempre gana y rara vez pierde a alguien (victoria ≥ 95% y muertes ≤ 5%).',
  justo: 'Desafío medio: se gana casi siempre, pero algún PJ puede caer (victoria ≥ 85% y muertes ≤ 30%).',
  duro: 'Se puede perder: el grupo gana más de la mitad de las veces (victoria ≥ 55%), con bajas probables.',
  mortal: 'El grupo pierde la mayoría de las veces (victoria < 55%). Conviene huir o negociar.',
}
const pct = (x) => `${Math.round(x * 100)}%`

export function TarjetaDificultad({ res }) {
  const dif = res.dificultad
  return (
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', border: `1px solid ${COLOR[dif]}`, borderRadius: 10, padding: '10px 14px', background: 'rgba(255,255,255,.03)', margin: '6px 0' }}>
      <div role="img" aria-label={`Dificultad ${ETIQUETA_DIFICULTAD[dif]}`} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {NIVELES_DIFICULTAD.map((n) => (
          <span key={n} title={ETIQUETA_DIFICULTAD[n]} style={{ width: n === dif ? 30 : 16, height: n === dif ? 30 : 16, borderRadius: '50%', background: COLOR[n], opacity: n === dif ? 1 : 0.28, boxShadow: n === dif ? `0 0 12px ${COLOR[n]}` : 'none', transition: 'all .3s' }} />
        ))}
      </div>
      <div style={{ flex: '1 1 240px' }}>
        <div style={{ fontFamily: 'UnifrakturCook, serif', fontSize: 26, color: COLOR[dif], lineHeight: 1.1 }}>{ETIQUETA_DIFICULTAD[dif]}</div>
        <div style={{ fontSize: 14 }}>{EXPLICA[dif]}</div>
        <div className="hint" style={{ margin: 0 }}>Victoria {pct(res.victoria)} · alguna muerte {pct(res.probMuerte)}. Umbrales de este simulador, no una regla del juego.</div>
      </div>
    </div>
  )
}

function Barra({ etiqueta, valor, color, texto }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr 46px', gap: 8, alignItems: 'center', fontSize: 13, margin: '3px 0' }}>
      <span>{etiqueta}</span>
      <div style={{ height: 12, background: 'rgba(255,255,255,.08)', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${Math.max(0, Math.min(1, valor)) * 100}%`, height: '100%', background: color, transition: 'width .5s' }} />
      </div>
      <b style={{ textAlign: 'right' }}>{texto ?? pct(valor)}</b>
    </div>
  )
}

export function BarrasResultado({ res, moral, moralModo = 'huir' }) {
  return (
    <div role="group" aria-label="Probabilidades del combate">
      <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden', margin: '4px 0 8px' }} role="img" aria-label={`Victoria ${pct(res.victoria)}, derrota ${pct(res.derrota)}, sin resolver ${pct(res.tablas)}`}>
        <div style={{ width: pct(res.victoria), background: '#4caf7a' }} title={`Victoria ${pct(res.victoria)}`} />
        <div style={{ width: pct(res.derrota), background: '#d9534f' }} title={`Derrota total ${pct(res.derrota)}`} />
        <div style={{ width: pct(res.tablas), background: '#888' }} title={`Sin resolver ${pct(res.tablas)}`} />
      </div>
      <Barra etiqueta="Victoria del grupo" valor={res.victoria} color="#4caf7a" />
      <Barra etiqueta="Derrota total" valor={res.derrota} color="#d9534f" />
      <Barra etiqueta="Algún PJ cae a 0 PG" valor={res.probCaida} color="#e08a3c" />
      <Barra etiqueta="Alguna muerte" valor={res.probMuerte} color="#a63c3c" />
      {moral && <Barra etiqueta={moralModo === 'rendirse' ? 'Los monstruos se rinden' : 'Los monstruos huyen'} valor={moralModo === 'rendirse' ? (res.rendicionMonstruos || 0) : res.huidaMonstruos} color="#6b8fd9" />}
    </div>
  )
}

export function HistogramaRondas({ hist, prom }) {
  if (!hist || !hist.some((v) => v > 0)) return null
  const W = 560
  const H = 150
  const M = { l: 30, r: 8, t: 10, b: 24 }
  const ultimo = hist.reduce((a, v, i) => (v > 0 ? i : a), 1)
  const n = Math.max(3, ultimo)
  const max = Math.max(...hist.slice(0, n + 1))
  const total = hist.reduce((a, b) => a + b, 0)
  const bw = (W - M.l - M.r) / (n + 1)
  return (
    <figure style={{ margin: '8px 0' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Histograma de la duración en rondas; media ${prom.toFixed(1)}`} style={{ width: '100%', maxWidth: W, height: 'auto' }}>
        {Array.from({ length: n + 1 }, (_, r) => {
          const v = hist[r] || 0
          const h = max ? (v / max) * (H - M.t - M.b) : 0
          const x = M.l + r * bw
          return (
            <g key={r}>
              <rect x={x + 2} y={H - M.b - h} width={Math.max(2, bw - 4)} height={h} rx="2" fill="#c9a24a" opacity="0.85"><title>{`${r}${r === 20 ? '+' : ''} ronda(s): ${Math.round((v / total) * 100)}% de los combates`}</title></rect>
              <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted, #999)">{r}{r === 20 ? '+' : ''}</text>
            </g>
          )
        })}
        <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="var(--line)" />
        <line x1={M.l + (prom + 0.5) * bw} x2={M.l + (prom + 0.5) * bw} y1={M.t} y2={H - M.b} stroke="#4a7fd9" strokeDasharray="4 3" strokeWidth="2" />
        <text x={M.l - 4} y={M.t + 8} textAnchor="end" fontSize="10" fill="var(--muted, #999)">{Math.round((max / total) * 100)}%</text>
      </svg>
      <figcaption className="hint" style={{ margin: 0 }}>Cuántos combates duran cada cantidad de rondas (la línea azul es la media: {prom.toFixed(1)}).</figcaption>
    </figure>
  )
}

// Daño recibido por zona (media por combate). Solo con mapa.
export function MapaCalor({ mapa, calor }) {
  const [capa, setCapa] = useState('pj')
  if (!mapa || !calor || !Object.keys(calor).length) return null
  const i = capa === 'pj' ? 0 : 1
  const vals = Object.values(calor).map((v) => v[i])
  const max = Math.max(0.0001, ...vals)
  const C = 46
  const color = capa === 'pj' ? '217,83,79' : '74,127,217'
  return (
    <figure style={{ margin: '8px 0' }}>
      <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
        <b>Dónde se recibe el daño</b>
        <div className="seg">
          <button type="button" className={capa === 'pj' ? 'on' : ''} onClick={() => setCapa('pj')}>Daño a los PJ</button>
          <button type="button" className={capa === 'mon' ? 'on' : ''} onClick={() => setCapa('mon')}>Daño a los monstruos</button>
        </div>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <svg width={mapa.cols * C} height={mapa.rows * C} role="img" aria-label="Mapa de calor del daño recibido por zona" style={{ border: '1px solid var(--line)', borderRadius: 6, background: '#111' }}>
          {mapa.terreno.map((fila, y) => fila.map((t, x) => {
            const v = calor[`${x},${y}`]?.[i] || 0
            return (
              <g key={`${x},${y}`}>
                <rect x={x * C} y={y * C} width={C} height={C} fill={t === 'm' ? '#3a3a3f' : `rgba(${color},${(v / max) * 0.9})`} stroke="var(--line)" strokeWidth="0.5"><title>{`Zona ${x + 1},${y + 1}: ${v.toFixed(1)} de daño por combate`}</title></rect>
                {v >= max * 0.15 && t !== 'm' && <text x={x * C + C / 2} y={y * C + C / 2 + 4} textAnchor="middle" fontSize="12" fill="#fff" fontWeight="700">{v.toFixed(1)}</text>}
              </g>
            )
          }))}
        </svg>
      </div>
      <figcaption className="hint" style={{ margin: 0 }}>Daño medio por combate que cae en cada zona: cuanto más intenso el color, más daño. Útil para ver dónde está el frente y si las coberturas ayudan.</figcaption>
    </figure>
  )
}

function Columnas({ titulo, datos, max, fmt, color }) {
  const tope = max || Math.max(0.0001, ...datos.map((d) => d.v))
  return (
    <div style={{ flex: '1 1 160px', minWidth: 150 }}>
      <div style={{ fontSize: 13, marginBottom: 4 }}><b>{titulo}</b></div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 96 }}>
        {datos.map((d) => (
          <div key={d.clave} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', height: '100%' }} title={`${d.nombre}: ${fmt(d.v)}`}>
            <span style={{ fontSize: 11, fontWeight: 700 }}>{fmt(d.v)}</span>
            <div style={{ width: '100%', maxWidth: 40, height: `${Math.max(2, (d.v / tope) * 70)}px`, background: d.mejor ? '#4caf7a' : color, borderRadius: '4px 4px 0 0', transition: 'height .5s' }} />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {datos.map((d) => <span key={d.clave} style={{ flex: 1, fontSize: 10, textAlign: 'center', lineHeight: 1.1, color: 'var(--muted)' }}>{d.corto}</span>)}
      </div>
    </div>
  )
}

const CORTO = { sin: 'Sin descanso', auto: 'Si hace falta', siempre: 'Tras cada uno', plan: 'Tu plan' }

// Comparación gráfica de políticas de descanso (salida de compararSesion).
export function ColumnasSesion({ politicas, encuentros }) {
  const mk = (f) => {
    const datos = politicas.map((p) => ({ clave: p.clave, nombre: p.nombre, corto: CORTO[p.clave] || p.nombre, v: f(p.resumen) }))
    const mejor = Math.max(...datos.map((d) => d.v))
    return { datos, mejor }
  }
  const a = mk((r) => r.completas)
  const b = mk((r) => r.superadosProm)
  const c = mk((r) => r.horasProm)
  const d = mk((r) => r.recursos.antorchas)
  const marca = (m, mayorEsMejor = true) => m.datos.map((x) => ({ ...x, mejor: mayorEsMejor && x.v === m.mejor && m.mejor > 0 }))
  return (
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', margin: '8px 0' }} role="group" aria-label="Comparación gráfica de políticas de descanso">
      <Columnas titulo="Superan la sesión" datos={marca(a)} max={1} fmt={pct} color="#6b8fd9" />
      <Columnas titulo={`Encuentros superados (de ${encuentros})`} datos={marca(b)} max={encuentros} fmt={(v) => v.toFixed(1)} color="#6b8fd9" />
      <Columnas titulo="Tiempo de juego (h)" datos={marca(c, false)} fmt={(v) => (v >= 48 ? `${(v / 24).toFixed(1)} d` : `${v.toFixed(0)} h`)} color="#a78bd9" />
      <Columnas titulo="Antorchas" datos={marca(d, false)} fmt={(v) => v.toFixed(1)} color="#d9b44a" />
    </div>
  )
}
