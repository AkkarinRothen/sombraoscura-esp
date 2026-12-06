const DECK_KEY = 'sombraoscura_monster_deck_v1'
const DECK_EVT = 'sombraoscura:monster-deck'

export const CARD_FORMATS = {
  a6: { id: 'a6', label: '4 / hoja (A6)', cols: 2, rows: 2, perPage: 4 },
  poker: { id: 'poker', label: '9 / hoja (Poker)', cols: 3, rows: 3, perPage: 9 },
}

export const AL_LABEL = { L: 'Legal', N: 'Neutral', C: 'Caótico' }

export function loadDeck() {
  try {
    const raw = JSON.parse(localStorage.getItem(DECK_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter((x) => x && typeof x.id === 'string' && x.id.trim())
      .map((x) => ({ id: x.id.trim(), qty: Math.max(1, Math.min(36, parseInt(x.qty, 10) || 1)) }))
  } catch {
    return []
  }
}

export function saveDeck(items) {
  const clean = (items || [])
    .filter((x) => x && typeof x.id === 'string' && x.id.trim() && (parseInt(x.qty, 10) || 0) > 0)
    .map((x) => ({ id: x.id.trim(), qty: Math.max(1, Math.min(36, parseInt(x.qty, 10) || 1)) }))
  try {
    localStorage.setItem(DECK_KEY, JSON.stringify(clean))
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DECK_EVT))
  } catch {}
  return clean
}

export function onDeckChange(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(DECK_EVT, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(DECK_EVT, fn)
    window.removeEventListener('storage', fn)
  }
}

export function addToDeck(id, delta = 1) {
  const cur = loadDeck()
  const idx = cur.findIndex((x) => x.id === id)
  if (idx >= 0) {
    const nextQty = cur[idx].qty + delta
    if (nextQty <= 0) cur.splice(idx, 1)
    else cur[idx] = { ...cur[idx], qty: Math.min(36, nextQty) }
  } else if (delta > 0) {
    cur.push({ id, qty: Math.min(36, delta) })
  }
  return saveDeck(cur)
}

export function setDeckQty(id, qty) {
  const cur = loadDeck()
  const idx = cur.findIndex((x) => x.id === id)
  const n = parseInt(qty, 10) || 0
  if (n <= 0) {
    if (idx >= 0) cur.splice(idx, 1)
  } else if (idx >= 0) {
    cur[idx] = { ...cur[idx], qty: Math.min(36, n) }
  } else {
    cur.push({ id, qty: Math.min(36, n) })
  }
  return saveDeck(cur)
}

export function clearDeck() {
  return saveDeck([])
}

export function parseMonsterStats(m) {
  const raw = String(m?.stats || '').trim()
  const caMatch = raw.match(/\bCA\s+([^,]+?)(?=,\s*PG\b|,|$)/i)
  const pgMatch = raw.match(/\bPG\s+(\d+|\*)/i)
  const atqMatch = raw.match(/\bATQ\s+([\s\S]+?)(?=,\s*MV\b|$)/i)
  const mvMatch = raw.match(/\bMV\s+([\s\S]+?)(?=,\s*F\s*[+-]|$)/i)
  const modsMatch = raw.match(/\bF\s*([+-]{1,2}\d+)\s*,\s*D\s*([+-]{1,2}\d+)\s*,\s*C\s*([+-]{1,2}\d+)\s*,\s*I\s*([+-]{1,2}\d+)\s*,\s*S\s*([+-]{1,2}\d+)\s*,\s*Ca\s*([+-]{1,2}\d+)/i)

  const fmtSign = (v) => {
    const cleaned = String(v).replace(/^\+-/, '-').replace(/^-\+/, '-')
    const n = parseInt(cleaned, 10)
    if (Number.isNaN(n)) return String(v)
    return n >= 0 ? `+${n}` : `${n}`
  }

  const mods = modsMatch
    ? {
        F: fmtSign(modsMatch[1]),
        D: fmtSign(modsMatch[2]),
        C: fmtSign(modsMatch[3]),
        I: fmtSign(modsMatch[4]),
        S: fmtSign(modsMatch[5]),
        Ca: fmtSign(modsMatch[6]),
      }
    : null

  const caText = caMatch ? caMatch[1].trim() : String(m?.ca ?? '—')
  const pgNum = parseInt(m?.pg ?? pgMatch?.[1], 10)
  const pgText = pgMatch ? pgMatch[1].trim() : String(m?.pg ?? '—')
  const atq = atqMatch ? atqMatch[1].trim().replace(/\.$/, '') : ''
  const mv = mvMatch ? mvMatch[1].trim().replace(/\.$/, '') : ''

  return {
    caText,
    pgText,
    pgNum: Number.isNaN(pgNum) ? 0 : pgNum,
    atq,
    mv,
    mods,
    structured: Boolean(atq || mv || mods),
    fallbackRaw: raw,
  }
}

export function expandDeckCards(deck, allMonsters) {
  const byId = new Map((allMonsters || []).map((m) => [m.id, m]))
  const cards = []
  for (const entry of deck || []) {
    const monster = byId.get(entry.id)
    if (!monster) continue
    const total = Math.max(1, Math.min(36, parseInt(entry.qty, 10) || 1))
    for (let i = 1; i <= total; i++) {
      cards.push({
        key: `${monster.id}::${i}`,
        monster,
        copyIndex: i,
        copyTotal: total,
      })
    }
  }
  return cards
}

export function paginateCards(cards, formatId = 'a6') {
  const fmt = CARD_FORMATS[formatId] || CARD_FORMATS.a6
  const pages = []
  for (let i = 0; i < (cards || []).length; i += fmt.perPage) {
    pages.push(cards.slice(i, i + fmt.perPage))
  }
  return pages
}

export function mirrorRowSlots(pageCards, cols, perPage) {
  const padded = Array.from({ length: perPage }, (_, i) => pageCards[i] || null)
  const mirrored = []
  for (let r = 0; r < perPage; r += cols) {
    const row = padded.slice(r, r + cols)
    mirrored.push(...row.reverse())
  }
  return mirrored
}

export function cardDensity(monster, formatId = 'a6', includeDesc = true) {
  const descLen = includeDesc ? String(monster?.desc || '').length : 0
  const statsLen = String(monster?.stats || '').length
  const rasgos = Array.isArray(monster?.rasgos) ? monster.rasgos : []
  const rasgosLen = rasgos.reduce((acc, r) => acc + String(r || '').length + 18, 0)
  const score = descLen + Math.round(statsLen * 0.5) + rasgosLen

  if (formatId === 'poker') {
    if (score > 820) return 'micro'
    if (score > 500) return 'ultra'
    if (score > 290) return 'compact'
    return 'normal'
  }
  if (score > 1300) return 'micro'
  if (score > 850) return 'ultra'
  if (score > 520) return 'compact'
  return 'normal'
}
