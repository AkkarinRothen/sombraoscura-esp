// Editor de peligros del encuentro: oscuridad, caída y trampas/venenos (ver las notas «criterio nuestro» en la ayuda).
import { VENENOS_PRESET } from './combatPeligros'
const inp = { background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6, padding: '4px 6px', font: 'inherit', minWidth: 0 }

const NUEVO = {
  oscuridad: () => ({ tipo: 'oscuridad', desde: 1 }),
  caida: () => ({ tipo: 'caida', metros: 6, quien: 'pj', ronda: 1 }),
  trampa: () => ({ tipo: 'trampa', nombre: 'Trampa', cd: 12, salva: 'D', efecto: 'dano', dano: '2d6', dado: '1d4', quien: 'pj', ronda: 1 }),
}

export default function SimPeligros({ peligros, setPeligros }) {
  const cambiar = (i, parche) => setPeligros(peligros.map((h, k) => (k === i ? { ...h, ...parche } : h)))
  const quitar = (i) => setPeligros(peligros.filter((_, k) => k !== i))
  const num = (v, fb) => { const n = parseInt(v, 10); return Number.isNaN(n) ? fb : n }
  const quien = (h, i) => (
    <label>afecta a <select style={inp} value={h.quien} onChange={(e) => cambiar(i, { quien: e.target.value })}><option value="pj">los PJ</option><option value="monstruo">los monstruos</option><option value="todos">todos</option></select></label>
  )
  return (
    <div>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <button type="button" className="btn ghost sm" onClick={() => setPeligros([...peligros, NUEVO.oscuridad()])} title="Sin luz: desventaja en tareas de vista (Reglas)">+ Oscuridad (sin antorcha)</button>
        <button type="button" className="btn ghost sm" onClick={() => setPeligros([...peligros, NUEVO.caida()])} title="Reglas: 1d6 de daño por cada 3 metros">+ Caída</button>
        <button type="button" className="btn ghost sm" onClick={() => setPeligros([...peligros, NUEVO.trampa()])}>+ Trampa o veneno</button>
        {peligros.length > 0 && <button type="button" className="btn ghost sm" onClick={() => setPeligros([])}>Quitar todos</button>}
      </div>
      {peligros.length === 0 && <p className="hint" style={{ margin: '6px 0' }}>Sin peligros: solo el combate.</p>}
      <div style={{ display: 'grid', gap: 6, marginTop: 6 }}>
        {peligros.map((h, i) => (
          <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 8px' }}>
            {h.tipo === 'oscuridad' && (<>
              <b>Oscuridad</b>
              <label>desde la ronda <input style={{ ...inp, width: 56 }} type="number" min="1" value={h.desde} onChange={(e) => cambiar(i, { desde: num(e.target.value, 1) })} /></label>
              <span className="hint" style={{ margin: 0 }}>Los PJ atacan con desventaja (criterio nuestro: los monstruos ven en la oscuridad).</span>
            </>)}
            {h.tipo === 'caida' && (<>
              <b>Caída</b>
              <label>metros <input style={{ ...inp, width: 60 }} type="number" min="3" step="3" value={h.metros} onChange={(e) => cambiar(i, { metros: num(e.target.value, 3) })} /></label>
              {quien(h, i)}
              <label>en la ronda <input style={{ ...inp, width: 56 }} type="number" min="1" value={h.ronda} onChange={(e) => cambiar(i, { ronda: num(e.target.value, 1) })} /></label>
              <span className="hint" style={{ margin: 0 }}>{Math.max(1, Math.round((h.metros || 3) / 3))}d6 de daño, sin salvación.</span>
            </>)}
            {h.tipo === 'trampa' && (<>
              <b>{h.nombre || 'Trampa'}</b>
              <select aria-label="Veneno de CS2" style={inp} value="" onChange={(e) => { const v = VENENOS_PRESET.find((x) => x.clave === e.target.value); if (v) cambiar(i, { nombre: v.nombre.split(' (')[0].split(':')[0], cd: v.cd, salva: v.salva, efecto: v.efecto, dano: v.dano || h.dano, dado: v.dado || '1d4', horas: !!v.horas }) }}>
                <option value="">Cargar veneno CS2…</option>
                {VENENOS_PRESET.map((v) => <option key={v.clave} value={v.clave}>{v.nombre}</option>)}
              </select>
              <label>salvación <select style={inp} value={h.salva} onChange={(e) => cambiar(i, { salva: e.target.value })}><option value="D">DES</option><option value="C">CON</option></select></label>
              <label>CD <input style={{ ...inp, width: 52 }} type="number" min="1" value={h.cd} onChange={(e) => cambiar(i, { cd: num(e.target.value, 12) })} /></label>
              <label>si falla <select style={inp} value={h.efecto} onChange={(e) => cambiar(i, { efecto: e.target.value })}><option value="dano">daño</option><option value="paralisis">paraliza</option><option value="cero">cae a 0 PG</option></select></label>
              {h.efecto === 'dano' && <label>daño <input style={{ ...inp, width: 70 }} value={h.dano} onChange={(e) => cambiar(i, { dano: e.target.value })} /></label>}
              {h.efecto === 'paralisis' && !h.horas && <label>rondas <input style={{ ...inp, width: 70 }} value={h.dado} onChange={(e) => cambiar(i, { dado: e.target.value })} /></label>}
              {h.efecto === 'paralisis' && <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={!!h.horas} onChange={(e) => cambiar(i, { horas: e.target.checked })} /> dura horas (fuera del combate)</label>}
              {quien(h, i)}
              <label>en la ronda <input style={{ ...inp, width: 56 }} type="number" min="1" value={h.ronda} onChange={(e) => cambiar(i, { ronda: num(e.target.value, 1) })} /></label>
            </>)}
            <button type="button" className="btn ghost sm" onClick={() => quitar(i)} aria-label="Quitar peligro">✕</button>
          </div>
        ))}
      </div>
      {peligros.some((h) => h.tipo === 'trampa') && <p className="hint">Las trampas no tienen valores en las Reglas: la CD y el efecto los fijás vos (criterio tuyo). Los venenos de CS2 cargan los valores de su tabla.</p>}
    </div>
  )
}
