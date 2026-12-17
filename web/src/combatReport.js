// Informe de una simulación como página HTML autónoma (para guardar o imprimir desde el navegador).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const pct = (x) => `${Math.round(x * 100)}%`
const ETIQUETA = { facil: 'Fácil', justo: 'Justo', duro: 'Duro', mortal: 'Mortal' }
const SORPRESA = { ninguna: 'ninguna', pj: 'los PJ sorprenden', monstruos: 'los monstruos sorprenden' }

export function informeHtml({ res, grupo, encuentro, reglas, mapa = null, fecha = new Date(), imagen = '', imprimir = false }) {
  const filas = res.pjs.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${p.pgPerdidosProm.toFixed(1)} / ${p.pgInicial}</td><td>${pct(p.pctPerdido)}</td><td>${pct(p.probCaida)}</td><td>${pct(p.probMuerte)}</td></tr>`).join('')
  const lista = (a) => a.map((x) => `<li>${esc(x)}</li>`).join('')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe de combate</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:780px;margin:24px auto;padding:0 16px;color:#111}h1{margin-bottom:0}h2{margin-top:24px;border-bottom:1px solid #999}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:4px 8px;text-align:left}.tag{display:inline-block;padding:2px 10px;border-radius:6px;background:#eee;font-weight:700}.small{color:#555;font-size:12px}@media print{body{margin:0}}</style></head><body>
<h1>Informe de combate</h1><p class="small">${esc(fecha.toLocaleString('es'))} · ${res.n} combates simulados · Sombraoscura ESP</p>
<h2>Resumen <span class="tag">${ETIQUETA[res.dificultad]}</span></h2>
<ul><li>Victoria del grupo: <b>${pct(res.victoria)}</b> · derrota total: ${pct(res.derrota)}</li>
<li>Algún PJ cae a 0 PG: <b>${pct(res.probCaida)}</b> · alguna muerte: <b>${pct(res.probMuerte)}</b></li>
<li>Duración: ${res.rondasProm.toFixed(1)} rondas de media (90% ≤ ${res.rondasP90})</li></ul>
<h2>Grupo y encuentro</h2><p><b>Grupo:</b> ${esc(grupo.join(', '))}</p><p><b>Encuentro:</b> ${esc(encuentro.join(', '))}</p>
<table><thead><tr><th>PJ</th><th>PG perdidos (media)</th><th>% de sus PG</th><th>Cae a 0</th><th>Muere</th></tr></thead><tbody>${filas}</tbody></table>
<h2>Recursos (media por combate)</h2><ul><li>Tiempo: ${(res.minutos * 60).toFixed(0)} s de juego (${(res.antorchas * 100).toFixed(1)}% de una antorcha de 60 min)</li>
<li>Conjuros lanzados ${res.recursos.conjurosLanzados.toFixed(1)}, perdidos ${res.recursos.conjurosPerdidos.toFixed(2)}</li>
<li>Pociones ${res.recursos.pociones.toFixed(2)} · disparos ${res.recursos.flechas.toFixed(1)} · estabilizaciones ${res.recursos.estabilizaciones.toFixed(2)}</li></ul>
<h2>Reglas usadas</h2><ul><li>Moral: ${reglas.moral ? 'sí' : 'no'} · estabilizar: ${reglas.estabilizar ? 'sí' : 'no'} · sorpresa: ${SORPRESA[reglas.sorpresa] || reglas.sorpresa}</li>
<li>Mapa por zonas: ${mapa ? `sí (${mapa.cols}×${mapa.rows}, línea de visión ${reglas.lineaVision === false ? 'no' : 'sí'})` : 'no (todos a rango melee)'}</li></ul>
${imagen && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(imagen) ? `<h2>Una muestra del combate (último cuadro)</h2><p><img src="${imagen}" alt="Último cuadro de la animación del combate" style="max-width:100%;border:1px solid #999"></p>` : ''}
${res.notas.length ? `<h2>Sin simular en este encuentro</h2><ul>${lista(res.notas)}</ul>` : ''}
<p class="small">Estimación Monte Carlo con las reglas de la pestaña Reglas. Los umbrales de dificultad, el mapa por zonas y la línea de visión son criterio del simulador, no reglas del juego.</p>${imprimir ? '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},300)})</script>' : ''}</body></html>`
}

const num1 = (x) => (Math.round(x * 10) / 10).toString()

/** Resumen de una sesión de varios encuentros (resultado de simularCampana + nombres) como página HTML imprimible. */
export function informeSesionHtml({ res, grupo = [], reglas = {}, fecha = new Date(), imprimir = false }) {
  const E = res.porEncuentro.length
  const filas = res.porEncuentro.map((e, i) => {
    const ev = e.evento
    return `<tr><td>${i + 1}. ${esc(res.nombres?.[i] || `Escena ${i + 1}`)}</td><td>${pct(e.llega)}</td><td>${pct(e.gana)}</td><td>${pct(e.pgAlLlegar)}</td><td>${pct(e.pgPerdidos)}</td><td>${num1(e.bajas)}</td><td>${num1(e.rondas)}</td><td>${pct(res.caida[i] || 0)}</td><td>${e.pociones.toFixed(2)} / ${e.disparos.toFixed(1)} / ${e.conjurosPerdidos.toFixed(2)}</td><td>${ev ? `−${pct(ev.pgPerdidos)} PG, ${num1(ev.bajas)} bajas, fallan ${pct(ev.fallos)}` : '—'}</td></tr>`
  }).join('')
  const pjs = res.pjs.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${pct(1 - p.probMuerte)}</td><td>${num1(p.pgFinalProm)} / ${p.pgMax}</td></tr>`).join('')
  const peor = res.caida.slice(0, E).reduce((m, v, i) => (v > m.v ? { v, i } : m), { v: 0, i: -1 })
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Resumen de la sesión</title>
<style>body{font:13px/1.45 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#111}h1{margin-bottom:0}h2{margin-top:22px;border-bottom:1px solid #999}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f1f1f1}.small{color:#555;font-size:12px}@media print{body{margin:0}table{page-break-inside:auto}tr{page-break-inside:avoid}}</style></head><body>
<h1>Resumen de la sesión</h1><p class="small">${esc(fecha.toLocaleString('es'))} · ${res.n} corridas de la aventura · Sombraoscura ESP</p>
<p><b>Grupo:</b> ${esc(grupo.join(', ') || res.pjs.map((p) => p.nombre).join(', '))}</p>
<h2>Resultado</h2>
<ul><li>El grupo supera toda la aventura (${E} escena${E === 1 ? '' : 's'}): <b>${pct(res.completas)}</b> · sin ninguna baja: <b>${pct(res.sinBajas)}</b></li>
<li>Escenas superadas antes de caer: ${num1(res.superadosProm)} de ${E}${peor.i >= 0 ? ` · donde más cae el grupo: <b>${peor.i + 1}. ${esc(res.nombres?.[peor.i] || '')}</b> (${pct(peor.v)} de las corridas)` : ''}</li>
<li>${num1(res.rondasProm)} rondas de combate · ${num1(res.horasProm)} h de juego · ${num1(res.sesiones.prom)} sesiones de mesa de ${res.sesiones.minSesion} min</li></ul>
<h2>Por escena</h2>
<table><thead><tr><th>Escena</th><th>Llegan</th><th>La superan</th><th>PG al llegar</th><th>Desgaste (PG del grupo)</th><th>Bajas</th><th>Rondas</th><th>Caen aquí</th><th>Pociones / disparos / conjuros perdidos</th><th>Evento tras la escena</th></tr></thead><tbody>${filas}</tbody></table>
<p class="small">Los promedios por escena se calculan sobre las corridas que llegaron a ella. Desgaste = PG que pierde el grupo en el combate, sobre el total de PG máximos.</p>
<h2>Personajes</h2><table><thead><tr><th>PJ</th><th>Sobrevive la aventura</th><th>PG al final (si sobrevive)</th></tr></thead><tbody>${pjs}</tbody></table>
<h2>Recursos (media por corrida)</h2><ul><li>${num1(res.recursos.antorchas)} antorchas · ${num1(res.recursos.raciones)} raciones · ${res.recursos.pociones.toFixed(2)} pociones · ${num1(res.recursos.flechas)} disparos · ${res.recursos.conjurosPerdidos.toFixed(2)} conjuros perdidos</li>
${res.oro?.prom > 0 ? `<li>Tesoro hallado: ${Math.round(res.oro.prom)} mo de media</li>` : ''}</ul>
<p class="small">Estimación Monte Carlo con las reglas de la pestaña Reglas${reglas.entre ? ` · entre escenas: ${esc(reglas.entre)}` : ''}. Los eventos y trampas, las facciones y el mapa son criterio del simulador, no reglas del juego.</p>${imprimir ? '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},300)})</script>' : ''}</body></html>`
}
