// Desgaste («estrés») del grupo y recursos en cada momento de una sesión de muestra. Todo es criterio nuestro: Shadowdark no define
// un medidor de estrés; aquí se resume en un número 0–100 cuánto de lo que tiene el grupo se ha gastado.
//   PG perdidos (60 %) + conjuros gastados (25 %) + pociones usadas (15 %), repartiendo el peso entre lo que el grupo realmente tiene.

export const NIVELES_ESTRES = [
  { max: 0.25, etiqueta: 'Fresco', color: '#4caf7a' },
  { max: 0.5, etiqueta: 'Cansado', color: '#d9b44a' },
  { max: 0.75, etiqueta: 'Maltrecho', color: '#e08a3c' },
  { max: Infinity, etiqueta: 'Al límite', color: '#d9534f' },
]
export const nivelEstres = (v) => NIVELES_ESTRES.find((n) => v < n.max) || NIVELES_ESTRES[3]

// pjs: [{ pg, pgMax, muerto, conjuros: [{ gastado }], pociones, pocionesIni }]
export function estresGrupo(pjs) {
  const pgMax = pjs.reduce((a, p) => a + (p.pgMax || 0), 0) || 1
  const pg = pjs.reduce((a, p) => a + (p.muerto ? 0 : Math.max(0, p.pg)), 0)
  const pgPerdido = Math.max(0, Math.min(1, 1 - pg / pgMax))
  const totConj = pjs.reduce((a, p) => a + p.conjuros.length, 0)
  const gastConj = pjs.reduce((a, p) => a + p.conjuros.filter((c) => c.gastado).length, 0)
  const totPoc = pjs.reduce((a, p) => a + (p.pocionesIni || 0), 0)
  const usadasPoc = pjs.reduce((a, p) => a + Math.max(0, (p.pocionesIni || 0) - (p.pociones || 0)), 0)
  const partes = [[pgPerdido, 0.6]]
  if (totConj) partes.push([gastConj / totConj, 0.25])
  if (totPoc) partes.push([usadasPoc / totPoc, 0.15])
  const peso = partes.reduce((a, [, w]) => a + w, 0)
  const valor = partes.reduce((a, [v, w]) => a + v * w, 0) / peso
  return { valor, nivel: nivelEstres(valor), pgPerdido, conjuros: { gastados: gastConj, total: totConj }, pociones: { usadas: usadasPoc, total: totPoc } }
}

const REG_POCION = /^(.+?) (?:bebe una poción|da una poción a )/

// Estado de los PJ en el cuadro `idx` del registro de un combate: PG del cuadro, y conjuros/pociones gastados hasta ese momento
// (cada «lanza» consume un conjuro; beber o dar una poción gasta una). `previo` = estado del grupo antes del combate; `paso` = estado final.
export function pjsEnCuadro(paso, previo, idx) {
  const reg = paso.registro || []
  if (!reg.length || idx >= reg.length - 1) return paso.pjs
  const cuadro = reg[Math.max(0, idx)]
  const estado = Object.fromEntries((cuadro.estado || []).map((e) => [e.nombre, e]))
  return paso.pjs.map((p, i) => {
    const antes = previo?.pjs?.[i] || p
    const e = estado[p.nombre]
    let lanzados = 0
    let bebidas = 0
    for (let k = 0; k <= idx; k++) {
      const r = reg[k]
      if (r.actor !== p.nombre) continue
      if (r.evento === 'conjuro') lanzados += 1
      else if (REG_POCION.test(r.texto || '')) bebidas += 1
    }
    let por = lanzados
    const conjuros = antes.conjuros.map((c) => {
      if (c.gastado) return { ...c }
      if (por > 0) { por -= 1; return { ...c, gastado: true } }
      return { ...c }
    })
    return {
      ...p,
      pg: e ? (e.muerto ? 0 : e.caido ? 0 : e.pg) : antes.pg,
      muerto: e ? !!e.muerto : antes.muerto,
      caido: e ? !!e.caido : false,
      conjuros,
      pociones: Math.max(0, antes.pociones - bebidas),
    }
  })
}
