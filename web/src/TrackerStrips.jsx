import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getMonsters, useSupplements } from './supplements'
import { loadHomebrew } from './homebrew'
import { leerJugadoresMesa } from './lobbyPlayers'
import { compressImageFile } from './MonsterCardsModal'
import { IconPrint, IconTrash, IconUpload } from './Icons'
import {
  AL_OPTIONS,
  MOD_KEYS,
  STRIPS_PER_PAGE,
  blankStrip,
  expandStrips,
  loadStrips,
  paginateStrips,
  renderData,
  saveStrips,
  stripFromMesaPlayer,
  stripFromMonster,
  stripFromPj,
} from './trackerStrips'

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function Strip({ s }) {
  return (
    <div className="ts-strip">
      <div className="ts-gm">
        <div className="ts-banner">{s.nombre || ' '}</div>
        {s.subtitulo && <div className="ts-sub">{s.subtitulo}</div>}
        <div className="ts-boxes">
          <div className="ts-box"><b>{s.ca || ''}</b><small>CA</small></div>
          <div className="ts-box"><b>{s.pg || ''}</b><small>PG</small></div>
          <div className="ts-box ts-blank"><b /><small>PG actual</small></div>
          <div className="ts-box"><b>{s.nv || ''}</b><small>NV</small></div>
        </div>
        <div className="ts-mods">
          {MOD_KEYS.map((k) => (
            <div key={k} className="ts-mod"><small>{k}</small><b>{s.mods?.[k] || ''}</b></div>
          ))}
        </div>
        <div className="ts-meta">
          {s.al && <span>AL {s.al}</span>}
          {s.mv && <span>MV {s.mv}</span>}
          {s.kind === 'pj' && <span>XP ____ · Suerte ☐</span>}
        </div>
        {s.ataquesList.length > 0 && (
          <ul className="ts-atq">
            {s.ataquesList.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
        )}
        {s.rasgosList.length > 0 && (
          <div className="ts-rasgos">
            {s.rasgosList.map((r, i) => {
              const dot = r.indexOf('.')
              const title = dot > 0 && dot < 30
              return <p key={i}>{title ? <><b>{r.slice(0, dot + 1)}</b>{r.slice(dot + 1)}</> : r}</p>
            })}
          </div>
        )}
        {s.nota && <p className="ts-nota"><b>Nota:</b> {s.nota}</p>}
      </div>
      <div className="ts-fold" aria-hidden="true" />
      <div className="ts-player">
        <div className="ts-banner">{s.nombre || ' '}{s.copyTotal > 1 ? ` #${s.copyIndex}` : ''}</div>
        <div className="ts-art">{s.imageSrc ? <img src={s.imageSrc} alt={s.nombre} /> : null}</div>
      </div>
    </div>
  )
}

function Pages({ pages }) {
  return pages.map((p, i) => (
    <div key={i} className="ts-sheet">
      {p.map((s) => <Strip key={s.key} s={s} />)}
    </div>
  ))
}

export default function TrackerStrips() {
  const supps = useSupplements()
  const [strips, setStrips] = useState(loadStrips)
  const [selId, setSelId] = useState(() => loadStrips()[0]?.id || '')
  const [q, setQ] = useState('')
  const [notice, setNotice] = useState('')
  const fileRef = useRef(null)

  const monsters = useMemo(
    () => [...loadHomebrew().monsters, ...getMonsters(supps)].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [supps]
  )
  const matches = useMemo(() => {
    const nq = norm(q)
    if (!nq) return []
    return monsters.filter((m) => norm(m.nombre).includes(nq)).slice(0, 8)
  }, [q, monsters])

  useEffect(() => saveStrips(strips), [strips])

  const printable = useMemo(() => expandStrips(strips), [strips])
  const pages = useMemo(() => paginateStrips(printable), [printable])
  const sel = strips.find((s) => s.id === selId) || null

  const flash = (m) => {
    setNotice(m)
    setTimeout(() => setNotice((c) => (c === m ? '' : c)), 3000)
  }
  const add = (s) => {
    setStrips((l) => [...l, s])
    setSelId(s.id)
  }
  const patch = (id, p) => setStrips((l) => l.map((s) => (s.id === id ? { ...s, ...p } : s)))
  const remove = (id) => {
    setStrips((l) => l.filter((s) => s.id !== id))
    if (selId === id) setSelId('')
  }

  const addPjs = async () => {
    let roster = []
    try {
      const a = JSON.parse(localStorage.getItem('sombraoscura_pjs_v1'))
      roster = Array.isArray(a) ? a.filter((p) => p?.stats) : []
    } catch { /* lista vacía */ }
    const mesa = leerJugadoresMesa()
    const names = new Set(roster.map((p) => String(p.nombre || '').trim()))
    const extra = mesa.filter((j) => !names.has(j.nombre))
    if (!roster.length && !extra.length) {
      flash('No hay personajes guardados. Creá uno en el Creador o abrí el Lobby para cargar la mesa.')
      return
    }
    const { derivados, armasEquipo } = await import('./Creator')
    const made = roster.map((pj) => {
      const D = derivados(pj)
      return stripFromPj(pj, D, armasEquipo(pj, D))
    })
    const all = [...made, ...extra.map(stripFromMesaPlayer)]
    setStrips((l) => [...l, ...all])
    setSelId(all[0].id)
    flash(`Se agregaron ${all.length} jugador${all.length === 1 ? '' : 'es'}`)
  }

  const onFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !sel) return
    try {
      patch(sel.id, { image: await compressImageFile(f, 600) })
    } catch (err) {
      flash(err.message || 'No se pudo cargar la imagen')
    }
  }

  const print = () => {
    if (!printable.length) return
    let el = document.getElementById('sd-ts-page-style')
    if (!el) {
      el = document.createElement('style')
      el.id = 'sd-ts-page-style'
      document.head.appendChild(el)
    }
    el.textContent = '@page { size: A4 landscape; margin: 7mm; }'
    document.body.classList.add('printing-tracker-strips')
    let done = false
    const cleanup = () => {
      if (done) return
      done = true
      document.body.classList.remove('printing-tracker-strips')
      document.getElementById('sd-ts-page-style')?.remove()
      window.removeEventListener('afterprint', cleanup)
    }
    window.addEventListener('afterprint', cleanup)
    requestAnimationFrame(() => {
      window.print()
      setTimeout(cleanup, 1500)
    })
  }

  useEffect(() => () => {
    document.body.classList.remove('printing-tracker-strips')
    document.getElementById('sd-ts-page-style')?.remove()
  }, [])

  const setMod = (k, v) => patch(sel.id, { mods: { ...sel.mods, [k]: v } })

  return (
    <div className="panel ts-panel noprint">
      <h3 style={{ marginTop: 0 }}>Tiras de seguimiento imprimibles</h3>
      <p className="hint">
        Armá tiras plegables (5 por hoja A4 horizontal). Imprimilas, doblalas por la línea central y parate cada una como una carpa:
        el lado de los jugadores muestra nombre e ilustración y el tuyo (rotado) lleva CA, PG, modificadores, ataques y rasgos.
        Todo se puede editar antes de imprimir.
      </p>

      <div className="ts-add">
        <div className="ts-search">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar monstruo del Bestiario…"
            aria-label="Buscar monstruo para agregar una tira"
          />
          {matches.length > 0 && (
            <div className="ts-results">
              {matches.map((m) => (
                <button key={m.id} type="button" onClick={() => { add(stripFromMonster(m)); setQ('') }}>
                  {m.nombre} <small>NV {m.nv}</small>
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="btn ghost sm" onClick={addPjs}>+ Mis personajes / mesa</button>
        <button type="button" className="btn ghost sm" onClick={() => add(blankStrip())}>+ Tira en blanco</button>
        <button type="button" className="btn sm" onClick={print} disabled={!printable.length}>
          <IconPrint size={14} /> Imprimir / PDF
        </button>
      </div>

      {notice && <div className="mc-notice" role="status">{notice}</div>}

      {strips.length === 0 ? (
        <p className="hint">Todavía no hay tiras. Buscá un monstruo, traé a tus jugadores o empezá con una en blanco.</p>
      ) : (
        <div className="ts-list">
          {strips.map((s) => (
            <div key={s.id} className={`ts-item${s.id === selId ? ' on' : ''}`}>
              <button type="button" className="ts-item-name" onClick={() => setSelId(s.id === selId ? '' : s.id)}>
                {s.nombre || '(sin nombre)'}
                <small>{s.kind === 'pj' ? 'PJ' : s.kind === 'monster' ? 'Monstruo' : 'Libre'}{s.nv !== '' ? ` · NV ${s.nv}` : ''}</small>
              </button>
              <label className="ts-qty">×
                <input type="number" min="1" max="20" value={s.qty} onChange={(e) => patch(s.id, { qty: e.target.value })} aria-label={`Copias de ${s.nombre}`} />
              </label>
              <button type="button" className="btn ghost sm" onClick={() => remove(s.id)} aria-label={`Quitar ${s.nombre || 'tira'}`}>
                <IconTrash size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {sel && (
        <div className="ts-editor">
          <div className="ts-ed-grid">
            <label className="f">Nombre
              <input value={sel.nombre} onChange={(e) => patch(sel.id, { nombre: e.target.value })} maxLength={40} />
            </label>
            <label className="f">Subtítulo
              <input value={sel.subtitulo} onChange={(e) => patch(sel.id, { subtitulo: e.target.value })} maxLength={50} placeholder="Linaje · título" />
            </label>
            <label className="f">CA
              <input value={sel.ca} onChange={(e) => patch(sel.id, { ca: e.target.value })} maxLength={12} />
            </label>
            <label className="f">PG
              <input value={sel.pg} onChange={(e) => patch(sel.id, { pg: e.target.value })} maxLength={8} />
            </label>
            <label className="f">NV
              <input value={sel.nv} onChange={(e) => patch(sel.id, { nv: e.target.value })} maxLength={4} />
            </label>
            <label className="f">Alineamiento
              <select value={sel.al} onChange={(e) => patch(sel.id, { al: e.target.value })}>
                {AL_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="f">Movimiento
              <input value={sel.mv} onChange={(e) => patch(sel.id, { mv: e.target.value })} maxLength={30} placeholder="cerca, doble…" />
            </label>
          </div>
          <div className="ts-ed-mods">
            {MOD_KEYS.map((k) => (
              <label key={k} className="f">{k}
                <input value={sel.mods?.[k] || ''} onChange={(e) => setMod(k, e.target.value)} maxLength={4} />
              </label>
            ))}
          </div>
          <label className="f">Ataques (uno por línea)
            <textarea rows={3} value={sel.ataques} onChange={(e) => patch(sel.id, { ataques: e.target.value })} />
          </label>
          <label className="f">Rasgos / talentos (uno por línea)
            <textarea rows={4} value={sel.rasgos} onChange={(e) => patch(sel.id, { rasgos: e.target.value })} />
          </label>
          <label className="f">Nota del MJ
            <input value={sel.nota} onChange={(e) => patch(sel.id, { nota: e.target.value })} maxLength={200} />
          </label>
          <div className="f">
            <span>Ilustración (URL, Google Drive o subir imagen)</span>
            <div className="row" style={{ gap: 6, marginTop: 4 }}>
              <input
                style={{ flex: 1, minWidth: 0 }}
                value={sel.image?.startsWith('data:') ? '' : (sel.image || '')}
                onChange={(e) => patch(sel.id, { image: e.target.value })}
                placeholder={sel.image?.startsWith('data:') ? 'Imagen local cargada (pegá una URL para reemplazar)' : 'https://…'}
              />
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFile} />
              <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>
                <IconUpload size={13} /> Subir
              </button>
              {sel.image && <button type="button" className="btn ghost sm" onClick={() => patch(sel.id, { image: '' })}>Quitar</button>}
            </div>
          </div>
        </div>
      )}

      {sel && (
        <div className="ts-preview">
          <div className="ts-preview-label">Vista previa</div>
          <Strip s={{ ...renderData(sel), copyIndex: 1, copyTotal: 1 }} />
        </div>
      )}

      {printable.length > 0 && (
        <p className="hint">{printable.length} {printable.length === 1 ? 'tira' : 'tiras'} · {pages.length} {pages.length === 1 ? 'hoja' : 'hojas'} A4 horizontal ({STRIPS_PER_PAGE} por hoja)</p>
      )}

      {printable.length > 0 && createPortal(
        <div className="ts-print-root" aria-hidden="true"><Pages pages={pages} /></div>,
        document.body
      )}
    </div>
  )
}
