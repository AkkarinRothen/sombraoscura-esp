import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { getMonsters, useSupplements } from './supplements'
import SupplementToggle from './SupplementToggle'
import { loadHomebrew, onHomebrewChange } from './homebrew'
import { IconD20, IconPrint } from './Icons'
import { addToDeck, clearDeck, loadDeck, mergeIntoDeck, onDeckChange, saveDeck, setDeckQty, updateDeckMeta } from './monsterCards'
import MonsterCardsModal from './MonsterCardsModal'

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
  const { supps } = useSupplements()
  const monstersOfficial = useMemo(() => getMonsters(supps), [supps])
  const [searchParams, setSearchParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [rango, setRango] = useState('todos')
  const [al, setAl] = useState('todos')
  const [fuente, setFuente] = useState('todos')
  const [orden, setOrden] = useState('nombre')
  const [soloPropios, setSoloPropios] = useState(false)
  const [hbMonsters, setHbMonsters] = useState(() => loadHomebrew().monsters)
  const [deck, setDeck] = useState(loadDeck)
  const [cardsOpen, setCardsOpen] = useState(() => searchParams.get('cards') === '1')
  const [destacado, setDestacado] = useState(null)
  const pickRef = useRef(null)

  useEffect(() => onHomebrewChange(() => setHbMonsters(loadHomebrew().monsters)), [])
  useEffect(() => onDeckChange(() => setDeck(loadDeck())), [])
  useEffect(() => {
    if (!supps.cs1 && fuente === 'cs1') setFuente('todos')
    if (!supps.cs2 && fuente === 'cs2') setFuente('todos')
    if (!supps.cs3 && fuente === 'cs3') setFuente('todos')
  }, [supps.cs1, supps.cs2, supps.cs3, fuente])

  useEffect(() => {
    if (searchParams.get('cards') === '1') {
      setCardsOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('cards')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const deckQtyById = useMemo(() => {
    const map = new Map()
    for (const entry of deck) map.set(entry.id, entry.qty)
    return map
  }, [deck])
  const totalCards = useMemo(() => deck.reduce((acc, x) => acc + x.qty, 0), [deck])

  const todosMonstruos = useMemo(
    () => [...hbMonsters, ...monstersOfficial].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [hbMonsters, monstersOfficial]
  )

  const lista = useMemo(() => {
    const nq = norm(q)
    const f = todosMonstruos.filter((m) => {
      if (soloPropios && !m.homebrew) return false
      if (fuente === 'core' && (m.source === 'cs1' || m.source === 'cs2' || m.source === 'cs3' || m.homebrew)) return false
      if (fuente === 'cs1' && m.source !== 'cs1') return false
      if (fuente === 'cs2' && m.source !== 'cs2') return false
      if (fuente === 'cs3' && m.source !== 'cs3') return false
      if (!enRango(m.nv, rango)) return false
      if (al !== 'todos' && m.al !== al) return false
      if (!nq) return true
      return norm(`${m.nombre} ${m.desc} ${m.stats} ${(m.rasgos || []).join(' ')}`).includes(nq)
    })
    if (orden === 'nivel') {
      return [...f].sort((a, b) => (a.nv === '*' ? 99 : a.nv) - (b.nv === '*' ? 99 : b.nv) || a.nombre.localeCompare(b.nombre, 'es'))
    }
    return f
  }, [q, rango, al, fuente, orden, soloPropios, todosMonstruos])

  const aleatorio = () => {
    if (!lista.length) return
    const pick = lista[Math.floor(Math.random() * lista.length)]
    setDestacado(pick)
    requestAnimationFrame(() => pickRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  return (
    <section className="lib bestiary">
      <div className="page-head-row">
        <h1 className="ctitle">Bestiario</h1>
        <SupplementToggle compact />
      </div>
      <p className="hint">
        {todosMonstruos.length} criaturas
        {supps.cs1 || supps.cs2 || supps.cs3
          ? ` (Manual${supps.cs1 ? ' + CS1' : ''}${supps.cs2 ? ' + CS2' : ''}${supps.cs3 ? ' + CS3' : ''}${hbMonsters.length ? ` + ${hbMonsters.length} propias` : ''})`
          : ` de «Sombraoscura 0.6b»${hbMonsters.length ? ` (+ ${hbMonsters.length} propias)` : ''}`}.
      </p>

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
        <button
          type="button"
          className={`btn${totalCards ? '' : ' ghost'}`}
          onClick={() => setCardsOpen(true)}
        >
          <IconPrint size={15} /> Tarjetas{totalCards ? ` (${totalCards})` : ''}
        </button>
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
        {(supps.cs1 || supps.cs2 || supps.cs3) && (
          <div className="seg">
            {[
              ['todos', 'Todos'],
              ['core', 'Core'],
              ...(supps.cs1 ? [['cs1', 'CS1']] : []),
              ...(supps.cs2 ? [['cs2', 'CS2']] : []),
              ...(supps.cs3 ? [['cs3', 'CS3']] : []),
            ].map(([k, n]) => (
              <button key={k} className={fuente === k ? 'on' : ''} onClick={() => setFuente(k)}>{n}</button>
            ))}
          </div>
        )}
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
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className={`btn sm${deckQtyById.get(destacado.id) ? '' : ' ghost'}`}
                onClick={() => setDeck(addToDeck(destacado.id, 1))}
              >
                {deckQtyById.get(destacado.id) ? `✓ ×${deckQtyById.get(destacado.id)}` : '+ Carta'}
              </button>
              <button className="btn ghost sm" onClick={() => setDestacado(null)}>✕</button>
            </div>
          </div>
          <MonBody m={destacado} />
        </div>
      )}

      <p className="hint">{lista.length} criaturas · Tocá <b>+ Carta</b> para armar hojas imprimibles</p>
      <div className="spell-grid">
        {lista.map((m) => {
          const qty = deckQtyById.get(m.id) || 0
          return (
            <details key={m.id} className={`spell mon${qty ? ' in-deck' : ''}`}>
              <summary className="mon-sum">
                <span className="mon-sum-main">
                  <b>{m.nombre}</b>{' '}
                  {m.source === 'cs1' && <span className="tag cs1">CS1</span>}
                  {m.source === 'cs2' && <span className="tag cs2">CS2</span>}
                  {m.source === 'cs3' && <span className="tag cs3">CS3</span>}
                  {m.homebrew && <span className="tag hb-tag">★ Propio</span>}
                  <span className="tag">NV {m.nv}</span>
                  <span className="tag mon-al">{AL_LABEL[m.al] || m.al}</span>
                  <span className="hint"> · CA {m.ca} · PG {m.pg}</span>
                </span>
                <button
                  type="button"
                  className={`mc-add-btn${qty ? ' on' : ''}`}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDeck(addToDeck(m.id, 1))
                  }}
                  title={qty ? `Sumar otra copia de ${m.nombre} al mazo` : `Agregar ${m.nombre} al mazo imprimible`}
                >
                  {qty ? `✓ ×${qty}` : '+ Carta'}
                </button>
              </summary>
              <MonBody m={m} />
            </details>
          )
        })}
        {!lista.length && <p className="hint">Sin resultados.</p>}
      </div>

      {totalCards > 0 && !cardsOpen &&
        createPortal(
          <div className="mc-dock noprint" role="region" aria-label="Mazo de tarjetas de monstruos">
            <div className="mc-dock-info">
              <b>{totalCards} {totalCards === 1 ? 'tarjeta' : 'tarjetas'}</b>
              <span>{deck.length} {deck.length === 1 ? 'monstruo' : 'monstruos'}</span>
            </div>
            <div className="mc-dock-actions">
              <button type="button" className="btn sm" onClick={() => setCardsOpen(true)}>
                <IconPrint size={14} /> Vista previa / Imprimir
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setDeck(clearDeck())}
                aria-label="Vaciar mazo de tarjetas"
              >
                ✕
              </button>
            </div>
          </div>,
          document.body
        )}

      <MonsterCardsModal
        open={cardsOpen}
        onClose={() => setCardsOpen(false)}
        deck={deck}
        allMonsters={todosMonstruos}
        onChangeQty={(id, qty) => setDeck(setDeckQty(id, qty))}
        onUpdateMeta={(id, patch) => setDeck(updateDeckMeta(id, patch))}
        onReplaceDeck={(items) => setDeck(saveDeck(items))}
        onMergeDeck={(items) => setDeck(mergeIntoDeck(items))}
        onClear={() => setDeck(clearDeck())}
      />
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
