import { fmtOro, idiomasBase, linajes, mod } from './data'
import { cs1TitulosNivel } from './cs1Data'
import { cs2TitulosNivel } from './cs2Data'
import { cs3TitulosNivel } from './cs3Data'
import { getAllClases, getSpells } from './supplements'
import { tituloDe as coreTituloDe } from './data'
import { parseOroToCopper } from './mesaToCreator'

const allClases = getAllClases()
const allSpells = getSpells({ cs1: true, cs3: true })

export function isTruthyFlag(raw) {
  if (raw === true || raw === 1) return true
  return /^(si|sí|true|1)$/i.test(String(raw ?? '').trim())
}

export function isTableLocked(partida) {
  return isTruthyFlag(partida?.bloqueada)
}

export function isCs1EnabledForTable(partida) {
  return isTruthyFlag(partida?.cs1)
}

export function isCs2EnabledForTable(partida) {
  return isTruthyFlag(partida?.cs2)
}

export function isCs3EnabledForTable(partida) {
  return isTruthyFlag(partida?.cs3)
}

export function arePlayerSubmissionsEnabled(partida) {
  return isTruthyFlag(partida?.envios_pj)
}

export function isHiddenCharacter(p) {
  return isTruthyFlag(p?.oculto)
}

export function isPendingCharacter(p) {
  return /^pendiente$/i.test(String(p?.estado || '').trim())
}

export function occupiedCharacters(personajes) {
  if (!Array.isArray(personajes)) return []
  return personajes.filter(
    (p) => !isHiddenCharacter(p) && !isPendingCharacter(p) && !isFallenCharacter(p) && !!String(p?.jugador || '').trim()
  )
}

export function canPlayerReserve({ tomado, mesaLlena, mesaBloqueada, isAdmin = false }) {
  if (isAdmin) return true
  return !tomado && !mesaLlena && !mesaBloqueada
}

export function buildLockPartidaPatch(partida, locked) {
  return {
    ...(partida || {}),
    bloqueada: locked ? 'si' : '',
  }
}

export function buildAssignCharacterPayload(personaje, nextPlayer) {
  return {
    ...(personaje || {}),
    jugador: String(nextPlayer || '').trim(),
  }
}

export function duplicateCharacterPayload(p) {
  const copy = { ...(p || {}) }
  delete copy.id
  copy.nombre = `${String(p?.nombre || 'Personaje').trim()} (copia)`
  copy.jugador = ''
  copy.estado = ''
  copy.oculto = ''
  return copy
}

export function tituloExt(claseId, al, nivel) {
  if (!claseId || !al) return ''
  const tabla = cs1TitulosNivel[claseId] || cs2TitulosNivel[claseId] || cs3TitulosNivel[claseId]
  if (tabla) {
    const col = al === 'Legal' ? 0 : al === 'Neutral' ? 1 : 2
    const idx = Math.min(4, Math.max(0, Math.floor((nivel - 1) / 2)))
    return tabla[idx]?.[col] || ''
  }
  return coreTituloDe(claseId, al, nivel)
}

export function appendItemToEquipo(equipoRaw, itemName) {
  const clean = String(itemName || '').trim()
  const cur = String(equipoRaw || '').trim()
  if (!clean) return cur
  return cur ? `${cur}, ${clean}` : clean
}

export function parsePxNumber(raw) {
  const m = String(raw ?? '').match(/\d+/)
  return m ? parseInt(m[0], 10) : 0
}

/**
 * Applies group XP and/or Gold (in mo) to selected characters.
 * If splitGold is true, divides goldMo (converted to copper) evenly across selected characters.
 * Returns array of { id, original, updated, pxBefore, pxAfter, oroBefore, oroAfter }.
 */
export function applyGroupRewards(personajes, selectedIds, { pxAdd = 0, goldMo = 0, splitGold = false } = {}) {
  const idSet = new Set(selectedIds || [])
  const targets = (personajes || []).filter((p) => idSet.has(p.id))
  if (!targets.length) return []

  const pxDelta = Math.max(0, Math.floor(Number(pxAdd) || 0))
  const totalCopper = Math.max(0, Math.round((Number(goldMo) || 0) * 100))
  const perCharCopper = splitGold ? Math.floor(totalCopper / targets.length) : totalCopper

  return targets.map((p) => {
    const pxBefore = parsePxNumber(p.px)
    const pxAfter = pxBefore + pxDelta
    const oroBefore = parseOroToCopper(p.oro)
    const oroAfter = oroBefore + perCharCopper
    const updated = {
      ...p,
      ...(pxDelta > 0 ? { px: String(pxAfter) } : {}),
      ...(perCharCopper > 0 ? { oro: fmtOro(oroAfter) } : {}),
    }
    return { id: p.id, original: p, updated, pxBefore, pxAfter, oroBefore, oroAfter }
  })
}

const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`)

/**
 * Converts a `.shadowdark.json` character exported from Creator.jsx into a Mesa row payload.
 */
export function creatorJsonToMesaRow(pj, { jugador = '', estado = '' } = {}) {
  if (!pj || typeof pj !== 'object' || !pj.stats) {
    throw new Error('El archivo no tiene el formato de personaje de Sombraoscura')
  }
  const lin = linajes.find((l) => l.id === pj.linaje)
  const cl = allClases.find((c) => c.id === pj.clase)
  const nivel = Math.max(0, Math.min(10, parseInt(pj.nivel, 10) || 1))
  const st = pj.stats
  const m = Object.fromEntries(['fue', 'des', 'con', 'int', 'sab', 'car'].map((k) => [k, mod(Number(st[k]) || 10)]))

  const fijosClase = pj.clase === 'caballero-san-ydris' ? ['Infernal'] : pj.clase === 'bruja' ? ['Infernal', 'Primordial', 'Silvano'] : []
  const idiomas = [...new Set([...(idiomasBase[pj.linaje] || []), ...fijosClase, ...(pj.idiomas || []).filter(Boolean)])]

  const conjuros = (pj.conjuros || [])
    .map((id) => allSpells.find((s) => s.id === id)?.nombre)
    .filter(Boolean)
  if (pj.clase === 'sacerdote' && !conjuros.includes('Expulsar No Muertos')) {
    conjuros.unshift('Expulsar No Muertos')
  }

  const rasgos = [
    lin && `${lin.rasgo[0]} (${lin.rasgo[1]})`,
    pj.patron && `Patrón: ${pj.patron}`,
    ...(pj.bendiciones || []).map((b) => `Bendición: ${b.texto}`),
    pj.familiar && `Familiar: ${pj.familiar}${pj.familiarNombre ? ` (${pj.familiarNombre})` : ''}`,
    ...(pj.talentos || []).map((t) => t.texto),
  ].filter(Boolean)

  const equipo = (pj.items || [])
    .map((it) => {
      if (it.k === 'kit') return 'Kit de incursor'
      if (it.k === 'custom') return `${it.nombre}${it.cant > 1 ? ` ×${it.cant}` : ''}`
      return `${it.id}${it.cant > 1 ? ` ×${it.cant}` : ''}`
    })
    .join(', ')

  return {
    nombre: String(pj.nombre || `${lin?.nombre || 'Aventurero'} ${cl?.nombre || ''}`).trim(),
    linaje: lin?.nombre || '',
    clase: nivel === 0 ? 'Nivel 0' : (cl?.nombre || ''),
    nivel: String(nivel),
    titulo: nivel === 0 ? 'Campesino' : tituloExt(pj.clase, pj.alineamiento, nivel),
    alineamiento: pj.alineamiento || '',
    deidad: pj.deidad || '',
    trasfondo: pj.trasfondo || '',
    idiomas: idiomas.join(', '),
    oro: pj.oro0 != null ? fmtOro(Math.max(0, Number(pj.oro0) || 0)) : '',
    px: '0',
    rasgo: rasgos.join(' · '),
    fue: `${st.fue ?? 10} / ${sgn(m.fue)}`,
    des: `${st.des ?? 10} / ${sgn(m.des)}`,
    con: `${st.con ?? 10} / ${sgn(m.con)}`,
    int: `${st.int ?? 10} / ${sgn(m.int)}`,
    sab: `${st.sab ?? 10} / ${sgn(m.sab)}`,
    car: `${st.car ?? 10} / ${sgn(m.car)}`,
    pg: String(pj.pg || 1),
    ca: String(10 + m.des),
    ataques: '',
    conjuros: conjuros.join(', '),
    equipo,
    historia: pj.notas || '',
    imagen: /^https?:\/\//i.test(pj.imagen || '') ? pj.imagen.trim() : (pj.clase || pj.linaje || 'guerrero'),
    jugador: String(jugador || '').trim(),
    estado: String(estado || '').trim(),
    oculto: '',
  }
}

export function buildTableBackup(partida, personajes) {
  return {
    version: 1,
    app: 'sombraoscura-mesa',
    exportedAt: new Date().toISOString(),
    partida: { ...(partida || {}) },
    personajes: (personajes || []).map((p) => {
      const copy = { ...p }
      delete copy.id
      return copy
    }),
  }
}

export function parseTableBackup(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.personajes)) {
    throw new Error('El archivo no es un backup válido de la mesa')
  }
  return {
    partida: parsed.partida && typeof parsed.partida === 'object' ? parsed.partida : null,
    personajes: parsed.personajes,
  }
}

export const MESA_PRESET_KEY = 'sombraoscura_mesa_preset_v1'

export function parseNivelInicio(partida) {
  const raw = String(partida?.nivel_inicio ?? '').trim()
  if (raw === '') return null
  const n = parseInt(raw, 10)
  if (Number.isNaN(n) || n < 0 || n > 10) return null
  return n
}

export function buildCreatorMesaPreset(partida) {
  return {
    titulo: String(partida?.titulo || 'Mesa actual').trim(),
    nivel: parseNivelInicio(partida),
    cs1: isCs1EnabledForTable(partida),
    cs2: isCs2EnabledForTable(partida),
    cs3: isCs3EnabledForTable(partida),
    envios_pj: arePlayerSubmissionsEnabled(partida),
    clasesPermitidas: parseAllowedClasses(partida),
  }
}

export function serializeTableMagicItems(items) {
  const clean = (Array.isArray(items) ? items : [])
    .filter((m) => m && typeof m.nombre === 'string' && m.nombre.trim())
    .map((m) => ({
      id: m.id,
      nombre: m.nombre.trim(),
      desc: String(m.desc || '').trim(),
      rasgos: Array.isArray(m.rasgos) ? m.rasgos.map((r) => String(r).trim()).filter(Boolean) : [],
    }))
  return clean.length ? JSON.stringify(clean) : ''
}

export function parseTableMagicItems(raw) {
  const str = String(raw || '').trim()
  if (!str) return []
  try {
    const parsed = JSON.parse(str)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((m) => m && typeof m.nombre === 'string' && m.nombre.trim())
      .map((m) => ({
        id: m.id || `mesa-${m.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        nombre: m.nombre.trim(),
        desc: String(m.desc || '').trim(),
        rasgos: Array.isArray(m.rasgos) ? m.rasgos.map((r) => String(r).trim()).filter(Boolean) : [],
        homebrew: true,
        tableShared: true,
      }))
  } catch {
    return []
  }
}

export function isFallenCharacter(p) {
  return /^ca[ií]do$/i.test(String(p?.estado || '').trim())
}

export function parseAllowedClasses(partida) {
  const raw = String(partida?.clases_permitidas || '').trim()
  if (!raw) return null // null = sin restricción (todas las clases disponibles)
  const validIds = new Set(allClases.map((c) => c.id))
  const list = raw
    .split(/\s*,\s*/)
    .map((s) => s.trim().toLowerCase())
    .filter((id) => validIds.has(id))
  return list.length ? [...new Set(list)] : null
}

export function serializeAllowedClasses(ids) {
  if (!Array.isArray(ids) || !ids.length) return ''
  return [...new Set(ids)].join(',')
}

export function parseTorchRemainingMs(partida, nowMs = Date.now()) {
  const raw = String(partida?.antorcha_fin || '').trim()
  if (!raw) return null // null = antorcha apagada / sin usar
  const endMs = /^\d+$/.test(raw) ? parseInt(raw, 10) : Date.parse(raw)
  if (Number.isNaN(endMs)) return null
  return Math.max(0, endMs - nowMs)
}

export function formatTorchCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function buildFallenCharacterPayload(p, causa = '', fecha = '') {
  const hoy = fecha || new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return {
    ...(p || {}),
    estado: 'caido',
    oculto: '',
    causa_muerte: String(causa || '').trim() || 'Cayó en la oscuridad',
    fecha_muerte: hoy,
  }
}

export function buildReviveCharacterPayload(p) {
  return {
    ...(p || {}),
    estado: '',
    causa_muerte: '',
    fecha_muerte: '',
  }
}
