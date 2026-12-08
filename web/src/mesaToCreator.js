import { equipoBasico, idiomasBase, linajes, mod as calcMod } from './data'
import treasures from './treasures.json'
import { cs1Familiares, cs1MagicItems, cs1Patrones } from './cs1Data'
import { cs2MagicItems } from './cs2Data'
import { cs3MagicItems } from './cs3Data'
import { getAllArmaduras, getAllArmas, getAllClases, getSpells } from './supplements'
import { loadHomebrew } from './homebrew'

const clases = getAllClases()
const armas = getAllArmas()
const armaduras = getAllArmaduras()
const spells = getSpells({ cs1: true, cs3: true })

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

export function parseOroToCopper(raw) {
  const s = String(raw || '').trim()
  if (!s) return 0
  const mo = parseInt(s.match(/(\d+)\s*mo/i)?.[1] || '0', 10)
  const mp = parseInt(s.match(/(\d+)\s*mp/i)?.[1] || '0', 10)
  const mc = parseInt(s.match(/(\d+)\s*mc/i)?.[1] || '0', 10)
  if (mo || mp || mc) return mo * 100 + mp * 10 + mc
  if (/^\d+$/.test(s)) return parseInt(s, 10) * 100
  return 0
}

export function copperToOroObj(copper) {
  const c = Math.max(0, Math.floor(Number(copper) || 0))
  return {
    mo: Math.floor(c / 100),
    mp: Math.floor((c % 100) / 10),
    mc: c % 10,
  }
}

function parseStatVal(raw) {
  const s = String(raw ?? '').trim()
  const pair = s.match(/^(\d+)\s*\/\s*([+-]?\d+)$/)
  if (pair) return Math.max(3, Math.min(18, parseInt(pair[1], 10)))
  const bare = s.match(/^(\d+)$/)
  if (bare && parseInt(bare[1], 10) >= 3) return Math.max(3, Math.min(18, parseInt(bare[1], 10)))
  const m = parseInt(s, 10)
  if (!Number.isNaN(m)) {
    const map = { [-4]: 3, [-3]: 5, [-2]: 7, [-1]: 9, 0: 10, 1: 12, 2: 14, 3: 16, 4: 18 }
    return map[Math.max(-4, Math.min(4, m))] ?? 10
  }
  return 10
}

export function mesaRowToCreatorPj(p, opts = {}) {
  const linObj = linajes.find((l) => l.id === norm(p.linaje) || norm(l.nombre) === norm(p.linaje))
  const clObj = clases.find((c) => c.id === norm(p.clase) || norm(c.nombre) === norm(p.clase))
  const linaje = linObj?.id || ''
  const clase = clObj?.id || ''
  const nivel = Math.max(0, Math.min(10, parseInt(p.nivel, 10) || 1))

  const stats = {
    fue: parseStatVal(p.fue),
    des: parseStatVal(p.des),
    con: parseStatVal(p.con),
    int: parseStatVal(p.int),
    sab: parseStatVal(p.sab),
    car: parseStatVal(p.car),
  }

  // Rasgos, talentos, maestrías, audacia, agudeza y bonos
  const partesRasgo = String(p.rasgo || '').split(/\s*·\s*/).map((s) => s.trim()).filter(Boolean)
  const maestrias = []
  let audacia = ''
  let agudeza = ''
  let patron = ''
  const bendiciones = []
  let familiar = ''
  let familiarNombre = ''
  const bonos = { atq: 0, ca: 0, conj: 0 }
  const talentos = []
  const linRasgoNorm = linObj ? norm(linObj.rasgo[0]) : ''

  for (const part of partesRasgo) {
    if (linRasgoNorm && norm(part).startsWith(linRasgoNorm)) {
      if (/agudeza\s*\(\+1\s*conjuros\)/i.test(part)) agudeza = 'conjuros'
      else if (/agudeza\s*\(\+1\s*distancia\)/i.test(part)) agudeza = 'distancia'
      continue
    }
    const mMaes = part.match(/^Maestr[ií]a\s*:\s*([^(]+)/i)
    if (mMaes) {
      for (const nm of mMaes[1].split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean)) {
        const a = armas.find((x) => norm(x.nombre) === norm(nm) || x.id === norm(nm))
        if (a && !maestrias.includes(a.id)) maestrias.push(a.id)
      }
      continue
    }
    const mAud = part.match(/^Audacia\s*\((Fuerza|Destreza)\)/i)
    if (mAud) {
      audacia = mAud[1][0].toUpperCase() + mAud[1].slice(1).toLowerCase()
      continue
    }
    const mPat = part.match(/^Patr[oó]n\s*:\s*(.+)$/i)
    if (mPat) {
      const found = cs1Patrones.find((x) => norm(x.nombre) === norm(mPat[1]) || x.id === norm(mPat[1]))
      if (found) patron = found.id
      continue
    }
    const mBend = part.match(/^Bendici[oó]n\s*:\s*(.+)$/i)
    if (mBend) {
      bendiciones.push({ tirada: null, texto: mBend[1].trim() })
      continue
    }
    const mFam = part.match(/^Familiar\s*:\s*([^(]+?)(?:\s*\(([^)]+)\))?$/i)
    if (mFam) {
      const found = cs1Familiares.find((x) => norm(x.nombre) === norm(mFam[1]) || x.id === norm(mFam[1]))
      if (found) familiar = found.id
      if (mFam[2]) familiarNombre = mFam[2].trim()
      continue
    }
    if (/^Posesi[oó]n Demon[ií]aca\b/i.test(part)) continue
    const mConj = part.match(/\+(\d+)\s*(?:en pruebas de |a )?lanzamiento de conjuros/i)
    if (mConj) bonos.conj += parseInt(mConj[1], 10) || 0
    talentos.push({ tirada: null, texto: part })
  }

  // Equipo -> items del Creador (gratis: true para preservar el oro restante real)
  const eqRaw = String(p.equipo || '')
    .split(/\s*,\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .reduce((acc, cur) => {
      if (acc.length && /^(\d+\s*m\b|frasco\b)/i.test(cur)) acc[acc.length - 1] += `, ${cur}`
      else acc.push(cur)
      return acc
    }, [])

  const items = []
  const allMagic = [...(loadHomebrew().magic || []), ...(treasures.magic || []), ...cs1MagicItems, ...cs2MagicItems, ...cs3MagicItems]
  let cuerpoEq = false
  let escudoEq = false

  for (const rawItem of eqRaw) {
    if (/^(herramientas de ladr[oó]n|s[ií]mbolo sagrado|ganz[uú]as)$/i.test(rawItem)) continue
    const multMatch = rawItem.match(/[×x]\s*(\d+)$/i)
    const cant = multMatch ? Math.max(1, parseInt(multMatch[1], 10)) : 1
    const cleanName = rawItem.replace(/\s*[×x]\s*\d+$/i, '').replace(/\s*\(eq\.?\)$/i, '').trim()
    const nName = norm(cleanName)

    if (/^kit de incursor/i.test(cleanName)) {
      items.push({ k: 'kit', id: 'kit', cant, gratis: true })
      continue
    }
    const arma = armas.find((a) => norm(a.nombre) === nName)
    if (arma) {
      items.push({ k: 'arma', id: arma.id, cant, gratis: true })
      continue
    }
    const armad = armaduras.find((a) => norm(a.nombre) === nName)
    if (armad) {
      const eq = armad.escudo ? !escudoEq : !cuerpoEq
      if (armad.escudo) escudoEq = true
      else cuerpoEq = true
      items.push({ k: 'armadura', id: armad.id, cant, eq, gratis: true })
      continue
    }
    const bas = equipoBasico.find((e) => norm(e.nombre) === nName)
    if (bas) {
      items.push({ k: 'basico', id: bas.id, cant, gratis: true })
      continue
    }
    const mag = allMagic.find((m) => norm(m.nombre) === nName.replace(/^[✨★]\s*/, ''))
    if (mag) {
      items.push({ k: 'magico', id: mag.id, cant, gratis: true })
      continue
    }
    items.push({ k: 'custom', id: `imp-${items.length}-${Date.now().toString(36)}`, nombre: cleanName, esp: 1, cant, gratis: true })
  }

  // Conjuros -> IDs de spells.json (sin expulsar-no-muertos que Sacerdote agrega solo)
  const conjRaw = String(p.conjuros || '').replace(/\([^)]*\)/g, '').split(/\s*[·,\n]\s*/).map((s) => s.trim()).filter(Boolean)
  const conjuros = []
  for (const name of conjRaw) {
    const sp = spells.find((s) => norm(s.nombre) === norm(name))
    if (!sp) continue
    if (clase === 'sacerdote' && sp.id === 'expulsar-no-muertos') continue
    if (!conjuros.includes(sp.id)) conjuros.push(sp.id)
  }

  // Idiomas adicionales (quitando los base del linaje y los fijos de clase CS1/CS2)
  const fijosClase = clase === 'caballero-san-ydris' || clase === 'ras-godai' ? ['Infernal'] : clase === 'bruja' ? ['Infernal', 'Primordial', 'Silvano'] : []
  const baseLangs = new Set([...(idiomasBase[linaje] || []), ...fijosClase].map(norm))
  const idiomas = String(p.idiomas || '')
    .split(/\s*,\s*/)
    .map((s) => s.trim())
    .filter((s) => s && !baseLangs.has(norm(s)))

  const oroCopper = opts.oroCopper != null ? Math.max(0, opts.oroCopper) : parseOroToCopper(p.oro)
  const tieneConjAhora = clObj?.conjuros && nivel >= 1 && clObj.conjuros.filas[nivel - 1].slice(1).some((x) => x !== '-')
  const ultimoPaso = tieneConjAhora ? 7 : 6

  return {
    paso: ultimoPaso,
    modo: 'manual',
    tirados: true,
    nombre: String(p.nombre || '').trim(),
    imagen: /^https?:\/\//i.test(String(p.imagen || '').trim()) ? String(p.imagen).trim() : '',
    stats,
    linaje,
    clase,
    nivel,
    trasfondo: String(p.trasfondo || '').trim(),
    alineamiento: ['Legal', 'Neutral', 'Caótico'].includes(String(p.alineamiento || '').trim()) ? String(p.alineamiento).trim() : '',
    deidad: String(p.deidad || '').trim(),
    patron,
    bendiciones,
    familiar,
    familiarNombre,
    idiomas,
    talentos,
    maestria: maestrias[0] || '',
    maestrias,
    audacia: audacia || (clase === 'guerrero' ? (calcMod(stats.fue) >= calcMod(stats.des) ? 'Fuerza' : 'Destreza') : ''),
    agudeza,
    bonos,
    pg: Math.max(1, parseInt(p.pg, 10) || 1),
    pgHist: [],
    pgLog: `Importado desde la Mesa (${p.pg || 1} PG)`,
    notas: p.historia && p.historia !== '-' ? String(p.historia) : '',
    oro0: oroCopper,
    items,
    conjuros,
    _desdeMesa: true,
  }
}
