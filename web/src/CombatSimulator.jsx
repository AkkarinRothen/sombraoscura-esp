import { useMemo, useState } from 'react'
import { getMonsters, getSpells, useSupplements } from './supplements'
import { leerFichasMesa } from './lobbyPlayers'
import { loadHomebrew } from './homebrew'
import { MapaAnimado, MapaEditor } from './CombatMap'
import { informeHtml } from './combatReport'
import { aMapaMotor, mapaVacio, resolverPosiciones } from './combatMapData'
import {
  ETIQUETA_DIFICULTAD,
  SEGUNDOS_POR_RONDA,
  combatienteDePj,
  expandirGrupo,
  equilibrar,
  planRecursos,
  simularCampana,
  simularConRegistro,
  simularMuchos,
  sugerirAjustes,
} from './combatSim'

const KEY_ENC = 'sombraoscura_encuentros_v1'
const KEY_ESC = 'sombraoscura_sim_escenarios_v1'
const KEY_CAMP = 'sombraoscura_sim_campana_v1'
const KEY_COMBATE = 'sombraoscura_combate_v1'
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const pct = (x) => `${Math.round(x * 100)}%`
const num = (v, fb = 0) => {
  const n = parseInt(v, 10)
  return Number.isNaN(n) ? fb : n
}
const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }
const COLOR = { facil: '#4caf7a', justo: '#d9b44a', duro: '#e08a3c', mortal: '#d9534f' }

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

export default function CombatSimulator({ onOpenCombat }) {
  const { supps } = useSupplements()
  const [fichas, setFichas] = useState(() => leerFichasMesa())
  const [excluidos, setExcluidos] = useState({})
  const [manuales, setManuales] = useState([])
  const [manual, setManual] = useState({ nombre: '', pg: '8', ca: '12', atq: '2', dado: '1d8' })
  const [grupo, setGrupo] = useState([])
  const [busca, setBusca] = useState('')
  const [encuentros] = useState(leerEncuentros)
  const [n, setN] = useState(500)
  const [moral, setMoral] = useState(true)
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
  const [escenarios, setEscenarios] = useState(leerEscenarios)
  const [campana, setCampana] = useState(() => {
    try { const c = JSON.parse(localStorage.getItem(KEY_CAMP) || '[]'); return Array.isArray(c) ? c : [] } catch { return [] }
  })
  const [resCamp, setResCamp] = useState(null)
  const [eq, setEq] = useState(null)
  const [nombreEsc, setNombreEsc] = useState('')
  const [comparar, setComparar] = useState(null)
  const [linea, setLinea] = useState(null)
  const [jornada, setJornada] = useState({ combates: 3, minutos: 120, dias: 1 })

  const bestiario = useMemo(() => [...loadHomebrew().monsters, ...getMonsters(supps)], [supps])
  const spells = useMemo(() => getSpells(supps), [supps])
  const resultados = useMemo(() => {
    const q = norm(busca).trim()
    return q ? bestiario.filter((m) => norm(m.nombre).includes(q)).slice(0, 8) : []
  }, [busca, bestiario])

  const pjs = useMemo(() => {
    const deMesa = fichas.filter((f) => !excluidos[f.nombre]).map((f) => combatienteDePj(f, spells))
    const man = manuales.map((m) => combatienteDePj({
      nombre: m.nombre, pv: m.pg, pvMax: m.pg, ca: m.ca, nivel: 1, mods: {},
      ataques: `Ataque +${m.atq} (${m.dado})`,
    }, spells))
    return [...deMesa, ...man]
  }, [fichas, excluidos, manuales, spells])

  const fichasMapa = useMemo(() => [
    ...pjs.map((p) => ({ nombre: p.nombre, bando: 'pj' })),
    ...grupo.flatMap((x) => Array.from({ length: x.cantidad }, (_, i) => ({ nombre: x.cantidad > 1 ? `${x.monstruo.nombre} ${i + 1}` : x.monstruo.nombre, bando: 'monstruo' }))),
  ], [pjs, grupo])
  const posiciones = useMemo(() => resolverPosiciones(mapa, fichasMapa), [mapa, fichasMapa])
  const opts = { mapa: usarMapa ? aMapaMotor(mapa, fichasMapa) : null, lineaVision, n: Math.max(50, Math.min(5000, num(n, 500))), moral, sorpresa, estabilizar, objetivoMonstruos: objMon, objetivoPj: objPj, semilla: semilla === '' ? null : num(semilla, 0) }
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
  const cambiar = (id, delta) => {
    setGrupo((g) => g.map((x) => (x.monstruo.id === id ? { ...x, cantidad: x.cantidad + delta } : x)).filter((x) => x.cantidad > 0))
    setRes(null)
    setAj(null)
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
  const correr = () => {
    const r = simularMuchos([...pjs, ...expandirGrupo(grupo)], opts)
    setRes(r)
    setAj(null)
  }
  const guardarEscenarios = (lista) => {
    setEscenarios(lista)
    try { localStorage.setItem(KEY_ESC, JSON.stringify(lista)) } catch {}
  }
  const guardarEscenario = (e) => {
    e.preventDefault()
    const nombre = nombreEsc.trim()
    if (!nombre || !grupo.length) return
    const esc = { id: `e${Date.now().toString(36)}`, nombre, grupo: grupo.map((x) => ({ id: x.monstruo.id, cantidad: x.cantidad })), manuales, reglas: { moral, sorpresa, estabilizar, objMon, objPj }, usarMapa, lineaVision, mapa: { ...mapa, pos: posiciones } }
    guardarEscenarios([...escenarios.filter((x) => x.nombre !== nombre), esc])
    setNombreEsc('')
    setAviso(`Escenario «${nombre}» guardado en este navegador (encuentro, PJ manuales y reglas; los PJ de la mesa se leen siempre de la mesa).`)
  }
  const cargarEscenario = (esc) => {
    const g = esc.grupo.map((x) => ({ monstruo: bestiario.find((m) => m.id === x.id), cantidad: x.cantidad })).filter((x) => x.monstruo)
    setGrupo(g)
    setManuales(esc.manuales || [])
    const r = esc.reglas || {}
    setMoral(r.moral ?? true)
    setSorpresa(r.sorpresa || 'ninguna')
    setEstabilizar(r.estabilizar ?? true)
    setObjMon(r.objMon || 'cercano')
    setUsarMapa(!!esc.usarMapa)
    setLineaVision(esc.lineaVision ?? true)
    setMapa(esc.mapa?.terreno ? esc.mapa : mapaVacio())
    setObjPj(r.objPj || 'debil')
    setRes(null)
    setAj(null)
    setLinea(null)
    setAviso(g.length < esc.grupo.length ? 'Algún monstruo del escenario ya no está en el Bestiario activo (¿suplemento apagado?) y se omitió.' : '')
  }
  const verCombate = () => setLinea({ ...simularConRegistro([...pjs, ...expandirGrupo(grupo)], opts, opts.semilla), mapaUsado: usarMapa ? { mapa, fichas: fichasMapa } : null })
  const fijarComparacion = () => setComparar({ nombre: grupo.map((x) => `${x.cantidad}× ${x.monstruo.nombre}`).join(', '), res })
  const guardarCampana = (lista) => {
    setCampana(lista)
    setResCamp(null)
    try { localStorage.setItem(KEY_CAMP, JSON.stringify(lista)) } catch {}
  }
  const moverCampana = (i, d) => {
    const j = i + d
    if (j < 0 || j >= campana.length) return
    const l = [...campana]
    ;[l[i], l[j]] = [l[j], l[i]]
    guardarCampana(l)
  }
  const resolverEscenario = (esc) => {
    const g = esc.grupo.map((x) => ({ monstruo: bestiario.find((m) => m.id === x.id), cantidad: x.cantidad })).filter((x) => x.monstruo)
    const fichas = [
      ...pjs.map((p) => ({ nombre: p.nombre, bando: 'pj' })),
      ...g.flatMap((x) => Array.from({ length: x.cantidad }, (_, i) => ({ nombre: x.cantidad > 1 ? `${x.monstruo.nombre} ${i + 1}` : x.monstruo.nombre, bando: 'monstruo' }))),
    ]
    return { grupo: g, mapa: esc.usarMapa && esc.mapa?.terreno ? aMapaMotor(esc.mapa, fichas) : null }
  }
  const correrCampana = () => {
    const encuentros = campana.map((c) => {
      const esc = escenarios.find((x) => x.id === c.id)
      return esc ? { ...resolverEscenario(esc), descansoDespues: c.descanso, minutos: num(c.minutos, 0), nombre: esc.nombre } : null
    }).filter(Boolean)
    if (!encuentros.length || !pjs.length) return
    setResCamp({ ...simularCampana(pjs, encuentros, { ...opts, mapa: null, n: Math.min(opts.n, 1000) }), nombres: encuentros.map((e) => e.nombre) })
  }
  const equilibrarJusto = () => setEq(equilibrar(pjs, grupo, opts, 'justo'))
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
      ...pjs.map((p, i) => ({ id: `s${Date.now().toString(36)}p${i}`, nombre: p.nombre, bando: 'pj', ini: 0, pv: p.pg, pvMax: p.pgMax, ca: p.ca })),
      ...expandirGrupo(grupo).map((m, i) => ({ id: `s${Date.now().toString(36)}m${i}`, nombre: m.nombre, bando: 'monstruo', ini: d20(), pv: m.pgMax, pvMax: m.pgMax, ca: m.ca, monsterId: m.id })),
    ]
    try { localStorage.setItem(KEY_COMBATE, JSON.stringify({ filas, turno: 0, ronda: 1 })) } catch {}
    if (onOpenCombat) onOpenCombat()
  }
  const sugerir = () => setAj(sugerirAjustes(pjs, grupo, opts))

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

  return (
    <div className="panel sim-root">
      <style>{'@media (pointer: coarse) { .sim-root .btn.sm { padding: 10px 14px } .sim-root input, .sim-root select { min-height: 42px } .sim-root summary { padding: 8px 0 } } .sim-root { touch-action: manipulation }'}</style>
      <h2 style={{ marginTop: 0 }}>Simulador de combate</h2>
      <p className="hint">Tira cientos de combates entre tu grupo y un encuentro con las reglas de Shadowdark y te dice cuánto de peligroso es. Es una estimación: usa dados reales, pero no hay mapa, habilidades de clase ni efectos especiales (mirá «Qué se simula y qué no» al final).</p>

      <h3>Grupo</h3>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <button type="button" className="btn ghost sm" onClick={refrescarMesa}>Leer personajes de la mesa</button>
      </div>
      {!fichas.length && !manuales.length && <p className="hint">Sin personajes todavía: leelos de la mesa o agregá uno a mano.</p>}
      <div style={{ display: 'grid', gap: 4 }}>
        {pjs.map((p) => {
          const delaMesa = fichas.some((f) => f.nombre === p.nombre)
          return (
            <div key={p.id} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <b>{p.nombre}</b>
              <span className="hint" style={{ margin: 0 }}>{p.clase || 'PJ'} · PG {p.pg}/{p.pgMax} · CA {p.ca} · {p.ataques[0].nombre} {p.ataques[0].mod >= 0 ? '+' : ''}{p.ataques[0].mod} ({p.ataques[0].dado}){p.conjuros.length ? ` · ${p.conjuros.length} conjuro(s) simulado(s)` : ''}</span>
              {!delaMesa && <button type="button" className="btn ghost sm" onClick={() => { setManuales((m) => m.filter((x) => x.nombre !== p.nombre)); setRes(null) }}>Quitar</button>}
            </div>
          )
        })}
        {fichas.map((f) => (
          <label key={f.nombre} className="row" style={{ gap: 6, alignItems: 'center', fontSize: 13 }}>
            <input type="checkbox" checked={!excluidos[f.nombre]} onChange={(e) => { setExcluidos({ ...excluidos, [f.nombre]: !e.target.checked }); setRes(null) }} />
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
      {aviso && <p className="hint">{aviso}</p>}
      {!grupo.length && <p className="hint">Buscá monstruos arriba o cargá un encuentro guardado desde la pestaña Combate.</p>}
      <div style={{ display: 'grid', gap: 4, marginTop: 6 }}>
        {grupo.map((x) => (
          <div key={x.monstruo.id} className="row" style={{ gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn ghost sm" onClick={() => cambiar(x.monstruo.id, -1)} aria-label={`Menos ${x.monstruo.nombre}`}>−</button>
            <b>{x.cantidad}×</b> {x.monstruo.nombre}
            <button type="button" className="btn ghost sm" onClick={() => cambiar(x.monstruo.id, 1)} aria-label={`Más ${x.monstruo.nombre}`}>+</button>
          </div>
        ))}
      </div>

      <form onSubmit={guardarEscenario} className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
        <input style={{ ...inp, width: 200 }} placeholder="Nombre del escenario" value={nombreEsc} onChange={(e) => setNombreEsc(e.target.value)} />
        <button type="submit" className="btn ghost sm" disabled={!grupo.length}>Guardar escenario</button>
      </form>
      {escenarios.length > 0 && (
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
          {escenarios.map((esc) => (
            <span key={esc.id} className="row" style={{ gap: 2 }}>
              <button type="button" className="btn ghost sm" onClick={() => cargarEscenario(esc)}>▶ {esc.nombre}</button>
              <button type="button" className="btn ghost sm" aria-label={`Borrar escenario ${esc.nombre}`} onClick={() => guardarEscenarios(escenarios.filter((x) => x.id !== esc.id))}>✕</button>
            </span>
          ))}
        </div>
      )}

      <h3>Mapa</h3>
      <label className="row" style={{ gap: 6, alignItems: 'center' }}><input type="checkbox" checked={usarMapa} onChange={(e) => { setUsarMapa(e.target.checked); setRes(null); setAj(null); setLinea(null) }} /> Usar mapa por zonas (distancias, movimiento, cobertura)</label>
      {!usarMapa && <p className="hint">Sin mapa todos pelean a rango melee desde la primera ronda.</p>}
      {usarMapa && <label className="row" style={{ gap: 6, alignItems: 'center' }}><input type="checkbox" checked={lineaVision} onChange={(e) => { setLineaVision(e.target.checked); setRes(null); setAj(null) }} /> Línea de visión: los muros bloquean ataques y conjuros a distancia</label>}
      {usarMapa && <MapaEditor mapa={mapa} setMapa={(m) => { setMapa(m); setRes(null); setAj(null); setLinea(null) }} fichas={fichasMapa} posiciones={posiciones} />}

      <h3>Reglas de la simulación</h3>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label>Combates <input style={{ ...inp, width: 80 }} type="number" min="50" max="5000" step="50" value={n} onChange={(e) => setN(e.target.value)} /></label>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={moral} onChange={(e) => setMoral(e.target.checked)} /> Moral de monstruos</label>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={estabilizar} onChange={(e) => setEstabilizar(e.target.checked)} /> Aliados estabilizan moribundos</label>
        <label>Sorpresa <select style={inp} value={sorpresa} onChange={(e) => setSorpresa(e.target.value)}><option value="ninguna">ninguna</option><option value="pj">los PJ sorprenden</option><option value="monstruos">los monstruos sorprenden</option></select></label>
        <label>Semilla <input style={{ ...inp, width: 90 }} type="number" placeholder="azar" title="Con la misma semilla el resultado se repite" value={semilla} onChange={(e) => setSemilla(e.target.value)} /></label>
        <label>Monstruos atacan <select style={inp} value={objMon} onChange={(e) => setObjMon(e.target.value)}><option value="cercano">al PJ más cercano</option><option value="azar">a cualquiera (azar)</option><option value="debil">al PJ más herido</option></select></label>
        <label>PJ atacan <select style={inp} value={objPj} onChange={(e) => setObjPj(e.target.value)}><option value="debil">al monstruo más herido</option><option value="cercano">al más cercano</option><option value="azar">a cualquiera (azar)</option></select></label>
      </div>
      <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn" onClick={correr} disabled={!listo}>Simular combate ⚔</button>
        <button type="button" className="btn ghost" onClick={sugerir} disabled={!listo}>Sugerir ajustes</button>
        <button type="button" className="btn ghost" onClick={equilibrarJusto} disabled={!listo} title="Quita o suma monstruos hasta que el encuentro sea «Justo»">Equilibrar a «Justo»</button>
        <button type="button" className="btn ghost sm" onClick={enviarAlCombate} disabled={!listo} title="Carga este grupo y encuentro en la pestaña Combate">Enviar al Combate en vivo</button>
        <button type="button" className="btn ghost sm" onClick={verCombate} disabled={!listo}>Ver un combate paso a paso</button>
        {res && <button type="button" className="btn ghost sm" onClick={fijarComparacion}>Fijar para comparar</button>}
        {res && <button type="button" className="btn ghost sm" onClick={copiar}>Copiar resumen</button>}
        {res && <button type="button" className="btn ghost sm" onClick={descargar}>Descargar JSON</button>}
        {res && <button type="button" className="btn ghost sm" onClick={descargarInforme} title="Página HTML lista para imprimir o guardar como PDF">Descargar informe</button>}
      </div>

      {res && (
        <div style={{ marginTop: 16 }}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            Resultado
            <span style={{ background: COLOR[res.dificultad], color: '#111', borderRadius: 6, padding: '2px 10px', fontSize: 14 }}>{ETIQUETA_DIFICULTAD[res.dificultad]}</span>
          </h3>
          <ul>
            <li>Victoria del grupo: <b>{pct(res.victoria)}</b> · derrota total: {pct(res.derrota)}{res.tablas > 0 ? ` · sin resolver: ${pct(res.tablas)}` : ''}</li>
            <li>Al menos un PJ cae a 0 PG: <b>{pct(res.probCaida)}</b> · al menos una muerte: <b>{pct(res.probMuerte)}</b></li>
            <li>Duración: {res.rondasProm.toFixed(1)} rondas de media (90% de los combates dura {res.rondasP90} o menos)</li>
            {moral && <li>Los monstruos huyen en el {pct(res.huidaMonstruos)} de los combates</li>}
          </ul>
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

      {linea && (
        <div style={{ marginTop: 16 }}>
          <h3>Un combate paso a paso — {linea.ganador === 'pj' ? 'ganan los PJ' : linea.ganador === 'monstruo' ? 'ganan los monstruos' : 'sin resolver'} en {linea.rondas} ronda(s)</h3>
          <p className="hint">Es una sola muestra al azar (con semilla, siempre la misma). Cambiá los datos y volvé a tocar el botón para ver otra.</p>
          {linea.mapaUsado && <MapaAnimado key={linea.registro.length + linea.ganador} mapa={linea.mapaUsado.mapa} fichas={linea.mapaUsado.fichas} registro={linea.registro} />}
          <ol style={{ maxHeight: 360, overflow: 'auto', paddingLeft: 20, fontSize: 13 }}>
            {linea.registro.map((e, i) => <li key={i} style={e.texto.startsWith('—') ? { listStyle: 'none', fontWeight: 700, marginTop: 6 } : undefined}>{e.texto}</li>)}
          </ol>
          <button type="button" className="btn ghost sm" onClick={() => setLinea(null)}>Cerrar</button>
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

      <h3>Campaña (varios encuentros seguidos)</h3>
      <p className="hint">Encadená escenarios guardados: el desgaste se arrastra (PG, conjuros perdidos, pociones, munición) hasta que el grupo descansa. Usa los PJ de arriba y, por ahora, sin mapa.</p>
      {!escenarios.length && <p className="hint">Guardá al menos un escenario (arriba) para armar una campaña.</p>}
      {escenarios.length > 0 && (
        <select style={inp} value="" onChange={(e) => { if (e.target.value) guardarCampana([...campana, { id: e.target.value, descanso: false, minutos: 30 }]) }}>
          <option value="">Agregar escenario a la campaña…</option>
          {escenarios.map((esc) => <option key={esc.id} value={esc.id}>{esc.nombre}</option>)}
        </select>
      )}
      <div style={{ display: 'grid', gap: 4, marginTop: 6 }}>
        {campana.map((c, i) => {
          const esc = escenarios.find((x) => x.id === c.id)
          return (
            <div key={`${c.id}${i}`} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <b>{i + 1}. {esc ? esc.nombre : '(escenario borrado)'}</b>
              <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={c.descanso} onChange={(e) => guardarCampana(campana.map((x, k) => (k === i ? { ...x, descanso: e.target.checked } : x)))} /> descansar después (1 ración, 8 h)</label>
              <label>min de exploración <input style={{ ...inp, width: 64 }} type="number" min="0" value={c.minutos} onChange={(e) => guardarCampana(campana.map((x, k) => (k === i ? { ...x, minutos: e.target.value } : x)))} /></label>
              <button type="button" className="btn ghost sm" onClick={() => moverCampana(i, -1)} aria-label="Subir">↑</button>
              <button type="button" className="btn ghost sm" onClick={() => moverCampana(i, 1)} aria-label="Bajar">↓</button>
              <button type="button" className="btn ghost sm" onClick={() => guardarCampana(campana.filter((_, k) => k !== i))} aria-label="Quitar de la campaña">✕</button>
            </div>
          )
        })}
      </div>
      {campana.length > 0 && <button type="button" className="btn" style={{ marginTop: 8 }} onClick={correrCampana} disabled={!pjs.length}>Simular campaña</button>}
      {resCamp && (
        <div style={{ marginTop: 10 }}>
          <ul>
            <li>El grupo supera toda la campaña: <b>{pct(resCamp.completas)}</b> · sin ninguna baja: <b>{pct(resCamp.sinBajas)}</b></li>
            {resCamp.porEncuentro.map((e, i) => <li key={i}>{i + 1}. {resCamp.nombres[i]}: llegan {pct(e.llega)}, lo superan {pct(e.gana)}</li>)}
            <li>Recursos (media): {resCamp.recursos.antorchas.toFixed(1)} antorchas (incluye 3 por fogata de descanso), {resCamp.recursos.raciones.toFixed(1)} raciones, {resCamp.recursos.pociones.toFixed(2)} pociones, {resCamp.recursos.flechas.toFixed(1)} disparos, {resCamp.recursos.conjurosPerdidos.toFixed(2)} conjuros perdidos</li>
          </ul>
          <div className="tablewrap">
            <table>
              <thead><tr><th>PJ</th><th>Muere en la campaña</th><th>PG al final (si sobrevive)</th></tr></thead>
              <tbody>{resCamp.pjs.map((p) => <tr key={p.nombre}><td>{p.nombre}</td><td>{pct(p.probMuerte)}</td><td>{p.pgFinalProm.toFixed(1)} / {p.pgMax}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="hint">Aproximaciones: quien sobrevive moribundo queda con 1 PG; el descanso no se interrumpe; pociones y munición no se recuperan; los PJ muertos no vuelven.</p>
        </div>
      )}

      <details style={{ marginTop: 16 }}>
        <summary>Qué se simula y qué no (aproximaciones)</summary>
        <ul>
          <li><b>Se aplica (según la pestaña Reglas):</b> ataque d20 + bono contra CA (20 natural impacta y dobla los dados, 1 natural falla), iniciativa DES (el MJ tira una vez con el mayor mod. de los monstruos; empate gana el PJ), sorpresa (turno previo con ventaja), PJ a 0 PG moribundos 1d4 + CON rondas con 20 natural para levantarse con 1 PG y estabilización con INT CD 15, moral SAB CD 15 al caer la mitad de los monstruos (o mitad de PG si es uno solo), conjuros con tirada d20 + atributo contra CD 10 + círculo (si fallan se pierden hasta descansar; 20 natural dobla el efecto numérico), beber una poción no gasta la acción, Ataque furtivo del Ladrón en el turno de sorpresa.</li>
          <li><b>Mapa por zonas (criterio nuestro, no regla del juego):</b> la pestaña Reglas fija Melee 1,5 m, Cerca ≈ 9 m (un movimiento), Lejos = todo lo visible, y el turno de 1 acción + 1 movimiento (o 2 movimientos sin acción). El simulador lo traduce así: cada zona vale «cerca»; misma zona = melee; las armas y conjuros de distancia alcanzan cualquier zona, sin línea de visión (los muros solo bloquean el paso); los conjuros Melee exigen la misma zona y los Cerca una zona contigua. «Doble cerca» del Bestiario mueve 2 zonas. Cobertura = desventaja al atacar a quien está en esa zona. Muro = no se puede cruzar. Paso estrecho = cabe una criatura y se pelea contra ella desde las zonas contiguas. Un conjuro de área golpea a todos los enemigos de la zona elegida (sin mapa, hasta 3). Con «línea de visión» activa, un muro entre dos zonas impide atacar o lanzar conjuros a distancia (cuerpo a cuerpo no la necesita). Nadie se retira ni aprovecha cobertura por su cuenta, y volar, trepar o nadar no se distinguen.</li>
          <li><b>Monstruos:</b> se reconocen Regeneración (cura al empezar su turno; se asume que siempre regenera), Aliento (CD DES o daño de área hasta «doble cerca»; el Bestiario no dice cada cuánto, se usa una vez por combate con al menos 2 PJ en el área), «No puede ser sorprendido» (sin ventaja ni furtivo en la sorpresa contra él), «Inmune a fuentes no mágicas» y Veneno (daño, caer a 0 PG o parálisis tras fallar CON), Furia (una vez, +dado de daño 3 rondas e inmunidad a moral), «Inmune a las pruebas de moral» y «Solo recibe daño mágico» (las armas sin ✨ o «mágico» en el nombre no le hacen nada). El veneno se aplica a cada impacto del monstruo porque el Bestiario no dice a qué ataque pertenece.</li>
          <li><b>Aproximado:</b> no hay mapa ni cobertura: los monstruos eligen blanco al azar o al más herido y quien estabiliza lo hace sin importar la distancia (cuesta su acción). Si falla la moral, huye todo el grupo. Los conjuros de área golpean hasta 3 enemigos. Un conjuro de Dormir deja fuera de combate a criaturas de nivel 2 o menos hasta que reciban daño. Armadura de Mago, Piel Pétrea y Escudo de Fe se lanzan en la primera ronda. Si el combate lo ganan los PJ, los moribundos con contador vigente se salvan. Los PJ eligen: poción, curar, conjuro, estabilizar o su mejor arma.</li>
          <li><b>No simulado:</b> habilidades de clase y linaje (salvo Ataque furtivo; la maestría de armas ya viene sumada en la ficha), conjuros fuera de la lista simulada (Proyectil Mágico, Castigo, Golpe Flamígero, Bola de Fuego, Manos Ardientes, Relámpago, Desintegrar, Palabra de Muerte, Dormir, Curar Heridas, Curar en Masa, Sanar, Escudo de Fe, Armadura de Mago, Piel Pétrea, Imagen de Espejo), conjuros de concentración, pifias de conjuro, y los rasgos y poderes especiales de monstruos no listados arriba (se detallan por monstruo abajo). Lanzan conjuros magos, sacerdotes, videntes y brujas.</li>
          <li><b>Campaña y equilibrio:</b> el descanso sigue la pestaña Reglas (1 ración, 8 horas, recupera PG y conjuros; la fogata usa 3 antorchas). Quien sobrevive moribundo queda con 1 PG, el descanso nunca se interrumpe y pociones y munición no se recuperan. «Equilibrar» prueba quitar o sumar un monstruo, paso a paso, y elige el cambio que deja la victoria más cerca del 90%.</li>
          <li>Los umbrales de dificultad (Fácil ≥95% de victoria y ≤5% de muerte, Justo ≥85% y ≤30%, Duro ≥55%, Mortal el resto) son criterio de este simulador, no una regla del juego.</li>
        </ul>
        {res && res.notas.length > 0 && (
          <>
            <b>En este encuentro quedó sin simular:</b>
            <ul>{res.notas.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
      </details>
    </div>
  )
}
