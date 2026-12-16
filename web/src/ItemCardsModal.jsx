import { useEffect, useMemo, useState } from 'react'
import { printConTitulo } from './printTitle'
import { createPortal } from 'react-dom'
import { IconBook, IconClose, IconPrint, IconSparkles, IconTrash } from './Icons'
import {
  ITEM_CARD_FORMATS,
  expandTypedCards,
  spellSummaryMeta,
  typedCardDensity,
} from './cardDeck'
import { mirrorRowSlots, paginateCards } from './monsterCards'

function SpellCard({ entry, format }) {
  const { item: s, copyIndex, copyTotal } = entry
  const meta = useMemo(() => spellSummaryMeta(s), [s])
  const density = useMemo(() => typedCardDensity(s, 'spells', format), [s, format])
  const paragraphs = String(s.desc || '').split(/\n\n+/).filter(Boolean)

  return (
    <article className={`mc-card mc-spell-card fmt-${format} d-${density}`}>
      <header className="mc-head">
        <div className="mc-title-wrap">
          <h3 className="mc-name">{s.nombre}</h3>
          <div className="mc-sub">
            {meta.badges.map((b) => <span key={b}>{b}</span>)}
            {copyTotal > 1 && <span className="mc-copy">#{copyIndex}/{copyTotal}</span>}
          </div>
        </div>
        <div className="mc-nv" aria-label={`CD ${meta.cd}`}>
          <small>CD</small>
          <b>{meta.cd}</b>
        </div>
      </header>

      <div className="mc-core">
        <div className="mc-stat-pill">
          <span>ALC</span>
          <b>{s.alcance || '—'}</b>
        </div>
        <div className="mc-stat-pill mc-mv">
          <span>DUR</span>
          <b>{s.duracion || '—'}</b>
        </div>
      </div>

      <div className="mc-traits">
        {paragraphs.map((p, i) => (
          <p key={i} className="mc-trait">{p}</p>
        ))}
      </div>
    </article>
  )
}

function MagicItemCard({ entry, format, hideCurse }) {
  const { item: m, copyIndex, copyTotal } = entry
  const rasgos = useMemo(() => {
    const raw = Array.isArray(m.rasgos) ? m.rasgos : []
    if (!hideCurse) return raw
    return raw.filter((r) => !/^\s*Maldici[oó]n\b/i.test(r))
  }, [m.rasgos, hideCurse])

  const density = useMemo(
    () => typedCardDensity({ ...m, rasgos }, 'magic', format),
    [m, rasgos, format]
  )

  return (
    <article className={`mc-card mc-magic-card fmt-${format} d-${density}`}>
      <header className="mc-head">
        <div className="mc-title-wrap">
          <h3 className="mc-name">{m.nombre}</h3>
          <div className="mc-sub">
            <span>Objeto mágico</span>
            {m.homebrew && <span className="mc-hb">★ Propio</span>}
            {copyTotal > 1 && <span className="mc-copy">#{copyIndex}/{copyTotal}</span>}
          </div>
        </div>
        <div className="mc-nv mc-nv-icon" aria-hidden="true">
          <IconSparkles size={format === 'poker' ? 13 : 16} />
        </div>
      </header>

      {m.desc && <p className="mc-desc">{m.desc}</p>}

      {rasgos.length > 0 && (
        <div className="mc-traits">
          {rasgos.map((r, i) => {
            const match = r.match(/^([^.]{2,36}\.)\s*(.*)$/)
            return (
              <p key={i} className="mc-trait">
                {match ? <><b>{match[1]}</b> {match[2]}</> : r}
              </p>
            )
          })}
        </div>
      )}
    </article>
  )
}

function ItemCardBack({ kind, format }) {
  const isSpell = kind === 'spells'
  return (
    <div className={`mc-card mc-card-back fmt-${format}`} aria-hidden="true">
      <div className="mc-back-inner">
        <div className="mc-back-orn">✦</div>
        <div className="mc-back-emblem">
          {isSpell ? <IconBook size={format === 'poker' ? 26 : 36} /> : <IconSparkles size={format === 'poker' ? 26 : 36} />}
        </div>
        <div className="mc-back-title">SOMBRAOSCURA</div>
        <div className="mc-back-sub">{isSpell ? 'CONJUROS' : 'TESOROS'}</div>
        <div className="mc-back-orn">✦</div>
      </div>
    </div>
  )
}

function ItemSheetPages({ pages, kind, format, showCutLines, includeBacks, hideCurse }) {
  const fmt = ITEM_CARD_FORMATS[format] || ITEM_CARD_FORMATS.a6
  return pages.map((pageCards, pIdx) => {
    const slots = Array.from({ length: fmt.perPage }, (_, i) => pageCards[i] || null)
    const backSlots = includeBacks ? mirrorRowSlots(pageCards, fmt.cols, fmt.perPage) : null
    return (
      <div key={pIdx} className="mc-sheet-pair">
        <div className={`mc-sheet fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
          {slots.map((entry, sIdx) => (
            <div key={entry ? entry.key : `e-${sIdx}`} className={`mc-slot${entry ? '' : ' empty'}`}>
              {entry && (kind === 'spells'
                ? <SpellCard entry={entry} format={format} />
                : <MagicItemCard entry={entry} format={format} hideCurse={hideCurse} />)}
            </div>
          ))}
        </div>
        {includeBacks && backSlots && (
          <div className={`mc-sheet mc-sheet-back fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
            {backSlots.map((entry, sIdx) => (
              <div key={entry ? `b-${entry.key}` : `be-${sIdx}`} className={`mc-slot${entry ? '' : ' empty'}`}>
                {entry && <ItemCardBack kind={kind} format={format} />}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  })
}

export default function ItemCardsModal({
  open,
  onClose,
  kind, // 'spells' | 'magic'
  title,
  deck,
  catalog,
  onChangeQty,
  onClear,
}) {
  const [format, setFormat] = useState('poker')
  const [showCutLines, setShowCutLines] = useState(true)
  const [includeBacks, setIncludeBacks] = useState(false)
  const [hideCurse, setHideCurse] = useState(false)

  const isSpell = kind === 'spells'
  const cards = useMemo(() => expandTypedCards(deck, catalog), [deck, catalog])
  const pages = useMemo(() => paginateCards(cards, format), [cards, format])
  const byId = useMemo(() => new Map((catalog || []).map((x) => [x.id, x])), [catalog])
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
      printConTitulo(`Cartas de objetos Shadowdark (${cards.length} cartas)`)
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
          aria-labelledby="ic-modal-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-bar mc-modal-bar">
            <div>
              <h2 id="ic-modal-title" className="mc-modal-title">
                {title || (isSpell ? 'Tarjetas de conjuros' : 'Tarjetas de objetos mágicos')}
              </h2>
              <p className="hint" style={{ margin: 0 }}>
                {cards.length} {cards.length === 1 ? 'tarjeta' : 'tarjetas'} · {totalSheets}{' '}
                {totalSheets === 1 ? 'hoja A4' : 'hojas A4'}
                {includeBacks ? ' (frente + reverso)' : ''}
              </p>
            </div>
            <div className="row" style={{ gap: '.45rem' }}>
              <button type="button" className="btn" onClick={handlePrint} disabled={!cards.length}>
                <IconPrint size={15} /> Imprimir / PDF
              </button>
              <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Cerrar vista previa de tarjetas">
                <IconClose size={16} />
              </button>
            </div>
          </div>

          <div className="mc-controls">
            <div className="seg" role="group" aria-label="Formato de hoja">
              {Object.values(ITEM_CARD_FORMATS).map((f) => (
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
              {!isSpell && (
                <label className="mc-check">
                  <input
                    type="checkbox"
                    checked={hideCurse}
                    onChange={(e) => setHideCurse(e.target.checked)}
                  />
                  <span>Ocultar maldición</span>
                </label>
              )}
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
                    const item = byId.get(entry.id)
                    if (!item) return null
                    return (
                      <div key={entry.id} className="mc-deck-chip">
                        <span className="mc-chip-name">
                          {item.homebrew && <span className="mc-chip-star">★</span>}
                          {item.nombre}
                        </span>
                        <div className="mc-chip-qty">
                          <button
                            type="button"
                            onClick={() => onChangeQty(entry.id, entry.qty - 1)}
                            aria-label={`Quitar una copia de ${item.nombre}`}
                          >
                            −
                          </button>
                          <b>{entry.qty}</b>
                          <button
                            type="button"
                            onClick={() => onChangeQty(entry.id, entry.qty + 1)}
                            aria-label={`Sumar una copia de ${item.nombre}`}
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
                Todavía no agregaste {isSpell ? 'conjuros' : 'objetos mágicos'}. Tocá <b>+ Carta</b> en el listado para armar tus hojas.
              </p>
            )}
          </div>

          {cards.length > 0 && (
            <div className="mc-preview-scroll">
              {pages.map((pageCards, pIdx) => (
                <div key={pIdx} className="mc-preview-group">
                  <div className="mc-preview-label">
                    Hoja {pIdx + 1} · Frentes ({pageCards.length}/{ITEM_CARD_FORMATS[format].perPage})
                  </div>
                  <div className="mc-preview-page">
                    <div className={`mc-sheet fmt-${format}${showCutLines ? ' with-cut' : ''}`}>
                      {Array.from({ length: ITEM_CARD_FORMATS[format].perPage }, (_, sIdx) => {
                        const entry = pageCards[sIdx] || null
                        return (
                          <div key={entry ? entry.key : `ip-${sIdx}`} className={`mc-slot${entry ? '' : ' empty'}`}>
                            {entry && (isSpell
                              ? <SpellCard entry={entry} format={format} />
                              : <MagicItemCard entry={entry} format={format} hideCurse={hideCurse} />)}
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
                            ITEM_CARD_FORMATS[format].cols,
                            ITEM_CARD_FORMATS[format].perPage
                          ).map((entry, sIdx) => (
                            <div
                              key={entry ? `ib-${entry.key}` : `ibe-${sIdx}`}
                              className={`mc-slot${entry ? '' : ' empty'}`}
                            >
                              {entry && <ItemCardBack kind={kind} format={format} />}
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
          <ItemSheetPages
            pages={pages}
            kind={kind}
            format={format}
            showCutLines={showCutLines}
            includeBacks={includeBacks}
            hideCurse={hideCurse}
          />
        </div>
      )}
    </>,
    document.body
  )
}
