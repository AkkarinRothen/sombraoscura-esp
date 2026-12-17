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
