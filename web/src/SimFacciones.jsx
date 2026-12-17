import { useId } from 'react'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }
const POR_DEFECTO = 'Monstruos'

// Facciones, enemistades entre monstruos y refuerzos por ronda. Todo es criterio nuestro: el Bestiario no define aliados ni enemigos.
// facciones = { asignacion: { [idMonstruo]: nombre }, enemistades: [[A, B]] }; refuerzos = { [idMonstruo]: ronda }.
export default function SimFacciones({ grupo, facciones, refuerzos, onFacciones, onRefuerzos }) {
  const idLista = useId()
  const asign = facciones.asignacion || {}
  const enem = facciones.enemistades || []
  const aliadas = facciones.aliadasPj || []
  const facDe = (id) => asign[id] || POR_DEFECTO
  const nombres = [...new Set([POR_DEFECTO, ...grupo.map((x) => facDe(x.monstruo.id)), ...enem.flat()])]
  const fijarFac = (id, v) => {
    const a = { ...asign }
    const t = v.trim()
    if (!t || t === POR_DEFECTO) delete a[id]; else a[id] = t
    onFacciones({ ...facciones, asignacion: a })
  }
  const fijarEnem = (lista) => onFacciones({ ...facciones, enemistades: lista })
  const hayDos = nombres.length >= 2
  const ronda = (id) => Math.max(1, Math.floor(Number(refuerzos[id]) || 1))
  const fijarRonda = (id, v) => {
    const r = { ...refuerzos }
    const n = Math.max(1, Math.min(20, parseInt(v, 10) || 1))
    if (n <= 1) delete r[id]; else r[id] = n
    onRefuerzos(r)
  }
  const escalonar = () => {
    const r = {}
    grupo.forEach((x, i) => { if (i > 0) r[x.monstruo.id] = 1 + i * 2 })
    onRefuerzos(r)
  }
  return (
    <details style={{ marginTop: 8 }}>
      <summary>Facciones, enemistades y refuerzos{enem.length || aliadas.length || Object.keys(refuerzos).length ? ` (${aliadas.length ? `${aliadas.length} aliada${aliadas.length === 1 ? '' : 's'} de los PJ, ` : ''}${enem.length} enemistad${enem.length === 1 ? '' : 'es'}, ${Object.keys(refuerzos).length} refuerzo${Object.keys(refuerzos).length === 1 ? '' : 's'})` : ''}</summary>
      <p className="hint">Criterio nuestro (el Bestiario no define aliados): por defecto todos los monstruos son una misma facción y atacan solo a los PJ. Poné a cada tipo en una facción y marcá qué facciones se odian: se atacarán entre sí y también a los PJ (ej.: unas hadas que odian a los goblins y a los humanos). Sus conjuros de daño, aliento y chillido también alcanzan a los monstruos de la facción enemiga. Los refuerzos entran en la ronda que elijas (1 = desde el inicio); hasta entonces no actúan ni pueden ser atacados.</p>
      {!grupo.length && <p className="hint">Agregá monstruos al encuentro para configurarlos.</p>}
      <datalist id={idLista}>{nombres.map((n) => <option key={n} value={n} />)}</datalist>
      <div style={{ display: 'grid', gap: 6 }}>
        {grupo.map((x) => (
          <div key={x.monstruo.id} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <b style={{ minWidth: 120 }}>{x.cantidad}× {x.monstruo.nombre}</b>
            <label>facción <input list={idLista} aria-label={`Facción de ${x.monstruo.nombre}`} style={{ ...inp, width: 150 }} value={asign[x.monstruo.id] || ''} placeholder={POR_DEFECTO} onChange={(e) => fijarFac(x.monstruo.id, e.target.value)} /></label>
            <label>entra en la ronda <input type="number" min="1" max="20" aria-label={`Ronda de llegada de ${x.monstruo.nombre}`} style={{ ...inp, width: 64 }} value={ronda(x.monstruo.id)} onChange={(e) => fijarRonda(x.monstruo.id, e.target.value)} /></label>
          </div>
        ))}
      </div>
      {grupo.length > 1 && <div className="row" style={{ gap: 8, marginTop: 6 }}><button type="button" className="btn ghost sm" onClick={escalonar} title="El primer tipo entra al inicio, el segundo en la ronda 3, el tercero en la 5…">Escalonar: un tipo nuevo cada 2 rondas</button>{Object.keys(refuerzos).length > 0 && <button type="button" className="btn ghost sm" onClick={() => onRefuerzos({})}>Todos desde el inicio</button>}</div>}
      <h4 style={{ margin: '10px 0 4px' }}>Los jugadores como una facción</h4>
      <p className="hint" style={{ margin: '0 0 4px' }}>Criterio nuestro: los PJ son la facción «Jugadores». Marcá las facciones de monstruos que pelean de su lado: no los atacan, los ayudan, y los monstruos que no son aliados los atacan a ellos también. El combate termina cuando caen todos los monstruos que no son aliados.</p>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        {nombres.map((n) => (
          <label key={n} className="row" style={{ gap: 4 }}>
            <input type="checkbox" checked={aliadas.includes(n)} onChange={(e) => onFacciones({ ...facciones, aliadasPj: e.target.checked ? [...aliadas, n] : aliadas.filter((x) => x !== n) })} /> {n}: aliada de los PJ
          </label>
        ))}
      </div>
      <h4 style={{ margin: '10px 0 4px' }}>Enemistades entre facciones</h4>
      {enem.map(([a, b], i) => (
        <div key={`${a}-${b}-${i}`} className="row" style={{ gap: 6, alignItems: 'center', marginBottom: 4 }}>
          <span><b>{a}</b> ⚔ <b>{b}</b></span>
          <button type="button" className="btn ghost sm" onClick={() => fijarEnem(enem.filter((_, k) => k !== i))} aria-label={`Quitar la enemistad entre ${a} y ${b}`}>✕</button>
        </div>
      ))}
      {!enem.length && <p className="hint" style={{ margin: 0 }}>Ninguna: todos los monstruos son aliados.</p>}
      <NuevaEnemistad nombres={nombres} existentes={enem} onAgregar={(p) => fijarEnem([...enem, p])} habilitado={hayDos} />
    </details>
  )
}

function NuevaEnemistad({ nombres, existentes, onAgregar, habilitado }) {
  const id = useId()
  const agregar = (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const a = f.get('a')
    const b = f.get('b')
    if (!a || !b || a === b) return
    if (existentes.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return
    onAgregar([a, b])
  }
  return (
    <form onSubmit={agregar} className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
      <select name="a" aria-label="Primera facción" style={inp} defaultValue={nombres[0]}>{nombres.map((n) => <option key={n}>{n}</option>)}</select>
      <span id={id}>⚔ es enemiga de</span>
      <select name="b" aria-label="Segunda facción" aria-describedby={id} style={inp} defaultValue={nombres[1] || nombres[0]}>{nombres.map((n) => <option key={n}>{n}</option>)}</select>
      <button type="submit" className="btn ghost sm" disabled={!habilitado}>Agregar enemistad</button>
      {!habilitado && <span className="hint" style={{ margin: 0 }}>Primero poné a algún tipo en otra facción.</span>}
    </form>
  )
}
