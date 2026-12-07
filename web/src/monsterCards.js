const DECK_KEY = 'sombraoscura_monster_deck_v1'
const DECK_EVT = 'sombraoscura:monster-deck'
const SAVED_KEY = 'sombraoscura_saved_decks_v1'
const SAVED_EVT = 'sombraoscura:saved-decks'

export const CARD_FORMATS = {
  a6: { id: 'a6', label: '4 / hoja (A6)', cols: 2, rows: 2, perPage: 4 },
  poker: { id: 'poker', label: '9 / hoja (Poker)', cols: 3, rows: 3, perPage: 9 },
  tent: { id: 'tent', label: '2 / hoja (Carpa MJ)', cols: 1, rows: 2, perPage: 2 },
}

export const AL_LABEL = { L: 'Legal', N: 'Neutral', C: 'Caótico' }

function cleanDeckEntry(x) {
  if (!x || typeof x.id !== 'string' || !x.id.trim()) return null
  const qty = Math.max(1, Math.min(36, parseInt(x.qty, 10) || 1))
  const entry = { id: x.id.trim(), qty }
  const note = typeof x.note === 'string' ? x.note.slice(0, 260) : ''
  const image = typeof x.image === 'string' ? x.image.trim() : ''
  if (note.trim()) entry.note = note
  if (image) entry.image = image
  return entry
}

export function resolveCardImage(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(s)) return s
  if (!/^https?:\/\//i.test(s)) return ''
  const gd = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([a-zA-Z0-9_-]+)/i)
  return gd ? `https://drive.google.com/thumbnail?id=${gd[1]}&sz=w400` : s
}

export function loadDeck() {
  try {
    const raw = JSON.parse(localStorage.getItem(DECK_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.map(cleanDeckEntry).filter(Boolean)
  } catch {
    return []
  }
}

export function saveDeck(items) {
  const clean = (items || [])
    .filter((x) => (parseInt(x?.qty, 10) || 0) > 0)
    .map(cleanDeckEntry)
    .filter(Boolean)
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

export function mergeIntoDeck(additions) {
  const cur = loadDeck()
  for (const raw of additions || []) {
    const item = cleanDeckEntry(raw)
    if (!item) continue
    const idx = cur.findIndex((x) => x.id === item.id)
    if (idx >= 0) {
      cur[idx] = {
        ...cur[idx],
        qty: Math.min(36, cur[idx].qty + item.qty),
        ...(item.note && !cur[idx].note ? { note: item.note } : {}),
        ...(item.image && !cur[idx].image ? { image: item.image } : {}),
      }
    } else {
      cur.push(item)
    }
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

export function updateDeckMeta(id, patch) {
  const cur = loadDeck()
  const idx = cur.findIndex((x) => x.id === id)
  if (idx < 0) return cur
  const merged = { ...cur[idx] }
  if ('note' in (patch || {})) {
    const n = String(patch.note || '').slice(0, 260)
    if (n.trim()) merged.note = n
    else delete merged.note
  }
  if ('image' in (patch || {})) {
    const img = String(patch.image || '').trim()
    if (img) merged.image = img
    else delete merged.image
  }
  cur[idx] = merged
  return saveDeck(cur)
}

export function clearDeck() {
  return saveDeck([])
}

/* ===== MAZOS GUARDADOS ===== */
export function loadSavedDecks() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter((d) => d && typeof d.id === 'string' && typeof d.name === 'string')
      .map((d) => ({
        id: d.id,
        name: d.name.trim() || 'Mazo sin nombre',
        updatedAt: d.updatedAt || '',
        items: Array.isArray(d.items) ? d.items.map(cleanDeckEntry).filter(Boolean) : [],
      }))
      .filter((d) => d.items.length > 0)
  } catch {
    return []
  }
}

export function saveSavedDecks(list) {
  const clean = (list || [])
    .filter((d) => d && d.name && Array.isArray(d.items) && d.items.length > 0)
    .map((d) => ({
      id: d.id || `deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: String(d.name).trim().slice(0, 80),
      updatedAt: d.updatedAt || new Date().toISOString(),
      items: d.items.map(cleanDeckEntry).filter(Boolean),
    }))
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(clean))
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SAVED_EVT))
  } catch {}
  return clean
}

export function onSavedDecksChange(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(SAVED_EVT, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(SAVED_EVT, fn)
    window.removeEventListener('storage', fn)
  }
}

export function saveDeckPreset(name, items, overwriteId = '') {
  const cleanName = String(name || '').trim()
  const cleanItems = (items || []).map(cleanDeckEntry).filter(Boolean)
  if (!cleanName || !cleanItems.length) return loadSavedDecks()
  const list = loadSavedDecks()
  const now = new Date().toISOString()
  const idx = overwriteId
    ? list.findIndex((d) => d.id === overwriteId)
    : list.findIndex((d) => d.name.toLowerCase() === cleanName.toLowerCase())
  if (idx >= 0) {
    list[idx] = { ...list[idx], name: cleanName, updatedAt: now, items: cleanItems }
  } else {
    list.unshift({
      id: `deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      updatedAt: now,
      items: cleanItems,
    })
  }
  return saveSavedDecks(list)
}

export function duplicateDeckPreset(presetId) {
  const list = loadSavedDecks()
  const orig = list.find((d) => d.id === presetId)
  if (!orig) return list
  const copy = {
    id: `deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${orig.name} (copia)`.slice(0, 80),
    updatedAt: new Date().toISOString(),
    items: orig.items.map((x) => ({ ...x })),
  }
  list.unshift(copy)
  return saveSavedDecks(list)
}

export function deleteDeckPreset(presetId) {
  const list = loadSavedDecks().filter((d) => d.id !== presetId)
  return saveSavedDecks(list)
}

/* ===== GENERADOR DE ENCUENTROS ===== */
const numLevel = (m) => (m?.nv === '*' ? null : parseInt(m?.nv, 10))
const pickRandom = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)]

function findByRange(pool, minNv, maxNv) {
  const exact = pool.filter((m) => {
    const n = numLevel(m)
    return n !== null && n >= minNv && n <= maxNv
  })
  if (exact.length) return exact
  // Fallback más cercano
  return [...pool]
    .filter((m) => numLevel(m) !== null)
    .sort((a, b) => Math.abs(numLevel(a) - maxNv) - Math.abs(numLevel(b) - maxNv))
    .slice(0, 12)
}

export function generateEncounterDeck(allMonsters, opts = {}) {
  const partyLevel = Math.max(1, Math.min(10, parseInt(opts.partyLevel, 10) || 1))
  const difficulty = ['facil', 'normal', 'mortal'].includes(opts.difficulty) ? opts.difficulty : 'normal'
  const style = ['banda', 'jefe', 'solitario'].includes(opts.style) ? opts.style : 'banda'
  const totalCards = Math.max(1, Math.min(9, parseInt(opts.totalCards, 10) || 4))
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random

  let pool = (allMonsters || []).filter((m) => !opts.onlyHomebrew || m.homebrew)
  if (!pool.length) pool = allMonsters || []
  if (!pool.length) return []

  const diffShift = difficulty === 'facil' ? -1 : difficulty === 'mortal' ? 1 : 0

  if (style === 'solitario') {
    const minNv = Math.max(1, partyLevel + 1 + diffShift)
    const maxNv = Math.min(20, partyLevel + 3 + diffShift)
    const boss = pickRandom(findByRange(pool, minNv, maxNv), rng)
    return boss ? [{ id: boss.id, qty: 1 }] : []
  }

  if (style === 'jefe') {
    const leaderMin = Math.max(1, partyLevel + 1 + diffShift)
    const leaderMax = Math.min(20, partyLevel + 2 + diffShift)
    const leader = pickRandom(findByRange(pool, leaderMin, leaderMax), rng)
    const minionMax = Math.max(0, partyLevel + diffShift)
    const minionMin = Math.max(0, minionMax - 2)
    const minionCandidates = findByRange(pool, minionMin, minionMax).filter((m) => !leader || m.id !== leader.id)
    const minion = pickRandom(minionCandidates.length ? minionCandidates : pool, rng)
    const out = []
    if (leader) out.push({ id: leader.id, qty: 1 })
    const minionQty = Math.max(1, totalCards - 1)
    if (minion && (!leader || minion.id !== leader.id)) {
      out.push({ id: minion.id, qty: minionQty })
    } else if (leader && totalCards > 1) {
      out[0].qty = totalCards
    }
    return out
  }

  // style === 'banda'
  const minNv = Math.max(0, partyLevel - 1 + diffShift)
  const maxNv = Math.max(minNv, partyLevel + diffShift)
  const candidates = findByRange(pool, minNv, maxNv)
  const primary = pickRandom(candidates, rng)
  if (!primary) return []
  if (totalCards <= 2 || candidates.length < 2) {
    return [{ id: primary.id, qty: totalCards }]
  }
  const others = candidates.filter((m) => m.id !== primary.id)
  const secondary = pickRandom(others, rng)
  const primaryQty = Math.ceil(totalCards * 0.65)
  const secondaryQty = Math.max(1, totalCards - primaryQty)
  return [
    { id: primary.id, qty: primaryQty },
    { id: secondary.id, qty: secondaryQty },
  ]
}

/* ===== PARSER Y MAQUETACIÓN DE TARJETAS ===== */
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
  const pgText = m?.pg !== undefined && m?.pg !== null && String(m.pg).trim() !== ''
    ? String(m.pg).trim()
    : (pgMatch ? pgMatch[1].trim() : '—')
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
    const note = typeof entry.note === 'string' ? entry.note.trim() : ''
    const image = resolveCardImage(entry.image)
    for (let i = 1; i <= total; i++) {
      cards.push({
        key: `${monster.id}::${i}`,
        monster,
        copyIndex: i,
        copyTotal: total,
        note,
        image,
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

export function cardDensity(monster, formatId = 'a6', includeDesc = true, extras = {}) {
  const descLen = includeDesc ? String(monster?.desc || '').length : 0
  const statsLen = String(monster?.stats || '').length
  const rasgos = Array.isArray(monster?.rasgos) ? monster.rasgos : []
  const rasgosLen = rasgos.reduce((acc, r) => acc + String(r || '').length + 18, 0)
  const noteLen = extras?.note ? String(extras.note).length + 45 : 0
  const imgWeight = extras?.image ? (formatId === 'poker' ? 160 : 220) : 0
  const score = descLen + Math.round(statsLen * 0.5) + rasgosLen + noteLen + imgWeight

  if (formatId === 'poker') {
    if (score > 820) return 'micro'
    if (score > 500) return 'ultra'
    if (score > 290) return 'compact'
    return 'normal'
  }
  if (formatId === 'tent') {
    if (score > 1150) return 'micro'
    if (score > 780) return 'ultra'
    if (score > 480) return 'compact'
    return 'normal'
  }
  if (score > 1300) return 'micro'
  if (score > 850) return 'ultra'
  if (score > 520) return 'compact'
  return 'normal'
}
