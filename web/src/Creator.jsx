import { useEffect, useRef, useState } from 'react'
import { printConTitulo, tituloPersonaje } from './printTitle'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { linajes, trasfondos as coreTrasfondos, alineamientos, deidades, idiomasPopulares, idiomasRaros, idiomasBase, nombres, dadoVida as coreDadoVida, mod, equipoBasico, kitIncursor, armaduras, armasPermitidas as coreArmasPermitidas, armadurasPermitidas as coreArmadurasPermitidas, fmtPrecio, fmtOro, tituloDe as coreTituloDe } from './data'
import treasures from './treasures.json'
import { cs1ArmadurasPermitidas, cs1ArmasPermitidas, cs1DadoVida, cs1Familiares, cs1MagicItems, cs1Patrones, cs1TitulosNivel, cs1Trasfondos } from './cs1Data'
import { cs2ArmadurasPermitidas, cs2ArmasPermitidas, cs2DadoVida, cs2DonesLotoNegro, cs2MagicItems, cs2TitulosNivel } from './cs2Data'
import { cs3ArmadurasPermitidas, cs3ArmasPermitidas, cs3DadoVida, cs3Deidades, cs3MagicItems, cs3TitulosNivel, cs3Trasfondos } from './cs3Data'
import { getAllArmaduras, getAllArmas, getAllClases, getAllDeidades, getArmaduras, getArmas, getClases, getDeidades, getMagicItems, getSpells, getTrasfondos, loadSupplements, saveSupplements, useSupplements } from './supplements'
import SupplementToggle from './SupplementToggle'
import PrintSheet from './PrintSheet'
import { LOBBY_CONFIG } from './lobbyConfig'
import { MESA_PRESET_KEY } from './lobbyAdmin'
import { fmtMod, getHapticPref, rollAttack, rollD20, rollSpell, setHapticPref, splitDamageOptions, vibrate } from './dice'
import { loadHomebrew, loadTableHomebrewMagic, mergeHomebrewMagic } from './homebrew'
import { useAuth } from './auth'
import { deleteCloudCharacter, onRosterChange, saveCloudCharacter } from './userCloud'
import { IconBellOff, IconBook, IconClover, IconD20, IconDownload, IconFolder, IconLink, IconPrint, IconSave, IconSkull, IconSparkles, IconUndo, IconUpload, IconVibrate } from './Icons'
import { characterSpellDeck } from './cardDeck'
import ItemCardsModal from './ItemCardsModal'
import { normalizarPj, REGLAS_DEF, reglasDe, pgCalcular, pgNivel, pgHistorial, habilidadesPj, validarEquipo, caConfiguraciones, furtivoPorArma, lanzamiento, validarPersonaje, primeraFrase } from './pjReglas'

const clases = getAllClases()
const allArmas = getAllArmas()
const allArmaduras = getAllArmaduras()
const allDeidades = getAllDeidades()
const spells = getSpells({ cs1: true, cs3: true })
const dadoVida = { ...coreDadoVida, ...cs1DadoVida, ...cs2DadoVida, ...cs3DadoVida }
const armasPermitidas = { ...coreArmasPermitidas, ...cs1ArmasPermitidas, ...cs2ArmasPermitidas, ...cs3ArmasPermitidas }
const armadurasPermitidas = { ...coreArmadurasPermitidas, ...cs1ArmadurasPermitidas, ...cs2ArmadurasPermitidas, ...cs3ArmadurasPermitidas }
const cs1TrasfondosObj = cs1Trasfondos.map(([nombre, detalle]) => ({ nombre, detalle, source: 'cs1' }))
const cs3TrasfondosObj = cs3Trasfondos.map(([nombre, detalle]) => ({ nombre, detalle, source: 'cs3' }))
const trasfondos = [...coreTrasfondos, ...cs1TrasfondosObj, ...cs3TrasfondosObj]
const todosMagicos = () => [...mergeHomebrewMagic(loadHomebrew().magic, loadTableHomebrewMagic()), ...treasures.magic, ...cs1MagicItems, ...cs2MagicItems, ...cs3MagicItems]

const spellListKey = (claseId) => (claseId === 'caballero-san-ydris' ? 'bruja' : claseId)

function tituloDe(claseId, al, nivel) {
  const tabla = cs1TitulosNivel[claseId] || cs2TitulosNivel[claseId] || cs3TitulosNivel[claseId]
  if (tabla) {
    const col = al === 'Legal' ? 0 : al === 'Neutral' ? 1 : 2
    const idx = Math.min(4, Math.max(0, Math.floor((nivel - 1) / 2)))
    return tabla[idx]?.[col] || ''
  }
  return coreTituloDe(claseId, al, nivel)
}

function idiomasFijosDe(pj) {
  const base = [...(idiomasBase[pj.linaje] || [])]
  if (pj.clase === 'caballero-san-ydris') base.push('Infernal')
  if (pj.clase === 'bruja') base.push('Infernal', 'Primordial', 'Silvano')
  if (pj.clase === 'ras-godai') base.push('Infernal')
  return [...new Set(base)]
}

const STATS = [['fue', 'Fuerza'], ['des', 'Destreza'], ['con', 'Constitución'], ['int', 'Inteligencia'], ['sab', 'Sabiduría'], ['car', 'Carisma']]
const KEY = 'sombraoscura_pj_v1'
const ROSTER_KEY = 'sombraoscura_pjs_v1'
const d = (n) => 1 + Math.floor(Math.random() * n)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`)
const rollStat = () => d(6) + d(6) + d(6)

function recomendarSegunStats(stats, suppsOrCs1 = false, allowedClasses = null) {
  const includeCs1 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs1 : !!suppsOrCs1
  const includeCs2 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs2 : false
  const includeCs3 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs3 : false
  const puntClaseAll = [
    { id: 'guerrero', score: Math.max(stats.fue, stats.des) + (stats.con - 10) * 0.25, razon: stats.fue >= stats.des ? `FUE ${stats.fue}` : `DES ${stats.des}` },
    { id: 'ladron', score: stats.des + (stats.car - 10) * 0.15, razon: `DES ${stats.des}` },
    { id: 'mago', score: stats.int + 0.1, razon: `INT ${stats.int}` },
    { id: 'sacerdote', score: stats.sab + (stats.fue - 10) * 0.1, razon: `SAB ${stats.sab}` },
    ...(includeCs1 || (allowedClasses && allowedClasses.some((id) => ['caballero-san-ydris', 'brujo', 'bruja'].includes(id)))
      ? [
        { id: 'caballero-san-ydris', score: stats.fue + (stats.car - 10) * 0.25, razon: `FUE ${stats.fue} · CAR ${stats.car}` },
        { id: 'brujo', score: Math.max(stats.fue, stats.des, stats.car) + (stats.con - 10) * 0.15, razon: `CAR ${stats.car}` },
        { id: 'bruja', score: stats.car + 0.15, razon: `CAR ${stats.car}` },
      ]
      : []),
    ...(includeCs2 || (allowedClasses && allowedClasses.some((id) => ['jinete-desierto', 'luchador-foso', 'ras-godai'].includes(id)))
      ? [
        { id: 'jinete-desierto', score: Math.max(stats.fue, stats.des) + (stats.con - 10) * 0.2, razon: stats.fue >= stats.des ? `FUE ${stats.fue}` : `DES ${stats.des}` },
        { id: 'luchador-foso', score: stats.fue + (stats.con - 10) * 0.3, razon: `FUE ${stats.fue} · CON ${stats.con}` },
        { id: 'ras-godai', score: stats.des + (stats.fue - 10) * 0.15, razon: `DES ${stats.des}` },
      ]
      : []),
    ...(includeCs3 || (allowedClasses && allowedClasses.some((id) => ['lobo-de-mar', 'vidente'].includes(id)))
      ? [
        { id: 'lobo-de-mar', score: stats.fue + (stats.con - 10) * 0.25, razon: `FUE ${stats.fue} · CON ${stats.con}` },
        { id: 'vidente', score: stats.sab + 0.15, razon: `SAB ${stats.sab}` },
      ]
      : []),
  ]
  const puntClase = (allowedClasses?.length ? puntClaseAll.filter((c) => allowedClasses.includes(c.id)) : puntClaseAll)
    .sort((a, b) => b.score - a.score)

  const mejorClase = puntClase[0].id
  const clasesRec = new Set(puntClase.filter((c) => c.score >= puntClase[0].score - 1).map((c) => c.id))

  const puntLin = [
    { id: 'semiorco', score: stats.fue * 1.15 + (mejorClase === 'guerrero' ? 2 : 0) },
    { id: 'enano', score: stats.con * 1.1 + (mejorClase === 'guerrero' || mejorClase === 'sacerdote' ? 2 : 0) },
    { id: 'elfo', score: Math.max(stats.int, stats.des, stats.sab) * 1.1 + (mejorClase === 'mago' ? 2.5 : 0) },
    { id: 'goblin', score: stats.des * 1.05 + (mejorClase === 'ladron' ? 2 : 0) },
    { id: 'mediano', score: stats.des * 1.05 + (mejorClase === 'ladron' ? 2 : 0) },
    { id: 'humano', score: 13.5 },
  ].sort((a, b) => b.score - a.score)

  return {
    mejorClase,
    clasesRec,
    razonClase: Object.fromEntries(puntClase.map((c) => [c.id, c.razon])),
    linajesRec: new Set(puntLin.slice(0, 2).map((l) => l.id)),
    topLinajes: puntLin.slice(0, 2).map((l) => l.id),
  }
}

function completarSegunStats(pjActual, nivel = 1, suppsOrCs1 = false, allowedClasses = null) {
  const includeCs1 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs1 : !!suppsOrCs1
  const stats = { ...pjActual.stats }
  const m = Object.fromEntries(STATS.map(([k]) => [k, mod(stats[k])]))
  const rec = recomendarSegunStats(stats, suppsOrCs1, allowedClasses)
  const clase = rec.mejorClase
  const linaje = pick(rec.topLinajes)
  const cl = clases.find((c) => c.id === clase)
  const alineamiento = pjActual.alineamiento || pick(alineamientos).nombre
  const deiPool = clase === 'sacerdote' ? deidades.filter((x) => x.al === alineamiento) : deidades
  const deidadOk = pjActual.deidad && deiPool.some((x) => x.nombre === pjActual.deidad)
  const deidad = deidadOk ? pjActual.deidad : (clase === 'sacerdote' || Math.random() < 0.6 ? pick(deiPool).nombre : '')
  const nombre = pjActual.nombre || pick(nombres[linaje])
  const trasPool = includeCs1 ? trasfondos : coreTrasfondos
  const trasfondo = pjActual.trasfondo || pick(trasPool).nombre

  // PG exactos (CON solo en Nv. 1)
  const dv = dadoVida[clase]
  const enano = linaje === 'enano'
  const pgRes = pgCalcular({ nivel, dv, enano, conMod: m.con, reglas: reglasDe(pjActual) })
  const { pg, hist: pgHist } = pgRes

  // Talentos
  const nTal = Math.ceil(nivel / 2) + (linaje === 'humano' ? 1 : 0)
  const talentos = []
  for (let i = 0; i < nTal; i++) {
    const r = d(6) + d(6)
    const fila = cl.talentos.find(([rg]) => { const [a, b] = rg.split('-').map(Number); return r >= a && r <= (b ?? a) })
    talentos.push({ tirada: r, texto: fila[1] })
  }

  // Idiomas sin repetidos
  const ya = new Set(idiomasFijosDe({ linaje, clase }))
  const idiomas = slotsIdioma({ linaje, clase }).map((s) => {
    const pool = s.op.filter((o) => !ya.has(o))
    const elegido = pool.length ? pick(pool) : ''
    if (elegido) ya.add(elegido)
    return elegido
  })

  // Equipo sinérgico según stats + clase
  let armaId = 'daga'
  if (clase === 'guerrero') armaId = stats.des > stats.fue ? pick(['arcolargo', 'cortaesp']) : pick(['larga', 'hacha', 'martillo'])
  else if (clase === 'ladron') armaId = pick(['daga', 'arcocorto', 'cortaesp'])
  else if (clase === 'mago' || clase === 'bruja') armaId = stats.des > stats.fue ? 'daga' : 'baston'
  else if (clase === 'sacerdote' || clase === 'brujo') armaId = stats.fue >= 12 ? pick(['maza', 'larga']) : 'maza'
  else if (clase === 'caballero-san-ydris') armaId = pick(['larga', 'bastarda', 'maza'])
  else if (clase === 'jinete-desierto') armaId = pick(['cimitarra', 'lanza', 'pica', 'arcocorto'])
  else if (clase === 'luchador-foso') armaId = stats.fue >= stats.des ? pick(['larga', 'hacha', 'lucero', 'cimitarra']) : pick(['cimitarra', 'cortaesp'])
  else if (clase === 'ras-godai') armaId = pick(['cimitarra', 'cadenapuas', 'daga', 'cerbatana'])
  else if (clase === 'lobo-de-mar') armaId = pick(['hacha', 'hachamano', 'larga', 'lanza'])
  else if (clase === 'vidente') armaId = pick(['bastoncs3', 'baston', 'lanza', 'daga'])

  const pAm = armadurasPermitidas[clase]
  const puedeCuero = !pAm || pAm.includes('gambeson')
  const items = [
    { k: 'kit', id: 'kit', cant: 1, gratis: true },
    { k: 'arma', id: armaId, cant: 1, gratis: true },
    ...(puedeCuero ? [{ k: 'armadura', id: 'gambeson', cant: 1, eq: true, gratis: true }] : []),
  ]

  // Conjuros
  let conjuros = []
  const spKey = spellListKey(clase)
  if (cl.conjuros) {
    const conocidos = cl.conjuros.filas[nivel - 1].slice(1).map((x) => (x === '-' ? 0 : x))
    const deClase = spells.filter((s) => s.circulos[spKey] && !(clase === 'sacerdote' && s.id === 'expulsar-no-muertos'))
    for (let c = 1; c <= 5; c++) {
      if (!conocidos[c - 1]) continue
      const pool = deClase.filter((s) => s.circulos[spKey] === c).sort(() => Math.random() - 0.5)
      conjuros = conjuros.concat(pool.slice(0, conocidos[c - 1]).map((s) => s.id))
    }
  }

  const patronObj = clase === 'brujo' ? pick(cs1Patrones) : null
  const patron = patronObj ? patronObj.id : ''
  const bendiciones = patronObj ? (() => {
    const r = d(6) + d(6)
    const fila = patronObj.bendiciones.find(([rg]) => { const [a, b] = rg.split('-').map(Number); return r >= a && r <= (b ?? a) })
    return [{ tirada: r, texto: fila[1] }]
  })() : []
  const familiar = clase === 'bruja' ? pick(cs1Familiares).id : ''
  const montura = clase === 'jinete-desierto' ? pick(['Camello', 'Caballo común']) : ''
  const monturaCaracter = clase === 'jinete-desierto' ? pick(['Fiable', 'Adorable']) : ''
  const donesLoto = clase === 'ras-godai' ? (() => {
    const r = d(12)
    return [{ tirada: r, texto: cs2DonesLotoNegro[r - 1][1] }]
  })() : []

  const maestrias = clase === 'guerrero' ? [armaId] : []
  const audacia = clase === 'guerrero' ? (stats.fue >= stats.des ? 'Fuerza' : 'Destreza') : ''
  const tieneConjAhora = cl.conjuros && cl.conjuros.filas[nivel - 1].slice(1).some((x) => x !== '-')
  const agudeza = linaje === 'elfo' ? (tieneConjAhora ? 'conjuros' : 'distancia') : ''
  const ultimoPaso = tieneConjAhora ? 7 : 6

  return {
    ...nuevo(),
    uid: pjActual.uid || uid(),
    imagen: pjActual.imagen || '',
    paso: ultimoPaso,
    modo: pjActual.modo,
    stats,
    tirados: true,
    linaje, clase, nombre, trasfondo, alineamiento, deidad,
    patron, bendiciones, familiar, montura, monturaCaracter, donesLoto,
    nivel, pg, pgHist, pgDet: pgRes.det, pgLog: pgRes.log,
    reglas: reglasDe(pjActual),
    talentos, maestria: maestrias[0] || '', maestrias, audacia, agudeza,
    idiomas, oro0: 500, items, conjuros,
  }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

function resolverRetrato(raw, fallback) {
  const s = String(raw || '').trim()
  if (!s) return fallback || ''
  if (/^data:image\//i.test(s)) return s
  if (/^https?:\/\//i.test(s)) {
    const gd = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([a-zA-Z0-9_-]+)/i)
    return gd ? `https://drive.google.com/thumbnail?id=${gd[1]}&sz=w600` : s
  }
  return fallback || ''
}

function leerImagenArchivo(file, cb) {
  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const max = 560
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      cb(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.src = reader.result
  }
  reader.readAsDataURL(file)
}

function cargarLista() {
  try { const a = JSON.parse(localStorage.getItem(ROSTER_KEY)); return Array.isArray(a) ? a : [] } catch { return [] }
}

const EQUIPO_NV0 = [
  { k: 'basico', id: 'abrojos' },
  { k: 'basico', id: 'aceite' },
  { k: 'basico', id: 'antorcha' },
  { k: 'arco0', id: 'arcocorto' },
  { k: 'basico', id: 'clavos' },
  { k: 'basico', id: 'cuerda' },
  { k: 'arma', id: 'daga' },
  { k: 'basico', id: 'gancho' },
  { k: 'arma', id: 'garrote' },
  { k: 'basico', id: 'palanca' },
  { k: 'basico', id: 'pedernal' },
  { k: 'basico', id: 'pertiga' },
]

function generarNivel0() {
  let stats
  do { stats = Object.fromEntries(STATS.map(([k]) => [k, rollStat()])) } while (Math.max(...Object.values(stats)) <= 14)
  const m = Object.fromEntries(STATS.map(([k]) => [k, mod(stats[k])]))
  const rLin = d(12)
  const linaje = rLin <= 4 ? 'humano' : rLin <= 6 ? 'elfo' : rLin <= 8 ? 'enano' : rLin <= 10 ? 'mediano' : rLin === 11 ? 'semiorco' : 'goblin'
  const nombre = pick(nombres[linaje])
  const trasfondo = pick(trasfondos).nombre
  const alineamiento = pick(alineamientos).nombre
  const enano = linaje === 'enano'
  const pg = Math.max(1, m.con) + (enano ? 2 : 0)
  const cantObj = d(4)
  const items = []
  for (let i = 0; i < cantObj; i++) {
    const it = pick(EQUIPO_NV0)
    if (it.k === 'arco0') {
      const ex = items.find((x) => x.k === 'arma' && x.id === 'arcocorto')
      if (ex) ex.cant += 1
      else items.push({ k: 'arma', id: 'arcocorto', cant: 1, gratis: true })
      items.push({ k: 'custom', id: uid(), nombre: 'Flechas (5)', esp: 0, cant: 1, gratis: true })
    } else if (it.k === 'custom') items.push({ k: 'custom', id: uid(), nombre: it.nombre, esp: 1, cant: 1, gratis: true })
    else {
      const ex = items.find((x) => x.k === it.k && x.id === it.id)
      if (ex) ex.cant += 1
      else items.push({ k: it.k, id: it.id, cant: 1, gratis: true })
    }
  }
  const ya = new Set(idiomasBase[linaje] || [])
  const idiomas = linaje === 'humano' ? [pick(idiomasPopulares.filter((o) => !ya.has(o)))] : []
  return {
    ...nuevo(),
    paso: 6,
    modo: 'dados',
    stats, tirados: true,
    linaje, clase: '', nombre, trasfondo, alineamiento, deidad: '',
    nivel: 0, pg, pgHist: [], pgLog: `Nivel 0: mod. CON (${sgn(m.con)}, mín. 1)${enano ? ' +2 enano' : ''} = ${pg} · ${cantObj} objeto${cantObj > 1 ? 's' : ''} (1d4)`,
    talentos: [], idiomas, oro0: 0, items, conjuros: [],
  }
}

function generarAzar(nivel = 1, suppsOrCs1 = false, allowedClasses = null) {
  if (nivel === 0) return generarNivel0()
  const includeCs1 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs1 : !!suppsOrCs1
  const includeCs2 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs2 : false
  const includeCs3 = typeof suppsOrCs1 === 'object' ? !!suppsOrCs1?.cs3 : false
  // 3d6 en orden (re-tira automáticamente si ningún valor supera 14, como el manual)
  let stats
  do { stats = Object.fromEntries(STATS.map(([k]) => [k, rollStat()])) } while (Math.max(...Object.values(stats)) <= 14)
  const m = Object.fromEntries(STATS.map(([k]) => [k, mod(stats[k])]))

  // Tabla d12 de linaje del manual (1-4 Humano, 5-6 Elfo, 7-8 Enano, 9-10 Mediano, 11 Semiorco, 12 Goblin)
  const rLin = d(12)
  const linaje = rLin <= 4 ? 'humano' : rLin <= 6 ? 'elfo' : rLin <= 8 ? 'enano' : rLin <= 10 ? 'mediano' : rLin === 11 ? 'semiorco' : 'goblin'
  const clasePool = allowedClasses?.length
    ? allowedClasses
    : getClases({ cs1: includeCs1, cs2: includeCs2, cs3: includeCs3 }).map((c) => c.id)
  const clase = pick(clasePool)
  const cl = clases.find((c) => c.id === clase)
  const alineamiento = pick(alineamientos).nombre
  const deiPool = clase === 'sacerdote' ? deidades.filter((x) => x.al === alineamiento) : deidades
  const deidad = clase === 'sacerdote' || Math.random() < 0.6 ? pick(deiPool).nombre : ''
  const nombre = pick(nombres[linaje])
  const trasfondo = pick(includeCs1 ? trasfondos : coreTrasfondos).nombre

  // PG por nivel: CON solo en Nv. 1; Nv. 2+ solo dado de clase (enano: ventaja + 2 inicial)
  const dv = dadoVida[clase]
  const enano = linaje === 'enano'
  const pgRes = pgCalcular({ nivel, dv, enano, conMod: m.con, reglas: REGLAS_DEF })
  const { pg, hist: pgHist } = pgRes

  // Talentos 2d6
  const nTal = Math.ceil(nivel / 2) + (linaje === 'humano' ? 1 : 0)
  const talentos = []
  for (let i = 0; i < nTal; i++) {
    const r = d(6) + d(6)
    const fila = cl.talentos.find(([rg]) => { const [a, b] = rg.split('-').map(Number); return r >= a && r <= (b ?? a) })
    talentos.push({ tirada: r, texto: fila[1] })
  }

  // Idiomas adicionales sin repetidos
  const ya = new Set(idiomasFijosDe({ linaje, clase }))
  const idiomas = slotsIdioma({ linaje, clase }).map((s) => {
    const pool = s.op.filter((o) => !ya.has(o))
    const elegido = pool.length ? pick(pool) : ''
    if (elegido) ya.add(elegido)
    return elegido
  })

  // Equipo rápido (regla de PJ aleatorio del manual: kit + arma + gambesón si puede + 5 mo)
  const pAr = armasPermitidas[clase], pAm = armadurasPermitidas[clase]
  const armasPool = getArmas({
    cs2: includeCs2 || ['jinete-desierto', 'luchador-foso', 'ras-godai'].includes(clase),
    cs3: includeCs3 || ['lobo-de-mar', 'vidente'].includes(clase),
  })
  const armasOk = armasPool.filter((a) => !pAr || pAr.includes(a.id))
  const puedeCuero = !pAm || pAm.includes('gambeson')
  const items = [
    { k: 'kit', id: 'kit', cant: 1, gratis: true },
    { k: 'arma', id: pick(armasOk).id, cant: 1, gratis: true },
    ...(puedeCuero ? [{ k: 'armadura', id: 'gambeson', cant: 1, eq: true, gratis: true }] : []),
  ]

  // Conjuros al azar para mago / sacerdote / bruja / caballero (nv. 3+)
  let conjuros = []
  const spKey = spellListKey(clase)
  if (cl.conjuros) {
    const conocidos = cl.conjuros.filas[nivel - 1].slice(1).map((x) => (x === '-' ? 0 : x))
    const deClase = spells.filter((s) => s.circulos[spKey] && !(clase === 'sacerdote' && s.id === 'expulsar-no-muertos'))
    for (let c = 1; c <= 5; c++) {
      if (!conocidos[c - 1]) continue
      const pool = deClase.filter((s) => s.circulos[spKey] === c).sort(() => Math.random() - 0.5)
      conjuros = conjuros.concat(pool.slice(0, conocidos[c - 1]).map((s) => s.id))
    }
  }

  const patronObj = clase === 'brujo' ? pick(cs1Patrones) : null
  const patron = patronObj ? patronObj.id : ''
  const bendiciones = patronObj ? (() => {
    const r = d(6) + d(6)
    const fila = patronObj.bendiciones.find(([rg]) => { const [a, b] = rg.split('-').map(Number); return r >= a && r <= (b ?? a) })
    return [{ tirada: r, texto: fila[1] }]
  })() : []
  const familiar = clase === 'bruja' ? pick(cs1Familiares).id : ''
  const montura = clase === 'jinete-desierto' ? pick(['Camello', 'Caballo común']) : ''
  const monturaCaracter = clase === 'jinete-desierto' ? pick(['Fiable', 'Adorable']) : ''
  const donesLoto = clase === 'ras-godai' ? (() => {
    const r = d(12)
    return [{ tirada: r, texto: cs2DonesLotoNegro[r - 1][1] }]
  })() : []

  const maestria = clase === 'guerrero' ? items.find((it) => it.k === 'arma')?.id || '' : ''
  const maestrias = maestria ? [maestria] : []
  const audacia = clase === 'guerrero' ? (m.fue >= m.des ? 'Fuerza' : 'Destreza') : ''
  const tieneConjAhora = cl.conjuros && cl.conjuros.filas[nivel - 1].slice(1).some((x) => x !== '-')
  const agudeza = linaje === 'elfo' ? (tieneConjAhora ? 'conjuros' : 'distancia') : ''

  const ultimoPaso = tieneConjAhora ? 7 : 6
  return {
    ...nuevo(),
    paso: ultimoPaso,
    modo: 'dados',
    stats, tirados: true,
    linaje, clase, nombre, trasfondo, alineamiento, deidad,
    patron, bendiciones, familiar, montura, monturaCaracter, donesLoto,
    nivel, pg, pgHist, pgDet: pgRes.det, pgLog: pgRes.log,
    talentos, maestria, maestrias, audacia, agudeza, idiomas, oro0: 500, items, conjuros,
  }
}

const nuevo = () => ({
  uid: uid(),
  paso: 0, modo: 'dados', nombre: '', imagen: '',
  stats: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, tirados: false,
  linaje: '', clase: '', trasfondo: '', alineamiento: '', deidad: '',
  patron: '', bendiciones: [], familiar: '', familiarNombre: '', montura: '', monturaCaracter: '', donesLoto: [],
  idiomas: [], talentos: [], maestria: '', maestrias: [], audacia: '', agudeza: '', bonos: { atq: 0, ca: 0, conj: 0 },
  pg: 0, pgHist: [], pgDet: [], pgLog: '', reglas: { ...REGLAS_DEF }, notas: '', oro0: null, items: [], nivel: 1, conjuros: [],
})

function encodePj(pj) {
  const clean = { ...pj }
  delete clean.uid
  delete clean.guardadoEn
  delete clean.pgLog
  delete clean._compartido
  if (/^data:image\//i.test(clean.imagen || '')) clean.imagen = ''
  const bytes = new TextEncoder().encode(JSON.stringify(clean))
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodePj(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

function cargar() {
  try {
    const imp = sessionStorage.getItem('sombraoscura_import_pj_v1')
    if (imp) {
      sessionStorage.removeItem('sombraoscura_import_pj_v1')
      const parsed = JSON.parse(imp)
      if (parsed && parsed.stats) {
        return { ...nuevo(), ...parsed, uid: uid(), _compartido: true, _desdeMesa: true }
      }
    }
  } catch { }
  try {
    const qStr = window.location.hash.split('?')[1] || window.location.search.slice(1)
    const pjParam = new URLSearchParams(qStr).get('pj')
    if (pjParam) {
      const parsed = decodePj(pjParam)
      if (parsed && parsed.stats) {
        const cl = clases.find((c) => c.id === parsed.clase)
        return { ...nuevo(), ...parsed, uid: uid(), paso: cl?.conjuros ? 7 : 6, _compartido: true }
      }
    }
  } catch { }
  try { return { ...nuevo(), ...JSON.parse(localStorage.getItem(KEY)) } } catch { return nuevo() }
}

// idiomas extra que debe elegir el personaje: [{etiqueta, opciones}]
function slotsIdioma(pj) {
  const s = []
  if (pj.linaje === 'humano') s.push({ et: 'Idioma popular adicional (humano)', op: idiomasPopulares })
  if (pj.clase === 'mago') {
    s.push({ et: 'Idioma popular (mago) 1', op: idiomasPopulares }, { et: 'Idioma popular (mago) 2', op: idiomasPopulares },
      { et: 'Idioma raro (mago) 1', op: idiomasRaros }, { et: 'Idioma raro (mago) 2', op: idiomasRaros })
  }
  if (pj.clase === 'sacerdote') s.push({ et: 'Idioma (sacerdote)', op: ['Celestial', 'Infernal', 'Primordial'] })
  if (pj.clase === 'brujo') s.push({ et: 'Idioma (brujo)', op: ['Celestial', 'Infernal', 'Dracónido', 'Primordial', 'Silvano'] })
  return s
}

export const itemInfo = (it) => {
  if (it.k === 'kit') return kitIncursor
  if (it.k === 'arma') return allArmas.find((x) => x.id === it.id)
  if (it.k === 'armadura') return allArmaduras.find((x) => x.id === it.id)
  if (it.k === 'custom') return { nombre: it.nombre, espacios: it.esp ?? 1, precio: 0, gratis: (it.esp ?? 1) === 0 }
  if (it.k === 'magico') {
    const m = todosMagicos().find((x) => x.id === it.id)
    return m ? { nombre: `✨ ${m.nombre}`, espacios: 1, precio: 0, magic: m } : null
  }
  return equipoBasico.find((x) => x.id === it.id)
}
function espaciosItem(it, mochilaGratisUsada = false) {
  const i = itemInfo(it); if (!i) return 0
  if (it.k === 'kit') return 7 * it.cant
  if (it.k === 'basico') return Math.max(0, Math.ceil(it.cant / i.por) - (i.gratis && !mochilaGratisUsada ? 1 : 0))
  if (it.k === 'custom') return (it.esp ?? 1) * it.cant
  return (i.espacios || 1) * it.cant
}
const precioItem = (it) => (it.gratis ? 0 : (itemInfo(it)?.precio || 0) * it.cant)

export function derivados(pj) {
  const m = Object.fromEntries(STATS.map(([k]) => [k, mod(pj.stats[k])]))
  const cl = clases.find((c) => c.id === pj.clase)
  const nivel = pj.nivel ?? 1
  const esNv0 = nivel === 0 || !pj.clase
  const nTal = esNv0 ? 0 : Math.ceil(nivel / 2) + (pj.linaje === 'humano' ? 1 : 0)
  const conocidos = !esNv0 && cl?.conjuros ? cl.conjuros.filas[nivel - 1].slice(1).map((x) => (x === '-' ? 0 : x)) : [0, 0, 0, 0, 0]
  const tieneConjuros = conocidos.some((n) => n > 0)
  const atributoConj = esNv0
    ? null
    : pj.clase === 'mago'
      ? 'int'
      : pj.clase === 'sacerdote' || pj.clase === 'vidente'
        ? 'sab'
        : pj.clase === 'bruja' || (pj.clase === 'caballero-san-ydris' && tieneConjuros)
          ? 'car'
          : null
  const extraPosesion = (pj.talentos || []).filter((t) => /posesi[oó]n demon[ií]aca.*\+1/i.test(t.texto || '')).length
  const posesionBonus = pj.clase === 'caballero-san-ydris' && !esNv0 ? 1 + Math.floor(nivel / 2) + extraPosesion : 0
  const patronObj = pj.clase === 'brujo' ? cs1Patrones.find((p) => p.id === pj.patron) || null : null
  const familiarObj = pj.clase === 'bruja' ? cs1Familiares.find((f) => f.id === pj.familiar) || null : null
  const monturaBonusCA = pj.clase === 'jinete-desierto' && !esNv0 ? Math.floor(nivel / 2) : 0
  const items = pj.items || []
  const arm = items.map((it) => ({ it, a: allArmaduras.find((x) => x.id === it.id) })).filter((x) => x.it.k === 'armadura' && x.it.eq && x.a)
  const cuerpo = arm.find((x) => !x.a.escudo)?.a
  const escudo = arm.find((x) => x.a.escudo)?.a
  const bonos = { atq: 0, ca: 0, conj: 0, ...(pj.bonos || {}) }
  const ca = (cuerpo ? cuerpo.base + (cuerpo.des ? m.des : 0) : 10 + m.des) + (escudo ? escudo.bonus : 0) + (bonos.ca || 0)
  const maestrias = pj.clase === 'guerrero'
    ? [...new Set([...(Array.isArray(pj.maestrias) ? pj.maestrias : []), ...(pj.maestria ? [pj.maestria] : [])])]
    : []
  const maesBonus = maestrias.length ? 1 + Math.floor(nivel / 2) : 0
  const maesArma = maestrias.map((id) => allArmas.find((a) => a.id === id)?.nombre).filter(Boolean).join(', ')
  const penalArmadura = cuerpo?.id === 'malla' ? 'Cota de malla: desventaja en sigilo y natación.' : cuerpo?.id === 'placas' ? 'Placas metálicas: desventaja en sigilo, imposible nadar.' : ''
  const armasPj = items.filter((it) => it.k === 'arma').map((it) => allArmas.find((a) => a.id === it.id)).filter(Boolean)
  const armas2M = [...new Set(armasPj.filter((a) => a.prop.includes('A dos manos')).map((a) => a.nombre))]
  const tieneArma1M = armasPj.some((a) => !a.prop.includes('A dos manos'))
  const avisoEscudo2M = !!escudo && armas2M.length > 0 && !tieneArma1M ? armas2M : []
  const tieneKit = items.some((it) => it.k === 'kit' && it.cant > 0)
  let mochilaGratisConsumida = tieneKit
  const usadosItems = items.reduce((s, it) => {
    const esp = espaciosItem(it, mochilaGratisConsumida)
    if (it.k === 'basico' && itemInfo(it)?.gratis) mochilaGratisConsumida = true
    return s + esp
  }, 0)
  const gastado = items.reduce((s, it) => s + precioItem(it), 0)
  const oroRest = pj.oro0 == null ? 0 : Math.max(0, pj.oro0 - gastado)
  const totalMonedas = Math.floor(oroRest / 100) + Math.floor((oroRest % 100) / 10) + (oroRest % 10)
  const espMonedas = totalMonedas > 100 ? Math.ceil((totalMonedas - 100) / 100) : 0
  const usados = usadosItems + espMonedas
  const agudezaEf = pj.linaje === 'elfo' ? (pj.agudeza || (atributoConj ? 'conjuros' : 'distancia')) : ''
  const extraFurtivo = (pj.talentos || []).filter((t) => /ataque furtivo.*\+1 dado/i.test(t.texto || '')).length
  const dadosFurtivo = pj.clase === 'ladron' && !esNv0 ? 1 + Math.floor(nivel / 2) + extraFurtivo : 0
  return {
    m, cl, nTal, nivel, esNv0, conocidos, atributoConj, posesionBonus, patronObj, familiarObj, monturaBonusCA, usados, espMonedas, gastado, ca, bonos, maestrias, maesBonus, maesArma, agudezaEf, dadosFurtivo, penalArmadura, avisoEscudo2M,
    espacios: Math.max(10, pj.stats.fue) + (pj.clase === 'guerrero' ? Math.max(0, m.con) : 0),
    titulo: esNv0 ? 'Campesino' : (pj.clase && pj.alineamiento ? tituloDe(pj.clase, pj.alineamiento, nivel) : ''),
    lin: linajes.find((l) => l.id === pj.linaje),
  }
}

export default function Creator() {
  const { supps } = useSupplements()
  const { user, isConfigured, signInGoogle } = useAuth()
  const [pj, setPj] = useState(cargar)
  const [lista, setLista] = useState(cargarLista)
  useEffect(() => onRosterChange(() => setLista(cargarLista())), [])
  const [verLista, setVerLista] = useState(false)
  const [verMas, setVerMas] = useState(false)
  const [mesaPreset, setMesaPreset] = useState(() => {
    try {
      const raw = sessionStorage.getItem(MESA_PRESET_KEY)
      if (!raw) return null
      sessionStorage.removeItem(MESA_PRESET_KEY)
      return JSON.parse(raw)
    } catch { return null }
  })
  const [genNivel, setGenNivel] = useState(() => (mesaPreset?.nivel != null ? mesaPreset.nivel : 1))
  useEffect(() => {
    if (!mesaPreset) return
    if (mesaPreset.cs1 && !loadSupplements().cs1) {
      saveSupplements({ ...loadSupplements(), cs1: true })
    }
    if (mesaPreset.nivel != null && !pj.tirados && !pj.nombre && !pj.clase) {
      setPj((cur) => ({ ...cur, nivel: mesaPreset.nivel }))
    }
  }, [mesaPreset])
  const [aviso, setAviso] = useState(() => (
    pj._desdeMesa
      ? `✍ Cargado desde la Mesa: ${pj.nombre || 'Sin nombre'} (tu borrador anterior se respaldó en Mis PJ)`
      : pj._compartido
        ? `🔗 Personaje compartido cargado: ${pj.nombre || 'Sin nombre'}`
        : ''
  ))
  const [lvlUpInfo, setLvlUpInfo] = useState(null)
  const stepRef = useRef(null)
  const stepsRef = useRef(null)
  const prevPasoRef = useRef(pj.paso)
  useEffect(() => {
    const { _compartido, _desdeMesa, ...clean } = pj
    localStorage.setItem(KEY, JSON.stringify(clean))
  }, [pj])
  useEffect(() => {
    const activeBtn = stepsRef.current?.querySelector('li.on button')
    activeBtn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    if (prevPasoRef.current !== pj.paso) {
      prevPasoRef.current = pj.paso
      stepRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [pj.paso])
  const set = (p) => setPj((x) => ({ ...x, ...p }))
  const D = derivados(pj)

  const recortarParaNivel = (n) => {
    const nT = Math.ceil(n / 2) + (pj.linaje === 'humano' ? 1 : 0)
    let conj = pj.conjuros || []
    if (D.cl?.conjuros) {
      const spKey = spellListKey(pj.clase)
      const caps = D.cl.conjuros.filas[n - 1].slice(1).map((x) => (x === '-' ? 0 : x))
      const count = [0, 0, 0, 0, 0]
      conj = conj.filter((id) => {
        const c = spells.find((s) => s.id === id)?.circulos[spKey]
        if (!c || count[c - 1] >= caps[c - 1]) return false
        count[c - 1]++
        return true
      })
    }
    return { talentos: pj.talentos.slice(0, nT), conjuros: conj }
  }

  const ascenderNivel1 = () => {
    set({ nivel: 1, paso: 2, pg: 0, pgHist: [], pgDet: [], pgLog: '' })
    flash('⚔ ¡Sobreviviste al embudo! Elegí tu clase para ascender a Nivel 1')
  }

  const subirNivel = () => {
    if (!pj.clase || D.nivel >= 10) return
    const nextN = D.nivel + 1
    const dv = dadoVida[pj.clase]
    const enano = pj.linaje === 'enano'
    const r = pgNivel({ n: nextN, dv, enano, conMod: D.m.con, reglas: reglasDe(pj) }) // CON solo en Nivel 1
    const gain = r.g
    const newPg = (pj.pg || 0) + gain
    const hist = Array.isArray(pj.pgHist) && pj.pgHist.length === D.nivel ? [...pj.pgHist, gain] : [...(pj.pgHist || []), gain]
    const pgDet = [...(Array.isArray(pj.pgDet) && pj.pgDet.length === D.nivel ? pj.pgDet : []), { n: nextN, g: gain, texto: r.texto }]
    const entry = r.texto
    const newLog = pj.pgLog ? `${pj.pgLog} · ${entry} → ${newPg}` : `${entry} → ${newPg}`
    const ganaTalento = nextN % 2 === 1
    let nuevosConj = 0
    if (D.cl?.conjuros) {
      const prevC = D.cl.conjuros.filas[D.nivel - 1].slice(1).reduce((s, x) => s + (x === '-' ? 0 : x), 0)
      const nextC = D.cl.conjuros.filas[nextN - 1].slice(1).reduce((s, x) => s + (x === '-' ? 0 : x), 0)
      nuevosConj = Math.max(0, nextC - prevC)
    }
    const nuevoTit = pj.alineamiento ? tituloDe(pj.clase, pj.alineamiento, nextN) : ''
    const eraCaster = !!D.atributoConj
    const seraCaster = pj.clase === 'mago' || pj.clase === 'sacerdote' || pj.clase === 'bruja' || pj.clase === 'vidente' || (pj.clase === 'caballero-san-ydris' && nextN >= 3)
    const patch = { nivel: nextN, pg: newPg, pgHist: hist, pgDet: pgDet.length === hist.length ? pgDet : [], pgLog: newLog }
    if (!eraCaster && seraCaster && pj.paso >= 6) patch.paso = pj.paso + 1
    set(patch)
    setLvlUpInfo({ tipo: 'up', nivel: nextN, gain, entry, ganaTalento, nuevosConj, titulo: nuevoTit })
  }

  const bajarNivel = () => {
    if (!pj.clase || D.nivel <= 1) return
    const nextN = D.nivel - 1
    const hist = Array.isArray(pj.pgHist) ? [...pj.pgHist] : []
    let lost = 0
    if (hist.length >= D.nivel) {
      lost = hist.pop() || 0
    } else if (pj.pg > 1) {
      lost = Math.max(1, Math.ceil(dadoVida[pj.clase] / 2))
    }
    const newPg = pj.pg ? Math.max(1, pj.pg - lost) : 0
    const { talentos, conjuros } = recortarParaNivel(nextN)
    const nuevoTit = pj.alineamiento ? tituloDe(pj.clase, pj.alineamiento, nextN) : ''
    set({
      nivel: nextN,
      pg: newPg,
      pgHist: hist.slice(0, nextN),
      pgDet: (pj.pgDet || []).slice(0, nextN),
      pgLog: lost ? `Bajado a N${nextN} (−${lost} PG) → ${newPg}` : '',
      talentos,
      conjuros,
    })
    setLvlUpInfo({ tipo: 'down', nivel: nextN, lost, titulo: nuevoTit })
  }

  const flash = (msg) => { setAviso(msg); setTimeout(() => setAviso(''), 3400) }

  const copiarEnlace = () => {
    const code = encodePj(pj)
    const link = `${window.location.origin}${window.location.pathname}#/creador?pj=${code}`
    navigator.clipboard?.writeText(link)
    const esLocal = /^data:image\//i.test(pj.imagen || '')
    flash(esLocal
      ? '✓ Enlace copiado (nota: fotos locales no viajan en la URL; usá Drive para compartir retrato)'
      : '✓ Enlace del personaje copiado al portapapeles')
  }

  const guardarEnLista = () => {
    const id = pj.uid || uid()
    const copia = { ...pj, uid: id, guardadoEn: Date.now() }
    const next = [copia, ...lista.filter((x) => x.uid !== id)]
    setPj(copia)
    setLista(next)
    localStorage.setItem(ROSTER_KEY, JSON.stringify(next))
    if (user?.uid) {
      saveCloudCharacter(user.uid, copia).catch(() => { })
      flash(`☁ "${copia.nombre || 'Sin nombre'}" guardado en tu cuenta privada`)
    } else {
      flash(`✓ "${copia.nombre || 'Sin nombre'}" guardado en tu lista local`)
    }
  }

  const borrarDeLista = (id) => {
    const next = lista.filter((x) => x.uid !== id)
    setLista(next)
    localStorage.setItem(ROSTER_KEY, JSON.stringify(next))
    if (user?.uid) deleteCloudCharacter(user.uid, id).catch(() => { })
  }

  const exportarJson = () => {
    const blob = new Blob([JSON.stringify(pj, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    const slug = (pj.nombre || 'personaje').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    a.download = `${slug}${pj.nivel ? `-nivel-${pj.nivel}` : ''}.shadowdark.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importarJson = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!parsed || typeof parsed !== 'object' || !parsed.stats) throw new Error('Archivo inválido')
        setPj({ ...nuevo(), ...normalizarPj(parsed), uid: parsed.uid || uid() })
        flash(`✓ Importado: ${parsed.nombre || 'Personaje'}`)
      } catch {
        flash('⚠ El archivo JSON no parece un personaje de Sombraoscura')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const caster = !!D.atributoConj
  const pasos = ['Características', 'Linaje', 'Clase', 'Identidad', 'Talentos y PG', 'Equipo', ...(caster ? ['Conjuros'] : []), 'Hoja']
  const ultimo = pasos.length - 1
  const paso = Math.min(pj.paso, ultimo)
  const actual = pasos[paso]
  const tieneMax = Math.max(...Object.values(pj.stats)) > 14
  const puede = [
    pj.modo === 'manual' || pj.tirados, !!pj.linaje, !!pj.clase || D.nivel === 0,
    !!(pj.trasfondo && pj.alineamiento && (pj.clase !== 'sacerdote' || pj.deidad) && (pj.clase !== 'brujo' || pj.patron)),
    true, true, true, true,
  ]

  return (
    <div className="creator" onClickCapture={(e) => { const b = e.target.closest?.('button'); if (b && b.textContent.includes('🎲')) { b.classList.remove('rolling'); void b.offsetWidth; b.classList.add('rolling') } }}>
      <div className="noprint">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <div className="row" style={{ gap: 10 }}>
            <h1 className="ctitle" style={{ margin: 0 }}>Creador de personaje</h1>
            <SupplementToggle compact />
          </div>
          <div className="row">
            <select
              aria-label="Nivel para generación aleatoria"
              value={genNivel}
              onChange={(e) => setGenNivel(+e.target.value)}
              style={{ width: 88 }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>Nv. {n}</option>)}
            </select>
            <button className="btn" onClick={() => setPj(generarAzar(genNivel, supps, mesaPreset?.clasesPermitidas || null))}><IconSparkles size={15} /> Generar PJ al azar</button>
            <button className="btn ghost" onClick={() => setPj(generarNivel0())} title="Crear campesino de Nivel 0 para un Embudo (Gauntlet)"><IconSkull size={15} /> Nivel 0</button>
          </div>
        </div>
        <div className="roster-bar">
          <button type="button" className="btn ghost sm" onClick={guardarEnLista}><IconSave size={15} /> Guardar</button>
          <button type="button" className="btn ghost sm" onClick={() => setVerLista((v) => !v)}>
            <IconFolder size={15} /> Mis PJ ({lista.length})
          </button>
          <button type="button" className={`btn ghost sm${verMas ? ' sel' : ''}`} onClick={() => setVerMas((v) => !v)} aria-expanded={verMas}>
            {verMas ? '✕ Ocultar' : '⋯ Compartir / JSON'}
          </button>
          {verMas && (
            <>
              <button type="button" className="btn ghost sm" onClick={copiarEnlace}><IconLink size={15} /> Copiar enlace</button>
              <button type="button" className="btn ghost sm" onClick={exportarJson}><IconDownload size={15} /> Exportar JSON</button>
              <label className="btn ghost sm file-btn">
                <IconUpload size={15} /> Importar JSON
                <input type="file" accept="application/json,.json" onChange={importarJson} hidden />
              </label>
            </>
          )}
          {aviso && <span className="hint" style={{ color: '#8ee6ae' }}>{aviso}</span>}
        </div>
        {mesaPreset && (
          <div className="panel" style={{ borderColor: 'var(--accent)', padding: '8px 12px', margin: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span>
              ⚔ Creando personaje para <b>«{mesaPreset.titulo}»</b>
              {mesaPreset.nivel != null && <> · <span className="tag">Nivel {mesaPreset.nivel}</span></>}
              {mesaPreset.cs1 && <> <span className="tag cs1">CS1</span></>}
              {mesaPreset.cs2 && <> <span className="tag cs2">CS2</span></>}
              {mesaPreset.cs3 && <> <span className="tag cs3">CS3</span></>}
              {mesaPreset.clasesPermitidas?.length > 0 && <> · <span className="hint">Clases permitidas: {mesaPreset.clasesPermitidas.length}</span></>}
            </span>
            <div className="row" style={{ gap: 6 }}>
              {mesaPreset.nivel != null && pj.nivel !== mesaPreset.nivel && (
                <button type="button" className="btn ghost sm" onClick={() => set({ nivel: mesaPreset.nivel })}>
                  Aplicar Nv. {mesaPreset.nivel}
                </button>
              )}
              <button type="button" className="btn ghost sm" onClick={() => setMesaPreset(null)} aria-label="Cerrar aviso de mesa">✕</button>
            </div>
          </div>
        )}
        {verLista && (
          <div className="panel roster-panel">
            {isConfigured && (
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                {user ? (
                  <span className="hint" style={{ color: '#8ee6ae' }}>☁ Tus personajes están guardados de forma privada en tu cuenta ({user.email}).</span>
                ) : (
                  <>
                    <span className="hint">Tus personajes se guardan solo en este navegador. Iniciá sesión para sincronizarlos en la nube de forma privada:</span>
                    <button type="button" className="btn ghost sm" onClick={signInGoogle}>☁ Iniciar sesión con Google</button>
                  </>
                )}
              </div>
            )}
            {lista.length === 0 ? (
              <p className="hint" style={{ margin: 0 }}>Todavía no guardaste personajes. Tocá <b>💾 Guardar PJ</b> para conservar el actual y poder crear otros sin perderlo.</p>
            ) : (
              <div className="roster-grid">
                {lista.map((x) => {
                  const cl = clases.find((c) => c.id === x.clase)
                  const ln = linajes.find((l) => l.id === x.linaje)
                  const active = x.uid === pj.uid
                  return (
                    <div key={x.uid} className={`rcard${active ? ' on' : ''}`}>
                      <img src={resolverRetrato(x.imagen, cl?.imagen)} alt="" />
                      <div className="rcard-info" onClick={() => { setPj({ ...nuevo(), ...x }); setVerLista(false) }}>
                        <b>{x.nombre || 'Sin nombre'}</b>
                        <small>{[ln?.nombre, cl?.nombre, `Nv. ${x.nivel || 1}`].filter(Boolean).join(' · ')}</small>
                      </div>
                      <button type="button" className="t-icon" title="Duplicar" onClick={() => { setPj({ ...nuevo(), ...x, uid: uid(), nombre: `${x.nombre || 'PJ'} (copia)` }); setVerLista(false) }}>⧉</button>
                      <button type="button" className="t-icon" title="Borrar de mi lista" onClick={() => borrarDeLista(x.uid)}>🗑</button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
        <ol ref={stepsRef} className="steps">
          {pasos.map((p, i) => (
            <li key={p} className={i === paso ? 'on' : i < paso ? 'done' : ''}>
              <button disabled={i > paso && !puede.slice(0, i).every(Boolean)} onClick={() => set({ paso: i })}>{i + 1}. {p}</button>
            </li>
          ))}
        </ol>
      </div>

      <div ref={stepRef} key={actual} className="step-anim">
        {actual === 'Características' && (
          <Caracteristicas
            pj={pj}
            set={set}
            D={D}
            tieneMax={tieneMax}
            completar={() => {
              const niv = Math.max(1, genNivel || D.nivel || 1)
              const built = completarSegunStats(pj, niv, supps, mesaPreset?.clasesPermitidas || null)
              setPj(built)
              flash(`✨ Personaje armado según tus características: ${linajes.find((l) => l.id === built.linaje)?.nombre} ${clases.find((c) => c.id === built.clase)?.nombre} (Nv. ${niv})`)
            }}
          />
        )}
        {actual === 'Linaje' && <Linaje pj={pj} set={set} rec={recomendarSegunStats(pj.stats, supps, mesaPreset?.clasesPermitidas || null)} />}
        {actual === 'Clase' && (
          <Clase
            pj={pj}
            set={set}
            rec={recomendarSegunStats(pj.stats, supps, mesaPreset?.clasesPermitidas || null)}
            supps={supps}
            allowedClasses={mesaPreset?.clasesPermitidas || null}
            onClearAllowed={() => setMesaPreset((cur) => (cur ? { ...cur, clasesPermitidas: null } : null))}
          />
        )}
        {actual === 'Identidad' && <Identidad pj={pj} set={set} supps={supps} />}
        {actual === 'Talentos y PG' && <Talentos pj={pj} set={set} D={D} subirNivel={subirNivel} bajarNivel={bajarNivel} />}
        {actual === 'Equipo' && <Equipo pj={pj} set={set} D={D} supps={supps} />}
        {actual === 'Conjuros' && <Conjuros pj={pj} set={set} D={D} />}
        {actual === 'Hoja' && <Hoja pj={pj} set={set} D={D} subirNivel={subirNivel} bajarNivel={bajarNivel} ascenderNivel1={ascenderNivel1} copiarEnlace={copiarEnlace} lvlUpInfo={lvlUpInfo} cerrarLvlUp={() => setLvlUpInfo(null)} irPaso={(nombre) => { const idx = pasos.indexOf(nombre); if (idx >= 0) set({ paso: idx }) }} />}
      </div>

      <div className="wizard-nav noprint">
        <button className="btn ghost" disabled={paso === 0} onClick={() => set({ paso: paso - 1 })}>← Anterior</button>
        <button className="btn ghost" onClick={() => { if (confirm('¿Borrar el personaje actual y empezar de cero?')) setPj(nuevo()) }}>Nuevo personaje</button>
        <button className="btn" disabled={paso === ultimo || !puede[paso]} onClick={() => set({ paso: paso + 1 })}>Siguiente →</button>
      </div>
    </div>
  )
}

function Caracteristicas({ pj, set, D, tieneMax, completar }) {
  const [draft, setDraft] = useState({})
  const tirar = () => { setDraft({}); set({ stats: Object.fromEntries(STATS.map(([k]) => [k, rollStat()])), tirados: true }) }
  const listo = pj.modo === 'manual' || pj.tirados
  const rec = listo ? recomendarSegunStats(pj.stats) : null
  return (
    <section className="panel">
      <h2>Características</h2>
      <p>Tira 3d6 en orden para cada característica, o introduce los valores a mano.</p>
      <div className="seg">
        <button className={pj.modo === 'dados' ? 'on' : ''} onClick={() => set({ modo: 'dados' })}>🎲 Tirar dados</button>
        <button className={pj.modo === 'manual' ? 'on' : ''} onClick={() => set({ modo: 'manual' })}>✍ Manual</button>
      </div>
      {pj.modo === 'dados' && (
        <p>
          <button className="btn" onClick={tirar} disabled={pj.tirados && tieneMax}>{pj.tirados ? 'Re-tirar' : 'Tirar 3d6 ×6'}</button>{' '}
          {pj.tirados && !tieneMax && <span className="hint">Ningún valor supera 14: puedes tirar un nuevo conjunto.</span>}
          {pj.tirados && tieneMax && <span className="hint">Ya tienes un valor superior a 14: este conjunto queda fijo.</span>}
        </p>
      )}
      <div className="stats">
        {STATS.map(([k, n]) => (
          <div key={k} className="stat">
            <label>{n}</label>
            {pj.modo === 'manual'
              ? <input
                type="number"
                inputMode="numeric"
                min="3"
                max="18"
                value={draft[k] !== undefined ? draft[k] : pj.stats[k]}
                onChange={(e) => {
                  const raw = e.target.value
                  setDraft((x) => ({ ...x, [k]: raw }))
                  const v = parseInt(raw, 10)
                  if (!Number.isNaN(v) && v >= 3 && v <= 18) set({ stats: { ...pj.stats, [k]: v } })
                }}
                onBlur={() => {
                  const v = Math.max(3, Math.min(18, parseInt(draft[k] ?? pj.stats[k], 10) || 10))
                  set({ stats: { ...pj.stats, [k]: v } })
                  setDraft((x) => { const y = { ...x }; delete y[k]; return y })
                }}
              />
              : <div className="val">{pj.tirados ? pj.stats[k] : '—'}</div>}
            <div className="mod">{pj.modo === 'manual' || pj.tirados ? sgn(D.m[k]) : ''}</div>
          </div>
        ))}
      </div>
      {listo && rec && (
        <div className="smart-box">
          <span>
            Mejor encaje para estas tiradas: <b>{clases.find((c) => c.id === rec.mejorClase)?.nombre}</b> ({rec.razonClase[rec.mejorClase]}).
          </span>
          <button type="button" className="btn sm" onClick={completar}>
            ✨ Completar personaje según estas características
          </button>
        </div>
      )}
    </section>
  )
}

function Linaje({ pj, set, rec }) {
  const elegirLinaje = (id) => {
    if (id === pj.linaje) return
    const nTal = pj.nivel === 0 || !pj.clase ? 0 : Math.ceil((pj.nivel || 1) / 2) + (id === 'humano' ? 1 : 0)
    const eraEnano = pj.linaje === 'enano'
    const esEnano = id === 'enano'
    let pg = pj.pg
    if (pg > 0 && eraEnano !== esEnano && reglasDe(pj).enanoBono) pg = Math.max(1, pg + (esEnano ? 2 : -2))
    set({
      linaje: id,
      idiomas: [],
      agudeza: id === 'elfo' ? pj.agudeza : '',
      talentos: (pj.talentos || []).slice(0, nTal),
      pg,
    })
  }
  return (
    <section className="panel">
      <h2>Elige tu linaje</h2>
      <div className="grid mini">
        {linajes.map((l) => (
          <button key={l.id} className={`card pick ${pj.linaje === l.id ? 'sel' : ''}`} onClick={() => elegirLinaje(l.id)}>
            {rec?.linajesRec?.has(l.id) && <span className="rec-badge">★ Sinergia</span>}
            <img src={l.imagen} alt={l.nombre} />
            <div className="cap"><h3>{l.nombre}</h3><p><b>{l.rasgo[0]}.</b> {l.rasgo[1]}</p></div>
          </button>
        ))}
      </div>
    </section>
  )
}

function Clase({ pj, set, rec, supps, allowedClasses = null, onClearAllowed }) {
  const clasesBase = allowedClasses?.length ? clases.filter((c) => allowedClasses.includes(c.id)) : getClases(supps)
  const clasesDisp = clasesBase.length ? clasesBase : getClases(supps)
  const elegir = (id) => {
    if (id === pj.clase) return
    const pAr = armasPermitidas[id], pAm = armadurasPermitidas[id]
    const items = (pj.items || []).filter((it) => {
      if (it.k === 'arma') return !pAr || pAr.includes(it.id)
      if (it.k === 'armadura') return !pAm || pAm.includes(it.id)
      return true
    })
    set({
      clase: id,
      nivel: pj.nivel === 0 ? 1 : pj.nivel,
      idiomas: [],
      talentos: [],
      patron: '',
      bendiciones: [],
      familiar: '',
      familiarNombre: '',
      montura: '',
      monturaCaracter: '',
      donesLoto: [],
      maestria: '',
      maestrias: [],
      audacia: '',
      bonos: { atq: 0, ca: 0, conj: 0 },
      pg: 0,
      pgHist: [],
      pgLog: '',
      deidad: '',
      conjuros: [],
      items,
    })
  }
  return (
    <section className="panel">
      <h2>Elige tu clase</h2>
      {allowedClasses?.length > 0 && (
        <p className="hint" style={{ marginTop: 0 }}>
          Mostrando solo las {clasesDisp.length} clases habilitadas por el MJ para esta mesa.{' '}
          {onClearAllowed && <button type="button" className="btn ghost sm" onClick={onClearAllowed}>Ver todas</button>}
        </p>
      )}
      <div className="grid mini">
        {clasesDisp.map((c) => (
          <button key={c.id} className={`card pick ${pj.clase === c.id ? 'sel' : ''}`} onClick={() => elegir(c.id)}>
            {c.source === 'cs1' && <span className="card-badge tag cs1">CS1</span>}
            {c.source === 'cs2' && <span className="card-badge tag cs2">CS2</span>}
            {c.source === 'cs3' && <span className="card-badge tag cs3">CS3</span>}
            {rec?.clasesRec?.has(c.id) && <span className="rec-badge">★ Recomendado ({rec.razonClase[c.id]})</span>}
            <img src={c.imagen} alt={c.nombre} />
            <div className="cap"><h3>{c.nombre}</h3><p>{c.stats.map(([k, v]) => `${k}: ${v}`).join(' · ')}</p></div>
          </button>
        ))}
      </div>
    </section>
  )
}

function Identidad({ pj, set, supps }) {
  const sac = pj.clase === 'sacerdote'
  const brujo = pj.clase === 'brujo'
  const bruja = pj.clase === 'bruja'
  const deiLista = getDeidades(supps)
  const deiOpc = sac ? deiLista.filter((x) => x.al === pj.alineamiento || !pj.alineamiento) : deiLista
  const trasPool = getTrasfondos(supps)
  const patronSel = cs1Patrones.find((p) => p.id === pj.patron)
  return (
    <section className="panel">
      <h2>Identidad</h2>
      <label className="f">Nombre
        <span className="row">
          <input value={pj.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Nombre del personaje" />
          <button className="btn ghost" disabled={!pj.linaje} onClick={() => set({ nombre: pick(nombres[pj.linaje]) })}>🎲 Aleatorio</button>
        </span>
      </label>
      <div className="f">Retrato personalizado (opcional: URL, link de Drive o subir foto)
        <div className="row" style={{ marginTop: 6 }}>
          <img
            src={resolverRetrato(pj.imagen, clases.find((c) => c.id === pj.clase)?.imagen)}
            alt=""
            className="mj-avatar"
            style={{ width: 56, height: 56 }}
          />
          <input
            value={/^data:image\//i.test(pj.imagen || '') ? '' : (pj.imagen || '')}
            onChange={(e) => set({ imagen: e.target.value })}
            placeholder={/^data:image\//i.test(pj.imagen || '') ? 'Imagen subida desde tu dispositivo ✓' : 'https://drive.google.com/... o URL directa'}
            style={{ flex: 1, minWidth: 200 }}
          />
          <label className="btn ghost sm file-btn">
            📷 Subir foto
            <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) leerImagenArchivo(f, (dataUrl) => set({ imagen: dataUrl })); e.target.value = '' }} hidden />
          </label>
          {pj.imagen && <button type="button" className="btn ghost sm" onClick={() => set({ imagen: '' })}>✕ Arte de clase</button>}
        </div>
      </div>
      <label className="f">Trasfondo (d20{supps?.cs1 || supps?.cs3 ? ` · Core${supps?.cs1 ? ' + CS1' : ''}${supps?.cs3 ? ' + CS3' : ''}` : ''})
        <span className="row">
          <select value={pj.trasfondo} onChange={(e) => set({ trasfondo: e.target.value })}>
            <option value="">— elige —</option>
            {supps?.cs1 || supps?.cs3 ? (
              <>
                <optgroup label="Manual básico (d20)">
                  {coreTrasfondos.map((t, i) => <option key={t.nombre} value={t.nombre}>{i + 1}. {t.nombre}</option>)}
                </optgroup>
                {supps?.cs1 && (
                  <optgroup label="Antecedentes Diabólicos · CS1 (d20)">
                    {cs1TrasfondosObj.map((t, i) => <option key={t.nombre} value={t.nombre}>{i + 1}. {t.nombre}</option>)}
                  </optgroup>
                )}
                {supps?.cs3 && (
                  <optgroup label="Trasfondos Nórdicos · CS3 (d20)">
                    {cs3TrasfondosObj.map((t, i) => <option key={t.nombre} value={t.nombre}>{i + 1}. {t.nombre}</option>)}
                  </optgroup>
                )}
              </>
            ) : (
              coreTrasfondos.map((t, i) => <option key={t.nombre} value={t.nombre}>{i + 1}. {t.nombre}</option>)
            )}
          </select>
          <button className="btn ghost" onClick={() => set({ trasfondo: pick(trasPool).nombre })}>🎲</button>
        </span>
        {pj.trasfondo && <small>{trasfondos.find((t) => t.nombre === pj.trasfondo)?.detalle}</small>}
      </label>
      <div className="f">Alineamiento
        <div className="seg">
          {alineamientos.map((a) => (
            <button key={a.nombre} className={pj.alineamiento === a.nombre ? 'on' : ''} onClick={() => set({ alineamiento: a.nombre, deidad: sac && pj.deidad && deidades.find((x) => x.nombre === pj.deidad)?.al !== a.nombre ? '' : pj.deidad })}>{a.nombre}</button>
          ))}
        </div>
        {pj.alineamiento && <small>{alineamientos.find((a) => a.nombre === pj.alineamiento).detalle}</small>}
      </div>
      {brujo && (
        <label className="f">Patrón del Brujo (obligatorio · CS1)
          <span className="row">
            <select value={pj.patron || ''} onChange={(e) => set({ patron: e.target.value, bendiciones: [] })}>
              <option value="">— elige tu patrón —</option>
              {cs1Patrones.map((p) => <option key={p.id} value={p.id}>{p.nombre} — {p.epiteto}</option>)}
            </select>
            <button type="button" className="btn ghost" onClick={() => set({ patron: pick(cs1Patrones).id, bendiciones: [] })}>🎲</button>
          </span>
          {patronSel && <small>{patronSel.desc}</small>}
        </label>
      )}
      {bruja && (
        <div className="f">Familiar de la Bruja (CS1)
          <div className="row" style={{ marginTop: 4 }}>
            <div className="seg">
              {cs1Familiares.map((f) => (
                <button key={f.id} type="button" className={pj.familiar === f.id ? 'on' : ''} onClick={() => set({ familiar: f.id })}>{f.nombre}</button>
              ))}
            </div>
            <input
              value={pj.familiarNombre || ''}
              onChange={(e) => set({ familiarNombre: e.target.value })}
              placeholder="Nombre del familiar (opcional)"
              style={{ flex: 1, minWidth: 160 }}
            />
          </div>
          {pj.familiar && <small>{cs1Familiares.find((f) => f.id === pj.familiar)?.desc} Habla Común y puede actuar como origen de tus conjuros.</small>}
        </div>
      )}
      {pj.clase === 'jinete-desierto' && (
        <div className="f">Montura inicial del Jinete del Desierto (CS2)
          <div className="row" style={{ marginTop: 4, flexWrap: 'wrap', gap: 8 }}>
            <div className="seg">
              {['Camello', 'Caballo común'].map((m) => (
                <button key={m} type="button" className={pj.montura === m ? 'on' : ''} onClick={() => set({ montura: m })}>{m}</button>
              ))}
            </div>
            <div className="seg">
              {['Fiable', 'Adorable'].map((c) => (
                <button key={c} type="button" className={pj.monturaCaracter === c ? 'on' : ''} onClick={() => set({ monturaCaracter: c })}>{c}</button>
              ))}
            </div>
          </div>
          <small>Acude al llamarlo y nunca se espanta. Mientras montas, ambos ganan +{Math.floor((pj.nivel || 1) / 2)} CA y tu montura gana +{Math.floor((pj.nivel || 1) / 2)} NV.</small>
        </div>
      )}
      <label className="f">Deidad {sac ? '(obligatoria; debe coincidir con tu alineamiento)' : '(opcional)'}
        <select value={pj.deidad} onChange={(e) => set({ deidad: e.target.value })}>
          <option value="">{sac ? '— elige —' : 'Ninguna'}</option>
          {deiOpc.map((x) => <option key={x.nombre} value={x.nombre}>{x.nombre} ({x.al})</option>)}
        </select>
        {pj.deidad && <small>{allDeidades.find((x) => x.nombre === pj.deidad)?.detalle}</small>}
      </label>
    </section>
  )
}

function Talentos({ pj, set, D, subirNivel, bajarNivel }) {
  const cl = D.cl
  if (!cl) {
    return (
      <section className="panel">
        <h2>Personaje de Nivel 0 (Embudo)</h2>
        <p>Los campesinos de Nivel 0 no tienen clase ni talentos todavía. Sus PG son <b>1 + mod. CON</b> (mínimo 1{pj.linaje === 'enano' ? ', +2 por enano' : ''}): <b>{pj.pg} PG</b>.</p>
        <p className="hint">Cuando sobreviva al embudo, volvé al paso <b>Clase</b> o tocá <b>«⚔ Ascender a Nivel 1»</b> en la Hoja.</p>
      </section>
    )
  }
  const slots = slotsIdioma(pj)
  const tirarTalento = () => {
    const r = d(6) + d(6)
    const fila = cl.talentos.find(([rg]) => {
      const [a, b] = rg.split('-').map(Number)
      return r >= a && r <= (b ?? a)
    })
    set({ talentos: [...pj.talentos, { tirada: r, texto: fila[1] }] })
  }
  const reglas = reglasDe(pj)
  const hPG = pgHistorial(pj)
  const setRegla = (patch) => set({ reglas: { ...reglas, ...patch } })
  const tirarPG = () => {
    const r = pgCalcular({ nivel: D.nivel, dv: dadoVida[pj.clase], enano: pj.linaje === 'enano', conMod: D.m.con, reglas: reglasDe(pj) })
    set({ pg: r.pg, pgHist: r.hist, pgDet: r.det, pgLog: r.log })
  }
  const cambiaNivel = (n) => {
    const nT = Math.ceil(n / 2) + (pj.linaje === 'humano' ? 1 : 0)
    let conj = pj.conjuros || []
    if (D.cl?.conjuros) {
      const spKey = spellListKey(pj.clase)
      const caps = D.cl.conjuros.filas[n - 1].slice(1).map((x) => (x === '-' ? 0 : x))
      const count = [0, 0, 0, 0, 0]
      conj = conj.filter((id) => {
        const c = spells.find((s) => s.id === id)?.circulos[spKey]
        if (!c || count[c - 1] >= caps[c - 1]) return false
        count[c - 1]++
        return true
      })
    }
    let pg = pj.pg
    let pgHist = Array.isArray(pj.pgHist) ? [...pj.pgHist] : []
    let pgLog = pj.pgLog
    let pgDet = Array.isArray(pj.pgDet) && pj.pgDet.length === D.nivel ? [...pj.pgDet] : []
    if (n < D.nivel && pgHist.length >= D.nivel) {
      const restar = pgHist.slice(n).reduce((s, x) => s + x, 0)
      pgHist = pgHist.slice(0, n)
      pgDet = pgDet.slice(0, n)
      pg = Math.max(1, (pg || 1) - restar)
      pgLog = `Bajado a N${n} (−${restar} PG) → ${pg}`
    } else if (n > D.nivel && pg > 0) {
      const dv = dadoVida[pj.clase]
      const enano = pj.linaje === 'enano'
      const adds = []
      for (let lv = D.nivel + 1; lv <= n; lv++) {
        const r = pgNivel({ n: lv, dv, enano, conMod: D.m.con, reglas: reglasDe(pj) })
        pg += r.g
        pgHist.push(r.g)
        pgDet.push({ n: lv, g: r.g, texto: r.texto })
        adds.push(r.texto)
      }
      pgLog = `${pgLog ? `${pgLog} · ` : ''}${adds.join(' · ')} → ${pg}`
    }
    set({ nivel: n, pg, pgHist, pgDet: pgDet.length === pgHist.length ? pgDet : [], pgLog, talentos: pj.talentos.slice(0, nT), conjuros: conj })
  }
  return (
    <section className="panel">
      <h2>Nivel, talentos, idiomas y puntos de golpe</h2>
      <p className="row">Nivel:
        <select value={D.nivel} onChange={(e) => cambiaNivel(+e.target.value)} style={{ width: 90 }}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n}>{n}</option>)}</select>
        {D.nivel > 1 && <button type="button" className="btn ghost sm" onClick={bajarNivel}>⬇ Bajar a Nv. {D.nivel - 1}</button>}
        {D.nivel < 10 && <button type="button" className="btn sm" onClick={subirNivel}>⬆ Subir a Nv. {D.nivel + 1}</button>}
        <span className="hint">PX para subir: {D.nivel * 10} PX · Talentos en niveles impares (1, 3, 5, 7, 9){D.titulo && ` · Título: ${D.titulo}`}</span></p>

      <h3>Puntos de golpe</h3>
      <p>{cl.nombre}: Nivel 1 = {reglas.pgMaxN1 ? `PG máximos (${dadoVida[pj.clase]})` : `1d${dadoVida[pj.clase]}`}{reglas.conN1 ? ` + mod. CON (${sgn(D.m.con)}, mín. 1)` : ''}{D.nivel > 1 ? ` · Niveles 2–${D.nivel} = 1d${dadoVida[pj.clase]} por nivel` : ''}{pj.linaje === 'enano' ? `${reglas.enanoVentaja ? ' · Enano: ventaja en cada dado' : ''}${reglas.enanoBono ? ' · +2 PG iniciales de enano' : ''}` : ''}.</p>
      <details className="pg-reglas noprint">
        <summary>Reglas de PG de la mesa</summary>
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', margin: '8px 0' }}>
          <label><input type="checkbox" checked={reglas.pgMaxN1} onChange={(e) => setRegla({ pgMaxN1: e.target.checked })} /> PG máximos en Nivel 1 (regla de mesa)</label>
          <label><input type="checkbox" checked={reglas.conN1} onChange={(e) => setRegla({ conN1: e.target.checked })} /> Sumar mod. CON en Nivel 1</label>
          <label><input type="checkbox" checked={reglas.enanoVentaja} onChange={(e) => setRegla({ enanoVentaja: e.target.checked })} /> Enano: ventaja en tiradas de PG</label>
          <label><input type="checkbox" checked={reglas.enanoBono} onChange={(e) => setRegla({ enanoBono: e.target.checked })} /> Enano: +2 PG iniciales</label>
        </div>
        <p className="hint">Al cambiar una regla, pulsá «Tirar PG» para recalcular con la nueva configuración.</p>
      </details>
      <p className="row">
        <button className="btn" onClick={tirarPG}>🎲 Tirar PG{D.nivel > 1 ? ` (niveles 1-${D.nivel})` : ''}</button>
        <input type="number" min="1" value={pj.pg || ''} onChange={(e) => set({ pg: +e.target.value || 0, pgLog: '' })} placeholder="PG" style={{ width: 90 }} />
      </p>
      {hPG.tieneHist && (
        <div className="pg-historial">
          <h4 style={{ margin: '6px 0' }}>Historial de PG</h4>
          <ul>
            {hPG.bono > 0 && <li>Enano: +{hPG.bono} PG iniciales</li>}
            {hPG.filas.map((f) => <li key={f.n}>{f.texto}</li>)}
          </ul>
          <p><b>PG máximos: {hPG.suma}</b> {hPG.coincide ? '✓ verificado' : <span style={{ color: '#f2b86b' }}>⚠ el valor actual ({hPG.pg}) no coincide con el historial (¿editado a mano?)</span>}</p>
        </div>
      )}

      <h3>Talentos ({pj.talentos.length}/{D.nTal})</h3>
      <p>Tira 2d6 en la tabla de talentos del {cl.nombre.toLowerCase()}{pj.linaje === 'humano' ? ' (el humano tiene una tirada adicional)' : ''}.{pj.clase === 'brujo' ? ' Como Brujo, también puedes tirar en la tabla de Bendiciones de tu Patrón.' : ''} Si el resultado pide elegir (arma, característica…), anótalo en la hoja.</p>
      <table><thead><tr><th>2d6</th><th>Efecto</th></tr></thead>
        <tbody>{cl.talentos.map(([r, t]) => <tr key={r}><td>{r}</td><td>{t}</td></tr>)}</tbody></table>
      <p className="row">
        <button className="btn" onClick={tirarTalento} disabled={pj.talentos.length >= D.nTal}>🎲 Tirar talento</button>
        {pj.clase === 'brujo' && D.patronObj && (
          <button
            type="button"
            className="btn ghost"
            disabled={pj.talentos.length >= D.nTal}
            onClick={() => {
              const r = d(6) + d(6)
              const fila = D.patronObj.bendiciones.find(([rg]) => {
                const [a, b] = rg.split('-').map(Number)
                return r >= a && r <= (b ?? a)
              })
              set({ talentos: [...pj.talentos, { tirada: r, texto: `Bendición (${D.patronObj.nombre}): ${fila[1]}` }] })
            }}
          >
            🎲 Tirar en Patrón ({D.patronObj.nombre})
          </button>
        )}
        <select value="" onChange={(e) => e.target.value && set({ talentos: [...pj.talentos, { tirada: null, texto: e.target.value }] })} disabled={pj.talentos.length >= D.nTal}>
          <option value="">…o elegir manualmente</option>
          {cl.talentos.map(([, t]) => <option key={t}>{t}</option>)}
        </select>
      </p>
      <ul className="tal">{pj.talentos.map((t, i) => (
        <li key={i}>{t.tirada && <b>[{t.tirada}] </b>}
          <input value={t.texto} onChange={(e) => set({ talentos: pj.talentos.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })} />
          <button className="btn ghost" onClick={() => set({ talentos: pj.talentos.filter((_, j) => j !== i) })}>✕</button></li>
      ))}</ul>

      {pj.clase === 'brujo' && (
        <>
          <h3>Bendición Patronal inicial — {D.patronObj ? D.patronObj.nombre : 'Sin patrón'} <span className="tag cs1">CS1</span></h3>
          {D.patronObj ? (
            <>
              <p className="hint" style={{ marginTop: 0 }}>{D.patronObj.desc} {D.patronObj.notaDuplicados}</p>
              <div className="tablewrap">
                <table>
                  <thead><tr><th>2d6</th><th>Bendición de {D.patronObj.nombre}</th></tr></thead>
                  <tbody>{D.patronObj.bendiciones.map(([r, ef]) => <tr key={r}><td>{r}</td><td>{ef}</td></tr>)}</tbody>
                </table>
              </div>
              <p className="row" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const r = d(6) + d(6)
                    const fila = D.patronObj.bendiciones.find(([rg]) => {
                      const [a, b] = rg.split('-').map(Number)
                      return r >= a && r <= (b ?? a)
                    })
                    set({ bendiciones: [...(pj.bendiciones || []), { tirada: r, texto: fila[1] }] })
                  }}
                >
                  🎲 Tirar Bendición Patronal (2d6)
                </button>
              </p>
              <ul className="tal">{(pj.bendiciones || []).map((b, i) => (
                <li key={i}>{b.tirada && <b>[{b.tirada}] </b>}
                  <input value={b.texto} onChange={(e) => set({ bendiciones: (pj.bendiciones || []).map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })} />
                  <button className="btn ghost" onClick={() => set({ bendiciones: (pj.bendiciones || []).filter((_, j) => j !== i) })}>✕</button>
                </li>
              ))}</ul>
            </>
          ) : (
            <p className="hint">Elegí un Patrón en el paso <b>Identidad</b> para tirar tu Bendición Patronal inicial.</p>
          )}
        </>
      )}

      {pj.clase === 'caballero-san-ydris' && (
        <p className="hint" style={{ marginTop: 10 }}>
          <span className="tag cs1">CS1</span> <b>Posesión Demoníaca (Nv. {D.nivel}):</b> 3/día, <b>+{D.posesionBonus}</b> a las tiradas de daño durante 3 rondas.
        </p>
      )}

      {pj.clase === 'jinete-desierto' && (
        <p className="hint" style={{ marginTop: 10 }}>
          <span className="tag cs2">CS2</span> <b>Carga:</b> 3/día, muévete al menos cerca y haz doble daño cuerpo a cuerpo. <b>Montura:</b> +{D.monturaBonusCA} CA mientras montas y +{D.monturaBonusCA} NV para tu montura.
        </p>
      )}

      {pj.clase === 'luchador-foso' && (
        <p className="hint" style={{ marginTop: 10 }}>
          <span className="tag cs2">CS2</span> <b>Floritura:</b> 3/día recuperas 1d6 PG al impactar CC · <b>Implacable:</b> VENT en CON vs heridas/venenos/enfermedades · <b>Último Aliento:</b> revives con 18-20 · <b>Imparable:</b> 3/día CON CD 18 para quedar en 1 PG.
        </p>
      )}

      {pj.clase === 'lobo-de-mar' && (
        <p className="hint" style={{ marginTop: 10 }}>
          <span className="tag cs3">CS3</span> <b>Navegante:</b> VENT al pilotar/tripular barcos · <b>Dioses Antiguos:</b> elige Odín, Freya o Loki cada día · <b>Muro de Escudos:</b> con escudo, usa tu acción para subir tu CA a 20.
        </p>
      )}

      {pj.clase === 'vidente' && (
        <p className="hint" style={{ marginTop: 10 }}>
          <span className="tag cs3">CS3</span> <b>Destinado:</b> +1d6 al usar una ficha de suerte · <b>Presagio:</b> 3/día SAB CD 9 para ganar una ficha de suerte · <b>1 natural:</b> Penitencia del Vidente.
        </p>
      )}

      {pj.clase === 'ras-godai' && (
        <>
          <h3 style={{ marginTop: 14 }}>Dones del Loto Negro (d12) <span className="tag cs2">CS2</span></h3>
          <p className="hint" style={{ marginTop: 0 }}>
            A nivel 1 ingieres un pétalo del loto negro y tiras 1d12. Puedes repetir o conservar duplicados.
          </p>
          <details className="spell" style={{ marginBottom: 10 }}>
            <summary>Ver tabla de Dones del Loto Negro (d12)</summary>
            <div className="tablewrap">
              <table>
                <thead><tr><th style={{ width: 54 }}>d12</th><th>Don del Loto Negro</th></tr></thead>
                <tbody>
                  {cs2DonesLotoNegro.map(([n, ef]) => <tr key={n}><td><b>{n}</b></td><td>{ef}</td></tr>)}
                </tbody>
              </table>
            </div>
          </details>
          <div className="row" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                const r = d(12)
                set({ donesLoto: [...(pj.donesLoto || []), { tirada: r, texto: cs2DonesLotoNegro[r - 1][1] }] })
              }}
            >
              🎲 Tirar Don del Loto Negro (d12)
            </button>
          </div>
          <ul className="tal">
            {(pj.donesLoto || []).map((b, i) => (
              <li key={i}>
                <b>d12={b.tirada}</b>
                <input
                  value={b.texto}
                  onChange={(e) => set({ donesLoto: (pj.donesLoto || []).map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })}
                />
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => set({ donesLoto: (pj.donesLoto || []).filter((_, j) => j !== i) })}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Bonificadores aplicados a la hoja</h3>
      <p className="hint">Aplicá acá tu Maestría en armas o los bonos que te salieron en la tabla de talentos para que se sumen solos en la Hoja y el PDF.</p>
      {pj.clase === 'guerrero' && (
        <div className="mj-cols">
          <div className="f">Maestría en armas (+{1 + Math.floor(D.nivel / 2)} a ataque y daño en Nv. {D.nivel})
            <select
              value=""
              onChange={(e) => {
                if (!e.target.value) return
                const next = [...new Set([...D.maestrias, e.target.value])]
                set({ maestrias: next, maestria: next[0] || '' })
              }}
            >
              <option value="">— añadir arma maestra —</option>
              {allArmas.filter((a) => !D.maestrias.includes(a.id)).map((a) => <option key={a.id} value={a.id}>{a.nombre} ({a.dado})</option>)}
            </select>
            {D.maestrias.length > 0 && (
              <div className="row" style={{ gap: 6, marginTop: 6 }}>
                {D.maestrias.map((id) => {
                  const nom = allArmas.find((a) => a.id === id)?.nombre || id
                  return (
                    <button
                      key={id}
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        const next = D.maestrias.filter((x) => x !== id)
                        set({ maestrias: next, maestria: next[0] || '' })
                      }}
                      title="Quitar maestría"
                    >
                      ★ {nom} ✕
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <div className="f">Audacia (ventaja contra oposición física)
            <div className="seg" style={{ display: 'flex', marginTop: 4 }}>
              {['Fuerza', 'Destreza'].map((op) => (
                <button key={op} type="button" className={pj.audacia === op ? 'on' : ''} onClick={() => set({ audacia: op })}>{op}</button>
              ))}
            </div>
          </div>
        </div>
      )}
      {pj.linaje === 'elfo' && (
        <div className="f">Agudeza (rasgo de Elfo: elegí tu +1)
          <div className="seg" style={{ display: 'flex', marginTop: 4 }}>
            <button type="button" className={D.agudezaEf === 'distancia' ? 'on' : ''} onClick={() => set({ agudeza: 'distancia' })}>+1 armas a distancia</button>
            <button type="button" className={D.agudezaEf === 'conjuros' ? 'on' : ''} onClick={() => set({ agudeza: 'conjuros' })}>+1 lanzamiento de conjuros</button>
          </div>
        </div>
      )}
      <div className="row" style={{ gap: 14, margin: '10px 0' }}>
        <label>Bonif. ataques: <input type="number" min="0" max="10" style={{ width: 64 }} value={D.bonos.atq} onChange={(e) => set({ bonos: { ...D.bonos, atq: Math.max(0, +e.target.value || 0) } })} /></label>
        <label>Bonif. CA: <input type="number" min="0" max="10" style={{ width: 64 }} value={D.bonos.ca} onChange={(e) => set({ bonos: { ...D.bonos, ca: Math.max(0, +e.target.value || 0) } })} /></label>
        {D.atributoConj && (
          <label>Bonif. conjuros: <input type="number" min="0" max="10" style={{ width: 64 }} value={D.bonos.conj} onChange={(e) => set({ bonos: { ...D.bonos, conj: Math.max(0, +e.target.value || 0) } })} /></label>
        )}
      </div>
      <div className="row" style={{ gap: 6, margin: '8px 0' }}>
        <span className="hint">Ajustar características (+2 por talento, máx. 18):</span>
        {STATS.map(([k, n]) => (
          <button
            key={k}
            type="button"
            className="btn ghost sm"
            disabled={pj.stats[k] >= 18}
            onClick={() => {
              const nextVal = Math.min(18, pj.stats[k] + 2)
              const patch = { stats: { ...pj.stats, [k]: nextVal } }
              if (k === 'con' && pj.pg > 0) {
                const diff = mod(nextVal) - mod(pj.stats.con)
                if (diff > 0) {
                  patch.pg = pj.pg + diff
                  if (Array.isArray(pj.pgHist) && pj.pgHist.length && reglasDe(pj).conN1) {
                    patch.pgHist = [pj.pgHist[0] + diff, ...pj.pgHist.slice(1)]
                    patch.pgDet = [{ ...(pj.pgDet?.[0] || { n: 1 }), g: pj.pgHist[0] + diff, texto: `N1: ${pj.pgHist[0] + diff} PG (CON subió ${sgn(diff)})` }, ...(pj.pgDet || []).slice(1)]
                  }
                }
              }
              set(patch)
            }}
            title={`Subir ${n} de ${pj.stats[k]} a ${Math.min(18, pj.stats[k] + 2)}`}
          >
            +2 {k.toUpperCase()} ({pj.stats[k]})
          </button>
        ))}
      </div>

      {(slots.length > 0 || idiomasFijosDe(pj).length > (idiomasBase[pj.linaje] || []).length) && <>
        <h3>Idiomas{slots.length > 0 ? ' adicionales' : ' de linaje y clase'}</h3>
        <p>Idiomas fijos: {idiomasFijosDe(pj).join(', ')}.</p>
        {slots.length > 0 && (
          <div className="langs">{slots.map((s, i) => {
            const ya = new Set([...idiomasFijosDe(pj), ...pj.idiomas.filter((x, j) => x && j !== i)])
            return (
              <label key={s.et} className="f">{s.et}
                <select value={pj.idiomas[i] || ''} onChange={(e) => { const x = [...pj.idiomas]; x[i] = e.target.value; set({ idiomas: x }) }}>
                  <option value="">— elige —</option>
                  {s.op.filter((o) => !ya.has(o)).map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
            )
          })}</div>
        )}
      </>}
    </section>
  )
}

function Hoja({ pj, set, D, subirNivel, bajarNivel, ascenderNivel1, copiarEnlace, lvlUpInfo, cerrarLvlUp, irPaso }) {
  const idiomas = [...new Set([...idiomasFijosDe(pj), ...pj.idiomas.filter(Boolean)])]
  const totalConj = D.conocidos.reduce((a, b) => a + b, 0)
  const charSpellDeck = characterSpellDeck(pj.conjuros, spells, { includeTurnUndead: !D.esNv0 && pj.clase === 'sacerdote' })
  const [spellCardsOpen, setSpellCardsOpen] = useState(false)
  const [spellCardsDeck, setSpellCardsDeck] = useState([])
  const slotsId = slotsIdioma(pj)
  const idElegidos = (pj.idiomas || []).filter(Boolean).length
  const falta = []
  if (!pj.nombre) falta.push({ txt: 'nombre', paso: 'Identidad' })
  if (!pj.pg) falta.push({ txt: 'PG', paso: 'Talentos y PG' })
  if (!D.esNv0 && pj.talentos.length < D.nTal) falta.push({ txt: `talentos (${pj.talentos.length}/${D.nTal})`, paso: 'Talentos y PG' })
  if (pj.clase === 'guerrero' && D.maestrias.length === 0) falta.push({ txt: 'Maestría en armas', paso: 'Talentos y PG' })
  if (pj.clase === 'guerrero' && !pj.audacia) falta.push({ txt: 'Audacia (FUE/DES)', paso: 'Talentos y PG' })
  if (pj.clase === 'brujo' && !pj.patron) falta.push({ txt: 'Patrón del Brujo', paso: 'Identidad' })
  if (pj.clase === 'brujo' && !(pj.bendiciones || []).length) falta.push({ txt: 'Bendición Patronal inicial', paso: 'Talentos y PG' })
  if (pj.clase === 'bruja' && !pj.familiar) falta.push({ txt: 'Familiar (cuervo/rata/rana)', paso: 'Identidad' })
  if (pj.clase === 'jinete-desierto' && !pj.montura) falta.push({ txt: 'Montura (Camello/Caballo)', paso: 'Identidad' })
  if (pj.clase === 'ras-godai' && !(pj.donesLoto || []).length) falta.push({ txt: 'Don del Loto Negro inicial', paso: 'Talentos y PG' })
  if (!D.esNv0 && slotsId.length > 0 && idElegidos < slotsId.length) falta.push({ txt: `idiomas (${idElegidos}/${slotsId.length})`, paso: 'Talentos y PG' })
  if (D.atributoConj && (pj.conjuros || []).length < totalConj) falta.push({ txt: `conjuros (${(pj.conjuros || []).length}/${totalConj})`, paso: 'Conjuros' })
  if (D.usados > D.espacios) falta.push({ txt: `sobrecargado (${D.usados}/${D.espacios} esp.)`, paso: 'Equipo' })

  const oroRest = pj.oro0 == null ? null : Math.max(0, pj.oro0 - D.gastado)
  const equipoSlots = []
  const equipoGratis = []
  if (pj.clase === 'ladron') equipoGratis.push('Herramientas de ladrón')
  if (pj.clase === 'sacerdote') equipoGratis.push('Símbolo sagrado')
  for (const it of pj.items || []) {
    const inf = itemInfo(it)
    if (!inf) continue
    if (it.k === 'kit') {
      for (let k = 0; k < it.cant; k++) {
        equipoSlots.push('Antorcha', 'Antorcha', 'Clavos de hierro (10)', 'Cuerda 20 m', 'Gancho de escalada', 'Pedernal y acero', 'Raciones (3)')
        if (!equipoGratis.includes('Mochila')) equipoGratis.push('Mochila')
        else equipoSlots.push('Mochila')
      }
    } else if (it.k === 'custom' && (it.esp ?? 1) === 0) {
      equipoGratis.push(`${inf.nombre}${it.cant > 1 ? ` ×${it.cant}` : ''}`)
    } else if (it.k === 'basico' && inf.gratis && !equipoGratis.includes(inf.nombre)) {
      equipoGratis.push(inf.nombre)
      for (let k = 1; k < it.cant; k++) equipoSlots.push(inf.nombre)
    } else {
      const esp = espaciosItem(it)
      const label = `${inf.nombre}${it.cant > 1 ? ` ×${it.cant}` : ''}${it.eq ? ' (eq.)' : ''}`
      equipoSlots.push(label)
      for (let k = 1; k < esp; k++) equipoSlots.push(`↳ (ocupa ${k + 1}º esp.)`)
    }
  }
  for (let m = 0; m < D.espMonedas; m++) equipoSlots.push('Monedas extra (100+)')
  const retratoUrl = resolverRetrato(pj.imagen, D.cl?.imagen || D.lin?.imagen)
  const ctxVal = { armas: allArmas, armaduras: allArmaduras, armasPermitidas, armadurasPermitidas, itemInfo }
  const habs = habilidadesPj(pj, D)
  const avisosEq = validarEquipo(pj, D, ctxVal)
  const caCfg = caConfiguraciones(pj, D, ctxVal)
  const armasEq = armasEquipo(pj, D)
  const furtivo = furtivoPorArma(armasEq, D.dadosFurtivo)
  const furtivoDe = (nombre) => furtivo.find((f) => f.nombre === nombre)
  const lanz = lanzamiento(pj, D)
  const checks = validarPersonaje(pj, D, ctxVal)
  const hayErrores = checks.some((c) => c.estado === 'error')
  const hayRevisar = checks.some((c) => c.estado !== 'ok')
  const conjBonus = D.atributoConj ? D.m[D.atributoConj] + (D.agudezaEf === 'conjuros' ? 1 : 0) + (D.bonos.conj || 0) : 0
  const magicosPj = (pj.items || []).filter((it) => it.k === 'magico').map((it) => todosMagicos().find((m) => m.id === it.id)).filter(Boolean)
  const printData = {
    nombre: pj.nombre || 'Sin nombre',
    linaje: D.lin?.nombre || '',
    clase: D.esNv0 ? 'Nivel 0' : (D.cl?.nombre || ''),
    nivel: D.nivel,
    titulo: D.titulo,
    alineamiento: pj.alineamiento,
    trasfondo: pj.trasfondo,
    deidad: pj.deidad || (D.patronObj ? `Patrón: ${D.patronObj.nombre}` : '—'),
    stats: Object.fromEntries(STATS.map(([k]) => [k, [pj.stats[k], sgn(D.m[k])]])),
    pg: pj.pg || '',
    ca: D.ca,
    ataques: [
      ...armasEq.map((a) => `${a.nombre}${a.maestra ? ' ★' : ''}, ${a.atq}, ${a.dado}${a.dmg}${furtivoDe(a.nombre) ? ` (furtivo ${furtivoDe(a.nombre).furtivo})` : ''}`),
      ...(D.posesionBonus > 0 ? [`Posesión Demoníaca (3/día): +${D.posesionBonus} daño (3 rondas)`] : []),
    ],
    talentos: [
      ...habs.linaje.map((h) => `Linaje · ${h.nombre}. ${primeraFrase(h.texto)}`),
      ...habs.clase.map((h) => `${h.nombre}. ${primeraFrase(h.texto)}`),
      ...habs.tiradas.map((h) => `${h.nombre}. ${h.texto}`),
      ...(lanz ? [`Lanzamiento: ${lanz.atributo} ${sgn(lanz.car)}${lanz.talento ? ` ${sgn(lanz.talento)} talento` : ''} = ${sgn(lanz.total)}`] : []),
      ...(D.atributoConj ? [`Conjuros (d20 ${sgn(conjBonus)}): ${conjurosDe(pj).map((s) => s.nombre).join(', ') || '—'}`] : []),
      idiomas.length ? `Idiomas. ${idiomas.join(', ')}.` : '',
      pj.notas ? `Notas. ${pj.notas}` : '',
    ],
    equipo: equipoSlots,
    gratis: equipoGratis,
    espaciosMax: D.espacios,
    oro: oroRest == null ? {} : { mo: Math.floor(oroRest / 100), mp: Math.floor((oroRest % 100) / 10) || '', mc: (oroRest % 10) || '' },
    imagen: retratoUrl,
    habilidadesCompletas: [
      { cat: 'Talentos de linaje', items: habs.linaje },
      { cat: 'Habilidades de clase', items: habs.clase },
      { cat: 'Talentos obtenidos por tiradas', items: habs.tiradas },
    ].filter((g) => g.items.length),
    conjurosDetalle: [
      ...(D.atributoConj ? conjurosDe(pj).map((s) => ({ nombre: s.nombre, meta: `${s.circulo}º · ${s.alcance} · ${s.duracion}`, desc: s.desc })) : []),
      ...magicosPj.map((m) => ({ nombre: `✨ ${m.nombre}`, meta: 'Objeto mágico', desc: [m.desc, ...m.rasgos].filter(Boolean).join('\n') })),
    ],
    notas: pj.notas || '',
  }

  const [askPass, setAskPass] = useState(false)
  const [mesaModo, setMesaModo] = useState('jugador') // 'jugador' | 'mj'
  const [jugNombre, setJugNombre] = useState('')
  const [pass, setPass] = useState('')
  const [pubState, setPubState] = useState({ busy: false, ok: false, pending: false, err: '' })
  const [modoTirada, setModoTirada] = useState('norm')
  const [posesionActiva, setPosesionActiva] = useState(false)
  const [multDañoActivo, setMultDañoActivo] = useState(false)
  const [muroEscudos, setMuroEscudos] = useState(false)
  const [diosLobo, setDiosLobo] = useState('Odín')
  const [rolls, setRolls] = useState([])
  const [suerte, setSuerte] = useState(false)
  const [gastados, setGastados] = useState([])
  const [haptic, setHaptic] = useState(getHapticPref)
  const rollRef = useRef(null)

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

  const tirarStat = (label, modNum) => {
    const r = rollD20(modoTirada)
    const total = r.usado + modNum
    const sMod = fmtMod(modNum)
    const detalle = r.d2 == null ? `d20 (${r.d1}) ${sMod}` : `2d20 (${r.d1}, ${r.d2} → ${r.usado}) ${sMod}`
    pushRoll({ id: Date.now() + Math.random(), tipo: 'stat', label, modNum, total, detalle, crit: r.crit, fumble: r.fumble })
  }

  const tirarAtaque = (nombre, atqMod, dado) => {
    let dadoFinal = dado
    let labelFinal = nombre
    if (posesionActiva && D.posesionBonus > 0 && dado) {
      const m = String(dado).trim().match(/^(\d*d\d+)([+-]\d+)?$/i)
      if (m) {
        const curB = m[2] ? parseInt(m[2], 10) : 0
        const nextB = curB + D.posesionBonus
        dadoFinal = `${m[1]}${nextB ? (nextB > 0 ? `+${nextB}` : `${nextB}`) : ''}`
        labelFinal = `${nombre} (🔥 Posesión +${D.posesionBonus})`
      }
    }
    const res = rollAttack({ nombre: labelFinal, atqMod, dado: dadoFinal, modo: modoTirada })
    if (multDañoActivo && res.dmg && (pj.clase === 'jinete-desierto' || pj.clase === 'ras-godai')) {
      const tieneTriple = pj.clase === 'ras-godai' && (pj.donesLoto || []).some((b) => /triple da[nñ]o/i.test(b.texto || ''))
      const mult = tieneTriple ? 3 : 2
      const tagTxt = pj.clase === 'jinete-desierto' ? '⚡ Carga ×2' : `🗡 Asesino ×${mult}`
      res.label = `${res.label} (${tagTxt})`
      res.dmg = { ...res.dmg, total: res.dmg.total * mult, detalle: `${res.dmg.detalle} ×${mult}` }
    }
    pushRoll(res)
  }

  const tirarFloritura = () => {
    const extra = (pj.talentos || []).filter((t) => /floritura.*\+1d6/i.test(t.texto || '')).length
    const nDados = 1 + extra
    const tiradas = Array.from({ length: nDados }, () => d(6))
    const total = tiradas.reduce((a, b) => a + b, 0)
    pushRoll({
      id: Date.now() + Math.random(),
      tipo: 'stat',
      label: `🩸 Floritura (${nDados}d6 PG)`,
      total,
      detalle: `${nDados}d6 (${tiradas.join('+')}) PG recuperados`,
      crit: false,
      fumble: false,
    })
  }

  const tirarPresagio = () => {
    const r = rollD20(modoTirada)
    const total = r.usado + D.m.sab
    const ok = r.crit || (!r.fumble && total >= 9)
    if (ok) setSuerte(true)
    pushRoll({
      id: Date.now() + Math.random(),
      tipo: 'stat',
      label: `🔮 Presagio (CD 9 · ${ok ? '¡Ficha de Suerte!' : 'Fallo'})`,
      modNum: D.m.sab,
      total,
      detalle: `${r.d2 == null ? `d20 (${r.d1})` : `2d20 (${r.d1}, ${r.d2} → ${r.usado})`} ${fmtMod(D.m.sab)} vs CD 9`,
      crit: r.crit,
      fumble: r.fumble,
    })
  }

  const tirarConjuro = (sp) => {
    pushRoll(rollSpell({ nombre: sp.nombre, circulo: sp.circulo || 1, bonus: conjBonus, clase: D.cl?.nombre || '', modo: modoTirada }))
  }

  const toggleGastado = (nombre) => {
    setGastados((g) => (g.includes(nombre) ? g.filter((x) => x !== nombre) : [...g, nombre]))
  }

  const usarSuerte = () => {
    if (!suerte || !rolls.length) return
    const last = rolls[0]
    setSuerte(false)
    if (last.tipo === 'ataque') tirarAtaque(`${last.label} (🍀 Suerte)`, last.atqMod, last.dado)
    else if (last.tipo === 'conjuro') pushRoll(rollSpell({ nombre: last.spellName, circulo: last.circulo, bonus: last.bonus, clase: last.clase, modo: modoTirada }))
    else tirarStat(`${last.label} (🍀 Suerte)`, last.modNum)
  }

  const scriptUrl = (() => {
    try { return JSON.parse(localStorage.getItem('sombraoscura_lobby_cfg_v1'))?.scriptUrl || LOBBY_CONFIG.scriptUrl } catch { return LOBBY_CONFIG.scriptUrl }
  })()

  const buildMesaPersonaje = (jugadorStr = '', estadoStr = '') => {
    const rasgosTxt = [
      D.lin && `${D.lin.rasgo[0]}${pj.linaje === 'elfo' ? ` (+1 ${D.agudezaEf})` : ''} (${D.lin.rasgo[1]})`,
      D.maesArma && `Maestría: ${D.maesArma} (+${D.maesBonus})`,
      pj.clase === 'guerrero' && pj.audacia && `Audacia (${pj.audacia})`,
      D.posesionBonus > 0 && `Posesión Demoníaca (+${D.posesionBonus} daño, 3/día)`,
      D.patronObj && `Patrón: ${D.patronObj.nombre}`,
      ...(pj.bendiciones || []).map((b) => `Bendición: ${b.texto}`),
      D.familiarObj && `Familiar: ${D.familiarObj.nombre}${pj.familiarNombre ? ` (${pj.familiarNombre})` : ''}`,
      pj.clase === 'jinete-desierto' && pj.montura && `Montura: ${pj.montura}${pj.monturaCaracter ? ` (${pj.monturaCaracter})` : ''}`,
      ...(pj.donesLoto || []).map((b) => `Loto Negro: ${b.texto}`),
      ...pj.talentos.map((t) => t.texto),
    ].filter(Boolean).join(' · ')
    const equipoTxt = (pj.items || []).map((it) => {
      const inf = itemInfo(it)
      return inf ? `${inf.nombre}${it.cant > 1 ? ` ×${it.cant}` : ''}` : ''
    }).filter(Boolean).join(', ')
    return {
      nombre: pj.nombre || `${D.lin?.nombre || 'Aventurero'} ${D.cl?.nombre || ''}`.trim(),
      linaje: D.lin?.nombre || '',
      clase: D.esNv0 ? 'Nivel 0' : (D.cl?.nombre || ''),
      nivel: String(D.nivel),
      titulo: D.titulo || '',
      alineamiento: pj.alineamiento || '',
      deidad: pj.deidad || '',
      trasfondo: pj.trasfondo || '',
      idiomas: idiomas.join(', '),
      oro: oroRest == null ? '' : fmtOro(oroRest),
      px: '0',
      rasgo: rasgosTxt,
      fue: `${pj.stats.fue} / ${sgn(D.m.fue)}`,
      des: `${pj.stats.des} / ${sgn(D.m.des)}`,
      con: `${pj.stats.con} / ${sgn(D.m.con)}`,
      int: `${pj.stats.int} / ${sgn(D.m.int)}`,
      sab: `${pj.stats.sab} / ${sgn(D.m.sab)}`,
      car: `${pj.stats.car} / ${sgn(D.m.car)}`,
      pg: String(pj.pg || 1),
      ca: String(D.ca),
      ataques: [
        ...armasEquipo(pj, D).map((a) => `${a.nombre}${a.maestra ? ' ★' : ''} ${a.atq} (${a.dado}${a.dmg})`),
        ...(D.dadosFurtivo ? [`Ataque furtivo +${D.dadosFurtivo}d`] : []),
      ].join(' · '),
      conjuros: D.atributoConj ? conjurosDe(pj).map((s) => s.nombre).join(', ') : '',
      equipo: equipoTxt,
      historia: pj.notas || '',
      imagen: /^https?:\/\//i.test(pj.imagen || '') ? pj.imagen.trim() : (pj.clase || pj.linaje || 'guerrero'),
      jugador: jugadorStr,
      estado: estadoStr,
      oculto: '',
    }
  }

  const descargarJsonJugador = () => {
    const blob = new Blob([JSON.stringify(pj, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    const slug = (pj.nombre || 'personaje').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    a.download = `${slug}${pj.nivel ? `-nivel-${pj.nivel}` : ''}.shadowdark.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const solicitarMesa = async () => {
    if (!scriptUrl) {
      setPubState({ busy: false, ok: false, pending: false, err: 'No hay mesa conectada.' })
      return
    }
    const jug = jugNombre.trim()
    if (!jug) return
    setPubState({ busy: true, ok: false, pending: false, err: '' })
    const personaje = buildMesaPersonaje(jug, 'pendiente')
    try {
      const res = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'solicitar_personaje', personaje }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'El MJ todavía no habilitó el envío directo en esta mesa.')
      setAskPass(false)
      setPubState({ busy: false, ok: true, pending: true, err: '' })
    } catch (ex) {
      setPubState({
        busy: false,
        ok: false,
        pending: false,
        err: `${ex.message} Podés descargar el archivo .json abajo y mandárselo al MJ para que lo apruebe con «📥 Importar PJ».`,
      })
    }
  }

  const mandarMesa = async (claveUsar) => {
    if (!scriptUrl) {
      setPubState({ busy: false, ok: false, pending: false, err: 'No hay Apps Script configurado para la mesa.' })
      return
    }
    const clave = claveUsar || sessionStorage.getItem('sombraoscura_mj_key') || ''
    if (!clave) {
      setMesaModo('mj')
      setAskPass(true)
      return
    }
    setPubState({ busy: true, ok: false, pending: false, err: '' })
    const personaje = buildMesaPersonaje('', '')
    try {
      const res = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'guardar_personaje', clave, id: null, personaje }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'No se pudo subir a la mesa')
      sessionStorage.setItem('sombraoscura_mj_key', clave)
      setAskPass(false)
      setPass('')
      setPubState({ busy: false, ok: true, pending: false, err: '' })
    } catch (ex) {
      setPubState({ busy: false, ok: false, pending: false, err: ex.message })
    }
  }

  return (
    <>
      <section className="sheet noprint-sheet">
        <div className="noprint sheet-actions">
          <button className="btn" onClick={() => { if (hayErrores) flash('⚠ El validador detectó errores: revisalos antes de compartir la ficha.'); printConTitulo(tituloPersonaje(pj)) }}><IconPrint size={15} /> Imprimir / guardar PDF</button>
          {charSpellDeck.length > 0 && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => { setSpellCardsDeck(charSpellDeck); setSpellCardsOpen(true) }}
            >
              <IconBook size={15} /> Tarjetas de conjuros ({charSpellDeck.length})
            </button>
          )}
          <button className="btn ghost" onClick={copiarEnlace}><IconLink size={15} /> Copiar enlace del PJ</button>
          {D.esNv0 && (
            <button className="btn" onClick={ascenderNivel1}>⚔ ¡Sobrevivió! Ascender a Nivel 1</button>
          )}
          {!D.esNv0 && D.nivel > 1 && pj.clase && (
            <button className="btn ghost" onClick={bajarNivel}>⬇ Bajar a Nv. {D.nivel - 1}</button>
          )}
          {!D.esNv0 && D.nivel < 10 && pj.clase && (
            <button className="btn ghost" onClick={subirNivel}>⬆ Subir a Nv. {D.nivel + 1}</button>
          )}
          {scriptUrl && (
            <button
              type="button"
              className="btn ghost"
              disabled={pubState.busy}
              onClick={() => {
                setPubState({ busy: false, ok: false, pending: false, err: '' })
                setAskPass((v) => !v)
              }}
            >
              {pubState.busy ? 'Enviando…' : '📤 Enviar a la mesa'}
            </button>
          )}
          {falta.length > 0 && (
            <div className="row" style={{ gap: 6, width: '100%' }}>
              <span className="hint" style={{ color: '#f2b86b' }}>⚠ Verificador — pendientes:</span>
              {falta.map((f) => (
                <button key={f.txt} type="button" className="btn ghost sm" onClick={() => irPaso(f.paso)}>{f.txt} →</button>
              ))}
            </div>
          )}
          <span className="hint">Se guarda automáticamente en este navegador.</span>
        </div>
        {lvlUpInfo && (
          <div className="panel noprint" style={{ borderColor: 'var(--accent)', marginBottom: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b style={{ color: 'var(--accent)' }}>
                {lvlUpInfo.tipo === 'down'
                  ? `⬇ Bajaste a Nivel ${lvlUpInfo.nivel}${lvlUpInfo.titulo ? ` (${lvlUpInfo.titulo})` : ''}`
                  : `⬆ ¡Subiste a Nivel ${lvlUpInfo.nivel}!${lvlUpInfo.titulo ? ` (${lvlUpInfo.titulo})` : ''}`}
              </b>
              <button type="button" className="btn ghost sm" onClick={cerrarLvlUp}>✕</button>
            </div>
            {lvlUpInfo.tipo === 'down' ? (
              <p style={{ margin: '6px 0' }}>
                {lvlUpInfo.lost > 0 ? <>Se restaron <b>−{lvlUpInfo.lost} PG</b> del nivel anterior.</> : 'Nivel ajustado.'} Talentos y conjuros recortados al tope de Nivel {lvlUpInfo.nivel}.
              </p>
            ) : (
              <>
                <p style={{ margin: '6px 0' }}>
                  <b>+{lvlUpInfo.gain} PG</b> ({lvlUpInfo.entry}) · Próximo nivel a los <b>{lvlUpInfo.nivel * 10} PX</b>.
                </p>
                <div className="row">
                  {lvlUpInfo.ganaTalento && (
                    <button type="button" className="btn sm" onClick={() => { cerrarLvlUp(); irPaso('Talentos y PG') }}>🎲 Tirar nuevo talento →</button>
                  )}
                  {lvlUpInfo.nuevosConj > 0 && (
                    <button type="button" className="btn sm" onClick={() => { cerrarLvlUp(); irPaso('Conjuros') }}>✨ Elegir {lvlUpInfo.nuevosConj} conjuro{lvlUpInfo.nuevosConj > 1 ? 's' : ''} nuevo{lvlUpInfo.nuevosConj > 1 ? 's' : ''} →</button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
        {askPass && (
          <div className="panel admin-login noprint" style={{ marginBottom: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="seg">
                <button type="button" className={mesaModo === 'jugador' ? 'on' : ''} onClick={() => setMesaModo('jugador')}>👤 Jugador (pedir aprobación)</button>
                <button type="button" className={mesaModo === 'mj' ? 'on' : ''} onClick={() => setMesaModo('mj')}>🔒 MJ (subir directo)</button>
              </div>
              <button type="button" className="btn ghost sm" onClick={() => setAskPass(false)}>✕</button>
            </div>
            {mesaModo === 'jugador' ? (
              <form onSubmit={(e) => { e.preventDefault(); if (jugNombre.trim()) solicitarMesa() }}>
                <p className="hint" style={{ margin: '0 0 8px' }}>
                  Tu personaje llegará como <b>pendiente</b> y aparecerá en la mesa en cuanto el MJ lo apruebe.
                </p>
                <div className="row" style={{ gap: 8 }}>
                  <input autoFocus value={jugNombre} onChange={(e) => setJugNombre(e.target.value)} placeholder="Tu nombre o apodo…" maxLength={32} />
                  <button type="submit" className="btn sm" disabled={!jugNombre.trim() || pubState.busy}>
                    {pubState.busy ? 'Enviando…' : '📨 Enviar solicitud al MJ'}
                  </button>
                  <button type="button" className="btn ghost sm" onClick={descargarJsonJugador} title="Descargar archivo .json para pasarle al MJ">
                    ⬇ Descargar .json
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (pass.trim()) mandarMesa(pass.trim()) }}>
                <div className="row" style={{ gap: 8 }}>
                  <b>🔒 Clave de MJ para publicar directo:</b>
                  <input autoFocus type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Clave de MJ…" />
                  <button type="submit" className="btn sm" disabled={!pass.trim() || pubState.busy}>Subir</button>
                </div>
              </form>
            )}
          </div>
        )}
        {pubState.err && <div className="lobby-err noprint">{pubState.err}</div>}
        {pubState.ok && (
          <div className="panel noprint" style={{ borderColor: '#34a862', marginBottom: 14 }}>
            <span style={{ color: '#8ee6ae' }}>
              {pubState.pending
                ? <>✓ ¡Solicitud enviada! <b>{pj.nombre || 'Tu personaje'}</b> quedó en espera de aprobación del MJ.</>
                : <>✓ ¡<b>{pj.nombre || 'Personaje'}</b> publicado en tu Google Sheet!</>}
            </span>{' '}
            <Link to="/" className="btn ghost sm" style={{ marginLeft: 8 }}>Ver en la Mesa →</Link>
          </div>
        )}
        <div className="sheet-head">
          <div>
            <h1>{pj.nombre || 'Sin nombre'}</h1>
            <p className="lead">{D.lin?.nombre} {D.esNv0 ? 'Campesino' : D.cl?.nombre}{!D.esNv0 && D.titulo && ` · ${D.titulo}`} · Nivel {D.nivel} · {pj.alineamiento}{pj.deidad && ` · ${pj.deidad}`}</p>
            <p><b>Trasfondo:</b> {pj.trasfondo} — {trasfondos.find((t) => t.nombre === pj.trasfondo)?.detalle}</p>
            {D.patronObj && <p><b>Patrón:</b> {D.patronObj.nombre} ({D.patronObj.epiteto})</p>}
            {D.familiarObj && <p><b>Familiar:</b> {D.familiarObj.nombre}{pj.familiarNombre ? ` «${pj.familiarNombre}»` : ''} — habla Común y puede originar tus conjuros</p>}
            {D.posesionBonus > 0 && <p><b>Posesión Demoníaca:</b> 3/día, <b>+{D.posesionBonus}</b> al daño durante 3 rondas</p>}
            {pj.clase === 'jinete-desierto' && pj.montura && <p><b>Montura:</b> {pj.montura}{pj.monturaCaracter ? ` (${pj.monturaCaracter})` : ''} — +{D.monturaBonusCA} CA mientras montas, +{D.monturaBonusCA} NV para la montura</p>}
            {D.esNv0 && <p className="hint">{pj.pgLog || 'Personaje de Nivel 0 (Embudo): puede usar cualquier armadura hasta ascender a Nivel 1.'}</p>}
          </div>
          {retratoUrl && (
            <div className="sheet-img-wrap">
              <img src={retratoUrl} alt="" className="sheet-img" onError={(e) => { if (D.cl?.imagen) e.currentTarget.src = D.cl.imagen }} />
              <label className="btn ghost sm file-btn noprint" style={{ width: '100%', textAlign: 'center', marginTop: 4 }}>
                📷 Cambiar retrato
                <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) leerImagenArchivo(f, (dataUrl) => set({ imagen: dataUrl })); e.target.value = '' }} hidden />
              </label>
            </div>
          )}
        </div>
        <div className="roll-toolbar noprint">
          <span className="hint"><IconD20 size={15} /> Tocá atributos, armas o conjuros para tirar:</span>
          <div className="row" style={{ gap: 6 }}>
            <div className="seg">
              <button type="button" className={modoTirada === 'norm' ? 'on' : ''} onClick={() => setModoTirada('norm')}>Normal</button>
              <button type="button" className={modoTirada === 'vent' ? 'on' : ''} onClick={() => setModoTirada('vent')}>Ventaja</button>
              <button type="button" className={modoTirada === 'desv' ? 'on' : ''} onClick={() => setModoTirada('desv')}>Desventaja</button>
            </div>
            <button type="button" className={`btn ghost sm${suerte ? ' sel' : ''}`} onClick={() => setSuerte((s) => !s)} title="Activar o gastar Ficha de Suerte">
              <IconClover size={15} /> {suerte ? 'Suerte' : '—'}
            </button>
            <button type="button" className={`btn ghost sm${haptic ? ' sel' : ''}`} onClick={toggleHaptic} title="Vibración táctil al tirar dados">
              {haptic ? <IconVibrate size={16} /> : <IconBellOff size={16} />}
            </button>
          </div>
        </div>
        <div className="stats">
          {STATS.map(([k, n]) => (
            <button key={k} type="button" className="stat stat-btn" onClick={() => tirarStat(k.toUpperCase(), D.m[k])} title={`Tirar prueba de ${n} (${sgn(D.m[k])})`}>
              <label>{n}</label>
              <div className="val">{pj.stats[k]}</div>
              <div className="mod">{sgn(D.m[k])}</div>
            </button>
          ))}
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
              {rolls[0].tipo === 'conjuro' && !rolls[0].exito && !gastados.includes(rolls[0].spellName) && (
                <button type="button" className="btn ghost sm" onClick={() => toggleGastado(rolls[0].spellName)}>
                  ✕ Marcar perdido
                </button>
              )}
              {suerte && (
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
        <div className="stats vitals">
          <div className="stat"><label>PG</label><div className="val">{pj.pg || '—'}</div></div>
          <div className="stat"><label>CA{D.monturaBonusCA > 0 ? ` (${D.ca + D.monturaBonusCA} 🐎)` : muroEscudos ? ' (Muro)' : ''}</label><div className="val">{muroEscudos ? 20 : D.ca}</div></div>
          <div className="stat"><label>Espacios</label><div className="val">{D.espacios}</div></div>
        </div>
        {(D.penalArmadura || D.avisoEscudo2M.length > 0) && (
          <p className="hint noprint" style={{ color: '#f2b86b', margin: '0 0 12px' }}>
            {D.penalArmadura && <>⚠ {D.penalArmadura} </>}
            {D.avisoEscudo2M.length > 0 && <>🛡 Llevás escudo equipado, pero {D.avisoEscudo2M.length === 1 ? 'tu única arma requiere' : 'todas tus armas requieren'} dos manos ({D.avisoEscudo2M.join(', ')}) — no podés usarlos a la vez.</>}
          </p>
        )}
        {(avisosEq.length > 0 || caCfg.length > 1) && (
          <div className="noprint chk-panel">
            {caCfg.length > 1 && (
              <details>
                <summary><b>CA dinámica</b> · {caCfg.length} configuraciones</summary>
                <ul>{caCfg.map((c) => <li key={c.det}><b>CA {c.ca}</b> — {c.det}</li>)}</ul>
              </details>
            )}
            {avisosEq.length > 0 && <ul className="chk-warn">{avisosEq.map((a, i) => <li key={i}>{a.nivel === 'error' ? '⛔' : '⚠'} {a.txt}</li>)}</ul>}
          </div>
        )}
        <details className="noprint chk-panel" open={hayRevisar}>
          <summary><b>Validación del personaje</b> · {hayErrores ? '⛔ hay errores' : hayRevisar ? '⚠ revisar' : '✓ todo correcto'}</summary>
          <ul className="chk-list">
            {checks.map((c) => (
              <li key={c.id} className={`chk-${c.estado}`}>
                <span>{c.estado === 'ok' ? '✓' : c.estado === 'error' ? '⛔' : '⚠'} {c.label}</span>
                <b>{c.estado === 'ok' ? 'Correcto' : c.estado === 'error' ? 'Error' : 'Revisar'}</b>
                {c.detalle && <small>{c.detalle}</small>}
              </li>
            ))}
          </ul>
        </details>
        <div className="cols">
          <div>
            <h3>Talentos de linaje · {D.lin?.nombre}</h3>
            {habs.linaje.map((h) => <p key={h.nombre}><b>{h.nombre}.</b> {h.texto}</p>)}
            <h3>Clase: {D.cl?.nombre}</h3>
            <dl>{D.cl?.stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <h3>Habilidades de clase</h3>
            {habs.clase.map((h, i) => <p key={`${h.nombre}-${i}`}><b>{h.nombre}.</b> {h.texto}</p>)}
          </div>
          <div>
            <h3>Talentos obtenidos por tiradas</h3>
            <ul>
              {habs.tiradas.map((h, i) => <li key={i}>{h.texto}</li>)}
              {!habs.tiradas.length && <li>—</li>}
            </ul>
            <h3>Idiomas</h3>
            <p>{idiomas.join(', ')}</p>
            <h3>Equipo ({D.usados}/{D.espacios} espacios{D.espMonedas > 0 ? `, incluye ${D.espMonedas} por monedas` : ''})</h3>
            <ul>
              {pj.clase === 'ladron' && <li>Herramientas de ladrón (no ocupa espacio)</li>}
              {pj.clase === 'sacerdote' && <li>Símbolo sagrado (no ocupa espacio)</li>}
              {(pj.items || []).map((it, i) => <li key={i}>{itemInfo(it)?.nombre}{it.cant > 1 && ' ×' + it.cant}{it.eq && ' (equipado)'}</li>)}
              {!(pj.items || []).length && pj.clase !== 'ladron' && pj.clase !== 'sacerdote' && <li>—</li>}
            </ul>
            <p>Oro restante: {pj.oro0 == null ? '—' : fmtOro(Math.max(0, pj.oro0 - D.gastado))}</p>
            {pj.clase === 'lobo-de-mar' && !D.esNv0 && (
              <div className="row noprint" style={{ marginBottom: 10, gap: 6, flexWrap: 'wrap' }}>
                <div className="seg">
                  {cs3Deidades.map((dd) => (
                    <button key={dd.nombre} type="button" className={diosLobo === dd.nombre ? 'on' : ''} onClick={() => setDiosLobo(dd.nombre)} title={dd.bendicionLobo}>
                      ❄ {dd.nombre}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className={`btn ghost sm${muroEscudos ? ' sel' : ''}`}
                  onClick={() => setMuroEscudos((v) => !v)}
                  title="Con escudo equipado, usa tu acción para subir tu CA a 20"
                >
                  🛡 Muro de Escudos ({muroEscudos ? 'CA 20 ACTIVO' : 'CA 20'})
                </button>
              </div>
            )}
            {pj.clase === 'vidente' && !D.esNv0 && (
              <div className="row noprint" style={{ marginBottom: 10, gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={tirarPresagio}
                  title="3/día, SAB CD 9 para ganar una ficha de suerte"
                >
                  🔮 Presagio (3/día · SAB CD 9)
                </button>
              </div>
            )}
            {armasEquipo(pj, D).length > 0 && <><h3>Ataques <span className="hint noprint">(tocá para tirar ataque + daño)</span></h3>
              {D.posesionBonus > 0 && (
                <div className="row noprint" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`btn ghost sm${posesionActiva ? ' sel' : ''}`}
                    onClick={() => setPosesionActiva((v) => !v)}
                    title="Sumar automáticamente la bonificación de daño de Posesión Demoníaca a tus ataques"
                  >
                    🔥 Posesión Demoníaca ({posesionActiva ? 'ACTIVA' : '3/día'} · +{D.posesionBonus} daño)
                  </button>
                </div>
              )}
              {pj.clase === 'jinete-desierto' && !D.esNv0 && (
                <div className="row noprint" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`btn ghost sm${multDañoActivo ? ' sel' : ''}`}
                    onClick={() => setMultDañoActivo((v) => !v)}
                    title="Duplicar el daño cuerpo a cuerpo al cargar (3/día)"
                  >
                    ⚡ Carga ({multDañoActivo ? 'ACTIVA' : '3/día'} · ×2 daño CC)
                  </button>
                </div>
              )}
              {pj.clase === 'ras-godai' && !D.esNv0 && (
                <div className="row noprint" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`btn ghost sm${multDañoActivo ? ' sel' : ''}`}
                    onClick={() => setMultDañoActivo((v) => !v)}
                    title="Multiplicar el daño contra objetivos desprevenidos"
                  >
                    🗡 Asesino ({multDañoActivo ? 'ACTIVO' : 'desprevenidos'} · {(pj.donesLoto || []).some((b) => /triple da[nñ]o/i.test(b.texto || '')) ? '×3' : '×2'} daño)
                  </button>
                </div>
              )}
              {pj.clase === 'luchador-foso' && !D.esNv0 && (
                <div className="row noprint" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={tirarFloritura}
                    title="3/día, recuperas 1d6 PG al impactar con un ataque cuerpo a cuerpo"
                  >
                    🩸 Floritura (3/día · recuperar PG)
                  </button>
                </div>
              )}
              <div className="play-atqs noprint">
                {armasEquipo(pj, D).map((a, i) => (
                  a.dados.length > 1 ? (
                    <div key={i} className="patq-dual">
                      <span className="patq-name"><b>{a.nombre}{a.maestra && ' ★'}</b> <small>{a.atq}</small></span>
                      <div className="row" style={{ gap: 6 }}>
                        {a.dados.map((dd, j) => (
                          <button key={j} type="button" className="btn ghost sm" onClick={() => tirarAtaque(`${a.nombre} (${j === 0 ? '1M' : '2M'})`, a.atqNum, dd)}>
                            🎲 {j === 0 ? '1M' : '2M'} ({dd})
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button key={i} type="button" className="patq-btn" onClick={() => tirarAtaque(a.nombre, a.atqNum, a.dados[0] || '')}>
                      <span>⚔ <b>{a.nombre}{a.maestra && ' ★'}</b></span>
                      <span className="patq-meta">{a.atq} · {a.dado}{a.dmg}</span>
                    </button>
                  )
                ))}
              </div>
              {D.dadosFurtivo > 0 && <>
                <p className="hint"><b>Ataque furtivo (Nv. {D.nivel}):</b> +{D.dadosFurtivo} {D.dadosFurtivo === 1 ? 'dado' : 'dados'} de daño de arma contra criaturas desprevenidas.</p>
                {furtivo.length > 0 && (
                  <div className="tablewrap">
                    <table>
                      <thead><tr><th>Arma</th><th>Daño normal</th><th>Daño furtivo</th><th>Usa</th></tr></thead>
                      <tbody>{furtivo.map((f) => <tr key={f.nombre}><td>{f.nombre}</td><td>{f.normal}</td><td><b>{f.furtivo}</b></td><td>{f.usa}</td></tr>)}</tbody>
                    </table>
                  </div>
                )}
              </>}
            </>}
            {D.atributoConj && <><h3>Conjuros {gastados.length > 0 && <button type="button" className="btn ghost sm noprint" style={{ marginLeft: 8 }} onClick={() => setGastados([])}>🏕 Recuperar todos</button>}</h3>
              <div className="tablewrap">
                <table>
                  <thead><tr><th>Lanzamiento</th><th>Característica</th><th>Talento</th><th>Total</th></tr></thead>
                  <tbody><tr><td>d20</td><td>{lanz.atributo} {sgn(lanz.car)}</td><td>{lanz.talento ? sgn(lanz.talento) : '—'}</td><td><b>{sgn(lanz.total)}</b></td></tr></tbody>
                </table>
              </div>
              <p className="hint">CD 10 + círculo del conjuro.</p>
              {conjurosDe(pj).map((sp) => {
                const lost = gastados.includes(sp.nombre)
                return (
                  <details key={sp.id} open className={`spell${lost ? ' lost' : ''}`}>
                    <summary className="spell-cast-sum">
                      <span><b>{lost ? '✕ ' : ''}{sp.nombre}</b> <span className="hint">· {sp.circulo}º · {sp.alcance} · {sp.duracion}</span></span>
                      <span className="row noprint" style={{ gap: 6 }} onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn ghost sm" disabled={lost} onClick={() => tirarConjuro(sp)}>🎲 CD {10 + sp.circulo}</button>
                        <button type="button" className="btn ghost sm" onClick={() => toggleGastado(sp.nombre)} title={lost ? 'Recuperar conjuro' : 'Marcar como perdido'}>
                          {lost ? '↺' : '✕'}
                        </button>
                      </span>
                    </summary>
                    <p>{sp.desc}</p>
                  </details>
                )
              })}</>}
            {magicosPj.length > 0 && <><h3>Objetos mágicos</h3>
              {magicosPj.map((m) => <details key={m.id} open className="spell"><summary><b>✨ {m.nombre}</b></summary><p>{m.desc}{'\n'}{m.rasgos.join('\n')}</p></details>)}</>}
            <h3>Notas</h3>
            <textarea className="notas noprint" rows="4" value={pj.notas || ''} onChange={(e) => set({ notas: e.target.value })} placeholder="Conjuros de pergamino, detalles de talentos, notas de campaña…" />
            {pj.notas && <p className="print-only">{pj.notas}</p>}
          </div>
        </div>
      </section>
      <PrintSheet data={printData} />
      <ItemCardsModal
        open={spellCardsOpen}
        onClose={() => setSpellCardsOpen(false)}
        kind="spells"
        title={pj.nombre ? `Conjuros de ${pj.nombre}` : 'Tarjetas de conjuros'}
        deck={spellCardsDeck}
        catalog={spells}
        onChangeQty={(id, qty) => setSpellCardsDeck((cur) => qty <= 0 ? cur.filter((x) => x.id !== id) : cur.map((x) => (x.id === id ? { ...x, qty: Math.min(36, qty) } : x)))}
        onClear={() => setSpellCardsDeck([])}
      />
    </>
  )
}


export function armasEquipo(pj, D) {
  const semi = pj.linaje === 'semiorco' ? 1 : 0
  const elfoDist = D.agudezaEf === 'distancia' ? 1 : 0
  const bAtq = D.bonos?.atq || 0
  const vistos = new Set()
  return (pj.items || []).filter((it) => {
    if (it.k !== 'arma' || vistos.has(it.id) || !allArmas.some((x) => x.id === it.id)) return false
    vistos.add(it.id)
    return true
  }).map((it) => {
    const a = allArmas.find((x) => x.id === it.id)
    const maestra = pj.clase === 'guerrero' && (D.maestrias || []).includes(a.id)
    const mB = maestra ? D.maesBonus : 0
    const melee = a.tipo.includes('CC'), dist = a.tipo.includes('AD')
    const sutil = a.prop.includes('Sutil')
    const mm = sutil ? Math.max(D.m.fue, D.m.des) : D.m.fue
    const distBase = a.tipo === 'AD' ? D.m.des : (sutil ? Math.max(D.m.fue, D.m.des) : D.m.fue)
    const partes = []
    const meleeNum = mm + semi + bAtq + mB
    const distNum = distBase + elfoDist + bAtq + mB
    if (melee) partes.push(`CC ${sgn(meleeNum)}`)
    if (dist) partes.push(`Dist ${sgn(distNum)}`)
    const dm = (melee ? semi : 0) + mB
    const dmgStr = dm ? ` ${sgn(dm)}` : ''
    return { ...a, maestra, atq: partes.join(' / '), atqNum: melee ? meleeNum : distNum, dmg: dmgStr, dados: splitDamageOptions(`${a.dado}${dmgStr}`) }
  })
}

function Equipo({ pj, set, D, supps }) {
  const [cNombre, setCNombre] = useState('')
  const [cEsp, setCEsp] = useState(1)
  const [mQuery, setMQuery] = useState('')
  const [shopTab, setShopTab] = useState('armas') // 'armas' | 'armaduras' | 'basico' | 'magicos'
  const [shopQ, setShopQ] = useState('')
  const [soloPagables, setSoloPagables] = useState(false)
  const [modoGratis, setModoGratis] = useState(false)
  const [undo, setUndo] = useState(null)
  const undoTimer = useRef(null)
  const items = pj.items || []
  const addCustom = (e) => {
    e.preventDefault()
    if (!cNombre.trim()) return
    set({ items: [...items, { k: 'custom', id: uid(), nombre: cNombre.trim(), esp: cEsp, cant: 1, gratis: true }] })
    setCNombre('')
  }
  const addMagico = (id) => {
    if (!id) return
    set({ items: [...items, { k: 'magico', id, cant: 1, gratis: true }] })
  }
  const magLista = [...mergeHomebrewMagic(loadHomebrew().magic, loadTableHomebrewMagic()), ...getMagicItems(supps)]
  const magFiltrados = magLista.filter((m) => !mQuery.trim() || m.nombre.toLowerCase().includes(mQuery.trim().toLowerCase()))
  const pAr = armasPermitidas[pj.clase], pAm = armadurasPermitidas[pj.clase]
  const armasDisp = getArmas({
    cs2: !!supps?.cs2 || ['jinete-desierto', 'luchador-foso', 'ras-godai'].includes(pj.clase),
    cs3: !!supps?.cs3 || ['lobo-de-mar', 'vidente'].includes(pj.clase),
  })
  const armadDisp = getArmaduras({ cs3: !!supps?.cs3 || pj.clase === 'lobo-de-mar' })
  const armasOk = armasDisp.filter((a) => !pAr || pAr.includes(a.id))
  const armadOk = armadDisp.filter((a) => !pAm || pAm.includes(a.id))
  const oro = pj.oro0 == null ? 0 : pj.oro0 - D.gastado
  const tirarOro = () => set({ oro0: (d(6) + d(6)) * 5 * 100, items: [] })
  const puedePagar = (precio) => modoGratis || (pj.oro0 != null && (precio || 0) <= oro)
  const cantDe = (k, id) => items.filter((x) => x.k === k && x.id === id).reduce((s, x) => s + (x.cant || 1), 0)

  const add = (k, id, extra = {}) => {
    const info = itemInfo({ k, id })
    if (!info) return
    const esGratis = modoGratis || !!extra.gratis
    if (!esGratis && (pj.oro0 == null || (info.precio || 0) > oro)) return
    const ex = items.findIndex((x) => x.k === k && x.id === id && !!x.gratis === esGratis)
    if (ex >= 0 && k !== 'armadura') set({ items: items.map((x, i) => (i === ex ? { ...x, cant: x.cant + 1 } : x)) })
    else set({ items: [...items, { k, id, cant: 1, ...(esGratis ? { gratis: true } : {}), eq: k === 'armadura' && !items.some((x) => x.k === 'armadura' && x.eq && !!allArmaduras.find((a) => a.id === x.id)?.escudo === !!info.escudo), ...extra }] })
  }
  const quitarPorId = (k, id) => {
    const idx = [...items].reverse().findIndex((x) => x.k === k && x.id === id)
    if (idx < 0) return
    quitar(items.length - 1 - idx)
  }
  const quitar = (i) => {
    const inf = itemInfo(items[i])
    const prevItems = items
    set({ items: items.flatMap((x, j) => (j !== i ? [x] : x.cant > 1 ? [{ ...x, cant: x.cant - 1 }] : [])) })
    if (inf) {
      clearTimeout(undoTimer.current)
      setUndo({ nombre: inf.nombre, prevItems })
      undoTimer.current = setTimeout(() => setUndo(null), 6000)
    }
  }
  const deshacerQuitar = () => {
    if (!undo) return
    clearTimeout(undoTimer.current)
    set({ items: undo.prevItems })
    setUndo(null)
  }
  const rapido = () => {
    const ar = pick(armasOk)
    const cuero = armadOk.find((a) => a.id === 'gambeson')
    set({
      oro0: 500, items: [
        { k: 'kit', id: 'kit', cant: 1, gratis: true },
        { k: 'arma', id: ar.id, cant: 1, gratis: true },
        ...(cuero ? [{ k: 'armadura', id: 'gambeson', cant: 1, eq: true, gratis: true }] : []),
      ]
    })
  }
  const equipar = (i) => set({
    items: items.map((x, j) => {
      const a = armaduras.find((z) => z.id === x.id)
      const b = armaduras.find((z) => z.id === items[i].id)
      if (x.k !== 'armadura') return x
      if (j === i) return { ...x, eq: !x.eq }
      return !!a?.escudo === !!b?.escudo && !items[i].eq ? { ...x, eq: false } : x
    })
  })

  const qNorm = shopQ.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const matchShop = (txt, precio) => {
    if (soloPagables && !puedePagar(precio)) return false
    if (!qNorm) return true
    return txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(qNorm)
  }
  const armasFilt = armasOk.filter((a) => matchShop(`${a.nombre} ${a.prop} ${a.alc} ${a.dado}`, a.precio))
  const armadFilt = armadOk.filter((a) => matchShop(`${a.nombre} ${a.prop}`, a.precio))
  const basicoFilt = equipoBasico.filter((e) => matchShop(e.nombre, e.precio))
  const showKit = matchShop(`${kitIncursor.nombre} ${kitIncursor.contenido.join(' ')}`, kitIncursor.precio)
  const tieneKit = items.some((x) => x.k === 'kit' && x.cant > 0)

  return (
    <section className="panel shop-panel">
      <h2>Equipo</h2>
      <p>Los personajes de nivel 1 empiezan con 2d6 × 5 monedas de oro{D.esNv0 ? ' (en Nivel 0 empezás con 1d4 objetos aleatorios)' : ''}. Usa solo el equipo permitido para tu clase ({D.cl?.nombre || 'Nivel 0: cualquier armadura'}).</p>
      {(() => {
        const av = validarEquipo(pj, D, { armas: allArmas, armaduras: allArmaduras, armasPermitidas, armadurasPermitidas, itemInfo })
        return av.length > 0 ? <ul className="chk-warn noprint">{av.map((x, i) => <li key={i}>{x.nivel === 'error' ? '⛔' : '⚠'} {x.txt}</li>)}</ul> : null
      })()}
      <div className="row" style={{ marginBottom: 10 }}>
        <button className="btn" onClick={tirarOro}><IconD20 size={15} /> Tirar oro (2d6×5)</button>
        <button className="btn ghost" onClick={rapido}>Equipo rápido (kit + arma + armadura, 5 mo)</button>
        <label className="row" style={{ gap: 6 }}>
          <span className="hint">Oro manual (mo):</span>
          <input type="number" inputMode="numeric" min="0" style={{ width: 84 }} value={pj.oro0 == null ? '' : pj.oro0 / 100} onChange={(e) => set({ oro0: Math.max(0, +e.target.value || 0) * 100 })} />
        </label>
      </div>

      <div className="shop-hud">
        <div className="shop-hud-stats">
          <span className="meta-pill">
            Oro: <b>{pj.oro0 == null ? 'Sin tirar' : fmtOro(Math.max(0, oro))}</b>
          </span>
          <span className={`meta-pill${D.usados > D.espacios ? ' full' : ''}`}>
            Espacios: <b>{D.usados}/{D.espacios}</b>{D.usados > D.espacios ? ' ⚠' : ''}
          </span>
          <span className="meta-pill">CA: <b>{D.ca}</b></span>
        </div>
        <button
          type="button"
          className={`btn ghost sm${modoGratis ? ' sel' : ''}`}
          onClick={() => setModoGratis((v) => !v)}
          title="Permite añadir cualquier objeto sin gastar oro (útil para botín o PJ de nivel 2+)"
        >
          {modoGratis ? '✓ Modo botín (0 mo)' : '+ Modo botín (gratis)'}
        </button>
      </div>

      {(D.penalArmadura || D.avisoEscudo2M.length > 0) && (
        <p className="hint" style={{ color: '#f2b86b', margin: '6px 0 10px' }}>
          {D.penalArmadura && <>⚠ {D.penalArmadura} </>}
          {D.avisoEscudo2M.length > 0 && <>🛡 Llevás escudo equipado, pero {D.avisoEscudo2M.length === 1 ? 'tu única arma requiere' : 'todas tus armas requieren'} dos manos ({D.avisoEscudo2M.join(', ')}).</>}
        </p>
      )}

      <h3>Tu equipo ({items.length})</h3>
      <ul className="tal tal-gear">
        {items.map((it, i) => {
          const inf = itemInfo(it)
          if (!inf) return null
          return (
            <li key={i}>
              <span style={{ flex: 1 }}>
                {inf.nombre}{it.cant > 1 && ` ×${it.cant}`}{' '}
                <span className="hint">· {espaciosItem(it, tieneKit && it.k === 'basico')} esp.{it.gratis ? ' · gratis' : ''}</span>
              </span>
              {it.k === 'armadura' && (
                <button className={`btn ghost sm ${it.eq ? 'sel' : ''}`} onClick={() => equipar(i)}>
                  {it.eq ? 'Equipado ✓' : 'Equipar'}
                </button>
              )}
              {(it.k === 'basico' || it.k === 'kit') && (
                <button
                  type="button"
                  className="btn ghost sm"
                  aria-label={`Sumar otro ${inf.nombre}`}
                  disabled={!it.gratis && !puedePagar(inf.precio)}
                  onClick={() => add(it.k, it.id, it.gratis ? { gratis: true } : {})}
                >
                  +
                </button>
              )}
              <button className="btn ghost sm" aria-label={`Quitar ${inf.nombre}`} onClick={() => quitar(i)}>−</button>
            </li>
          )
        })}
        {!items.length && <li className="hint">Nada todavía. Elegí equipo en la tienda abajo.</li>}
      </ul>
      {undo && createPortal(
        <div className="undo-bar" role="status">
          <span>Se quitó <b>{undo.nombre}</b></span>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn sm" onClick={deshacerQuitar}><IconUndo size={15} /> Deshacer</button>
            <button type="button" className="btn ghost sm" onClick={() => setUndo(null)} aria-label="Cerrar">✕</button>
          </div>
        </div>,
        document.body
      )}

      <div className="shop-bar">
        <div className="seg shop-tabs">
          <button type="button" className={shopTab === 'armas' ? 'on' : ''} onClick={() => setShopTab('armas')}>Armas ({armasOk.length})</button>
          <button type="button" className={shopTab === 'armaduras' ? 'on' : ''} onClick={() => setShopTab('armaduras')}>Armaduras ({armadOk.length})</button>
          <button type="button" className={shopTab === 'basico' ? 'on' : ''} onClick={() => setShopTab('basico')}>Básico</button>
          <button type="button" className={shopTab === 'magicos' ? 'on' : ''} onClick={() => setShopTab('magicos')}>Mágicos y Botín</button>
        </div>
        {shopTab !== 'magicos' && (
          <div className="row shop-filters">
            <input
              type="search"
              value={shopQ}
              onChange={(e) => setShopQ(e.target.value)}
              placeholder="Filtrar tienda…"
              style={{ flex: 1, minWidth: 160 }}
              aria-label="Filtrar artículos de la tienda"
            />
            {!modoGratis && (
              <button
                type="button"
                className={`btn ghost sm${soloPagables ? ' sel' : ''}`}
                onClick={() => setSoloPagables((v) => !v)}
              >
                {soloPagables ? '✓ Solo alcanzables' : 'Solo alcanzables'}
              </button>
            )}
          </div>
        )}
      </div>

      {shopTab === 'armas' && (
        <>
          {!armasFilt.length ? <p className="hint">No hay armas que coincidan con el filtro.</p> : (
            <>
              <div className="tablewrap desk-only"><table><thead><tr><th></th><th>Arma</th><th>Precio</th><th>Daño</th><th>Alcance</th><th>Propiedades</th></tr></thead><tbody>
                {armasFilt.map((a) => {
                  const n = cantDe('arma', a.id)
                  return (
                    <tr key={a.id} className={n ? 'shop-owned-row' : ''}>
                      <td>
                        <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                          {n > 0 && <button type="button" className="btn ghost sm" aria-label={`Quitar ${a.nombre}`} onClick={() => quitarPorId('arma', a.id)}>−</button>}
                          <button type="button" className="btn ghost sm" aria-label={`Añadir ${a.nombre}`} disabled={!puedePagar(a.precio)} onClick={() => add('arma', a.id)}>+</button>
                        </div>
                      </td>
                      <td><b>{a.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}</td>
                      <td>{modoGratis ? 'Gratis' : fmtPrecio(a.precio)}</td>
                      <td>{a.dado}</td>
                      <td>{a.alc}</td>
                      <td>{a.prop}</td>
                    </tr>
                  )
                })}</tbody></table></div>
              <div className="gear-cards mob-only">
                {armasFilt.map((a) => {
                  const n = cantDe('arma', a.id)
                  return (
                    <div key={a.id} className={`gear-card${n ? ' owned' : ''}`}>
                      <div className="gear-top">
                        <span><b>{a.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}</span>
                        <div className="gear-right">
                          <span className="gear-price">{modoGratis ? 'Gratis' : fmtPrecio(a.precio)}</span>
                          {n > 0 && <button type="button" className="btn ghost gear-add" aria-label={`Quitar ${a.nombre}`} onClick={() => quitarPorId('arma', a.id)}>−</button>}
                          <button type="button" className="btn ghost gear-add" aria-label={`Añadir ${a.nombre}`} disabled={!puedePagar(a.precio)} onClick={() => add('arma', a.id)}>+</button>
                        </div>
                      </div>
                      <div className="gear-meta">
                        <span className="tag">{a.dado}</span>
                        <span className="tag mon-al">{a.alc}</span>
                        {a.prop !== '-' && <span className="gear-prop">{a.prop}</span>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </>
      )}

      {shopTab === 'armaduras' && (
        armadOk.length === 0 ? <p className="hint">Los magos no pueden usar armadura ni escudos.</p> :
          !armadFilt.length ? <p className="hint">No hay armaduras que coincidan con el filtro.</p> : (
            <>
              <div className="tablewrap desk-only"><table><thead><tr><th></th><th>Armadura</th><th>Precio</th><th>Esp.</th><th>Propiedades</th></tr></thead><tbody>
                {armadFilt.map((a) => {
                  const n = cantDe('armadura', a.id)
                  return (
                    <tr key={a.id} className={n ? 'shop-owned-row' : ''}>
                      <td>
                        <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                          {n > 0 && <button type="button" className="btn ghost sm" aria-label={`Quitar ${a.nombre}`} onClick={() => quitarPorId('armadura', a.id)}>−</button>}
                          <button type="button" className="btn ghost sm" aria-label={`Añadir ${a.nombre}`} disabled={!puedePagar(a.precio)} onClick={() => add('armadura', a.id)}>+</button>
                        </div>
                      </td>
                      <td><b>{a.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}</td>
                      <td>{modoGratis ? 'Gratis' : fmtPrecio(a.precio)}</td>
                      <td>{a.espacios}</td>
                      <td>{a.prop}</td>
                    </tr>
                  )
                })}</tbody></table></div>
              <div className="gear-cards mob-only">
                {armadFilt.map((a) => {
                  const n = cantDe('armadura', a.id)
                  return (
                    <div key={a.id} className={`gear-card${n ? ' owned' : ''}`}>
                      <div className="gear-top">
                        <span><b>{a.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}</span>
                        <div className="gear-right">
                          <span className="gear-price">{modoGratis ? 'Gratis' : fmtPrecio(a.precio)}</span>
                          {n > 0 && <button type="button" className="btn ghost gear-add" aria-label={`Quitar ${a.nombre}`} onClick={() => quitarPorId('armadura', a.id)}>−</button>}
                          <button type="button" className="btn ghost gear-add" aria-label={`Añadir ${a.nombre}`} disabled={!puedePagar(a.precio)} onClick={() => add('armadura', a.id)}>+</button>
                        </div>
                      </div>
                      <div className="gear-meta">
                        <span className="tag">{a.espacios} esp.</span>
                        <span className="gear-prop">{a.prop}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )
      )}

      {shopTab === 'basico' && (
        (!showKit && !basicoFilt.length) ? <p className="hint">No hay objetos que coincidan con el filtro.</p> : (
          <>
            <div className="tablewrap desk-only"><table><thead><tr><th></th><th>Objeto</th><th>Precio</th></tr></thead><tbody>
              {showKit && (() => {
                const n = cantDe('kit', 'kit')
                return (
                  <tr className={n ? 'shop-owned-row' : ''}>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                        {n > 0 && <button type="button" className="btn ghost sm" aria-label={`Quitar ${kitIncursor.nombre}`} onClick={() => quitarPorId('kit', 'kit')}>−</button>}
                        <button type="button" className="btn ghost sm" aria-label={`Añadir ${kitIncursor.nombre}`} disabled={!puedePagar(kitIncursor.precio)} onClick={() => add('kit', 'kit')}>+</button>
                      </div>
                    </td>
                    <td><b>{kitIncursor.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>} <span className="hint">({kitIncursor.contenido.join(', ')}; 7 espacios)</span></td>
                    <td>{modoGratis ? 'Gratis' : fmtPrecio(kitIncursor.precio)}</td>
                  </tr>
                )
              })()}
              {basicoFilt.map((e) => {
                const n = cantDe('basico', e.id)
                return (
                  <tr key={e.id} className={n ? 'shop-owned-row' : ''}>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                        {n > 0 && <button type="button" className="btn ghost sm" aria-label={`Quitar ${e.nombre}`} onClick={() => quitarPorId('basico', e.id)}>−</button>}
                        <button type="button" className="btn ghost sm" aria-label={`Añadir ${e.nombre}`} disabled={!puedePagar(e.precio)} onClick={() => add('basico', e.id)}>+</button>
                      </div>
                    </td>
                    <td>{e.nombre}{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}{e.gratis && <span className="hint"> (la primera no ocupa espacio)</span>}</td>
                    <td>{modoGratis ? 'Gratis' : fmtPrecio(e.precio)}</td>
                  </tr>
                )
              })}</tbody></table></div>
            <div className="gear-cards mob-only">
              {showKit && (() => {
                const n = cantDe('kit', 'kit')
                return (
                  <div className={`gear-card${n ? ' owned' : ''}`}>
                    <div className="gear-top">
                      <span><b>{kitIncursor.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}</span>
                      <div className="gear-right">
                        <span className="gear-price">{modoGratis ? 'Gratis' : fmtPrecio(kitIncursor.precio)}</span>
                        {n > 0 && <button type="button" className="btn ghost gear-add" aria-label={`Quitar ${kitIncursor.nombre}`} onClick={() => quitarPorId('kit', 'kit')}>−</button>}
                        <button type="button" className="btn ghost gear-add" aria-label={`Añadir ${kitIncursor.nombre}`} disabled={!puedePagar(kitIncursor.precio)} onClick={() => add('kit', 'kit')}>+</button>
                      </div>
                    </div>
                    <div className="gear-meta"><span className="tag">7 esp.</span><span className="gear-prop">{kitIncursor.contenido.join(', ')}</span></div>
                  </div>
                )
              })()}
              {basicoFilt.map((e) => {
                const n = cantDe('basico', e.id)
                return (
                  <div key={e.id} className={`gear-card${n ? ' owned' : ''}`}>
                    <div className="gear-top">
                      <span><b>{e.nombre}</b>{n > 0 && <span className="tag hb-tag" style={{ marginLeft: 6 }}>×{n}</span>}</span>
                      <div className="gear-right">
                        <span className="gear-price">{modoGratis ? 'Gratis' : fmtPrecio(e.precio)}</span>
                        {n > 0 && <button type="button" className="btn ghost gear-add" aria-label={`Quitar ${e.nombre}`} onClick={() => quitarPorId('basico', e.id)}>−</button>}
                        <button type="button" className="btn ghost gear-add" aria-label={`Añadir ${e.nombre}`} disabled={!puedePagar(e.precio)} onClick={() => add('basico', e.id)}>+</button>
                      </div>
                    </div>
                    {e.gratis && <div className="gear-meta"><span className="gear-prop">La primera no ocupa espacio</span></div>}
                  </div>
                )
              })}
            </div>
          </>
        )
      )}

      {shopTab === 'magicos' && (
        <>
          <h3>Objeto personalizado (tesoro, botín, objeto de misión)</h3>
          <form className="row" onSubmit={addCustom}>
            <input value={cNombre} onChange={(e) => setCNombre(e.target.value)} placeholder="Ej: Llave oxidada, Rubí (60 mo)…" style={{ flex: 1, minWidth: 200 }} />
            <select value={cEsp} onChange={(e) => setCEsp(+e.target.value)} style={{ width: 130 }}>
              <option value={0}>0 espacios</option>
              <option value={1}>1 espacio</option>
              <option value={2}>2 espacios</option>
            </select>
            <button type="submit" className="btn ghost" disabled={!cNombre.trim()}>+ Agregar</button>
          </form>

          <h3>Objetos mágicos ({magLista.length})</h3>
          <div className="row">
            <input value={mQuery} onChange={(e) => setMQuery(e.target.value)} placeholder="Filtrar objeto mágico…" style={{ width: 220 }} />
            <select value="" onChange={(e) => addMagico(e.target.value)} style={{ flex: 1, minWidth: 220 }}>
              <option value="">— elegir objeto mágico para añadir —</option>
              {magFiltrados.map((m) => <option key={m.id} value={m.id}>{m.homebrew ? '★ ' : '✨ '}{m.nombre}</option>)}
            </select>
          </div>
        </>
      )}
    </section>
  )
}



export function conjurosDe(pj) {
  const spKey = spellListKey(pj.clase)
  const ids = [...(pj.clase === 'sacerdote' ? ['expulsar-no-muertos'] : []), ...(pj.conjuros || [])]
  return ids.map((id) => spells.find((x) => x.id === id)).filter(Boolean)
    .map((sp) => ({ ...sp, circulo: sp.circulos[spKey] || 1 })).sort((a, b) => a.circulo - b.circulo || a.nombre.localeCompare(b.nombre, 'es'))
}

function Conjuros({ pj, set, D }) {
  const [permitirExtra, setPermitirExtra] = useState(false)
  const spKey = spellListKey(pj.clase)
  const sel = pj.conjuros || []
  const deClase = spells.filter((s) => s.circulos[spKey] && !(pj.clase === 'sacerdote' && s.id === 'expulsar-no-muertos'))
  const circulos = [1, 2, 3, 4, 5].filter((c) => D.conocidos[c - 1] > 0)
  const cuenta = (c) => sel.filter((id) => spells.find((x) => x.id === id)?.circulos[spKey] === c).length
  const toggle = (sp) => {
    const c = sp.circulos[spKey]
    if (sel.includes(sp.id)) set({ conjuros: sel.filter((x) => x !== sp.id) })
    else if (permitirExtra || cuenta(c) < D.conocidos[c - 1]) set({ conjuros: [...sel, sp.id] })
  }
  const azar = () => {
    let r = []
    for (const c of circulos) {
      const pool = deClase.filter((s) => s.circulos[spKey] === c).sort(() => Math.random() - 0.5)
      r = r.concat(pool.slice(0, D.conocidos[c - 1]).map((s) => s.id))
    }
    set({ conjuros: r })
  }
  return (
    <section className="panel">
      <h2>Conjuros conocidos</h2>
      <p>{D.cl.nombre} de nivel {D.nivel}. Elige los conjuros que conoces según el círculo.{pj.clase === 'sacerdote' && ' Ya conoces Expulsar no muertos, que no cuenta para el total.'}{pj.clase === 'mago' && ' Los conjuros aprendidos de pergaminos o por talentos no cuentan para tu límite: activá «Permitir conjuros extra» para sumarlos.'}{(pj.clase === 'bruja' || pj.clase === 'caballero-san-ydris') && ' Lanzas conjuros de Bruja usando Carisma (CD 10 + círculo). Con 1 natural tiras en Percances Diabólicos.'}</p>
      <p className="row">
        <button className="btn ghost" onClick={azar}>🎲 Elegir al azar</button>
        <button className="btn ghost" onClick={() => set({ conjuros: [] })}>Limpiar</button>
        <label className="row" style={{ cursor: 'pointer', fontSize: '.9rem' }}>
          <input type="checkbox" checked={permitirExtra} onChange={(e) => setPermitirExtra(e.target.checked)} style={{ minHeight: 'auto', width: 'auto' }} />
          Permitir conjuros extra (pergamino / talento)
        </label>
      </p>
      {circulos.map((c) => (
        <div key={c}>
          <h3>Círculo {c}º — {cuenta(c)}/{D.conocidos[c - 1]}{cuenta(c) > D.conocidos[c - 1] ? ` (+${cuenta(c) - D.conocidos[c - 1]} extra)` : ''}</h3>
          <div className="spells">
            {deClase.filter((s) => s.circulos[spKey] === c).map((s) => {
              const on = sel.includes(s.id), lleno = !permitirExtra && cuenta(c) >= D.conocidos[c - 1]
              return (
                <div key={s.id} className={`spell-row ${on ? 'on' : ''}`}>
                  <button className={`btn ghost ${on ? 'sel' : ''}`} disabled={!on && lleno} onClick={() => toggle(s)}>{on ? '✓' : '+'}</button>
                  <details className={`spell ${on ? 'on' : ''}`}>
                    <summary><b>{s.nombre}</b> <span className="hint">· {s.alcance} · {s.duracion}</span></summary>
                    <p>{s.desc}</p>
                  </details>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}

