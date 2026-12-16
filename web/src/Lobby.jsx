import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { printConTitulo, tituloPersonaje } from './printTitle'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { APPS_SCRIPT_CODE, CSV_PARTIDA, CSV_PLANTILLA, DEMO_PERSONAJES, LOBBY_CONFIG } from './lobbyConfig'
import PrintSheet from './PrintSheet'
import { buildIcs, buildInviteShort, buildInviteText, buildInviteUrl, estadoMesa } from './invitacion'
import { dadoVida as coreDadoVida, equipoBasico, fmtOro, linajes, mod as calcMod } from './data'
import { cs1DadoVida } from './cs1Data'
import { cs2DadoVida } from './cs2Data'
import { cs3DadoVida } from './cs3Data'
import { getAllArmaduras, getAllArmas, getAllClases, getMagicItems, getSpells, loadSupplements, saveSupplements } from './supplements'
import { loadHomebrew, loadTableHomebrewMagic, mergeHomebrewMagic, saveTableHomebrewMagic } from './homebrew'
import { getHapticPref, parseAttackEntry, rollAttack, rollD20, rollSpell, setHapticPref, vibrate } from './dice'
import { copperToOroObj, mesaRowToCreatorPj, parseOroToCopper } from './mesaToCreator'
import {
  MESA_PRESET_KEY,
  appendItemToEquipo,
  applyGroupRewards,
  arePlayerSubmissionsEnabled,
  buildAssignCharacterPayload,
  buildCreatorMesaPreset,
  buildFallenCharacterPayload,
  buildLockPartidaPatch,
  buildReviveCharacterPayload,
  buildTableBackup,
  creatorJsonToMesaRow,
  duplicateCharacterPayload,
  formatTorchCountdown,
  isCs1EnabledForTable,
  isCs2EnabledForTable,
  isCs3EnabledForTable,
  isFallenCharacter,
  isHiddenCharacter,
  isPendingCharacter,
  isTableLocked,
  occupiedCharacters,
  parseAllowedClasses,
  parseNivelInicio,
  parsePxNumber,
  parseTableBackup,
  parseTableMagicItems,
  parseTorchRemainingMs,
  serializeAllowedClasses,
  serializeTableMagicItems,
  tituloExt,
} from './lobbyAdmin'
import { ADMIN_KEY } from './adminSession'

const clases = getAllClases()
const armas = getAllArmas()
const armaduras = getAllArmaduras()
const spells = getSpells({ cs1: true, cs3: true })
const dadoVida = { ...coreDadoVida, ...cs1DadoVida, ...cs2DadoVida, ...cs3DadoVida }
import { IconBellOff, IconBook, IconCalendar, IconCamp, IconCheck, IconClose, IconClover, IconCoins, IconCopy, IconD20, IconEdit, IconLock, IconMessage, IconPrint, IconQuill, IconRefresh, IconScroll, IconShare, IconSword, IconTorch, IconTrash, IconUndo, IconVibrate } from './Icons'
import { characterSpellDeck } from './cardDeck'
import ItemCardsModal from './ItemCardsModal'

const BASE = import.meta.env.BASE_URL
const CFG_KEY = 'sombraoscura_lobby_cfg_v1'
const DEMO_KEY = 'sombraoscura_lobby_demo_v1'
const HP_KEY = 'sombraoscura_lobby_hp_v1'
const PLAY_KEY = 'sombraoscura_lobby_play_v1'
const IMGS = new Set(['guerrero', 'ladron', 'mago', 'sacerdote', 'caballero-san-ydris', 'brujo', 'bruja', 'enano', 'elfo', 'goblin', 'humano', 'mediano', 'semiorco'])
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const fmtMod = (n) => (n >= 0 ? `+${n}` : `${n}`)

function parseStat(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return { val: '', mod: '+0', num: 0 }
  // Formato "16 / +3" o "16 (+3)"
  const pair = s.match(/^(\d{1,2})\s*(?:\/|\()\s*([+-]?\d+)\s*\)?$/)
  if (pair) {
    const n = parseInt(pair[2], 10) || 0
    return { val: pair[1], mod: fmtMod(n), num: n }
  }
  // Número puro sin signo entre 5 y 20 -> es valor de característica (ej. "16")
  if (/^\d{1,2}$/.test(s) && parseInt(s, 10) >= 5) {
    const v = parseInt(s, 10)
    const m = calcMod(v)
    return { val: String(v), mod: fmtMod(m), num: m }
  }
  // Solo modificador (ej. "+3", "-1", "0", "3")
  const n = parseInt(s.replace(/\s+/g, ''), 10) || 0
  return { val: '', mod: fmtMod(n), num: n }
}

// Valor "tipico" (el mas bajo del rango) para un modificador, usado en la hoja impresa
// cuando la planilla solo trae el modificador y el casillero del valor quedaria en blanco.
const VAL_POR_MOD = { '-4': 3, '-3': 4, '-2': 6, '-1': 8, '0': 10, '1': 12, '2': 14, '3': 16, '4': 18 }
function statParaHoja(raw) {
  const { val, mod, num } = parseStat(raw)
  return [val || (String(raw ?? '').trim() ? String(VAL_POR_MOD[String(num)] ?? '') : ''), mod]
}

function fallbackImagen(p) {
  const cl = norm(p.clase)
  if (IMGS.has(cl)) return `${BASE}img/${cl}.webp`
  const ln = norm(p.linaje)
  if (IMGS.has(ln)) return `${BASE}img/${ln}.webp`
  return `${BASE}img/guerrero.webp`
}

function driveImg(raw, sz = 'w600') {
  const s = String(raw || '').trim()
  if (!/^https?:\/\//i.test(s)) return ''
  const gd = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([a-zA-Z0-9_-]+)/i)
  return gd ? `https://drive.google.com/thumbnail?id=${gd[1]}&sz=${sz}` : s
}

function resolverMjImagen(raw) {
  const url = driveImg(raw, 'w400')
  if (url) return url
  const k = norm(raw)
  if (IMGS.has(k)) return `${BASE}img/${k}.webp`
  return `${BASE}img/mago.webp`
}
function resolverImagen(p) {
  const url = driveImg(p.imagen, 'w600')
  if (url) return url
  const k = norm(p.imagen)
  if (IMGS.has(k)) return `${BASE}img/${k}.webp`
  return fallbackImagen(p)
}

const InviteShare = lazy(() => import('./InviteShare'))

function parsePartidaCSV(text) {
  const rows = parseCSV(text)
  if (!rows.length || !('campo' in rows[0] && 'valor' in rows[0])) return null
  const out = {}
  for (const r of rows) {
    const k = norm(r.campo).replace(/\s+/g, '_')
    if (k && r.valor) out[k] = r.valor
  }
  return Object.keys(out).length ? out : null
}

function parseCSV(text) {
  const rows = []
  let row = [], cur = '', inQ = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++ }
      else if (ch === '"') inQ = false
      else cur += ch
    } else if (ch === '"') inQ = true
    else if (ch === ',') { row.push(cur); cur = '' }
    else if (ch === '\r') continue
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = '' }
    else cur += ch
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  if (rows.length < 2) return []
  const headers = rows[0].map((h) => norm(h))
  return rows.slice(1).filter((r) => r[0] && r[0].trim()).map((r, idx) => {
    const p = { id: idx + 2 }
    headers.forEach((h, j) => { p[h] = (r[j] || '').trim() })
    return p
  })
}

function leerCfg() {
  const params = new URLSearchParams(window.location.search || window.location.hash.split('?')[1] || '')
  const apiParam = params.get('api')
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem(CFG_KEY)) || {} } catch { }
  return {
    sheetId: params.get('sheet') || (saved.sheetId ?? LOBBY_CONFIG.sheetId ?? ''),
    sheetUrl: saved.sheetUrl ?? LOBBY_CONFIG.sheetUrl ?? '',
    scriptUrl: apiParam || saved.scriptUrl || LOBBY_CONFIG.scriptUrl || '',
    partida: { ...LOBBY_CONFIG.partida, ...(saved.partida || {}) },
  }
}

function leerDemo() {
  try {
    const d = JSON.parse(localStorage.getItem(DEMO_KEY))
    if (Array.isArray(d) && d.length) return d
  } catch { }
  return DEMO_PERSONAJES
}

const ACCESOS = [
  ['/creador', 'Creador de personajes', 'Asistente nv. 1–10, equipo, conjuros y PDF', true],
  ['/clases', 'Clases', 'Guerrero, Ladrón, Mago y Sacerdote'],
  ['/linajes', 'Linajes', 'Enano, Elfo, Goblin, Humano, Mediano, Semiorco'],
  ['/conjuros', 'Conjuros', '85 conjuros por clase y círculo'],
  ['/equipo', 'Equipo', 'Armas, armaduras, escudos y kit'],
  ['/reglas', 'Reglas de juego', 'Guía de mesa, Incidentes y Juerga'],
  ['/bestiario', 'Bestiario', '232 criaturas y encuentro al azar'],
  ['/tesoros', 'Tesoros', 'Botín d100 (0–10+) y 97 objetos mágicos'],
  ['/mj', 'Generadores de MJ', '22 tablas de encuentros, PNJs, tabernas y rumores'],
]

export default function Lobby() {
  const navigate = useNavigate()
  const [cfg, setCfg] = useState(leerCfg)
  const [partidaSheet, setPartidaSheet] = useState(null)
  const [personajes, setPersonajes] = useState(leerDemo)
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [lastSync, setLastSync] = useState('')
  const [offlineAt, setOfflineAt] = useState('')
  const [err, setErr] = useState('')
  const [abierto, setAbierto] = useState(null)
  const [nombreJug, setNombreJug] = useState('')
  const [asignando, setAsignando] = useState(null)
  const [asigTxt, setAsigTxt] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [adminMsg, setAdminMsg] = useState('')
  const [verOcultos, setVerOcultos] = useState(false)
  const [repartoOpen, setRepartoOpen] = useState(false)
  const [hbModalOpen, setHbModalOpen] = useState(false)
  const [torchNow, setTorchNow] = useState(() => Date.now())
  const [liberando, setLiberando] = useState(null)
  const [confirmTxt, setConfirmTxt] = useState('')
  const [showSetup, setShowSetup] = useState(false)
  const [copiado, setCopiado] = useState('')
  const [soloDisp, setSoloDisp] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const [ficha, setFicha] = useState(null)
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem(ADMIN_KEY) || '')
  const [showLogin, setShowLogin] = useState(false)
  const [passInput, setPassInput] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [editPj, setEditPj] = useState(null) // null | {} (nuevo) | personaje existente
  const [savingAdmin, setSavingAdmin] = useState(false)
  const [hpMap, setHpMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HP_KEY)) || {} } catch { return {} }
  })
  const isAdmin = !!adminKey

  const modo = cfg.scriptUrl ? 'script' : cfg.sheetId ? 'sheet' : 'demo'
  const conectado = modo !== 'demo'

  const cargarSheet = useCallback(async (c, silent = false) => {
    if (!silent) setLoading(true)
    setErr('')
    try {
      if (c.scriptUrl) {
        const res = await fetch(c.scriptUrl)
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || 'Respuesta inválida del Sheet')
        setPersonajes(data.personajes || [])
        if (data.partida && Object.keys(data.partida).length) setPartidaSheet(data.partida)
        const nowStr = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
        setLastSync(nowStr)
        setOfflineAt('')
        try {
          localStorage.setItem('sombraoscura_lobby_cache_v1', JSON.stringify({
            personajes: data.personajes || [],
            partida: data.partida || null,
            savedAt: nowStr,
          }))
        } catch { }
      } else if (c.sheetId) {
        const [resP, resM] = await Promise.all([
          fetch(`https://docs.google.com/spreadsheets/d/${c.sheetId}/gviz/tq?tqx=out:csv`),
          fetch(`https://docs.google.com/spreadsheets/d/${c.sheetId}/gviz/tq?tqx=out:csv&sheet=Partida`).catch(() => null),
        ])
        const text = await resP.text()
        if (!resP.ok || /^\s*<!doctype|^\s*<html/i.test(text)) {
          throw new Error('El Google Sheet todavía es privado. Compartilo como «Cualquier persona con el enlace (Lector)» o conectá el Apps Script.')
        }
        const parsed = parseCSV(text)
        if (parsed.length) setPersonajes(parsed)
        let pObj = null
        if (resM && resM.ok) {
          const pText = await resM.text()
          if (!/^\s*<!doctype|^\s*<html/i.test(pText)) {
            pObj = parsePartidaCSV(pText)
            if (pObj) setPartidaSheet(pObj)
          }
        }
        const nowStr = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
        setLastSync(nowStr)
        setOfflineAt('')
        try {
          localStorage.setItem('sombraoscura_lobby_cache_v1', JSON.stringify({
            personajes: parsed,
            partida: pObj,
            savedAt: nowStr,
          }))
        } catch { }
      }
    } catch (e) {
      let usedCache = false
      try {
        const cached = JSON.parse(localStorage.getItem('sombraoscura_lobby_cache_v1') || 'null')
        if (cached?.personajes?.length) {
          setPersonajes(cached.personajes)
          if (cached.partida) setPartidaSheet(cached.partida)
          setOfflineAt(cached.savedAt || 'guardada')
          usedCache = true
        }
      } catch { }
      if (!silent && !usedCache) setErr(e.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (cfg.scriptUrl || cfg.sheetId) cargarSheet(cfg)
    else setPersonajes(leerDemo())
  }, [cfg.scriptUrl, cfg.sheetId, cargarSheet])

  useEffect(() => {
    if (!conectado) return
    const id = setInterval(() => {
      if (!document.hidden && abierto === null && liberando === null && !showSetup && !editPj) cargarSheet(cfg, true)
    }, 30000)
    return () => clearInterval(id)
  }, [conectado, cfg, abierto, liberando, showSetup, editPj, cargarSheet])

  const loginAdmin = async (e) => {
    e.preventDefault()
    if (!passInput.trim()) return
    setErr('')
    if (modo !== 'script') {
      sessionStorage.setItem(ADMIN_KEY, passInput.trim())
      setAdminKey(passInput.trim())
      setShowLogin(false)
      setPassInput('')
      return
    }
    setAuthBusy(true)
    try {
      const res = await fetch(cfg.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'login_admin', clave: passInput.trim() }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'Clave incorrecta')
      sessionStorage.setItem(ADMIN_KEY, passInput.trim())
      setAdminKey(passInput.trim())
      setShowLogin(false)
      setPassInput('')
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setAuthBusy(false)
    }
  }

  const logoutAdmin = () => {
    sessionStorage.removeItem(ADMIN_KEY)
    setAdminKey('')
    setShowSetup(false)
    setEditPj(null)
    setAsignando(null)
    setAsigTxt('')
    setAdminMsg('')
  }

  const flashAdmin = (msg) => {
    setAdminMsg(msg)
    setTimeout(() => setAdminMsg((cur) => (cur === msg ? '' : cur)), 4000)
  }

  const toggleBloqueoMesa = async () => {
    const nextLocked = !isTableLocked(partida)
    const patch = buildLockPartidaPatch(partida, nextLocked)
    await guardarPartidaRemote(patch, cfg.scriptUrl)
    flashAdmin(nextLocked ? '🔒 Inscripciones cerradas para jugadores' : '🔓 Inscripciones abiertas nuevamente')
  }

  const asignarJugadorAdmin = async (p, nuevoJugador) => {
    const payload = buildAssignCharacterPayload(p, nuevoJugador)
    setErr('')
    if (modo !== 'script') {
      const next = personajes.map((x) => (x.id === p.id ? payload : x))
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      setAsignando(null)
      setAsigTxt('')
      flashAdmin(payload.jugador ? `✓ ${p.nombre} asignado a ${payload.jugador}` : `✓ ${p.nombre} quedó disponible`)
      return
    }
    setBusyId(p.id)
    try {
      const res = await fetch(cfg.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'guardar_personaje', clave: adminKey, id: p.id, personaje: payload }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo asignar el jugador')
      setAsignando(null)
      setAsigTxt('')
      await cargarSheet(cfg)
      flashAdmin(payload.jugador ? `✓ ${p.nombre} asignado a ${payload.jugador}` : `✓ ${p.nombre} quedó disponible`)
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusyId(null)
    }
  }

  const liberarTodosAdmin = async () => {
    const ocupados = occupiedCharacters(personajes)
    if (!ocupados.length) return
    const nombres = ocupados.map((p) => `${p.nombre} (${p.jugador})`).join(', ')
    if (!confirm(`¿Liberar TODOS los personajes reservados (${ocupados.length})?\n\n${nombres}`)) return
    setErr('')
    if (modo !== 'script') {
      const next = personajes.map((x) => ({ ...x, jugador: '' }))
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      flashAdmin(`🧹 Se liberaron ${ocupados.length} personajes`)
      return
    }
    setBulkBusy(true)
    try {
      for (const p of ocupados) {
        const res = await fetch(cfg.scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'liberar', id: p.id }),
        })
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || `Error liberando a ${p.nombre}`)
      }
      await cargarSheet(cfg)
      flashAdmin(`🧹 Se liberaron ${ocupados.length} personajes`)
    } catch (ex) {
      setErr(ex.message)
      await cargarSheet(cfg)
    } finally {
      setBulkBusy(false)
    }
  }

  const toggleOcultarPj = async (p) => {
    const nextHidden = !isHiddenCharacter(p)
    const payload = { ...p, oculto: nextHidden ? 'si' : '' }
    await guardarPersonajeRemote(payload, { silentClose: true })
    flashAdmin(nextHidden ? `👁 ${p.nombre} archivado (oculto para jugadores)` : `👁 ${p.nombre} visible nuevamente`)
  }

  const duplicarPj = (p) => {
    setEditPj(duplicateCharacterPayload(p))
  }

  const aprobarPendiente = async (p) => {
    const payload = { ...p, estado: '', oculto: '' }
    await guardarPersonajeRemote(payload, { silentClose: true })
    flashAdmin(`✓ ${p.nombre} aprobado y publicado en la mesa`)
  }

  const aplicarRepartoGrupal = async (changes) => {
    if (!changes.length) return
    setErr('')
    if (modo !== 'script') {
      const byId = new Map(changes.map((c) => [c.id, c.updated]))
      const next = personajes.map((x) => byId.get(x.id) || x)
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      setRepartoOpen(false)
      flashAdmin(`🏆 Recompensas aplicadas a ${changes.length} personajes`)
      return
    }
    setBulkBusy(true)
    try {
      for (const ch of changes) {
        const res = await fetch(cfg.scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'guardar_personaje', clave: adminKey, id: ch.id, personaje: ch.updated }),
        })
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || `Error actualizando a ${ch.updated.nombre}`)
      }
      setRepartoOpen(false)
      await cargarSheet(cfg)
      flashAdmin(`🏆 Recompensas guardadas en Google Sheet para ${changes.length} personajes`)
    } catch (ex) {
      setErr(ex.message)
      await cargarSheet(cfg)
    } finally {
      setBulkBusy(false)
    }
  }

  const importarPjJson = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        const row = creatorJsonToMesaRow(parsed)
        setEditPj(row)
        flashAdmin(`📥 "${row.nombre}" cargado desde JSON — revisá y tocá Guardar`)
      } catch (ex) {
        setErr(ex.message || 'El archivo JSON no es un personaje válido')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const exportarBackupMesa = () => {
    const payload = buildTableBackup(partida, personajes)
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    const slug = (partida.titulo || 'mesa').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    a.download = `${slug}-backup.json`
    a.click()
    URL.revokeObjectURL(a.href)
    flashAdmin(`💾 Backup exportado (${personajes.length} personajes)`)
  }

  const restaurarBackupMesa = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const bk = parseTableBackup(reader.result)
        if (!confirm(`¿Restaurar backup con ${bk.personajes.length} personajes${bk.partida?.titulo ? ` («${bk.partida.titulo}»)` : ''}? En Google Sheet se actualizará Partida y se agregarán los personajes del backup.`)) return
        if (modo !== 'script') {
          if (bk.partida) guardarCfg({ ...cfg, partida: { ...cfg.partida, ...bk.partida } })
          const restored = bk.personajes.map((p, i) => ({ ...p, id: Date.now() + i }))
          setPersonajes(restored)
          localStorage.setItem(DEMO_KEY, JSON.stringify(restored))
          flashAdmin(`♻ Backup restaurado (${restored.length} personajes)`)
          return
        }
        setBulkBusy(true)
        if (bk.partida) {
          await guardarPartidaRemote({ ...partida, ...bk.partida }, cfg.scriptUrl)
        }
        for (const pjRow of bk.personajes) {
          const res = await fetch(cfg.scriptUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'guardar_personaje', clave: adminKey, id: null, personaje: pjRow }),
          })
          const data = await res.json()
          if (!data.ok) throw new Error(data.error || `Error restaurando ${pjRow.nombre}`)
        }
        await cargarSheet(cfg)
        flashAdmin(`♻ Backup restaurado en Google Sheet (${bk.personajes.length} personajes)`)
      } catch (ex) {
        setErr(ex.message || 'No se pudo leer el backup')
      } finally {
        setBulkBusy(false)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const guardarDesdeFicha = async (pjOriginal, patch) => {
    const updated = { ...pjOriginal, ...patch }
    await guardarPersonajeRemote(updated, { silentClose: true })
    setFicha(updated)
    flashAdmin(`💾 Cambios de ${updated.nombre} guardados en el Sheet`)
  }

  const guardarPartidaRemote = async (nuevaPartida, nuevaUrl) => {
    setErr('')
    const nextCfg = { ...cfg, scriptUrl: nuevaUrl, partida: nuevaPartida }
    guardarCfg(nextCfg)
    if (!nuevaUrl) {
      setShowSetup(false)
      return
    }
    setSavingAdmin(true)
    try {
      const res = await fetch(nuevaUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'guardar_partida', clave: adminKey, partida: nuevaPartida }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo guardar la partida')
      setShowSetup(false)
      await cargarSheet(nextCfg)
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setSavingAdmin(false)
    }
  }

  const guardarPersonajeRemote = async (pjForm, { silentClose = false } = {}) => {
    setErr('')
    if (modo !== 'script') {
      const next = pjForm.id
        ? personajes.map((x) => (x.id === pjForm.id ? pjForm : x))
        : [...personajes, { ...pjForm, id: Date.now() }]
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      if (!silentClose) setEditPj(null)
      return
    }
    setSavingAdmin(true)
    try {
      const res = await fetch(cfg.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'guardar_personaje', clave: adminKey, id: pjForm.id || null, personaje: pjForm }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo guardar el personaje')
      if (!silentClose) setEditPj(null)
      await cargarSheet(cfg)
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setSavingAdmin(false)
    }
  }

  const borrarPersonajeRemote = async (p) => {
    if (!confirm(`¿Eliminar permanentemente a "${p.nombre}" de la mesa?`)) return
    setErr('')
    if (modo !== 'script') {
      const next = personajes.filter((x) => x.id !== p.id)
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      return
    }
    setBusyId(p.id)
    try {
      const res = await fetch(cfg.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'borrar_personaje', clave: adminKey, id: p.id }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo borrar')
      await cargarSheet(cfg)
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusyId(null)
    }
  }

  const guardarCfg = (next) => {
    setCfg(next)
    localStorage.setItem(CFG_KEY, JSON.stringify(next))
  }

  const reservar = async (p) => {
    if (!isAdmin && mesaBloqueada) {
      setErr('Las inscripciones están cerradas por el MJ.')
      return
    }
    const jug = nombreJug.trim()
    if (!jug) return
    setErr('')
    if (modo !== 'script') {
      const next = personajes.map((x) => (x.id === p.id ? { ...x, jugador: jug } : x))
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      setAbierto(null)
      setNombreJug('')
      return
    }
    setBusyId(p.id)
    try {
      const res = await fetch(cfg.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'reservar', id: p.id, jugador: jug }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo reservar')
      setAbierto(null)
      setNombreJug('')
      await cargarSheet(cfg)
    } catch (e) {
      setErr(e.message)
      await cargarSheet(cfg)
    } finally {
      setBusyId(null)
    }
  }

  const liberar = async (p, claveMj, forceAdmin = false) => {
    if (!forceAdmin) {
      const inp = confirmTxt.trim()
      const okJug = norm(inp) === norm(p.jugador)
      const okMj = !!claveMj && inp === String(claveMj).trim()
      if (!okJug && !okMj) {
        setErr(`Para liberar a ${p.nombre}, escribí exactamente "${p.jugador}"${claveMj ? ' o la clave del MJ' : ''}.`)
        return
      }
    }
    setErr('')
    if (modo !== 'script') {
      const next = personajes.map((x) => (x.id === p.id ? { ...x, jugador: '' } : x))
      setPersonajes(next)
      localStorage.setItem(DEMO_KEY, JSON.stringify(next))
      setLiberando(null)
      setConfirmTxt('')
      return
    }
    setBusyId(p.id)
    try {
      const res = await fetch(cfg.scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'liberar', id: p.id }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo liberar')
      setLiberando(null)
      setConfirmTxt('')
      await cargarSheet(cfg)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusyId(null)
    }
  }

  const copiar = (id, texto) => {
    navigator.clipboard?.writeText(texto)
    setCopiado(id)
    setTimeout(() => setCopiado(''), 2000)
  }

  const pendientes = personajes.filter(isPendingCharacter)
  const caidos = personajes.filter((p) => !isPendingCharacter(p) && isFallenCharacter(p))
  const ocultos = personajes.filter((p) => !isPendingCharacter(p) && !isFallenCharacter(p) && isHiddenCharacter(p))
  const activos = personajes.filter((p) => !isPendingCharacter(p) && !isFallenCharacter(p) && !isHiddenCharacter(p))
  const confirmados = occupiedCharacters(personajes)
  const tomados = confirmados.length
  const disponibles = activos.length - tomados
  const visiblesBase = personajes.filter((p) => !isPendingCharacter(p) && !isFallenCharacter(p) && (!isHiddenCharacter(p) || (isAdmin && verOcultos)))
  const lista = soloDisp ? visiblesBase.filter((p) => !String(p.jugador || '').trim()) : visiblesBase
  const partida = { ...cfg.partida, ...(partidaSheet || {}) }
  const mesaBloqueada = isTableLocked(partida)
  const mesaCs1 = isCs1EnabledForTable(partida)
  const mesaCs2 = isCs2EnabledForTable(partida)
  const mesaCs3 = isCs3EnabledForTable(partida)
  const enviosHabilitados = arePlayerSubmissionsEnabled(partida)
  const nivelInicio = parseNivelInicio(partida)
  const tableMagic = parseTableMagicItems(partida.homebrew_magicos)
  const torchMs = parseTorchRemainingMs(partida, torchNow)
  const cupoMax = parseInt(partida.cupo, 10) || 0

  useEffect(() => {
    if (!partida.antorcha_fin) return
    setTorchNow(Date.now())
    const id = setInterval(() => setTorchNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [partida.antorcha_fin])

  const encenderAntorchaMesa = async () => {
    const fin = String(Date.now() + 60 * 60 * 1000)
    await guardarPartidaRemote({ ...partida, antorcha_fin: fin }, cfg.scriptUrl)
    setTorchNow(Date.now())
    flashAdmin('🔥 Antorcha de mesa encendida (1 hora real sincronizada)')
  }

  const apagarAntorchaMesa = async () => {
    await guardarPartidaRemote({ ...partida, antorcha_fin: '' }, cfg.scriptUrl)
    flashAdmin('🧯 Antorcha de mesa apagada')
  }

  const marcarCaido = async (p) => {
    const causa = prompt(`¿Cómo cayó "${p.nombre}" en la oscuridad? (opcional)`, 'Cayó en la oscuridad')
    if (causa === null) return
    await guardarPersonajeRemote(buildFallenCharacterPayload(p, causa), { silentClose: true })
    flashAdmin(`💀 ${p.nombre} pasó al Salón de los Caídos`)
  }

  const revivirCaido = async (p) => {
    await guardarPersonajeRemote(buildReviveCharacterPayload(p), { silentClose: true })
    flashAdmin(`✨ ${p.nombre} regresó a la lista de personajes vivos`)
  }

  useEffect(() => {
    const cur = loadSupplements()
    if ((mesaCs1 && !cur.cs1) || (mesaCs2 && !cur.cs2) || (mesaCs3 && !cur.cs3)) {
      saveSupplements({
        ...cur,
        ...(mesaCs1 ? { cs1: true } : {}),
        ...(mesaCs2 ? { cs2: true } : {}),
        ...(mesaCs3 ? { cs3: true } : {}),
      })
    }
  }, [mesaCs1, mesaCs2, mesaCs3])

  useEffect(() => {
    saveTableHomebrewMagic(tableMagic)
  }, [partida.homebrew_magicos])

  const crearPjParaMesa = () => {
    try {
      sessionStorage.setItem(MESA_PRESET_KEY, JSON.stringify(buildCreatorMesaPreset(partida)))
    } catch { }
    const cur = loadSupplements()
    if ((mesaCs1 && !cur.cs1) || (mesaCs2 && !cur.cs2) || (mesaCs3 && !cur.cs3)) {
      saveSupplements({
        ...cur,
        ...(mesaCs1 ? { cs1: true } : {}),
        ...(mesaCs2 ? { cs2: true } : {}),
        ...(mesaCs3 ? { cs3: true } : {}),
      })
    }
    navigate('/creador')
  }

  const publicarHomebrewMesa = async (selectedItems) => {
    const serialized = serializeTableMagicItems(selectedItems)
    await guardarPartidaRemote({ ...partida, homebrew_magicos: serialized }, cfg.scriptUrl)
    setHbModalOpen(false)
    flashAdmin(selectedItems.length ? `✨ ${selectedItems.length} objeto(s) mágico(s) publicados en la mesa` : '✨ Objetos mágicos propios quitados de la mesa')
  }
  const mesaLlena = cupoMax > 0 ? tomados >= cupoMax : disponibles === 0
  const lugaresLibres = cupoMax > 0 ? Math.max(0, cupoMax - tomados) : disponibles
  const totalSlots = cupoMax > 0 ? Math.max(cupoMax, tomados) : Math.max(4, tomados)
  const slotsGrupo = Array.from({ length: totalSlots }, (_, i) => confirmados[i] || null)
  const portadaUrl = driveImg(partida.portada, 'w1400')
  const mjImgUrl = resolverMjImagen(partida.mj_imagen)
  const fmtFecha = (raw) => {
    const s = String(raw || '').trim()
    if (!s) return ''
    if (/^\d{5}(?:\.\d+)?$/.test(s)) {
      const serial = parseFloat(s)
      if (serial >= 30000 && serial <= 70000) {
        const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000))
        if (!Number.isNaN(dt.getTime())) {
          const hasTime = dt.getUTCHours() !== 0 || dt.getUTCMinutes() !== 0
          return dt.toLocaleString('es-AR', hasTime
            ? { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
            : { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
        }
      }
    }
    if (/GMT|^\d{4}-\d{2}-\d{2}T/i.test(s)) {
      const dt = new Date(s)
      if (!Number.isNaN(dt.getTime())) {
        const hasTime = dt.getHours() !== 0 || dt.getMinutes() !== 0
        return dt.toLocaleString('es-AR', hasTime
          ? { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
          : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      }
    }
    return s
  }
  const fechaFmt = fmtFecha(partida.fecha)

  const setHp = (p, val) => {
    const max = parseInt(p.pg, 10) || 1
    const nextVal = Math.max(0, Math.min(max + 10, val))
    const next = { ...hpMap, [p.nombre]: nextVal }
    setHpMap(next)
    localStorage.setItem(HP_KEY, JSON.stringify(next))
  }

  const copiarResumen = () => {
    const cupoTxt = cupoMax > 0 ? ` · Cupo ${tomados}/${cupoMax}` : ''
    const lines = [
      `⚔ **${partida.titulo}** (${fechaFmt}${cupoTxt}) — MJ: ${partida.mj}`,
      ...personajes.map((p) => {
        const j = String(p.jugador || '').trim()
        return j
          ? `🔴 **${p.nombre}** (${p.linaje} ${p.clase}) — Jugador: **${j}**`
          : `🟢 **${p.nombre}** (${p.linaje} ${p.clase}) — *Disponible*`
      }),
    ]
    copiar('discord', lines.join('\n'))
  }

  const mesaUrl = (() => {
    try {
      const u = new URL(window.location.href)
      if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
        return 'https://akkarinrothen.github.io/sombraoscura-esp/'
      }
      return `${u.origin}${u.pathname}`
    } catch {
      return 'https://akkarinrothen.github.io/sombraoscura-esp/'
    }
  })()

  const estado = estadoMesa({ bloqueada: mesaBloqueada, cupoMax, tomados, disponibles, personajes: personajes.length })
  const inviteUrl = buildInviteUrl(mesaUrl, partida)
  const textoInvitacion = (withUrl = true) => buildInviteText({ partida, fechaFmt, estado, url: inviteUrl, withUrl })
  const textoCorto = buildInviteShort({ partida, fechaFmt, estado, url: inviteUrl })

  const copiarInvitacion = () => copiar('invitar', textoInvitacion())
  const waHref = `https://wa.me/?text=${encodeURIComponent(textoInvitacion())}`
  const puedeCompartir = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const compartirInvitacion = async () => {
    try {
      await navigator.share({ title: partida.titulo, text: textoInvitacion(false), url: inviteUrl })
    } catch (e) {
      // AbortError = la persona cerró el selector; no es un error.
      if (e?.name !== 'AbortError') copiarInvitacion()
    }
  }

  const icsContenido = buildIcs({ partida, url: inviteUrl })
  const descargarIcs = () => {
    if (!icsContenido) return
    const blob = new Blob([icsContenido], { type: 'text/calendar;charset=utf-8' })
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = `${norm(partida.titulo).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mesa'}.ics`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  // Enlace directo (#/unirse): al terminar de cargar, lleva a la selección de personaje.
  const unirse = useLocation().pathname === '/unirse'
  const unirseHecho = useRef(false)
  const gridRef = useRef(null)
  useEffect(() => {
    if (!unirse || unirseHecho.current || loading || !personajes.length || (conectado && !lastSync && !offlineAt)) return
    unirseHecho.current = true
    if (estado.tone === 'open') setSoloDisp(true)
    requestAnimationFrame(() => {
      const el = gridRef.current
      if (!el) return
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      el.focus({ preventScroll: true })
    })
  }, [unirse, loading, personajes.length, estado.tone, conectado, lastSync, offlineAt])

  useEffect(() => {
    document.body.classList.toggle('modal-open', !!ficha)
    if (!ficha) return
    const onKey = (e) => { if (e.key === 'Escape') setFicha(null) }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', onKey)
    }
  }, [ficha])

  return (
    <div className={`lobby${ficha ? ' has-modal' : ''}`}>
      <section
        className={`lobby-hero${portadaUrl ? ' has-cover' : ''}`}
        style={portadaUrl ? { '--cover': `url("${portadaUrl}")` } : undefined}
      >
        <span className="lobby-kicker">{partida.subtitulo}</span>
        <h1>{partida.titulo}</h1>
        <p className="lobby-desc">{partida.descripcion}</p>
        <div className="lobby-meta">
          <span className="meta-pill"><IconSword size={14} /> MJ: <b>{partida.mj}</b></span>
          <span className="meta-pill"><IconCalendar size={14} /> {fechaFmt}</span>
          <span className={`meta-pill ${!mesaLlena && !mesaBloqueada ? 'ok' : 'full'}`}>
            {mesaBloqueada
              ? <><IconLock size={14} /> Inscripciones cerradas ({tomados}{cupoMax > 0 ? `/${cupoMax}` : ''})</>
              : cupoMax > 0
                ? (mesaLlena
                  ? <><IconLock size={14} /> Mesa completa ({tomados}/{cupoMax})</>
                  : <><IconTorch size={14} /> Cupo: {tomados}/{cupoMax} jugadores ({lugaresLibres} {lugaresLibres === 1 ? 'lugar libre' : 'lugares libres'})</>)
                : <><IconTorch size={14} /> {disponibles} de {personajes.length} disponibles</>}
          </span>
          {mesaCs1 && <span className="meta-pill" style={{ borderColor: '#b76ee8', color: '#e6beff' }}>✦ Cursed Scroll 1 habilitado</span>}
          {mesaCs2 && <span className="meta-pill" style={{ borderColor: '#e66b5b', color: '#ffb8ad' }}>🏜 Cursed Scroll 2 habilitado</span>}
          {mesaCs3 && <span className="meta-pill" style={{ borderColor: '#6cc2f5', color: '#b8e4ff' }}>❄ Cursed Scroll 3 habilitado</span>}
          {torchMs !== null && (
            <span className={`meta-pill torch-pill${torchMs === 0 ? ' out' : torchMs < 10 * 60 * 1000 ? ' low' : ''}`} role="timer">
              {torchMs === 0 ? '💀 ¡Antorcha de mesa apagada!' : `🔥 Antorcha de mesa: ${formatTorchCountdown(torchMs)}`}
            </span>
          )}
          {!conectado && <span className="meta-pill demo">Modo vista previa (sin Sheet conectado)</span>}
        </div>
        <div className="lobby-actions">
          {partida.link && /^https?:\/\//i.test(partida.link) && (
            <a className="btn sm" href={partida.link} target="_blank" rel="noreferrer">
              <IconD20 size={15} /> {partida.link_texto || 'Unirse a la partida'} ↗
            </a>
          )}
          <button type="button" className="btn ghost sm" onClick={crearPjParaMesa} title="Abrir el Creador preconfigurado con el nivel y suplementos de esta mesa">
            <IconQuill size={15} /> Crear PJ para esta mesa{nivelInicio != null ? ` (Nv. ${nivelInicio})` : ''}
          </button>
          {puedeCompartir && (
            <button type="button" className="btn ghost sm" onClick={compartirInvitacion} title="Abrir el menú de compartir de tu dispositivo">
              <IconShare size={15} /> Compartir
            </button>
          )}
          <button type="button" className="btn ghost sm" onClick={copiarInvitacion} title="Copia el texto de invitación con enlace listo para pegar en WhatsApp">
            {copiado === 'invitar' ? <><IconCheck size={15} /> Invitación copiada</> : <><IconShare size={15} /> Copiar invitación</>}
          </button>
          <a className="btn ghost sm" href={waHref} target="_blank" rel="noreferrer" title="Abrir WhatsApp con la invitación lista para enviar">
            <IconMessage size={15} /> WhatsApp ↗
          </a>
          <button type="button" className="btn ghost sm" onClick={() => setShowQr(true)} title="QR y mensaje corto para Discord o Telegram">
            <IconShare size={15} /> QR / corto
          </button>
          {icsContenido && (
            <button type="button" className="btn ghost sm" onClick={descargarIcs} title="Descargar la fecha de la partida para tu calendario (.ics)">
              <IconCalendar size={15} /> Agregar al calendario
            </button>
          )}
          {conectado && (
            <button type="button" className="btn ghost sm" onClick={() => cargarSheet(cfg)} disabled={loading}>
              <IconRefresh size={15} /> {loading ? 'Actualizando…' : 'Actualizar mesa'}
            </button>
          )}
        </div>
        <p className="lobby-legend">
          <span className="dot ok" /> Verde = disponible · <span className="dot taken" /> Rojo = ya elegido (no disponible) · Tocá un personaje para ver su ficha completa
        </p>
      </section>

      {unirse && !loading && personajes.length > 0 && (!conectado || lastSync || offlineAt) && (
        <div className={`join-banner ${estado.tone}`} role="status">
          {estado.tone === 'closed' && <><b>🔒 Las inscripciones están cerradas.</b> Podés mirar el grupo y las fichas, pero por ahora no se puede reservar.</>}
          {estado.tone === 'full' && <><b>🔒 La mesa ya está completa ({tomados}{cupoMax > 0 ? `/${cupoMax}` : ''}).</b> Pedile al MJ que te anote como suplente.</>}
          {estado.tone === 'open' && <><b>🕯 ¡Hay lugar en la mesa!</b> {estado.long}. Elegí un personaje verde y tocá «Reservar».</>}
          {lastSync && <small> Actualizado {lastSync}.</small>}
        </div>
      )}
      {showQr && (
        <Suspense fallback={null}>
          <InviteShare url={inviteUrl} textoCorto={textoCorto} cerrar={() => setShowQr(false)} />
        </Suspense>
      )}

      {err && <div className="lobby-err">{err}</div>}
      {partida.anuncio && (
        <div className="lobby-announcement" role="note">
          <b>📢 Aviso del MJ:</b> {partida.anuncio}
        </div>
      )}
      {offlineAt && (
        <div className="offline-banner">
          📡 Sin conexión — mostrando última copia guardada ({offlineAt}). Las reservas y cambios requieren internet.
        </div>
      )}

      {showLogin && !isAdmin && (
        <form className="panel admin-login" onSubmit={loginAdmin}>
          <div className="row">
            <b>🔒 Acceso Maestro de Juego (Admin):</b>
            <input
              autoFocus
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Ingresá tu clave de MJ…"
              aria-label="Clave de Maestro de Juego"
            />
            <button type="submit" className="btn sm" disabled={!passInput.trim() || authBusy}>
              {authBusy ? 'Verificando…' : 'Entrar'}
            </button>
            <button type="button" className="btn ghost sm" onClick={() => { setShowLogin(false); setPassInput(''); setErr('') }}>✕</button>
          </div>
        </form>
      )}

      {isAdmin && (
        <div className="admin-bar">
          <span className="mstatus mj">🔓 MODO ADMIN (MJ)</span>
          <div className="row">
            <button type="button" className="btn sm" onClick={() => setShowSetup((v) => !v)}>✏ Editar partida</button>
            <button type="button" className="btn sm" onClick={() => setEditPj({ nombre: '', linaje: 'Humano', clase: 'Guerrero', nivel: '1', trasfondo: '', rasgo: '', fue: '+0', des: '+0', con: '+0', int: '+0', sab: '+0', car: '+0', pg: '6', ca: '12', ataques: '', conjuros: '', equipo: '', historia: '', imagen: '', jugador: '' })}>➕ Nuevo personaje</button>
            <button
              type="button"
              className={`btn ghost sm${mesaBloqueada ? ' sel' : ''}`}
              disabled={savingAdmin}
              onClick={toggleBloqueoMesa}
              title={mesaBloqueada ? 'Volver a abrir las reservas para jugadores' : 'Bloquear el botón Reservar para jugadores (el MJ sigue pudiendo asignar)'}
            >
              {mesaBloqueada ? '🔓 Abrir inscripciones' : '🔒 Bloquear mesa'}
            </button>
            <button
              type="button"
              className="btn ghost sm"
              disabled={tomados === 0 || bulkBusy}
              onClick={liberarTodosAdmin}
              title="Vaciar todas las reservas actuales para iniciar una nueva mesa"
            >
              {bulkBusy ? 'Liberando…' : `🧹 Liberar todos${tomados > 0 ? ` (${tomados})` : ''}`}
            </button>
            <button
              type="button"
              className="btn ghost sm"
              disabled={activos.length === 0 || bulkBusy}
              onClick={() => setRepartoOpen(true)}
              title="Repartir PX y/o oro a varios personajes del grupo en un paso"
            >
              🏆 Repartir PX / Oro
            </button>
            <button
              type="button"
              className={`btn ghost sm${torchMs !== null && torchMs > 0 ? ' sel' : ''}`}
              disabled={savingAdmin}
              onClick={encenderAntorchaMesa}
              title="Encender o reiniciar la antorcha oficial de 1 hora sincronizada para toda la mesa"
            >
              🔥 {torchMs !== null && torchMs > 0 ? 'Reiniciar antorcha (1h)' : 'Antorcha 1h'}
            </button>
            {torchMs !== null && (
              <button type="button" className="btn ghost sm" disabled={savingAdmin} onClick={apagarAntorchaMesa} title="Apagar el contador de antorcha de la mesa">
                🧯 Apagar
              </button>
            )}
            <button
              type="button"
              className={`btn ghost sm${tableMagic.length ? ' sel' : ''}`}
              onClick={() => setHbModalOpen(true)}
              title="Publicar objetos mágicos de tu estudio Homebrew para los jugadores de esta mesa"
            >
              ✨ Homebrew Mesa{tableMagic.length ? ` (${tableMagic.length})` : ''}
            </button>
            <label className="btn ghost sm file-btn" title="Importar un personaje exportado (.shadowdark.json) desde el Creador">
              📥 Importar PJ
              <input type="file" accept=".json,application/json" onChange={importarPjJson} hidden />
            </label>
            {ocultos.length > 0 && (
              <button
                type="button"
                className={`btn ghost sm${verOcultos ? ' sel' : ''}`}
                onClick={() => setVerOcultos((v) => !v)}
                title="Mostrar u ocultar personajes archivados"
              >
                👁 Ocultos ({ocultos.length})
              </button>
            )}
            <button type="button" className="btn ghost sm" onClick={exportarBackupMesa} title="Descargar copia de seguridad completa de Partida + Personajes en JSON">
              💾 Backup
            </button>
            <label className="btn ghost sm file-btn" title="Restaurar una copia de seguridad JSON de la mesa">
              ♻ Restaurar
              <input type="file" accept=".json,application/json" onChange={restaurarBackupMesa} hidden />
            </label>
            {cfg.sheetUrl && <a className="btn ghost sm" href={cfg.sheetUrl} target="_blank" rel="noreferrer">📊 Abrir Sheet ↗</a>}
            <button type="button" className="btn ghost sm" onClick={() => copiar('gs', APPS_SCRIPT_CODE)}>
              {copiado === 'gs' ? '✓ Apps Script copiado' : '📋 Apps Script'}
            </button>
            <button type="button" className="btn ghost sm" onClick={logoutAdmin}>Salir MJ</button>
          </div>
          {adminMsg && <span className="hint" role="status" style={{ width: '100%', color: '#8ee6ae' }}>{adminMsg}</span>}
        </div>
      )}

      {isAdmin && showSetup && (
        <SetupMJ
          cfg={{ ...cfg, partida }}
          guardarPartida={guardarPartidaRemote}
          saving={savingAdmin}
          copiar={copiar}
          copiado={copiado}
          cerrar={() => setShowSetup(false)}
          resetDemo={() => { localStorage.removeItem(DEMO_KEY); setPersonajes(DEMO_PERSONAJES) }}
        />
      )}

      {isAdmin && pendientes.length > 0 && (
        <section className="panel admin-pending" aria-label="Solicitudes de personajes pendientes">
          <h3 style={{ margin: '0 0 8px' }}>📥 Solicitudes de personajes pendientes de aprobación ({pendientes.length})</h3>
          <div className="pending-list">
            {pendientes.map((p) => (
              <div key={p.id} className="pending-row">
                <div>
                  <b>{p.nombre}</b>{' '}
                  <span className="hint">
                    {[p.linaje, p.clase, p.nivel && `Nv. ${p.nivel}`].filter(Boolean).join(' · ')}
                    {p.jugador ? ` · Jugador: ${p.jugador}` : ''}
                  </span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button type="button" className="btn ghost sm" onClick={() => setFicha(p)}>👁 Ver ficha</button>
                  <button type="button" className="btn sm" disabled={savingAdmin} onClick={() => aprobarPendiente(p)}>✓ Aprobar</button>
                  <button type="button" className="btn ghost sm" disabled={busyId === p.id} onClick={() => borrarPersonajeRemote(p)}>✕ Rechazar</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {isAdmin && partida.notas_mj && (
        <details className="panel admin-notes">
          <summary><b>🔒 Notas privadas del MJ</b> <span className="hint">(solo visibles en modo Admin)</span></summary>
          <p style={{ whiteSpace: 'pre-line', margin: '8px 0 0' }}>{partida.notas_mj}</p>
        </details>
      )}

      {(partida.briefing || partida.tono || partida.duracion || partida.reglas_casa) && (
        <details className="briefing" open={typeof window === 'undefined' ? true : window.innerWidth > 760}>
          <summary>
            <b><IconScroll size={15} /> Briefing y reglas de la mesa</b>
            <span className="briefing-tags">
              {partida.tono && <span className="tag">{partida.tono}</span>}
              {partida.duracion && <span className="tag mon-al">⏱ {partida.duracion}</span>}
              {enviosHabilitados && <span className="tag cs1">📥 Envíos PJ activos</span>}
            </span>
          </summary>
          {partida.briefing && (
            <ul>
              {String(partida.briefing).split(/\s*\|\s*|\n+/).map((item) => item.trim()).filter(Boolean).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )}
          {partida.reglas_casa && (
            <div className="house-rules">
              <b>📜 Reglas de la casa:</b>
              <ul>
                {String(partida.reglas_casa).split(/\s*\|\s*|\n+/).map((item) => item.trim()).filter(Boolean).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {tableMagic.length > 0 && (
            <div className="house-rules">
              <b>✨ Objetos Mágicos propios de esta mesa ({tableMagic.length}):</b>
              <ul>
                {tableMagic.map((m) => (
                  <li key={m.id}>
                    <b>{m.nombre}</b>{m.desc ? ` — ${m.desc}` : ''}
                    {m.rasgos?.length ? ` (${m.rasgos.join(' · ')})` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </details>
      )}

      <div className="mj-card">
        <img src={mjImgUrl} alt={partida.mj} className="mj-avatar" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `${BASE}img/mago.webp` }} />
        <div className="mj-card-info">
          <span className="mstatus mj">MAESTRO DE JUEGO</span>
          <h3>{partida.mj}</h3>
          <p>{partida.mj_nota || 'Dirige la partida · Árbitro de la oscuridad'}</p>
        </div>
        <div className="mj-card-actions">
          <div className="seg">
            <button type="button" className={!soloDisp ? 'on' : ''} onClick={() => setSoloDisp(false)}>Todos ({personajes.length})</button>
            <button type="button" className={soloDisp ? 'on' : ''} onClick={() => setSoloDisp(true)}>Disponibles ({disponibles})</button>
          </div>
          <button type="button" className="btn ghost sm" onClick={copiarResumen}>
            {copiado === 'discord' ? <><IconCheck size={15} /> Resumen copiado</> : <><IconCopy size={15} /> Copiar grupo (Discord)</>}
          </button>
        </div>
      </div>

      <section className="party-bar" aria-label="Grupo confirmado">
        <div className="party-bar-head">
          <h2>Grupo confirmado ({tomados}/{cupoMax || personajes.length})</h2>
          {conectado && (
            <span className="live-dot" title="Se actualiza automáticamente cada 30 segundos">
              <span className="pulse" /> En vivo{lastSync && ` · ${lastSync}`}
            </span>
          )}
        </div>
        <div className="party-slots">
          {slotsGrupo.map((p, i) => p ? (
            <button key={p.id || i} type="button" className="pslot filled" onClick={() => setFicha(p)} title={`Ver ficha de ${p.nombre}`}>
              <img src={resolverImagen(p)} alt={p.nombre} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImagen(p) }} />
              <div>
                <span className="pslot-jug">{p.jugador}</span>
                <b>{p.nombre}</b>
                <small>{[p.linaje, p.clase].filter(Boolean).join(' · ')}</small>
              </div>
            </button>
          ) : (
            <div key={`empty-${i}`} className="pslot empty">
              <span className="pslot-icon"><IconTorch size={18} /></span>
              <div>
                <b>Lugar libre</b>
                <small>Elegí un personaje abajo</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mesa-grid" aria-label="Personajes pregenerados" ref={gridRef} tabIndex={-1}>
        {lista.map((p, idx) => {
          const tomado = !!String(p.jugador || '').trim()
          const oculto = isHiddenCharacter(p)
          const pidiendo = abierto === p.id
          return (
            <article key={p.id || idx} className={`mcard ${tomado ? 'taken' : 'avail'}${oculto ? ' is-hidden' : ''}`} style={{ '--i': idx }}>
              <div className="mcard-top clickable" onClick={() => setFicha(p)} title="Ver ficha completa e imprimir">
                <img src={resolverImagen(p)} alt={p.nombre} loading="lazy" decoding="async" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImagen(p) }} />
                <div className="mcard-info">
                  <span className={`mstatus ${tomado ? 'taken' : 'avail'}`}>
                    {tomado ? 'NO DISPONIBLE' : 'DISPONIBLE'}
                  </span>
                  {oculto && <span className="tag" style={{ marginLeft: 4 }}>👁 Oculto</span>}
                  <h3>{p.nombre}</h3>
                  <p className="msub">
                    {[p.linaje, p.clase, p.nivel && `Nv. ${p.nivel}`, p.trasfondo].filter(Boolean).join(' · ')}
                  </p>
                  {p.rasgo && <p className="mrasgo">{p.rasgo}</p>}
                </div>
              </div>

              <div className="mstats">
                {[['FUE', p.fue], ['DES', p.des], ['CON', p.con], ['INT', p.int], ['SAB', p.sab], ['CAR', p.car]].map(([k, v]) => {
                  const st = parseStat(v)
                  return <span key={k}><b>{k}</b> {st.val ? `${st.val}/${st.mod}` : st.mod}</span>
                })}
              </div>

              <div className="mvitals">
                <span><b>PG</b> {p.pg || '—'}</span>
                <span><b>CA</b> {p.ca || '—'}</span>
                <button type="button" className="link-ficha" onClick={() => setFicha(p)}><IconScroll size={14} /> Ver ficha</button>
                {isAdmin && (
                  <span className="madmin-btns">
                    <button type="button" className="t-icon" title="Editar personaje" onClick={() => setEditPj({ ...p })}><IconEdit size={14} /></button>
                    <button type="button" className="t-icon" title="Duplicar personaje" onClick={() => duplicarPj(p)}>📋</button>
                    <button type="button" className="t-icon" title={oculto ? 'Mostrar a los jugadores' : 'Ocultar / Archivar personaje'} disabled={savingAdmin} onClick={() => toggleOcultarPj(p)}>{oculto ? '👁‍🗨' : '👁'}</button>
                    <button type="button" className="t-icon" title="Mover al Salón de los Caídos" disabled={savingAdmin} onClick={() => marcarCaido(p)}>💀</button>
                    <button type="button" className="t-icon" title="Eliminar personaje" disabled={busyId === p.id} onClick={() => borrarPersonajeRemote(p)}><IconTrash size={14} /></button>
                  </span>
                )}
              </div>

              {p.equipo && (
                <details className="mequip">
                  <summary>Equipo inicial</summary>
                  <p>{p.equipo}</p>
                </details>
              )}

              <div className="mcard-foot">
                {isAdmin && asignando === p.id ? (
                  <form className="mform" onSubmit={(e) => { e.preventDefault(); asignarJugadorAdmin(p, asigTxt) }}>
                    <input
                      autoFocus
                      placeholder="Nombre del jugador (vacío = liberar)…"
                      value={asigTxt}
                      onChange={(e) => setAsigTxt(e.target.value)}
                      maxLength={32}
                      aria-label={`Asignar jugador a ${p.nombre}`}
                    />
                    <button type="submit" className="btn sm" disabled={busyId === p.id}>
                      {busyId === p.id ? '…' : 'Guardar'}
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => { setAsignando(null); setAsigTxt('') }}>✕</button>
                  </form>
                ) : tomado ? (
                  liberando === p.id ? (
                    <form className="mform" onSubmit={(e) => { e.preventDefault(); liberar(p, partida.clave_mj) }}>
                      <input
                        autoFocus
                        placeholder={`Escribí "${p.jugador}"${partida.clave_mj ? ' o clave MJ' : ''}…`}
                        value={confirmTxt}
                        onChange={(e) => setConfirmTxt(e.target.value)}
                        aria-label={`Confirmar liberación de ${p.nombre}`}
                      />
                      <button type="submit" className="btn sm" disabled={!confirmTxt.trim() || busyId === p.id}>
                        {busyId === p.id ? '…' : 'Liberar'}
                      </button>
                      <button type="button" className="btn ghost sm" onClick={() => { setLiberando(null); setConfirmTxt(''); setErr('') }}>✕</button>
                    </form>
                  ) : (
                    <div className="mplayer">
                      <span>Jugador: <b>{p.jugador}</b></span>
                      {modo === 'sheet' && cfg.sheetUrl
                        ? <a className="btn ghost sm" href={cfg.sheetUrl} target="_blank" rel="noreferrer">Ver Sheet ↗</a>
                        : isAdmin
                          ? (
                            <span className="row" style={{ gap: 4 }}>
                              <button type="button" className="btn ghost sm" disabled={busyId === p.id} onClick={() => { setAsignando(p.id); setAsigTxt(p.jugador || ''); setLiberando(null); setAbierto(null) }} title="Cambiar jugador asignado">✎ Cambiar</button>
                              <button type="button" className="btn ghost sm" disabled={busyId === p.id} onClick={() => liberar(p, null, true)}>{busyId === p.id ? '…' : 'Liberar (MJ)'}</button>
                            </span>
                          )
                          : <button className="btn ghost sm" disabled={busyId === p.id} onClick={() => { setLiberando(p.id); setConfirmTxt(''); setAbierto(null); setErr('') }}>Liberar</button>}
                    </div>
                  )
                ) : !isAdmin && mesaBloqueada ? (
                  <button className="btn ghost mreserve-full" disabled>
                    🔒 Inscripciones cerradas por el MJ
                  </button>
                ) : !isAdmin && mesaLlena ? (
                  <button className="btn ghost mreserve-full" disabled>
                    Mesa completa ({tomados}/{cupoMax || personajes.length})
                  </button>
                ) : modo === 'sheet' && cfg.sheetUrl ? (
                  <a className="btn mreserve" href={cfg.sheetUrl} target="_blank" rel="noreferrer" style={{ display: 'block', textAlign: 'center' }}>
                    Reservar en Google Sheet ↗
                  </a>
                ) : isAdmin ? (
                  <button
                    type="button"
                    className={`btn ${mesaBloqueada || mesaLlena ? 'ghost' : 'mreserve'}`}
                    style={mesaBloqueada || mesaLlena ? { width: '100%' } : undefined}
                    onClick={() => { setAsignando(p.id); setAsigTxt(''); setAbierto(null); setLiberando(null) }}
                  >
                    {mesaBloqueada || mesaLlena ? '👑 Asignar jugador (MJ)' : '👑 Asignar jugador'}
                  </button>
                ) : pidiendo ? (
                  <form className="mform" onSubmit={(e) => { e.preventDefault(); reservar(p) }}>
                    <input
                      autoFocus
                      placeholder="Tu nombre o apodo…"
                      value={nombreJug}
                      onChange={(e) => setNombreJug(e.target.value)}
                      maxLength={32}
                      aria-label={`Nombre del jugador para ${p.nombre}`}
                    />
                    <button type="submit" className="btn sm" disabled={!nombreJug.trim() || busyId === p.id}>
                      {busyId === p.id ? '…' : 'Confirmar'}
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => { setAbierto(null); setNombreJug('') }}>✕</button>
                  </form>
                ) : (
                  <button className="btn mreserve" onClick={() => { setAbierto(p.id); setNombreJug('') }}>
                    Reservar este personaje
                  </button>
                )}
              </div>
            </article>
          )
        })}
        {!lista.length && <p className="hint">No quedan personajes disponibles.</p>}
      </section>

      {caidos.length > 0 && (
        <section className="fallen-section" aria-label="Salón de los Caídos">
          <h2>💀 Salón de los Caídos ({caidos.length})</h2>
          <p className="hint" style={{ marginTop: 0 }}>Incursores que perecieron en la oscuridad de esta campaña.</p>
          <div className="fallen-grid">
            {caidos.map((p) => (
              <article key={p.id} className="fallen-card">
                <img src={resolverImagen(p)} alt={p.nombre} loading="lazy" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImagen(p) }} />
                <div className="fallen-info">
                  <b>{p.nombre}</b>
                  <small>{[p.linaje, p.clase, p.nivel && `Nv. ${p.nivel}`, p.jugador && `(${p.jugador})`].filter(Boolean).join(' · ')}</small>
                  <p className="fallen-cause">«{p.causa_muerte || 'Cayó en la oscuridad'}»{p.fecha_muerte ? ` · ${p.fecha_muerte}` : ''}</p>
                  <div className="row" style={{ gap: 6, marginTop: 6 }}>
                    <button type="button" className="btn ghost sm" onClick={() => setFicha(p)}>👁 Ficha</button>
                    {isAdmin && (
                      <>
                        <button type="button" className="btn ghost sm" disabled={savingAdmin} onClick={() => revivirCaido(p)}>✨ Revivir</button>
                        <button type="button" className="btn ghost sm" disabled={busyId === p.id} onClick={() => borrarPersonajeRemote(p)}>🗑</button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {ficha && (
        <FichaModal
          p={ficha}
          partida={partida}
          hp={hpMap[ficha.nombre] ?? (parseInt(ficha.pg, 10) || 0)}
          setHp={(v) => setHp(ficha, v)}
          isAdmin={isAdmin}
          savingAdmin={savingAdmin}
          onGuardarFicha={(patch) => guardarDesdeFicha(ficha, patch)}
          cerrar={() => setFicha(null)}
        />
      )}

      {isAdmin && repartoOpen && (
        <RepartoGrupalModal
          personajes={activos}
          busy={bulkBusy}
          onApply={aplicarRepartoGrupal}
          cerrar={() => setRepartoOpen(false)}
        />
      )}

      {isAdmin && hbModalOpen && (
        <TableHomebrewModal
          published={tableMagic}
          saving={savingAdmin}
          onSave={publicarHomebrewMesa}
          cerrar={() => setHbModalOpen(false)}
        />
      )}

      {isAdmin && editPj && (
        <EditorPersonaje
          inicial={editPj}
          saving={savingAdmin}
          guardar={guardarPersonajeRemote}
          cerrar={() => setEditPj(null)}
        />
      )}

      <section className="lobby-divider">
        <h2>Compendio de Sombraoscura</h2>
        <div className="quick-links" aria-label="Accesos rápidos">
          {ACCESOS.map(([to, titulo, sub, pri], i) => (
            <Link key={to} to={to} className={`qcard${pri ? ' pri' : ''}`} style={{ '--i': i }}>
              <h3>{titulo}</h3>
              <p>{sub}</p>
            </Link>
          ))}
        </div>
      </section>

      {!isAdmin && (
        <div className="lobby-mj-foot">
          <button
            type="button"
            className="btn ghost sm mj-lock"
            onClick={() => {
              setShowLogin((v) => !v)
              setErr('')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            title="Acceso Administrador / MJ"
          >
            <IconLock size={14} /> Acceso Maestro de Juego (MJ)
          </button>
        </div>
      )}
    </div>
  )
}

function FichaModal({ p, partida, hp, setHp, isAdmin = false, savingAdmin = false, onGuardarFicha, cerrar }) {
  const navigate = useNavigate()
  const maxPg = parseInt(p.pg, 10) || 1
  const nivelNum = Math.max(1, parseInt(p.nivel, 10) || 1)
  const pxMax = nivelNum * 10
  const baseOroCopper = parseOroToCopper(p.oro)
  const basePx = parsePxNumber(p.px)
  const jug = String(p.jugador || '').trim()
  const [modoTirada, setModoTirada] = useState('norm') // 'norm' | 'vent' | 'desv'
  const [rolls, setRolls] = useState([])
  const [haptic, setHaptic] = useState(getHapticPref)
  const [lootOpen, setLootOpen] = useState(false)
  const [lootCat, setLootCat] = useState('magicos')
  const [lootPick, setLootPick] = useState('')
  const [lootCustom, setLootCustom] = useState('')
  const rollRef = useRef(null)
  const [play, setPlay] = useState(() => {
    try {
      const all = JSON.parse(localStorage.getItem(PLAY_KEY)) || {}
      return all[p.nombre] || { suerte: false, gastados: [], px: basePx, oro: baseOroCopper }
    } catch { return { suerte: false, gastados: [], px: basePx, oro: baseOroCopper } }
  })
  const playPx = Math.max(0, Number(play.px) || 0)
  const playOro = play.oro != null ? Math.max(0, Number(play.oro) || 0) : baseOroCopper
  const lootOptions = lootCat === 'armas'
    ? armas.map((a) => a.nombre)
    : lootCat === 'armaduras'
      ? armaduras.map((a) => a.nombre)
      : lootCat === 'basico'
        ? equipoBasico.map((e) => e.nombre)
        : [...mergeHomebrewMagic(loadHomebrew().magic, loadTableHomebrewMagic()), ...getMagicItems({ cs1: true, cs2: true, cs3: true })].map((m) => m.nombre)

  const darObjeto = async (nombreObj) => {
    const clean = String(nombreObj || '').trim()
    if (!clean || !onGuardarFicha) return
    await onGuardarFicha({ equipo: appendItemToEquipo(p.equipo, clean) })
    setLootPick('')
    setLootCustom('')
  }

  const abrirEnCreador = () => {
    try {
      const curRaw = localStorage.getItem('sombraoscura_pj_v1')
      if (curRaw) {
        const cur = JSON.parse(curRaw)
        if (cur?.nombre && cur.nombre !== p.nombre) {
          const prevList = JSON.parse(localStorage.getItem('sombraoscura_pjs_v1') || '[]')
          const list = Array.isArray(prevList) ? prevList : []
          if (!list.some((x) => x.uid === cur.uid)) {
            localStorage.setItem('sombraoscura_pjs_v1', JSON.stringify([{ ...cur, guardadoEn: Date.now() }, ...list]))
          }
        }
      }
      const converted = mesaRowToCreatorPj(p, { oroCopper: playOro })
      sessionStorage.setItem('sombraoscura_import_pj_v1', JSON.stringify(converted))
    } catch { }
    cerrar()
    navigate('/creador')
  }

  const toggleHaptic = () => {
    const next = !haptic
    setHaptic(next)
    setHapticPref(next)
    if (next) vibrate('tap', true)
  }

  const pushRoll = (entry) => {
    vibrate(entry.crit ? 'crit' : entry.fumble ? 'fumble' : 'tap', haptic)
    setRolls((r) => [entry, ...r].slice(0, 5))
    requestAnimationFrame(() => rollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const savePlay = (next) => {
    setPlay(next)
    try {
      const all = JSON.parse(localStorage.getItem(PLAY_KEY)) || {}
      all[p.nombre] = next
      localStorage.setItem(PLAY_KEY, JSON.stringify(all))
    } catch { }
  }

  const tirarStat = (label, rawStat) => {
    const mod = parseStat(rawStat).num
    const r = rollD20(modoTirada)
    const total = r.usado + mod
    const sMod = fmtMod(mod)
    const detalle = r.d2 == null ? `d20 (${r.d1}) ${sMod}` : `2d20 (${r.d1}, ${r.d2} → ${r.usado}) ${sMod}`
    pushRoll({
      id: Date.now() + Math.random(),
      tipo: 'stat',
      label,
      modStr: rawStat,
      total,
      detalle,
      crit: r.crit,
      fumble: r.fumble,
    })
  }

  const tirarAtaque = (nombre, atqMod, dado) => {
    pushRoll(rollAttack({ nombre, atqMod, dado, modo: modoTirada }))
  }

  const rasgoConjBonus = (() => {
    const txt = String(p.rasgo || '')
    let b = 0
    for (const m of txt.matchAll(/\+(\d+)\s*(?:en pruebas de |a )?lanzamiento de conjuros/gi)) b += parseInt(m[1], 10) || 0
    if (/agudeza\s*\(\+1\s*conjuros\)/i.test(txt)) b += 1
    return b
  })()

  const conjBonus = (/sacerdote/i.test(p.clase || '')
    ? parseStat(p.sab).num
    : /bruja|ydris/i.test(p.clase || '')
      ? parseStat(p.car).num
      : /mago/i.test(p.clase || '')
        ? parseStat(p.int).num
        : Math.max(parseStat(p.int).num, parseStat(p.sab).num)) + rasgoConjBonus

  const tirarConjuro = (sp) => {
    pushRoll(rollSpell({ nombre: sp.nombre, circulo: sp.circulo || 1, bonus: conjBonus, clase: p.clase || '', modo: modoTirada }))
  }

  const usarSuerte = () => {
    if (!play.suerte || !rolls.length) return
    const last = rolls[0]
    savePlay({ ...play, suerte: false })
    if (last.tipo === 'ataque') tirarAtaque(`${last.label} (🍀 Suerte)`, last.atqMod, last.dado)
    else if (last.tipo === 'conjuro') pushRoll(rollSpell({ nombre: last.spellName, circulo: last.circulo, bonus: last.bonus, clase: last.clase, modo: modoTirada }))
    else tirarStat(`${last.label} (🍀 Suerte)`, last.modStr)
  }

  const toggleConjuro = (nombre) => {
    const g = play.gastados || []
    const next = g.includes(nombre) ? g.filter((x) => x !== nombre) : [...g, nombre]
    savePlay({ ...play, gastados: next })
  }

  const descanso = () => {
    setHp(maxPg)
    savePlay({ ...play, gastados: [] })
  }

  const eqRaw = String(p.equipo || '')
    .split(/\s*,\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .reduce((acc, cur) => {
      if (acc.length && /^(\d+\s*m\b|frasco\b)/i.test(cur)) acc[acc.length - 1] += `, ${cur}`
      else acc.push(cur)
      return acc
    }, [])
  const gratisRe = /^(mochila|s[ií]mbolo sagrado|ganz[uú]as|herramientas)/i
  const gratis = []
  const equipo = []
  if (/ladr[oó]n/i.test(p.clase || '')) gratis.push('Herramientas de ladrón')
  if (/sacerdote/i.test(p.clase || '')) gratis.push('Símbolo sagrado')
  const multiEspacios = [...armaduras, ...armas].filter((x) => (x.espacios || 1) > 1)
  for (const item of eqRaw) {
    if (gratisRe.test(item)) {
      if (!gratis.some((g) => norm(g) === norm(item))) gratis.push(item)
      continue
    }
    if (/^kit de incursor/i.test(item)) {
      equipo.push('Antorcha', 'Antorcha', 'Clavos de hierro (10)', 'Cuerda, 20 m', 'Gancho de escalada', 'Pedernal y acero', 'Raciones (3)')
      if (!gratis.some((g) => norm(g) === 'mochila')) gratis.push('Mochila')
      continue
    }
    const baseName = item.replace(/\s*[×x]\s*\d+$/i, '').trim()
    const multMatch = item.match(/[×x]\s*(\d+)$/i)
    const cant = multMatch ? Math.max(1, parseInt(multMatch[1], 10)) : 1
    const found = multiEspacios.find((x) => norm(x.nombre) === norm(baseName))
    const esp = found ? found.espacios * cant : cant
    equipo.push(item)
    for (let k = 1; k < esp; k++) equipo.push(`↳ (ocupa ${k + 1}º esp.)`)
  }
  const fueNum = parseInt(parseStat(p.fue).val, 10) || 10
  const conModNum = parseStat(p.con).num || 0
  const esGuerrero = /guerrero/i.test(p.clase || '')
  const espaciosMaxCalc = Math.min(20, Math.max(10, fueNum) + (esGuerrero ? Math.max(0, conModNum) : 0))
  const [spellCardsOpen, setSpellCardsOpen] = useState(false)
  const [spellCardsDeck, setSpellCardsDeck] = useState([])
  const conjRaw = String(p.conjuros || '').replace(/\([^)]*\)/g, '').split(/\s*[·,\n]\s*/).map((s) => s.trim()).filter(Boolean)
  const charSpellDeck = characterSpellDeck(conjRaw, spells)
  const conjurosDetalle = conjRaw.map((name) => {
    const found = spells.find((sp) => norm(sp.nombre) === norm(name))
    if (found) {
      const c = found.circulos[norm(p.clase)] || Object.values(found.circulos)[0]
      return { nombre: found.nombre, circulo: c || 1, meta: `${c}º · ${found.alcance} · ${found.duracion}`, desc: found.desc }
    }
    return { nombre: name, circulo: 1, meta: '', desc: '' }
  })
  const ataquesLista = String(p.ataques || '').split(/\s*[·\n]\s*/).map((s) => parseAttackEntry(s)).filter(Boolean)
  const oroObj = (() => {
    const o = copperToOroObj(playOro)
    return { mo: o.mo || (playOro === 0 ? '' : 0), mp: o.mp || '', mc: o.mc || '' }
  })()
  const printData = {
    nombre: p.nombre,
    linaje: p.linaje,
    clase: p.clase,
    nivel: p.nivel || 1,
    titulo: p.titulo || p.clase || '',
    alineamiento: p.alineamiento || '',
    trasfondo: p.trasfondo || '',
    deidad: p.deidad || '',
    stats: {
      fue: statParaHoja(p.fue),
      des: statParaHoja(p.des),
      con: statParaHoja(p.con),
      int: statParaHoja(p.int),
      sab: statParaHoja(p.sab),
      car: statParaHoja(p.car),
    },
    pg: p.pg || '',
    ca: p.ca || '',
    ataques: String(p.ataques || '').split(/\s*[·\n]\s*/).filter(Boolean),
    talentos: [
      ...(p.rasgo ? String(p.rasgo).split(/\s*·\s*/).filter(Boolean) : []),
      p.conjuros ? `Conjuros. ${p.conjuros}` : '',
      p.idiomas ? `Idiomas. ${p.idiomas}.` : '',
    ],
    equipo,
    gratis,
    espaciosMax: Math.max(espaciosMaxCalc, equipo.length),
    oro: oroObj,
    imagen: resolverImagen(p),
    conjurosDetalle,
    historia: p.historia || '',
  }
  return createPortal(
    <div className="modal-bg" onClick={cerrar} role="dialog" aria-modal="true" aria-label={`Ficha de ${p.nombre}`}>
      <div className="modal-sheet noprint-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-bar noprint">
          <span className="hint">{partida.titulo}</span>
          <div className="row">
            {isAdmin && onGuardarFicha && (
              <button
                type="button"
                className="btn ghost sm"
                disabled={savingAdmin}
                onClick={() => onGuardarFicha({ pg: String(hp), oro: fmtOro(playOro), px: String(playPx) })}
                title="Guardar PG actual, Oro y PX directamente en Google Sheet"
              >
                {savingAdmin ? 'Guardando…' : '💾 Guardar al Sheet'}
              </button>
            )}
            <button type="button" className="btn ghost sm" onClick={abrirEnCreador} title="Abrir este personaje en el Creador para editar o subir de nivel">
              <IconQuill size={15} /> Creador
            </button>
            <button type="button" className="btn sm" onClick={() => printConTitulo(tituloPersonaje(p))}><IconPrint size={15} /> PDF</button>
            <button type="button" className="btn ghost sm" onClick={cerrar} aria-label="Cerrar"><IconClose size={15} /></button>
          </div>
        </div>

        <div className="sheet-head">
          <div>
            <span className={`mstatus ${jug ? 'taken' : 'avail'}`}>
              {jug ? `JUGADOR: ${jug.toUpperCase()}` : 'DISPONIBLE'}
            </span>
            <h1>{p.nombre}</h1>
            <p className="lead">{[p.linaje, p.clase, p.titulo && p.titulo !== p.clase && p.titulo, p.nivel && `Nivel ${p.nivel}`, p.alineamiento, p.deidad, p.trasfondo && `Trasfondo: ${p.trasfondo}`].filter(Boolean).join(' · ')}</p>
            {p.historia && <p className="mhistoria">{p.historia}</p>}
          </div>
          <img
            src={resolverImagen(p)}
            alt={p.nombre}
            className="sheet-img"
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImagen(p) }}
          />
        </div>

        <div className="roll-toolbar noprint">
          <span className="hint"><IconD20 size={15} /> Tocá atributos, armas o conjuros para tirar:</span>
          <div className="row" style={{ gap: 6 }}>
            <div className="seg">
              <button type="button" className={modoTirada === 'norm' ? 'on' : ''} onClick={() => setModoTirada('norm')}>Normal</button>
              <button type="button" className={modoTirada === 'vent' ? 'on' : ''} onClick={() => setModoTirada('vent')}>Ventaja</button>
              <button type="button" className={modoTirada === 'desv' ? 'on' : ''} onClick={() => setModoTirada('desv')}>Desventaja</button>
            </div>
            <button type="button" className={`btn ghost sm${haptic ? ' sel' : ''}`} onClick={toggleHaptic} title="Vibración táctil al tirar dados">
              {haptic ? <IconVibrate size={16} /> : <IconBellOff size={16} />}
            </button>
          </div>
        </div>

        <div className="stats">
          {[['FUE', p.fue], ['DES', p.des], ['CON', p.con], ['INT', p.int], ['SAB', p.sab], ['CAR', p.car]].map(([k, v]) => {
            const st = parseStat(v)
            return (
              <button key={k} type="button" className="stat stat-btn" onClick={() => tirarStat(k, v)} title={`Tirar prueba de ${k} (${st.mod})`}>
                <label>{k}</label>
                <div className="val">{st.val || st.mod}</div>
                {st.val && <div className="mod">{st.mod}</div>}
              </button>
            )
          })}
        </div>

        {rolls.length > 0 && (
          <div ref={rollRef} className="roll-log noprint">
            <div className={`roll-latest ${rolls[0].crit ? 'crit' : rolls[0].fumble ? 'fumble' : ''}`}>
              <span><b>{rolls[0].label}:</b> {rolls[0].detalle} = </span>
              <strong className="roll-total">{rolls[0].total}</strong>
              {rolls[0].tipo === 'ataque' && rolls[0].dmg && (
                <span className="roll-dmg">⚔ Daño: <b>{rolls[0].dmg.total}</b> <small>({rolls[0].dmg.detalle})</small></span>
              )}
              {rolls[0].tipo === 'conjuro' && (
                <span className={`mstatus ${rolls[0].exito ? 'avail' : 'taken'}`}>
                  {rolls[0].exito ? `✓ ÉXITO (CD ${rolls[0].cd})` : `✕ FALLO (CD ${rolls[0].cd})`}
                </span>
              )}
              {rolls[0].crit && <span className="tag">¡20 NATURAL!{rolls[0].tipo === 'ataque' ? ' (daño ×2)' : ''}</span>}
              {rolls[0].fumble && <span className="mstatus taken">¡1 NATURAL!</span>}
              {rolls[0].tipo === 'conjuro' && !rolls[0].exito && !(play.gastados || []).includes(rolls[0].spellName) && (
                <button type="button" className="btn ghost sm" onClick={() => toggleConjuro(rolls[0].spellName)}>
                  ✕ Marcar perdido
                </button>
              )}
              {play.suerte && (
                <button type="button" className="btn ghost sm" onClick={usarSuerte} style={{ marginLeft: 'auto' }}>
                  🍀 Repetir con Suerte
                </button>
              )}
            </div>
            {rolls[0].aviso1 && <p className="roll-warn">{rolls[0].aviso1}</p>}
            {rolls.length > 1 && (
              <div className="roll-prev">
                {rolls.slice(1).map((r) => (
                  <span key={r.id}>{r.label}: <b>{r.total}</b></span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="modal-vitals tri">
          <div className="stat hp-box">
            <label>Puntos de Golpe (máx. {p.pg || '—'})</label>
            <div className="hp-ctrl">
              <button type="button" className="btn ghost sm noprint" onClick={() => setHp(hp - 1)}>−1</button>
              <span className="val">{hp}/{p.pg || '—'}</span>
              <button type="button" className="btn ghost sm noprint" onClick={() => setHp(hp + 1)}>+1</button>
              {(hp !== maxPg || (play.gastados || []).length > 0) && (
                <button type="button" className="btn ghost sm noprint" onClick={descanso} title="Descanso completo (recupera PG y conjuros)"><IconCamp size={15} /></button>
              )}
            </div>
          </div>
          <div className="stat"><label>Clase de Armadura</label><div className="val">{p.ca || '—'}</div></div>
          <button
            type="button"
            className={`stat luck-box noprint${play.suerte ? ' on' : ''}`}
            onClick={() => savePlay({ ...play, suerte: !play.suerte })}
            title="Activar o gastar Ficha de Suerte"
          >
            <label>Ficha de Suerte</label>
            <div className="val">{play.suerte ? <><IconClover size={18} /> Sí</> : '—'}</div>
          </button>
        </div>

        <div className="play-progress noprint">
          <div className="play-card">
            <div className="play-card-head">
              <span className="play-lbl">PX · Nivel {nivelNum}</span>
              <b>{playPx} / {pxMax}</b>
            </div>
            <div className="px-bar"><div style={{ width: `${Math.min(100, (playPx / pxMax) * 100)}%` }} /></div>
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <button type="button" className="btn ghost sm" onClick={() => savePlay({ ...play, px: Math.max(0, playPx - 1) })}>−1</button>
              <button type="button" className="btn ghost sm" onClick={() => savePlay({ ...play, px: playPx + 1 })}>+1</button>
              <button type="button" className="btn ghost sm" onClick={() => savePlay({ ...play, px: playPx + 5 })}>+5</button>
              {playPx >= pxMax && nivelNum < 10 && (
                <button type="button" className="btn sm" style={{ marginLeft: 'auto' }} onClick={abrirEnCreador}>
                  ⬆ Subir a Nv. {nivelNum + 1}
                </button>
              )}
            </div>
          </div>

          <div className="play-card">
            <div className="play-card-head">
              <span className="play-lbl"><IconCoins size={14} /> Oro en sesión</span>
              <b>{fmtOro(playOro)}</b>
            </div>
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <button type="button" className="btn ghost sm" onClick={() => savePlay({ ...play, oro: Math.max(0, playOro - 100) })}>−1 mo</button>
              <button type="button" className="btn ghost sm" onClick={() => savePlay({ ...play, oro: playOro + 100 })}>+1 mo</button>
              <button type="button" className="btn ghost sm" onClick={() => savePlay({ ...play, oro: playOro + 1000 })}>+10 mo</button>
              {playOro !== baseOroCopper && (
                <button type="button" className="btn ghost sm" style={{ marginLeft: 'auto' }} onClick={() => savePlay({ ...play, oro: baseOroCopper })} title="Restaurar oro original del Sheet">
                  <IconUndo size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="cols">
          <div>
            <h3>Rasgos y Talentos</h3>
            <p>{p.rasgo || '—'}</p>
            {ataquesLista.length > 0 && (
              <>
                <h3>Ataques <span className="hint">(tocá para tirar ataque + daño)</span></h3>
                <div className="play-atqs noprint">
                  {ataquesLista.map((a, i) => (
                    a.atqMod === null ? (
                      <div key={i} className="patq-plain">{a.raw}</div>
                    ) : a.dados.length > 1 ? (
                      <div key={i} className="patq-dual">
                        <span className="patq-name"><b>{a.nombre}</b> <small>{fmtMod(a.atqMod)}</small></span>
                        <div className="row" style={{ gap: 6 }}>
                          {a.dados.map((dd, j) => (
                            <button key={j} type="button" className="btn ghost sm" onClick={() => tirarAtaque(`${a.nombre} (${j === 0 ? '1M' : '2M'})`, a.atqMod, dd)}>
                              🎲 {j === 0 ? '1M' : '2M'} ({dd})
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button key={i} type="button" className="patq-btn" onClick={() => tirarAtaque(a.nombre, a.atqMod, a.dados[0] || '')}>
                        <span>⚔ <b>{a.nombre}</b></span>
                        <span className="patq-meta">{fmtMod(a.atqMod)}{a.dados[0] ? ` · ${a.dados[0]}` : ''}</span>
                      </button>
                    )
                  ))}
                </div>
              </>
            )}
            {conjurosDetalle.length > 0 && (
              <>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0 }}>Conjuros <span className="hint">(🎲 lanzar d20 {fmtMod(conjBonus)} · tocá el nombre para marcar perdido)</span></h3>
                  {charSpellDeck.length > 0 && (
                    <button
                      type="button"
                      className="btn ghost sm noprint"
                      onClick={() => { setSpellCardsDeck(charSpellDeck); setSpellCardsOpen(true) }}
                      title="Abrir tarjetas imprimibles de los conjuros de este personaje"
                    >
                      <IconBook size={14} /> Tarjetas ({charSpellDeck.length})
                    </button>
                  )}
                </div>
                <div className="play-spells">
                  {conjurosDetalle.map((sp) => {
                    const lost = (play.gastados || []).includes(sp.nombre)
                    return (
                      <div key={sp.nombre} className={`pspell-row${lost ? ' lost' : ''}`}>
                        <button
                          type="button"
                          className={`pspell${lost ? ' lost' : ''}`}
                          onClick={() => toggleConjuro(sp.nombre)}
                          title={sp.desc || 'Marcar como perdido o disponible'}
                        >
                          <span>{lost ? '✕' : '✦'} <b>{sp.nombre}</b></span>
                          {sp.meta && <small>{sp.meta}</small>}
                        </button>
                        <button
                          type="button"
                          className="btn ghost sm pspell-cast noprint"
                          disabled={lost}
                          onClick={() => tirarConjuro(sp)}
                          title={`Lanzar ${sp.nombre} (CD ${10 + (sp.circulo || 1)})`}
                        >
                          🎲 CD {10 + (sp.circulo || 1)}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
          <div>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0 }}>Equipo</h3>
              {isAdmin && onGuardarFicha && (
                <button type="button" className={`btn ghost sm noprint${lootOpen ? ' sel' : ''}`} onClick={() => setLootOpen((v) => !v)}>
                  🎁 + Dar objeto
                </button>
              )}
            </div>
            <p>{p.equipo || '—'}</p>
            {isAdmin && lootOpen && (
              <div className="panel noprint" style={{ padding: '10px 12px', marginTop: 8 }}>
                <div className="seg" style={{ marginBottom: 8 }}>
                  {[['magicos', 'Mágicos'], ['armas', 'Armas'], ['armaduras', 'Armaduras'], ['basico', 'Básico']].map(([k, l]) => (
                    <button key={k} type="button" className={lootCat === k ? 'on' : ''} onClick={() => { setLootCat(k); setLootPick('') }}>{l}</button>
                  ))}
                </div>
                <div className="row" style={{ gap: 6, marginBottom: 6 }}>
                  <select value={lootPick} onChange={(e) => setLootPick(e.target.value)} style={{ flex: 1 }}>
                    <option value="">— elegir objeto —</option>
                    {lootOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <button type="button" className="btn sm" disabled={!lootPick || savingAdmin} onClick={() => darObjeto(lootPick)}>+ Dar</button>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <input value={lootCustom} onChange={(e) => setLootCustom(e.target.value)} placeholder="O escribir objeto / botín libre…" style={{ flex: 1 }} />
                  <button type="button" className="btn ghost sm" disabled={!lootCustom.trim() || savingAdmin} onClick={() => darObjeto(lootCustom)}>+ Sumar</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <PrintSheet data={printData} />
      <ItemCardsModal
        open={spellCardsOpen}
        onClose={() => setSpellCardsOpen(false)}
        kind="spells"
        title={`Conjuros de ${p.nombre}`}
        deck={spellCardsDeck}
        catalog={spells}
        onChangeQty={(id, qty) => setSpellCardsDeck((cur) => qty <= 0 ? cur.filter((x) => x.id !== id) : cur.map((x) => (x.id === id ? { ...x, qty: Math.min(36, qty) } : x)))}
        onClear={() => setSpellCardsDeck([])}
      />
    </div>,
    document.body
  )
}

function EditorPersonaje({ inicial, saving, guardar, cerrar }) {
  const [f, setF] = useState(inicial)
  const [log, setLog] = useState('')
  const upd = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const submit = (e) => { e.preventDefault(); if (f.nombre.trim()) guardar(f) }

  const clKey = norm(f.clase)
  const clObj = clases.find((c) => c.id === clKey || norm(c.nombre) === clKey)
  const dv = dadoVida[clObj?.id] || 6
  const enano = norm(f.linaje) === 'enano'
  const nv = Math.max(1, Math.min(10, parseInt(f.nivel, 10) || 1))
  const conMod = parseStat(f.con).num
  const d = (n) => 1 + Math.floor(Math.random() * n)
  const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`)

  const subirNivel = () => {
    if (nv >= 10) return
    const nextN = nv + 1
    const a = d(dv), b = enano ? d(dv) : null
    const gain = enano ? Math.max(a, b) : a // En Shadowdark, CON solo se suma en Nv. 1
    const curPg = parseInt(f.pg, 10) || 0
    const newPg = curPg + gain
    const nextTit = clObj && f.alineamiento ? tituloExt(clObj.id, f.alineamiento, nextN) : f.titulo
    setF((x) => ({ ...x, nivel: String(nextN), pg: String(newPg), ...(nextTit ? { titulo: nextTit } : {}) }))
    const extra = nextN % 2 === 1 ? ' · ¡Nivel impar: podés tirar un talento 2d6!' : ''
    setLog(`⬆ Subido a Nv. ${nextN}: d${dv}${enano ? ` ventaja (${a},${b})` : ` (${a})`} = +${gain} PG (total ${newPg})${nextTit && nextTit !== f.titulo ? ` · Título: ${nextTit}` : ''}${extra}`)
  }

  const bajarNivel = () => {
    if (nv <= 1) return
    const nextN = nv - 1
    const curPg = parseInt(f.pg, 10) || 1
    const restar = Math.max(1, Math.ceil(dv / 2))
    const newPg = Math.max(1, curPg - restar)
    const nextTit = clObj && f.alineamiento ? tituloExt(clObj.id, f.alineamiento, nextN) : f.titulo
    setF((x) => ({ ...x, nivel: String(nextN), pg: String(newPg), ...(nextTit ? { titulo: nextTit } : {}) }))
    setLog(`⬇ Bajado a Nv. ${nextN} (−${restar} PG estimados → ${newPg} PG; podés ajustarlo o re-tirar PG)`)
  }

  const retiraPG = () => {
    let total = enano ? 2 : 0
    const partes = []
    for (let i = 1; i <= nv; i++) {
      const a = d(dv), b = enano ? d(dv) : null
      const base = enano ? Math.max(a, b) : a
      const g = i === 1 ? Math.max(1, base + conMod) : base
      total += g
      partes.push(`N${i}:${g}`)
    }
    upd('pg', String(total))
    setLog(`🎲 PG re-tirados (Nv. 1: d${dv}${sgn(conMod)} CON${nv > 1 ? `, Nv. 2–${nv}: d${dv}` : ''}${enano ? ', ventaja +2 enano' : ''}): ${partes.join(' + ')} = ${total} PG`)
  }

  const tirarTalento = () => {
    if (!clObj) return
    const r = d(6) + d(6)
    const fila = clObj.talentos.find(([rg]) => { const [x, y] = rg.split('-').map(Number); return r >= x && r <= (y ?? x) })
    if (!fila) return
    const nuevoTxt = `Talento Nv.${nv} [${r}]: ${fila[1]}`
    setF((x) => ({ ...x, rasgo: x.rasgo ? `${x.rasgo} · ${nuevoTxt}` : nuevoTxt }))
    setLog(`🎲 ${nuevoTxt}`)
  }

  const maxCirculo = clObj?.conjuros ? clObj.conjuros.filas[nv - 1].slice(1).reduce((m, v, idx) => (v !== '-' ? idx + 1 : m), 0) : 0
  const spKey = clObj?.id === 'caballero-san-ydris' ? 'bruja' : clObj?.id
  const conjClase = clObj?.conjuros && maxCirculo > 0 ? spells.filter((s) => s.circulos[spKey] && s.circulos[spKey] <= maxCirculo) : []

  return createPortal(
    <div className="modal-bg" onClick={cerrar} role="dialog" aria-modal="true" aria-label="Editor de personaje">
      <form className="modal-sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-bar">
          <h2 style={{ margin: 0, color: 'var(--accent)' }}>{f.id ? `Editar: ${f.nombre}` : 'Nuevo personaje'}</h2>
          <button type="button" className="btn ghost sm" onClick={cerrar}>✕ Cerrar</button>
        </div>
        <div className="mj-cols">
          <label className="f">Nombre *<input required value={f.nombre || ''} onChange={(e) => upd('nombre', e.target.value)} /></label>
          <label className="f">Linaje
            <input list="sd-linajes-list" value={f.linaje || ''} onChange={(e) => upd('linaje', e.target.value)} placeholder="Enano, Elfo, Humano…" />
            <datalist id="sd-linajes-list">{linajes.map((l) => <option key={l.id} value={l.nombre} />)}</datalist>
          </label>
          <label className="f">Clase
            <input list="sd-clases-list" value={f.clase || ''} onChange={(e) => upd('clase', e.target.value)} placeholder="Guerrero, Ladrón, Mago, Sacerdote, Bruja…" />
            <datalist id="sd-clases-list">{clases.map((c) => <option key={c.id} value={c.nombre} />)}</datalist>
          </label>
          <label className="f">Nivel<input type="number" min="1" max="10" value={f.nivel || '1'} onChange={(e) => upd('nivel', e.target.value)} /></label>
          <label className="f">Título<input value={f.titulo || ''} onChange={(e) => upd('titulo', e.target.value)} placeholder="Paje, Escudero, Acólito…" /></label>
          <label className="f">Alineamiento
            <select value={f.alineamiento || ''} onChange={(e) => upd('alineamiento', e.target.value)}>
              <option value="">— sin definir —</option>
              <option value="Legal">Legal</option>
              <option value="Neutral">Neutral</option>
              <option value="Caótico">Caótico</option>
            </select>
          </label>
          <label className="f">Deidad<input value={f.deidad || ''} onChange={(e) => upd('deidad', e.target.value)} placeholder="Santa Terragnis, Ord, Gede…" /></label>
          <label className="f">Trasfondo<input value={f.trasfondo || ''} onChange={(e) => upd('trasfondo', e.target.value)} /></label>
          <label className="f">Idiomas<input value={f.idiomas || ''} onChange={(e) => upd('idiomas', e.target.value)} placeholder="Común, Enano…" /></label>
          <label className="f">Oro<input value={f.oro || ''} onChange={(e) => upd('oro', e.target.value)} placeholder="Ej: 15 mo 5 mp" /></label>
          <label className="f">Jugador (vacío = disponible)<input value={f.jugador || ''} onChange={(e) => upd('jugador', e.target.value)} /></label>
        </div>

        <div className="panel" style={{ borderColor: 'var(--accent)', padding: '10px 12px', margin: '8px 0 12px' }}>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn sm" disabled={nv >= 10} onClick={subirNivel}>⬆ Subir a Nv. {Math.min(10, nv + 1)}</button>
            <button type="button" className="btn ghost sm" disabled={nv <= 1} onClick={bajarNivel}>⬇ Bajar a Nv. {Math.max(1, nv - 1)}</button>
            <button type="button" className="btn ghost sm" onClick={retiraPG}>🎲 Re-tirar PG (Nv. 1–{nv})</button>
            {clObj && <button type="button" className="btn ghost sm" onClick={tirarTalento}>🎲 Talento 2d6 ({clObj.nombre})</button>}
          </div>
          {log && <p className="hint" style={{ margin: '8px 0 0', color: '#e4dccb' }}>{log}</p>}
        </div>

        <div className="edit-stats-row">
          {[['fue', 'FUE'], ['des', 'DES'], ['con', 'CON'], ['int', 'INT'], ['sab', 'SAB'], ['car', 'CAR'], ['pg', 'PG'], ['ca', 'CA']].map(([k, lbl]) => (
            <label key={k} className="f">{lbl}<input value={f[k] || ''} onChange={(e) => upd(k, e.target.value)} /></label>
          ))}
        </div>
        <label className="f">Rasgo / Talentos<input value={f.rasgo || ''} onChange={(e) => upd('rasgo', e.target.value)} /></label>
        <div className="mj-cols">
          <label className="f">Ataques<input value={f.ataques || ''} onChange={(e) => upd('ataques', e.target.value)} placeholder="Espada +3 (1d8) · Arco +2 (1d4)" /></label>
          <label className="f">Conjuros
            <input value={f.conjuros || ''} onChange={(e) => upd('conjuros', e.target.value)} placeholder="Dormir, Luz, Proyectil Mágico" />
            {conjClase.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  if (!e.target.value) return
                  const cur = String(f.conjuros || '').trim()
                  upd('conjuros', cur ? `${cur}, ${e.target.value}` : e.target.value)
                }}
                style={{ marginTop: 4 }}
              >
                <option value="">+ Añadir conjuro de {clObj.nombre} (hasta {maxCirculo}º)…</option>
                {conjClase.map((s) => <option key={s.id} value={s.nombre}>{s.circulos[spKey]}º · {s.nombre}</option>)}
              </select>
            )}
          </label>
        </div>
        <label className="f">Equipo (separado por comas)<input value={f.equipo || ''} onChange={(e) => upd('equipo', e.target.value)} /></label>
        <label className="f">Historia<textarea className="notas" rows="2" value={f.historia || ''} onChange={(e) => upd('historia', e.target.value)} /></label>
        <label className="f">Imagen (URL, link de Drive o clase/linaje)
          <span className="row">
            <img src={resolverImagen(f)} alt="" className="mj-avatar" style={{ width: 42, height: 42 }} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = fallbackImagen(f) }} />
            <input value={f.imagen || ''} onChange={(e) => upd('imagen', e.target.value)} placeholder="https://drive.google.com/... o guerrero" style={{ flex: 1 }} />
          </span>
        </label>
        <div className="row" style={{ marginTop: 14 }}>
          <button type="submit" className="btn" disabled={saving}>{saving ? 'Guardando en Google Sheet…' : '💾 Guardar en Google Sheet'}</button>
          <button type="button" className="btn ghost" onClick={cerrar}>Cancelar</button>
        </div>
      </form>
    </div>,
    document.body
  )
}

function SetupMJ({ cfg, guardarPartida, saving, copiar, copiado, cerrar, resetDemo }) {
  const [url, setUrl] = useState(cfg.scriptUrl)
  const [partida, setPartida] = useState(cfg.partida)

  const guardar = (e) => {
    e.preventDefault()
    guardarPartida(partida, url.trim())
  }

  const shareUrl = url.trim()
    ? `${window.location.origin}${window.location.pathname}#/?api=${encodeURIComponent(url.trim())}`
    : ''

  return (
    <section className="panel mj-setup">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Configuración de la mesa (MJ)</h2>
        <button className="btn ghost sm" onClick={cerrar}>✕ Cerrar</button>
      </div>
      <p className="hint">
        Conectá tu Google Sheet en 3 pasos para que tus jugadores elijan personaje desde esta página y las reservas se guarden en vivo:
      </p>

      <ol className="mj-steps">
        <li>
          Creá (o usá) tu Google Sheet con la plantilla de personajes y, opcionalmente, una segunda pestaña llamada <b>Partida</b> (para editar título, fecha, portada y link de Discord/VTT directo desde el Sheet):{' '}
          <button type="button" className="btn ghost sm" onClick={() => copiar('csv', CSV_PLANTILLA)}>
            {copiado === 'csv' ? '✓ Personajes copiado' : '📋 Copiar CSV Personajes'}
          </button>{' '}
          <button type="button" className="btn ghost sm" onClick={() => copiar('csvp', CSV_PARTIDA)}>
            {copiado === 'csvp' ? '✓ Partida copiada' : '📋 Copiar CSV Partida'}
          </button>
        </li>
        <li>
          En tu Google Sheet andá a <b>Extensiones → Apps Script</b>, pegá este código y tocá <b>Implementar → Nueva implementación → Aplicación web</b> (<i>Ejecutar como: Yo</i> · <i>Acceso: Cualquier persona</i>):{' '}
          <button type="button" className="btn ghost sm" onClick={() => copiar('gs', APPS_SCRIPT_CODE)}>
            {copiado === 'gs' ? '✓ Código copiado' : '📋 Copiar Apps Script'}
          </button>
        </li>
        <li>Pegá la URL de la Aplicación Web acá abajo (y para dejarla fija para todos, pegala también en <code>web/src/lobbyConfig.js</code>):</li>
      </ol>

      <form onSubmit={guardar} className="mj-form">
        <label className="f">URL del Google Apps Script (termina en <code>/exec</code>)
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/.../exec" />
        </label>
        <div className="mj-cols">
          <label className="f">Título de la aventura
            <input value={partida.titulo} onChange={(e) => setPartida({ ...partida, titulo: e.target.value })} />
          </label>
          <label className="f">Subtítulo
            <input value={partida.subtitulo} onChange={(e) => setPartida({ ...partida, subtitulo: e.target.value })} />
          </label>
          <label className="f">Maestro de Juego
            <input value={partida.mj} onChange={(e) => setPartida({ ...partida, mj: e.target.value })} />
          </label>
          <label className="f">Nota / rol del MJ
            <input value={partida.mj_nota || ''} onChange={(e) => setPartida({ ...partida, mj_nota: e.target.value })} placeholder="Maestro de Juego · Árbitro de la oscuridad" />
          </label>
          <label className="f">Imagen del MJ (URL, link de Drive o clase/linaje)
            <span className="row">
              <img src={resolverMjImagen(partida.mj_imagen)} alt="" className="mj-avatar" style={{ width: 42, height: 42 }} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `${BASE}img/mago.webp` }} />
              <input value={partida.mj_imagen || ''} onChange={(e) => setPartida({ ...partida, mj_imagen: e.target.value })} placeholder="https://drive.google.com/... o mago / guerrero" style={{ flex: 1 }} />
            </span>
          </label>
          <label className="f">Fecha / Horario
            <input value={partida.fecha} onChange={(e) => setPartida({ ...partida, fecha: e.target.value })} />
          </label>
          <label className="f">Cupo máximo de jugadores (0 = sin límite)
            <input type="number" min="0" value={partida.cupo ?? ''} onChange={(e) => setPartida({ ...partida, cupo: e.target.value })} placeholder="4" />
          </label>
          <label className="f">Nivel inicial para el Creador de personajes
            <select value={partida.nivel_inicio ?? ''} onChange={(e) => setPartida({ ...partida, nivel_inicio: e.target.value })}>
              <option value="">— sin definir (libre) —</option>
              <option value="0">Nivel 0 (Embudo / Gauntlet)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={String(n)}>Nivel {n}</option>)}
            </select>
          </label>
        </div>
        <div className="f" style={{ marginBottom: 10 }}>
          <span>Clases permitidas al crear PJ para esta mesa (sin tildar = todas permitidas)</span>
          <div className="row" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            {clases.map((c) => {
              const cur = parseAllowedClasses(partida) || []
              const on = cur.includes(c.id)
              return (
                <label key={c.id} className="row" style={{ gap: 5, cursor: 'pointer', padding: '4px 8px', border: '1px solid var(--line)', borderRadius: 8 }}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => {
                      const next = on ? cur.filter((x) => x !== c.id) : [...cur, c.id]
                      setPartida({ ...partida, clases_permitidas: serializeAllowedClasses(next) })
                    }}
                    style={{ width: 'auto', minHeight: 'auto' }}
                  />
                  <span>{c.nombre}{c.source === 'cs1' ? ' (CS1)' : c.source === 'cs2' ? ' (CS2)' : c.source === 'cs3' ? ' (CS3)' : ''}</span>
                </label>
              )
            })}
          </div>
        </div>
        <div className="mj-cols">
          <label className="f" style={{ justifyContent: 'center' }}>
            <span>Estado y permisos de mesa</span>
            <span className="row" style={{ gap: 8, marginTop: 6 }}>
              <input
                type="checkbox"
                checked={isTableLocked(partida)}
                onChange={(e) => setPartida(buildLockPartidaPatch(partida, e.target.checked))}
                style={{ width: 'auto', minHeight: 'auto' }}
              />
              <span>🔒 Bloquear inscripciones de jugadores</span>
            </span>
            <span className="row" style={{ gap: 8, marginTop: 6 }}>
              <input
                type="checkbox"
                checked={isCs1EnabledForTable(partida)}
                onChange={(e) => setPartida({ ...partida, cs1: e.target.checked ? 'si' : '' })}
                style={{ width: 'auto', minHeight: 'auto' }}
              />
              <span>🟣 Habilitar Cursed Scroll 1 (¡Diablería!) en esta mesa</span>
            </span>
            <span className="row" style={{ gap: 8, marginTop: 6 }}>
              <input
                type="checkbox"
                checked={isCs2EnabledForTable(partida)}
                onChange={(e) => setPartida({ ...partida, cs2: e.target.checked ? 'si' : '' })}
                style={{ width: 'auto', minHeight: 'auto' }}
              />
              <span>🏜 Habilitar Cursed Scroll 2 (Arenas Rojas) en esta mesa</span>
            </span>
            <span className="row" style={{ gap: 8, marginTop: 6 }}>
              <input
                type="checkbox"
                checked={isCs3EnabledForTable(partida)}
                onChange={(e) => setPartida({ ...partida, cs3: e.target.checked ? 'si' : '' })}
                style={{ width: 'auto', minHeight: 'auto' }}
              />
              <span>❄ Habilitar Cursed Scroll 3 (Sol de Medianoche) en esta mesa</span>
            </span>
            <span className="row" style={{ gap: 8, marginTop: 6 }}>
              <input
                type="checkbox"
                checked={arePlayerSubmissionsEnabled(partida)}
                onChange={(e) => setPartida({ ...partida, envios_pj: e.target.checked ? 'si' : '' })}
                style={{ width: 'auto', minHeight: 'auto' }}
              />
              <span>📥 Permitir que jugadores envíen PJs desde el Creador (requiere aprobación del MJ)</span>
            </span>
          </label>
        </div>
        <label className="f">📢 Anuncio / Banner de sesión (visible para todos arriba de la mesa)
          <input value={partida.anuncio || ''} onChange={(e) => setPartida({ ...partida, anuncio: e.target.value })} placeholder="Ej: Sesión 3 este viernes 21 hs · ¡Traer lápiz y dados!" />
        </label>
        <label className="f">Descripción / Gancho de aventura
          <textarea className="notas" rows="2" value={partida.descripcion} onChange={(e) => setPartida({ ...partida, descripcion: e.target.value })} />
        </label>
        <div className="mj-cols">
          <label className="f">Imagen de portada (URL o link de Drive)
            <input value={partida.portada || ''} onChange={(e) => setPartida({ ...partida, portada: e.target.value })} placeholder="https://drive.google.com/..." />
          </label>
          <label className="f">Link de la mesa (Discord / Owlbear / Roll20)
            <input value={partida.link || ''} onChange={(e) => setPartida({ ...partida, link: e.target.value })} placeholder="https://discord.gg/..." />
          </label>
        </div>
        <div className="mj-cols">
          <label className="f">Tono / Estilo
            <input value={partida.tono || ''} onChange={(e) => setPartida({ ...partida, tono: e.target.value })} placeholder="Fantasía oscura · Exploración letal" />
          </label>
          <label className="f">Duración estimada
            <input value={partida.duracion || ''} onChange={(e) => setPartida({ ...partida, duracion: e.target.value })} placeholder="1 sesión (~3–4 horas)" />
          </label>
        </div>
        <label className="f">Briefing / Reglas de la mesa (separá cada punto con « | » o salto de línea)
          <textarea className="notas" rows="2" value={partida.briefing || ''} onChange={(e) => setPartida({ ...partida, briefing: e.target.value })} />
        </label>
        <label className="f">📜 Reglas de la casa (opcional; separá con « | » o salto de línea)
          <textarea className="notas" rows="2" value={partida.reglas_casa || ''} onChange={(e) => setPartida({ ...partida, reglas_casa: e.target.value })} placeholder="Ej: Descanso corto recupera 1d4 PG | Se permiten clases de CS1" />
        </label>
        <label className="f">🔒 Notas privadas del MJ (solo visibles cuando estás logueado como Admin)
          <textarea className="notas" rows="2" value={partida.notas_mj || ''} onChange={(e) => setPartida({ ...partida, notas_mj: e.target.value })} placeholder="Resumen de sesión, tesoros pendientes, recordatorios secretos…" />
        </label>
        <div className="row">
          <button type="submit" className="btn" disabled={saving}>{saving ? 'Guardando en Google Sheet…' : '💾 Guardar partida en Google Sheet'}</button>
          {shareUrl && (
            <button type="button" className="btn ghost" onClick={() => copiar('link', shareUrl)}>
              {copiado === 'link' ? '✓ Link copiado' : '🔗 Copiar link para jugadores'}
            </button>
          )}
          {!url.trim() && <button type="button" className="btn ghost" onClick={resetDemo}>Reiniciar demo</button>}
        </div>
      </form>
    </section>
  )
}

function RepartoGrupalModal({ personajes, busy, onApply, cerrar }) {
  const activosConJug = personajes.filter((p) => !!String(p.jugador || '').trim()).map((p) => p.id)
  const [selIds, setSelIds] = useState(() => (activosConJug.length ? activosConJug : personajes.map((p) => p.id)))
  const [pxAdd, setPxAdd] = useState(0)
  const [goldMo, setGoldMo] = useState(0)
  const [splitGold, setSplitGold] = useState(true)

  const toggle = (id) => setSelIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  const preview = applyGroupRewards(personajes, selIds, { pxAdd, goldMo, splitGold })
  const hayCambios = (Number(pxAdd) > 0 || Number(goldMo) > 0) && preview.length > 0

  return createPortal(
    <div className="modal-bg" onClick={cerrar} role="dialog" aria-modal="true" aria-label="Repartir PX y Oro al grupo">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <div className="modal-bar">
          <h2 style={{ margin: 0, color: 'var(--accent)' }}>🏆 Repartir PX y Oro al grupo</h2>
          <button type="button" className="btn ghost sm" onClick={cerrar}>✕ Cerrar</button>
        </div>

        <div className="row" style={{ gap: 8, margin: '10px 0' }}>
          <button type="button" className="btn ghost sm" onClick={() => setSelIds(activosConJug)}>Solo con jugador ({activosConJug.length})</button>
          <button type="button" className="btn ghost sm" onClick={() => setSelIds(personajes.map((p) => p.id))}>Todos ({personajes.length})</button>
          <button type="button" className="btn ghost sm" onClick={() => setSelIds([])}>Ninguno</button>
        </div>

        <div className="reparto-list">
          {personajes.map((p) => {
            const on = selIds.includes(p.id)
            return (
              <label key={p.id} className={`reparto-item${on ? ' on' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => toggle(p.id)} style={{ width: 'auto', minHeight: 'auto' }} />
                <span><b>{p.nombre}</b>{p.jugador ? ` (${p.jugador})` : ''}</span>
                <span className="hint" style={{ marginLeft: 'auto' }}>PX: {parsePxNumber(p.px)} · {p.oro || '0 mo'}</span>
              </label>
            )
          })}
        </div>

        <div className="mj-cols" style={{ marginTop: 12 }}>
          <label className="f">+ PX para cada seleccionado
            <input type="number" min="0" value={pxAdd} onChange={(e) => setPxAdd(Math.max(0, parseInt(e.target.value, 10) || 0))} />
          </label>
          <label className="f">Oro a repartir (mo)
            <input type="number" min="0" step="0.5" value={goldMo} onChange={(e) => setGoldMo(Math.max(0, parseFloat(e.target.value) || 0))} />
          </label>
        </div>

        <label className="row" style={{ gap: 8, margin: '6px 0 12px', cursor: 'pointer' }}>
          <input type="checkbox" checked={splitGold} onChange={(e) => setSplitGold(e.target.checked)} style={{ width: 'auto', minHeight: 'auto' }} />
          <span>Dividir el pozo de oro equitativamente entre los {selIds.length} seleccionados (si se desmarca, cada uno recibe el monto entero)</span>
        </label>

        {hayCambios && (
          <div className="panel" style={{ padding: '10px 12px', marginBottom: 12 }}>
            <b>Vista previa:</b>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {preview.map((ch) => (
                <li key={ch.id}>
                  <b>{ch.updated.nombre}:</b>{' '}
                  {Number(pxAdd) > 0 && `PX ${ch.pxBefore} → ${ch.pxAfter}`}
                  {Number(pxAdd) > 0 && Number(goldMo) > 0 && ' · '}
                  {Number(goldMo) > 0 && `Oro ${fmtOro(ch.oroBefore)} → ${fmtOro(ch.oroAfter)}`}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="row">
          <button type="button" className="btn" disabled={!hayCambios || busy} onClick={() => onApply(preview)}>
            {busy ? 'Guardando en Google Sheet…' : `💾 Aplicar a ${preview.length} personajes`}
          </button>
          <button type="button" className="btn ghost" onClick={cerrar}>Cancelar</button>
        </div>
      </div>
    </div>,
    document.body
  )
}

function TableHomebrewModal({ published, saving, onSave, cerrar }) {
  const localMagic = loadHomebrew().magic || []
  const pool = mergeHomebrewMagic(localMagic, published)
  const [selIds, setSelIds] = useState(() => published.map((m) => m.id))

  const toggle = (id) => setSelIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  const chosen = pool.filter((m) => selIds.includes(m.id))

  return createPortal(
    <div className="modal-bg" onClick={cerrar} role="dialog" aria-modal="true" aria-label="Publicar Objetos Mágicos Homebrew de la mesa">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <div className="modal-bar">
          <h2 style={{ margin: 0, color: 'var(--accent)' }}>✨ Objetos Mágicos Homebrew de la mesa</h2>
          <button type="button" className="btn ghost sm" onClick={cerrar}>✕ Cerrar</button>
        </div>
        <p className="hint" style={{ margin: '8px 0 12px' }}>
          Elegí qué objetos mágicos creados en <b>MJ → Homebrew</b> querés publicar en esta mesa. Se guardan en tu Google Sheet y aparecen automáticamente para tus jugadores en la Mesa, Tesoros y el Creador.
        </p>

        {pool.length === 0 ? (
          <div className="panel" style={{ padding: '14px', marginBottom: 12 }}>
            <p style={{ margin: 0 }}>Todavía no creaste objetos mágicos propios.</p>
            <p className="hint" style={{ margin: '6px 0 0' }}>
              Andá a <Link to="/mj" onClick={cerrar}>MJ → Homebrew</Link> para crear un objeto mágico y luego volvé acá para publicarlo en tu mesa.
            </p>
          </div>
        ) : (
          <div className="reparto-list" style={{ marginBottom: 14 }}>
            {pool.map((m) => {
              const on = selIds.includes(m.id)
              return (
                <label key={m.id} className={`reparto-item${on ? ' on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(m.id)} style={{ width: 'auto', minHeight: 'auto' }} />
                  <div>
                    <b>{m.nombre}</b>
                    {m.desc && <div className="hint" style={{ fontSize: '.82rem' }}>{m.desc}</div>}
                  </div>
                </label>
              )
            })}
          </div>
        )}

        <div className="row">
          <button type="button" className="btn" disabled={saving || pool.length === 0} onClick={() => onSave(chosen)}>
            {saving ? 'Publicando en Google Sheet…' : `💾 Publicar (${chosen.length}) en la mesa`}
          </button>
          {published.length > 0 && (
            <button type="button" className="btn ghost" disabled={saving} onClick={() => onSave([])}>Quitar todos</button>
          )}
          <button type="button" className="btn ghost" onClick={cerrar}>Cancelar</button>
        </div>
      </div>
    </div>,
    document.body
  )
}
