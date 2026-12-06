import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { IconClose, IconPrint, IconTorch, IconTrash } from './Icons'
import {
  AL_LABEL,
  CARD_FORMATS,
  cardDensity,
  expandDeckCards,
  mirrorRowSlots,
  paginateCards,
  parseMonsterStats,
} from './monsterCards'

function MonsterCard({ item, format, showHpBoxes, includeDesc }) {
  const { monster: m, copyIndex, copyTotal } = item
  const st = useMemo(() => parseMonsterStats(m), [m])
  const density = useMemo(() => cardDensity(m, format, includeDesc), [m, format, includeDesc])
  const rasgos = Array.isArray(m.rasgos) ? m.rasgos : []
  const hpBoxes = showHpBoxes && st.pgNum > 0 && st.pgNum <= 24 ? st.pgNum : 0

  return (
    <article className={`mc-card fmt-${format} d-${density}`}>
      <header className="mc-head">
        <div className="mc-title-wrap">
          <h3 className="mc-name">{m.nombre}</h3>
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

function MonsterCardBack({ format }) {
  return (
    <div className={`mc-card mc-card-back fmt-${format}`} aria-hidden="true">
      <div className="mc-back-inner">
        <div className="mc-back-orn">✦</div>
        <div className="mc-back-emblem">
          <IconTorch size={format === 'poker' ? 28 : 38} />
        </div>
        <div className="mc-back-title">SOMBRAOSCURA</div>
        <div className="mc-back-sub">BESTIARIO</div>
        <div className="mc-back-orn">✦</div>
      </div>
    </div>
  )
}

function SheetPages({ pages, format, showHpBoxes, showCutLines, includeBacks, includeDesc }) {
  const fmt = CARD_FORMATS[format] || CARD_FORMATS.a6
  return pages.map((pageCards, pIdx) => {
    const slots = Array.from({ length: fmt.perPage }, (_, i) => pageCards[i] || null)
    const backSlots = includeBacks ? mirrorRowSlots(pageCards, fmt.cols, fmt.perPage) : null
    return (
      <div key={pIdx} className="mc-sheet-pair">
        <div className={`mc-sheet fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
          {slots.map((item, sIdx) => (
            <div key={item ? item.key : `empty-${sIdx}`} className={`mc-slot${item ? '' : ' empty'}`}>
              {item && (
                <MonsterCard
                  item={item}
                  format={format}
                  showHpBoxes={showHpBoxes}
                  includeDesc={includeDesc}
                />
              )}
            </div>
          ))}
        </div>
        {includeBacks && backSlots && (
          <div className={`mc-sheet mc-sheet-back fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
            {backSlots.map((item, sIdx) => (
              <div key={item ? `b-${item.key}` : `b-empty-${sIdx}`} className={`mc-slot${item ? '' : ' empty'}`}>
                {item && <MonsterCardBack format={format} />}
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
  onClear,
}) {
  const [format, setFormat] = useState('a6')
  const [showHpBoxes, setShowHpBoxes] = useState(true)
  const [showCutLines, setShowCutLines] = useState(true)
  const [includeBacks, setIncludeBacks] = useState(false)
  const [includeDesc, setIncludeDesc] = useState(true)

  const cards = useMemo(() => expandDeckCards(deck, allMonsters), [deck, allMonsters])
  const pages = useMemo(() => paginateCards(cards, format), [cards, format])
  const byId = useMemo(() => new Map(allMonsters.map((m) => [m.id, m])), [allMonsters])
  const totalSheets = pages.length * (includeBacks ? 2 : 1)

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
      window.print()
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
                {includeBacks ? ' (frente + reverso)' : ''}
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
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={includeBacks}
                  onChange={(e) => setIncludeBacks(e.target.checked)}
                />
                <span>Reverso doble faz</span>
              </label>
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={includeDesc}
                  onChange={(e) => setIncludeDesc(e.target.checked)}
                />
                <span>Descripción</span>
              </label>
            </div>
          </div>

          {includeBacks && (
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
                    return (
                      <div key={entry.id} className="mc-deck-chip">
                        <span className="mc-chip-name">
                          {m.homebrew && <span className="mc-chip-star">★</span>}
                          {m.nombre}
                          <small>NV {m.nv}</small>
                        </span>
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
                Todavía no agregaste monstruos. Tocá <b>+ Carta</b> en el Bestiario o en tus monstruos Homebrew.
              </p>
            )}
          </div>

          {cards.length > 0 && (
            <div className="mc-preview-scroll">
              {pages.map((pageCards, pIdx) => (
                <div key={pIdx} className="mc-preview-group">
                  <div className="mc-preview-label">
                    Hoja {pIdx + 1} · Frentes ({pageCards.length}/{CARD_FORMATS[format].perPage})
                  </div>
                  <div className="mc-preview-page">
                    <div className={`mc-sheet fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
                      {Array.from({ length: CARD_FORMATS[format].perPage }, (_, sIdx) => {
                        const item = pageCards[sIdx] || null
                        return (
                          <div key={item ? item.key : `p-${sIdx}`} className={`mc-slot${item ? '' : ' empty'}`}>
                            {item && (
                              <MonsterCard
                                item={item}
                                format={format}
                                showHpBoxes={showHpBoxes}
                                includeDesc={includeDesc}
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {includeBacks && (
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
                              {item && <MonsterCardBack format={format} />}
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
          />
        </div>
      )}
    </>,
    document.body
  )
}
