// Gráfico de línea de tiempo: PG del grupo y de los monstruos por ronda (media de todas las simulaciones) y antorcha.
import { MINUTOS_ANTORCHA, SEGUNDOS_POR_RONDA } from './combatSim'

const W = 560
const H = 220
const M = { l: 38, r: 12, t: 12, b: 28 }

export default function CombatChart({ serie, antorchaMin = MINUTOS_ANTORCHA }) {
  if (!serie || serie.length < 2) return <p className="hint">Combate demasiado corto para graficar.</p>
  const n = serie.length - 1
  const x = (i) => M.l + (i / n) * (W - M.l - M.r)
  const y = (v) => M.t + (1 - Math.max(0, Math.min(1, v))) * (H - M.t - M.b)
  const linea = (f) => serie.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(f(p, i)).toFixed(1)}`).join(' ')
  const antorcha = (i) => Math.max(0, antorchaMin - (i * SEGUNDOS_POR_RONDA) / 60) / MINUTOS_ANTORCHA
  const pasos = Math.min(n, 10)
  return (
    <figure style={{ margin: '8px 0' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="PG del grupo, de los monstruos y antorcha por ronda" style={{ width: '100%', maxWidth: W, height: 'auto' }}>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" />
            <text x={M.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted, #999)">{Math.round(v * 100)}%</text>
          </g>
        ))}
        {Array.from({ length: pasos + 1 }, (_, k) => Math.round((k / pasos) * n)).filter((v, k, a) => a.indexOf(v) === k).map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted, #999)">{i}</text>
        ))}
        <path d={linea((p, i) => antorcha(i))} fill="none" stroke="#d9b44a" strokeWidth="2" strokeDasharray="5 4" />
        <path d={linea((p) => p.mon)} fill="none" stroke="#d9534f" strokeWidth="2.5" />
        <path d={linea((p) => p.pj)} fill="none" stroke="#4a7fd9" strokeWidth="2.5" />
      </svg>
      <figcaption className="hint" style={{ margin: 0 }}>
        <span style={{ color: '#4a7fd9' }}>━</span> PG del grupo · <span style={{ color: '#d9534f' }}>━</span> PG de los monstruos · <span style={{ color: '#d9b44a' }}>╌</span> antorcha (empieza con {antorchaMin} de {MINUTOS_ANTORCHA} min). Eje: rondas (0 = inicio). Al final del combate típico: grupo {Math.round(serie[n].pj * 100)}%, monstruos {Math.round(serie[n].mon * 100)}%, antorcha {Math.max(0, antorchaMin - (n * SEGUNDOS_POR_RONDA) / 60).toFixed(1)} min.
      </figcaption>
    </figure>
  )
}
