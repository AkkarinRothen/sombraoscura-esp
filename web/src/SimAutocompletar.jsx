import { useEffect, useId, useRef, useState } from 'react'
import { aplicarSugerencia, sugerencias, tokenActual } from './listaMonstruos'

// Cuadro de texto para listas de monstruos con sugerencias del Bestiario mientras se escribe.
// Teclado: ↑ ↓ para moverse, Enter o Tab para elegir, Esc para cerrar. Táctil: tocar la sugerencia.
export default function AreaMonstruos({ value, onChange, bestiario, areaRef, style, ...resto }) {
  const interno = useRef(null)
  const ref = areaRef || interno
  const idLista = useId()
  const [cursor, setCursor] = useState(0)
  const [activo, setActivo] = useState(0)
  const [cerrado, setCerrado] = useState(false)
  const [enfoque, setEnfoque] = useState(false)
  const pendiente = useRef(null)

  const tok = enfoque && !cerrado ? tokenActual(value, cursor) : null
  const opciones = tok ? sugerencias(tok.consulta, bestiario) : []
  const abierto = opciones.length > 0

  useEffect(() => {
    if (pendiente.current != null && ref.current) {
      ref.current.setSelectionRange(pendiente.current, pendiente.current)
      pendiente.current = null
    }
  }, [value, ref])

  const leerCursor = (e) => setCursor(e.target.selectionStart ?? e.target.value.length)
  const elegir = (m) => {
    if (!tok) return
    const r = aplicarSugerencia(value, tok, m.nombre)
    pendiente.current = r.cursor
    onChange({ target: { value: r.texto } })
    setCursor(r.cursor)
    setActivo(0)
    ref.current?.focus()
  }
  const alTeclear = (e) => {
    if (!abierto) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo((a) => (a + 1) % opciones.length) } else if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((a) => (a - 1 + opciones.length) % opciones.length) } else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); elegir(opciones[Math.min(activo, opciones.length - 1)]) } else if (e.key === 'Escape') { e.preventDefault(); setCerrado(true) }
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <textarea
        {...resto}
        ref={ref}
        style={style}
        value={value}
        role="combobox"
        aria-expanded={abierto}
        aria-controls={idLista}
        aria-autocomplete="list"
        aria-activedescendant={abierto ? `${idLista}-${Math.min(activo, opciones.length - 1)}` : undefined}
        onChange={(e) => { onChange(e); leerCursor(e); setCerrado(false); setActivo(0) }}
        onKeyDown={alTeclear}
        onKeyUp={(e) => { if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) leerCursor(e) }}
        onClick={leerCursor}
        onSelect={leerCursor}
        onFocus={(e) => { setEnfoque(true); leerCursor(e) }}
        onBlur={() => setTimeout(() => setEnfoque(false), 150)}
      />
      {abierto && (
        <ul id={idLista} role="listbox" aria-label="Monstruos del Bestiario" style={{ position: 'absolute', zIndex: 20, left: 8, top: '100%', margin: '2px 0 0', padding: 4, listStyle: 'none', background: 'var(--panel, var(--bg))', border: '1px solid var(--line)', borderRadius: 6, minWidth: 240, maxWidth: '90%', boxShadow: '0 6px 18px rgba(0,0,0,.5)' }}>
          {opciones.map((m, i) => (
            <li key={m.id} id={`${idLista}-${i}`} role="option" aria-selected={i === activo}>
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => elegir(m)}
                style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 10px', minHeight: 40, background: i === activo ? 'rgba(212,168,67,.18)' : 'transparent', color: 'var(--text)', border: 0, borderRadius: 4, font: 'inherit', cursor: 'pointer' }}
              >
                {m.nombre} <span className="hint" style={{ margin: 0 }}>NV {m.nv} · PG {m.pg} · CA {m.ca}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
