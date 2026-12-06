import { useMemo, useState } from 'react'
import spells from './spells.json'
import { armas, armaduras, equipoBasico, kitIncursor, fmtPrecio } from './data'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function Conjuros() {
  const [q, setQ] = useState('')
  const [clase, setClase] = useState('todas')
  const [circ, setCirc] = useState(0)
  const lista = useMemo(() => spells.filter((s) => {
    const cs = Object.keys(s.circulos)
    if (clase !== 'todas' && !cs.includes(clase)) return false
    if (circ && !(clase === 'todas' ? Object.values(s.circulos) : [s.circulos[clase]]).includes(circ)) return false
    return !q || norm(s.nombre + ' ' + s.desc).includes(norm(q))
  }), [q, clase, circ])
  return (
    <section className="lib">
      <h1 className="ctitle">Conjuros</h1>
      <div className="filters sticky-search">
        <input type="search" placeholder="Buscar conjuro o texto…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      </div>
      <div className="filters">
        <div className="seg">{[['todas', 'Todos'], ['mago', 'Mago'], ['sacerdote', 'Sacerdote']].map(([k, n]) => <button key={k} className={clase === k ? 'on' : ''} onClick={() => setClase(k)}>{n}</button>)}</div>
        <div className="seg">{[0, 1, 2, 3, 4, 5].map((c) => <button key={c} className={circ === c ? 'on' : ''} onClick={() => setCirc(c)}>{c ? `${c}º` : 'Todos'}</button>)}</div>
      </div>
      <p className="hint">{lista.length} conjuros</p>
      <div className="spell-grid">
        {lista.map((s) => (
          <details key={s.id} className="spell">
            <summary>
              <b>{s.nombre}</b>{' '}
              {Object.entries(s.circulos).map(([c, n]) => <span key={c} className={`tag ${c}`}>{c === 'mago' ? 'Mago' : 'Sac.'} {n}º</span>)}
              <span className="hint"> · {s.alcance} · {s.duracion}</span>
            </summary>
            <p>{s.desc}</p>
          </details>
        ))}
        {!lista.length && <p className="hint">Sin resultados.</p>}
      </div>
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
