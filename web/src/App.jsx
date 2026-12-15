import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HashRouter, Routes, Route, Link, NavLink, useLocation, useParams, Navigate } from 'react-router-dom'
import { clases, linajes } from './data'
import { getAllClases, getClases, useSupplements } from './supplements'
import { cs1Patrones } from './cs1Data'
import { cs2DonesLotoNegro, cs2Monturas, cs2PersonalidadMontura } from './cs2Data'
import { cs3Deidades, cs3PenitenciaVidente } from './cs3Data'
import SupplementToggle from './SupplementToggle'
import { AccountButton, AuthProvider } from './auth'
import TorchTimer from './TorchTimer'
import Lobby from './Lobby'
import { IconArrowUp, IconBook, IconClose, IconD20, IconPhone, IconQuill, IconSearch, IconSparkles, IconSword } from './Icons'

const Creator = lazy(() => import('./Creator'))
const Conjuros = lazy(() => import('./Library').then((m) => ({ default: m.Conjuros })))
const Equipo = lazy(() => import('./Library').then((m) => ({ default: m.Equipo })))
const Rules = lazy(() => import('./Rules'))
const Bestiary = lazy(() => import('./Bestiary'))
const Treasures = lazy(() => import('./Treasures'))
const GMTools = lazy(() => import('./GMTools'))
const GlobalSearch = lazy(() => import('./GlobalSearch'))

const COMPENDIO = [
  ['/clases', 'Clases'],
  ['/linajes', 'Linajes'],
  ['/conjuros', 'Conjuros'],
  ['/equipo', 'Equipo'],
  ['/reglas', 'Reglas'],
  ['/bestiario', 'Bestiario'],
  ['/tesoros', 'Tesoros'],
]

function Layout({ children }) {
  const [compOpen, setCompOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [installEvt, setInstallEvt] = useState(null)
  const [iosGuide, setIosGuide] = useState(false)
  const [swWaiting, setSwWaiting] = useState(null)
  const [showTop, setShowTop] = useState(false)
  const dropRef = useRef(null)
  const { pathname } = useLocation()
  const enCompendio = COMPENDIO.some(([p]) => pathname.startsWith(p))
  const isStandalone = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true)
  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)
  const puedeInstalar = !isStandalone && (!!installEvt || isIos)

  useEffect(() => {
    setCompOpen(false)
    setDropOpen(false)
    document.getElementById('contenido')?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    if (!dropOpen) return
    const onDoc = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [dropOpen])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
        return
      }
      if (e.key === '/' && !searchOpen && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [searchOpen])

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      setInstallEvt(e)
    }
    const onInstalled = () => setInstallEvt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let reloading = false
    const onCtrlChange = () => {
      if (reloading) return
      reloading = true
      window.location.reload()
    }
    navigator.serviceWorker.addEventListener('controllerchange', onCtrlChange)
    let regRef = null
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      regRef = reg
      if (reg.waiting) setSwWaiting(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing
        if (!nw) return
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            setSwWaiting(nw)
          }
        })
      })
    }).catch(() => { })
    const onFocus = () => regRef?.update().catch(() => { })
    window.addEventListener('focus', onFocus)
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onCtrlChange)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  const instalarApp = async () => {
    setCompOpen(false)
    if (installEvt) {
      installEvt.prompt()
      try { await installEvt.userChoice } catch { }
      setInstallEvt(null)
    } else if (isIos) {
      setIosGuide(true)
    }
  }

  const actualizarApp = () => {
    if (!swWaiting) return
    swWaiting.postMessage({ type: 'SKIP_WAITING' })
  }

  return (
    <>
      <a href="#contenido" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>Saltar al contenido</a>
      <header className="top">
        <Link to="/" className="logo">Sombraoscura</Link>

        <nav className="nav-desk" aria-label="Navegación principal">
          <NavLink to="/" end>Mesa</NavLink>
          <div className={`nav-drop${dropOpen ? ' open' : ''}`} ref={dropRef}>
            <button
              type="button"
              className={`nav-drop-btn${enCompendio ? ' active' : ''}`}
              aria-expanded={dropOpen}
              onClick={() => setDropOpen((v) => !v)}
            >
              Compendio ▾
            </button>
            {dropOpen && (
              <div className="nav-drop-menu">
                {COMPENDIO.map(([to, lbl]) => <NavLink key={to} to={to}>{lbl}</NavLink>)}
                <div className="nav-drop-sep" />
                <SupplementToggle compact />
              </div>
            )}
          </div>
          <NavLink to="/mj">MJ</NavLink>
          <NavLink to="/creador" className="nav-cta">Creador</NavLink>
          <button
            type="button"
            className="nav-search"
            onClick={() => setSearchOpen(true)}
            title="Buscar en todo el compendio (Ctrl+K)"
            aria-label="Buscar en el compendio"
          >
            <IconSearch size={15} /> <kbd>Ctrl K</kbd>
          </button>
          <AccountButton compact />
        </nav>
      </header>

      <main id="contenido" tabIndex={-1}>
        <Suspense fallback={<p className="hint" role="status" style={{ padding: 24, textAlign: 'center' }}>Cargando…</p>}>{children}</Suspense>
      </main>
      <footer>
        Proyecto de fans basado en el manual «Sombraoscura 0.6b». Ilustraciones © sus autores.
        {puedeInstalar && (
          <button type="button" className="btn ghost sm" style={{ marginLeft: 12 }} onClick={instalarApp}>
            <IconPhone size={15} /> Instalar app
          </button>
        )}
      </footer>

      {compOpen && (
        <div className="comp-sheet-back noprint" onClick={() => setCompOpen(false)}>
          <nav className="comp-sheet" aria-label="Compendio" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="comp-sheet-head">
              <b><IconBook size={17} /> Compendio</b>
              <button type="button" className="btn ghost sm" onClick={() => setCompOpen(false)} aria-label="Cerrar compendio"><IconClose size={16} /></button>
            </div>
            <div className="nav-mob-grid">
              {COMPENDIO.map(([to, lbl]) => <NavLink key={to} to={to}>{lbl}</NavLink>)}
            </div>
            <div className="comp-sheet-supp">
              <SupplementToggle />
              <AccountButton />
            </div>
            {puedeInstalar && (
              <button type="button" className="btn sm" style={{ width: '100%', marginTop: 12 }} onClick={instalarApp}>
                <IconPhone size={15} /> Instalar app en el celular
              </button>
            )}
          </nav>
        </div>
      )}

      <nav className="bnav noprint" aria-label="Navegación inferior">
        <NavLink to="/" end className="bnav-item">
          <IconSword size={20} />
          <span>Mesa</span>
        </NavLink>
        <button
          type="button"
          className={`bnav-item${enCompendio || compOpen ? ' active' : ''}`}
          onClick={() => setCompOpen((v) => !v)}
          aria-expanded={compOpen}
        >
          <IconBook size={20} />
          <span>Compendio</span>
        </button>
        <button
          type="button"
          className={`bnav-item${searchOpen ? ' active' : ''}`}
          onClick={() => { setCompOpen(false); setSearchOpen(true) }}
        >
          <IconSearch size={20} />
          <span>Buscar</span>
        </button>
        <NavLink to="/creador" className="bnav-item">
          <IconQuill size={20} />
          <span>Creador</span>
        </NavLink>
        <NavLink to="/mj" className="bnav-item">
          <IconD20 size={20} />
          <span>MJ</span>
        </NavLink>
      </nav>

      <TorchTimer />
      {showTop && (
        <button
          type="button"
          className="btn-top noprint"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver arriba"
          title="Volver arriba"
        >
          <IconArrowUp size={20} />
        </button>
      )}
      {searchOpen && (
        <Suspense fallback={null}>
          <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
      {iosGuide && createPortal(
        <div className="gs-back" role="dialog" aria-modal="true" aria-label="Instalar Sombraoscura en iPhone" onClick={() => setIosGuide(false)}>
          <div className="ios-modal" onClick={(e) => e.stopPropagation()}>
            <div className="comp-sheet-head">
              <b><IconPhone size={17} /> Instalar en iPhone / iPad</b>
              <button type="button" className="btn ghost sm" onClick={() => setIosGuide(false)} aria-label="Cerrar"><IconClose size={16} /></button>
            </div>
            <p className="hint" style={{ margin: '6px 0 12px' }}>Safari no muestra el botón automático, pero se instala en 2 pasos y funciona sin internet:</p>
            <ol className="ios-steps">
              <li>Tocá el botón <b>Compartir</b> (<b>⎋</b>, cuadrado con flecha hacia arriba) en la barra inferior de Safari.</li>
              <li>Deslizá hacia abajo y elegí <b>«Agregar a inicio»</b> (<b>＋</b>), luego tocá <b>Agregar</b>.</li>
            </ol>
            <button type="button" className="btn sm" style={{ width: '100%', marginTop: 12 }} onClick={() => setIosGuide(false)}>¡Entendido!</button>
          </div>
        </div>,
        document.body
      )}
      {swWaiting && (
        <div className="pwa-toast noprint" role="status">
          <span><IconSparkles size={16} /> Nueva versión disponible</span>
          <button type="button" className="btn sm" onClick={actualizarApp}>Actualizar</button>
          <button type="button" className="btn ghost sm" onClick={() => setSwWaiting(null)} aria-label="Cerrar aviso"><IconClose size={15} /></button>
        </div>
      )}
    </>
  )
}

const ACCESOS = [
  ['/creador', 'Creador de personajes', 'Asistente nv. 1–10, equipo, conjuros y PDF', true],
  ['/conjuros', 'Conjuros', '85 conjuros por clase y círculo'],
  ['/equipo', 'Equipo', 'Armas, armaduras, escudos y kit'],
  ['/reglas', 'Reglas de juego', 'Guía de mesa, Incidentes y Juerga'],
  ['/bestiario', 'Bestiario', '232 criaturas y encuentro al azar'],
]

function Home() {
  return (
    <>
      <section className="hero">
        <h1>Sombraoscura</h1>
        <p>Elige tu linaje y tu clase. Las sombras esperan.</p>
      </section>
      <section className="quick-links" aria-label="Accesos rápidos">
        {ACCESOS.map(([to, titulo, sub, pri], i) => (
          <Link key={to} to={to} className={`qcard${pri ? ' pri' : ''}`} style={{ '--i': i }}>
            <h3>{titulo}</h3>
            <p>{sub}</p>
          </Link>
        ))}
      </section>
      <Gallery titulo="Clases" items={clases} base="clases" />
      <Gallery titulo="Linajes" items={linajes} base="linajes" />
    </>
  )
}

function Gallery({ titulo, items, base, headerExtra = null }) {
  return (
    <section className="gallery">
      <div className="gallery-head">
        <h2>{titulo}</h2>
        {headerExtra}
      </div>
      <div className="grid">
        {items.map((it, i) => (
          <Link key={it.id} to={`/${base}/${it.id}`} className="card" style={{ '--i': i }}>
            {it.source === 'cs1' && <span className="card-badge tag cs1">CS1</span>}
            {it.source === 'cs2' && <span className="card-badge tag cs2">CS2</span>}
            {it.source === 'cs3' && <span className="card-badge tag cs3">CS3</span>}
            <img src={it.imagen} alt={it.nombre} loading="lazy" />
            <div className="cap">
              <h3>{it.nombre}</h3>
              <p>{it.resumen}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function ClasesGallery() {
  const { supps } = useSupplements()
  const lista = getClases(supps)
  return (
    <Gallery
      titulo="Clases"
      items={lista}
      base="clases"
      headerExtra={<SupplementToggle compact />}
    />
  )
}

function PatronesSection() {
  const [sel, setSel] = useState(cs1Patrones[0].id)
  const [roll, setRoll] = useState(null)
  const patron = cs1Patrones.find((p) => p.id === sel) || cs1Patrones[0]

  const tirarBendicion = () => {
    const d1 = 1 + Math.floor(Math.random() * 6)
    const d2 = 1 + Math.floor(Math.random() * 6)
    setRoll({ d1, d2, total: d1 + d2 })
  }

  const coincideRango = (rango, total) => {
    if (!total) return false
    if (rango.includes('-')) {
      const [a, b] = rango.split('-').map(Number)
      return total >= a && total <= b
    }
    return Number(rango) === total
  }

  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>Patrones del Brujo y Bendiciones (2d6)</h2>
        <button type="button" className="btn sm" onClick={tirarBendicion}>🎲 Tirar bendición (2d6)</button>
      </div>
      <div className="seg" style={{ marginBottom: 12 }}>
        {cs1Patrones.map((p) => (
          <button
            key={p.id}
            type="button"
            className={sel === p.id ? 'on' : ''}
            onClick={() => { setSel(p.id); setRoll(null) }}
          >
            {p.nombre}
          </button>
        ))}
      </div>
      <p style={{ marginBottom: 6 }}>
        <strong>{patron.nombre}</strong> — <em>{patron.epiteto}</em>. {patron.desc}
      </p>
      <p className="hint" style={{ marginTop: 0 }}>{patron.notaDuplicados}</p>
      {roll && (
        <p className="hint" style={{ marginBottom: 10 }}>
          Tirada: <b>{roll.d1} + {roll.d2} = {roll.total}</b>
        </p>
      )}
      <div className="tablewrap">
        <table>
          <thead><tr><th style={{ width: 70 }}>2d6</th><th>Bendición de {patron.nombre}</th></tr></thead>
          <tbody>
            {patron.bendiciones.map(([r, ef]) => (
              <tr key={r} className={roll && coincideRango(r, roll.total) ? 'hl' : ''}>
                <td><b>{r}</b></td>
                <td>{ef}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function DonesLotoNegroSection() {
  const [roll, setRoll] = useState(null)
  const tirarDon = () => setRoll(1 + Math.floor(Math.random() * 12))
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>Dones del Loto Negro (d12) <span className="tag cs2">CS2</span></h2>
        <button type="button" className="btn sm" onClick={tirarDon}>🎲 Tirar Don (d12)</button>
      </div>
      <p className="hint" style={{ marginTop: 0 }}>
        Puedes conservar o repetir resultados duplicados. Con un 1 obtienes dos dones (vuelve a tirar si sacas otro 1).
      </p>
      {roll && (
        <p className="hint" style={{ marginBottom: 10 }}>
          Tirada d12: <b>{roll}</b> — {cs2DonesLotoNegro[roll - 1][1]}
        </p>
      )}
      <div className="tablewrap">
        <table>
          <thead><tr><th style={{ width: 60 }}>d12</th><th>Don del Loto Negro</th></tr></thead>
          <tbody>
            {cs2DonesLotoNegro.map(([n, ef]) => (
              <tr key={n} className={roll === Number(n) ? 'hl' : ''}>
                <td><b>{n}</b></td>
                <td>{ef}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function MonturaJineteSection() {
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2 style={{ marginTop: 0 }}>Monturas del Desierto y Carácter <span className="tag cs2">CS2</span></h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Tu montura inicial es un camello o caballo común de carácter <strong>Fiable</strong> o <strong>Adorable</strong>. Acude al llamarlo y nunca se espanta.
      </p>
      <div className="tablewrap" style={{ marginBottom: 14 }}>
        <table>
          <thead><tr><th>Montura</th><th>Coste</th><th>¿Se asusta?</th><th>Rareza</th><th>Propiedades</th></tr></thead>
          <tbody>
            {cs2Monturas.map((m) => (
              <tr key={m.id}>
                <td><b>{m.nombre}</b></td>
                <td>{m.coste}</td>
                <td>{m.seAsusta}</td>
                <td>{m.rareza}</td>
                <td>{m.prop}</td>
              </tr>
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
    </div>
  )
}

function DiosesAntiguosSection() {
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2 style={{ marginTop: 0 }}>Los Dioses Antiguos (Alineación diaria) <span className="tag cs3">CS3</span></h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Cada día tras completar un descanso, elige uno de los Dioses Antiguos hasta tu próximo descanso:
      </p>
      <div className="tablewrap">
        <table>
          <thead><tr><th style={{ width: 110 }}>Dios</th><th style={{ width: 90 }}>Alin.</th><th>Beneficio diario del Lobo de Mar</th></tr></thead>
          <tbody>
            {cs3Deidades.map((d) => (
              <tr key={d.nombre}><td><b>{d.nombre}</b></td><td>{d.al}</td><td>{d.bendicionLobo}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function PenitenciaVidenteSection() {
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2 style={{ marginTop: 0 }}>Penitencia del Vidente (1 natural) <span className="tag cs3">CS3</span></h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Si sacas un 1 natural al lanzar un conjuro, no puedes volver a lanzarlo hasta cumplir el sacrificio correspondiente:
      </p>
      <div className="tablewrap">
        <table>
          <thead><tr><th style={{ width: 70 }}>Círculo</th><th>Sacrificio requerido</th></tr></thead>
          <tbody>
            {cs3PenitenciaVidente.map(([r, ef]) => <tr key={r}><td><b>{r}</b></td><td>{ef}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Tabla({ cabecera, filas }) {
  return (
    <table>
      <thead><tr>{cabecera.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  )
}

function Clase() {
  const { id } = useParams()
  const { supps } = useSupplements()
  const all = getAllClases()
  const visible = getClases(supps)
  const c = all.find((x) => x.id === id)
  if (!c) return <Navigate to="/clases" />
  const pagerList = visible.some((x) => x.id === c.id) ? visible : all
  return (
    <article className="detail">
      <Link to="/clases" className="back">← Todas las clases</Link>
      <div className="detail-head">
        <img src={c.imagen} alt={c.nombre} />
        <div>
          <h1>
            {c.nombre}{' '}
            {c.source === 'cs1' && <span className="tag cs1" style={{ verticalAlign: 'middle' }}>CS1 · ¡Diablería!</span>}
            {c.source === 'cs2' && <span className="tag cs2" style={{ verticalAlign: 'middle' }}>CS2 · Arenas Rojas</span>}
            {c.source === 'cs3' && <span className="tag cs3" style={{ verticalAlign: 'middle' }}>CS3 · Sol de Medianoche</span>}
          </h1>
          <p className="lead">{c.resumen}</p>
          <dl>{c.stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>
      <h2>Habilidades</h2>
      {c.habilidades.map(([k, v]) => <p key={k}><strong>{k}.</strong> {v}</p>)}
      <h2>Talentos ({c.nombre}) (2d6)</h2>
      <Tabla cabecera={['2d6', 'Efecto']} filas={c.talentos} />
      {c.id === 'brujo' && <PatronesSection />}
      {c.id === 'ras-godai' && <DonesLotoNegroSection />}
      {c.id === 'jinete-desierto' && <MonturaJineteSection />}
      {c.id === 'lobo-de-mar' && <DiosesAntiguosSection />}
      {c.id === 'vidente' && <PenitenciaVidenteSection />}
      {c.conjuros && (
        <>
          <h2>{c.conjuros.titulo}</h2>
          <Tabla cabecera={['Nivel', '1º', '2º', '3º', '4º', '5º']} filas={c.conjuros.filas} />
          {(c.id === 'bruja' || c.id === 'caballero-san-ydris') && (
            <p className="hint" style={{ marginTop: 10 }}>
              <Link to="/conjuros" className="btn ghost sm">Ver lista completa de conjuros de Bruja →</Link>
            </p>
          )}
          {c.id === 'vidente' && (
            <p className="hint" style={{ marginTop: 10 }}>
              <Link to="/conjuros" className="btn ghost sm">Ver lista completa de conjuros de Vidente →</Link>
            </p>
          )}
        </>
      )}
      <Pager items={pagerList} id={id} base="clases" />
    </article>
  )
}

function Linaje() {
  const { id } = useParams()
  const l = linajes.find((x) => x.id === id)
  if (!l) return <Navigate to="/linajes" />
  return (
    <article className="detail">
      <Link to="/linajes" className="back">← Todos los linajes</Link>
      <div className="detail-head">
        <img src={l.imagen} alt={l.nombre} />
        <div>
          <h1>{l.nombre}</h1>
          <p className="lead">{l.resumen}</p>
          <dl>
            <div><dt>Idiomas</dt><dd>{l.idiomas}</dd></div>
            <div><dt>{l.rasgo[0]}</dt><dd>{l.rasgo[1]}</dd></div>
          </dl>
        </div>
      </div>
      <Pager items={linajes} id={id} base="linajes" />
    </article>
  )
}

function Pager({ items, id, base }) {
  const i = items.findIndex((x) => x.id === id)
  const prev = items[(i - 1 + items.length) % items.length]
  const next = items[(i + 1) % items.length]
  return (
    <div className="pager">
      <Link to={`/${base}/${prev.id}`}>← {prev.nombre}</Link>
      <Link to={`/${base}/${next.id}`}>{next.nombre} →</Link>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Lobby />} />
            <Route path="/unirse" element={<Lobby />} />
            <Route path="/clases" element={<ClasesGallery />} />
            <Route path="/clases/:id" element={<Clase />} />
            <Route path="/linajes" element={<Gallery titulo="Linajes" items={linajes} base="linajes" />} />
            <Route path="/linajes/:id" element={<Linaje />} />
            <Route path="/conjuros" element={<Conjuros />} />
            <Route path="/equipo" element={<Equipo />} />
            <Route path="/reglas" element={<Rules />} />
            <Route path="/bestiario" element={<Bestiary />} />
            <Route path="/tesoros" element={<Treasures />} />
            <Route path="/mj" element={<GMTools />} />
            <Route path="/creador" element={<Creator />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AuthProvider>
  )
}




