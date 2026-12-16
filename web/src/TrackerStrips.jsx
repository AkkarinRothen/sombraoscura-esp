import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getAllArmas, getAllArmaduras, getAllClases, getMonsters, getSpells, useSupplements } from './supplements'
import { fmtOro, linajes } from './data'
import { loadHomebrew } from './homebrew'
import { leerFichasMesa } from './lobbyPlayers'
import { compressImageFile } from './MonsterCardsModal'
import { useAuth } from './auth'
import { isFirebaseConfigured } from './firebaseConfig'
import { cloudReady, deleteCloudSet, listCloudImages, listCloudSets, loadCloudImage, saveCloudImage, saveCloudSet } from './stripsCloud'
import { IconPrint, IconTrash, IconUpload } from './Icons'
import {
  AL_OPTIONS,
  FIELD_OPTIONS,
  IMG_CACHE_KEY,
  MOD_KEYS,
  NPC_TEMPLATES,
  PAPERS,
  PER_PAGE_OPTIONS,
  STRIP_STYLES,
  blankStrip,
  CONDITIONS,
  buildImageLibrary,
  cropStyle,
  duplicateStrip,
  hpBoxCount,
  expandStrips,
  groupStrips,
  hasRoomForTrack,
  MOD_LABELS,
  exportSetJson,
  filterImageLibrary,
  itemsFromText,
  loadEncounters,
  loadPrintOptions,
  loadSets,
  loadStrips,
  mergeSets,
  moveStrip,
  newEncounter,
  newSet,
  paginateStrips,
  parseSetJson,
  printLayout,
  renderData,
  saveEncounters,
  saveSets,
  shiftStrip,
  sortStrips,
  stripsFromEncounter,
  savePrintOptions,
  saveStrips,
  stripFromMesaPlayer,
  stripFromMonster,
  stripFromNpcTemplate,
  stripFromPj,
} from './trackerStrips'
import {
  AUTO_FIELDS,
  addLine,
  applyClassAndLineage,
  fillFromMonster,
  findMonsterByName,
  isStatless,
  markManual,
  normalizeMod,
  recalcStrip,
  spellLine,
  weaponLine,
} from './stripAuto'

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function Strip({ s, fields = {}, style = 'classic', layout }) {
  const f = (k) => fields[k] !== false
  const showTrack = fields.track === true || (f('fill') && s.weight !== undefined && hasRoomForTrack(s.weight, layout))
  const pgBox = s.pgActual !== '' && s.pgActual !== undefined ? s.pgActual : ''
  return (
    <div className={`ts-strip ts-st-${style}`} style={{ '--ts-t': s.textK || 1 }}>
      <div className="ts-gm">
        <div className="ts-banner">{s.nombre || ' '}{s.copyTotal > 1 ? ` #${s.copyIndex}` : ''}</div>
        {s.subtitulo && <div className="ts-sub">{s.subtitulo}</div>}
        <div className="ts-boxes">
          <div className="ts-box"><b>{s.ca || ''}</b><small>CA</small></div>
          <div className="ts-box"><b>{s.pg || ''}</b><small>PG</small></div>
          <div className="ts-box ts-blank"><b>{pgBox}</b><small>PG actual</small></div>
          <div className="ts-box"><b>{s.nv || ''}</b><small>NV</small></div>
        </div>
        {f('mods') && (
          <div className="ts-mods">
            {MOD_KEYS.map((k) => (
              <div key={k} className="ts-mod">
                <small>{MOD_LABELS[k] || k}</small>
                {s.scores?.[k] ? <><b>{s.scores[k]}</b><em>{s.mods?.[k] || ''}</em></> : <b>{s.mods?.[k] || ''}</b>}
              </div>
            ))}
          </div>
        )}
        {f('meta') && (
          <div className="ts-meta">
            {s.al && <span>AL {s.al}</span>}
            {s.mv && <span>MV {s.mv}</span>}
            {s.moral && <span>Moral {s.moral}</span>}
            {s.kind === 'pj' && <span>XP ____ · Suerte ☐</span>}
          </div>
        )}
        {f('ataques') && s.ataquesParsed?.length > 0 && (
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
        {f('conjuros') && s.conjurosList?.length > 0 && (
          <div className="ts-rasgos ts-spells">
            <div className="ts-h">Conjuros</div>
            {s.conjurosList.map((r, i) => <TraitLine key={i} text={r} />)}
          </div>
        )}
        {f('rasgos') && s.rasgosList.length > 0 && (
          <div className="ts-rasgos">
            {s.rasgosList.map((r, i) => <TraitLine key={i} text={r} />)}
          </div>
        )}
        {showTrack && (
          <div className="ts-track">
            {hpBoxCount(s.pg) > 0 && (
              <div className="ts-hp" aria-label="Casillas de PG">
                {Array.from({ length: hpBoxCount(s.pg) }, (_, i) => <i key={i} />)}
              </div>
            )}
            <div className="ts-cond">{CONDITIONS.map((c) => <span key={c}>☐ {c}</span>)}</div>
            <div className="ts-cond"><span>Iniciativa ____</span><span>Ronda ____</span></div>
          </div>
        )}
        {f('equipo') && s.equipoText && <p className="ts-equipo"><b>Equipo:</b> {s.equipoText}</p>}
        {f('nota') && s.nota && <p className="ts-nota"><b>Nota:</b> {s.nota}</p>}
        {style === 'notes' && <div className="ts-lines" aria-hidden="true" />}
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

function Pages({ pages, opts }) {
  return pages.map((p, i) => (
    <div key={i} className="ts-sheet">
      {p.map((s) => <Strip key={s.key} s={s} fields={opts.fields} style={opts.style} layout={opts} />)}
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
  const [encounters, setEncounters] = useState(loadEncounters)
  const [encText, setEncText] = useState('')
  const [encItems, setEncItems] = useState([])
  const [encName, setEncName] = useState('')
  const [libQ, setLibQ] = useState('')
  const [libBusy, setLibBusy] = useState(false)
  const [dragId, setDragId] = useState('')
  const [overId, setOverId] = useState('')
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
  useEffect(() => { saveEncounters(encounters) }, [encounters])

  const layout = useMemo(() => printLayout(print), [print])
  const printable = useMemo(() => {
    const ex = expandStrips(strips, imgs)
    return print.group === false ? ex : groupStrips(ex)
  }, [strips, imgs, print.group])
  const pages = useMemo(() => paginateStrips(printable, layout.perPage, print.group !== false), [printable, layout.perPage, print.group])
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
    const mesa = leerFichasMesa()
    const names = new Set(roster.map((p) => String(p.nombre || '').trim()))
    const extra = mesa.filter((j) => !names.has(j.nombre))
    if (!roster.length && !extra.length) {
      flash('No hay personajes guardados. Creá uno en el Creador o abrí el Lobby para cargar la mesa.')
      return
    }
    const { derivados, armasEquipo, itemInfo } = await import('./Creator')
    const spells = getSpells({ cs1: true, cs3: true })
    const made = roster.map((pj) => {
      const D = derivados(pj)
      const conjuros = (pj.conjuros || []).map((id) => {
        const sp = spells.find((x) => x.id === id)
        if (!sp) return ''
        return spellLine(sp, pj.clase)
      })
      const equipo = (pj.items || [])
        .filter((it) => it.k !== 'arma')
        .map((it) => {
          const inf = itemInfo(it)
          return inf ? `${String(inf.nombre).replace(/^✨\s*/, '')}${it.cant > 1 ? ` ×${it.cant}` : ''}` : ''
        })
      const deidad = typeof pj.deidad === 'string' ? pj.deidad : (pj.deidad?.nombre || '')
      return stripFromPj(pj, D, armasEquipo(pj, D), { conjuros, equipo, deidad, idiomas: pj.idiomas || [], oro: D.oroRest ? fmtOro(D.oroRest) : '' })
    })
    const all = [...made, ...extra.map((j) => stripFromMesaPlayer(j, { spells }))]
    setStrips((l) => [...l, ...all])
    setSelId(all[0].id)
    flash(`Se agregaron ${all.length} jugador${all.length === 1 ? '' : 'es'}${extra.length ? ` (${extra.length} de la mesa)` : ''}`)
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

  const ctx = useMemo(() => ({ armaduras: getAllArmaduras(), clases: getAllClases() }), [])
  const armas = useMemo(() => getAllArmas(), [])
  const spellList = useMemo(() => getSpells({ cs1: true, cs3: true }), [])
  const [wpn, setWpn] = useState('')
  const [spl, setSpl] = useState('')

  // Aplica un cambio a la tira seleccionada y recalcula lo que no esté editado a mano.
  // `release`: campos que el usuario pidió explícitamente recalcular al tocar este control.
  const update = (fn, release = []) => {
    if (!sel) return
    setStrips((l) => l.map((s) => {
      if (s.id !== sel.id) return s
      let next = fn(s)
      for (const f of release) next = markManual(next, f, false)
      return recalcStrip(next, ctx).strip
    }))
  }
  // Edición directa de un campo derivable: queda como "manual" (vacío = vuelve a ser automático).
  const editAuto = (field, value) => update((s) => markManual({ ...s, [field]: value }, field, String(value).trim() !== ''))
  const setMod = (k, v) => update((s) => markManual({ ...s, mods: { ...s.mods, [k]: v } }, `mods.${k}`, String(v).trim() !== ''))
  const setScore = (k, v) => update((s) => ({ ...s, scores: { ...s.scores, [k]: v.replace(/[^\d]/g, '').slice(0, 2) } }), [`mods.${k}`, 'ca', 'pg', 'moral'])
  const doRecalc = (force) => {
    update((s) => (force ? { ...s, manual: {} } : s))
    flash(force ? 'Recalculado todo (se pisaron las ediciones manuales)' : 'Recalculado (se respetó lo editado a mano)')
  }
  const monsterMatch = sel ? findMonsterByName(sel.nombre, monsters) : null
  const onName = (v) => {
    const m = findMonsterByName(v, monsters)
    if (m && sel && isStatless(sel) && sel.kind !== 'pj') {
      update((s) => ({ ...fillFromMonster({ ...s, nombre: v }, m) }))
      flash(`Rellenado desde el Bestiario: ${m.nombre}`)
    } else patch(sel.id, { nombre: v })
  }
  const pickClass = (id) => update((s) => applyClassAndLineage(s, { cl: ctx.clases.find((c) => c.id === id), lin: linajes.find((x) => x.id === s.linaje), nivel: s.nv }), ['pg'])
  const pickLineage = (id) => update((s) => applyClassAndLineage(s, { cl: ctx.clases.find((c) => c.id === s.clase), lin: linajes.find((x) => x.id === id), nivel: s.nv }), ['pg'])
  const addWeapon = () => {
    const w = armas.find((a) => norm(a.nombre) === norm(wpn))
    if (!w) { flash('Elegí un arma de la lista'); return }
    update((s) => ({ ...s, ataques: addLine(s.ataques, weaponLine(w, s.mods)) }))
    setWpn('')
  }
  const addSpell = () => {
    const sp = spellList.find((x) => norm(x.nombre) === norm(spl))
    if (!sp) { flash('Elegí un conjuro de la lista'); return }
    update((s) => ({ ...s, conjuros: addLine(s.conjuros, spellLine(sp, s.clase)) }))
    setSpl('')
  }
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

  // ---- Plantillas de encuentro ----
  const encAdd = () => {
    const { items, missing } = itemsFromText(encText, monsters)
    if (items.length) {
      setEncItems((cur) => {
        const next = [...cur]
        for (const it of items) {
          const at = next.findIndex((x) => x.monsterId === it.monsterId)
          if (at >= 0) next[at] = { ...next[at], qty: next[at].qty + it.qty }
          else next.push(it)
        }
        return next
      })
      setEncText('')
    }
    if (missing.length) flash(`No encontré en el Bestiario: ${missing.join(', ')}`)
  }
  const encGenerate = (items, append = true) => {
    const { strips: made, missing } = stripsFromEncounter(items, monsters)
    if (!made.length) {
      flash('Ese encuentro no tiene criaturas válidas (¿falta algún suplemento o homebrew?)')
      return
    }
    setStrips((l) => (append ? [...l, ...made] : made))
    setSelId(made[0].id)
    flash(`${made.length} tira${made.length === 1 ? '' : 's'} (${made.reduce((n, x) => n + x.qty, 0)} copias)${missing.length ? ` · faltan ${missing.length} criatura(s) no disponibles` : ''}`)
  }
  const encSave = () => {
    if (!encItems.length) return
    const enc = newEncounter(encName || encItems.map((i) => `${i.qty} ${monsters.find((m) => m.id === i.monsterId)?.nombre || ''}`).join(', '), encItems)
    setEncounters((l) => [enc, ...l])
    setEncName('')
    flash(`Plantilla «${enc.name}» guardada en este navegador`)
  }
  const encLabel = (items) => items.map((i) => `${i.qty}× ${monsters.find((m) => m.id === i.monsterId)?.nombre || i.monsterId}`).join(', ')

  // ---- Biblioteca de ilustraciones ----
  const library = useMemo(() => filterImageLibrary(buildImageLibrary(imgs, strips), libQ), [imgs, strips, libQ])
  const loadCloudLibrary = async () => {
    if (!cloudReady(uid)) {
      flash(isFirebaseConfigured ? 'Iniciá sesión para ver las ilustraciones de tu cuenta.' : 'La nube no está configurada en este sitio.')
      return
    }
    setLibBusy(true)
    try {
      const all = await listCloudImages(uid)
      const ids = Object.keys(all || {})
      ids.forEach((id) => { if (!imgs[id]) cacheImg(id, all[id]) })
      flash(`${ids.length} ilustraciones en tu nube`)
    } catch {
      flash('No se pudo leer la nube.')
    } finally {
      setLibBusy(false)
    }
  }
  const pickLibraryImage = (ref) => {
    if (!sel) {
      flash('Elegí primero una tira para ponerle la ilustración.')
      return
    }
    patch(sel.id, { image: ref })
  }

  // ---- Reordenar ----
  const onDropStrip = (targetId) => {
    if (dragId && targetId) setStrips((l) => moveStrip(l, dragId, targetId))
    setDragId('')
    setOverId('')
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
        <select
          className="ts-npc"
          value=""
          aria-label="Agregar un PNJ genérico"
          onChange={(e) => {
            const t = NPC_TEMPLATES.find((x) => x.id === e.target.value)
            if (t) add(stripFromNpcTemplate(t))
          }}
        >
          <option value="">+ PNJ genérico…</option>
          {NPC_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.nombre} (NV {t.nv})</option>)}
        </select>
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
        <label className="f">Líneas de corte y doblez
          <select value={print.guides ? 'on' : 'off'} onChange={(e) => setPrint({ ...print, guides: e.target.value === 'on' })}>
            <option value="on">Mostrar (recomendado)</option>
            <option value="off">Ocultar</option>
          </select>
        </label>
        <label className="f">Orden de la hoja
          <select value={print.group === false ? 'off' : 'on'} onChange={(e) => setPrint({ ...print, group: e.target.value === 'on' })}>
            <option value="on">Agrupar PJ, PNJ y monstruos; no partir copias entre hojas</option>
            <option value="off">Tal cual la lista</option>
          </select>
        </label>
        <label className="f">Estilo de tira
          <select value={print.style} onChange={(e) => setPrint({ ...print, style: e.target.value })}>
            {Object.entries(STRIP_STYLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
      </div>
      <details className="ts-fields">
        <summary>Campos que se muestran ({FIELD_OPTIONS.filter(([k]) => print.fields[k]).length}/{FIELD_OPTIONS.length}) · {STRIP_STYLES[print.style].hint}</summary>
        <div className="ts-field-grid">
          {FIELD_OPTIONS.map(([k, label]) => (
            <label key={k} className="ts-check">
              <input type="checkbox" checked={print.fields[k]} onChange={(e) => setPrint({ ...print, fields: { ...print.fields, [k]: e.target.checked } })} /> {label}
            </label>
          ))}
        </div>
      </details>

      <details className="ts-enc" open={encounters.length > 0 || encItems.length > 0}>
        <summary>Plantillas de encuentro ({encounters.length})</summary>
        <p className="hint">
          Escribí el encuentro como lo dirías en la mesa (por ejemplo «3 goblins y un jefe») y se generan todas sus tiras de una vez.
          Podés guardarlo como plantilla para reusarlo. Las plantillas quedan en este navegador.
        </p>
        <div className="ts-set-new">
          <input
            value={encText}
            onChange={(e) => setEncText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); encAdd() } }}
            placeholder="3 goblins y un jefe goblin, 2 lobos…"
            aria-label="Describir el encuentro"
          />
          <button type="button" className="btn ghost sm" onClick={encAdd} disabled={!encText.trim()}>Armar</button>
        </div>
        {encItems.length > 0 && (
          <div className="ts-enc-items">
            {encItems.map((it) => (
              <div key={it.monsterId} className="ts-set">
                <span className="ts-set-name">{monsters.find((m) => m.id === it.monsterId)?.nombre || it.monsterId}</span>
                <label className="ts-qty">×
                  <input type="number" min="1" max="20" value={it.qty} onChange={(e) => setEncItems((l) => l.map((x) => (x.monsterId === it.monsterId ? { ...x, qty: Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)) } : x)))} aria-label={`Cantidad de ${it.monsterId}`} />
                </label>
                <button type="button" className="btn ghost sm" onClick={() => setEncItems((l) => l.filter((x) => x.monsterId !== it.monsterId))} aria-label="Quitar del encuentro"><IconTrash size={13} /></button>
              </div>
            ))}
            <div className="ts-set-new">
              <input value={encName} onChange={(e) => setEncName(e.target.value)} maxLength={80} placeholder="Nombre de la plantilla (opcional)" aria-label="Nombre de la plantilla" />
              <button type="button" className="btn sm" onClick={() => encGenerate(encItems, true)}>Generar tiras</button>
              <button type="button" className="btn ghost sm" onClick={encSave}>Guardar plantilla</button>
              <button type="button" className="btn ghost sm" onClick={() => setEncItems([])}>Vaciar</button>
            </div>
          </div>
        )}
        {encounters.map((enc) => (
          <div key={enc.id} className="ts-set">
            <span className="ts-set-name">{enc.name} <small>{encLabel(enc.items)}</small></span>
            <button type="button" className="btn ghost sm" onClick={() => encGenerate(enc.items, true)}>Generar</button>
            <button type="button" className="btn ghost sm" onClick={() => encGenerate(enc.items, false)}>Reemplazar tiras</button>
            <button type="button" className="btn ghost sm" onClick={() => setEncItems(enc.items)}>Editar</button>
            <button type="button" className="btn ghost sm" onClick={() => setEncounters((l) => l.filter((x) => x.id !== enc.id))} aria-label={`Borrar la plantilla ${enc.name}`}><IconTrash size={13} /></button>
          </div>
        ))}
      </details>

      {notice && <div className="mc-notice" role="status">{notice}</div>}

      {strips.length === 0 ? (
        <p className="hint">Todavía no hay tiras. Buscá un monstruo, traé a tus jugadores o empezá con una en blanco.</p>
      ) : (
        <>
        <div className="ts-sortbar">
          <span>Ordenar:</span>
          <button type="button" className="btn ghost sm" onClick={() => setStrips((l) => sortStrips(l, 'nombre'))}>Nombre</button>
          <button type="button" className="btn ghost sm" onClick={() => setStrips((l) => sortStrips(l, 'nv'))}>Nivel</button>
          <button type="button" className="btn ghost sm" onClick={() => setStrips((l) => sortStrips(l, 'tipo'))}>PJ primero</button>
          <button type="button" className="btn ghost sm" onClick={() => { if (window.confirm('¿Quitar todas las tiras de la hoja actual? (los sets guardados no se tocan)')) { setStrips([]); setSelId('') } }}>Vaciar</button>
        </div>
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
              <button type="button" className="btn ghost sm" onClick={() => setStrips((l) => duplicateStrip(l, s.id))} aria-label={`Duplicar ${s.nombre || 'tira'}`} title="Duplicar">⧉</button>
              <button type="button" className="btn ghost sm" onClick={() => remove(s.id)} aria-label={`Quitar ${s.nombre || 'tira'}`}>
                <IconTrash size={13} />
              </button>
            </div>
          ))}
        </div>
        </>
      )}

      {sel && (
        <div className="ts-editor">
          <div className="ts-ed-grid">
            <label className="f">Nombre
              <input list="ts-dl-monsters" value={sel.nombre} onChange={(e) => onName(e.target.value)} maxLength={40} placeholder="Escribí un monstruo del Bestiario para rellenar la tira" />
            </label>
            <label className="f">Subtítulo
              <input value={sel.subtitulo} onChange={(e) => patch(sel.id, { subtitulo: e.target.value })} maxLength={50} placeholder="Linaje · título" />
            </label>
            <label className="f">CA
              <input value={sel.ca} onChange={(e) => editAuto('ca', e.target.value)} maxLength={12} className={sel.manual?.ca ? 'ts-manual' : ''} title={sel.manual?.ca ? 'Editado a mano' : 'Automático si elegís armadura'} />
            </label>
            <label className="f">PG
              <input value={sel.pg} onChange={(e) => editAuto('pg', e.target.value)} maxLength={8} className={sel.manual?.pg ? 'ts-manual' : ''} title={sel.manual?.pg ? 'Editado a mano' : 'Automático según clase/nivel'} />
            </label>
            <label className="f">PG actual
              <input value={sel.pgActual ?? ''} onChange={(e) => patch(sel.id, { pgActual: e.target.value })} maxLength={8} placeholder="(vacío para anotar a mano)" />
            </label>
            <label className="f">NV
              <input value={sel.nv} onChange={(e) => update((s) => ({ ...s, nv: e.target.value }), sel.clase ? ['pg'] : [])} maxLength={4} />
            </label>
            <label className="f">Alineamiento
              <select value={sel.al} onChange={(e) => patch(sel.id, { al: e.target.value })}>
                {AL_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="f">Movimiento
              <input value={sel.mv} onChange={(e) => editAuto('mv', e.target.value)} maxLength={30} placeholder="cerca, doble…" className={sel.manual?.mv ? 'ts-manual' : ''} />
            </label>
            <label className="f">Moral
              <input value={sel.moral ?? ''} onChange={(e) => editAuto('moral', e.target.value)} maxLength={30} placeholder="CD 15 SAB (+0)" className={sel.manual?.moral ? 'ts-manual' : ''} />
            </label>
          </div>
          <div className="ts-ed-mods">
            {MOD_KEYS.map((k) => (
              <label key={k} className="f">{k}
                <input value={sel.mods?.[k] || ''} onChange={(e) => setMod(k, e.target.value)} onBlur={(e) => { const v = normalizeMod(e.target.value); if (v !== e.target.value) setMod(k, v) }} maxLength={4} className={sel.manual?.[`mods.${k}`] ? 'ts-manual' : ''} title="Podés escribir +2, 2 o la puntuación (14 → +2)" />
              </label>
            ))}
          </div>
          <details className="ts-auto" open>
            <summary>Autocompletar ({AUTO_FIELDS.filter((k) => sel.manual?.[k]).length} campos a mano)</summary>
            <div className="ts-ed-grid">
              <label className="f">Clase
                <select value={sel.clase || ''} onChange={(e) => pickClass(e.target.value)}>
                  <option value="">—</option>
                  {ctx.clases.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </label>
              <label className="f">Linaje
                <select value={sel.linaje || ''} onChange={(e) => pickLineage(e.target.value)}>
                  <option value="">—</option>
                  {linajes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </label>
              <label className="f">Armadura
                <select value={sel.armadura || ''} onChange={(e) => update((s) => ({ ...s, armadura: e.target.value }), ['ca'])}>
                  <option value="">— (no calcular CA)</option>
                  <option value="ninguna">Sin armadura (10 + DES)</option>
                  {ctx.armaduras.filter((a) => !a.escudo).map((a) => <option key={a.id} value={a.id}>{a.nombre} ({a.base}{a.des ? ' + DES' : ''})</option>)}
                </select>
              </label>
              <label className="ts-check"><input type="checkbox" checked={Boolean(sel.escudo)} onChange={(e) => update((s) => ({ ...s, escudo: e.target.checked }), ['ca'])} /> Escudo (+2 CA)</label>
            </div>
            <div className="ts-ed-mods">
              {MOD_KEYS.map((k) => (
                <label key={k} className="f">{MOD_LABELS[k] || k} (punt.)
                  <input inputMode="numeric" value={sel.scores?.[k] || ''} onChange={(e) => setScore(k, e.target.value)} maxLength={2} placeholder="10" />
                </label>
              ))}
            </div>
            <p className="hint">Con las puntuaciones se calculan los modificadores; con la armadura y DES, la CA; con la clase, el nivel y CON, los PG medios; la moral sale de SAB. Lo que escribas a mano (borde marcado) no se pisa; vaciar el campo lo vuelve automático.</p>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn sm" onClick={() => doRecalc(false)}>Recalcular</button>
              <button type="button" className="btn ghost sm" onClick={() => doRecalc(true)}>Recalcular todo (pisar lo manual)</button>
              {monsterMatch && !isStatless(sel) && (
                <button type="button" className="btn ghost sm" onClick={() => { update((s) => fillFromMonster(s, monsterMatch, { force: true })); flash(`Rellenado desde ${monsterMatch.nombre}`) }}>Rellenar desde el Bestiario: {monsterMatch.nombre}</button>
              )}
            </div>
            <div className="ts-set-new">
              <input list="ts-dl-armas" value={wpn} onChange={(e) => setWpn(e.target.value)} placeholder="Agregar arma (bono y daño automáticos)" aria-label="Agregar arma" />
              <button type="button" className="btn ghost sm" onClick={addWeapon} disabled={!wpn.trim()}>Agregar ataque</button>
            </div>
            <div className="ts-set-new">
              <input list="ts-dl-spells" value={spl} onChange={(e) => setSpl(e.target.value)} placeholder="Agregar conjuro (círculo y CD según la clase)" aria-label="Agregar conjuro" />
              <button type="button" className="btn ghost sm" onClick={addSpell} disabled={!spl.trim()}>Agregar conjuro</button>
            </div>
            <datalist id="ts-dl-monsters">{monsters.map((m) => <option key={m.id} value={m.nombre} />)}</datalist>
            <datalist id="ts-dl-armas">{armas.map((a) => <option key={a.id} value={a.nombre} />)}</datalist>
            <datalist id="ts-dl-spells">{spellList.map((x) => <option key={x.id} value={x.nombre} />)}</datalist>
          </details>
          <label className="f">Ataques (uno por línea; si falta el bono se calcula con F o D)
            <textarea rows={3} value={sel.ataques} onChange={(e) => patch(sel.id, { ataques: e.target.value })} />
          </label>
          <label className="f">Conjuros (uno por línea)
            <textarea rows={2} value={sel.conjuros ?? ''} onChange={(e) => patch(sel.id, { conjuros: e.target.value })} />
          </label>
          <label className="f">Rasgos / talentos (uno por línea)
            <textarea rows={4} value={sel.rasgos} onChange={(e) => patch(sel.id, { rasgos: e.target.value })} />
          </label>
          <label className="f">Equipo (separado por comas; se usa en tiras de PJ)
            <input value={sel.equipo ?? ''} onChange={(e) => patch(sel.id, { equipo: e.target.value })} maxLength={400} />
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
          <div className={`ts-print-vars${print.ink === 'bw' ? ' ts-bw' : ''}${print.guides ? '' : ' ts-noguides'}`} style={layoutVars}>
            <Strip s={{ ...renderData(sel, imgs), copyIndex: 1, copyTotal: 1 }} fields={layout.fields} style={layout.style} layout={layout} />
          </div>
        </div>
      )}

      <details className="ts-lib">
        <summary>Biblioteca de ilustraciones ({buildImageLibrary(imgs, strips).length})</summary>
        <p className="hint">
          Las imágenes que ya subiste (en la nube o en este navegador). Tocá una para ponérsela a la tira seleccionada{sel ? ` («${sel.nombre || 'sin nombre'}»)` : ''}.
        </p>
        <div className="ts-set-new">
          <input value={libQ} onChange={(e) => setLibQ(e.target.value)} placeholder="Buscar por nombre de tira que la usa…" aria-label="Buscar ilustración" />
          <button type="button" className="btn ghost sm" onClick={loadCloudLibrary} disabled={libBusy}>{libBusy ? 'Cargando…' : '☁ Traer de mi nube'}</button>
        </div>
        {library.length === 0 ? (
          <p className="hint">No hay ilustraciones{libQ ? ' que coincidan' : ' todavía: subí una desde una tira o traé las de tu nube'}.</p>
        ) : (
          <div className="ts-lib-grid">
            {library.map((e) => (
              <button key={e.ref.slice(0, 60)} type="button" className={`ts-lib-item${sel && sel.image === e.ref ? ' on' : ''}`} onClick={() => pickLibraryImage(e.ref)} title={e.names.length ? `Usada en: ${e.names.join(', ')}` : 'Sin usar'}>
                <img src={e.src} alt={e.names[0] || 'Ilustración guardada'} loading="lazy" />
                <small>{e.names.length ? e.names.slice(0, 2).join(', ') : 'sin usar'}</small>
              </button>
            ))}
          </div>
        )}
      </details>

      {printable.length > 0 && (
        <p className="hint">
          {printable.length} {printable.length === 1 ? 'tira' : 'tiras'} · {pages.length} {pages.length === 1 ? 'hoja' : 'hojas'} {PAPERS[layout.paper].label} horizontal ({layout.perPage} por hoja)
        </p>
      )}

      {printable.length > 0 && (
        <details className="ts-sheetview">
          <summary>Vista previa de la hoja ({pages.length} {pages.length === 1 ? 'hoja' : 'hojas'}) · reordená arrastrando</summary>
          <p className="hint">Arrastrá una tira sobre otra para cambiar su lugar, o usá las flechas. Las copias de una misma tira se mueven juntas. Así se verá al imprimir.</p>
          <div className={`ts-print-vars ts-pv${print.ink === 'bw' ? ' ts-bw' : ''}${print.guides ? '' : ' ts-noguides'}`} style={layoutVars}>
            {pages.map((pg, i) => (
              <div key={i} className="ts-pv-page" style={{ width: `${layout.pageW - layout.margin * 2}mm` }}>
                <div className="ts-pv-num">Hoja {i + 1}</div>
                <div className="ts-pv-row">
                  {pg.map((st) => (
                    <div
                      key={st.key}
                      className={`ts-pv-item${dragId === st.id ? ' drag' : ''}${overId === st.key && dragId !== st.id ? ' over' : ''}`}
                      draggable
                      onDragStart={(e) => { setDragId(st.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', st.id) }}
                      onDragOver={(e) => { e.preventDefault(); setOverId(st.key) }}
                      onDragLeave={() => setOverId((c) => (c === st.key ? '' : c))}
                      onDrop={(e) => { e.preventDefault(); onDropStrip(st.id) }}
                      onDragEnd={() => { setDragId(''); setOverId('') }}
                    >
                      <div className="ts-pv-tools noprint">
                        <button type="button" className="btn ghost sm" onClick={() => setStrips((l) => shiftStrip(l, st.id, -1))} aria-label={`Mover ${st.nombre || 'tira'} antes`}>◀</button>
                        <button type="button" className="btn ghost sm" onClick={() => { setSelId(st.id) }} aria-label={`Editar ${st.nombre || 'tira'}`}>✎</button>
                        <button type="button" className="btn ghost sm" onClick={() => setStrips((l) => shiftStrip(l, st.id, 1))} aria-label={`Mover ${st.nombre || 'tira'} después`}>▶</button>
                      </div>
                      <Strip s={st} fields={layout.fields} style={layout.style} layout={layout} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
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
        <div className={`ts-print-root${print.ink === 'bw' ? ' ts-bw' : ''}${print.guides ? '' : ' ts-noguides'}`} style={layoutVars} aria-hidden="true"><Pages pages={pages} opts={layout} /></div>,
        document.body
      )}
    </div>
  )
}
