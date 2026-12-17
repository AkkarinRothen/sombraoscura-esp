import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMagicItems, getMonsters, getSpells, useSupplements } from './supplements'
import { leerFichasMesa } from './lobbyPlayers'
import { loadHomebrew } from './homebrew'
import { MapaAnimado, MapaEditor } from './CombatMap'
import { informeHtml } from './combatReport'
import { ejecutar, cancelarTodo } from './combatRunner'
import CombatChart from './CombatChart'
import { DescansoAuto, ESTRATEGIA_INICIAL, EstrategiaPj, TacticasMonstruos } from './SimTacticas'
import { PasosAsistente, ResumenSimulacion } from './SimAsistente'
import SimSesion from './SimSesion'
import Pestanas from './SimLayout'
import { BarrasResultado, HistogramaRondas, MapaCalor, TarjetaDificultad } from './SimGraficos'
import { retratosDeFichas, retratosDeTiras } from './retratos'
import SimComparar from './SimComparar'
import SimPresetPj from './SimPresetPj'
import SimObjetosPj from './SimObjetosPj'
import { KEY_EXCLUIDOS, KEY_OBJETOS_PJ, aplicarObjetosExtra, guardarJson, leerJson } from './simPresets'
import { imagenCuadro } from './exportarAnimacion'
import { datosCronica, generarCronica, textoCronica } from './cronica'
import SimPjCreador from './SimPjCreador'
import SimPeligros from './SimPeligros'
import SimFacciones from './SimFacciones'
import { vistaSinMapa } from './combatEscena'
import { leerEscenas, leerLista, textoLista } from './listaMonstruos'
import AreaMonstruos from './SimAutocompletar'
import EditorGrupo from './SimEditorGrupo'
import { copiarTexto } from './copiar'
import { ENTORNOS } from './combatGen'
import { aMapaMotor, mapaVacio, resolverPosiciones } from './combatMapData'
import {
  ETIQUETA_DIFICULTAD,
  SEGUNDOS_POR_RONDA,
  coberturaBestiario,
  combatienteDePj,
  expandirGrupo,
  planRecursos,
  simularConRegistro,
} from './combatSim'

const KEY_ENC = 'sombraoscura_encuentros_v1'
const KEY_AUTOREP = 'sombraoscura_sim_autorep_v1'
const KEY_MODO = 'sombraoscura_sim_modo_v1'
const KEY_ESC = 'sombraoscura_sim_escenarios_v1'
const KEY_COMBATE = 'sombraoscura_combate_v1'
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const pct = (x) => `${Math.round(x * 100)}%`
const num = (v, fb = 0) => {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? fb : n
}
const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }

function leerEncuentros() {
  try {
    const e = JSON.parse(localStorage.getItem(KEY_ENC) || '[]')
    return Array.isArray(e) ? e : []
  } catch {
    return []
  }
}

function leerEscenarios() {
  try {
    const e = JSON.parse(localStorage.getItem(KEY_ESC) || '[]')
    return Array.isArray(e) ? e : []
  } catch {
    return []
  }
}

const TEMA = `
@media (pointer: coarse) { .sim-root .btn.sm { padding: 10px 14px } .sim-root input, .sim-root select { min-height: 42px } .sim-root summary { padding: 8px 0 } }
.sim-root { touch-action: manipulation; border: 1px solid var(--accent); background: linear-gradient(180deg, #19151d 0%, #0f0d12 100%); box-shadow: 0 0 0 1px #000, 0 8px 30px rgba(0,0,0,.5) }
.sim-root h3 { color: var(--accent); border-bottom: 1px solid var(--line); padding-bottom: 4px; margin-top: 22px; font-size: 1.25rem }
.sim-root h4 { color: var(--text); font-family: 'Crimson Text', Georgia, serif }
.sim-root table { border-collapse: collapse }
.sim-root th { color: var(--accent) }
.sim-root details > summary { color: var(--accent); cursor: pointer }
.sim-pantalla { overflow: auto; padding: 24px clamp(16px, 4vw, 48px); background: var(--bg); border: none; border-radius: 0 }
.sim-pantalla .sim-barra { position: sticky; top: 0 }
.sim-root:not(.sim-pantalla) { overflow: visible; overflow-x: clip; width: min(1500px, 96vw); margin-left: calc(50% - min(750px, 48vw)); max-width: none }
.sim-cab { z-index: 4; background: #15111a; backdrop-filter: blur(6px); border-bottom: 1px solid var(--line); margin: -8px -8px 12px; padding: 8px 8px 10px }
.sim-cab .sim-fila { display: flex; flex-wrap: wrap; gap: 8px; align-items: center }
.sim-chip { display: inline-block; border: 1px solid var(--line); border-radius: 999px; padding: 2px 10px; font-size: 13px; background: #00000055 }
.sim-ampliar { display: none }
.sim-barra-der { display: flex; justify-content: flex-end; margin-bottom: 4px }
.sim-paso { width: 100%; background: rgba(255,255,255,.04); border: 1px solid var(--line); border-radius: 8px; color: var(--muted, #aaa); padding: 8px 6px; cursor: pointer; font: inherit; font-size: 13px }
.sim-paso.activo { color: var(--accent); border-color: var(--accent); background: rgba(201,162,74,.14); font-weight: 700 }
.sim-pasos { margin: 0 0 10px }
.sim-avanzadas { margin: 8px 0 }
.sim-intro { margin: 0 0 8px }
.sim-intro > summary { font-size: 13px; opacity: .85 }
.sim-toggle { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; padding: 6px 12px; border: 1px solid var(--line); border-radius: 999px; background: #00000044; cursor: pointer; font-size: 14px }
.sim-toggle:has(input:checked) { border-color: var(--accent); color: var(--accent) }
.sim-acciones { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px }
.sim-mas { position: relative }
.sim-mas > summary { list-style: none; cursor: pointer; border: 1px solid var(--line); border-radius: 6px; padding: 6px 12px }
.sim-mas > summary::-webkit-details-marker { display: none }
.sim-mas-lista { position: absolute; right: 0; top: calc(100% + 4px); z-index: 6; min-width: 230px; display: flex; flex-direction: column; gap: 6px; padding: 10px; background: #1a1620; border: 1px solid var(--accent); border-radius: 8px; box-shadow: 0 8px 24px #000a }
.sim-aviso { border-left: 3px solid var(--accent); padding: 6px 10px; margin-top: 8px; background: #00000044 }
.sim-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start }
.sim-col { min-width: 0 }
@media (min-width: 980px) {
  .sim-cab { position: sticky; top: 64px }
  .sim-pantalla .sim-cab { top: 0 }
  .sim-grid { grid-template-columns: minmax(340px, 5fr) minmax(0, 7fr) }
  .sim-grid.ancho { grid-template-columns: minmax(0, 6fr) minmax(0, 6fr) }
  .sim-grid.foco { grid-template-columns: minmax(300px, 4fr) minmax(0, 8fr) }
  .sim-grid.solo-der { grid-template-columns: minmax(0, 1fr) }
  .sim-grid.solo-der > .sim-col:first-child { display: none }
  .sim-ampliar { display: inline-block }
  .sim-col { max-height: calc(100vh - 190px); overflow-y: auto; padding-right: 6px }
  .sim-pantalla .sim-col { max-height: calc(100vh - 150px) }
}
.sim-tabs { display: flex; gap: 2px; overflow-x: auto; border-bottom: 1px solid var(--line); margin-bottom: 10px; position: sticky; top: 0; background: #15111a; z-index: 2; scrollbar-width: thin }
.sim-tabs button { background: none; border: none; border-bottom: 3px solid transparent; color: var(--muted, #aaa); padding: 10px 14px; cursor: pointer; font: inherit; white-space: nowrap }
.sim-tabs button:hover { color: var(--text) }
.sim-tabs button.on { color: var(--accent); border-bottom-color: var(--accent) }
.sim-ins { display: inline-block; margin-left: 6px; min-width: 18px; padding: 0 5px; border-radius: 9px; background: var(--accent); color: #111; font-size: 11px; text-align: center }
.sim-panel[hidden] { display: none }
.sim-escena-wrap { container-type: inline-size }
.sim-escena { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start }
@container (min-width: 720px) { .sim-escena { grid-template-columns: minmax(0, 1.6fr) minmax(270px, 1fr) } .sim-escena-panel { position: sticky; top: 8px } }
#sim-der { scroll-margin-top: 70px }
.sim-panel > h3:first-child { display: none }
.sim-vacio { border: 1px dashed var(--line); border-radius: 8px; padding: 28px 16px; text-align: center; opacity: .75 }
@media (pointer: coarse) { .sim-tabs button { padding: 12px 16px } }
`

const DIF_COLOR = { facil: '#4caf7a', justo: '#d9b44a', duro: '#e08a3c', mortal: '#d9534f' }

export default function CombatSimulator({ onOpenCombat }) {
  const { supps } = useSupplements()
  const [fichas, setFichas] = useState(() => leerFichasMesa())
  const [excluidos, setExcluidos] = useState(() => leerJson(KEY_EXCLUIDOS, {}))
  const fijarExcluidos = (e) => { setExcluidos(e); guardarJson(KEY_EXCLUIDOS, e); setRes(null) }
  const [objetosPj, setObjetosPj] = useState(() => leerJson(KEY_OBJETOS_PJ, {}))
  const fijarObjetos = (nombre, extra) => { const n = { ...objetosPj, [nombre]: extra }; setObjetosPj(n); guardarJson(KEY_OBJETOS_PJ, n); setRes(null); setAj(null) }
  const [manuales, setManuales] = useState([])
  const [delCreador, setDelCreador] = useState([])
  const raiz = useRef(null)
  const [zoom, setZoom] = useState(1)
  const [pantalla, setPantalla] = useState(false)
  useEffect(() => {
    const f = () => setPantalla(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const alternarPantalla = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await raiz.current?.requestFullscreen()
    } catch { setAviso('Este navegador no permite la pantalla completa.') }
  }
  const [manual, setManual] = useState({ nombre: '', pg: '8', ca: '12', atq: '2', dado: '1d8' })
  const [grupo, setGrupo] = useState([])
  const [busca, setBusca] = useState('')
  const [textoLis, setTextoLis] = useState('')
  const [avisoLis, setAvisoLis] = useState('')
  const [paraCadena, setParaCadena] = useState(null)
  const refLis = useRef(null)
  const [encuentros] = useState(leerEncuentros)
  const [n, setN] = useState(500)
  const [moral, setMoral] = useState(true)
  const [moralModo, setMoralModo] = useState('huir') // huir = Reglas; rendirse = variante nuestra
  const [usarObjetos, setUsarObjetos] = useState(true)
  const [peligros, setPeligros] = useState([])
  const [facciones, setFacciones] = useState({ asignacion: {}, enemistades: [] })
  const [refuerzos, setRefuerzos] = useState({})
  const [sorpresa, setSorpresa] = useState('ninguna')
  const [estabilizar, setEstabilizar] = useState(true)
  const [semilla, setSemilla] = useState('')
  const [objMon, setObjMon] = useState('cercano')
  const [usarMapa, setUsarMapa] = useState(false)
  const [lineaVision, setLineaVision] = useState(true)
  const [mapa, setMapa] = useState(() => mapaVacio())
  const [objPj, setObjPj] = useState('debil')
  const [res, setRes] = useState(null)
  const [aj, setAj] = useState(null)
  const [aviso, setAviso] = useState('')
  const alCambiarCreados = useCallback((l) => { setDelCreador(l); setRes(null); setAj(null) }, [])
  const [escenarios, setEscenarios] = useState(leerEscenarios)
  const [eq, setEq] = useState(null)
  const [nombreEsc, setNombreEsc] = useState('')
  const [comparar, setComparar] = useState(null)
  const [linea, setLinea] = useState(null)
  const [lineaId, setLineaId] = useState(0)
  const [animFin, setAnimFin] = useState(false)
  const [reproducirAuto, setReproducirAuto] = useState(() => { try { return localStorage.getItem(KEY_AUTOREP) !== '0' } catch { return true } })
  const [cronica, setCronica] = useState(null)
  const [tabIzq, setTabIzq] = useState('grupo')
  const [tabDer, setTabDer] = useState('resultado')
  const [amplio, setAmplio] = useState(false)
  const [usarTacticas, setUsarTacticas] = useState(true)
  const [tacticasMon, setTacticasMon] = useState({})
  const [estrategia, setEstrategia] = useState(ESTRATEGIA_INICIAL)
  const [descansoAuto, setDescansoAuto] = useState({ pg: 60, conjuros: 50 })
  const [modo, setModo] = useState(() => { try { return localStorage.getItem(KEY_MODO) === 'todo' ? 'todo' : 'asistente' } catch { return 'asistente' } })
  const cambiarModo = (m) => { setModo(m); try { localStorage.setItem(KEY_MODO, m) } catch { /* sin almacenamiento */ } if (m === 'asistente' && tabIzq === 'mapa') setTabIzq('encuentro') }
  const [resEstr, setResEstr] = useState(null)
  const [ocupado, setOcupado] = useState(null)
  const [entorno, setEntorno] = useState('Bosque')
  const [gen, setGen] = useState(null)
  const [etiquetasEsc, setEtiquetasEsc] = useState('')
  const [filtroEtiqueta, setFiltroEtiqueta] = useState('')
  const [antorchaIni, setAntorchaIni] = useState(60)
  const [jornada, setJornada] = useState({ combates: 3, minutos: 120, dias: 1 })

  const bestiario = useMemo(() => [...loadHomebrew().monsters, ...getMonsters(supps)], [supps])
  const spells = useMemo(() => getSpells(supps), [supps])
  const objetosMagicos = useMemo(() => getMagicItems(supps), [supps])
  const cobertura = useMemo(() => coberturaBestiario(bestiario, spells), [bestiario, spells])
  const resultados = useMemo(() => {
    const q = norm(busca).trim()
    return q ? bestiario.filter((m) => norm(m.nombre).includes(q)).slice(0, 8) : []
  }, [busca, bestiario])

  const pjs = useMemo(() => {
    const cat = usarObjetos ? objetosMagicos : null
    const conExtra = (f, catalogo) => {
      const { ficha, pociones } = aplicarObjetosExtra(f, objetosPj[f.nombre])
      const c = combatienteDePj(ficha, spells, catalogo)
      c.pociones.push(...pociones)
      return c
    }
    const deMesa = fichas.filter((f) => !excluidos[f.nombre]).map((f) => conExtra(f, cat))
    const creados = delCreador.map((f) => conExtra(f, cat))
    const man = manuales.map((m) => conExtra({
      nombre: m.nombre, pv: m.pg, pvMax: m.pg, ca: m.ca, nivel: 1, mods: {},
      ataques: `Ataque +${m.atq} (${m.dado})`,
    }, null))
    return [...deMesa, ...creados, ...man]
  }, [fichas, excluidos, manuales, delCreador, spells, usarObjetos, objetosMagicos, objetosPj])

  const fichasMapa = useMemo(() => [
    ...pjs.map((p) => ({ nombre: p.nombre, bando: 'pj', clase: p.clase })),
    ...grupo.flatMap((x) => Array.from({ length: x.cantidad }, (_, i) => ({ nombre: x.cantidad > 1 ? `${x.monstruo.nombre} ${i + 1}` : x.monstruo.nombre, bando: 'monstruo' }))),
  ], [pjs, grupo])
  const posiciones = useMemo(() => resolverPosiciones(mapa, fichasMapa), [mapa, fichasMapa])
  const retratos = useMemo(() => {
    const info = Object.fromEntries([...fichas, ...delCreador].map((f) => [f.nombre, { imagen: f.imagen, clase: f.clase, linaje: f.linaje }]))
    return retratosDeFichas(fichasMapa, info, { tiras: retratosDeTiras(), urlBase: import.meta.env.BASE_URL })
  }, [fichasMapa, fichas, delCreador])
  const tacticas = usarTacticas ? tacticasMon : null
  const expandir = (g) => expandirGrupo(g, tacticas)
  const opts = { mapa: usarMapa ? aMapaMotor(mapa, fichasMapa) : null, lineaVision, n: Math.max(50, Math.min(20000, num(n, 500))), moral, moralModo, peligros, facciones, refuerzos, sorpresa, estabilizar, objetivoMonstruos: objMon, objetivoPj: objPj, estrategiaPj: { objetivo: objPj, ...estrategia }, descansoAuto: { pg: Math.max(0.05, Math.min(1, num(descansoAuto.pg, 60) / 100)), conjuros: Math.max(0.05, Math.min(1, num(descansoAuto.conjuros, 50) / 100)) }, tacticas, semilla: semilla === '' ? null : num(semilla, 0) }
  const listo = pjs.length > 0 && grupo.length > 0

  const sumar = (monstruo, cantidad = 1) => {
    setGrupo((g) => {
      const i = g.findIndex((x) => x.monstruo.id === monstruo.id)
      if (i < 0) return [...g, { monstruo, cantidad }]
      return g.map((x, k) => (k === i ? { ...x, cantidad: Math.min(30, x.cantidad + cantidad) } : x))
    })
    setBusca('')
    setRes(null)
    setAj(null)
  }
  const pegarLista = (reemplazar) => {
    // Si el texto trae encabezados de escena («#Escena 1», «Escena 2»…) son encuentros encadenados: van a la cadena de la pestaña Sesión
    const esc = leerEscenas(textoLis, bestiario)
    if (esc.modo === 'encabezados' && esc.escenas.length > 1) {
      setGrupo(esc.escenas[0].grupo)
      setRes(null)
      setAj(null)
      setParaCadena({ n: Date.now(), escenas: esc.escenas })
      const aviso = [`Detecté ${esc.escenas.length} escenas encadenadas: las agregué a la cadena (pestaña «Sesión», a la derecha) y acá cargué la primera («${esc.escenas[0].nombre}»).`]
      if (esc.aproximados.length) aviso.push(`Interpreté: ${esc.aproximados.join('; ')}.`)
      if (esc.ambiguos.length) aviso.push(`Ambiguos, escribí el nombre completo: ${esc.ambiguos.join('; ')}.`)
      if (esc.noReconocidos.length) aviso.push(`No reconocí: ${esc.noReconocidos.join(', ')}.`)
      setAvisoLis(aviso.join(' '))
      if (!esc.noReconocidos.length && !esc.ambiguos.length) setTextoLis('')
      return
    }
    const r = leerLista(textoLis, bestiario)
    if (r.grupo.length) {
      setGrupo((g) => {
        const base = reemplazar ? [] : g
        const mapa = new Map(base.map((x) => [x.monstruo.id, x]))
        r.grupo.forEach((x) => mapa.set(x.monstruo.id, { monstruo: x.monstruo, cantidad: Math.min(30, (mapa.get(x.monstruo.id)?.cantidad || 0) + x.cantidad) }))
        return [...mapa.values()]
      })
      setRes(null)
      setAj(null)
    }
    const msg = []
    if (r.grupo.length) msg.push(`${reemplazar ? 'Grupo armado' : 'Agregado'}: ${r.grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', ')}.`)
    if (r.aproximados.length) msg.push(`Interpreté: ${r.aproximados.join('; ')}.`)
    if (r.ambiguos.length) msg.push(`Ambiguos, escribí el nombre completo: ${r.ambiguos.join('; ')}.`)
    if (r.noReconocidos.length) msg.push(`No reconocí: ${r.noReconocidos.join(', ')}.`)
    if (!msg.length) msg.push('No encontré monstruos en el texto.')
    setAvisoLis(msg.join(' '))
    if (!r.noReconocidos.length && !r.ambiguos.length && r.grupo.length) setTextoLis('')
  }
  const copiarLista = async () => {
    const t = textoLista(grupo)
    setTextoLis(t)
    await new Promise((r) => setTimeout(r, 0)) // deja que el cuadro muestre el texto antes de seleccionarlo
    const r = await copiarTexto(t, refLis.current)
    setAvisoLis(r === 'ok' ? 'Lista copiada al portapapeles.' : 'El navegador no dejó copiar solo: el texto quedó seleccionado en el cuadro, apretá Ctrl+C (o ⌘+C).')
  }
  const cargarEncuentro = (enc) => {
    const cuentas = new Map()
    let sinId = 0
    enc.combatientes.filter((c) => c.bando === 'monstruo').forEach((c) => {
      const m = bestiario.find((x) => x.id === c.monsterId)
      if (!m) { sinId += 1; return }
      cuentas.set(m.id, { monstruo: m, cantidad: (cuentas.get(m.id)?.cantidad || 0) + 1 })
    })
    setGrupo([...cuentas.values()])
    setAviso(sinId ? `${sinId} combatiente${sinId === 1 ? '' : 's'} del encuentro guardado no vienen del Bestiario y se omitieron.` : '')
    setRes(null)
    setAj(null)
  }
  const refrescarMesa = () => {
    const f = leerFichasMesa()
    setFichas(f)
    setAviso(f.length ? `Se leyeron ${f.length} personajes de la mesa.` : 'No encontré personajes guardados. Abrí primero el Lobby (inicio) para que cargue la mesa.')
  }
  const agregarManual = (e) => {
    e.preventDefault()
    if (!manual.nombre.trim()) return
    setManuales((m) => [...m, { ...manual, nombre: manual.nombre.trim(), pg: num(manual.pg, 1), ca: num(manual.ca, 10), atq: num(manual.atq, 0) }])
    setManual({ ...manual, nombre: '' })
    setRes(null)
  }
  // Las simulaciones pesadas corren en un Web Worker: la pantalla no se traba y se pueden cancelar.
  const tarea = async (texto, fn, args, alTerminar) => {
    setOcupado({ texto, progreso: 0 })
    try {
      alTerminar(await ejecutar(fn, args, (p) => setOcupado({ texto, progreso: p })))
    } catch (e) {
      if (e.message !== 'cancelado') setAviso(`No pude completar la simulación: ${e.message}`)
    } finally {
      setOcupado(null)
    }
  }
  const cancelar = () => cancelarTodo()
  const correr = () => tarea('Simulando combates…', 'simularMuchos', { combatientes: [...pjs, ...expandir(grupo)], opts }, (r) => { setRes(r); setAj(null); setResEstr(null) })
  const guardarEscenarios = (lista) => {
    try {
      localStorage.setItem(KEY_ESC, JSON.stringify(lista))
    } catch {
      setAviso('No pude guardar: el navegador no tiene espacio (¿imagen de fondo muy grande?).')
      return false
    }
    setEscenarios(lista)
    return true
  }
  const resimularEscenario = (esc) => {
    const r = resolverEscenario(esc)
    const combatientes = [...pjs, ...expandirGrupo(r.grupo, esc.usarTacticas ? esc.tacticas || {} : null)]
    tarea(`Simulando «${esc.nombre}»…`, 'simularMuchos', { combatientes, opts: { ...opts, mapa: r.mapa, tacticas: esc.usarTacticas ? esc.tacticas || {} : null } }, (out) => {
      const nivelProm = pjs.reduce((a, p) => a + p.nivel, 0) / Math.max(1, pjs.length)
      guardarEscenarios(escenarios.map((x) => (x.id === esc.id ? { ...x, dificultad: out.dificultad, victoria: out.victoria, firma: `${pjs.length} PJ, nivel medio ${nivelProm.toFixed(1)}` } : x)))
    })
  }
  const guardarEscenario = (e) => {
    e.preventDefault()
    const nombre = nombreEsc.trim()
    if (!nombre || !grupo.length) return
    const nivelProm = pjs.length ? pjs.reduce((a, p) => a + p.nivel, 0) / pjs.length : 0
    const esc = { id: `e${Date.now().toString(36)}`, nombre, etiquetas: etiquetasEsc.split(',').map((t) => t.trim()).filter(Boolean), dificultad: res?.dificultad ?? null, victoria: res?.victoria ?? null, firma: `${pjs.length} PJ, nivel medio ${nivelProm.toFixed(1)}`, usarTacticas, tacticas: tacticasMon, grupo: grupo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad })), manuales, reglas: { moral, moralModo, usarObjetos, sorpresa, estabilizar, objMon, objPj }, peligros, facciones, refuerzos, usarMapa, lineaVision, mapa: { ...mapa, pos: posiciones } }
    if (!guardarEscenarios([...escenarios.filter((x) => x.nombre !== nombre), esc])) return
    setNombreEsc('')
    setEtiquetasEsc('')
    setAviso(`Encuentro «${nombre}» guardado en el banco (este navegador). Guarda grupo de monstruos, mapa, reglas y tácticas; los PJ de la mesa se leen siempre de la mesa.${res ? '' : ' Simulalo para que quede registrada su dificultad.'}`)
  }
  const cargarEscenario = (esc) => {
    const g = esc.grupo.map((x) => ({ monstruo: bestiario.find((m) => m.id === x.id), cantidad: x.cantidad })).filter((x) => x.monstruo)
    setGrupo(g)
    setManuales(esc.manuales || [])
    const r = esc.reglas || {}
    setMoral(r.moral ?? true)
    setMoralModo(r.moralModo || 'huir')
    setUsarObjetos(r.usarObjetos ?? true)
    setPeligros(esc.peligros || [])
    setFacciones(esc.facciones || { asignacion: {}, enemistades: [] })
    setRefuerzos(esc.refuerzos || {})
    setSorpresa(r.sorpresa || 'ninguna')
    setEstabilizar(r.estabilizar ?? true)
    setObjMon(r.objMon || 'cercano')
    setUsarMapa(!!esc.usarMapa)
    setLineaVision(esc.lineaVision ?? true)
    setMapa(esc.mapa?.terreno ? esc.mapa : mapaVacio())
    setObjPj(r.objPj || 'debil')
    setUsarTacticas(esc.usarTacticas ?? true)
    setTacticasMon(esc.tacticas || {})
    setRes(null)
    setAj(null)
    setLinea(null)
    setAviso(g.length < esc.grupo.length ? 'Algún monstruo del escenario ya no está en el Bestiario activo (¿suplemento apagado?) y se omitió.' : '')
  }
  const verCombate = () => {
    setLinea({ ...simularConRegistro([...pjs, ...expandir(grupo)], opts, opts.semilla), mapaUsado: { mapa: usarMapa ? mapa : null, fichas: fichasMapa } })
    setLineaId((n) => n + 1)
    setAnimFin(false)
  }
  // Segunda corrida para comparar: otra tirada (otra semilla) o el mismo grupo contra otro encuentro guardado.
  const generarComparada = ({ otraSemilla, escenarioId }) => {
    const base = opts.semilla ?? 1
    if (escenarioId) {
      const esc = escenarios.find((x) => x.id === escenarioId)
      const r = resolverEscenario(esc)
      const fichas = [...pjs.map((p) => ({ nombre: p.nombre, bando: 'pj', clase: p.clase })), ...r.grupo.flatMap((x) => Array.from({ length: x.cantidad }, (_, i) => ({ nombre: x.cantidad > 1 ? `${x.monstruo.nombre} ${i + 1}` : x.monstruo.nombre, bando: 'monstruo' })))]
      const sim = simularConRegistro([...pjs, ...expandir(r.grupo)], { ...opts, mapa: r.mapa }, base)
      return { ...sim, mapaUsado: { mapa: esc.usarMapa && esc.mapa?.terreno ? esc.mapa : null, fichas } }
    }
    return { ...simularConRegistro([...pjs, ...expandir(grupo)], opts, otraSemilla ? base + 101 : base), mapaUsado: { mapa: usarMapa ? mapa : null, fichas: fichasMapa } }
  }
  const imprimirInforme = async () => {
    if (!res) return
    let imagen = ''
    try {
      if (linea?.mapaUsado) {
        const m = linea.mapaUsado
        const vista = m.mapa || vistaSinMapa(m.fichas.filter((f) => f.bando === 'pj').length, m.fichas.filter((f) => f.bando !== 'pj').length)
        imagen = await imagenCuadro({ vista, conMapa: !!m.mapa, fichas: m.fichas, registro: linea.registro, retratos }, linea.registro.length - 1)
      }
    } catch { /* el informe sale sin imagen */ }
    const html = informeHtml({ res, grupo: pjs.map((p) => `${p.nombre}${p.clase ? ` (${p.clase})` : ''}`), encuentro: grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`), reglas: { moral, estabilizar, sorpresa, lineaVision }, mapa: usarMapa ? mapa : null, imagen, imprimir: true })
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    const w = window.open(url, '_blank')
    if (!w) setAviso('El navegador bloqueó la ventana del informe: permití las ventanas emergentes o usá «Descargar informe».')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  const cambiarAutoRep = (v) => { setReproducirAuto(v); try { localStorage.setItem(KEY_AUTOREP, v ? '1' : '0') } catch { /* sin almacenamiento */ } }
  // «Simular»: calcula los números y, si está activado, lleva al mapa y reproduce una muestra animada (se puede pausar, saltar o volver a los números).
  const simularYVer = () => {
    if (reproducirAuto) { setTabDer('paso'); verCombate() } else setTabDer('resultado')
    correr()
    verDerecha()
  }
  const cerrarCronica = () => {
    setCronica((c) => { if (c?.url) URL.revokeObjectURL(c.url); return null })
  }
  const hacerCronica = async () => {
    if (!linea) return
    const d = datosCronica(linea, grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', '))
    try {
      const blob = await generarCronica(d, retratos)
      setCronica((c) => { if (c?.url) URL.revokeObjectURL(c.url); return { url: URL.createObjectURL(blob), blob, texto: textoCronica(d) } })
    } catch (e) { setAviso(`No pude armar la crónica: ${e.message}`) }
  }
  const bajarCronica = () => {
    if (!cronica) return
    const a = document.createElement('a')
    a.href = cronica.url
    a.download = 'cronica-de-batalla.png'
    a.click()
  }
  const copiarCronicaImagen = async () => {
    try {
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': cronica.blob })])
      setAviso('Imagen copiada: pegala en Discord o donde quieras.')
    } catch { setAviso('Este navegador no deja copiar la imagen: usá «Descargar PNG».') }
  }
  const copiarCronicaTexto = async () => {
    try { await navigator.clipboard.writeText(cronica.texto); setAviso('Texto de la crónica copiado.') } catch { setAviso('No pude copiar el texto.') }
  }
  const fijarComparacion = () => setComparar({ nombre: grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', '), res })
  const resolverEscenario = (esc) => {
    const g = esc.grupo.map((x) => ({ monstruo: bestiario.find((m) => m.id === x.id), cantidad: x.cantidad })).filter((x) => x.monstruo)
    const fichas = [
      ...pjs.map((p) => ({ nombre: p.nombre, bando: 'pj' })),
      ...g.flatMap((x) => Array.from({ length: x.cantidad }, (_, i) => ({ nombre: x.cantidad > 1 ? `${x.monstruo.nombre} ${i + 1}` : x.monstruo.nombre, bando: 'monstruo' }))),
    ]
    return { grupo: g, mapa: esc.usarMapa && esc.mapa?.terreno ? aMapaMotor(esc.mapa, fichas) : null }
  }
  const equilibrarJusto = () => tarea('Equilibrando…', 'equilibrar', { pjs, grupo, opts }, setEq)
  const compararEstr = () => tarea('Comparando estrategias…', 'compararEstrategias', { combatientes: [...pjs, ...expandir(grupo)], opts }, setResEstr)
  const generar = () => tarea('Generando encuentro…', 'generarEncuentro', { pjs, entorno, bestiario, opts: { ...opts, n: 150 }, semilla: opts.semilla }, (r) => {
    setGen(r || { vacio: true })
  })
  const usarGenerado = () => {
    setGrupo(gen.grupo)
    setGen(null)
    setRes(null)
    setAj(null)
  }
  const aplicarEquilibrio = () => {
    setGrupo(eq.grupo)
    setEq(null)
    setRes(null)
    setAj(null)
  }
  const enviarAlCombate = () => {
    let previas = 0
    try { previas = (JSON.parse(localStorage.getItem(KEY_COMBATE) || 'null')?.filas || []).length } catch { previas = 0 }
    if (previas && !window.confirm('El Combate en vivo ya tiene combatientes. ¿Reemplazarlos por este encuentro?')) return
    const d20 = () => 1 + Math.floor(Math.random() * 20)
    const filas = [
      ...pjs.map((p, i) => ({ id: `s${Date.now().toString(36)}p${i}`, nombre: p.nombre, bando: 'pj', ini: 0, pv: p.pg, pvMax: p.pgMax, ca: p.ca, pos: usarMapa ? posiciones[p.nombre] : undefined })),
      ...expandir(grupo).map((m, i) => ({ id: `s${Date.now().toString(36)}m${i}`, nombre: m.nombre, bando: 'monstruo', ini: d20(), pv: m.pgMax, pvMax: m.pgMax, ca: m.ca, monsterId: m.id, pos: usarMapa ? posiciones[m.nombre] : undefined })),
    ]
    const mapaVivo = usarMapa ? { cols: mapa.cols, rows: mapa.rows, terreno: mapa.terreno, fondo: mapa.fondo || '' } : null
    try { localStorage.setItem(KEY_COMBATE, JSON.stringify({ filas, turno: 0, ronda: 1, mapa: mapaVivo })) } catch { setAviso('No pude guardar el combate: el navegador no tiene espacio.'); return }
    if (onOpenCombat) onOpenCombat()
  }
  const sugerir = () => tarea('Buscando ajustes…', 'sugerirAjustes', { pjs, grupo, opts }, setAj)

  const textoResumen = () => {
    if (!res) return ''
    const mon = grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', ')
    return [
      `Simulador de combate (${res.n} combates) — ${ETIQUETA_DIFICULTAD[res.dificultad]}`,
      `Grupo: ${pjs.map((p) => p.nombre).join(', ')}`,
      `Encuentro: ${mon}`,
      `Victoria ${pct(res.victoria)} · alguna caída ${pct(res.probCaida)} · alguna muerte ${pct(res.probMuerte)} · ${res.rondasProm.toFixed(1)} rondas`,
      ...res.pjs.map((p) => `- ${p.nombre}: pierde ${p.pgPerdidosProm.toFixed(1)}/${p.pgInicial} PG, cae ${pct(p.probCaida)}, muere ${pct(p.probMuerte)}`),
    ].join('\n')
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textoResumen())
      setAviso('Resumen copiado al portapapeles.')
    } catch {
      setAviso('No pude copiar: el navegador bloqueó el portapapeles.')
    }
  }
  const descargar = () => {
    const datos = {
      formato: 'sombraoscura-simulacion',
      fecha: new Date().toISOString(),
      reglas: opts,
      grupo: pjs.map((p) => ({ nombre: p.nombre, clase: p.clase, pg: p.pg, ca: p.ca })),
      encuentro: grupo.map((x) => ({ id: x.monstruo.id, nombre: x.monstruo.nombre, cantidad: x.cantidad })),
      resultado: res,
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'simulacion-combate.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const descargarInforme = () => {
    const html = informeHtml({
      res,
      grupo: pjs.map((p) => `${p.nombre}${p.clase ? ` (${p.clase})` : ''}`),
      encuentro: grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`),
      reglas: { moral, estabilizar, sorpresa, lineaVision },
      mapa: usarMapa ? mapa : null,
    })
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'informe-combate.html'
    a.click()
    URL.revokeObjectURL(url)
  }

  const plan = res ? planRecursos({ pjs: pjs.length, combates: num(jornada.combates, 1), minutosExploracion: num(jornada.minutos, 0), dias: num(jornada.dias, 1), resumen: res }) : null

  const totalMon = grupo.reduce((a, x) => a + x.cantidad, 0)
  const verDerecha = () => setTimeout(() => { if (window.matchMedia('(max-width: 979px)').matches) document.getElementById('sim-der')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 60)
  const irA = (t, f) => () => { setTabDer(t); f(); verDerecha() }
  const cambiarIzq = (t) => { setTabIzq(t); if (t === 'mapa' && linea) setTabDer('paso') }
  const insEnc = totalMon ? `${totalMon}` : ''

  return (
    <div className={`panel sim-root${pantalla ? ' sim-pantalla' : ''}`} ref={raiz} style={{ zoom }}>
      <style>{TEMA}</style>
      <header className="sim-cab">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>Simulador de combate</h2>
            <span className="sim-chip">{pjs.length} PJ · {totalMon} monstruo{totalMon === 1 ? '' : 's'}</span>
            {res && <span className="sim-chip" style={{ background: DIF_COLOR[res.dificultad], color: '#111' }}>{ETIQUETA_DIFICULTAD[res.dificultad]} · {pct(res.victoria)}</span>}
          </div>
        <div className="row" style={{ gap: 6, alignItems: 'center' }}>
          <button type="button" className="btn ghost sm" onClick={() => setZoom((z) => Math.max(0.8, Math.round((z - 0.1) * 10) / 10))} aria-label="Achicar" disabled={zoom <= 0.8}>A−</button>
          <button type="button" className="btn ghost sm" onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.1) * 10) / 10))} aria-label="Agrandar" disabled={zoom >= 1.6}>A+</button>
          <button type="button" className="btn ghost sm" onClick={alternarPantalla}>{pantalla ? 'Salir de pantalla completa' : '⛶ Pantalla completa'}</button>
          </div>
        </div>
        <div className="row sim-acciones" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn" onClick={simularYVer} disabled={!listo || !!ocupado}>Simular combate ⚔</button>
          <button type="button" className="btn ghost" onClick={irA('paso', verCombate)} disabled={!listo}>Ver un combate paso a paso</button>
          <label className="sim-toggle" title="Al tocar «Simular combate» (o «Simular» en una sesión) se abre el mapa y se reproduce una muestra animada, además de calcular los números"><input type="checkbox" checked={reproducirAuto} onChange={(e) => cambiarAutoRep(e.target.checked)} /><span>Animar en el mapa al simular</span></label>
          <button type="button" className="btn ghost" onClick={irA('resultado', equilibrarJusto)} disabled={!listo || !!ocupado} title="Quita o suma monstruos hasta que el encuentro sea «Justo»">Equilibrar a «Justo»</button>
          <details className="sim-mas">
            <summary className="btn ghost sm">Más acciones ▾</summary>
            <div className="sim-mas-lista">
              <button type="button" className="btn ghost sm" onClick={irA('resultado', sugerir)} disabled={!listo || !!ocupado}>Sugerir ajustes</button>
              <button type="button" className="btn ghost sm" onClick={irA('resultado', compararEstr)} disabled={!listo || !!ocupado}>Comparar estrategias de los PJ</button>
              <button type="button" className="btn ghost sm" onClick={enviarAlCombate} disabled={!listo} title="Carga este grupo y encuentro en la pestaña Combate">Enviar al Combate en vivo</button>
              {res && <button type="button" className="btn ghost sm" onClick={fijarComparacion}>Fijar para comparar</button>}
              {res && <button type="button" className="btn ghost sm" onClick={copiar}>Copiar resumen</button>}
              {res && <button type="button" className="btn ghost sm" onClick={descargar}>Descargar JSON</button>}
              {res && <button type="button" className="btn ghost sm" onClick={descargarInforme} title="Página HTML lista para imprimir o guardar como PDF">Descargar informe</button>}
              {res && <button type="button" className="btn ghost sm" onClick={imprimirInforme} title="Abre el informe con el diálogo de impresión: elegí «Guardar como PDF»">Imprimir / guardar PDF</button>}
            </div>
          </details>
        </div>
      {ocupado && (
        <div role="status" style={{ marginTop: 10 }}>
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <span>{ocupado.texto} {ocupado.progreso > 0 ? `${Math.round(ocupado.progreso * 100)}%` : ''}</span>
            <button type="button" className="btn ghost sm" onClick={cancelar}>Cancelar</button>
          </div>
          <progress value={ocupado.progreso} max="1" style={{ width: '100%' }} />
        </div>
      )}

        {aviso && <p className="hint sim-aviso" role="status">{aviso} <button type="button" className="btn ghost sm" onClick={() => setAviso('')} aria-label="Cerrar aviso">✕</button></p>}
      </header>
      <details className="sim-intro"><summary>¿Qué hace el simulador?</summary><p className="hint">Tira cientos de combates entre tu grupo y un encuentro con las reglas de Shadowdark y te dice cuánto de peligroso es. Es una estimación: usa dados reales, pero no hay mapa, habilidades de clase ni efectos especiales (mirá «Qué se simula y qué no» al final).</p></details>
      <p className="hint" style={{ margin: '0 0 8px' }}>
        {modo === 'asistente' ? 'Preparás la simulación paso a paso y ves un resumen antes de correrla. ' : 'Vista con todas las pestañas a la vez. '}
        <button type="button" className="btn ghost sm" onClick={() => cambiarModo(modo === 'asistente' ? 'todo' : 'asistente')}>{modo === 'asistente' ? 'Ver todo junto' : 'Usar el asistente por pasos'}</button>
      </p>


      <div className={`sim-grid${tabIzq === 'mapa' ? ' ancho' : ''}${tabIzq !== 'mapa' && (tabDer === 'paso' || tabDer === 'sesion') ? ' foco' : ''}${amplio ? ' solo-der' : ''}`}>
        <section className="sim-col" aria-label="Preparación">
          {modo === 'todo' ? (
            <Pestanas valor={tabIzq} alCambiar={cambiarIzq} etiqueta="Preparar el combate" items={[['grupo', 'Grupo', pjs.length ? String(pjs.length) : ''], ['encuentro', 'Encuentro', insEnc], ['mapa', 'Mapa', usarMapa ? '✓' : ''], ['reglas', 'Reglas', '']]} />
          ) : <PasosAsistente paso={tabIzq} setPaso={cambiarIzq} hechos={{ grupo: pjs.length > 0, encuentro: totalMon > 0 }} />}
          <div role="tabpanel" id="sim-panel-grupo" aria-labelledby="sim-tab-grupo" className="sim-panel" hidden={tabIzq !== 'grupo'}>
      <h3>Grupo</h3>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <button type="button" className="btn ghost sm" onClick={refrescarMesa}>Leer personajes de la mesa</button>
      </div>
      <SimPresetPj nombresMesa={fichas.map((f) => f.nombre)} excluidos={excluidos} setExcluidos={fijarExcluidos} setAviso={setAviso} />
      <SimPjCreador nombresMesa={fichas.map((f) => f.nombre)} alCambiar={alCambiarCreados} setAviso={setAviso} />
      {!fichas.length && !manuales.length && <p className="hint">Sin personajes todavía: leelos de la mesa, elegí uno del Creador o agregá uno a mano.</p>}
      <div style={{ display: 'grid', gap: 4 }}>
        {pjs.map((p) => {
          const delaMesa = fichas.some((f) => f.nombre === p.nombre) || delCreador.some((f) => f.nombre === p.nombre)
          return (
            <div key={p.id} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <b>{p.nombre}</b>
              <span className="hint" style={{ margin: 0 }}>{p.clase || 'PJ'} · PG {p.pg}/{p.pgMax} · CA {p.ca} · {p.ataques[0].nombre} {p.ataques[0].mod >= 0 ? '+' : ''}{p.ataques[0].mod} ({p.ataques[0].dado}){p.conjuros.length ? ` · ${p.conjuros.length} conjuro(s) simulado(s)` : ''}</span>
              <SimObjetosPj nombre={p.nombre} extra={objetosPj[p.nombre]} setExtra={fijarObjetos} objetosMagicos={objetosMagicos} />
              {!delaMesa && <button type="button" className="btn ghost sm" onClick={() => { setManuales((m) => m.filter((x) => x.nombre !== p.nombre)); setRes(null) }}>Quitar</button>}
            </div>
          )
        })}
        {fichas.map((f) => (
          <label key={f.nombre} className="row" style={{ gap: 6, alignItems: 'center', fontSize: 13 }}>
            <input type="checkbox" checked={!excluidos[f.nombre]} onChange={(e) => fijarExcluidos({ ...excluidos, [f.nombre]: !e.target.checked })} />
            Incluir a {f.nombre}
          </label>
        ))}
      </div>
      <form onSubmit={agregarManual} className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
        <input style={{ ...inp, width: 130 }} placeholder="PJ manual" value={manual.nombre} onChange={(e) => setManual({ ...manual, nombre: e.target.value })} />
        <input style={{ ...inp, width: 60 }} type="number" min="1" title="PG" value={manual.pg} onChange={(e) => setManual({ ...manual, pg: e.target.value })} />
        <input style={{ ...inp, width: 60 }} type="number" min="1" title="CA" value={manual.ca} onChange={(e) => setManual({ ...manual, ca: e.target.value })} />
        <input style={{ ...inp, width: 60 }} type="number" title="Bono de ataque" value={manual.atq} onChange={(e) => setManual({ ...manual, atq: e.target.value })} />
        <input style={{ ...inp, width: 80 }} title="Daño" value={manual.dado} onChange={(e) => setManual({ ...manual, dado: e.target.value })} />
        <button type="submit" className="btn ghost sm">Agregar</button>
        <span className="hint" style={{ margin: 0 }}>nombre · PG · CA · ataque · daño</span>
      </form>

          </div>
          <div role="tabpanel" id="sim-panel-encuentro" aria-labelledby="sim-tab-encuentro" className="sim-panel" hidden={tabIzq !== 'encuentro'}>
      <h3>Encuentro</h3>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <input style={{ ...inp, flex: '1 1 200px' }} placeholder="Buscar en el Bestiario…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {encuentros.length > 0 && (
          <select style={inp} value="" onChange={(e) => { const enc = encuentros.find((x) => x.id === e.target.value); if (enc) cargarEncuentro(enc) }}>
            <option value="">Cargar encuentro guardado…</option>
            {encuentros.map((enc) => <option key={enc.id} value={enc.id}>{enc.nombre}</option>)}
          </select>
        )}
      </div>
      {resultados.length > 0 && (
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
          {resultados.map((m) => <button type="button" key={m.id} className="btn ghost sm" onClick={() => sumar(m)}>+ {m.nombre} (NV {m.nv}, PG {m.pg}, CA {m.ca})</button>)}
        </div>
      )}
      {!grupo.length && <p className="hint">Buscá monstruos arriba o cargá un encuentro guardado desde la pestaña Combate.</p>}
      <div style={{ marginTop: 6 }}>
        <EditorGrupo grupo={grupo} bestiario={bestiario} onChange={(g) => { setGrupo(g); setRes(null); setAj(null) }} vacio="" />
      </div>

      <details style={{ marginTop: 6 }}>
        <summary>Pegar o copiar la lista de monstruos</summary>
        <div className="hint" style={{ lineHeight: 1.6 }}>
          <b>Formato:</b> <code>cantidad Monstruo</code>, uno por línea o separados por coma o punto y coma. Si no ponés cantidad es 1 (máximo 30).
          <ul style={{ margin: '4px 0 4px 18px' }}>
            <li><code>3 Goblin</code> · <code>3x Goblin</code> · <code>Goblin x3</code> · <code>Goblin (3)</code> · <code>Goblin</code> (= 1)</li>
            <li><code>3 Goblin, 1 Chamán Goblin, 2 Esqueleto</code></li>
          </ul>
          El nombre puede ir sin tildes, en minúscula o en plural («goblins»). Si es parecido lo interpreto y te lo aviso; si no existe en el Bestiario o puede ser varios, te lo marco para que lo corrijas. Si repetís un monstruo se suman las cantidades.
        </div>
        <AreaMonstruos areaRef={refLis} bestiario={bestiario} aria-label="Lista de monstruos" rows={4} style={{ ...inp, width: '100%' }} placeholder={'3 Goblin\n1 Chamán Goblin\n2 Esqueleto'} value={textoLis} onChange={(e) => setTextoLis(e.target.value)} />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          <button type="button" className="btn ghost sm" onClick={() => pegarLista(true)} disabled={!textoLis.trim()}>Armar grupo con esta lista</button>
          <button type="button" className="btn ghost sm" onClick={() => pegarLista(false)} disabled={!textoLis.trim()}>Agregar al grupo</button>
          <button type="button" className="btn ghost sm" onClick={copiarLista} disabled={!grupo.length}>Copiar el grupo actual</button>
        </div>
        {avisoLis && <p className="hint" role="status">{avisoLis}</p>}
      </details>

      <p className="hint" style={{ margin: '8px 0 0' }}>Las facciones y refuerzos son una sola configuración: valen para este encuentro y para las escenas de la pestaña Sesión (allí se ven con los monstruos de todas las escenas).</p>
      <SimFacciones grupo={grupo} facciones={facciones} refuerzos={refuerzos} onFacciones={(f) => { setFacciones(f); setRes(null); setAj(null) }} onRefuerzos={(r) => { setRefuerzos(r); setRes(null); setAj(null) }} />

      <TacticasMonstruos grupo={grupo} usar={usarTacticas} setUsar={(v) => { setUsarTacticas(v); setRes(null) }} tacticas={tacticasMon} setTacticas={(t) => { setTacticasMon(t); setRes(null) }} />

      <h3>Encuentro aleatorio equilibrado</h3>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <select aria-label="Entorno" style={inp} value={entorno} onChange={(e) => setEntorno(e.target.value)}>
          {ENTORNOS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <button type="button" className="btn ghost" onClick={generar} disabled={!pjs.length || !!ocupado}>Generar encuentro «Justo»</button>
        <span className="hint" style={{ margin: 0 }}>Sortea de la tabla del entorno y ajusta cantidades para tu grupo.</span>
      </div>
      {gen?.vacio && <p className="hint">No encontré criaturas del Bestiario en esa tabla para el nivel de tu grupo.</p>}
      {gen && !gen.vacio && (
        <div style={{ marginTop: 8 }}>
          <p style={{ margin: '4px 0' }}><i>«{gen.entrada.texto}»</i></p>
          <p style={{ margin: '4px 0' }}>Propuesta: <b>{gen.grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', ')}</b> → {ETIQUETA_DIFICULTAD[gen.resumen.dificultad]} (victoria {pct(gen.resumen.victoria)}, alguna muerte {pct(gen.resumen.probMuerte)}){gen.alcanzado ? '' : ' · no logré llegar a «Justo» con esta entrada'}</p>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn sm" onClick={usarGenerado}>Usar este encuentro</button>
            <button type="button" className="btn ghost sm" onClick={generar} disabled={!!ocupado}>Otro</button>
            <button type="button" className="btn ghost sm" onClick={() => setGen(null)}>Descartar</button>
          </div>
          <p className="hint">Criterio nuestro: la tabla del entorno no depende del nivel; se descartan criaturas de más de 4 niveles sobre el grupo y las cantidades se ajustan con el simulador.</p>
        </div>
      )}

      {modo === 'asistente' && <p style={{ margin: '12px 0' }}><button type="button" className="btn ghost" onClick={() => cambiarIzq('mapa')}>🗺 Mapa del encuentro (opcional){usarMapa ? ' ✓' : ''}</button> <span className="hint">Sin mapa todos pelean a rango melee.</span></p>}
      <h3>Banco de encuentros</h3>
      <form onSubmit={guardarEscenario} className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <input style={{ ...inp, width: 200 }} placeholder="Nombre del encuentro" value={nombreEsc} onChange={(e) => setNombreEsc(e.target.value)} />
        <input style={{ ...inp, width: 200 }} placeholder="Etiquetas (coma): cripta, jefe…" value={etiquetasEsc} onChange={(e) => setEtiquetasEsc(e.target.value)} />
        <button type="submit" className="btn ghost sm" disabled={!grupo.length}>Guardar en el banco</button>
      </form>
      {escenarios.length > 0 && (
        <>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', margin: '8px 0' }}>
            <select aria-label="Filtrar por etiqueta" style={inp} value={filtroEtiqueta} onChange={(e) => setFiltroEtiqueta(e.target.value)}>
              <option value="">Todas las etiquetas</option>
              {[...new Set(escenarios.flatMap((x) => x.etiquetas || []))].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <span className="hint" style={{ margin: 0 }}>La dificultad es la que se simuló al guardar o re-simular, con el grupo indicado.</span>
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {escenarios.filter((x) => !filtroEtiqueta || (x.etiquetas || []).includes(filtroEtiqueta)).map((esc) => (
              <div key={esc.id} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
                <b>{esc.nombre}</b>
                {esc.dificultad && <span style={{ background: DIF_COLOR[esc.dificultad], color: '#111', borderRadius: 6, padding: '1px 8px', fontSize: 12 }} title={esc.firma}>{ETIQUETA_DIFICULTAD[esc.dificultad]} {pct(esc.victoria)}</span>}
                {(esc.etiquetas || []).map((t) => <span key={t} className="tag">{t}</span>)}
                <span className="hint" style={{ margin: 0 }}>{esc.grupo.map((x) => `${x.cantidad}× ${bestiario.find((m) => m.id === x.id)?.nombre || x.id}`).join(', ')}{esc.firma ? ` · ${esc.firma}` : ''}</span>
                <button type="button" className="btn ghost sm" onClick={() => cargarEscenario(esc)}>▶ Cargar</button>
                <button type="button" className="btn ghost sm" disabled={!!ocupado || !pjs.length} onClick={() => resimularEscenario(esc)}>↻ Re-simular</button>
                <button type="button" className="btn ghost sm" aria-label={`Borrar ${esc.nombre}`} onClick={() => guardarEscenarios(escenarios.filter((x) => x.id !== esc.id))}>✕</button>
              </div>
            ))}
          </div>
        </>
      )}

          </div>
          <div role="tabpanel" id="sim-panel-mapa" aria-labelledby="sim-tab-mapa" className="sim-panel" hidden={tabIzq !== 'mapa'}>
      <h3>Mapa</h3>
      {modo === 'asistente' && <button type="button" className="btn ghost sm" onClick={() => cambiarIzq('encuentro')}>← Volver a las escenas</button>}
      <label className="row" style={{ gap: 6, alignItems: 'center' }}><input type="checkbox" checked={usarMapa} onChange={(e) => { setUsarMapa(e.target.checked); setRes(null); setAj(null); setLinea(null) }} /> Usar mapa por zonas (distancias, movimiento, cobertura)</label>
      {!usarMapa && <p className="hint">Sin mapa todos pelean a rango melee desde la primera ronda.</p>}
      {usarMapa && <div className="row" style={{ gap: 8, flexWrap: 'wrap', margin: '8px 0' }}>
        <button type="button" className="btn" onClick={irA('paso', verCombate)} disabled={!listo}>▶ Ver el combate en el mapa</button>
        <button type="button" className="btn ghost" onClick={irA('resultado', correr)} disabled={!listo || !!ocupado}>Simular con este mapa</button>
        <span className="hint" style={{ alignSelf: 'center' }}>{listo ? 'Se muestra a la derecha.' : 'Agregá PJ y monstruos para simular.'}</span>
      </div>}
      {usarMapa && <label className="row" style={{ gap: 6, alignItems: 'center' }}><input type="checkbox" checked={lineaVision} onChange={(e) => { setLineaVision(e.target.checked); setRes(null); setAj(null) }} /> Línea de visión: los muros bloquean ataques y conjuros a distancia</label>}
      {usarMapa && <MapaEditor mapa={mapa} setMapa={(m) => { setMapa(m); setRes(null); setAj(null); setLinea(null) }} fichas={fichasMapa} posiciones={posiciones} retratos={retratos} />}

          </div>
          <div role="tabpanel" id="sim-panel-resumen" aria-label="Resumen" className="sim-panel" hidden={tabIzq !== 'resumen'}>
            <ResumenSimulacion datos={{ pjs, grupo, usarMapa, opts, descansoAuto: { pg: opts.descansoAuto.pg, conjuros: opts.descansoAuto.conjuros } }} irA={cambiarIzq} simular={simularYVer} deshabilitado={!!ocupado} />
          </div>
          <div role="tabpanel" id="sim-panel-reglas" aria-labelledby="sim-tab-reglas" className="sim-panel" hidden={tabIzq !== 'reglas'}>
      <h3>Reglas de la simulación</h3>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={moral} onChange={(e) => setMoral(e.target.checked)} /> Moral de monstruos</label>
        {moral && <label>Si falla la moral <select style={inp} value={moralModo} onChange={(e) => { setMoralModo(e.target.value); setRes(null) }}><option value="huir">huyen (Reglas)</option><option value="rendirse">se rinden (variante nuestra)</option></select></label>}
        <label>Monstruos atacan <select style={inp} value={objMon} onChange={(e) => setObjMon(e.target.value)}><option value="cercano">al PJ más cercano</option><option value="azar">a cualquiera (azar)</option><option value="debil">al PJ más herido</option></select></label>
        <label>PJ atacan <select style={inp} value={objPj} onChange={(e) => setObjPj(e.target.value)}><option value="debil">al monstruo más herido</option><option value="amenaza">al más peligroso (mayor NV)</option><option value="cercano">al más cercano</option><option value="azar">a cualquiera (azar)</option></select></label>
        <EstrategiaPj estrategia={estrategia} setEstrategia={(e) => { setEstrategia(e); setRes(null) }} />
      </div>
      <details className="sim-avanzadas" open={modo === 'todo'}>
        <summary>Opciones avanzadas</summary>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
        <label>Combates <input style={{ ...inp, width: 80 }} type="number" min="50" max="20000" step="50" value={n} onChange={(e) => setN(e.target.value)} /></label>
        <label className="row" style={{ gap: 6 }} title="Lee el Equipo de la ficha: armas y armaduras mágicas, amuletos, anillos…"><input type="checkbox" checked={usarObjetos} onChange={(e) => { setUsarObjetos(e.target.checked); setRes(null) }} /> Objetos mágicos del equipo</label>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={estabilizar} onChange={(e) => setEstabilizar(e.target.checked)} /> Aliados estabilizan moribundos</label>
        <label>Sorpresa <select style={inp} value={sorpresa} onChange={(e) => setSorpresa(e.target.value)}><option value="ninguna">ninguna</option><option value="pj">los PJ sorprenden</option><option value="monstruos">los monstruos sorprenden</option></select></label>
        <label>Semilla <input style={{ ...inp, width: 90 }} type="number" placeholder="azar" title="Con la misma semilla el resultado se repite" value={semilla} onChange={(e) => setSemilla(e.target.value)} /></label>
        </div>
      </details>
      <h3>Peligros del encuentro</h3>
      <SimPeligros peligros={peligros} setPeligros={(p) => { setPeligros(p); setRes(null); setAj(null) }} />
          </div>
        </section>
        <section className="sim-col" id="sim-der" aria-label="Resultados">
          <div className="sim-barra-der"><button type="button" className="btn ghost sm sim-ampliar" onClick={() => setAmplio((a) => !a)} aria-pressed={amplio} title="Oculta la configuración de la izquierda para darle todo el ancho a la animación y los resultados">{amplio ? '⇤ Mostrar la configuración' : '⇥ Ampliar esta vista'}</button></div>
          <Pestanas valor={tabDer} alCambiar={setTabDer} etiqueta="Resultados" items={[['resultado', 'Resultado', res ? ETIQUETA_DIFICULTAD[res.dificultad] : ''], ['paso', 'Paso a paso', linea ? '●' : ''], ['sesion', 'Sesión', ''], ['ayuda', 'Qué se simula', '']]} />
          <div role="tabpanel" id="sim-panel-resultado" aria-labelledby="sim-tab-resultado" className="sim-panel" hidden={tabDer !== 'resultado'}>
            {!res && !resEstr && !eq && !comparar && !aj && <div className="sim-vacio"><p><b>Todavía no hay resultados.</b></p><p className="hint">Armá el grupo y el encuentro a la izquierda y tocá «Simular combate».</p></div>}
      {res && (
        <div style={{ marginTop: 16 }}>
          <h3>Resultado</h3>
          <TarjetaDificultad res={res} />
          <BarrasResultado res={res} moral={moral} moralModo={moralModo} />
          <ul>
            <li>Victoria del grupo: <b>{pct(res.victoria)}</b> · derrota total: {pct(res.derrota)}{res.retirada > 0 ? ` · se retiran: ${pct(res.retirada)}` : ''}{res.tablas > 0 ? ` · sin resolver: ${pct(res.tablas)}` : ''}</li>
            <li>Al menos un PJ cae a 0 PG: <b>{pct(res.probCaida)}</b> · al menos una muerte: <b>{pct(res.probMuerte)}</b></li>
            <li>Duración: {res.rondasProm.toFixed(1)} rondas de media (90% de los combates dura {res.rondasP90} o menos)</li>
            {moral && <li>Los monstruos {moralModo === 'rendirse' ? 'se rinden' : 'huyen'} en el {pct(moralModo === 'rendirse' ? res.rendicionMonstruos : res.huidaMonstruos)} de los combates</li>}
          </ul>
          <h3>Línea de tiempo del combate típico</h3>
          <label className="row" style={{ gap: 6, alignItems: 'center', marginBottom: 4 }}>Antorcha al empezar (min) <input style={{ ...inp, width: 70 }} type="number" min="0" max="60" value={antorchaIni} onChange={(e) => setAntorchaIni(Math.max(0, Math.min(60, num(e.target.value, 60))))} /></label>
          <CombatChart serie={res.serie} antorchaMin={antorchaIni} />
          <h3>Duración de los combates</h3>
          <HistogramaRondas hist={res.histRondas} prom={res.rondasProm} />
          {usarMapa && <MapaCalor mapa={mapa} calor={res.calor} />}
          <div className="tablewrap">
            <table>
              <thead><tr><th>PJ</th><th>PG perdidos (media)</th><th>% de sus PG</th><th>Cae a 0</th><th>Muere</th><th>Daño hecho</th><th>Bajas</th><th>Curación</th></tr></thead>
              <tbody>
                {res.pjs.map((p) => (
                  <tr key={p.nombre}><td>{p.nombre}</td><td>{p.pgPerdidosProm.toFixed(1)} / {p.pgInicial}</td><td>{pct(p.pctPerdido)}</td><td>{pct(p.probCaida)}</td><td>{pct(p.probMuerte)}</td><td>{p.danoHecho.toFixed(1)}</td><td>{p.muertesCausadas.toFixed(2)}</td><td>{p.curacion.toFixed(1)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>Recursos gastados (media por combate)</h3>
          <ul>
            <li>Tiempo: {(res.minutos * 60).toFixed(0)} s de juego ({res.rondasProm.toFixed(1)} rondas × {SEGUNDOS_POR_RONDA} s) = {(res.antorchas * 100).toFixed(1)}% de una antorcha de 60 min</li>
            <li>Conjuros lanzados: {res.recursos.conjurosLanzados.toFixed(1)} · perdidos por tirada fallida: {res.recursos.conjurosPerdidos.toFixed(2)}{res.recursos.pifiasConjuro > 0 ? ` (de ellos ${res.recursos.pifiasConjuro.toFixed(2)} fueron 1 natural: la pifia/percance no se resuelve, tirala en Reglas)` : ''}</li>
            <li>Pociones de curación bebidas: {res.recursos.pociones.toFixed(2)} · disparos con arco/ballesta: {res.recursos.flechas.toFixed(1)} · intentos de estabilizar: {res.recursos.estabilizaciones.toFixed(2)}</li>
          </ul>
          <details>
            <summary>Calculadora de jornada (antorchas, raciones, munición)</summary>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap', margin: '8px 0' }}>
              <label>Combates como este <input style={{ ...inp, width: 70 }} type="number" min="0" value={jornada.combates} onChange={(e) => setJornada({ ...jornada, combates: e.target.value })} /></label>
              <label>Minutos de exploración <input style={{ ...inp, width: 80 }} type="number" min="0" value={jornada.minutos} onChange={(e) => setJornada({ ...jornada, minutos: e.target.value })} /></label>
              <label>Días <input style={{ ...inp, width: 60 }} type="number" min="1" value={jornada.dias} onChange={(e) => setJornada({ ...jornada, dias: e.target.value })} /></label>
            </div>
            <ul>
              <li>Luz: {plan.minutosLuz.toFixed(0)} min → <b>{plan.antorchas}</b> antorcha{plan.antorchas === 1 ? '' : 's'} (una dura 60 min)</li>
              <li>Raciones: <b>{plan.raciones}</b> ({pjs.length} PJ × {Math.max(1, num(jornada.dias, 1))} día, una ración por PJ y día)</li>
              <li>Munición: ~{plan.flechas} disparos · pociones: ~{plan.pociones.toFixed(1)} · conjuros perdidos: ~{plan.conjurosPerdidos.toFixed(1)}</li>
            </ul>
          </details>
        </div>
      )}

      {resEstr && (
        <div style={{ marginTop: 16 }}>
          <h3>Comparación de estrategias de los PJ</h3>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Estrategia</th><th>Dificultad</th><th>Victoria</th><th>Alguna muerte</th><th>PG perdidos (grupo)</th><th>Rondas</th></tr></thead>
              <tbody>
                {resEstr.map((e) => (
                  <tr key={e.clave}><td>{e.nombre}</td><td>{ETIQUETA_DIFICULTAD[e.resumen.dificultad]}</td><td>{pct(e.resumen.victoria)}</td><td>{pct(e.resumen.probMuerte)}</td><td>{e.resumen.pjs.reduce((a, p) => a + p.pgPerdidosProm, 0).toFixed(1)}</td><td>{e.resumen.rondasProm.toFixed(1)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">Mismo encuentro, reglas y tácticas de monstruos; solo cambia cómo juega el grupo (criterio nuestro). «Guardar conjuros para el jefe» usa los de daño solo contra el enemigo de mayor NV o si el grupo ya perdió la mitad de sus PG.</p>
        </div>
      )}

      {eq && (
        <div style={{ marginTop: 16 }}>
          <h3>Equilibrio a «Justo»</h3>
          {!eq.pasos.length && <p className="hint">Ya está en «{ETIQUETA_DIFICULTAD[eq.resumen.dificultad]}».</p>}
          <ol>
            {eq.pasos.map((p, i) => <li key={i}>{p.delta < 0 ? 'Quitar 1' : 'Sumar 1'} {p.nombre} → {ETIQUETA_DIFICULTAD[p.resumen.dificultad]} (victoria {pct(p.resumen.victoria)}, alguna muerte {pct(p.resumen.probMuerte)})</li>)}
          </ol>
          <p>{eq.alcanzado ? 'Resultado: ' : 'No llegué a «Justo» en 12 pasos; lo más cercano es '}<b>{eq.grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', ')}</b></p>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn sm" onClick={aplicarEquilibrio} disabled={!eq.pasos.length}>Aplicar este encuentro</button>
            <button type="button" className="btn ghost sm" onClick={() => setEq(null)}>Descartar</button>
          </div>
        </div>
      )}

      {comparar && res && (
        <div style={{ marginTop: 16 }}>
          <h3>Comparación</h3>
          <div className="tablewrap">
            <table>
              <thead><tr><th></th><th>Fijado: {comparar.nombre}</th><th>Actual: {grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', ') || '—'}</th></tr></thead>
              <tbody>
                {[
                  ['Dificultad', (r) => ETIQUETA_DIFICULTAD[r.dificultad]],
                  ['Victoria', (r) => pct(r.victoria)],
                  ['Alguna caída', (r) => pct(r.probCaida)],
                  ['Alguna muerte', (r) => pct(r.probMuerte)],
                  ['Rondas (media)', (r) => r.rondasProm.toFixed(1)],
                  ['Conjuros perdidos', (r) => r.recursos.conjurosPerdidos.toFixed(2)],
                  ['Pociones usadas', (r) => r.recursos.pociones.toFixed(2)],
                ].map(([t, f]) => <tr key={t}><td>{t}</td><td>{f(comparar.res)}</td><td>{f(res)}</td></tr>)}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn ghost sm" onClick={() => setComparar(null)}>Quitar comparación</button>
        </div>
      )}

      {aj && (
        <div style={{ marginTop: 16 }}>
          <h3>Ajustes sugeridos</h3>
          <p className="hint">Situación actual: {ETIQUETA_DIFICULTAD[aj.base.dificultad]} ({pct(aj.base.victoria)} de victoria, {pct(aj.base.probMuerte)} de alguna muerte). Cada línea es una simulación real con ese cambio.</p>
          {!aj.ajustes.length && <p className="hint">Este encuentro ya está en un punto medio: «Duro» o «Justo». Probá sumar o quitar monstruos a mano.</p>}
          <ul>
            {aj.ajustes.map((a) => (
              <li key={`${a.nombre}${a.delta}`}>
                {a.delta < 0 ? 'Quitar 1' : 'Sumar 1'} {a.nombre}: <b>{ETIQUETA_DIFICULTAD[a.resumen.dificultad]}</b> — victoria {pct(a.resumen.victoria)}, alguna muerte {pct(a.resumen.probMuerte)}
              </li>
            ))}
          </ul>
        </div>
      )}

          </div>
          <div role="tabpanel" id="sim-panel-paso" aria-labelledby="sim-tab-paso" className="sim-panel" hidden={tabDer !== 'paso'}>
            {!linea && <div className="sim-vacio"><p><b>Ningún combate para mirar.</b></p><p className="hint">Tocá «Ver un combate paso a paso» para reproducir una muestra con animación, registro de tiradas y crónica.</p></div>}
      {linea && (
        <div style={{ marginTop: 16 }}>
          <h3>Un combate paso a paso — {linea.ganador === 'pj' ? 'ganan los PJ' : linea.ganador === 'monstruo' ? 'ganan los monstruos' : 'sin resolver'} en {linea.rondas} ronda(s)</h3>
          <p className="hint">Es una sola muestra al azar (con semilla, siempre la misma). Cambiá los datos y volvé a tocar el botón para ver otra.</p>
          {(res || animFin) && (
            <div className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap', margin: '4px 0 8px' }}>
              {animFin && <span className="hint" style={{ margin: 0 }}>Terminó la muestra.</span>}
              {res ? <button type="button" className={animFin ? 'btn sm' : 'btn ghost sm'} onClick={() => setTabDer('resultado')}>📊 Ver los números ({ETIQUETA_DIFICULTAD[res.dificultad]} · {pct(res.victoria)})</button> : <span className="hint" style={{ margin: 0 }}>Calculando los números…</span>}
            </div>
          )}
          {linea.mapaUsado && <MapaAnimado key={`${lineaId}`} mapa={linea.mapaUsado.mapa} fichas={linea.mapaUsado.fichas} registro={linea.registro} retratos={retratos} onCronica={hacerCronica} autoPlay={lineaId > 0} onFin={() => setAnimFin(true)} onImprimir={res ? imprimirInforme : undefined} titulo="combate" />}
          {linea.mapaUsado && <SimComparar key={lineaId} lineaA={linea} escenarios={escenarios} generar={generarComparada} retratos={retratos} />}
          {cronica && (
            <div style={{ margin: '8px 0' }}>
              <img src={cronica.url} alt="Crónica de batalla" style={{ maxWidth: '100%', width: 520, border: '1px solid var(--line)', borderRadius: 8 }} />
              <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                <button type="button" className="btn sm" onClick={bajarCronica}>Descargar PNG</button>
                <button type="button" className="btn ghost sm" onClick={copiarCronicaImagen}>Copiar imagen</button>
                <button type="button" className="btn ghost sm" onClick={copiarCronicaTexto}>Copiar texto</button>
                <button type="button" className="btn ghost sm" onClick={cerrarCronica}>Cerrar</button>
              </div>
            </div>
          )}
          <details><summary>Registro completo como texto</summary>
          <ol style={{ maxHeight: 360, overflow: 'auto', paddingLeft: 20, fontSize: 13 }}>
            {linea.registro.map((e, i) => <li key={i} style={e.texto.startsWith('—') ? { listStyle: 'none', fontWeight: 700, marginTop: 6 } : undefined}>{e.texto}</li>)}
          </ol>
          </details>
          <button type="button" className="btn ghost sm" onClick={() => setLinea(null)}>Cerrar</button>
        </div>
      )}

          </div>
          <div role="tabpanel" id="sim-panel-sesion" aria-labelledby="sim-tab-sesion" className="sim-panel" hidden={tabDer !== 'sesion'}>
      <SimSesion reproducirAuto={reproducirAuto} paraCadena={paraCadena} escenarios={escenarios} bestiario={bestiario} grupo={grupo} pjs={pjs} opts={opts} tarea={tarea} ocupado={ocupado} resolverEscenario={resolverEscenario} mapaActual={usarMapa ? { ...mapa, pos: posiciones } : null} retratos={retratos} descansoAuto={descansoAuto} setDescansoAuto={setDescansoAuto} facciones={facciones} refuerzos={refuerzos} onFacciones={(f) => { setFacciones(f); setRes(null); setAj(null) }} onRefuerzos={(r) => { setRefuerzos(r); setRes(null); setAj(null) }} />

          </div>
          <div role="tabpanel" id="sim-panel-ayuda" aria-labelledby="sim-tab-ayuda" className="sim-panel" hidden={tabDer !== 'ayuda'}>
      <details style={{ marginTop: 16 }}>
        <summary>Qué se simula y qué no (aproximaciones)</summary>
        <ul>
          <li><b>Se aplica (según la pestaña Reglas):</b> ataque d20 + bono contra CA (20 natural impacta y dobla los dados, 1 natural falla), iniciativa DES (el MJ tira una vez con el mayor mod. de los monstruos; empate gana el PJ), sorpresa (turno previo con ventaja), PJ a 0 PG moribundos 1d4 + CON rondas con 20 natural para levantarse con 1 PG y estabilización con INT CD 15, moral SAB CD 15 al caer la mitad de los monstruos (o mitad de PG si es uno solo), conjuros con tirada d20 + atributo contra CD 10 + círculo (si fallan se pierden hasta descansar; 20 natural dobla el efecto numérico), beber una poción no gasta la acción, Ataque furtivo del Ladrón en el turno de sorpresa.</li>
          <li><b>Mapa por zonas (criterio nuestro, no regla del juego):</b> la pestaña Reglas fija Melee 1,5 m, Cerca ≈ 9 m (un movimiento), Lejos = todo lo visible, y el turno de 1 acción + 1 movimiento (o 2 movimientos sin acción). El simulador lo traduce así: cada ficha ocupa su propia casilla (nunca dos en la misma); melee = casilla contigua; las armas y conjuros de distancia alcanzan cualquier casilla, sin línea de visión (los muros solo bloquean el paso); los conjuros Melee exigen una casilla contigua y los Cerca hasta 2 casillas. Un lanzador con conjuros de daño sin usar se acerca a alcance de conjuro en vez de pelear cuerpo a cuerpo (salvo con la táctica «guardar para el jefe»). Los refuerzos entran en la casilla libre más próxima a la que tenían asignada. «Doble cerca» del Bestiario mueve 2 zonas. Cobertura = desventaja al atacar a quien está en esa zona. Muro = no se puede cruzar. Paso estrecho = cabe una criatura y se pelea contra ella desde las zonas contiguas. Un conjuro de área golpea al objetivo y a los enemigos en casillas contiguas (sin mapa, hasta 3). Con «línea de visión» activa, un muro entre dos zonas impide atacar o lanzar conjuros a distancia (cuerpo a cuerpo no la necesita). Nadie se retira ni aprovecha cobertura por su cuenta, y volar, trepar o nadar no se distinguen.</li>
          <li><b>Monstruos (se simulan):</b> Regeneración, Aliento (una vez por combate con al menos 2 PJ cerca), «No puede ser sorprendido», Furia, «Inmune a las pruebas de moral», «Solo recibe daño mágico», inmunidades elementales (anulan los conjuros de ese elemento) y «solo recibe daño por fuego» (las armas no le hacen nada), Veneno y Toxina (daño, caer a 0 PG, parálisis; sueño o inconsciencia = fuera del combate, criterio nuestro) aplicados a cada impacto porque el Bestiario no dice a qué ataque pertenecen, Agarre y Apresar (salvación de FUE al impactar; quien está agarrado gasta su turno en liberarse y, si el texto lo dice, los ataques del agresor le impactan automáticamente), Carga (solo con mapa: se mueve hasta doble cerca y ataca con el daño multiplicado), Chillido (una vez, desventaja 1d4 rondas), y los conjuros de monstruos con números explícitos: daño, curación, parálisis por rondas, «0 PG si falla CON» y armas en llamas. Los lanzadores gastan su turno en el conjuro (criterio nuestro) y pierden el conjuro si fallan la tirada.</li>
          <li><b>Equipo y peligros:</b> los objetos mágicos del Equipo de la ficha (armas y armaduras +N, accesorios con bonificación a CA o daño, objetos que fijan una característica en 18, anillos de Bola de Fuego y de Ramlaat) se suman como criterio nuestro (la ficha numérica no los incluye; si ya los sumaste, desactivá «Objetos mágicos del equipo»); no se comprueban restricciones de alineamiento ni clase. Peligros: caída 1d6 por cada 3 m (Reglas); oscuridad = desventaja en tareas de vista, aplicada a los ataques de los PJ (criterio nuestro); trampas y venenos con la CD y el efecto que fijes (los venenos de CS2 traen su tabla). Nadar sin aire no se simula: las Reglas no dan la CD.</li>
          <li><b>Facciones y refuerzos (criterio nuestro):</b> por defecto todos los monstruos son aliados y atacan solo a los PJ. Si marcás dos facciones como enemigas, sus monstruos se atacan entre sí (cuerpo a cuerpo y a distancia, con las mismas reglas de ataque) además de atacar a los PJ; sus conjuros, aliento y chillido siguen apuntando solo a los PJ, y la moral cuenta a todos los monstruos como un solo grupo. Un tipo de monstruo puede entrar en la ronda N: hasta entonces no actúa, no se lo puede atacar y no cuenta para la moral. La configuración es por tipo de monstruo y vale para todas las escenas de la sesión.</li>
          <li><b>Tácticas del grupo (criterio nuestro):</b> en Reglas elegís cuándo se retira el grupo (con 50, 33 o 25 % de los PG; el combate termina sin vencedor y los caídos se llevan a cuestas con 1 PG), a quién cura primero (el más herido o los lanzadores) y quién actúa primero (los lanzadores o los de cuerpo a cuerpo toman las iniciativas más altas del grupo; no cambia el orden respecto de los monstruos). En la pestaña Sesión, con «Descansar cuando haga falta», fijás con cuántos PG o conjuros gastados descansan.</li>
          <li><b>Poderes contra otros bandos (criterio nuestro):</b> si definís enemistades entre facciones, los conjuros de daño, el aliento y el chillido de un monstruo también alcanzan a los monstruos de la facción enemiga (no a sus propios aliados); sin enemistades solo van contra los PJ, como antes.</li>
          <li><b>Poción de curación (regla de la mesa):</b> quien la bebe recupera PG según su nivel: NV 0–3 1d6, NV 4–6 2d8, NV 7–9 3d10, NV 10+ 4d12. Una «Poción de curación» del Equipo sin dado, o una agregada en 🎒 Objetos con el dado vacío, usa esa tabla; si escribís un dado, se usa ese. La bebe quien baja a un tercio de sus PG, o se la dan a un aliado caído (cura según el nivel de quien la toma).</li>
          <li><b>Desgaste del grupo (criterio nuestro):</b> en la animación de una sesión, el panel muestra un medidor propio de 0 a 100 % (PG perdidos 60 %, conjuros gastados 25 %, pociones usadas 15 %; Shadowdark no define un «estrés») y los recursos de cada PJ en vivo: PG, conjuros, pociones, flechas y virotes, más antorcha, raciones y tiempo de juego. Los descansos bajan el medidor.</li>
          <li><b>Entre escenas (criterio nuestro):</b> en la pestaña Sesión elegís si el grupo sigue en las mismas condiciones en que terminó la escena anterior, recupera toda la vida, o recupera toda la vida y todos los recursos (conjuros, pociones, munición y habilidades «una vez por descanso»); cada escena puede tener su propio modo. No gasta tiempo, raciones ni antorchas: el descanso de las Reglas (8 h y 1 ración) se marca aparte. Los muertos no vuelven.</li>
          <li><b>Aproximado:</b> sin mapa no hay distancias: los monstruos eligen blanco al azar o al más herido y quien estabiliza lo hace sin importar la distancia (cuesta su acción). Si falla la moral (SAB CD 15 al caer la mitad del grupo, Reglas) huyen todos; «se rinden» es una variante nuestra que cuenta aparte pero no cambia el combate. Los conjuros de área golpean hasta 3 enemigos. Dormir deja fuera de combate a criaturas de nivel 2 o menos hasta que reciban daño. Armadura de Mago, Piel Pétrea, Escudo de Fe y las armas bendecidas se lanzan en la primera ronda. Los conjuros de concentración repiten la prueba al empezar el turno y al recibir daño (Reglas); si el objetivo es de NV 9 o más intenta liberarse cada turno. Si el combate lo ganan los PJ, los moribundos con contador vigente se salvan. No hay reacciones ni ataques de oportunidad: Shadowdark no los tiene.</li>
          <li><b>No simulado:</b> habilidades de clase y linaje (salvo Ataque furtivo; la maestría de armas ya viene sumada en la ficha), los conjuros de PJ que no están en la lista simulada (ver «Cobertura» abajo), pifias de conjuro, el movimiento al azar de Confusión, el 1d6 contra no muertos de Arma Purificadora, la facultad especial de la mayoría de los objetos mágicos, el drenaje de CON o FUE, las enfermedades y maldiciones, el cambio de forma y todo rasgo de monstruo listado en «Cobertura».</li>
          <li><b>Campaña y equilibrio:</b> el descanso sigue la pestaña Reglas (1 ración, 8 horas, recupera PG y conjuros; la fogata usa 3 antorchas). Quien sobrevive moribundo queda con 1 PG, el descanso nunca se interrumpe y pociones y munición no se recuperan. «Equilibrar» prueba quitar o sumar un monstruo, paso a paso, y elige el cambio que deja la victoria más cerca del 90%.</li>
          <li>Los umbrales de dificultad (Fácil ≥95% de victoria y ≤5% de muerte, Justo ≥85% y ≤30%, Duro ≥55%, Mortal el resto) son criterio de este simulador, no una regla del juego.</li>
        </ul>
        <details style={{ margin: '8px 0' }}>
          <summary>Cobertura: qué poderes y conjuros están simulados</summary>
          <p className="hint" style={{ margin: '6px 0' }}>{cobertura.completos} de {cobertura.total} monstruos del Bestiario activo se simulan por completo ({cobertura.sinEfecto} rasgos más no cambian el resultado de un combate: sigilo, telepatía, corrosión, maldiciones, enfermedades…). Lo que falta, de más a menos frecuente:</p>
          <ul style={{ columns: '2 280px', fontSize: 13 }}>{cobertura.pendientes.slice(0, 40).map((g) => <li key={g.clave}>{g.clave} · {g.cantidad} ({g.ejemplos.join(', ')})</li>)}</ul>
          {cobertura.pendientes.length > 40 && <p className="hint">… y {cobertura.pendientes.length - 40} rasgos más, con una o dos apariciones.</p>}
          <p style={{ margin: '6px 0' }}><b>Conjuros de PJ simulados ({cobertura.conjuros.simulados.length}):</b> {cobertura.conjuros.simulados.join(', ')}.</p>
          <p className="hint" style={{ margin: '6px 0' }}>Sin simular ({cobertura.conjuros.sinSimular.length}): {cobertura.conjuros.sinSimular.join(', ')}.</p>
        </details>
        {res && res.notas.length > 0 && (
          <>
            <b>En este encuentro quedó sin simular:</b>
            <ul>{res.notas.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
      </details>
          </div>
        </section>
      </div>
    </div>
  )
}
