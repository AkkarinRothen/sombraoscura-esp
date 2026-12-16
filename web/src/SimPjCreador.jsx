import { useEffect, useRef, useState } from 'react'
import { KEY_IMPORTADOS, cargarHelpersCreador, fichaDeCreador, leerJsonPjs, leerPjsGuardados, nombreUnico } from './pjCreador'


function leerImportados() {
  try { const a = JSON.parse(localStorage.getItem(KEY_IMPORTADOS) || '[]'); return Array.isArray(a) ? a : [] } catch { return [] }
}

// Elegir personajes del Creador (Mis PJ, borrador abierto o JSON importados) para simularlos junto a los de la mesa.
export default function SimPjCreador({ nombresMesa, alCambiar, setAviso }) {
  const [lista, setLista] = useState([])
  const [elegidos, setElegidos] = useState({})
  const [cargando, setCargando] = useState(true)
  const nombresRef = useRef(nombresMesa)
  nombresRef.current = nombresMesa

  const cargar = async (autoElegir) => {
    setCargando(true)
    try {
      const helpers = await cargarHelpersCreador()
      const usados = new Set(nombresRef.current)
      const nueva = []
      leerPjsGuardados().forEach(({ origen, pj }, i) => {
        try {
          const ficha = fichaDeCreador(pj, helpers)
          ficha.nombre = nombreUnico(ficha.nombre, usados)
          nueva.push({ key: `${origen}:${pj.uid || i}`, origen, ficha })
        } catch { /* ficha con datos que ya no existen (suplemento desactivado): se omite */ }
      })
      setLista(nueva)
      if (autoElegir) setElegidos((e) => ({ ...e, ...Object.fromEntries(nueva.filter(autoElegir).map((x) => [x.key, true])) }))
    } catch (e) {
      setAviso?.(`No pude leer los personajes del Creador: ${e.message}`)
    } finally {
      setCargando(false)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { cargar() }, [])
  useEffect(() => { alCambiar(lista.filter((x) => elegidos[x.key]).map((x) => x.ficha)) }, [lista, elegidos, alCambiar])

  const importar = async (e) => {
    const archivos = [...(e.target.files || [])]
    e.target.value = ''
    if (!archivos.length) return
    let validos = []
    let invalidos = 0
    for (const f of archivos.slice(0, 20)) {
      if (f.size > 2_000_000) { invalidos += 1; continue }
      const r = leerJsonPjs(await f.text())
      validos = validos.concat(r.pjs)
      invalidos += r.invalidos
    }
    if (validos.length) {
      const previos = leerImportados()
      const claves = new Set(previos.map((p) => p.uid || p.nombre))
      const nuevos = validos.filter((p) => !claves.has(p.uid || p.nombre))
      try { localStorage.setItem(KEY_IMPORTADOS, JSON.stringify([...previos, ...nuevos].slice(-40))) } catch { setAviso?.('No hay espacio para guardar los JSON importados.') }
      await cargar((x) => x.origen === 'JSON')
    }
    setAviso?.(`${validos.length} personaje${validos.length === 1 ? '' : 's'} importado${validos.length === 1 ? '' : 's'}${invalidos ? ` · ${invalidos} archivo${invalidos === 1 ? '' : 's'} sin un personaje del Creador` : ''}.`)
  }
  const olvidarJson = async () => {
    try { localStorage.removeItem(KEY_IMPORTADOS) } catch { /* sin almacenamiento */ }
    await cargar()
    setElegidos((el) => Object.fromEntries(Object.entries(el).filter(([k]) => !k.startsWith('JSON:'))))
  }

  const marcar = (k, v) => setElegidos((e) => ({ ...e, [k]: v }))
  const todos = (v) => setElegidos(Object.fromEntries(lista.map((x) => [x.key, v])))
  const hayJson = lista.some((x) => x.origen === 'JSON')

  return (
    <details open={lista.length > 0} style={{ marginBottom: 8 }}>
      <summary>Personajes del Creador ({lista.filter((x) => elegidos[x.key]).length} de {lista.length} elegidos)</summary>
      <p className="hint">Los de «Mis PJ» (en este navegador; si iniciaste sesión también los de tu cuenta), el borrador que tengas abierto y los JSON que importes. Marcá cuáles sumar al grupo.</p>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
        <button type="button" className="btn ghost sm" onClick={() => cargar()} disabled={cargando}>{cargando ? 'Leyendo…' : 'Releer mis personajes'}</button>
        <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
          Importar JSON…
          <input type="file" accept=".json,application/json" multiple onChange={importar} style={{ display: 'none' }} />
        </label>
        {lista.length > 1 && <button type="button" className="btn ghost sm" onClick={() => todos(true)}>Marcar todos</button>}
        {lista.length > 0 && <button type="button" className="btn ghost sm" onClick={() => todos(false)}>Ninguno</button>}
        {hayJson && <button type="button" className="btn ghost sm" onClick={olvidarJson}>Olvidar JSON importados</button>}
      </div>
      {!cargando && !lista.length && <p className="hint">No hay personajes guardados todavía. Creá uno en el Creador y guardalo en «Mis PJ», o importá su archivo .json.</p>}
      <div style={{ display: 'grid', gap: 4 }}>
        {lista.map((x) => (
          <label key={x.key} className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
            <input type="checkbox" checked={!!elegidos[x.key]} onChange={(e) => marcar(x.key, e.target.checked)} />
            <b>{x.ficha.nombre}</b>
            <span className="hint" style={{ margin: 0 }}>{[x.ficha.linaje, x.ficha.clase, `Nv ${x.ficha.nivel}`].filter(Boolean).join(' · ')} · PG {x.ficha.pvMax} · CA {x.ficha.ca} · {x.origen}</span>
          </label>
        ))}
      </div>
    </details>
  )
}
