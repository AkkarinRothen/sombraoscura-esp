import { useState } from 'react'
import { KEY_PRESETS_PJ, excluidosDePreset, faltantesDePreset, guardarJson, leerJson, presetDeSeleccion } from './simPresets'

const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', minWidth: 0 }

// Presets de jugadores: guardás quiénes de la mesa participan y los recuperás con un toque.
export default function SimPresetPj({ nombresMesa, excluidos, setExcluidos, setAviso }) {
  const [presets, setPresets] = useState(() => leerJson(KEY_PRESETS_PJ, []))
  const [nombre, setNombre] = useState('')
  const [elegido, setElegido] = useState('')
  const guardar = (l) => { setPresets(l); guardarJson(KEY_PRESETS_PJ, l) }
  const guardarActual = (e) => {
    e.preventDefault()
    const n = nombre.trim()
    if (!n || !nombresMesa.length) return
    const id = presets.find((p) => p.nombre === n)?.id || `p${Date.now().toString(36)}`
    guardar([...presets.filter((p) => p.id !== id), { id, nombre: n, pjs: presetDeSeleccion(nombresMesa, excluidos) }])
    setElegido(id)
    setNombre('')
    setAviso?.(`Preset «${n}» guardado con ${presetDeSeleccion(nombresMesa, excluidos).length} jugador(es).`)
  }
  const aplicar = (id) => {
    setElegido(id)
    const p = presets.find((x) => x.id === id)
    if (!p) return
    setExcluidos(excluidosDePreset(p, nombresMesa))
    const falta = faltantesDePreset(p, nombresMesa)
    setAviso?.(falta.length ? `Preset «${p.nombre}» aplicado. Ya no están en la mesa: ${falta.join(', ')}.` : `Preset «${p.nombre}» aplicado.`)
  }
  const sel = presets.find((p) => p.id === elegido)
  return (
    <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '6px 0' }} role="group" aria-label="Presets de jugadores">
      <label>Preset <select style={inp} value={elegido} onChange={(e) => aplicar(e.target.value)} aria-label="Preset de jugadores">
        <option value="">— elegir —</option>
        {presets.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.pjs.length})</option>)}
      </select></label>
      {sel && <button type="button" className="btn ghost sm" aria-label={`Borrar el preset ${sel.nombre}`} onClick={() => { guardar(presets.filter((p) => p.id !== sel.id)); setElegido('') }}>✕ Borrar</button>}
      <form onSubmit={guardarActual} className="row" style={{ gap: 6 }}>
        <input style={{ ...inp, width: 150 }} placeholder="Nombre del preset" aria-label="Nombre del preset" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button type="submit" className="btn ghost sm" disabled={!nombre.trim() || !nombresMesa.length} title="Guarda los jugadores de la mesa que están marcados ahora">Guardar los marcados</button>
      </form>
    </div>
  )
}
