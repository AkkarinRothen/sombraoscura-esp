import { useEffect, useMemo, useRef, useState } from 'react'
import { printConTitulo } from './printTitle'
import { createPortal } from 'react-dom'
import { IconClose, IconCopy, IconD20, IconEdit, IconPrint, IconSave, IconTorch, IconTrash, IconUpload } from './Icons'
import {
  AL_LABEL,
  CARD_FORMATS,
  cardDensity,
  deleteDeckPreset,
  duplicateDeckPreset,
  expandDeckCards,
  generateEncounterDeck,
  loadSavedDecks,
  mirrorRowSlots,
  onSavedDecksChange,
  paginateCards,
  parseMonsterStats,
  saveDeckPreset,
} from './monsterCards'

export function compressImageFile(file, maxSide = 320) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Archivo de imagen inválido'))
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

function MonsterCard({ item, format, showHpBoxes, includeDesc, showExtras }) {
  const { monster: m, copyIndex, copyTotal, note, image } = item
  const st = useMemo(() => parseMonsterStats(m), [m])
  const activeNote = showExtras ? note : ''
  const activeImage = showExtras ? image : ''
  const density = useMemo(
    () => cardDensity(m, format, includeDesc, { note: activeNote, image: activeImage }),
    [m, format, includeDesc, activeNote, activeImage]
  )
  const rasgos = Array.isArray(m.rasgos) ? m.rasgos : []
  const hpBoxes = showHpBoxes && st.pgNum > 0 && st.pgNum <= 24 ? st.pgNum : 0

  return (
    <article className={`mc-card fmt-${format} d-${density}`}>
      <header className="mc-head">
        {activeImage && (
          <div className="mc-art">
            <img src={activeImage} alt={m.nombre} />
          </div>
        )}
        <div className="mc-title-wrap">
          <h3 className="mc-name">{m.nombre}{copyTotal > 1 && <span className="mc-name-num"> #{copyIndex}</span>}</h3>
          <div className="mc-sub">
            <span>{AL_LABEL[m.al] || m.al || '—'}</span>
            {m.homebrew && <span className="mc-hb">★ Propio</span>}
            {copyTotal > 1 && <span className="mc-copy">#{copyIndex}/{copyTotal}</span>}
          </div>
        </div>
        <div className="mc-nv" aria-label={`Nivel ${m.nv}`}>
          <small>NV</small>
          <b>{m.nv}</b>
        </div>
      </header>

      <div className="mc-core">
        <div className="mc-stat-pill">
          <span>CA</span>
          <b>{st.caText}</b>
        </div>
        <div className="mc-stat-pill">
          <span>PG</span>
          <b>{st.pgText}</b>
        </div>
        {st.mv && (
          <div className="mc-stat-pill mc-mv">
            <span>MV</span>
            <b>{st.mv}</b>
          </div>
        )}
      </div>

      {st.mods && (
        <div className="mc-mods">
          {Object.entries(st.mods).map(([k, v]) => (
            <div key={k} className="mc-mod">
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
      )}

      {st.atq ? (
        <p className="mc-atq">
          <b>ATQ:</b> {st.atq}
        </p>
      ) : (
        st.fallbackRaw && <p className="mc-atq">{st.fallbackRaw}</p>
      )}

      {includeDesc && m.desc && <p className="mc-desc">{m.desc}</p>}

      {rasgos.length > 0 && (
        <div className="mc-traits">
          {rasgos.map((r, i) => {
            const dot = r.indexOf('.')
            const hasTitle = dot > 0 && dot < 42
            return (
              <p key={i} className="mc-trait">
                {hasTitle ? (
                  <>
                    <b>{r.slice(0, dot + 1)}</b>
                    {r.slice(dot + 1)}
                  </>
                ) : (
                  r
                )}
              </p>
            )
          })}
        </div>
      )}

      {activeNote && (
        <p className="mc-note">
          <b>Nota MJ:</b> {activeNote}
        </p>
      )}

      {showHpBoxes && (
        <footer className="mc-hp-foot">
          {hpBoxes > 0 ? (
            <div className="mc-hp-grid" aria-label="Casillas de puntos de golpe">
              <span className="mc-hp-lbl">PG</span>
              <div className="mc-hp-boxes">
                {Array.from({ length: hpBoxes }, (_, idx) => (
                  <span key={idx} className={`mc-hp-box${(idx + 1) % 5 === 0 ? ' g5' : ''}`} />
                ))}
              </div>
            </div>
          ) : (
            <div className="mc-hp-line">
              <span>PG actuales:</span>
              <span className="mc-hp-blank" />
              <span>/ {st.pgText}</span>
            </div>
          )}
        </footer>
      )}
    </article>
  )
}

function MonsterCardBack({ item, format }) {
  const m = item?.monster
  return (
    <div className={`mc-card mc-card-back fmt-${format}`} aria-hidden="true">
      <div className="mc-back-inner">
        <div className="mc-back-orn">✦</div>
        <div className="mc-back-emblem">
          <IconTorch size={format === 'poker' ? 24 : 34} />
        </div>
        <div className="mc-back-title">SOMBRAOSCURA</div>
        <div className="mc-back-sub">BESTIARIO</div>
        {m?.nombre && (
          <div className="mc-back-name">
            {m.nombre}
            {item.copyTotal > 1 && <span className="mc-back-copy"> #{item.copyIndex}/{item.copyTotal}</span>}
          </div>
        )}
        <div className="mc-back-orn">✦</div>
      </div>
    </div>
  )
}

function MonsterTentCard({ item, showHpBoxes, includeDesc, showExtras }) {
  const { monster: m, copyIndex, copyTotal, image } = item
  const activeImage = showExtras ? image : ''
  return (
    <div className="mc-tent-card">
      <div className="mc-tent-player">
        <div className="mc-tent-player-inner">
          {activeImage ? (
            <div className="mc-tent-art">
              <img src={activeImage} alt={m.nombre} />
            </div>
          ) : (
            <div className="mc-tent-emblem" aria-hidden="true">
              <IconTorch size={32} />
            </div>
          )}
          <div className="mc-tent-pinfo">
            <div className="mc-tent-kicker">SOMBRAOSCURA</div>
            <h3 className="mc-tent-pname">{m.nombre}</h3>
            {copyTotal > 1 && <div className="mc-tent-pcopy">#{copyIndex} / {copyTotal}</div>}
          </div>
        </div>
      </div>

      <div className="mc-tent-fold" aria-hidden="true">
        <span>✂ DOBLAR POR AQUÍ ✂</span>
      </div>

      <div className="mc-tent-gm">
        <MonsterCard
          item={{ ...item, image: '' }}
          format="tent"
          showHpBoxes={showHpBoxes}
          includeDesc={includeDesc}
          showExtras={showExtras}
        />
      </div>
    </div>
  )
}

function SheetPages({ pages, format, showHpBoxes, showCutLines, includeBacks, includeDesc, showExtras }) {
  const fmt = CARD_FORMATS[format] || CARD_FORMATS.a6
  const isTent = format === 'tent'
  const withBacks = includeBacks && !isTent
  return pages.map((pageCards, pIdx) => {
    const slots = Array.from({ length: fmt.perPage }, (_, i) => pageCards[i] || null)
    const backSlots = withBacks ? mirrorRowSlots(pageCards, fmt.cols, fmt.perPage) : null
    return (
      <div key={pIdx} className="mc-sheet-pair">
        <div className={`mc-sheet fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
          {slots.map((item, sIdx) => (
            <div key={item ? item.key : `empty-${sIdx}`} className={`mc-slot${item ? '' : ' empty'}`}>
              {item && (isTent ? (
                <MonsterTentCard
                  item={item}
                  showHpBoxes={showHpBoxes}
                  includeDesc={includeDesc}
                  showExtras={showExtras}
                />
              ) : (
                <MonsterCard
                  item={item}
                  format={format}
                  showHpBoxes={showHpBoxes}
                  includeDesc={includeDesc}
                  showExtras={showExtras}
                />
              ))}
            </div>
          ))}
        </div>
        {withBacks && backSlots && (
          <div className={`mc-sheet mc-sheet-back fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
            {backSlots.map((item, sIdx) => (
              <div key={item ? `b-${item.key}` : `b-empty-${sIdx}`} className={`mc-slot${item ? '' : ' empty'}`}>
                {item && <MonsterCardBack item={item} format={format} />}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  })
}

export default function MonsterCardsModal({
  open,
  onClose,
  deck,
  allMonsters,
  onChangeQty,
  onUpdateMeta,
  onReplaceDeck,
  onMergeDeck,
  onClear,
}) {
  const [format, setFormat] = useState('a6')
  const [showHpBoxes, setShowHpBoxes] = useState(true)
  const [showCutLines, setShowCutLines] = useState(true)
  const [includeBacks, setIncludeBacks] = useState(false)
  const [includeDesc, setIncludeDesc] = useState(true)
  const [showExtras, setShowExtras] = useState(true)

  const [drawer, setDrawer] = useState('') // '' | 'saved' | 'gen'
  const [savedDecks, setSavedDecks] = useState(loadSavedDecks)
  const [presetName, setPresetName] = useState('')
  const [editingId, setEditingId] = useState('')
  const [notice, setNotice] = useState('')

  const [genLevel, setGenLevel] = useState(2)
  const [genDiff, setGenDiff] = useState('normal')
  const [genStyle, setGenStyle] = useState('jefe')
  const [genCount, setGenCount] = useState(4)
  const fileRef = useRef(null)

  const cards = useMemo(() => expandDeckCards(deck, allMonsters), [deck, allMonsters])
  const pages = useMemo(() => paginateCards(cards, format), [cards, format])
  const byId = useMemo(() => new Map(allMonsters.map((m) => [m.id, m])), [allMonsters])
  const isTent = format === 'tent'
  const effectiveBacks = includeBacks && !isTent
  const totalSheets = pages.length * (effectiveBacks ? 2 : 1)
  const editingEntry = useMemo(() => deck.find((d) => d.id === editingId) || null, [deck, editingId])
  const editingMonster = editingEntry ? byId.get(editingEntry.id) : null

  useEffect(() => onSavedDecksChange(() => setSavedDecks(loadSavedDecks())), [])

  useEffect(() => {
    if (editingId && !deck.some((d) => d.id === editingId)) setEditingId('')
  }, [deck, editingId])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    return () => {
      document.body.classList.remove('printing-monster-cards')
      document.getElementById('sd-mc-page-style')?.remove()
    }
  }, [])

  if (!open) return null

  const flash = (msg) => {
    setNotice(msg)
    setTimeout(() => setNotice((cur) => (cur === msg ? '' : cur)), 2800)
  }

  const handleSavePreset = (e) => {
    e.preventDefault()
    if (!presetName.trim() || !deck.length) return
    const next = saveDeckPreset(presetName, deck)
    setSavedDecks(next)
    flash(`Mazo «${presetName.trim()}» guardado`)
    setPresetName('')
  }

  const handleGenerate = (mode) => {
    const generated = generateEncounterDeck(allMonsters, {
      partyLevel: genLevel,
      difficulty: genDiff,
      style: genStyle,
      totalCards: genCount,
    })
    if (!generated.length) return
    if (mode === 'merge') {
      onMergeDeck?.(generated)
      flash(`Encuentro sumado al mazo (+${generated.reduce((s, x) => s + x.qty, 0)} tarjetas)`)
    } else {
      onReplaceDeck?.(generated)
      flash(`Encuentro generado (${generated.reduce((s, x) => s + x.qty, 0)} tarjetas)`)
    }
  }

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !editingEntry) return
    try {
      const dataUrl = await compressImageFile(file)
      onUpdateMeta?.(editingEntry.id, { image: dataUrl })
      flash('Ilustración cargada y optimizada')
    } catch (err) {
      flash(err.message || 'No se pudo cargar la imagen')
    }
  }

  const handlePrint = () => {
    if (!cards.length) return
    let styleEl = document.getElementById('sd-mc-page-style')
    if (!styleEl) {
      styleEl = document.createElement('style')
      styleEl.id = 'sd-mc-page-style'
      document.head.appendChild(styleEl)
    }
    styleEl.textContent = '@page { size: A4 portrait; margin: 7mm; }'
    document.body.classList.add('printing-monster-cards')

    let cleaned = false
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      document.body.classList.remove('printing-monster-cards')
      document.getElementById('sd-mc-page-style')?.remove()
      window.removeEventListener('afterprint', cleanup)
    }
    window.addEventListener('afterprint', cleanup)
    requestAnimationFrame(() => {
      printConTitulo(`Cartas de monstruos Shadowdark (${cards.length} cartas)`)
      setTimeout(cleanup, 1500)
    })
  }

  return createPortal(
    <>
      <div className="modal-bg mc-modal-bg noprint" onClick={onClose}>
        <div
          className="modal mc-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mc-modal-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-bar mc-modal-bar">
            <div>
              <h2 id="mc-modal-title" className="mc-modal-title">Tarjetas de monstruos</h2>
              <p className="hint" style={{ margin: 0 }}>
                {cards.length} {cards.length === 1 ? 'tarjeta' : 'tarjetas'} · {totalSheets}{' '}
                {totalSheets === 1 ? 'hoja A4' : 'hojas A4'}
                {effectiveBacks ? ' (frente + reverso)' : isTent ? ' (carpas plegables)' : ''}
              </p>
            </div>
            <div className="row" style={{ gap: '.45rem' }}>
              <button
                type="button"
                className="btn"
                onClick={handlePrint}
                disabled={!cards.length}
              >
                <IconPrint size={15} /> Imprimir / PDF
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={onClose}
                aria-label="Cerrar vista previa de tarjetas"
              >
                <IconClose size={16} />
              </button>
            </div>
          </div>

          <div className="mc-controls">
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <div className="seg" role="group" aria-label="Formato de hoja">
                {Object.values(CARD_FORMATS).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={format === f.id ? 'on' : ''}
                    onClick={() => setFormat(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`btn ghost sm${drawer === 'saved' ? ' sel' : ''}`}
                onClick={() => setDrawer((d) => (d === 'saved' ? '' : 'saved'))}
              >
                <IconSave size={14} /> Mazos{savedDecks.length ? ` (${savedDecks.length})` : ''}
              </button>
              <button
                type="button"
                className={`btn ghost sm${drawer === 'gen' ? ' sel' : ''}`}
                onClick={() => setDrawer((d) => (d === 'gen' ? '' : 'gen'))}
              >
                <IconD20 size={14} /> Generar encuentro
              </button>
            </div>

            <div className="mc-checks">
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={showHpBoxes}
                  onChange={(e) => setShowHpBoxes(e.target.checked)}
                />
                <span>Casillas PG</span>
              </label>
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={showCutLines}
                  onChange={(e) => setShowCutLines(e.target.checked)}
                />
                <span>Líneas de corte</span>
              </label>
              {!isTent && (
                <label className="mc-check">
                  <input
                    type="checkbox"
                    checked={includeBacks}
                    onChange={(e) => setIncludeBacks(e.target.checked)}
                  />
                  <span>Reverso doble faz</span>
                </label>
              )}
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={includeDesc}
                  onChange={(e) => setIncludeDesc(e.target.checked)}
                />
                <span>Descripción</span>
              </label>
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={showExtras}
                  onChange={(e) => setShowExtras(e.target.checked)}
                />
                <span>Notas e img</span>
              </label>
            </div>
          </div>

          {notice && <div className="mc-notice" role="status">{notice}</div>}

          {drawer === 'saved' && (
            <div className="mc-drawer">
              <form className="mc-save-form" onSubmit={handleSavePreset}>
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Nombre del mazo (ej. Cripta de la Antorcha)…"
                  maxLength={80}
                  aria-label="Nombre del mazo a guardar"
                />
                <button type="submit" className="btn sm" disabled={!presetName.trim() || !deck.length}>
                  <IconSave size={14} /> Guardar actual
                </button>
              </form>
              {savedDecks.length === 0 ? (
                <p className="hint" style={{ margin: '6px 0 0' }}>
                  Todavía no guardaste mazos. Armá tu selección y guardala con nombre para reutilizarla en futuras sesiones.
                </p>
              ) : (
                <div className="mc-saved-list">
                  {savedDecks.map((p) => {
                    const count = p.items.reduce((s, x) => s + x.qty, 0)
                    return (
                      <div key={p.id} className="mc-saved-row">
                        <div className="mc-saved-info">
                          <b>{p.name}</b>
                          <small>{count} {count === 1 ? 'tarjeta' : 'tarjetas'} · {p.items.length} {p.items.length === 1 ? 'monstruo' : 'monstruos'}</small>
                        </div>
                        <div className="row" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => {
                              onReplaceDeck?.(p.items)
                              flash(`Cargado «${p.name}»`)
                            }}
                          >
                            Cargar
                          </button>
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => {
                              setSavedDecks(duplicateDeckPreset(p.id))
                              flash(`Duplicado «${p.name}»`)
                            }}
                            title="Duplicar mazo"
                            aria-label={`Duplicar ${p.name}`}
                          >
                            <IconCopy size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => {
                              setSavedDecks(deleteDeckPreset(p.id))
                              flash(`Eliminado «${p.name}»`)
                            }}
                            title="Eliminar mazo"
                            aria-label={`Eliminar ${p.name}`}
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {drawer === 'gen' && (
            <div className="mc-drawer">
              <div className="mc-gen-grid">
                <label className="f">
                  Nivel grupo
                  <select value={genLevel} onChange={(e) => setGenLevel(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv) => (
                      <option key={lv} value={lv}>Nv. {lv}</option>
                    ))}
                  </select>
                </label>
                <label className="f">
                  Dificultad
                  <select value={genDiff} onChange={(e) => setGenDiff(e.target.value)}>
                    <option value="facil">Fácil</option>
                    <option value="normal">Normal</option>
                    <option value="mortal">Mortal</option>
                  </select>
                </label>
                <label className="f">
                  Estilo
                  <select value={genStyle} onChange={(e) => setGenStyle(e.target.value)}>
                    <option value="jefe">Jefe + esbirros</option>
                    <option value="banda">Banda / patrulla</option>
                    <option value="solitario">Monstruo solitario</option>
                  </select>
                </label>
                {genStyle !== 'solitario' && (
                  <label className="f">
                    Cartas
                    <select value={genCount} onChange={(e) => setGenCount(Number(e.target.value))}>
                      {[2, 3, 4, 6, 9].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn sm" onClick={() => handleGenerate('replace')}>
                  <IconD20 size={14} /> Reemplazar mazo
                </button>
                <button type="button" className="btn ghost sm" onClick={() => handleGenerate('merge')}>
                  + Sumar al mazo
                </button>
              </div>
            </div>
          )}

          {isTent && (
            <p className="hint mc-duplex-note">
              <b>Carpa MJ (una sola faz):</b> recortá cada tarjeta y doblala por la línea central. La mitad superior (rotada 180°) mira a los jugadores sin revelar stats; la inferior queda frente al MJ.
            </p>
          )}

          {effectiveBacks && (
            <p className="hint mc-duplex-note">
              Los reversos se espejan por fila automáticamente. Al imprimir doble faz elegí{' '}
              <b>Voltear por el borde largo</b>.
            </p>
          )}

          <div className="mc-deck-bar">
            {deck.length > 0 ? (
              <>
                <div className="mc-deck-chips">
                  {deck.map((entry) => {
                    const m = byId.get(entry.id)
                    if (!m) return null
                    const hasMeta = Boolean(entry.note || entry.image)
                    const isEditing = editingId === entry.id
                    return (
                      <div key={entry.id} className={`mc-deck-chip${isEditing ? ' editing' : ''}`}>
                        <span className="mc-chip-name">
                          {m.homebrew && <span className="mc-chip-star">★</span>}
                          {m.nombre}
                          <small>NV {m.nv}</small>
                        </span>
                        <button
                          type="button"
                          className={`mc-chip-edit${hasMeta ? ' has-meta' : ''}${isEditing ? ' on' : ''}`}
                          onClick={() => setEditingId(isEditing ? '' : entry.id)}
                          title="Editar nota de encuentro o ilustración"
                          aria-label={`Editar nota o imagen de ${m.nombre}`}
                        >
                          <IconEdit size={12} />
                        </button>
                        <div className="mc-chip-qty">
                          <button
                            type="button"
                            onClick={() => onChangeQty(entry.id, entry.qty - 1)}
                            aria-label={`Quitar una copia de ${m.nombre}`}
                          >
                            −
                          </button>
                          <b>{entry.qty}</b>
                          <button
                            type="button"
                            onClick={() => onChangeQty(entry.id, entry.qty + 1)}
                            aria-label={`Sumar una copia de ${m.nombre}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <button type="button" className="btn ghost sm" onClick={onClear}>
                  <IconTrash size={14} /> Vaciar
                </button>
              </>
            ) : (
              <p className="hint" style={{ margin: 0 }}>
                Todavía no agregaste monstruos. Tocá <b>+ Carta</b> en el Bestiario o usá <b>Generar encuentro</b> arriba.
              </p>
            )}
          </div>

          {editingEntry && editingMonster && (
            <div className="mc-meta-editor">
              <div className="mc-meta-head">
                <b>Personalizar tarjeta: {editingMonster.nombre}</b>
                <button type="button" className="btn ghost sm" onClick={() => setEditingId('')} aria-label="Cerrar editor de tarjeta">
                  <IconClose size={13} />
                </button>
              </div>
              <div className="mc-meta-fields">
                <label className="f">
                  Nota de encuentro / botín (se imprime al pie)
                  <input
                    type="text"
                    value={editingEntry.note || ''}
                    onChange={(e) => onUpdateMeta?.(editingEntry.id, { note: e.target.value })}
                    placeholder="Ej: Lleva llave de hierro y 15 mo; huye si cae el líder."
                    maxLength={260}
                  />
                </label>
                <div className="f">
                  <span>Ilustración opcional (URL, Google Drive o subir foto)</span>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>
                    <input
                      type="url"
                      style={{ flex: 1, minWidth: 0 }}
                      value={editingEntry.image?.startsWith('data:') ? '' : (editingEntry.image || '')}
                      onChange={(e) => onUpdateMeta?.(editingEntry.id, { image: e.target.value })}
                      placeholder={editingEntry.image?.startsWith('data:') ? 'Imagen local cargada (pegá URL para reemplazar)' : 'https://… o enlace de Google Drive'}
                    />
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleImageFile}
                    />
                    <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>
                      <IconUpload size={13} /> Subir
                    </button>
                    {editingEntry.image && (
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => onUpdateMeta?.(editingEntry.id, { image: '' })}
                        title="Quitar ilustración"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {cards.length > 0 && (
            <div className="mc-preview-scroll">
              {pages.map((pageCards, pIdx) => (
                <div key={pIdx} className="mc-preview-group">
                  <div className="mc-preview-label">
                    Hoja {pIdx + 1} · {isTent ? 'Carpas MJ' : 'Frentes'} ({pageCards.length}/{CARD_FORMATS[format].perPage})
                  </div>
                  <div className="mc-preview-page">
                    <div className={`mc-sheet fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
                      {Array.from({ length: CARD_FORMATS[format].perPage }, (_, sIdx) => {
                        const item = pageCards[sIdx] || null
                        return (
                          <div key={item ? item.key : `p-${sIdx}`} className={`mc-slot${item ? '' : ' empty'}`}>
                            {item && (isTent ? (
                              <MonsterTentCard
                                item={item}
                                showHpBoxes={showHpBoxes}
                                includeDesc={includeDesc}
                                showExtras={showExtras}
                              />
                            ) : (
                              <MonsterCard
                                item={item}
                                format={format}
                                showHpBoxes={showHpBoxes}
                                includeDesc={includeDesc}
                                showExtras={showExtras}
                              />
                            ))}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {effectiveBacks && (
                    <>
                      <div className="mc-preview-label">
                        Hoja {pIdx + 1} · Reversos (espejado doble faz)
                      </div>
                      <div className="mc-preview-page">
                        <div className={`mc-sheet mc-sheet-back fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
                          {mirrorRowSlots(
                            pageCards,
                            CARD_FORMATS[format].cols,
                            CARD_FORMATS[format].perPage
                          ).map((item, sIdx) => (
                            <div
                              key={item ? `pb-${item.key}` : `pb-e-${sIdx}`}
                              className={`mc-slot${item ? '' : ' empty'}`}
                            >
                              {item && <MonsterCardBack item={item} format={format} />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {cards.length > 0 && (
        <div className="mc-print-root" aria-hidden="true">
          <SheetPages
            pages={pages}
            format={format}
            showHpBoxes={showHpBoxes}
            showCutLines={showCutLines}
            includeBacks={includeBacks}
            includeDesc={includeDesc}
            showExtras={showExtras}
          />
        </div>
      )}
    </>,
    document.body
  )
}
