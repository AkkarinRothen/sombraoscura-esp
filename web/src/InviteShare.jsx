import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import qrcode from 'qrcode-generator'

// Modal con el QR de la invitación y la variante corta del mensaje (Discord/Telegram/SMS).
export default function InviteShare({ url, textoCorto, cerrar }) {
  const [copiado, setCopiado] = useState('')

  const qr = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(url)
    q.make()
    return q
  }, [url])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cerrar])

  const copiar = (id, txt) => {
    navigator.clipboard?.writeText(txt)
    setCopiado(id)
    setTimeout(() => setCopiado(''), 2000)
  }

  const n = qr.getModuleCount()
  const quiet = 3
  const cells = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) cells.push(<rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width="1" height="1" />)
    }
  }

  return createPortal(
    <div className="modal-bg" onClick={cerrar} role="dialog" aria-modal="true" aria-label="Compartir invitación">
      <div className="modal-sheet invite-share" onClick={(e) => e.stopPropagation()}>
        <div className="modal-bar">
          <b>Compartir invitación</b>
          <button type="button" className="btn ghost sm" onClick={cerrar} autoFocus>✕ Cerrar</button>
        </div>
        <div className="invite-share-body">
          <svg
            className="invite-qr"
            viewBox={`0 0 ${n + quiet * 2} ${n + quiet * 2}`}
            role="img"
            aria-label="Código QR con el enlace de la mesa"
            shapeRendering="crispEdges"
          >
            <rect width="100%" height="100%" fill="#fff" />
            <g fill="#0c0b0d">{cells}</g>
          </svg>
          <p className="invite-hint">Escaneá para abrir la mesa y elegir personaje.</p>
          <label className="invite-label" htmlFor="invite-short">Mensaje corto (Discord, Telegram, SMS)</label>
          <textarea id="invite-short" readOnly rows={4} value={textoCorto} onFocus={(e) => e.currentTarget.select()} />
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn sm" onClick={() => copiar('corto', textoCorto)}>
              {copiado === 'corto' ? '✓ Mensaje copiado' : 'Copiar mensaje corto'}
            </button>
            <button type="button" className="btn ghost sm" onClick={() => copiar('url', url)}>
              {copiado === 'url' ? '✓ Enlace copiado' : 'Copiar solo el enlace'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
