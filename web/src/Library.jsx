import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { equipoBasico, kitIncursor, fmtPrecio } from './data'
import { cs2EquipoMonturas, cs2Monturas, cs2PersonalidadMontura, cs2Venenos } from './cs2Data'
import { cs3Embarcaciones } from './cs3Data'
import { getArmaduras, getArmas, getSpells, useSupplements } from './supplements'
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
    if (!supps.cs3) {
      if (clase === 'vidente') setClase('todas')
      if (fuente === 'cs3') setFuente('todos')
    }
  }, [supps.cs1, supps.cs3, clase, fuente])

  const qtyById = useMemo(() => new Map(deck.map((d) => [d.id, d.qty])), [deck])
  const totalCards = useMemo(() => deck.reduce((acc, d) => acc + d.qty, 0), [deck])

  const lista = useMemo(() => spells.filter((s) => {
    const cs = Object.keys(s.circulos)
    if (fuente === 'core' && (s.source === 'cs1' || s.source === 'cs3')) return false
    if (fuente === 'cs1' && s.source !== 'cs1' && !s.circulos.bruja) return false
    if (fuente === 'cs3' && s.source !== 'cs3' && !s.circulos.vidente) return false
    if (clase !== 'todas' && !cs.includes(clase)) return false
    if (circ && !(clase === 'todas' ? Object.values(s.circulos) : [s.circulos[clase]]).includes(circ)) return false
    return !q || norm(s.nombre + ' ' + s.desc).includes(norm(q))
  }), [spells, q, clase, fuente, circ])

  const claseBtns = [
    ['todas', 'Todos'],
    ['mago', 'Mago'],
    ['sacerdote', 'Sacerdote'],
    ...(supps.cs1 ? [['bruja', 'Bruja']] : []),
    ...(supps.cs3 ? [['vidente', 'Vidente']] : []),
  ]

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
        {(supps.cs1 || supps.cs3) && (
          <div className="seg">
            {[
              ['todos', 'Todos'],
              ['core', 'Core'],
              ...(supps.cs1 ? [['cs1', 'CS1']] : []),
              ...(supps.cs3 ? [['cs3', 'CS3']] : []),
            ].map(([k, n]) => (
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
                  {s.source === 'cs3' && <span className="tag cs3">CS3</span>}
                  {Object.entries(s.circulos).map(([c, n]) => (
                    <span key={c} className={`tag ${c}`}>
                      {c === 'mago' ? 'Mago' : c === 'bruja' ? 'Bruja' : c === 'vidente' ? 'Vidente' : 'Sac.'} {n}º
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
  const { supps } = useSupplements()
  const listaArmas = useMemo(() => getArmas(supps), [supps])
  const listaArmaduras = useMemo(() => getArmaduras(supps), [supps])
  const [poisonRoll, setPoisonRoll] = useState(null)

  return (
    <section className="lib">
      <div className="gallery-head">
        <h1 className="ctitle" style={{ margin: 0 }}>Equipo</h1>
        <SupplementToggle compact />
      </div>
      <p>Puedes llevar una cantidad de objetos igual a tu Fuerza o 10, lo que sea mayor. Todo el equipo ocupa un espacio salvo que se indique. 1 mo = 10 mp = 100 mc.</p>

      <h2>Armas {supps.cs2 && <span className="tag cs2">+9 de CS2</span>}{supps.cs3 && <span className="tag cs3">+2 de CS3</span>}</h2>
      <div className="tablewrap desk-only"><table><thead><tr><th>Arma</th><th>Precio</th><th>Tipo</th><th>Alcance</th><th>Daño</th><th>Propiedades</th></tr></thead>
        <tbody>{listaArmas.map((a) => <tr key={a.id}><td>{a.nombre} {a.source === 'cs2' && <span className="tag cs2">CS2</span>}{a.source === 'cs3' && <span className="tag cs3">CS3</span>}</td><td>{fmtPrecio(a.precio)}</td><td>{a.tipo}</td><td>{a.alc}</td><td>{a.dado}</td><td>{a.prop}</td></tr>)}</tbody></table></div>
      <div className="gear-cards mob-only">
        {listaArmas.map((a) => (
          <div key={a.id} className="gear-card">
            <div className="gear-top"><b>{a.nombre} {a.source === 'cs2' && <span className="tag cs2">CS2</span>}{a.source === 'cs3' && <span className="tag cs3">CS3</span>}</b><span className="gear-price">{fmtPrecio(a.precio)}</span></div>
            <div className="gear-meta">
              <span className="tag">{a.dado}</span>
              <span className="tag mon-al">{a.tipo} · {a.alc}</span>
              {a.prop !== '-' && <span className="gear-prop">{a.prop}</span>}
            </div>
          </div>
        ))}
      </div>
      <details className="spell"><summary>Propiedades de las armas</summary>
        <p><b>A dos manos (2M).</b> Debes usar esta arma con ambas manos.{'\n'}<b>Arrojadiza (Arr).</b> Puedes lanzar el arma para realizar un ataque a distancia usando la característica Fuerza (o DES en armas sutiles).{'\n'}<b>Sutil (S).</b> Puedes usar tu Fuerza o Destreza al atacar con este arma.{'\n'}<b>Recarga (R).</b> Debes abstenerte de moverte para recargar esta arma.{'\n'}<b>Versátil (V).</b> Puedes usar este arma con una o dos manos. Usa el dado de daño más alto si la empuñas con dos manos.{'\n'}<b>Azote (Az, CS2).</b> Al hacer un ataque a distancia con esta arma, no abandona tu mano.{'\n'}<b>Destrucción (D, CS3).</b> Al recibir un impacto cuerpo a cuerpo, puedes destruir el arma o escudo para anular todo el daño de ese ataque.{'\n'}<b>Tipos:</b> cuerpo a cuerpo (CC) o a distancia (AD, hasta lejos).</p></details>

      <h2>Armaduras y escudos {supps.cs3 && <span className="tag cs3">+1 de CS3</span>}</h2>
      <div className="tablewrap desk-only"><table><thead><tr><th>Armadura</th><th>Precio</th><th>Espacios</th><th>Propiedades</th></tr></thead>
        <tbody>{listaArmaduras.map((a) => <tr key={a.id}><td>{a.nombre} {a.source === 'cs3' && <span className="tag cs3">CS3</span>}</td><td>{fmtPrecio(a.precio)}</td><td>{a.espacios}</td><td>{a.prop}</td></tr>)}</tbody></table></div>
      <div className="gear-cards mob-only">
        {listaArmaduras.map((a) => (
          <div key={a.id} className="gear-card">
            <div className="gear-top"><b>{a.nombre} {a.source === 'cs3' && <span className="tag cs3">CS3</span>}</b><span className="gear-price">{fmtPrecio(a.precio)}</span></div>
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

      {supps.cs2 && (
        <>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 28, marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>Venenos (d8) <span className="tag cs2">CS2</span></h2>
            <button type="button" className="btn sm" onClick={() => setPoisonRoll(1 + Math.floor(Math.random() * 8))}>🎲 Tirar veneno (d8)</button>
          </div>
          <p className="hint" style={{ marginTop: 0 }}>
            Usar un veneno requiere superar DES CD 12 o te envenenas por error (los entrenados solo con 1 natural). Solo afecta a criaturas vivas de NV 10 o inferior.
          </p>
          {poisonRoll && (
            <p className="hint" style={{ marginTop: 0 }}>
              Resultado d8: <b>{poisonRoll}</b> — <b>{cs2Venenos[poisonRoll - 1].nombre}</b> ({cs2Venenos[poisonRoll - 1].uso}): {cs2Venenos[poisonRoll - 1].efecto}
            </p>
          )}
          <div className="tablewrap">
            <table>
              <thead><tr><th style={{ width: 50 }}>d8</th><th>Veneno</th><th>Rareza</th><th>Uso</th><th>Efecto</th></tr></thead>
              <tbody>
                {cs2Venenos.map((v) => (
                  <tr key={v.d8} className={poisonRoll === v.d8 ? 'hl' : ''}>
                    <td><b>{v.d8}</b></td>
                    <td><b>{v.nombre}</b></td>
                    <td>{v.rareza}</td>
                    <td>{v.uso}</td>
                    <td>{v.efecto}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 style={{ marginTop: 28 }}>Monturas y equipo de montura <span className="tag cs2">CS2</span></h2>
          <p className="hint" style={{ marginTop: 0 }}>
            Ranuras de carga = FUE o CON de la montura (la mayor); un jinete ocupa la mitad. Permanecer montado tras daño/embestida: DES o FUE CD 10. Consumen 1 ración y 1 odre de agua/día (doble en calor; camellos aguantan 5 días sin agua).
          </p>
          <div className="tablewrap" style={{ marginBottom: 14 }}>
            <table>
              <thead><tr><th>Montura</th><th>Coste</th><th>¿Se asusta?</th><th>Rareza</th><th>Propiedades</th></tr></thead>
              <tbody>
                {cs2Monturas.map((m) => (
                  <tr key={m.id}><td><b>{m.nombre}</b></td><td>{m.coste}</td><td>{m.seAsusta}</td><td>{m.rareza}</td><td>{m.prop}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="tablewrap" style={{ marginBottom: 14 }}>
            <table>
              <thead><tr><th>Equipo para monturas</th><th>Coste</th><th>Propiedades</th></tr></thead>
              <tbody>
                {cs2EquipoMonturas.map((e) => (
                  <tr key={e.nombre}><td><b>{e.nombre}</b></td><td>{e.coste}</td><td>{e.prop}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="tablewrap">
            <table>
              <thead><tr><th style={{ width: 110 }}>2d6 + CAR</th><th style={{ width: 110 }}>Carácter</th><th>Comportamiento</th></tr></thead>
              <tbody>
                {cs2PersonalidadMontura.map(([r, c, d]) => (
                  <tr key={r}><td><b>{r}</b></td><td><b>{c}</b></td><td>{d}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {supps.cs3 && (
        <>
          <h2 style={{ marginTop: 28 }}>Embarcaciones <span className="tag cs3">CS3</span></h2>
          <p className="hint" style={{ marginTop: 0 }}>
            10 huecos de almacenaje por pasajero · Pasajeros máximos = PG del barco · Velocidad = hexágonos de 10 km en 8 h (táctico: 3 m × velocidad) · Hundimiento a 0 PG o zozobra en 1d4 asaltos.
          </p>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Embarcación</th><th>Coste</th><th>Vel.</th><th>Mar abierto</th><th>Propiedades</th></tr></thead>
              <tbody>
                {cs3Embarcaciones.map((b) => (
                  <tr key={b.nombre}><td><b>{b.nombre}</b></td><td>{b.coste}</td><td>{b.vel}</td><td>{b.navegable}</td><td>{b.prop}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
