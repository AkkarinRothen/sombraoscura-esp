// Lectura de la hoja "Partida" (gviz) -> objeto { campo: valor }.
export function parsePartidaGviz(text) {
  const match = String(text).match(/setResponse\(([\s\S]+)\);?\s*$/)
  if (!match) return null
  const rows = JSON.parse(match[1])?.table?.rows || []
  const p = {}
  for (const r of rows) {
    const k = String(r?.c?.[0]?.v || '').trim().toLowerCase()
    const v = r?.c?.[1]?.v
    if (k && k !== 'campo' && v != null && String(v).trim()) p[k] = String(v).trim()
  }
  return p
}

export async function fetchPartida(sheetId) {
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&headers=0&sheet=Partida`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) {
    console.warn(`[sync-og] La planilla ${sheetId.slice(0, 6)}… respondió HTTP ${res.status} (¿está compartida como "cualquiera con el enlace puede ver"?)`)
    return null
  }
  const text = await res.text()
  const p = parsePartidaGviz(text)
  if (!p?.titulo) {
    console.warn(`[sync-og] La hoja "Partida" de ${sheetId.slice(0, 6)}… no trae el campo "titulo" o no es legible (respuesta: ${text.slice(0, 80).replace(/\s+/g, ' ')})`)
    return null
  }
  return p
}

export async function fetchBuffer(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!res.ok || !/^image\//.test(res.headers.get('content-type') || '')) return null
    return Buffer.from(await res.arrayBuffer())
  } catch { return null }
}
