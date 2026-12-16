// Sets de tiras e ilustraciones en Firestore (users/{uid}/stripSets y users/{uid}/stripImages).
// Firebase se carga bajo demanda. Toda función falla en silencio devolviendo null/[]: el llamador usa el almacenamiento local.
import { isFirebaseConfigured } from './firebaseConfig'

export const MAX_IMAGE_CHARS = 380000
export const MAX_SET_CHARS = 700000

export const cloudReady = (uid) => Boolean(isFirebaseConfigured && uid)

async function fs() {
  const [{ db }, f] = await Promise.all([import('./firebase'), import('firebase/firestore')])
  if (!db) throw new Error('Firebase no disponible')
  return { db, ...f }
}

export function imageDocId() {
  return `img-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function serializeSetDoc(set) {
  const id = String(set.id).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `set-${Date.now().toString(36)}`
  return {
    id,
    name: String(set.name || 'Set').slice(0, 120) || 'Set',
    payload: JSON.stringify({ strips: set.strips, print: set.print }),
    updatedAt: Math.max(0, Number(set.updatedAt) || Date.now()),
  }
}

export function deserializeSetDoc(d) {
  try {
    const p = JSON.parse(d.payload)
    return { id: d.id, name: d.name, strips: p.strips || [], print: p.print, updatedAt: d.updatedAt || 0, _cloud: true }
  } catch {
    return null
  }
}

export async function saveCloudSet(uid, set) {
  if (!cloudReady(uid)) return null
  const data = serializeSetDoc(set)
  if (data.payload.length > MAX_SET_CHARS) throw new Error('El set es demasiado grande para la nube')
  const { db, doc, setDoc } = await fs()
  await setDoc(doc(db, 'users', uid, 'stripSets', data.id), data)
  return data
}

export async function listCloudSets(uid) {
  if (!cloudReady(uid)) return null
  const { db, collection, getDocs } = await fs()
  const snap = await getDocs(collection(db, 'users', uid, 'stripSets'))
  return snap.docs.map((d) => deserializeSetDoc(d.data())).filter(Boolean)
}

export async function deleteCloudSet(uid, id) {
  if (!cloudReady(uid)) return
  const { db, doc, deleteDoc } = await fs()
  await deleteDoc(doc(db, 'users', uid, 'stripSets', id))
}

// Guarda una ilustración (data URL JPEG ya comprimida) y devuelve su id, o null si no se pudo.
export async function saveCloudImage(uid, dataUrl) {
  if (!cloudReady(uid) || !/^data:image\//i.test(dataUrl || '')) return null
  if (dataUrl.length > MAX_IMAGE_CHARS) throw new Error('La imagen es demasiado grande para la nube')
  const { db, doc, setDoc } = await fs()
  const id = imageDocId()
  await setDoc(doc(db, 'users', uid, 'stripImages', id), { id, data: dataUrl, updatedAt: Date.now() })
  return id
}

export async function loadCloudImage(uid, id) {
  if (!cloudReady(uid)) return null
  const { db, doc, getDoc } = await fs()
  const snap = await getDoc(doc(db, 'users', uid, 'stripImages', id))
  return snap.exists() ? snap.data().data || null : null
}

export async function deleteCloudImage(uid, id) {
  if (!cloudReady(uid)) return
  const { db, doc, deleteDoc } = await fs()
  await deleteDoc(doc(db, 'users', uid, 'stripImages', id))
}

// Todas las ilustraciones guardadas en la cuenta (id -> data URL), las más nuevas primero, hasta `max`.
export async function listCloudImages(uid, max = 40) {
  if (!cloudReady(uid)) return null
  const { db, collection, getDocs, query, orderBy, limit } = await fs()
  const snap = await getDocs(query(collection(db, 'users', uid, 'stripImages'), orderBy('updatedAt', 'desc'), limit(max)))
  const out = {}
  for (const d of snap.docs) {
    const v = d.data()
    if (v?.id && v?.data) out[v.id] = v.data
  }
  return out
}
