import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import data from './treasures.json'
import { cs1TesoroDiabolico } from './cs1Data'
import { cs2Djurum } from './cs2Data'
import { cs3Andrik } from './cs3Data'
import { getMagicItems, useSupplements } from './supplements'
import SupplementToggle from './SupplementToggle'
import { loadHomebrew, loadTableHomebrewMagic, mergeHomebrewMagic, onHomebrewChange } from './homebrew'
import { IconCoins, IconD20, IconPrint, IconSparkles } from './Icons'
import { addToTypedDeck, clearTypedDeck, loadTypedDeck, onTypedDeckChange, setTypedDeckQty } from './cardDeck'
import ItemCardsModal from './ItemCardsModal'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const d100 = () => 1 + Math.floor(Math.random() * 100)
const TIERS = ['0-3', '4-6', '7-9', '10+']

function buscarEnTabla(tier, roll) {
  return data.tablas[tier].find((r) => roll >= r.min && roll <= r.max) || data.tablas[tier][0]
}

export default function Treasures() {
  const { supps } = useSupplements()
  const officialMagic = useMemo(() => getMagicItems(supps), [supps])
  const [searchParams, setSearchParams] = useSearchParams()
  const [vista, setVista] = useState(() => (searchParams.get('vista') === 'magicos' || searchParams.get('cards') === '1' ? 'magicos' : 'botin'))
  const [tier, setTier] = useState('0-3')
  const [botin, setBotin] = useState([]) // [{ roll, fila }]
  const [diabRoll, setDiabRoll] = useState(null)
  const [banditRoll, setBanditRoll] = useState(null)
  const [loboRoll, setLoboRoll] = useState(null)
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [hbMagic, setHbMagic] = useState(() => mergeHomebrewMagic(loadHomebrew().magic, loadTableHomebrewMagic()))
  const [deck, setDeck] = useState(() => loadTypedDeck('magic'))
  const [cardsOpen, setCardsOpen] = useState(() => searchParams.get('cards') === '1')
  const [azarMag, setAzarMag] = useState(null)
  const botinRef = useRef(null)

  useEffect(() => onHomebrewChange(() => setHbMagic(mergeHomebrewMagic(loadHomebrew().magic, loadTableHomebrewMagic()))), [])
  useEffect(() => onTypedDeckChange('magic', () => setDeck(loadTypedDeck('magic'))), [])
  useEffect(() => {
    if (!supps.cs1 && filtro === 'cs1') setFiltro('todos')
    if (!supps.cs2 && filtro === 'cs2') setFiltro('todos')
    if (!supps.cs3 && filtro === 'cs3') setFiltro('todos')
  }, [supps.cs1, supps.cs2, supps.cs3, filtro])

  useEffect(() => {
    if (searchParams.get('vista') === 'magicos' || searchParams.get('cards') === '1') {
      setVista('magicos')
      if (searchParams.get('cards') === '1') setCardsOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('vista')
      next.delete('cards')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const qtyById = useMemo(() => new Map(deck.map((d) => [d.id, d.qty])), [deck])
  const totalCards = useMemo(() => deck.reduce((acc, d) => acc + d.qty, 0), [deck])

  const todosMagicos = useMemo(
    () => [...hbMagic, ...officialMagic].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [hbMagic, officialMagic]
  )

  const tirarBotin = (cant = 1) => {
    const res = []
    for (let i = 0; i < cant; i++) {
      const r = d100()
      res.push({ roll: r, fila: buscarEnTabla(tier, r) })
    }
    setBotin(res)
    requestAnimationFrame(() => botinRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  const magicos = useMemo(() => {
    const nq = norm(q)
    return todosMagicos.filter((m) => {
      const joined = (m.rasgos || []).join(' ')
      if (filtro === 'propios' && !m.homebrew) return false
      if (filtro === 'cs1' && m.source !== 'cs1') return false
      if (filtro === 'cs2' && m.source !== 'cs2') return false
      if (filtro === 'cs3' && m.source !== 'cs3') return false
      if (filtro === 'maldicion' && !/Maldición/i.test(joined)) return false
      if (filtro === 'personalidad' && !/Personalidad/i.test(joined)) return false
      if (filtro === 'equipo' && !/Bonificación/i.test(joined)) return false
      if (!nq) return true
      return norm(`${m.nombre} ${m.desc} ${joined}`).includes(nq)
    })
  }, [q, filtro, todosMagicos])

  const ultimoRoll = botin.length === 1 ? botin[0].roll : null

  return (
    <section className="lib">
      <div className="page-head-row">
        <h1 className="ctitle">Tesoros y Objetos Mágicos</h1>
        <SupplementToggle compact />
      </div>
      <p className="hint">Tablas de botín por nivel y los {officialMagic.length} objetos mágicos{supps.cs1 || supps.cs2 || supps.cs3 ? ` (Manual${supps.cs1 ? ' + CS1' : ''}${supps.cs2 ? ' + CS2' : ''}${supps.cs3 ? ' + CS3' : ''})` : ' de «Sombraoscura 0.6b»'}.</p>

      <div className="seg" style={{ marginBottom: 16 }}>
        <button className={vista === 'botin' ? 'on' : ''} onClick={() => setVista('botin')}><IconCoins size={15} /> Tablas de Tesoro (d100)</button>
        <button className={vista === 'magicos' ? 'on' : ''} onClick={() => setVista('magicos')}><IconSparkles size={15} /> Objetos Mágicos ({todosMagicos.length})</button>
      </div>

      {vista === 'botin' && (
        <div>
          <div className="filters">
            <div className="seg">
              {TIERS.map((t) => (
                <button key={t} className={tier === t ? 'on' : ''} onClick={() => { setTier(t); setBotin([]) }}>
                  NV {t}
                </button>
              ))}
            </div>
            <button className="btn" onClick={() => tirarBotin(1)}><IconD20 size={15} /> Tirar botín (d100)</button>
            <button className="btn ghost" onClick={() => tirarBotin(3)}><IconD20 size={15} /> Cofre (×3)</button>
          </div>

          {botin.length > 0 && (
            <div ref={botinRef} className="panel mon-pick">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>Botín hallado (Tabla NV {tier})</h3>
                <button className="btn ghost sm" onClick={() => setBotin([])}>✕</button>
              </div>
              <ul style={{ margin: '10px 0 2px', paddingLeft: 20 }}>
                {botin.map((b, i) => (
                  <li key={i} style={{ margin: '5px 0' }}>
                    <span className="tag">d100: {String(b.roll === 100 ? '00' : b.roll).padStart(2, '0')}</span>{' '}
                    <b>{b.fila.texto}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="hint">Usá la tabla que coincida con el nivel del monstruo derrotado o del personaje que descubre un tesoro sin vigilancia. Los monstruos errantes solo tienen un 50% de llevar tesoro.</p>

          <div className="tablewrap">
            <table>
              <thead><tr><th style={{ width: 80 }}>d100</th><th>Tesoro (NV {tier})</th></tr></thead>
              <tbody>
                {data.tablas[tier].map((r) => {
                  const hit = ultimoRoll !== null && ultimoRoll >= r.min && ultimoRoll <= r.max
                  return (
                    <tr key={r.rango} className={hit ? 'hl' : ''}>
                      <td><b>{r.rango}</b></td>
                      <td>{r.texto}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {supps.cs1 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  Tesoro Diabólico (d20) <span className="tag cs1">CS1</span>
                </h2>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setDiabRoll(1 + Math.floor(Math.random() * 20))}
                >
                  <IconD20 size={15} /> Tirar d20
                </button>
              </div>
              {diabRoll && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Resultado d20: <b>{diabRoll}</b> — <b>{cs1TesoroDiabolico[diabRoll - 1][1]}</b>: {cs1TesoroDiabolico[diabRoll - 1][2]}
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d20</th><th>Objeto</th><th>Efecto / Peculiaridad</th></tr></thead>
                  <tbody>
                    {cs1TesoroDiabolico.map(([n, obj, ef]) => (
                      <tr key={n} className={diabRoll === Number(n) ? 'hl' : ''}>
                        <td><b>{n}</b></td>
                        <td><b>{obj}</b></td>
                        <td>{ef}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {supps.cs2 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  En la mano de un bandido muerto encuentras… (d20) <span className="tag cs2">CS2</span>
                </h2>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setBanditRoll(1 + Math.floor(Math.random() * 20))}
                >
                  🎲 Tirar d20
                </button>
              </div>
              {banditRoll && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Resultado d20: <b>{banditRoll}</b> — {cs2Djurum.manoBandidoMuerto[banditRoll - 1]}
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d20</th><th>Objeto hallado</th></tr></thead>
                  <tbody>
                    {cs2Djurum.manoBandidoMuerto.map((obj, idx) => (
                      <tr key={idx + 1} className={banditRoll === idx + 1 ? 'hl' : ''}>
                        <td><b>{idx + 1}</b></td>
                        <td>{obj}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {supps.cs3 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  Botín del Lobo de Mar de tierras lejanas (d20) <span className="tag cs3">CS3</span>
                </h2>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setLoboRoll(1 + Math.floor(Math.random() * 20))}
                >
                  🎲 Tirar d20
                </button>
              </div>
              {loboRoll && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Resultado d20: <b>{loboRoll}</b> — {cs3Andrik.botinLoboDeMar[loboRoll - 1]}
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d20</th><th>Tesoro saqueado</th></tr></thead>
                  <tbody>
                    {cs3Andrik.botinLoboDeMar.map((obj, idx) => (
                      <tr key={idx + 1} className={loboRoll === idx + 1 ? 'hl' : ''}>
                        <td><b>{idx + 1}</b></td>
                        <td>{obj}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {vista === 'magicos' && (
        <div>
          <div className="filters sticky-search">
            <input
              id="buscador-magicos"
              name="buscador-magicos"
              type="search"
              placeholder="Buscar objeto mágico, facultad o maldición (ej. anillo, espada, volar)…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Buscar objetos mágicos"
            />
            <button
              className="btn ghost"
              disabled={!magicos.length}
              onClick={() => setAzarMag(magicos[Math.floor(Math.random() * magicos.length)])}
            >
              <IconD20 size={15} /> Al azar
            </button>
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
              {[
                ['todos', 'Todos'],
                ['equipo', 'Armas / Armaduras'],
                ['maldicion', 'Con maldición'],
                ['personalidad', 'Con personalidad'],
                ...(supps.cs1 ? [['cs1', 'CS1']] : []),
                ...(supps.cs2 ? [['cs2', 'CS2']] : []),
                ...(supps.cs3 ? [['cs3', 'CS3']] : []),
                ...(hbMagic.length ? [['propios', `★ Propios (${hbMagic.length})`]] : []),
              ].map(([k, lbl]) => (
                <button key={k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>{lbl}</button>
              ))}
            </div>
          </div>

          {azarMag && (
            <div className="panel mon-pick">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>Objeto mágico al azar: {azarMag.nombre}</h3>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className={`btn sm${qtyById.get(azarMag.id) ? '' : ' ghost'}`}
                    onClick={() => setDeck(addToTypedDeck('magic', azarMag.id, 1))}
                  >
                    {qtyById.get(azarMag.id) ? `✓ ×${qtyById.get(azarMag.id)}` : '+ Carta'}
                  </button>
                  <button className="btn ghost sm" onClick={() => setAzarMag(null)}>✕</button>
                </div>
              </div>
              <MagicBody m={azarMag} />
            </div>
          )}

          <p className="hint">{magicos.length} {magicos.length === 1 ? 'objeto mágico' : 'objetos mágicos'} · Tocá <b>+ Carta</b> para armar tarjetas imprimibles</p>
          <div className="spell-grid">
            {magicos.map((m) => {
              const joined = m.rasgos.join(' ')
              const qty = qtyById.get(m.id) || 0
              return (
                <details key={m.id} className={`spell mon${qty ? ' in-deck' : ''}`}>
                  <summary className="mon-sum">
                    <span className="mon-sum-main">
                      <b>{m.nombre}</b>{' '}
                      {m.source === 'cs1' && <span className="tag cs1">CS1</span>}
                      {m.source === 'cs2' && <span className="tag cs2">CS2</span>}
                      {m.source === 'cs3' && <span className="tag cs3">CS3</span>}
                      {m.tableShared ? <span className="tag hb-tag">★ Mesa</span> : m.homebrew && <span className="tag hb-tag">★ Propio</span>}
                      {/Bonificación/i.test(joined) && <span className="tag">+Bonif.</span>}
                      {/Maldición/i.test(joined) && <span className="mstatus taken" style={{ marginRight: 4 }}>Maldición</span>}
                      {/Personalidad/i.test(joined) && <span className="tag mon-al">Personalidad</span>}
                    </span>
                    <button
                      type="button"
                      className={`mc-add-btn${qty ? ' on' : ''}`}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setDeck(addToTypedDeck('magic', m.id, 1))
                      }}
                      title={qty ? `Sumar otra copia de ${m.nombre}` : `Agregar ${m.nombre} a tarjetas de tesoros`}
                    >
                      {qty ? `✓ ×${qty}` : '+ Carta'}
                    </button>
                  </summary>
                  <MagicBody m={m} />
                </details>
              )
            })}
            {!magicos.length && <p className="hint">Sin resultados.</p>}
          </div>
        </div>
      )}

      {vista === 'magicos' && totalCards > 0 && !cardsOpen &&
        createPortal(
          <div className="mc-dock noprint" role="region" aria-label="Mazo de tarjetas de objetos mágicos">
            <div className="mc-dock-info">
              <b>{totalCards} {totalCards === 1 ? 'tarjeta' : 'tarjetas'} de tesoros</b>
              <span>{deck.length} {deck.length === 1 ? 'objeto' : 'objetos'}</span>
            </div>
            <div className="mc-dock-actions">
              <button type="button" className="btn sm" onClick={() => setCardsOpen(true)}>
                <IconPrint size={14} /> Vista previa / Imprimir
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setDeck(clearTypedDeck('magic'))}
                aria-label="Vaciar mazo de objetos mágicos"
              >
                ✕
              </button>
            </div>
          </div>,
          document.body
        )}

      <ItemCardsModal
        open={cardsOpen}
        onClose={() => setCardsOpen(false)}
        kind="magic"
        deck={deck}
        catalog={todosMagicos}
        onChangeQty={(id, qty) => setDeck(setTypedDeckQty('magic', id, qty))}
        onClear={() => setDeck(clearTypedDeck('magic'))}
      />
    </section>
  )
}

function MagicBody({ m }) {
  return (
    <div className="mon-body">
      {m.desc && <p className="mon-desc">{m.desc}</p>}
      {m.rasgos.map((r, i) => {
        const match = r.match(/^(Bonificación\.?|Facultad\.?|Maldición\.?|Personalidad\.?)\s*(.*)$/i)
        return (
          <p key={i} className="mon-trait">
            {match ? <><b>{match[1].replace(/\.?$/, '.')}</b> {match[2]}</> : r}
          </p>
        )
      })}
    </div>
  )
}
