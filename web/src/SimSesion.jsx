import { useEffect, useRef, useState } from 'react'
import { ENTORNOS } from './combatGen'
import { ColumnasSesion } from './SimGraficos'
import SesionMuestra from './SimTablero'
import { PLANTILLAS, aMapaMotor, mapaDePlantilla, mapaVacio, resolverPosiciones } from './combatMapData'
import { MapaEditor } from './CombatMap'
import { leerEscenas, textoEscenas } from './listaMonstruos'
import AreaMonstruos from './SimAutocompletar'
import { MODOS_ENTRE_ESCENAS } from './combatSim'
import EditorGrupo from './SimEditorGrupo'
import { copiarTexto } from './copiar'
import { DescansoAuto } from './SimTacticas'
import SimFacciones from './SimFacciones'
import SimEventos from './SimEventos'
import { eventoValido } from './combatEventos'
import { informeSesionHtml } from './combatReport'

const KEY_CAMP = 'sombraoscura_sim_campana_v1'
const KEY_MODULOS = 'sombraoscura_sim_modulos_v1'
const KEY_ENTRE = 'sombraoscura_sim_entre_v1'
const KEY_MAPABASE = 'sombraoscura_sim_mapabase_v1'
const MAPAS_BASE = [['actual', 'El de la pestaña Mapa (si no está activado: campo abierto 12×6)'], ...Object.entries(PLANTILLAS).map(([k, v]) => [k, `${v.nombre} (${v.filas[0].length}×${v.filas.length})`]), ['grande', 'Campo abierto grande (12×6)'], ['ninguno', 'Ninguno (2 filas, todos en melee)']]
const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }
const pct = (x) => `${Math.round(x * 100)}%`
const num = (v, fb = 0) => {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? fb : n
}
const hhmm = (h) => (h >= 48 ? `${(h / 24).toFixed(1)} días` : `${h.toFixed(1)} h`)

function leerModulos() {
  try { const c = JSON.parse(localStorage.getItem(KEY_MODULOS) || '[]'); return Array.isArray(c) ? c : [] } catch { return [] }
}
// Tesoro de un encuentro: «errante» = 50% de llevar tesoro (lo dice la página de Tesoros); una guarida da N tiradas (N es criterio nuestro).
const TESOROS = [['ninguno', 'sin tesoro'], ['errante', 'errantes: 50%, 1 tirada'], ['1', '1 tirada'], ['2', '2 tiradas'], ['3', '3 tiradas']]
const tesoroDe = (t) => (t === 'errante' ? { tiradas: 1, prob: 0.5 } : ['1', '2', '3'].includes(t) ? { tiradas: parseInt(t, 10), prob: 1 } : null)
const mo = (x) => `${Math.round(x).toLocaleString('es')} mo`

function leerCampana() {
  try { const c = JSON.parse(localStorage.getItem(KEY_CAMP) || '[]'); return Array.isArray(c) ? c : [] } catch { return [] }
}

// Sesión de varios encuentros seguidos: se arma a mano, con el encuentro actual o sorteada por entorno,
// y se compara con y sin descansos para ver cuántos encuentros aguanta el grupo y dónde conviene parar.
export default function SimSesion({ reproducirAuto = false, paraCadena = null, escenarios, bestiario, grupo, pjs, opts, tarea, ocupado, resolverEscenario, mapaActual = null, retratos = {}, descansoAuto, setDescansoAuto, facciones = { asignacion: {}, enemistades: [] }, refuerzos = {}, onFacciones, onRefuerzos }) {
  const [campana, setCampana] = useState(leerCampana)
  const [res, setRes] = useState(null)
  const [cmp, setCmp] = useState(null)
  const [entorno, setEntorno] = useState('Bosque')
  const [cuantos, setCuantos] = useState('5')
  const [muestra, setMuestra] = useState(null)
  const refMuestra = useRef(null)
  const [polMuestra, setPolMuestra] = useState('auto')
  const [minRonda, setMinRonda] = useState('3')
  const [minSesion, setMinSesion] = useState('180')
  const [modulos, setModulos] = useState(leerModulos)
  const [nombreMod, setNombreMod] = useState('')
  const [entre, setEntre] = useState(() => { try { const v = localStorage.getItem(KEY_ENTRE); return MODOS_ENTRE_ESCENAS.some(([k]) => k === v) ? v : 'seguir' } catch { return 'seguir' } })
  const cambiarEntre = (v) => { setEntre(v); setRes(null); setCmp(null); setMuestra(null); try { localStorage.setItem(KEY_ENTRE, v) } catch { /* sin almacenamiento */ } }
  const [textoEsc, setTextoEsc] = useState('')
  const [editMapa, setEditMapa] = useState(null)
  const [corridas, setCorridas] = useState('100')
  const [mapaBase, setMapaBase] = useState(() => { try { const v = localStorage.getItem(KEY_MAPABASE); return MAPAS_BASE.some(([k]) => k === v) ? v : 'actual' } catch { return 'actual' } })
  const cambiarMapaBase = (v) => { setMapaBase(v); setRes(null); setCmp(null); setMuestra(null); try { localStorage.setItem(KEY_MAPABASE, v) } catch { /* sin almacenamiento */ } }
  const [avisoEsc, setAvisoEsc] = useState('')
  const refEsc = useRef(null)

  const guardar = (lista) => {
    setCampana(lista)
    setRes(null)
    setCmp(null)
    setMuestra(null)
    try { localStorage.setItem(KEY_CAMP, JSON.stringify(lista)) } catch { /* sin almacenamiento */ }
  }
  const mover = (i, d) => {
    const j = i + d
    if (j < 0 || j >= campana.length) return
    const l = [...campana]
    ;[l[i], l[j]] = [l[j], l[i]]
    guardar(l)
  }
  // Cada encuentro de la sesión puede traer su propio mapa (c.mapa, o el del escenario guardado). Los PJ entran en las posiciones
  // marcadas en ese mapa (o a la izquierda por defecto). Criterio nuestro: no se conserva la posición final del encuentro anterior.
  const fichasDe = (g) => [
    ...pjs.map((p) => ({ nombre: p.nombre, bando: 'pj' })),
    ...g.flatMap((x) => Array.from({ length: x.cantidad }, (_, i) => ({ nombre: x.cantidad > 1 ? `${x.monstruo.nombre} ${i + 1}` : x.monstruo.nombre, bando: 'monstruo' }))),
  ]
  const mapaBaseDe = () => {
    if (mapaBase === 'ninguno') return null
    if (mapaBase === 'actual') return mapaActual ? sinFondo(mapaActual) : mapaVacio(12, 6)
    if (mapaBase === 'grande') return mapaVacio(12, 6)
    return PLANTILLAS[mapaBase] ? mapaDePlantilla(mapaBase) : null
  }
  const resolver = (c) => {
    let r = null
    if (c.id) {
      const esc = escenarios.find((x) => x.id === c.id)
      if (!esc) return null
      r = { grupo: resolverEscenario(esc).grupo, nombre: esc.nombre, mapaUi: esc.usarMapa && esc.mapa?.terreno ? esc.mapa : null }
    } else {
      const g = (c.grupo || []).map((x) => ({ monstruo: bestiario.find((m) => m.id === x.id), cantidad: x.cantidad })).filter((x) => x.monstruo)
      if (!g.length) return null
      r = { grupo: g, nombre: c.nombre, mapaUi: null }
    }
    if (c.mapa?.terreno) r.mapaUi = c.mapa // el mapa asignado a mano gana sobre el del escenario
    if (c.sinMapa) r.mapaUi = null
    // Mapa de la sesión (criterio nuestro): las escenas sin mapa propio usan el elegido en «Mapa y reglas de la sesión», para que se animen y se posicionen como un encuentro suelto.
    const propio = !!r.mapaUi
    if (!r.mapaUi && !c.sinMapa) r.mapaUi = mapaBaseDe()
    r.deLaSesion = !propio && !!r.mapaUi
    return { grupo: r.grupo, nombre: r.nombre, mapaUi: r.mapaUi, deLaSesion: r.deLaSesion, mapa: r.mapaUi ? aMapaMotor(r.mapaUi, fichasDe(r.grupo)) : null }
  }
  const sinFondo = (m) => (m ? { cols: m.cols, rows: m.rows, terreno: m.terreno, pos: m.pos || {} } : null) // la imagen de fondo no se guarda en la campaña (pesa)
  const nombreDe = (c) => resolver(c)?.nombre || '(encuentro no disponible)'
  const guardarModulos = (lista) => {
    setModulos(lista)
    try { localStorage.setItem(KEY_MODULOS, JSON.stringify(lista)) } catch { /* sin almacenamiento */ }
  }
  const guardarModulo = (e) => {
    e.preventDefault()
    const nombre = nombreMod.trim()
    if (!nombre || !campana.length) return
    guardarModulos([...modulos.filter((m) => m.nombre !== nombre), { id: `m${Date.now().toString(36)}`, nombre, lista: campana, entre }])
    setNombreMod('')
  }
  const sesionOpts = () => ({ ...opts, minPorRonda: Math.max(1, num(minRonda, 3)), minSesion: Math.max(30, num(minSesion, 180)), entreEscenas: entre })
  const armar = () => campana.map((c) => {
    const r = resolver(c)
    return r ? { ...r, descansoDespues: !!c.descanso, entre: c.entre || 'global', minutos: num(c.minutos, 0), tesoro: tesoroDe(c.tesoro), eventos: (c.eventos || []).filter(eventoValido) } : null
  }).filter(Boolean)

  const pegarEscenas = (reemplazar) => {
    const r = leerEscenas(textoEsc, bestiario)
    if (r.escenas.length) {
      const nuevas = r.escenas.map((e) => ({ grupo: e.grupo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad })), nombre: e.nombre, descanso: false, minutos: 10 }))
      guardar(reemplazar ? nuevas : [...campana, ...nuevas])
    }
    const msg = []
    if (r.escenas.length) msg.push(`${reemplazar ? 'Cadena armada' : 'Agregadas'}: ${r.escenas.length} escena${r.escenas.length === 1 ? '' : 's'}.`)
    if (r.aproximados.length) msg.push(`Interpreté: ${r.aproximados.join('; ')}.`)
    if (r.ambiguos.length) msg.push(`Ambiguos, escribí el nombre completo: ${r.ambiguos.join('; ')}.`)
    if (r.noReconocidos.length) msg.push(`No reconocí: ${r.noReconocidos.join(', ')}.`)
    if (!msg.length) msg.push('No encontré monstruos en el texto.')
    setAvisoEsc(msg.join(' '))
    if (r.escenas.length && !r.noReconocidos.length && !r.ambiguos.length) setTextoEsc('')
  }
  const copiarEscenas = async () => {
    const escenas = campana.map((c) => resolver(c)).filter(Boolean).map((r) => ({ nombre: r.nombre, grupo: r.grupo }))
    const t = textoEscenas(escenas)
    setTextoEsc(t)
    await new Promise((r) => setTimeout(r, 0))
    const r = await copiarTexto(t, refEsc.current)
    setAvisoEsc(r === 'ok' ? 'Cadena copiada al portapapeles.' : 'El navegador no dejó copiar solo: el texto quedó seleccionado en el cuadro, apretá Ctrl+C (o ⌘+C).')
  }
  // Edita los monstruos de una escena. Si venía de un escenario guardado se copia a la cadena (con su mapa) para no tocar el original.
  const editarGrupo = (i, nuevo) => {
    const c = campana[i]
    const r = resolver(c)
    const auto = !c.nombre || /^\d+× /.test(c.nombre)
    const ids = nuevo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad }))
    const base = c.id ? { ...c, id: undefined, mapa: c.mapa || (r?.mapaUi ? sinFondo(r.mapaUi) : null), nombre: r?.nombre } : c
    guardar(campana.map((x, k) => (k === i ? { ...base, grupo: ids, nombre: auto && !c.id ? nuevo.map((g) => `${g.cantidad}× ${g.monstruo.nombre}`).join(', ') : base.nombre } : x)))
  }
  // Escenas que llegan pegadas desde la pestaña Encuentro (texto con encabezados): se agregan al final de la cadena.
  const ultimaCadena = useRef(null)
  useEffect(() => {
    if (!paraCadena || ultimaCadena.current === paraCadena.n) return
    ultimaCadena.current = paraCadena.n
    guardar([...campana, ...paraCadena.escenas.map((e) => ({ grupo: e.grupo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad })), nombre: e.nombre, descanso: false, minutos: 10 }))])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paraCadena])
  const agregarActual = () => {
    if (!grupo.length) return
    guardar([...campana, { grupo: grupo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad })), nombre: grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', '), descanso: false, minutos: 10, mapa: sinFondo(mapaActual) }])
  }
  const generarSesion = () => tarea('Armando la sesión…', 'generarSesion', { pjs, entorno, bestiario, opts, semilla: opts.semilla, cantidad: Math.max(1, Math.min(12, num(cuantos, 5))) }, (lista) => {
    if (!lista.length) return
    guardar(lista.map((e) => ({ grupo: e.grupo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad })), nombre: e.nombre, descanso: false, minutos: 10 })))
  })
  // Con «Reproducir en el mapa al simular» activado, antes de calcular los números se arma una sesión de muestra y se anima la campaña entera.
  const correr = async () => {
    const encuentros = armar()
    if (!encuentros.length || !pjs.length) return
    if (reproducirAuto) await verMuestra('plan', true)
    tarea('Simulando la campaña…', 'simularCampana', { pjs, encuentros, opts: { ...sesionOpts(), n: Math.max(10, Math.min(2000, num(corridas, 100))) } }, (r) => setRes({ ...r, nombres: encuentros.map((e) => e.nombre) }))
  }
  const comparar = async () => {
    const encuentros = armar()
    if (encuentros.length < 2 || !pjs.length) return
    if (reproducirAuto) await verMuestra('auto', true)
    tarea('Comparando con y sin descanso…', 'compararSesion', { pjs, encuentros, opts: { ...sesionOpts(), n: Math.min(opts.n, 400) } }, (r) => setCmp({ ...r, nombres: encuentros.map((e) => e.nombre) }))
  }

  const verMuestra = (politica = polMuestra, auto = false) => {
    const encuentros = armar()
    if (!encuentros.length || !pjs.length) return Promise.resolve()
    const semilla = opts.semilla ?? Math.floor(Math.random() * 1e9)
    return tarea('Simulando una sesión…', 'simularSesionMuestra', { pjs, encuentros, opts: { ...sesionOpts(), semilla, descanso: politica } }, (r) => {
      setMuestra({ ...r, nombres: encuentros.map((e) => e.nombre), mapas: encuentros.map((e) => e.mapaUi), auto, id: Date.now() })
      setTimeout(() => refMuestra.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    })
  }

  const pol = cmp?.politicas || []
  const fila = (etiqueta, f) => <tr><th scope="row" style={{ textAlign: 'left' }}>{etiqueta}</th>{pol.map((p) => <td key={p.clave}>{f(p.resumen)}</td>)}</tr>

  return (
    <>
      <style>{`
.sim-sec { margin: 16px 0 6px; padding-bottom: 4px; border-bottom: 1px solid var(--line); display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap }
.sim-sec small { font-weight: 400; opacity: .75; font-size: 12px }
.sim-escenas { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr)); margin-top: 8px }
.sim-card-esc { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; background: rgba(255,255,255,.02); display: grid; gap: 6px; align-content: start; min-width: 0 }
.sim-card-cab { display: flex; gap: 6px; align-items: center }
.sim-card-cab b { flex: 1 1 auto; min-width: 0 }
.sim-card-opc { display: flex; gap: 6px 12px; flex-wrap: wrap; align-items: center; font-size: 13px }
.sim-card-mapa { display: flex; gap: 6px; flex-wrap: wrap; align-items: center }
.sim-insignia { font-size: 12px; padding: 1px 8px; border-radius: 10px; border: 1px solid var(--line) }
.sim-insignia.aviso { border-color: #d9b44a; color: #d9b44a }
.sim-fichas-res { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)) }
.sim-fichas-res > div { border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; display: grid; gap: 2px }
.sim-fichas-res b { font-size: 1.15rem }
.sim-fichas-res span { font-size: 12px; opacity: .8 }
.sim-acciones-ses { position: sticky; bottom: 0; background: #15111a; padding: 8px 0; z-index: 3; border-top: 1px solid var(--line) }
`}</style>
      <h3>Sesión o aventura (varios encuentros seguidos)</h3>
      <p className="hint">Encadená encuentros: el desgaste se arrastra (PG, conjuros perdidos, pociones, munición) hasta que el grupo descansa, con los PJ de la pestaña Grupo. Seguí los tres pasos: <b>1. Escenas</b>, <b>2. Mapa y reglas de la sesión</b> y <b>3. Simular</b>.</p>
      <details><summary>Cómo funciona</summary><p className="hint">Encadená encuentros: el desgaste se arrastra (PG, conjuros perdidos, pociones, munición) hasta que el grupo descansa. Usa los PJ de arriba. Cada encuentro puede tener su propio mapa por zonas (el de un escenario guardado, o el mapa actual asignado con «🗺»): se simula y se anima sobre ese mapa. Podés sumar escenarios guardados, el encuentro actual o sortear la sesión completa de un entorno. Si le asignás tesoro a cada encuentro y guardás la lista como módulo, simulás una aventura completa: probabilidad de terminarla, tesoro y cuántas sesiones de mesa rinde.</p></details>
      <h4 className="sim-sec">1. Escenas <small>{campana.length ? `${campana.length} en la cadena` : 'todavía no hay ninguna'}</small></h4>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {escenarios.length > 0 && (
          <select aria-label="Agregar escenario" style={inp} value="" onChange={(e) => { if (e.target.value) guardar([...campana, { id: e.target.value, descanso: false, minutos: 10 }]) }}>
            <option value="">Agregar escenario guardado…</option>
            {escenarios.map((esc) => <option key={esc.id} value={esc.id}>{esc.nombre}</option>)}
          </select>
        )}
        <button type="button" className="btn ghost sm" onClick={agregarActual} disabled={!grupo.length}>Agregar el encuentro actual</button>
        {campana.length > 0 && <button type="button" className="btn ghost sm" onClick={() => guardar([])}>Vaciar</button>}
        {campana.length > 0 && mapaActual && <button type="button" className="btn ghost sm" onClick={() => guardar(campana.map((x) => ({ ...x, mapa: sinFondo(mapaActual), sinMapa: false })))} title="Criterio nuestro: los PJ y monstruos entran por los lados del mapa actual en cada encuentro">🗺 Usar el mapa actual en todos</button>}
      </div>
      <details style={{ marginTop: 6 }}>
        <summary>Definir las escenas con texto (pegar o copiar)</summary>
        <div className="hint" style={{ lineHeight: 1.6 }}>
          <b>Formato:</b> cada escena es un encuentro de la cadena; cada monstruo se escribe <code>cantidad Monstruo</code> (como en la lista del encuentro: <code>3 Goblin</code>, <code>Goblin x3</code>, <code>Goblin</code> = 1). <b>El número de escena es el orden en que las escribís</b>: la primera es la 1, la segunda la 2, etc. (los avisos dicen «escena N» con ese número). El nombre de la escena es opcional; si no lo ponés se nombra con sus monstruos.
          <p style={{ margin: '6px 0 2px' }}><b>1. Una escena por línea</b> (nombre opcional antes de los dos puntos):</p>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{'Entrada: 3 Goblin, 1 Chamán Goblin\nEscena 2: 4 Esqueleto, 1 Espectro\n1 Minotauro'}</pre>
          <p style={{ margin: '6px 0 2px' }}><b>2. Con encabezado</b> (<code>#</code> o <code>[Nombre]</code>) y un monstruo por línea:</p>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{'# Cripta\n4 Esqueleto\n1 Espectro\n\n# Guarida\n1 Minotauro'}</pre>
          <p style={{ margin: '6px 0 2px' }}><b>3. Bloques</b> separados por una línea en blanco (sin nombre):</p>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{'3 Goblin\n1 Ogro\n\n1 Minotauro'}</pre>
          <p style={{ margin: '6px 0 0' }}>«Escena 2:» o «1)» al principio sirven solo de nombre o numeración visual: el orden real es el del texto. Quedan guardadas con la sesión y podés guardarlas como módulo.</p>
        </div>
        <AreaMonstruos areaRef={refEsc} bestiario={bestiario} aria-label="Escenas en texto" rows={6} style={{ ...inp, width: '100%' }} placeholder={'Entrada: 3 Goblin\nCripta: 4 Esqueleto, 1 Espectro\nGuarida: 1 Minotauro'} value={textoEsc} onChange={(e) => setTextoEsc(e.target.value)} />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          <button type="button" className="btn ghost sm" onClick={() => pegarEscenas(true)} disabled={!textoEsc.trim()}>Armar la cadena con este texto</button>
          <button type="button" className="btn ghost sm" onClick={() => pegarEscenas(false)} disabled={!textoEsc.trim()}>Agregar a la cadena</button>
          <button type="button" className="btn ghost sm" onClick={copiarEscenas} disabled={!campana.length}>Copiar la cadena actual</button>
        </div>
        {avisoEsc && <p className="hint" role="status">{avisoEsc}</p>}
      </details>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
        <select aria-label="Entorno de la sesión" style={inp} value={entorno} onChange={(e) => setEntorno(e.target.value)}>{ENTORNOS.map((e) => <option key={e} value={e}>{e}</option>)}</select>
        <label>encuentros <input style={{ ...inp, width: 56 }} type="number" min="1" max="12" value={cuantos} onChange={(e) => setCuantos(e.target.value)} /></label>
        <button type="button" className="btn ghost sm" onClick={generarSesion} disabled={!pjs.length || !!ocupado}>Sortear sesión «Justa» (reemplaza la lista)</button>
      </div>
      {!campana.length && <p className="hint">Sumá escenarios guardados, el encuentro actual, escribí las escenas con texto o sorteá una sesión «Justa».</p>}
      <div className="sim-escenas">
        {campana.map((c, i) => (
          <div key={`${c.id || c.nombre}${i}`} className="sim-card-esc">
            <div className="sim-card-cab">
              <b>{i + 1}. {nombreDe(c)}</b>
              <button type="button" className="btn ghost sm" onClick={() => mover(i, -1)} aria-label="Subir" disabled={i === 0}>↑</button>
              <button type="button" className="btn ghost sm" onClick={() => mover(i, 1)} aria-label="Bajar" disabled={i === campana.length - 1}>↓</button>
              <button type="button" className="btn ghost sm" onClick={() => guardar(campana.filter((_, k) => k !== i))} aria-label="Quitar de la campaña">✕</button>
            </div>
            <details style={{ flexBasis: '100%' }}>
              <summary>Monstruos ({(resolver(c)?.grupo || []).reduce((n, x) => n + x.cantidad, 0)}): editar, cambiar o quitar</summary>
              <EditorGrupo grupo={resolver(c)?.grupo || []} bestiario={bestiario} onChange={(g) => editarGrupo(i, g)} vacio="Esta escena no tiene monstruos." />
            </details>
            <SimEventos eventos={c.eventos || []} etiqueta={` de la escena ${i + 1}`} onChange={(ev) => guardar(campana.map((x, k) => (k === i ? { ...x, eventos: ev } : x)))} />
            <div className="sim-card-opc">
            <label>entre escenas <select aria-label={`Entre escenas tras el encuentro ${i + 1}`} style={inp} value={c.entre || 'global'} onChange={(e) => guardar(campana.map((x, k) => (k === i ? { ...x, entre: e.target.value } : x)))}><option value="global">como la sesión</option>{MODOS_ENTRE_ESCENAS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
            <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={!!c.descanso} onChange={(e) => guardar(campana.map((x, k) => (k === i ? { ...x, descanso: e.target.checked } : x)))} /> descansar después (1 ración, 8 h)</label>
            <label>min de exploración <input style={{ ...inp, width: 64 }} type="number" min="0" value={c.minutos} onChange={(e) => guardar(campana.map((x, k) => (k === i ? { ...x, minutos: e.target.value } : x)))} /></label>
            <label>tesoro <select style={inp} value={c.tesoro || 'ninguno'} onChange={(e) => guardar(campana.map((x, k) => (k === i ? { ...x, tesoro: e.target.value } : x)))}>{TESOROS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
            </div>
            {(() => {
              const r = resolver(c)
              return (
                <div className="sim-card-mapa">
                  <span className={`sim-insignia${r?.mapaUi ? '' : ' aviso'}`} title={r?.mapaUi ? `${r.mapaUi.cols}×${r.mapaUi.rows} zonas` : 'Sin mapa: todos pelean a rango melee y las fichas se amontonan en 2 filas'}>{r?.mapaUi ? `🗺 ${r.deLaSesion ? 'mapa de la sesión' : 'mapa propio'} ${r.mapaUi.cols}×${r.mapaUi.rows}` : '⚠ sin mapa (2 filas, melee)'}</span>
                  {mapaActual && <button type="button" className="btn ghost sm" onClick={() => guardar(campana.map((x, k) => (k === i ? { ...x, mapa: sinFondo(mapaActual), sinMapa: false } : x)))} title="Asigna a este encuentro el mapa que tenés en la pestaña Mapa (sin la imagen de fondo)">🗺 Usar el mapa actual</button>}
                  <button type="button" className="btn ghost sm" aria-expanded={editMapa === i} onClick={() => setEditMapa(editMapa === i ? null : i)} title="Cambiá el tamaño y el terreno del mapa de esta escena y ubicá a los PJ y a los monstruos">✎ Editar mapa y posiciones</button>
                  {r?.mapaUi && <button type="button" className="btn ghost sm" onClick={() => guardar(campana.map((x, k) => (k === i ? { ...x, mapa: null, sinMapa: true } : x)))}>Sin mapa</button>}
                  {!r?.mapaUi && c.sinMapa && <button type="button" className="btn ghost sm" onClick={() => guardar(campana.map((x, k) => (k === i ? { ...x, sinMapa: false } : x)))}>Usar el mapa de la sesión</button>}
                  {editMapa === i && r && (() => {
                    const mapaEd = r.mapaUi ? { ...r.mapaUi, pos: r.mapaUi.pos || {} } : mapaDePlantilla('abierto')
                    const fichas = fichasDe(r.grupo)
                    return (
                      <div style={{ flexBasis: '100%', border: '1px solid var(--line)', borderRadius: 8, padding: 8 }}>
                        <p className="hint" style={{ margin: '0 0 6px' }}>Mapa de la escena «{r.nombre}»: elegí el tamaño y el terreno, y arrastrá las fichas (o tocá una ficha y luego una zona) para ubicar a cada PJ y monstruo. Es el mismo editor de la pestaña Mapa; se guarda en esta escena (sin la imagen de fondo).</p>
                        <MapaEditor mapa={mapaEd} setMapa={(m) => guardar(campana.map((x, k) => (k === i ? { ...x, mapa: sinFondo(m), sinMapa: false } : x)))} fichas={fichas} posiciones={resolverPosiciones(mapaEd, fichas)} retratos={retratos} />
                        <button type="button" className="btn ghost sm" onClick={() => setEditMapa(null)}>Cerrar el editor</button>
                      </div>
                    )
                  })()}
                </div>
              )
            })()}
          </div>
        ))}
      </div>
      <h4 className="sim-sec">2. Mapa y reglas de la sesión</h4>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label className="row" style={{ gap: 6, alignItems: 'center' }}><b>Mapa de las escenas sin mapa propio</b>
          <select aria-label="Mapa de la sesión" style={inp} value={mapaBase} onChange={(e) => cambiarMapaBase(e.target.value)}>
            {MAPAS_BASE.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
        <span className="hint" style={{ margin: 0 }}>Criterio nuestro: así las escenas pegadas o sorteadas se animan y se posicionan como un encuentro suelto. Cada escena puede tener el suyo con «✎ Editar mapa y posiciones».{mapaBase === 'actual' && !mapaActual ? ' Ahora no hay mapa activado en la pestaña Mapa: esas escenas usan un campo abierto de 12×6.' : ''}</span>
      </div>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
        <label className="row" style={{ gap: 6, alignItems: 'center' }}><b>Entre escenas</b>
          <select aria-label="Qué pasa entre escenas" style={inp} value={entre} onChange={(e) => cambiarEntre(e.target.value)}>
            {MODOS_ENTRE_ESCENAS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
        <span className="hint" style={{ margin: 0 }}>Criterio nuestro: es una recuperación entre escenas que no gasta tiempo, raciones ni antorchas; los descansos de las Reglas (8 h, 1 ración) se marcan aparte en cada escena. Cada escena puede tener su propio modo.</span>
      </div>
      {onFacciones && (() => {
        // Una sola configuración de facciones y refuerzos para el encuentro suelto y para la sesión: se edita acá o en la pestaña Encuentro, es la misma.
        const vistos = new Map()
        campana.map((c) => resolver(c)).filter(Boolean).forEach((r) => r.grupo.forEach((x) => { const v = vistos.get(x.monstruo.id); vistos.set(x.monstruo.id, { monstruo: x.monstruo, cantidad: Math.max(v?.cantidad || 0, x.cantidad) }) }))
        return (
          <div style={{ marginTop: 8 }}>
            <SimFacciones grupo={[...vistos.values()]} facciones={facciones} refuerzos={refuerzos} onFacciones={(f) => { onFacciones(f); setRes(null); setCmp(null) }} onRefuerzos={(r) => { onRefuerzos(r); setRes(null); setCmp(null) }} />
            <p className="hint" style={{ margin: '4px 0 0' }}>Es la misma configuración que la de la pestaña Encuentro: vale para todas las escenas (los refuerzos entran en esa ronda de cada escena donde aparezca el monstruo). Se listan los monstruos de todas las escenas, con la mayor cantidad en que aparece cada uno.</p>
          </div>
        )
      })()}
      {campana.length > 0 && (
        <details style={{ marginTop: 8 }} open>
          <summary>Aventura: tesoro, tiempo y módulos</summary>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '6px 0' }}>
            <label>tesoro en todos <select aria-label="Tesoro en todos los encuentros" style={inp} value="" onChange={(e) => { if (e.target.value) guardar(campana.map((x) => ({ ...x, tesoro: e.target.value === '-' ? 'ninguno' : e.target.value }))) }}><option value="">elegir…</option>{TESOROS.map(([k, t]) => <option key={k} value={k === 'ninguno' ? '-' : k}>{t}</option>)}</select></label>
            <label title="Minutos reales de mesa por ronda de combate (criterio nuestro)">min de mesa por ronda <input style={{ ...inp, width: 56 }} type="number" min="1" value={minRonda} onChange={(e) => { setMinRonda(e.target.value); setRes(null); setCmp(null) }} /></label>
            <label title="Duración de una sesión de juego (criterio nuestro)">sesión de <input style={{ ...inp, width: 64 }} type="number" min="30" step="30" value={minSesion} onChange={(e) => { setMinSesion(e.target.value); setRes(null); setCmp(null) }} /> min</label>
          </div>
          <form onSubmit={guardarModulo} className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <input style={{ ...inp, width: 180 }} placeholder="Nombre del módulo" value={nombreMod} onChange={(e) => setNombreMod(e.target.value)} />
            <button type="submit" className="btn ghost sm">Guardar lista como módulo</button>
          </form>
          <p className="hint" style={{ margin: '4px 0 0' }}>Los peligros de la pestaña Reglas se aplican a cada encuentro de la lista. El tesoro sale de las tablas de Tesoros según el NV más alto del encuentro (la tabla 0-3, 4-6, 7-9 o 10+); los errantes llevan tesoro la mitad de las veces (lo dice esa página). Cuántas tiradas da una guarida, la conversión 1 mo = 10 mp = 100 mc, los minutos de mesa por ronda y la duración de la sesión son criterio nuestro.</p>
        </details>
      )}
      {modulos.length > 0 && (
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
          <select aria-label="Cargar módulo" style={inp} value="" onChange={(e) => { const m = modulos.find((x) => x.id === e.target.value); if (m) { guardar(m.lista); if (m.entre) cambiarEntre(m.entre) } }}>
            <option value="">Cargar un módulo guardado…</option>
            {modulos.map((m) => <option key={m.id} value={m.id}>{m.nombre} ({m.lista.length} encuentros)</option>)}
          </select>
          <select aria-label="Borrar módulo" style={inp} value="" onChange={(e) => { if (e.target.value) guardarModulos(modulos.filter((x) => x.id !== e.target.value)) }}>
            <option value="">Borrar un módulo…</option>
            {modulos.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </select>
        </div>
      )}
      {campana.length > 0 && (
        <>
        <h4 className="sim-sec">3. Simular</h4>
        <div className="row sim-acciones-ses" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn ghost" onClick={comparar} disabled={!pjs.length || campana.length < 2 || !!ocupado}>Comparar con y sin descanso</button>
          <span className="row" style={{ gap: 6, alignItems: 'center' }}>
            <button type="button" className="btn" onClick={correr} disabled={!pjs.length || !!ocupado} title="Corre la aventura entera con los descansos y eventos que marcaste y cuenta cuántas veces sobrevive el grupo y en qué escena cae">Correr la aventura</button>
            <input aria-label="Cantidad de corridas" type="number" min="10" max="2000" step="50" style={{ ...inp, width: 72 }} value={corridas} onChange={(e) => { setCorridas(e.target.value); setRes(null) }} /> veces
          </span>
          <span className="row" style={{ gap: 6, alignItems: 'center' }}>
            <select aria-label="Descansos de la sesión de muestra" style={inp} value={polMuestra} onChange={(e) => setPolMuestra(e.target.value)}>
              <option value="auto">Descansar cuando haga falta</option>
              <option value="sin">Sin descanso</option>
              <option value="siempre">Descansar tras cada encuentro</option>
              <option value="plan">Mis descansos marcados</option>
            </select>
            {polMuestra === 'auto' && descansoAuto && setDescansoAuto && <DescansoAuto valor={descansoAuto} setValor={setDescansoAuto} />}
            <button type="button" className="btn ghost" onClick={() => verMuestra()} disabled={!pjs.length || !!ocupado}>Ver una sesión de muestra</button>
          </span>
        </div>
        </>
      )}
      {muestra && <div ref={refMuestra}><SesionMuestra key={muestra.id} autoInicio={!!muestra.auto} pasos={muestra.pasos} nombres={muestra.nombres} mapas={muestra.mapas} retratos={retratos} /></div>}

      {cmp && (
        <div style={{ marginTop: 10 }}>
          <h4 style={{ margin: '8px 0' }}>Sesión completa: con y sin descanso</h4>
          <ColumnasSesion politicas={pol} encuentros={cmp.encuentros} />
          <div className="tablewrap">
            <table>
              <thead><tr><th />{pol.map((p) => <th key={p.clave} title={p.nota || ''}>{p.nombre}</th>)}</tr></thead>
              <tbody>
                {fila('Superan toda la sesión', (r) => pct(r.completas))}
                {fila('Encuentros superados (media)', (r) => `${r.superadosProm.toFixed(1)} de ${cmp.encuentros}`)}
                {fila('Sin ninguna baja', (r) => pct(r.sinBajas))}
                {fila('Rondas de combate (media)', (r) => r.rondasProm.toFixed(0))}
                {fila('Tiempo de juego', (r) => hhmm(r.horasProm))}
                {fila('Antorchas', (r) => r.recursos.antorchas.toFixed(1))}
                {fila('Raciones', (r) => r.recursos.raciones.toFixed(1))}
                {fila('Descansos', (r) => r.recursos.descansos.toFixed(1))}
                {fila('Pociones gastadas', (r) => r.recursos.pociones.toFixed(2))}
                {fila('Tesoro hallado (media)', (r) => mo(r.oro.prom))}
                {fila('Sesiones de mesa', (r) => `${r.sesiones.prom.toFixed(1)} (${r.sesiones.p10.toFixed(1)}–${r.sesiones.p90.toFixed(1)})`)}
                {fila('Conjuros perdidos', (r) => r.recursos.conjurosPerdidos.toFixed(2))}
              </tbody>
            </table>
          </div>
          <h4 style={{ margin: '12px 0 4px' }}>Dónde cae el grupo y con cuántos PG llega</h4>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Encuentro</th>{pol.map((p) => <th key={p.clave}>{p.nombre}</th>)}</tr></thead>
              <tbody>
                {cmp.nombres.map((nom, e) => (
                  <tr key={e}>
                    <th scope="row" style={{ textAlign: 'left' }}>{e + 1}. {nom}</th>
                    {pol.map((p) => <td key={p.clave}>llegan con {pct(p.resumen.porEncuentro[e].pgAlLlegar)} de PG · caen {pct(p.resumen.caida[e])}</td>)}
                  </tr>
                ))}
                <tr><th scope="row" style={{ textAlign: 'left' }}>Terminan la sesión</th>{pol.map((p) => <td key={p.clave}>{pct(p.resumen.caida[cmp.encuentros])}</td>)}</tr>
              </tbody>
            </table>
          </div>
          {cmp.unSolo.length > 0 && (
            <>
              <h4 style={{ margin: '12px 0 4px' }}>Dónde conviene descansar (un solo descanso)</h4>
              <div className="tablewrap">
                <table>
                  <thead><tr><th>Descansar después de…</th><th>Superan la sesión</th><th>Encuentros superados</th></tr></thead>
                  <tbody>
                    {cmp.unSolo.map((u) => (
                      <tr key={u.despuesDe} style={u === cmp.mejorUno ? { fontWeight: 700 } : undefined}>
                        <td>{u.despuesDe + 1}. {cmp.nombres[u.despuesDe]}{u === cmp.mejorUno ? ' ← mejor' : ''}</td>
                        <td>{pct(u.resumen.completas)}</td>
                        <td>{u.resumen.superadosProm.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {cmp.mejorUno && <p style={{ margin: '6px 0' }}>Con un solo descanso, lo mejor es parar tras el encuentro <b>{cmp.mejorUno.despuesDe + 1}</b>: la sesión completa pasa de {pct(pol[0].resumen.completas)} (sin descanso) a {pct(cmp.mejorUno.resumen.completas)}.</p>}
            </>
          )}
          <p className="hint">Aproximaciones: «descansar cuando haga falta» es criterio nuestro (media de PG bajo 60% o la mitad de los conjuros gastados); cada descanso son 8 horas, 1 ración por PJ y 3 antorchas de fogata, sin interrupciones, según la pestaña Reglas. Si el grupo cae, la sesión termina ahí. Los resultados usan los mismos dados simulados en cada política, así que son comparables entre sí.</p>
        </div>
      )}

      {res && (() => {
        const E = res.porEncuentro.length
        const caida = res.caida.slice(0, E)
        const peor = caida.reduce((m, v, k) => (v > m.v ? { v, k } : m), { v: 0, k: -1 })
        const maxCaida = Math.max(0.0001, ...caida)
        const hayEv = res.porEncuentro.some((e) => e.evento)
        const abrirResumen = () => {
          const html = informeSesionHtml({ res, grupo: pjs.map((p) => `${p.nombre}${p.clase ? ` (${p.clase})` : ''}`), reglas: { entre: (MODOS_ENTRE_ESCENAS.find(([k]) => k === entre) || [])[1] }, imprimir: true })
          const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
          const w = window.open(url, '_blank')
          if (!w) setAvisoEsc('El navegador bloqueó la ventana del resumen: permití las ventanas emergentes.')
          setTimeout(() => URL.revokeObjectURL(url), 60000)
        }
        return (
          <div style={{ marginTop: 10 }} className="sim-resultado">
            <h4 className="sim-sec">Resultado de {res.n} corridas de la aventura</h4>
            <div className="sim-fichas-res">
              <div><b>{pct(res.completas)}</b><span>el grupo supera toda la aventura</span></div>
              <div><b>{pct(res.sinBajas)}</b><span>la termina sin ninguna baja</span></div>
              <div><b>{peor.k >= 0 && peor.v > 0 ? `${peor.k + 1}. ${res.nombres[peor.k]}` : '—'}</b><span>{peor.k >= 0 && peor.v > 0 ? `escena donde más cae (${pct(peor.v)})` : 'el grupo no cae en ninguna escena'}</span></div>
              <div><b>{res.superadosProm.toFixed(1)} / {E}</b><span>escenas superadas de media</span></div>
            </div>
            <h5 style={{ margin: '10px 0 4px' }}>¿En qué escena suelen caer?</h5>
            {caida.map((v, i) => (
              <div key={i} className="row" style={{ gap: 8, alignItems: 'center', margin: '2px 0' }}>
                <span style={{ width: 190, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i + 1}. {res.nombres[i]}</span>
                <span style={{ flex: 1, background: 'var(--line)', borderRadius: 4, height: 12, overflow: 'hidden' }}><span style={{ display: 'block', width: `${(v / maxCaida) * 100}%`, minWidth: v > 0 ? 3 : 0, height: '100%', background: '#d9534f' }} /></span>
                <span style={{ width: 48, textAlign: 'right', fontSize: 13 }}>{pct(v)}</span>
              </div>
            ))}
            <div className="row" style={{ gap: 8, alignItems: 'center', margin: '2px 0' }}><span style={{ width: 190, fontSize: 13 }}>Terminan la aventura</span><span style={{ flex: 1, background: 'var(--line)', borderRadius: 4, height: 12, overflow: 'hidden' }}><span style={{ display: 'block', width: `${res.caida[E] * 100}%`, height: '100%', background: '#4caf7a' }} /></span><span style={{ width: 48, textAlign: 'right', fontSize: 13 }}>{pct(res.caida[E])}</span></div>
            <div className="row" style={{ gap: 8, alignItems: 'center', margin: '12px 0 4px', flexWrap: 'wrap' }}>
              <h5 style={{ margin: 0 }}>Resumen por escena</h5>
              <button type="button" className="btn ghost sm" onClick={abrirResumen} title="Abre el resumen con el diálogo de impresión: elegí «Guardar como PDF»">Exportar en PDF</button>
            </div>
            <div className="tablewrap">
              <table>
                <thead><tr><th>Escena</th><th>Llegan</th><th>La superan</th><th>PG al llegar</th><th>Desgaste</th><th>Bajas</th><th>Rondas</th><th>Pociones / disparos / conjuros perdidos</th>{hayEv && <th>Evento tras la escena</th>}</tr></thead>
                <tbody>
                  {res.porEncuentro.map((e, i) => (
                    <tr key={i}>
                      <td>{i + 1}. {res.nombres[i]}{e.descansa > 0 ? ` · descansan ${pct(e.descansa)}` : ''}</td>
                      <td>{pct(e.llega)}</td><td>{pct(e.gana)}</td><td>{pct(e.pgAlLlegar)}</td>
                      <td>−{pct(e.pgPerdidos)}</td><td>{e.bajas.toFixed(2)}</td><td>{e.rondas.toFixed(1)}</td>
                      <td>{e.pociones.toFixed(2)} / {e.disparos.toFixed(1)} / {e.conjurosPerdidos.toFixed(2)}</td>
                      {hayEv && <td>{e.evento ? `−${pct(e.evento.pgPerdidos)} PG · ${e.evento.bajas.toFixed(2)} bajas · fallan ${pct(e.evento.fallos)} · ${e.evento.conjuros.toFixed(2)} conjuros` : '—'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint" style={{ margin: '4px 0' }}>Desgaste = PG que pierde el grupo en el combate, sobre el total de PG máximos. Los promedios de cada escena cuentan solo las corridas que llegaron a ella.</p>
            <ul>
              <li>Tiempo de juego: {hhmm(res.horasProm)} · {res.rondasProm.toFixed(0)} rondas de combate</li>
              <li>Rinde unas <b>{res.sesiones.prom.toFixed(1)} sesiones</b> de {res.sesiones.minSesion} min (entre {res.sesiones.p10.toFixed(1)} y {res.sesiones.p90.toFixed(1)}): {Math.round(res.sesiones.minutosReales)} min de mesa, con {res.sesiones.minPorRonda} min por ronda de combate más la exploración</li>
              {res.oro.prom > 0 && <li>Tesoro hallado: <b>{mo(res.oro.prom)}</b> de media (entre {mo(res.oro.p10)} y {mo(res.oro.p90)}), {res.recursos.magicos.toFixed(1)} objetos mágicos</li>}
              <li>Recursos (media por corrida): {res.recursos.antorchas.toFixed(1)} antorchas (incluye 3 por fogata de descanso), {res.recursos.raciones.toFixed(1)} raciones, {res.recursos.pociones.toFixed(2)} pociones, {res.recursos.flechas.toFixed(1)} disparos, {res.recursos.conjurosPerdidos.toFixed(2)} conjuros perdidos</li>
            </ul>
            <div className="tablewrap">
              <table>
                <thead><tr><th>PJ</th><th>Sobrevive la aventura</th><th>Muere</th><th>PG al final (si sobrevive)</th></tr></thead>
                <tbody>{res.pjs.map((p) => <tr key={p.nombre}><td>{p.nombre}</td><td>{pct(1 - p.probMuerte)}</td><td>{pct(p.probMuerte)}</td><td>{p.pgFinalProm.toFixed(1)} / {p.pgMax}</td></tr>)}</tbody>
              </table>
            </div>
            <p className="hint">Aproximaciones: quien sobrevive moribundo queda con 1 PG; el descanso no se interrumpe; pociones y munición no se recuperan; los PJ muertos no vuelven. Los eventos y trampas son criterio nuestro.</p>
          </div>
        )
      })()}
    </>
  )
}
