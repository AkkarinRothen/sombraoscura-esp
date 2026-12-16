// Pestañas internas del simulador (accesibles con teclado: flechas izquierda/derecha).
export default function Pestanas({ valor, alCambiar, items, etiqueta }) {
  const teclas = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const j = (i + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length
    alCambiar(items[j][0])
    e.currentTarget.parentElement.children[j]?.focus()
  }
  return (
    <div role="tablist" aria-label={etiqueta} className="sim-tabs">
      {items.map(([clave, nombre, insignia], i) => (
        <button
          key={clave}
          type="button"
          role="tab"
          id={`sim-tab-${clave}`}
          aria-selected={valor === clave}
          aria-controls={`sim-panel-${clave}`}
          tabIndex={valor === clave ? 0 : -1}
          className={valor === clave ? 'on' : ''}
          onClick={() => alCambiar(clave)}
          onKeyDown={(e) => teclas(e, i)}
        >
          {nombre}{insignia ? <span className="sim-ins">{insignia}</span> : null}
        </button>
      ))}
    </div>
  )
}
