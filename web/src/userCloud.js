import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'

export const ROSTER_STORAGE_KEY = 'sombraoscura_pjs_v1'
export const ROSTER_EVENT = 'sombraoscura:roster'

function clampStr(v, max) {
  return String(v ?? '').trim().slice(0, max)
}

function clampInt(v, min, max, fallback) {
  const n = parseInt(v, 10)
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function sanitizeDocId(raw, prefix = 'doc') {
  const clean = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120)
  return clean || `${prefix}-${Date.now().toString(36)}`
}

/**
 * Serializes a Creator character into the exact schema validated by firestore.rules.
 */
export function serializeCharacterDoc(pj) {
  const id = sanitizeDocId(pj?.uid || pj?.id, 'pj')
  const { _compartido, _desdeMesa, ...clean } = pj || {}
  // Strip large base64 images if payload would exceed 38KB limit
  let payload = JSON.stringify({ ...clean, uid: id })
  if (payload.length > 38000 && /^data:image\//i.test(clean.imagen || '')) {
    payload = JSON.stringify({ ...clean, uid: id, imagen: '' })
  }
  if (payload.length > 39500) {
    payload = payload.slice(0, 39500)
  }
  return {
    id,
    nombre: clampStr(pj?.nombre || '', 120),
    clase: clampStr(pj?.clase || '', 40),
    linaje: clampStr(pj?.linaje || '', 40),
    nivel: clampInt(pj?.nivel, 0, 10, 1),
    payload,
    updatedAt: Math.max(0, Number(pj?.guardadoEn) || Date.now()),
  }
}

export function deserializeCharacterDoc(docData) {
  if (!docData || typeof docData.payload !== 'string') return null
  try {
    const parsed = JSON.parse(docData.payload)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      ...parsed,
      uid: docData.id || parsed.uid,
      guardadoEn: docData.updatedAt || parsed.guardadoEn || Date.now(),
      _cloud: true,
    }
  } catch {
    return null
  }
}

/**
 * Serializes a Homebrew monster into the exact schema validated by firestore.rules.
 */
export function serializeMonsterDoc(m) {
  const id = sanitizeDocId(m?.id, 'mon')
  const nvRaw = m?.nv === '*' ? '*' : clampInt(m?.nv, 0, 30, 1)
  const al = ['L', 'N', 'C'].includes(m?.al) ? m.al : 'C'
  const rasgos = (Array.isArray(m?.rasgos) ? m.rasgos : [])
    .map((r) => clampStr(r, 1000))
    .filter(Boolean)
    .slice(0, 20)
  return {
    id,
    nombre: clampStr(m?.nombre || 'Criatura', 120) || 'Criatura',
    ca: clampInt(m?.ca, 1, 30, 11),
    pg: clampInt(m?.pg, 1, 999, 4),
    al,
    nv: nvRaw,
    desc: clampStr(m?.desc || '', 2000),
    stats: clampStr(m?.stats || '', 1000),
    rasgos,
    updatedAt: Math.max(0, Number(m?.updatedAt) || Date.now()),
  }
}

/**
 * Serializes a Homebrew magic item into the exact schema validated by firestore.rules.
 */
export function serializeMagicItemDoc(item) {
  const id = sanitizeDocId(item?.id, 'mag')
  const rasgos = (Array.isArray(item?.rasgos) ? item.rasgos : [])
    .map((r) => clampStr(r, 1000))
    .filter(Boolean)
    .slice(0, 20)
  return {
    id,
    nombre: clampStr(item?.nombre || 'Objeto mágico', 120) || 'Objeto mágico',
    desc: clampStr(item?.desc || '', 2000),
    rasgos,
    updatedAt: Math.max(0, Number(item?.updatedAt) || Date.now()),
  }
}

export function mergeById(cloudList = [], localList = [], keyField = 'id') {
  const map = new Map()
  for (const item of localList || []) {
    const k = item?.[keyField]
    if (k) map.set(k, item)
  }
  for (const item of cloudList || []) {
    const k = item?.[keyField]
    if (k) map.set(k, item)
  }
  return [...map.values()]
}

export function notifyRosterChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(ROSTER_EVENT))
}

export function onRosterChange(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(ROSTER_EVENT, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(ROSTER_EVENT, fn)
    window.removeEventListener('storage', fn)
  }
}

export async function saveCloudCharacter(uid, pj) {
  if (!isFirebaseConfigured || !db || !uid) return null
  const data = serializeCharacterDoc(pj)
  await setDoc(doc(db, 'users', uid, 'characters', data.id), data)
  return data
}

export async function deleteCloudCharacter(uid, charId) {
  if (!isFirebaseConfigured || !db || !uid || !charId) return
  await deleteDoc(doc(db, 'users', uid, 'characters', sanitizeDocId(charId, 'pj')))
}

export async function saveCloudMonster(uid, m) {
  if (!isFirebaseConfigured || !db || !uid) return null
  const data = serializeMonsterDoc(m)
  await setDoc(doc(db, 'users', uid, 'monsters', data.id), data)
  return data
}

export async function deleteCloudMonster(uid, monsterId) {
  if (!isFirebaseConfigured || !db || !uid || !monsterId) return
  await deleteDoc(doc(db, 'users', uid, 'monsters', sanitizeDocId(monsterId, 'mon')))
}

export async function saveCloudMagicItem(uid, item) {
  if (!isFirebaseConfigured || !db || !uid) return null
  const data = serializeMagicItemDoc(item)
  await setDoc(doc(db, 'users', uid, 'magicItems', data.id), data)
  return data
}

export async function deleteCloudMagicItem(uid, itemId) {
  if (!isFirebaseConfigured || !db || !uid || !itemId) return
  await deleteDoc(doc(db, 'users', uid, 'magicItems', sanitizeDocId(itemId, 'mag')))
}

/**
 * Serializes a saved Monster Deck preset into the exact schema validated by firestore.rules.
 */
export function serializeMonsterDeckDoc(deck) {
  const id = sanitizeDocId(deck?.id, 'deck')
  const items = Array.isArray(deck?.items) ? deck.items : []
  let payload = JSON.stringify(items)
  if (payload.length > 39000) {
    // Strip large inline base64 images if deck exceeds 39KB
    const slim = items.map((x) => (x && /^data:image\//i.test(x.image || '') ? { ...x, image: '' } : x))
    payload = JSON.stringify(slim).slice(0, 39500)
  }
  const ts = typeof deck?.updatedAt === 'number'
    ? deck.updatedAt
    : (deck?.updatedAt ? Date.parse(deck.updatedAt) || Date.now() : Date.now())
  return {
    id,
    name: clampStr(deck?.name || 'Mazo sin nombre', 120) || 'Mazo sin nombre',
    payload,
    updatedAt: Math.max(0, Math.floor(ts)),
  }
}

export function deserializeMonsterDeckDoc(docData) {
  if (!docData || typeof docData.payload !== 'string') return null
  try {
    const items = JSON.parse(docData.payload)
    if (!Array.isArray(items)) return null
    return {
      id: docData.id,
      name: docData.name || 'Mazo sin nombre',
      items,
      updatedAt: docData.updatedAt ? new Date(docData.updatedAt).toISOString() : new Date().toISOString(),
      _cloud: true,
    }
  } catch {
    return null
  }
}

/**
 * Serializes user preferences & active card decks into users/{uid}/prefs/settings.
 */
export function serializePrefsDoc({
  supplements = { cs1: false },
  activeMonsterDeck = [],
  activeSpellDeck = [],
  activeMagicDeck = [],
  updatedAt = Date.now(),
} = {}) {
  const cleanMonster = (Array.isArray(activeMonsterDeck) ? activeMonsterDeck : []).map((x) =>
    x && /^data:image\//i.test(x.image || '') ? { ...x, image: '' } : x
  )
  return {
    supplements: JSON.stringify(supplements && typeof supplements === 'object' ? supplements : { cs1: false }).slice(0, 2000),
    activeMonsterDeck: JSON.stringify(cleanMonster).slice(0, 39500),
    activeSpellDeck: JSON.stringify(Array.isArray(activeSpellDeck) ? activeSpellDeck : []).slice(0, 19500),
    activeMagicDeck: JSON.stringify(Array.isArray(activeMagicDeck) ? activeMagicDeck : []).slice(0, 19500),
    updatedAt: Math.max(0, Math.floor(Number(updatedAt) || Date.now())),
  }
}

export function deserializePrefsDoc(docData) {
  if (!docData || typeof docData !== 'object') return null
  const parseSafe = (str, fallback) => {
    try {
      const p = JSON.parse(str)
      return p ?? fallback
    } catch {
      return fallback
    }
  }
  return {
    supplements: parseSafe(docData.supplements, { cs1: false }),
    activeMonsterDeck: parseSafe(docData.activeMonsterDeck, []),
    activeSpellDeck: parseSafe(docData.activeSpellDeck, []),
    activeMagicDeck: parseSafe(docData.activeMagicDeck, []),
    updatedAt: docData.updatedAt || 0,
  }
}

export async function saveCloudMonsterDeck(uid, deck) {
  if (!isFirebaseConfigured || !db || !uid) return null
  const data = serializeMonsterDeckDoc(deck)
  await setDoc(doc(db, 'users', uid, 'monsterDecks', data.id), data)
  return data
}

export async function deleteCloudMonsterDeck(uid, deckId) {
  if (!isFirebaseConfigured || !db || !uid || !deckId) return
  await deleteDoc(doc(db, 'users', uid, 'monsterDecks', sanitizeDocId(deckId, 'deck')))
}

export async function saveCloudPrefs(uid, prefs) {
  if (!isFirebaseConfigured || !db || !uid) return null
  const data = serializePrefsDoc(prefs)
  await setDoc(doc(db, 'users', uid, 'prefs', 'settings'), data)
  return data
}

export async function migrateLocalDataToCloud(uid, {
  localCharacters = [],
  localMonsters = [],
  localMagic = [],
  localMonsterDecks = [],
  localPrefs = null,
} = {}) {
  if (!isFirebaseConfigured || !db || !uid) return { uploaded: 0 }
  let uploaded = 0

  const [charSnap, monSnap, magSnap, deckSnap, prefsSnap] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'characters')),
    getDocs(collection(db, 'users', uid, 'monsters')),
    getDocs(collection(db, 'users', uid, 'magicItems')),
    getDocs(collection(db, 'users', uid, 'monsterDecks')),
    getDoc(doc(db, 'users', uid, 'prefs', 'settings')),
  ])
  const existingChars = new Set(charSnap.docs.map((d) => d.id))
  const existingMons = new Set(monSnap.docs.map((d) => d.id))
  const existingMags = new Set(magSnap.docs.map((d) => d.id))
  const existingDecks = new Set(deckSnap.docs.map((d) => d.id))

  for (const pj of localCharacters) {
    const data = serializeCharacterDoc(pj)
    if (!existingChars.has(data.id)) {
      await setDoc(doc(db, 'users', uid, 'characters', data.id), data)
      uploaded++
    }
  }
  for (const m of localMonsters) {
    const data = serializeMonsterDoc(m)
    if (!existingMons.has(data.id)) {
      await setDoc(doc(db, 'users', uid, 'monsters', data.id), data)
      uploaded++
    }
  }
  for (const it of localMagic) {
    const data = serializeMagicItemDoc(it)
    if (!existingMags.has(data.id)) {
      await setDoc(doc(db, 'users', uid, 'magicItems', data.id), data)
      uploaded++
    }
  }
  for (const dk of localMonsterDecks) {
    const data = serializeMonsterDeckDoc(dk)
    if (!existingDecks.has(data.id)) {
      await setDoc(doc(db, 'users', uid, 'monsterDecks', data.id), data)
      uploaded++
    }
  }
  if (!prefsSnap.exists() && localPrefs) {
    await setDoc(doc(db, 'users', uid, 'prefs', 'settings'), serializePrefsDoc(localPrefs))
    uploaded++
  }
  return { uploaded }
}

export function subscribeUserCloud(uid, { onCharacters, onMonsters, onMagicItems, onMonsterDecks, onPrefs, onError } = {}) {
  if (!isFirebaseConfigured || !db || !uid) return () => {}
  const unsubChars = onSnapshot(
    collection(db, 'users', uid, 'characters'),
    (snap) => {
      const list = snap.docs
        .map((d) => deserializeCharacterDoc(d.data()))
        .filter(Boolean)
        .sort((a, b) => (b.guardadoEn || 0) - (a.guardadoEn || 0))
      onCharacters?.(list)
    },
    (err) => onError?.(err)
  )
  const unsubMons = onSnapshot(
    collection(db, 'users', uid, 'monsters'),
    (snap) => {
      const list = snap.docs.map((d) => ({ ...d.data(), homebrew: true, _cloud: true }))
      onMonsters?.(list)
    },
    (err) => onError?.(err)
  )
  const unsubMags = onSnapshot(
    collection(db, 'users', uid, 'magicItems'),
    (snap) => {
      const list = snap.docs.map((d) => ({ ...d.data(), homebrew: true, _cloud: true }))
      onMagicItems?.(list)
    },
    (err) => onError?.(err)
  )
  const unsubDecks = onSnapshot(
    collection(db, 'users', uid, 'monsterDecks'),
    (snap) => {
      const list = snap.docs
        .map((d) => deserializeMonsterDeckDoc(d.data()))
        .filter(Boolean)
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      onMonsterDecks?.(list)
    },
    (err) => onError?.(err)
  )
  const unsubPrefs = onSnapshot(
    doc(db, 'users', uid, 'prefs', 'settings'),
    (snap) => {
      if (snap.exists()) {
        onPrefs?.(deserializePrefsDoc(snap.data()))
      }
    },
    (err) => onError?.(err)
  )
  return () => {
    unsubChars()
    unsubMons()
    unsubMags()
    unsubDecks()
    unsubPrefs()
  }
}
