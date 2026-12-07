import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { armas, armaduras, equipoBasico, kitIncursor, fmtPrecio } from './data'
import { getSpells, useSupplements } from './supplements'
import SupplementToggle from './SupplementToggle'
import { IconPrint } from './Icons'
import { addToTypedDeck, clearTypedDeck, loadTypedDeck, onTypedDeckChange, setTypedDeckQty } from './cardDeck'
import ItemCardsModal from './ItemCardsModal'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function Conjuros() {
  const { supps } = useSupplements()
  const spells = useMemo(() => getSpells(supps), [supps])
  const [q, setQ] = useState('')
  const [clase, setClase] = useState('todas')
  const [fuente, setFuente] = useState('todos')
  const [circ, setCirc] = useState(0)
  const [deck, setDeck] = useState(() => loadTypedDeck('spells'))
  const [cardsOpen, setCardsOpen] = useState(false)

  useEffect(() => onTypedDeckChange('spells', () => setDeck(loadTypedDeck('spells'))), [])
  useEffect(() => {
    if (!supps.cs1) {
      if (clase === 'bruja') setClase('todas')
      if (fuente === 'cs1') setFuente('todos')
    }
  }, [supps.cs1, clase, fuente])

  const qtyById = useMemo(() => new Map(deck.map((d) => [d.id, d.qty])), [deck])
  const totalCards = useMemo(() => deck.reduce((acc, d) => acc + d.qty, 0), [deck])

  const lista = useMemo(() => spells.filter((s) => {
    const cs = Object.keys(s.circulos)
    if (fuente === 'core' && s.source === 'cs1') return false
    if (fuente === 'cs1' && s.source !== 'cs1' && !s.circulos.bruja) return false
    if (clase !== 'todas' && !cs.includes(clase)) return false
    if (circ && !(clase === 'todas' ? Object.values(s.circulos) : [s.circulos[clase]]).includes(circ)) return false
    return !q || norm(s.nombre + ' ' + s.desc).includes(norm(q))
  }), [spells, q, clase, fuente, circ])

  const claseBtns = supps.cs1
    ? [['todas', 'Todos'], ['mago', 'Mago'], ['sacerdote', 'Sacerdote'], ['bruja', 'Bruja']]
    : [['todas', 'Todos'], ['mago', 'Mago'], ['sacerdote', 'Sacerdote']]

  return (
    <section className="lib">
      <div className="page-head-row">
        <h1 className="ctitle">Conjuros</h1>
        <SupplementToggle compact />
      </div>
      <div className="filters sticky-search">
        <input type="search" placeholder="Buscar conjuro o texto…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
        <button
          type="button"
          className={`btn${totalCards ? '' : ' ghost'}`}
          onClick={() => setCardsOpen(true)}
        >
          <IconPrint size={15} /> Tarjetas{totalCards ? ` (${totalCards})` : ''}
        </button>
      </div>
      <div className="filters">
        <div className="seg">{claseBtns.map(([k, n]) => <button key={k} className={clase === k ? 'on' : ''} onClick={() => setClase(k)}>{n}</button>)}</div>
        <div className="seg">{[0, 1, 2, 3, 4, 5].map((c) => <button key={c} className={circ === c ? 'on' : ''} onClick={() => setCirc(c)}>{c ? `${c}º` : 'Todos'}</button>)}</div>
        {supps.cs1 && (
          <div className="seg">
            {[['todos', 'Todos'], ['core', 'Core'], ['cs1', 'CS1']].map(([k, n]) => (
              <button key={k} className={fuente === k ? 'on' : ''} onClick={() => setFuente(k)}>{n}</button>
            ))}
          </div>
        )}
      </div>
      <p className="hint">{lista.length} conjuros · Tocá <b>+ Carta</b> para armar hojas imprimibles</p>
      <div className="spell-grid">
        {lista.map((s) => {
          const qty = qtyById.get(s.id) || 0
          return (
            <details key={s.id} className={`spell mon${qty ? ' in-deck' : ''}`}>
              <summary className="mon-sum">
                <span className="mon-sum-main">
                  <b>{s.nombre}</b>{' '}
                  {s.source === 'cs1' && <span className="tag cs1">CS1</span>}
                  {Object.entries(s.circulos).map(([c, n]) => (
                    <span key={c} className={`tag ${c}`}>
                      {c === 'mago' ? 'Mago' : c === 'bruja' ? 'Bruja' : 'Sac.'} {n}º
                    </span>
                  ))}
                  <span className="hint"> · {s.alcance} · {s.duracion}</span>
                </span>
                <button
                  type="button"
                  className={`mc-add-btn${qty ? ' on' : ''}`}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDeck(addToTypedDeck('spells', s.id, 1))
                  }}
                  title={qty ? `Sumar otra copia de ${s.nombre}` : `Agregar ${s.nombre} a tarjetas de conjuros`}
                >
                  {qty ? `✓ ×${qty}` : '+ Carta'}
                </button>
              </summary>
              <p>{s.desc}</p>
            </details>
          )
        })}
        {!lista.length && <p className="hint">Sin resultados.</p>}
      </div>

      {totalCards > 0 && !cardsOpen &&
        createPortal(
          <div className="mc-dock noprint" role="region" aria-label="Mazo de tarjetas de conjuros">
            <div className="mc-dock-info">
              <b>{totalCards} {totalCards === 1 ? 'tarjeta' : 'tarjetas'} de conjuros</b>
              <span>{deck.length} {deck.length === 1 ? 'conjuro' : 'conjuros'}</span>
            </div>
            <div className="mc-dock-actions">
              <button type="button" className="btn sm" onClick={() => setCardsOpen(true)}>
                <IconPrint size={14} /> Vista previa / Imprimir
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setDeck(clearTypedDeck('spells'))}
                aria-label="Vaciar mazo de conjuros"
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
        kind="spells"
        deck={deck}
        catalog={spells}
        onChangeQty={(id, qty) => setDeck(setTypedDeckQty('spells', id, qty))}
        onClear={() => setDeck(clearTypedDeck('spells'))}
      />
    </section>
  )
}

const descr = {
  abrojos: 'Pequeñas púas de hierro triangulares. Las criaturas vivas que pisen abrojos reciben 1 punto de daño y solo pueden moverse a la mitad de su velocidad durante 10 rondas.',
  aceite: 'Alimenta una linterna durante una hora. Un frasco cubre hasta cerca y arde durante 4 rondas, infligiendo 1d4 de daño cada ronda.',
  antorcha: 'Proyecta luz hasta cerca. Arde durante una hora.',
  clavos: 'Clavos fuertes con un agujero para pasar la cuerda. Se pueden clavar con armas u otros clavos.',
  cuerda: 'De cáñamo, 20 metros de largo.',
  espejo: 'Un espejo pequeño y pulido.',
  flechas: 'Munición para arcos cortos o largos.',
  frasco: 'Recipiente de vidrio con capacidad para un trago de líquido.',
  gancho: 'Un ancla de tres púas curvas y ojal para cuerda.',
  linterna: 'Proyecta luz hasta doble cerca. Requiere aceite. Tiene un obturador para ocultar la luz.',
  mochila: 'Almacena todo el equipo que puedas llevar. No la pierdas. La primera no ocupa espacio.',
  palanca: 'Otorga ventaja en las tiradas para abrir objetos atascados.',
  pedernal: 'Un pequeño encendedor. Los intentos rutinarios de encender un fuego siempre tienen éxito.',
  pertiga: 'De madera, 3 metros de largo.',
  raciones: 'Comida y agua para una persona durante un día (3 raciones).',
  virotes: 'Munición para ballestas.',
}

export function Equipo() {
  return (
    <section className="lib">
      <h1 className="ctitle">Equipo</h1>
      <p>Puedes llevar una cantidad de objetos igual a tu Fuerza o 10, lo que sea mayor. Todo el equipo ocupa un espacio salvo que se indique. 1 mo = 10 mp = 100 mc.</p>

      <h2>Armas</h2>
      <div className="tablewrap desk-only"><table><thead><tr><th>Arma</th><th>Precio</th><th>Tipo</th><th>Alcance</th><th>Daño</th><th>Propiedades</th></tr></thead>
        <tbody>{armas.map((a) => <tr key={a.id}><td>{a.nombre}</td><td>{fmtPrecio(a.precio)}</td><td>{a.tipo}</td><td>{a.alc}</td><td>{a.dado}</td><td>{a.prop}</td></tr>)}</tbody></table></div>
      <div className="gear-cards mob-only">
        {armas.map((a) => (
          <div key={a.id} className="gear-card">
            <div className="gear-top"><b>{a.nombre}</b><span className="gear-price">{fmtPrecio(a.precio)}</span></div>
            <div className="gear-meta">
              <span className="tag">{a.dado}</span>
              <span className="tag mon-al">{a.tipo} · {a.alc}</span>
              {a.prop !== '-' && <span className="gear-prop">{a.prop}</span>}
            </div>
          </div>
        ))}
      </div>
      <details className="spell"><summary>Propiedades de las armas</summary>
        <p><b>A dos manos (2M).</b> Debes usar esta arma con ambas manos.{'\n'}<b>Arrojadiza (Arr).</b> Puedes lanzar el arma para realizar un ataque a distancia usando la característica Fuerza.{'\n'}<b>Sutil (S).</b> Puedes usar tu Fuerza o Destreza al atacar con este arma.{'\n'}<b>Recarga (R).</b> Debes abstenerte de moverte para recargar esta arma.{'\n'}<b>Versátil (V).</b> Puedes usar este arma con una o dos manos. Usa el dado de daño más alto si la empuñas con dos manos.{'\n'}<b>Tipos:</b> cuerpo a cuerpo (CC) o a distancia (AD, hasta lejos).</p></details>

      <h2>Armaduras y escudos</h2>
      <div className="tablewrap desk-only"><table><thead><tr><th>Armadura</th><th>Precio</th><th>Espacios</th><th>Propiedades</th></tr></thead>
        <tbody>{armaduras.map((a) => <tr key={a.id}><td>{a.nombre}</td><td>{fmtPrecio(a.precio)}</td><td>{a.espacios}</td><td>{a.prop}</td></tr>)}</tbody></table></div>
      <div className="gear-cards mob-only">
        {armaduras.map((a) => (
          <div key={a.id} className="gear-card">
            <div className="gear-top"><b>{a.nombre}</b><span className="gear-price">{fmtPrecio(a.precio)}</span></div>
            <div className="gear-meta">
              <span className="tag">{a.espacios} esp.</span>
              <span className="gear-prop">{a.prop}</span>
            </div>
          </div>
        ))}
      </div>

      <h2>Equipo básico</h2>
      <div className="tablewrap desk-only"><table><thead><tr><th>Objeto</th><th>Precio</th><th>Descripción</th></tr></thead>
        <tbody>{equipoBasico.map((e) => <tr key={e.id}><td>{e.nombre}</td><td>{fmtPrecio(e.precio)}</td><td>{descr[e.id]}</td></tr>)}</tbody></table></div>
      <div className="gear-cards mob-only">
        {equipoBasico.map((e) => (
          <div key={e.id} className="gear-card">
            <div className="gear-top"><b>{e.nombre}</b><span className="gear-price">{fmtPrecio(e.precio)}</span></div>
            <div className="gear-meta"><span className="gear-prop">{descr[e.id]}</span></div>
          </div>
        ))}
      </div>

      <h2>Kit de incursor</h2>
      <p>{fmtPrecio(kitIncursor.precio)} · {kitIncursor.espacios} espacios. Contiene: {kitIncursor.contenido.join(', ')}.</p>
    </section>
  )
}
