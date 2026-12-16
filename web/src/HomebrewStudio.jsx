import { useEffect, useMemo, useState } from 'react'
import { fechaIso } from './printTitle'
import { Link } from 'react-router-dom'
import monstersOfficial from './monsters.json'
import { IconCopy, IconDownload, IconDragon, IconEdit, IconPrint, IconSparkles, IconTrash, IconUpload } from './Icons'
import { addToDeck, loadDeck, onDeckChange } from './monsterCards'
import { addToTypedDeck, loadTypedDeck, onTypedDeckChange } from './cardDeck'
import {
  deleteMagic,
  deleteMonster,
  formatMagicText,
  formatMonsterText,
  importHomebrewJson,
  loadHomebrew,
  onHomebrewChange,
  randomMagicTrait,
  suggestMonsterByLevel,
  upsertMagic,
  upsertMonster,
} from './homebrew'
import { useAuth } from './auth'
import { deleteCloudMagicItem, deleteCloudMonster, saveCloudMagicItem, saveCloudMonster } from './userCloud'

const emptyMonster = () => {
  const s = suggestMonsterByLevel(1)
  return { id: '', nombre: '', nv: '1', ca: String(s.ca), pg: String(s.pg), al: 'C', desc: '', stats: s.stats, rasgos: [''] }
}

const emptyMagic = () => ({ id: '', nombre: '', desc: '', rasgos: [''] })

export default function HomebrewStudio() {
  const { user, isConfigured, signInGoogle } = useAuth()
  const [sub, setSub] = useState('monstruos')
  const [hb, setHb] = useState(loadHomebrew)
  const [deck, setDeck] = useState(loadDeck)
  const [magicDeck, setMagicDeck] = useState(() => loadTypedDeck('magic'))
  const [mForm, setMForm] = useState(emptyMonster)
  const [iForm, setIForm] = useState(emptyMagic)
  const [cloneQ, setCloneQ] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => onHomebrewChange(() => setHb(loadHomebrew())), [])
  useEffect(() => onDeckChange(() => setDeck(loadDeck())), [])
  useEffect(() => onTypedDeckChange('magic', () => setMagicDeck(loadTypedDeck('magic'))), [])

  const deckQtyById = useMemo(() => new Map(deck.map((d) => [d.id, d.qty])), [deck])
  const totalDeckCards = useMemo(() => deck.reduce((acc, d) => acc + d.qty, 0), [deck])
  const magicQtyById = useMemo(() => new Map(magicDeck.map((d) => [d.id, d.qty])), [magicDeck])
  const totalMagicCards = useMemo(() => magicDeck.reduce((acc, d) => acc + d.qty, 0), [magicDeck])

  const flash = (txt) => {
    setMsg(txt)
    setTimeout(() => setMsg((cur) => (cur === txt ? '' : cur)), 3200)
  }

  const cloneFiltered = useMemo(() => {
    const q = cloneQ.trim().toLowerCase()
    if (!q) return monstersOfficial.slice(0, 60)
    return monstersOfficial.filter((m) => m.nombre.toLowerCase().includes(q)).slice(0, 60)
  }, [cloneQ])

  const clonarOficial = (id) => {
    const m = monstersOfficial.find((x) => x.id === id)
    if (!m) return
    setMForm({
      id: '',
      nombre: `${m.nombre} (variante)`,
      nv: String(m.nv),
      ca: String(m.ca),
      pg: String(m.pg),
      al: m.al || 'C',
      desc: m.desc || '',
      stats: m.stats || '',
      rasgos: m.rasgos?.length ? [...m.rasgos] : [''],
    })
    flash(`📋 Clonado «${m.nombre}» como base`)
  }

  const sugerirStats = () => {
    const s = suggestMonsterByLevel(mForm.nv)
    setMForm((f) => ({ ...f, ca: String(s.ca), pg: String(s.pg), stats: s.stats.replace(/AL [LNC]/, `AL ${f.al || 'C'}`) }))
    flash(`⚡ Sugeridos valores de NV ${s.nv}`)
  }

  const guardarMonstruo = (e) => {
    e.preventDefault()
    if (!mForm.nombre.trim()) return
    const saved = upsertMonster(mForm)
    if (user?.uid) saveCloudMonster(user.uid, saved).catch(() => {})
    setHb(loadHomebrew())
    setMForm(emptyMonster())
    flash(user?.uid ? `☁ Monstruo «${saved.nombre}» guardado en tu cuenta privada y Bestiario` : `✓ Monstruo «${saved.nombre}» guardado en Bestiario y Búsqueda`)
  }

  const guardarMagico = (e) => {
    e.preventDefault()
    if (!iForm.nombre.trim()) return
    const saved = upsertMagic(iForm)
    if (user?.uid) saveCloudMagicItem(user.uid, saved).catch(() => {})
    setHb(loadHomebrew())
    setIForm(emptyMagic())
    flash(user?.uid ? `☁ Objeto «${saved.nombre}» guardado en tu cuenta privada y Tesoros` : `✓ Objeto «${saved.nombre}» guardado en Tesoros, Creador y Búsqueda`)
  }

  const copiar = (txt, label) => {
    navigator.clipboard?.writeText(txt)
    flash(`📋 ${label} copiado`)
  }

  const exportar = () => {
    const blob = new Blob([JSON.stringify(hb, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `sombraoscura-homebrew-${fechaIso()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    flash('⬇ Paquete homebrew exportado')
  }

  const importar = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const rd = new FileReader()
    rd.onload = () => {
      try {
        const res = importHomebrewJson(String(rd.result || ''))
        setHb(loadHomebrew())
        flash(`✓ Importados ${res.added} elementos nuevos (${res.totalMonsters} monstruos, ${res.totalMagic} mágicos)`)
      } catch (err) {
        flash(`⚠ Error al importar: ${err.message}`)
      }
    }
    rd.readAsText(f)
    e.target.value = ''
  }

  return (
    <div className="hb-wrap">
      {isConfigured && (
        <div className="panel" style={{ padding: '8px 12px', marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          {user ? (
            <span className="hint" style={{ color: '#8ee6ae', margin: 0 }}>
              ☁ <b>Espacio privado sincronizado</b> ({user.email}): tus monstruos y objetos mágicos son visibles solo para vos y se sincronizan en todos tus dispositivos.
            </span>
          ) : (
            <>
              <span className="hint" style={{ margin: 0 }}>
                Tus monstruos y objetos mágicos se guardan solo en este navegador. Iniciá sesión para tener tu biblioteca privada en la nube.
              </span>
              <button type="button" className="btn ghost sm" onClick={signInGoogle}>☁ Iniciar sesión con Google</button>
            </>
          )}
        </div>
      )}
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <div className="seg">
          <button type="button" className={sub === 'monstruos' ? 'on' : ''} onClick={() => setSub('monstruos')}>
            <IconDragon size={15} /> Monstruos ({hb.monsters.length})
          </button>
          <button type="button" className={sub === 'magicos' ? 'on' : ''} onClick={() => setSub('magicos')}>
            <IconSparkles size={15} /> Objetos Mágicos ({hb.magic.length})
          </button>
          <button type="button" className={sub === 'json' ? 'on' : ''} onClick={() => setSub('json')}>
            <IconDownload size={15} /> Exportar / Importar
          </button>
        </div>
        {msg && <span className="hint" style={{ color: '#8ee6ae' }}>{msg}</span>}
      </div>

      {sub === 'monstruos' && (
        <>
          <form className="panel hb-form" onSubmit={guardarMonstruo}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <h2 style={{ margin: 0 }}>{mForm.id ? '✏ Editar monstruo' : '🐉 Nuevo monstruo'}</h2>
              {mForm.id && <button type="button" className="btn ghost sm" onClick={() => setMForm(emptyMonster())}>Cancelar edición</button>}
            </div>

            <div className="hb-helper">
              <input
                value={cloneQ}
                onChange={(e) => setCloneQ(e.target.value)}
                placeholder="Filtrar Bestiario para clonar…"
                style={{ flex: 1, minWidth: 160 }}
              />
              <select value="" onChange={(e) => clonarOficial(e.target.value)} style={{ flex: 1, minWidth: 180 }} aria-label="Clonar monstruo del Bestiario">
                <option value="">📋 Clonar desde Bestiario…</option>
                {cloneFiltered.map((m) => <option key={m.id} value={m.id}>{m.nombre} (NV {m.nv})</option>)}
              </select>
              <button type="button" className="btn ghost sm" onClick={sugerirStats}>
                ⚡ Sugerir stats NV {mForm.nv || 1}
              </button>
            </div>

            <div className="hb-grid">
              <label className="f" style={{ gridColumn: '1 / -1' }}>Nombre *
                <input required value={mForm.nombre} onChange={(e) => setMForm({ ...mForm, nombre: e.target.value })} placeholder="Ej: Rey Goblin en Worg" />
              </label>
              <label className="f">Nivel (NV)
                <input value={mForm.nv} onChange={(e) => setMForm({ ...mForm, nv: e.target.value })} placeholder="1" inputMode="numeric" />
              </label>
              <label className="f">CA
                <input type="number" min="1" value={mForm.ca} onChange={(e) => setMForm({ ...mForm, ca: e.target.value })} inputMode="numeric" />
              </label>
              <label className="f">PG
                <input type="number" min="1" value={mForm.pg} onChange={(e) => setMForm({ ...mForm, pg: e.target.value })} inputMode="numeric" />
              </label>
              <label className="f">Alineamiento
                <select value={mForm.al} onChange={(e) => setMForm({ ...mForm, al: e.target.value })}>
                  <option value="L">Legal (L)</option>
                  <option value="N">Neutral (N)</option>
                  <option value="C">Caótico (C)</option>
                </select>
              </label>
            </div>

            <label className="f">Descripción breve
              <input value={mForm.desc} onChange={(e) => setMForm({ ...mForm, desc: e.target.value })} placeholder="Cómo luce o actúa en la oscuridad…" />
            </label>
            <label className="f">Bloque de estadísticas (ATQ, MV, F/D/C/I/S/Ca)
              <textarea rows="2" className="notas" value={mForm.stats} onChange={(e) => setMForm({ ...mForm, stats: e.target.value })} />
            </label>

            <div className="f">Rasgos especiales
              {mForm.rasgos.map((r, i) => (
                <div key={i} className="row" style={{ marginTop: 6 }}>
                  <input
                    style={{ flex: 1 }}
                    value={r}
                    onChange={(e) => setMForm({ ...mForm, rasgos: mForm.rasgos.map((x, j) => (j === i ? e.target.value : x)) })}
                    placeholder="Ej: Agudo. No puede ser sorprendido."
                  />
                  <button type="button" className="btn ghost sm" onClick={() => setMForm({ ...mForm, rasgos: mForm.rasgos.filter((_, j) => j !== i) })}>✕</button>
                </div>
              ))}
              <button type="button" className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => setMForm({ ...mForm, rasgos: [...mForm.rasgos, ''] })}>
                + Añadir rasgo
              </button>
            </div>

            <div className="row" style={{ marginTop: 12 }}>
              <button type="submit" className="btn" disabled={!mForm.nombre.trim()}>
                💾 {mForm.id ? 'Guardar cambios' : 'Guardar monstruo'}
              </button>
              <button type="button" className="btn ghost" onClick={() => setMForm(emptyMonster())}>Limpiar</button>
            </div>
          </form>

          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', margin: '18px 0 8px' }}>
            <h3 style={{ margin: 0 }}>Tus monstruos propios ({hb.monsters.length})</h3>
            {totalDeckCards > 0 && (
              <Link to="/bestiario?cards=1" className="btn sm">
                <IconPrint size={14} /> Imprimir tarjetas ({totalDeckCards})
              </Link>
            )}
          </div>
          {hb.monsters.length === 0 ? (
            <p className="hint">Todavía no creaste monstruos. Lo que guardes acá aparecerá automáticamente en el Bestiario y en la búsqueda rápida.</p>
          ) : (
            <div className="spell-grid">
              {hb.monsters.map((m) => {
                const qty = deckQtyById.get(m.id) || 0
                return (
                <div key={m.id} className="panel hb-item">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span><b>{m.nombre}</b> <span className="tag hb-tag">★ Propio</span> <span className="tag">NV {m.nv}</span> <span className="hint">CA {m.ca} · PG {m.pg}</span></span>
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className={`mc-add-btn${qty ? ' on' : ''}`}
                        onClick={() => { setDeck(addToDeck(m.id, 1)); flash(`🃏 «${m.nombre}» sumado al mazo de tarjetas`) }}
                        title="Agregar al mazo imprimible de tarjetas"
                      >
                        {qty ? `✓ ×${qty}` : '+ Carta'}
                      </button>
                      <button type="button" className="btn ghost sm" onClick={() => copiar(formatMonsterText(m), m.nombre)} title="Copiar"><IconCopy size={15} /></button>
                      <button type="button" className="btn ghost sm" onClick={() => { setMForm({ ...m, nv: String(m.nv), ca: String(m.ca), pg: String(m.pg), rasgos: m.rasgos?.length ? [...m.rasgos] : [''] }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} title="Editar"><IconEdit size={15} /></button>
                      <button type="button" className="btn ghost sm" onClick={() => { if (confirm(`¿Borrar «${m.nombre}»?`)) { deleteMonster(m.id); if (user?.uid) deleteCloudMonster(user.uid, m.id).catch(() => {}); setHb(loadHomebrew()) } }} title="Borrar"><IconTrash size={15} /></button>
                    </div>
                  </div>
                  {m.desc && <p className="mon-desc">{m.desc}</p>}
                  {m.stats && <p className="mon-stats">{m.stats}</p>}
                  {(m.rasgos || []).map((r, i) => <p key={i} className="mon-trait">{r}</p>)}
                </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {sub === 'magicos' && (
        <>
          <form className="panel hb-form" onSubmit={guardarMagico}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <h2 style={{ margin: 0 }}>{iForm.id ? '✏ Editar objeto mágico' : '✨ Nuevo objeto mágico'}</h2>
              {iForm.id && <button type="button" className="btn ghost sm" onClick={() => setIForm(emptyMagic())}>Cancelar edición</button>}
            </div>

            <label className="f">Nombre *
              <input required value={iForm.nombre} onChange={(e) => setIForm({ ...iForm, nombre: e.target.value })} placeholder="Ej: Linterna de las Almas" />
            </label>
            <label className="f">Descripción / aspecto
              <textarea rows="2" className="notas" value={iForm.desc} onChange={(e) => setIForm({ ...iForm, desc: e.target.value })} placeholder="Aspecto físico, historia o activación…" />
            </label>

            <div className="f">Rasgos, beneficios y maldiciones
              <div className="row" style={{ gap: 6, margin: '6px 0' }}>
                {[
                  ['beneficio', '+ ✨ Beneficio'],
                  ['maldicion', '+ 💀 Maldición'],
                  ['virtud', '+ 🛡 Virtud'],
                  ['defecto', '+ ⚠ Defecto'],
                  ['personalidad', '+ 🗣 Personalidad'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className="btn ghost sm"
                    onClick={() => setIForm((f) => ({ ...f, rasgos: [...f.rasgos.filter(Boolean), randomMagicTrait(k)] }))}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {iForm.rasgos.map((r, i) => (
                <div key={i} className="row" style={{ marginTop: 6 }}>
                  <input
                    style={{ flex: 1 }}
                    value={r}
                    onChange={(e) => setIForm({ ...iForm, rasgos: iForm.rasgos.map((x, j) => (j === i ? e.target.value : x)) })}
                    placeholder="Ej: Beneficio. +1 a las tiradas de ataque y daño."
                  />
                  <button type="button" className="btn ghost sm" onClick={() => setIForm({ ...iForm, rasgos: iForm.rasgos.filter((_, j) => j !== i) })}>✕</button>
                </div>
              ))}
              <button type="button" className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => setIForm({ ...iForm, rasgos: [...iForm.rasgos, ''] })}>
                + Añadir rasgo manual
              </button>
            </div>

            <div className="row" style={{ marginTop: 12 }}>
              <button type="submit" className="btn" disabled={!iForm.nombre.trim()}>
                💾 {iForm.id ? 'Guardar cambios' : 'Guardar objeto mágico'}
              </button>
              <button type="button" className="btn ghost" onClick={() => setIForm(emptyMagic())}>Limpiar</button>
            </div>
          </form>

          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', margin: '18px 0 8px' }}>
            <h3 style={{ margin: 0 }}>Tus objetos mágicos propios ({hb.magic.length})</h3>
            {totalMagicCards > 0 && (
              <Link to="/tesoros?vista=magicos&cards=1" className="btn sm">
                <IconPrint size={14} /> Imprimir tarjetas ({totalMagicCards})
              </Link>
            )}
          </div>
          {hb.magic.length === 0 ? (
            <p className="hint">Todavía no creaste objetos mágicos. Lo que guardes acá aparecerá en Tesoros, Creador de personajes y Búsqueda rápida.</p>
          ) : (
            <div className="spell-grid">
              {hb.magic.map((m) => {
                const qty = magicQtyById.get(m.id) || 0
                return (
                <div key={m.id} className="panel hb-item">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span><b>✨ {m.nombre}</b> <span className="tag hb-tag">★ Propio</span></span>
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className={`mc-add-btn${qty ? ' on' : ''}`}
                        onClick={() => { setMagicDeck(addToTypedDeck('magic', m.id, 1)); flash(`🃏 «${m.nombre}» sumado a tarjetas de tesoros`) }}
                        title="Agregar a tarjetas imprimibles de tesoros"
                      >
                        {qty ? `✓ ×${qty}` : '+ Carta'}
                      </button>
                      <button type="button" className="btn ghost sm" onClick={() => copiar(formatMagicText(m), m.nombre)} title="Copiar"><IconCopy size={15} /></button>
                      <button type="button" className="btn ghost sm" onClick={() => { setIForm({ ...m, rasgos: m.rasgos?.length ? [...m.rasgos] : [''] }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} title="Editar"><IconEdit size={15} /></button>
                      <button type="button" className="btn ghost sm" onClick={() => { if (confirm(`¿Borrar «${m.nombre}»?`)) { deleteMagic(m.id); if (user?.uid) deleteCloudMagicItem(user.uid, m.id).catch(() => {}); setHb(loadHomebrew()) } }} title="Borrar"><IconTrash size={15} /></button>
                    </div>
                  </div>
                  {m.desc && <p className="mon-desc">{m.desc}</p>}
                  {(m.rasgos || []).map((r, i) => <p key={i} className="mon-trait">{r}</p>)}
                </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {sub === 'json' && (
        <div className="panel">
          <h2>Paquete Homebrew (JSON)</h2>
          <p className="hint">
            Actualmente tenés <b>{hb.monsters.length}</b> {hb.monsters.length === 1 ? 'monstruo' : 'monstruos'} y <b>{hb.magic.length}</b> {hb.magic.length === 1 ? 'objeto mágico' : 'objetos mágicos'} guardados en este dispositivo.
          </p>
          <p className="hint">Podés exportar todo en un archivo <code>.json</code> para pasárselo a otro MJ o importarlo en tu celular (al importar se suman sin borrar los que ya tenés).</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn" onClick={exportar} disabled={!hb.monsters.length && !hb.magic.length}>
              <IconDownload size={15} /> Exportar paquete JSON
            </button>
            <label className="btn ghost file-btn">
              <IconUpload size={15} /> Importar paquete JSON
              <input type="file" accept="application/json,.json" onChange={importar} hidden />
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
