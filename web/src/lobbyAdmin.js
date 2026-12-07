export function isTableLocked(partida) {
  if (!partida || typeof partida !== 'object') return false
  const raw = partida.bloqueada
  if (raw === true || raw === 1) return true
  return /^(si|sí|true|1)$/i.test(String(raw ?? '').trim())
}

export function occupiedCharacters(personajes) {
  if (!Array.isArray(personajes)) return []
  return personajes.filter((p) => !!String(p?.jugador || '').trim())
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
