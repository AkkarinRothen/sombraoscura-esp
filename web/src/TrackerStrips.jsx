import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getMonsters, useSupplements } from './supplements'
import { loadHomebrew } from './homebrew'
import { leerJugadoresMesa } from './lobbyPlayers'
import { compressImageFile } from './MonsterCardsModal'
import { useAuth } from './auth'
import { isFirebaseConfigured } from './firebaseConfig'
import { cloudReady, deleteCloudSet, listCloudSets, loadCloudImage, saveCloudImage, saveCloudSet } from './stripsCloud'
import { IconPrint, IconTrash, IconUpload } from './Icons'
import {
  AL_OPTIONS,
  IMG_CACHE_KEY,
  MOD_KEYS,
  PAPERS,
  PER_PAGE_OPTIONS,
  blankStrip,
  cropStyle,
  expandStrips,
  exportSetJson,
  loadPrintOptions,
  loadSets,
  loadStrips,
  mergeSets,
  newSet,
  paginateStrips,
  parseSetJson,
  printLayout,
  renderData,
  saveSets,
  savePrintOptions,
  saveStrips,
  stripFromMesaPlayer,
  stripFromMonster,
  stripFromPj,
} from './trackerStrips'

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function Strip({ s }) {
  const pgBox = s.pgActual !== '' && s.pgActual !== undefined ? s.pgActual : ''
  return (
    <div className="ts-strip">
      <div className="ts-gm">
        <div className="ts-banner">{s.nombre || ' '}</div>
        {s.subtitulo && <div className="ts-sub">{s.subtitulo}</div>}
        <div className="ts-boxes">
          <div className="ts-box"><b>{s.ca || ''}</b><small>CA</small></div>
          <div className="ts-box"><b>{s.pg || ''}</b><small>PG</small></div>
          <div className="ts-box ts-blank"><b>{pgBox}</b><small>PG actual</small></div>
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
          {s.moral && <span>Moral {s.moral}</span>}
          {s.kind === 'pj' && <span>XP ____ · Suerte ☐</span>}
        </div>
        {s.ataquesParsed?.length > 0 && (
          <ul className="ts-atq">
            {s.ataquesParsed.map((a, i) => (
              <li key={i}>
                {a.n ? (
                  <>
                    <b>{a.n}× {a.name}</b>{a.range && <> ({a.range})</>}
                    {a.bonus && <> <b>{a.bonus}</b>{a.computed && <sup title="Bono calculado con el modificador">*</sup>}</>}
                    {a.dmg && <> · {a.dmg}</>}
                  </>
                ) : a.text}
              </li>
            ))}
          </ul>
        )}
        {s.conjurosList?.length > 0 && (
          <div className="ts-rasgos ts-spells">
            <div className="ts-h">Conjuros</div>
            {s.conjurosList.map((r, i) => <TraitLine key={i} text={r} />)}
          </div>
        )}
        {s.rasgosList.length > 0 && (
          <div className="ts-rasgos">
            {s.rasgosList.map((r, i) => <TraitLine key={i} text={r} />)}
          </div>
        )}
        {s.nota && <p className="ts-nota"><b>Nota:</b> {s.nota}</p>}
      </div>
      <div className="ts-fold" aria-hidden="true" />
      <div className="ts-player">
        <div className="ts-banner">{s.nombre || ' '}{s.copyTotal > 1 ? ` #${s.copyIndex}` : ''}</div>
        <div className="ts-art">{s.imageSrc ? <img src={s.imageSrc} alt={s.nombre} style={cropStyle(s.crop)} /> : null}</div>
      </div>
    </div>
  )
}

function TraitLine({ text }) {
  const dot = text.indexOf('.')
  const title = dot > 0 && dot < 40
  return <p>{title ? <><b>{text.slice(0, dot + 1)}</b>{text.slice(dot + 1)}</> : text}</p>
}

function Pages({ pages }) {
  return pages.map((p, i) => (
    <div key={i} className="ts-sheet">
      {p.map((s) => <Strip key={s.key} s={s} />)}
    </div>
  ))
}

const download = (name, text) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tiras'

function readImgCache() {
  try {
    const o = JSON.parse(localStorage.getItem(IMG_CACHE_KEY) || '{}')
    return o && typeof o === 'object' ? o : {}
  } catch {
    return {}
  }
}

export default function TrackerStrips() {
  const { supps } = useSupplements()
  const { user } = useAuth()
  const uid = user?.uid || ''
  const [strips, setStrips] = useState(loadStrips)
  const [selId, setSelId] = useState(() => loadStrips()[0]?.id || '')
  const [q, setQ] = useState('')
  const [notice, setNotice] = useState('')
  const [print, setPrint] = useState(loadPrintOptions)
  const [imgs, setImgs] = useState(readImgCache)
  const [sets, setSets] = useState(loadSets)
  const [setName, setSetName] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const importRef = useRef(null)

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
  useEffect(() => savePrintOptions(print), [print])
  useEffect(() => { saveSets(sets) }, [sets])

  const layout = useMemo(() => printLayout(print), [print])
  const printable = useMemo(() => expandStrips(strips, imgs), [strips, imgs])
  const pages = useMemo(() => paginateStrips(printable, layout.perPage), [printable, layout.perPage])
  const sel = strips.find((s) => s.id === selId) || null

  const flash = (m) => {
    setNotice(m)
    setTimeout(() => setNotice((c) => (c === m ? '' : c)), 4000)
  }

  const cacheImg = (id, data) => {
    setImgs((cur) => {
      const next = { ...cur, [id]: data }
      const keys = Object.keys(next)
      const keep = keys.length > 24 ? Object.fromEntries(keys.slice(-24).map((k) => [k, next[k]])) : next
      try { localStorage.setItem(IMG_CACHE_KEY, JSON.stringify(keep)) } catch { /* caché local llena: sigue en memoria */ }
      return next
    })
  }

  // Descarga de la nube las ilustraciones "cloud:ID" que todavía no están en la caché local.
  const cloudIds = useMemo(() => [...new Set(strips.map((s) => String(s.image || '')).filter((v) => v.startsWith('cloud:')).map((v) => v.slice(6)))], [strips])
  useEffect(() => {
    if (!uid) return
    let alive = true
    for (const id of cloudIds) {
      if (imgs[id]) continue
      loadCloudImage(uid, id).then((d) => { if (alive && d) cacheImg(id, d) }).catch(() => {})
    }
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, cloudIds])

  // Sets de la nube: se mezclan con los locales al iniciar sesión.
  useEffect(() => {
    if (!uid) return
    let alive = true
    listCloudSets(uid)
      .then((cloud) => { if (alive && cloud) setSets((l) => mergeSets(l, cloud)) })
      .catch(() => {})
    return () => { alive = false }
  }, [uid])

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
      const data = await compressImageFile(f, 600)
      if (cloudReady(uid)) {
        try {
          const id = await saveCloudImage(uid, data)
          if (id) {
            cacheImg(id, data)
            patch(sel.id, { image: `cloud:${id}` })
            flash('Ilustración guardada en tu cuenta (nube)')
            return
          }
        } catch {
          flash('No se pudo subir a la nube: la imagen queda guardada solo en este navegador.')
        }
      } else if (isFirebaseConfigured) {
        flash('Iniciá sesión para guardar las ilustraciones en la nube. Por ahora quedan en este navegador.')
      }
      patch(sel.id, { image: data })
    } catch (err) {
      flash(err.message || 'No se pudo cargar la imagen')
    }
  }

  const doPrint = () => {
    if (!printable.length) return
    let el = document.getElementById('sd-ts-page-style')
    if (!el) {
      el = document.createElement('style')
      el.id = 'sd-ts-page-style'
      document.head.appendChild(el)
    }
    el.textContent = layout.pageRule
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
  const setCrop = (p) => patch(sel.id, { crop: { ...blankStrip().crop, ...sel.crop, ...p } })

  // ---- Sets ----
  const saveSet = async () => {
    if (!strips.length) return
    const name = setName.trim() || `Set ${new Date().toLocaleDateString('es-AR')}`
    const existing = sets.find((x) => norm(x.name) === norm(name))
    const set = existing ? { ...existing, strips, print, updatedAt: Date.now() } : newSet(name, strips, print)
    setSets((l) => [set, ...l.filter((x) => x.id !== set.id)])
    setSetName('')
    if (cloudReady(uid)) {
      setBusy(true)
      try {
        await saveCloudSet(uid, set)
        flash(`Set «${set.name}» guardado (este navegador y la nube)`)
      } catch (err) {
        flash(`Set «${set.name}» guardado en este navegador. Nube: ${err.message || 'no disponible'}`)
      } finally {
        setBusy(false)
      }
    } else {
      flash(`Set «${set.name}» guardado en este navegador${isFirebaseConfigured ? ' (iniciá sesión para sumarlo a la nube)' : ''}`)
    }
  }

  const loadSet = (set, append) => {
    const copies = set.strips.map((x) => ({ ...x, id: blankStrip().id }))
    setStrips((l) => (append ? [...l, ...copies] : copies))
    setSelId(copies[0]?.id || '')
    if (!append && set.print) setPrint(set.print)
    flash(`${append ? 'Sumadas' : 'Cargadas'} ${copies.length} tiras de «${set.name}»`)
  }

  const removeSet = async (set) => {
    if (!window.confirm(`¿Borrar el set «${set.name}»?`)) return
    setSets((l) => l.filter((x) => x.id !== set.id))
    if (cloudReady(uid)) {
      try { await deleteCloudSet(uid, set.id) } catch { flash('Se borró aquí, pero no se pudo borrar de la nube.') }
    }
  }

  const exportSet = (set) => download(`tiras-${slug(set.name)}.json`, exportSetJson(set, imgs))
  const exportCurrent = () => exportSet({ ...newSet(setName || 'Tiras actuales', strips, print) })

  const onImport = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const set = parseSetJson(await f.text())
      setSets((l) => [set, ...l])
      flash(`Importado «${set.name}» (${set.strips.length} tiras). Usá Cargar para abrirlo.`)
    } catch (err) {
      flash(err.message || 'No se pudo importar el archivo')
    }
  }

  const layoutVars = { '--ts-w': `${layout.stripW}mm`, '--ts-h': `${layout.stripH}mm`, '--ts-k': layout.k }

  return (
    <div className="panel ts-panel noprint">
      <h3 style={{ marginTop: 0 }}>Tiras de seguimiento imprimibles</h3>
      <p className="hint">
        Armá tiras plegables (hasta 5 por hoja). Imprimilas, doblalas por la línea central y parate cada una como una carpa:
        el lado de los jugadores muestra nombre e ilustración y el tuyo (rotado) lleva CA, PG, modificadores, ataques, conjuros y rasgos.
        Todo se puede editar antes de imprimir. Desde la pestaña Combate podés mandar los monstruos con su PG actual.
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
        <button type="button" className="btn sm" onClick={doPrint} disabled={!printable.length}>
          <IconPrint size={14} /> Imprimir / PDF
        </button>
      </div>

      <div className="ts-opts" role="group" aria-label="Opciones de impresión">
        <label className="f">Papel
          <select value={print.paper} onChange={(e) => setPrint({ ...print, paper: e.target.value })}>
            {Object.entries(PAPERS).map(([k, v]) => <option key={k} value={k}>{v.label} horizontal</option>)}
          </select>
        </label>
        <label className="f">Tiras por hoja
          <select value={print.perPage} onChange={(e) => setPrint({ ...print, perPage: Number(e.target.value) })}>
            {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}{n === 5 ? ' (compactas)' : n === 3 ? ' (más espacio)' : ' (máximo espacio)'}</option>)}
          </select>
        </label>
        <label className="f">Tinta
          <select value={print.ink} onChange={(e) => setPrint({ ...print, ink: e.target.value })}>
            <option value="color">Normal</option>
            <option value="bw">Ahorro de tinta (B/N)</option>
          </select>
        </label>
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
                <small>{s.kind === 'pj' ? 'PJ' : s.kind === 'monster' ? 'Monstruo' : 'Libre'}{s.nv !== '' ? ` · NV ${s.nv}` : ''}{s.pgActual !== '' && s.pgActual !== undefined ? ` · PG ${s.pgActual}/${s.pg}` : ''}</small>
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
            <label className="f">PG actual
              <input value={sel.pgActual ?? ''} onChange={(e) => patch(sel.id, { pgActual: e.target.value })} maxLength={8} placeholder="(vacío para anotar a mano)" />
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
            <label className="f">Moral
              <input value={sel.moral ?? ''} onChange={(e) => patch(sel.id, { moral: e.target.value })} maxLength={30} placeholder="CD 15 SAB (+0)" />
            </label>
          </div>
          <div className="ts-ed-mods">
            {MOD_KEYS.map((k) => (
              <label key={k} className="f">{k}
                <input value={sel.mods?.[k] || ''} onChange={(e) => setMod(k, e.target.value)} maxLength={4} />
              </label>
            ))}
          </div>
          <label className="f">Ataques (uno por línea; si falta el bono se calcula con F o D)
            <textarea rows={3} value={sel.ataques} onChange={(e) => patch(sel.id, { ataques: e.target.value })} />
          </label>
          <label className="f">Conjuros (uno por línea)
            <textarea rows={2} value={sel.conjuros ?? ''} onChange={(e) => patch(sel.id, { conjuros: e.target.value })} />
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
                value={/^(data:|cloud:)/.test(sel.image || '') ? '' : (sel.image || '')}
                onChange={(e) => patch(sel.id, { image: e.target.value })}
                placeholder={sel.image?.startsWith('cloud:') ? 'Imagen guardada en la nube (pegá una URL para reemplazar)' : sel.image?.startsWith('data:') ? 'Imagen local cargada (pegá una URL para reemplazar)' : 'https://…'}
              />
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFile} />
              <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>
                <IconUpload size={13} /> Subir
              </button>
              {sel.image && <button type="button" className="btn ghost sm" onClick={() => patch(sel.id, { image: '' })}>Quitar</button>}
            </div>
          </div>
          {sel.image && (
            <div className="ts-crop" role="group" aria-label="Encuadre de la ilustración">
              <label className="f">Zoom {Number(sel.crop?.z || 1).toFixed(1)}×
                <input type="range" min="1" max="3" step="0.1" value={sel.crop?.z || 1} onChange={(e) => setCrop({ z: Number(e.target.value) })} />
              </label>
              <label className="f">Horizontal
                <input type="range" min="0" max="100" value={sel.crop?.x ?? 50} onChange={(e) => setCrop({ x: Number(e.target.value) })} />
              </label>
              <label className="f">Vertical
                <input type="range" min="0" max="100" value={sel.crop?.y ?? 50} onChange={(e) => setCrop({ y: Number(e.target.value) })} />
              </label>
              <label className="ts-check"><input type="checkbox" checked={Boolean(sel.crop?.fit)} onChange={(e) => setCrop({ fit: e.target.checked })} /> Mostrar entera (sin recortar)</label>
              <button type="button" className="btn ghost sm" onClick={() => setCrop({ z: 1, x: 50, y: 50, fit: false })}>Restablecer</button>
            </div>
          )}
        </div>
      )}

      {sel && (
        <div className="ts-preview">
          <div className="ts-preview-label">Vista previa</div>
          <div className={`ts-print-vars${print.ink === 'bw' ? ' ts-bw' : ''}`} style={layoutVars}>
            <Strip s={{ ...renderData(sel, imgs), copyIndex: 1, copyTotal: 1 }} />
          </div>
        </div>
      )}

      {printable.length > 0 && (
        <p className="hint">
          {printable.length} {printable.length === 1 ? 'tira' : 'tiras'} · {pages.length} {pages.length === 1 ? 'hoja' : 'hojas'} {PAPERS[layout.paper].label} horizontal ({layout.perPage} por hoja)
        </p>
      )}

      <details className="ts-sets" open={sets.length > 0}>
        <summary>Sets guardados ({sets.length})</summary>
        <p className="hint">
          Guardá las tiras de un encuentro o mesa para reusarlas.{' '}
          {isFirebaseConfigured
            ? (uid ? 'Se sincronizan con tu cuenta.' : 'Iniciá sesión para sincronizarlos con la nube; mientras tanto quedan en este navegador.')
            : 'Quedan en este navegador.'}
        </p>
        <div className="ts-set-new">
          <input value={setName} onChange={(e) => setSetName(e.target.value)} maxLength={80} placeholder="Nombre del set (p. ej. Emboscada en el puente)" aria-label="Nombre del set" />
          <button type="button" className="btn sm" onClick={saveSet} disabled={!strips.length || busy}>Guardar tiras actuales</button>
          <button type="button" className="btn ghost sm" onClick={exportCurrent} disabled={!strips.length}>Exportar JSON</button>
          <input ref={importRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={onImport} />
          <button type="button" className="btn ghost sm" onClick={() => importRef.current?.click()}>Importar JSON</button>
        </div>
        {sets.map((set) => (
          <div key={set.id} className="ts-set">
            <span className="ts-set-name">{set.name} <small>{set.strips.length} tiras{set._cloud ? ' · ☁' : ''}</small></span>
            <button type="button" className="btn ghost sm" onClick={() => loadSet(set, false)}>Cargar</button>
            <button type="button" className="btn ghost sm" onClick={() => loadSet(set, true)}>Sumar</button>
            <button type="button" className="btn ghost sm" onClick={() => exportSet(set)}>Exportar</button>
            <button type="button" className="btn ghost sm" onClick={() => removeSet(set)} aria-label={`Borrar el set ${set.name}`}><IconTrash size={13} /></button>
          </div>
        ))}
      </details>

      {printable.length > 0 && createPortal(
        <div className={`ts-print-root${print.ink === 'bw' ? ' ts-bw' : ''}`} style={layoutVars} aria-hidden="true"><Pages pages={pages} /></div>,
        document.body
      )}
    </div>
  )
}
