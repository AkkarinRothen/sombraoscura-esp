const HAPTIC_KEY = 'sombraoscura_haptic_v1'

export function getHapticPref() {
  try {
    const v = localStorage.getItem(HAPTIC_KEY)
    return v === null ? true : v === '1'
  } catch {
    return true
  }
}

export function setHapticPref(on) {
  try { localStorage.setItem(HAPTIC_KEY, on ? '1' : '0') } catch {}
}

export function vibrate(kind = 'tap', enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    if (kind === 'crit') navigator.vibrate([25, 45, 55])
    else if (kind === 'fumble') navigator.vibrate([70, 40, 70])
    else navigator.vibrate(18)
  } catch {}
}

export function rollD20(modo = 'norm', rng = Math.random) {
  const d1 = 1 + Math.floor(rng() * 20)
  const d2 = modo === 'norm' ? null : 1 + Math.floor(rng() * 20)
  const usado = modo === 'vent' ? Math.max(d1, d2) : modo === 'desv' ? Math.min(d1, d2) : d1
  return {
    d1,
    d2,
    usado,
    crit: usado === 20,
    fumble: usado === 1,
  }
}

export function fmtMod(n) {
  const v = Number(n) || 0
  return v >= 0 ? `+${v}` : `${v}`
}

/**
 * Rolls a dice expression like "1d8", "1d8 +2", "2d6-1".
 * When mult === 2 (Shadowdark critical hit), doubles the number of dice rolled.
 */
export function rollDiceExpr(expr, mult = 1, rng = Math.random) {
  const clean = String(expr || '').trim().replace(/\s+/g, '')
  const m = clean.match(/^(\d*)d(\d+)([+-]\d+)?$/i)
  if (!m) {
    // Support flat damage expressions like "1" or "1+2" (e.g. Cerbatana)
    const flat = clean.match(/^(\d+)([+-]\d+)?$/)
    if (!flat) return null
    const base = parseInt(flat[1], 10)
    const bonus = flat[2] ? parseInt(flat[2], 10) : 0
    const scaled = base * Math.max(1, mult)
    const total = Math.max(1, scaled + bonus)
    const detalle = mult > 1 ? `${base}×${mult}${bonus ? ` ${fmtMod(bonus)}` : ''}` : `${base}${bonus ? ` ${fmtMod(bonus)}` : ''}`
    return { total, rolls: [scaled], bonus, count: 0, faces: 0, detalle }
  }
  const baseCount = Math.max(1, parseInt(m[1] || '1', 10))
  const faces = Math.max(2, parseInt(m[2], 10))
  const bonus = m[3] ? parseInt(m[3], 10) : 0
  const count = baseCount * Math.max(1, mult)
  const rolls = []
  for (let i = 0; i < count; i++) rolls.push(1 + Math.floor(rng() * faces))
  const sum = rolls.reduce((a, b) => a + b, 0)
  const total = Math.max(1, sum + bonus)
  const diceStr = `${count}d${faces} (${rolls.join('+')})${bonus ? ` ${fmtMod(bonus)}` : ''}`
  return { total, rolls, bonus, count, faces, detalle: diceStr }
}

/**
 * Splits a versatile/dual damage string like "1d8/1d10 +1" or "1d8+1 / 1d10+1"
 * into individual rollable expressions: ["1d8+1", "1d10+1"].
 */
export function splitDamageOptions(raw) {
  const s = String(raw || '').trim()
  if (!s) return []
  // Case: "1d8/1d10 +2" -> bonus applies to both
  const shared = s.match(/^(\d*d\d+)\s*\/\s*(\d*d\d+)\s*([+-]\s*\d+)?$/i)
  if (shared) {
    const b = shared[3] ? shared[3].replace(/\s+/g, '') : ''
    return [`${shared[1]}${b}`, `${shared[2]}${b}`]
  }
  return s.split(/\s*\/\s*/).map((p) => p.trim()).filter((p) => /\d*d\d+/i.test(p) || /^\d+(\s*[+-]\s*\d+)?$/.test(p))
}

/**
 * Parses a Lobby attack entry string such as:
 * - "Hacha de guerra ★ +3 (1d8+1 / 1d10+1)"
 * - "Espada larga +2 (1d8)"
 * - "Daga CC +1 / Dist +2 (1d4)"
 */
export function parseAttackEntry(raw) {
  const str = String(raw || '').trim()
  if (!str) return null
  const paren = str.match(/\(([^)]+)\)/)
  const dmgRaw = paren ? paren[1].trim() : ''
  const head = (paren ? str.slice(0, paren.index) : str).trim()
  const modMatches = [...head.matchAll(/([+-]\d+)/g)]
  const atqMod = modMatches.length ? parseInt(modMatches[0][1], 10) : null
  const nombre = modMatches.length
    ? head.slice(0, modMatches[0].index).replace(/\b(CC|Dist)\s*$/i, '').trim()
    : head
  const dados = splitDamageOptions(dmgRaw)
  if (atqMod === null && !dados.length) return { nombre: str, atqMod: null, dados: [], raw: str }
  return { nombre: nombre || str, atqMod: atqMod ?? 0, dados, raw: str }
}

export function rollAttack({ nombre, atqMod = 0, dado = '', modo = 'norm' }, rng = Math.random) {
  const r = rollD20(modo, rng)
  const total = r.usado + atqMod
  const sMod = fmtMod(atqMod)
  const detalle = r.d2 == null ? `d20 (${r.d1}) ${sMod}` : `2d20 (${r.d1}, ${r.d2} → ${r.usado}) ${sMod}`
  const dmg = dado ? rollDiceExpr(dado, r.crit ? 2 : 1, rng) : null
  return {
    id: Date.now() + Math.random(),
    tipo: 'ataque',
    label: nombre,
    atqMod,
    dado,
    total,
    detalle,
    crit: r.crit,
    fumble: r.fumble,
    dmg,
  }
}

export function rollSpell({ nombre, circulo = 1, bonus = 0, clase = '', modo = 'norm' }, rng = Math.random) {
  const cd = 10 + (Number(circulo) || 1)
  const r = rollD20(modo, rng)
  const total = r.usado + bonus
  const sMod = fmtMod(bonus)
  const detalle = r.d2 == null ? `d20 (${r.d1}) ${sMod}` : `2d20 (${r.d1}, ${r.d2} → ${r.usado}) ${sMod}`
  const exito = r.crit || (!r.fumble && total >= cd)
  const esSacerdote = /sacerdote/i.test(clase)
  const esVidente = /vidente/i.test(clase)
  const esDiabolico = /bruja|ydris/i.test(clase)
  const aviso1 = r.fumble
    ? (esSacerdote
        ? '⛪ 1 natural: conjuro revocado hasta cumplir penitencia.'
        : esVidente
          ? '❄ 1 natural: conjuro bloqueado hasta cumplir la Penitencia del Vidente (CS3).'
          : esDiabolico
            ? '🔥 1 natural: ¡Percance diabólico! Tirá 1d12 en Reglas (CS1).'
            : '⚡ 1 natural: ¡Incidente arcano! Tirá 1d12 en Reglas.')
    : ''
  return {
    id: Date.now() + Math.random(),
    tipo: 'conjuro',
    label: nombre,
    spellName: nombre,
    circulo,
    bonus,
    clase,
    cd,
    total,
    detalle,
    exito,
    crit: r.crit,
    fumble: r.fumble,
    aviso1,
  }
}
