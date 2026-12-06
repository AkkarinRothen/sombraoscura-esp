import { useEffect, useMemo, useRef, useState } from 'react'
import monstersOfficial from './monsters.json'
import { loadHomebrew, onHomebrewChange } from './homebrew'
import { IconD20 } from './Icons'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const AL_LABEL = { L: 'Legal', N: 'Neutral', C: 'Caótico' }

const NIVEL_RANGOS = [
  ['todos', 'Todos'],
  ['0-1', 'NV 0–1'],
  ['2-3', 'NV 2–3'],
  ['4-6', 'NV 4–6'],
  ['7-9', 'NV 7–9'],
  ['10+', 'NV 10+'],
]

function enRango(nv, rango) {
  if (rango === 'todos') return true
  if (nv === '*') return rango === '10+'
  if (rango === '0-1') return nv <= 1
  if (rango === '2-3') return nv >= 2 && nv <= 3
  if (rango === '4-6') return nv >= 4 && nv <= 6
  if (rango === '7-9') return nv >= 7 && nv <= 9
  return nv >= 10
}

export default function Bestiary() {
  const [q, setQ] = useState('')
  const [rango, setRango] = useState('todos')
  const [al, setAl] = useState('todos')
  const [orden, setOrden] = useState('nombre')
  const [soloPropios, setSoloPropios] = useState(false)
  const [hbMonsters, setHbMonsters] = useState(() => loadHomebrew().monsters)
  const [destacado, setDestacado] = useState(null)
  const pickRef = useRef(null)

  useEffect(() => onHomebrewChange(() => setHbMonsters(loadHomebrew().monsters)), [])

  const todosMonstruos = useMemo(
    () => [...hbMonsters, ...monstersOfficial].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [hbMonsters]
  )

  const lista = useMemo(() => {
    const nq = norm(q)
    const f = todosMonstruos.filter((m) => {
      if (soloPropios && !m.homebrew) return false
      if (!enRango(m.nv, rango)) return false
      if (al !== 'todos' && m.al !== al) return false
      if (!nq) return true
      return norm(`${m.nombre} ${m.desc} ${m.stats} ${(m.rasgos || []).join(' ')}`).includes(nq)
    })
    if (orden === 'nivel') {
      return [...f].sort((a, b) => (a.nv === '*' ? 99 : a.nv) - (b.nv === '*' ? 99 : b.nv) || a.nombre.localeCompare(b.nombre, 'es'))
    }
    return f
  }, [q, rango, al, orden, soloPropios, todosMonstruos])

  const aleatorio = () => {
    if (!lista.length) return
    const pick = lista[Math.floor(Math.random() * lista.length)]
    setDestacado(pick)
    requestAnimationFrame(() => pickRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  return (
    <section className="lib bestiary">
      <h1 className="ctitle">Bestiario</h1>
      <p className="hint">{todosMonstruos.length} criaturas{hbMonsters.length ? ` (${monstersOfficial.length} del manual + ${hbMonsters.length} propias)` : ' de «Sombraoscura 0.6b»'}.</p>

      <div className="filters sticky-search">
        <input
          id="buscador-bestiario"
          name="buscador-bestiario"
          type="search"
          placeholder="Buscar monstruo, ataque o rasgo (ej. dragón, veneno, no muerto)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Buscar en el bestiario"
        />
        <button className="btn ghost" onClick={aleatorio} disabled={!lista.length}><IconD20 size={15} /> Aleatorio</button>
      </div>

      <div className="filters">
        <div className="seg">
          {NIVEL_RANGOS.map(([k, n]) => (
            <button key={k} className={rango === k ? 'on' : ''} onClick={() => setRango(k)}>{n}</button>
          ))}
        </div>
        <div className="seg">
          {[['todos', 'Todos'], ['L', 'Legal'], ['N', 'Neutral'], ['C', 'Caótico']].map(([k, n]) => (
            <button key={k} className={al === k ? 'on' : ''} onClick={() => setAl(k)}>{n}</button>
          ))}
        </div>
        <div className="seg">
          <button className={orden === 'nombre' ? 'on' : ''} onClick={() => setOrden('nombre')}>A–Z</button>
          <button className={orden === 'nivel' ? 'on' : ''} onClick={() => setOrden('nivel')}>Por NV</button>
        </div>
        {hbMonsters.length > 0 && (
          <button type="button" className={`btn ghost sm${soloPropios ? ' sel' : ''}`} onClick={() => setSoloPropios((v) => !v)}>
            ★ Propios ({hbMonsters.length})
          </button>
        )}
      </div>

      {destacado && (
        <div ref={pickRef} className="panel mon-pick">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>Encuentro al azar: {destacado.nombre}</h3>
            <button className="btn ghost" onClick={() => setDestacado(null)}>✕</button>
          </div>
          <MonBody m={destacado} />
        </div>
      )}

      <p className="hint">{lista.length} criaturas</p>
      <div className="spell-grid">
        {lista.map((m) => (
          <details key={m.id} className="spell mon">
            <summary>
              <b>{m.nombre}</b>{' '}
              {m.homebrew && <span className="tag hb-tag">★ Propio</span>}
              <span className="tag">NV {m.nv}</span>
              <span className="tag mon-al">{AL_LABEL[m.al] || m.al}</span>
              <span className="hint"> · CA {m.ca} · PG {m.pg}</span>
            </summary>
            <MonBody m={m} />
          </details>
        ))}
        {!lista.length && <p className="hint">Sin resultados.</p>}
      </div>
    </section>
  )
}

function MonBody({ m }) {
  return (
    <div className="mon-body">
      {m.desc && <p className="mon-desc">{m.desc}</p>}
      <p className="mon-stats">{m.stats}</p>
      {m.rasgos.map((r, i) => {
        const dot = r.indexOf('.')
        const hasTitle = dot > 0 && dot < 42
        return (
          <p key={i} className="mon-trait">
            {hasTitle ? <><b>{r.slice(0, dot + 1)}</b>{r.slice(dot + 1)}</> : r}
          </p>
        )
      })}
    </div>
  )
}
