const KEYS = {
  spells: 'sombraoscura_spell_deck_v1',
  magic: 'sombraoscura_magic_deck_v1',
}

const EVTS = {
  spells: 'sombraoscura:card-deck:spells',
  magic: 'sombraoscura:card-deck:magic',
}

export const ITEM_CARD_FORMATS = {
  a6: { id: 'a6', label: '4 / hoja (A6)', cols: 2, rows: 2, perPage: 4 },
  poker: { id: 'poker', label: '9 / hoja (Poker)', cols: 3, rows: 3, perPage: 9 },
}

function cleanEntry(x) {
  if (!x || typeof x.id !== 'string' || !x.id.trim()) return null
  return {
    id: x.id.trim(),
    qty: Math.max(1, Math.min(36, parseInt(x.qty, 10) || 1)),
  }
}

export function loadTypedDeck(kind) {
  const key = KEYS[kind]
  if (!key) return []
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.map(cleanEntry).filter(Boolean)
  } catch {
    return []
  }
}

export function saveTypedDeck(kind, items) {
  const key = KEYS[kind]
  const evt = EVTS[kind]
  if (!key) return []
  const clean = (items || [])
    .filter((x) => (parseInt(x?.qty, 10) || 0) > 0)
    .map(cleanEntry)
    .filter(Boolean)
  try {
    localStorage.setItem(key, JSON.stringify(clean))
    if (typeof window !== 'undefined' && evt) window.dispatchEvent(new CustomEvent(evt))
  } catch {}
  return clean
}

export function onTypedDeckChange(kind, fn) {
  const evt = EVTS[kind]
  if (typeof window === 'undefined' || !evt) return () => {}
  window.addEventListener(evt, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(evt, fn)
    window.removeEventListener('storage', fn)
  }
}

export function addToTypedDeck(kind, id, delta = 1) {
  const cur = loadTypedDeck(kind)
  const idx = cur.findIndex((x) => x.id === id)
  if (idx >= 0) {
    const nextQty = cur[idx].qty + delta
    if (nextQty <= 0) cur.splice(idx, 1)
    else cur[idx] = { ...cur[idx], qty: Math.min(36, nextQty) }
  } else if (delta > 0) {
    cur.push({ id, qty: Math.min(36, delta) })
  }
  return saveTypedDeck(kind, cur)
}

export function setTypedDeckQty(kind, id, qty) {
  const cur = loadTypedDeck(kind)
  const idx = cur.findIndex((x) => x.id === id)
  const n = parseInt(qty, 10) || 0
  if (n <= 0) {
    if (idx >= 0) cur.splice(idx, 1)
  } else if (idx >= 0) {
    cur[idx] = { ...cur[idx], qty: Math.min(36, n) }
  } else {
    cur.push({ id, qty: Math.min(36, n) })
  }
  return saveTypedDeck(kind, cur)
}

export function clearTypedDeck(kind) {
  return saveTypedDeck(kind, [])
}

export function expandTypedCards(deck, catalog) {
  const byId = new Map((catalog || []).map((item) => [item.id, item]))
  const out = []
  for (const entry of deck || []) {
    const item = byId.get(entry.id)
    if (!item) continue
    const total = Math.max(1, Math.min(36, parseInt(entry.qty, 10) || 1))
    for (let i = 1; i <= total; i++) {
      out.push({
        key: `${item.id}::${i}`,
        item,
        copyIndex: i,
        copyTotal: total,
      })
    }
  }
  return out
}

export function spellSummaryMeta(spell) {
  const circs = spell?.circulos && typeof spell.circulos === 'object' ? Object.entries(spell.circulos) : []
  const labelFor = (c) => (c === 'mago' ? 'Mago' : c === 'bruja' ? 'Bruja' : 'Sac.')
  const badges = circs.map(([c, n]) => `${labelFor(c)} ${n}º`)
  const niveles = circs.map(([, n]) => parseInt(n, 10)).filter((n) => !Number.isNaN(n))
  const minCircle = niveles.length ? Math.min(...niveles) : 1
  return {
    badges,
    circle: minCircle,
    cd: 10 + minCircle,
  }
}

const normSpell = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

export function characterSpellDeck(entries, allSpells, { includeTurnUndead = false } = {}) {
  const byId = new Map()
  const byName = new Map()
  for (const sp of allSpells || []) {
    byId.set(sp.id, sp.id)
    byName.set(normSpell(sp.nombre), sp.id)
  }

  const seen = new Set()
  const out = []
  const pushId = (id) => {
    if (!id || seen.has(id)) return
    seen.add(id)
    out.push({ id, qty: 1 })
  }

  if (includeTurnUndead && byId.has('expulsar-no-muertos')) {
    pushId('expulsar-no-muertos')
  }

  for (const raw of entries || []) {
    const key = String(raw || '').trim()
    if (!key) continue
    const resolved = byId.get(key) || byName.get(normSpell(key))
    if (resolved) pushId(resolved)
  }

  return out
}

export function typedCardDensity(item, kind, formatId = 'a6') {
  let score = 0
  if (kind === 'spells') {
    score = String(item?.desc || '').length
  } else {
    const descLen = String(item?.desc || '').length
    const rasgos = Array.isArray(item?.rasgos) ? item.rasgos : []
    const rasgosLen = rasgos.reduce((acc, r) => acc + String(r || '').length + 18, 0)
    score = descLen + rasgosLen
  }
  if (formatId === 'poker') {
    if (score > 760) return 'micro'
    if (score > 460) return 'ultra'
    if (score > 260) return 'compact'
    return 'normal'
  }
  if (score > 1250) return 'micro'
  if (score > 820) return 'ultra'
  if (score > 500) return 'compact'
  return 'normal'
}
