const KEY = 'sombraoscura_homebrew_v1'
const TABLE_HB_KEY = 'sombraoscura_table_homebrew_v1'
const EVT = 'sombraoscura:homebrew'

const pick = (a) => a[Math.floor(Math.random() * a.length)]
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'

export const MAGIC_BENEFICIOS = [
  'Beneficio. +1 a las tiradas de ataque y daño con este objeto.',
  'Beneficio. +1 a la CA mientras lo lleves equipado.',
  'Beneficio. 1/día puedes lanzar Luz sin hacer prueba de lanzamiento.',
  'Beneficio. Ventaja en pruebas de Sabiduría para detectar trampas o emboscadas.',
  'Beneficio. Emite luz tenue a rango cerca cuando hay no muertos cerca.',
  'Beneficio. Inflige +1d6 de daño adicional contra demonios y no muertos.',
  'Beneficio. 1/día te permite repetir una tirada fallida como una ficha de suerte.',
  'Beneficio. Eres inmune al miedo mágico mientras lo empuñes o lleves puesto.',
]

export const MAGIC_MALDICIONES = [
  'Maldición. No puedes deshacerte de este objeto voluntariamente sin un conjuro de Quitar Maldición.',
  'Maldición. Las antorchas a tu alrededor se apagan el doble de rápido.',
  'Maldición. Desventaja en pruebas de Carisma con criaturas legales.',
  'Maldición. Al sacar 1 natural en un ataque, el objeto te inflige 1d4 de daño.',
  'Maldición. Atrae a los monstruos errantes (encuentros con 1–2 en 1d6).',
  'Maldición. Susurra en la oscuridad: desventaja en pruebas de sigilo.',
]

export const MAGIC_VIRTUDES = [
  'Virtud. Nunca se oxida, rompe ni pierde el filo.',
  'Virtud. Flota en el agua y siempre apunta al norte si se apoya en el suelo.',
  'Virtud. Brilla suavemente con runas doradas al acercarse a secretos ocultos.',
  'Virtud. Se siente cálido al tacto y protege del frío extremo.',
]

export const MAGIC_DEFECTOS = [
  'Defecto. Zumbido grave constante cuando está desenfundado o activo.',
  'Defecto. Deja un rastro tenue de ceniza negra allá donde pasa.',
  'Defecto. Pesa el doble (ocupa 2 espacios) para cualquiera que no sea su dueño.',
  'Defecto. Los animales comunes se ponen nerviosos y rehúyen al portador.',
]

export const MAGIC_PERSONALIDADES = [
  'Personalidad. Legal. Voz severa de un antiguo paladín; exige honor y proteger a los débiles.',
  'Personalidad. Caótica. Risita susurrante y sedienta de batalla; incita a atacar primero.',
  'Personalidad. Neutral. Pragmática y avariciosa; siempre busca oro y tesoros ocultos.',
  'Personalidad. Legal. Erudita y melancólica; recuerda siglos de historia olvidada.',
  'Personalidad. Caótica. Paranóica y desconfiada; sospecha traición en cada aliado.',
]

export function suggestMonsterByLevel(rawNv) {
  const nv = Math.max(0, Math.min(20, parseInt(rawNv, 10) || 0))
  const pg = nv === 0 ? 1 : Math.round(nv * 4.5)
  const ca = nv <= 1 ? 11 : nv <= 3 ? 12 : nv <= 5 ? 14 : nv <= 7 ? 15 : nv <= 9 ? 16 : 18
  const bonus = nv === 0 ? 0 : Math.min(10, Math.floor(nv / 2) + 1)
  const nAtq = nv <= 2 ? 1 : nv <= 6 ? 2 : 3
  const dado = nv <= 1 ? '1d4' : nv <= 3 ? '1d6' : nv <= 6 ? '1d8' : nv <= 8 ? '1d10' : '1d12'
  const fue = Math.min(5, Math.floor(nv / 2))
  const des = Math.min(4, Math.floor((nv + 1) / 3))
  const con = Math.min(5, Math.floor(nv / 2))
  const s = (n) => (n >= 0 ? `+${n}` : `${n}`)
  return {
    nv,
    ca,
    pg,
    stats: `CA ${ca}, PG ${pg}, ATQ ${nAtq} ataque ${s(bonus)} (${dado}), MV cerca, F ${s(fue)}, D ${s(des)}, C ${s(con)}, I +0, S +0, Ca +0, AL C, NV ${nv}`,
  }
}

export function randomMagicTrait(kind) {
  if (kind === 'beneficio') return pick(MAGIC_BENEFICIOS)
  if (kind === 'maldicion') return pick(MAGIC_MALDICIONES)
  if (kind === 'virtud') return pick(MAGIC_VIRTUDES)
  if (kind === 'defecto') return pick(MAGIC_DEFECTOS)
  return pick(MAGIC_PERSONALIDADES)
}

export function loadHomebrew() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (raw && typeof raw === 'object') {
      return {
        monsters: Array.isArray(raw.monsters) ? raw.monsters.map((m) => ({ ...m, homebrew: true })) : [],
        magic: Array.isArray(raw.magic) ? raw.magic.map((m) => ({ ...m, homebrew: true })) : [],
      }
    }
  } catch {}
  return { monsters: [], magic: [] }
}

export function saveHomebrew(data) {
  const clean = {
    monsters: (data.monsters || []).map((m) => ({ ...m, homebrew: true })),
    magic: (data.magic || []).map((m) => ({ ...m, homebrew: true })),
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(clean))
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVT))
  } catch {}
  return clean
}

export function loadTableHomebrewMagic() {
  try {
    const raw = JSON.parse(localStorage.getItem(TABLE_HB_KEY) || '[]')
    if (Array.isArray(raw)) {
      return raw
        .filter((m) => m && typeof m.nombre === 'string' && m.nombre.trim())
        .map((m) => ({
          id: m.id || `mesa-m-${slug(m.nombre)}`,
          nombre: m.nombre.trim(),
          desc: String(m.desc || '').trim(),
          rasgos: Array.isArray(m.rasgos) ? m.rasgos.map((r) => String(r).trim()).filter(Boolean) : [],
          homebrew: true,
          tableShared: true,
        }))
    }
  } catch {}
  return []
}

export function saveTableHomebrewMagic(items) {
  const clean = (Array.isArray(items) ? items : [])
    .filter((m) => m && typeof m.nombre === 'string' && m.nombre.trim())
    .map((m) => ({
      id: m.id || `mesa-m-${slug(m.nombre)}`,
      nombre: m.nombre.trim(),
      desc: String(m.desc || '').trim(),
      rasgos: Array.isArray(m.rasgos) ? m.rasgos.map((r) => String(r).trim()).filter(Boolean) : [],
      homebrew: true,
      tableShared: true,
    }))
  try {
    localStorage.setItem(TABLE_HB_KEY, JSON.stringify(clean))
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVT))
  } catch {}
  return clean
}

export function mergeHomebrewMagic(localMagic = [], tableMagic = []) {
  const seen = new Set()
  const out = []
  for (const m of [...(localMagic || []), ...(tableMagic || [])]) {
    if (!m || !m.id || seen.has(m.id)) continue
    seen.add(m.id)
    out.push(m)
  }
  return out
}

export function onHomebrewChange(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(EVT, fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener(EVT, fn)
    window.removeEventListener('storage', fn)
  }
}

export function upsertMonster(m) {
  const data = loadHomebrew()
  const id = m.id || `hb-m-${slug(m.nombre)}-${Date.now().toString(36).slice(-4)}`
  const nv = m.nv === '*' ? '*' : Math.max(0, parseInt(m.nv, 10) || 0)
  const item = {
    id,
    nombre: String(m.nombre || '').trim(),
    ca: Math.max(1, parseInt(m.ca, 10) || 11),
    pg: Math.max(1, parseInt(m.pg, 10) || 1),
    al: ['L', 'N', 'C'].includes(m.al) ? m.al : 'C',
    nv,
    desc: String(m.desc || '').trim(),
    stats: String(m.stats || '').trim(),
    rasgos: (m.rasgos || []).map((r) => String(r).trim()).filter(Boolean),
    homebrew: true,
  }
  const idx = data.monsters.findIndex((x) => x.id === id)
  const monsters = idx >= 0 ? data.monsters.map((x, i) => (i === idx ? item : x)) : [item, ...data.monsters]
  saveHomebrew({ ...data, monsters })
  return item
}

export function deleteMonster(id) {
  const data = loadHomebrew()
  return saveHomebrew({ ...data, monsters: data.monsters.filter((x) => x.id !== id) })
}

export function upsertMagic(m) {
  const data = loadHomebrew()
  const id = m.id || `hb-i-${slug(m.nombre)}-${Date.now().toString(36).slice(-4)}`
  const item = {
    id,
    nombre: String(m.nombre || '').trim(),
    desc: String(m.desc || '').trim(),
    rasgos: (m.rasgos || []).map((r) => String(r).trim()).filter(Boolean),
    homebrew: true,
  }
  const idx = data.magic.findIndex((x) => x.id === id)
  const magic = idx >= 0 ? data.magic.map((x, i) => (i === idx ? item : x)) : [item, ...data.magic]
  saveHomebrew({ ...data, magic })
  return item
}

export function deleteMagic(id) {
  const data = loadHomebrew()
  return saveHomebrew({ ...data, magic: data.magic.filter((x) => x.id !== id) })
}

export function importHomebrewJson(text) {
  const parsed = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object') throw new Error('JSON inválido')
  const cur = loadHomebrew()
  const incomingM = Array.isArray(parsed.monsters) ? parsed.monsters : []
  const incomingI = Array.isArray(parsed.magic) ? parsed.magic : []
  const mapM = new Map(cur.monsters.map((x) => [x.id, x]))
  const mapI = new Map(cur.magic.map((x) => [x.id, x]))
  let added = 0
  for (const m of incomingM) {
    if (!m?.nombre) continue
    const id = m.id || `hb-m-${slug(m.nombre)}-${Math.random().toString(36).slice(2, 6)}`
    if (!mapM.has(id)) added++
    mapM.set(id, { ...m, id, rasgos: Array.isArray(m.rasgos) ? m.rasgos : [], homebrew: true })
  }
  for (const it of incomingI) {
    if (!it?.nombre) continue
    const id = it.id || `hb-i-${slug(it.nombre)}-${Math.random().toString(36).slice(2, 6)}`
    if (!mapI.has(id)) added++
    mapI.set(id, { ...it, id, rasgos: Array.isArray(it.rasgos) ? it.rasgos : [], homebrew: true })
  }
  saveHomebrew({ monsters: [...mapM.values()], magic: [...mapI.values()] })
  return { added, totalMonsters: mapM.size, totalMagic: mapI.size }
}

export function formatMonsterText(m) {
  return [
    `🐉 *${m.nombre}* (NV ${m.nv} · CA ${m.ca} · PG ${m.pg} · AL ${m.al})`,
    m.desc ? `_${m.desc}_` : '',
    m.stats || '',
    ...(m.rasgos || []).map((r) => `• ${r}`),
  ].filter(Boolean).join('\n')
}

export function formatMagicText(m) {
  return [
    `✨ *${m.nombre}*`,
    m.desc ? `_${m.desc}_` : '',
    ...(m.rasgos || []).map((r) => `• ${r}`),
  ].filter(Boolean).join('\n')
}
