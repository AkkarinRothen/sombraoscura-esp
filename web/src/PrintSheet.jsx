import { useEffect, useRef, useState } from 'react'

// Ajusta el tamaño de letra de los elementos [data-fit] para que el texto
// entre en su recuadro (solo mide cuando la hoja está visible, es decir al imprimir).
function desborda(el) {
  const box = el.closest('.sd-box')
  return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 || (!!box && box.scrollHeight > box.clientHeight + 1)
}
function ajustarTextos(root) {
  if (!root) return
  root.querySelectorAll('[data-fit]').forEach((el) => {
    el.style.fontSize = ''
    el.classList.remove('fit-wrap')
    if (!el.clientWidth) return
    const base = parseFloat(getComputedStyle(el).fontSize)
    const min = base * 0.62
    let f = base
    while (desborda(el) && f > min) {
      f -= 0.5
      el.style.fontSize = `${f}px`
    }
    if (el.dataset.fit === 'line' && desborda(el)) el.classList.add('fit-wrap') // último recurso: dos líneas, nunca cortar
  })
}

export default function PrintSheet({ data }) {
  const {
    nombre = '',
    linaje = '',
    clase = '',
    nivel = 1,
    titulo = '',
    alineamiento = '',
    trasfondo = '',
    deidad = '',
    stats = {},
    pg = '',
    ca = '',
    ataques = [],
    talentos = [],
    equipo = [],
    gratis = [],
    espaciosMax = 10,
    oro = {},
    imagen = '',
    conjurosDetalle = [],
    historia = '',
    habilidadesCompletas = [],
    notas = '',
  } = data

  const pxMax = (parseInt(nivel, 10) || 1) * 10
  const maxSlots = Math.max(10, Math.min(20, parseInt(espaciosMax, 10) || 10))
  const slots = Array.from({ length: 20 }, (_, i) => {
    if (i < equipo.length) return { n: i + 1, txt: equipo[i], locked: false }
    if (i >= maxSlots) return { n: i + 1, txt: '', locked: true }
    return { n: i + 1, txt: '', locked: false }
  })

  const statBox = (label, key) => {
    const pair = stats[key] || ['', '']
    const val = Array.isArray(pair) ? pair[0] : ''
    const m = Array.isArray(pair) ? pair[1] : pair
    return (
      <div className="sd-box sd-stat">
        <span className="sd-lbl">{label}</span>
        <div className="sd-stat-vals">
          <span className="sd-line">{val}</span>
          <span className="sd-slash">/</span>
          <span className="sd-line">{m}</span>
        </div>
      </div>
    )
  }

  const rootRef = useRef(null)
  const [land, setLand] = useState(false)
  useEffect(() => {
    const run = () => ajustarTextos(rootRef.current)
    window.addEventListener('beforeprint', run)
    return () => window.removeEventListener('beforeprint', run)
  }, [])
  const hayAbilTexto = habilidadesCompletas.some((g) => g.items.some((h) => (h.texto || '').trim().length > 0))

  const tieneReversoTexto = conjurosDetalle.length > 0 || !!historia || !!notas

  return (
    <div className="sd-print-doc" aria-hidden="true" ref={rootRef}>
    <div className="sd-print">
      {/* COLUMNA IZQUIERDA: Logo + Stats + PG/CA + Ataques */}
      <div className="sd-col-left">
        <div className="sd-logo">Sombraoscura</div>

        <div className="sd-stats-grid">
          {statBox('FUE', 'fue')}
          {statBox('INT', 'int')}
          {statBox('DES', 'des')}
          {statBox('SAB', 'sab')}
          {statBox('CON', 'con')}
          {statBox('CAR', 'car')}
        </div>

        <div className="sd-vitals-grid">
          <div className="sd-box sd-dark-box">
            <div className="sd-bar">PG</div>
            <div className="sd-big">{pg || ''}</div>
          </div>
          <div className="sd-box sd-dark-box">
            <div className="sd-bar">CA</div>
            <div className="sd-big">{ca || ''}</div>
          </div>
        </div>

        <div className="sd-box sd-dark-box sd-attacks">
          <div className="sd-bar">ATAQUES</div>
          <div data-fit="box" className={`sd-box-body sd-atq-body${ataques.length > 5 ? ' compact' : ''}`}>
            {ataques.map((a, i) => <p key={i}>{a}</p>)}
          </div>
        </div>
      </div>

      {/* COLUMNA CENTRAL: Identidad */}
      <div className="sd-col-mid">
        <div className="sd-box sd-field sd-name">
          <span className="sd-lbl">NOMBRE</span>
          <div className="sd-val-lg">{nombre}</div>
        </div>
        <div className="sd-box sd-field">
          <span className="sd-lbl">LINAJE</span>
          <div className="sd-val">{linaje}</div>
        </div>
        <div className="sd-box sd-field">
          <span className="sd-lbl">CLASE</span>
          <div className="sd-val">{clase}</div>
        </div>
        <div className="sd-lvl-row">
          <div className="sd-box sd-field sd-lvl">
            <span className="sd-lbl">NIVEL</span>
            <div className="sd-val">{nivel}</div>
          </div>
          <div className="sd-box sd-field sd-xp">
            <span className="sd-lbl">PX</span>
            <div className="sd-stat-vals">
              <span className="sd-line" />
              <span className="sd-slash">/</span>
              <span className="sd-line">{pxMax}</span>
            </div>
          </div>
        </div>
        <div className="sd-box sd-field">
          <span className="sd-lbl">TÍTULO</span>
          <div className="sd-val">{titulo}</div>
        </div>
        <div className="sd-box sd-field">
          <span className="sd-lbl">ALINEAMIENTO</span>
          <div className="sd-val">{alineamiento}</div>
        </div>
        <div className="sd-box sd-field">
          <span className="sd-lbl">TRASFONDO</span>
          <div className="sd-val">{trasfondo}</div>
        </div>
        <div className="sd-box sd-field">
          <span className="sd-lbl">DEIDAD</span>
          <div className="sd-val">{deidad}</div>
        </div>
      </div>

      {/* COLUMNA DERECHA: Talentos/Conjuros + Equipo */}
      <div className="sd-col-right">
        <div className="sd-box sd-dark-box sd-talents">
          <div className="sd-bar">TALENTOS / CONJUROS</div>
          <div data-fit="box" className={`sd-box-body sd-tal-body${talentos.filter(Boolean).length > 8 ? ' dense' : talentos.filter(Boolean).length > 4 ? ' med' : ''}`}>
            {talentos.filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}
          </div>
        </div>

        <div className="sd-box sd-dark-box sd-gear">
          <div className="sd-gear-head">
            <div className="sd-bar">EQUIPO</div>
            <div className="sd-coins">
              <span>MO <b>{oro.mo ?? ''}</b></span>
              <span>MP <b>{oro.mp ?? ''}</b></span>
              <span>MC <b>{oro.mc ?? ''}</b></span>
            </div>
          </div>
          <div className="sd-gear-grid">
            <ol className="sd-gear-col">
              {slots.slice(0, 10).map((s) => (
                <li key={s.n} className={s.locked ? 'locked' : ''}>
                  <span>{s.n}.</span><div data-fit="line" title={s.txt}>{s.txt}</div>
                </li>
              ))}
            </ol>
            <ol className="sd-gear-col" start={11}>
              {slots.slice(10, 20).map((s) => (
                <li key={s.n} className={s.locked ? 'locked' : ''}>
                  <span>{s.n}.</span><div data-fit="line" title={s.txt}>{s.txt}</div>
                </li>
              ))}
            </ol>
            <div className="sd-free">
              <div className="sd-free-bar">SIN ESPACIO</div>
              <div className="sd-free-body" data-fit="box">
                {gratis.map((g, i) => <p key={i}>{g}</p>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    {imagen && (
      <div className={`sd-print-p2${tieneReversoTexto ? ' split' : ' full'}${land ? ' land' : ''}`}>
        <div className="sd-p2-art">
          <img src={imagen} alt={nombre} onLoad={(e) => setLand(e.target.naturalWidth > e.target.naturalHeight * 1.15)} />
          <div className="sd-p2-cap">
            <b>{nombre}</b>
            <span>{[linaje, clase, nivel && `Nivel ${nivel}`].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
        {tieneReversoTexto && (
          <div className="sd-box sd-dark-box sd-p2-lore">
            <div className="sd-bar">{conjurosDetalle.length ? 'GRIMORIO Y NOTAS' : 'HISTORIA Y NOTAS'}</div>
            <div className="sd-box-body sd-p2-body">
              {historia && <p className="sd-p2-hist"><i>{historia}</i></p>}
              {conjurosDetalle.map((sp, i) => (
                <div key={i} className="sd-p2-spell">
                  <b>{sp.nombre}</b>
                  {sp.meta && <span className="sd-p2-meta"> ({sp.meta})</span>}
                  {sp.desc && <p>{sp.desc}</p>}
                </div>
              ))}
              {notas && <p className="sd-p2-notes"><b>Notas:</b> {notas}</p>}
            </div>
          </div>
        )}
      </div>
    )}
    {hayAbilTexto && (
      <div className="sd-print-p3">
        <div className="sd-box sd-dark-box">
          <div className="sd-bar">HABILIDADES Y TALENTOS</div>
          <div className="sd-p3-body">
            {habilidadesCompletas.map((g) => (
              <section key={g.cat}>
                <h4>{g.cat}</h4>
                {g.items.map((h, i) => <p key={i}><b>{h.nombre}.</b> {h.texto}</p>)}
              </section>
            ))}
          </div>
        </div>
      </div>
    )}
    </div>
  )
}
