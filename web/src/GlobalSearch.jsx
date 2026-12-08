import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { linajes, equipoBasico, kitIncursor, fmtPrecio } from './data'
import { getArmaduras, getArmas, getClases, getMagicItems, getMonsters, getSpells, useSupplements } from './supplements'
import { cs1Patrones } from './cs1Data'
import { cs2DonesLotoNegro, cs2Monturas, cs2Venenos } from './cs2Data'
import { cs3Deidades, cs3Embarcaciones, cs3Juramentos } from './cs3Data'
import { loadHomebrew, loadTableHomebrewMagic, mergeHomebrewMagic, onHomebrewChange } from './homebrew'
import { IconBook, IconClose, IconCoins, IconDragon, IconSearch, IconShield, IconSparkles, IconSword } from './Icons'

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const REGLAS_INDEX = [
  {
    id: 'r-ventaja',
    titulo: 'Ventaja, desventaja y críticos (20 / 1 natural)',
    sub: 'Dados y CD',
    tags: 'ventaja desventaja 20 natural 1 natural critico pifia d6 decide',
    cuerpo: [
      'Ventaja: tira dos dados iguales y usa el mejor resultado. Desventaja: usa el peor. Ambas juntas se cancelan.',
      '20 natural: éxito máximo; un ataque impacta automáticamente y es crítico (duplica los dados de daño).',
      '1 natural: fallo máximo; un ataque falla automáticamente y puede golpear a un aliado.',
      'El d6 decide: 1–3 es mal resultado, 4–6 es buen resultado.',
    ],
  },
  {
    id: 'r-cd',
    titulo: 'Clases de Dificultad (CD) y pruebas enfrentadas',
    sub: 'Dados y CD',
    tags: 'cd dificultad facil 9 normal 12 dificil 15 extrema 18 enfrentadas',
    cuerpo: [
      'Fácil: CD 9 · Normal: CD 12 · Difícil: CD 15 · Extrema: CD 18.',
      'Solo se tira cuando hay consecuencia negativa al fallar, requiere habilidad y hay presión de tiempo.',
      'Pruebas enfrentadas: ambos tiran a la vez; gana el total más alto (repetir empates).',
    ],
  },
  {
    id: 'r-suerte',
    titulo: 'Fichas de suerte',
    sub: 'Dados y CD',
    tags: 'ficha fichas suerte repetir tirada regalar',
    cuerpo: [
      'Máximo 1 ficha por jugador a la vez. Se otorga por gran interpretación, heroísmo o ideas brillantes.',
      'Puedes canjearla para repetir cualquier tirada tuya (debes usar el nuevo resultado) o regalársela a un compañero.',
    ],
  },
  {
    id: 'r-luz',
    titulo: 'Tiempo real, antorchas y oscuridad total',
    sub: 'Incursiones y Luz',
    tags: 'tiempo real antorcha luz oscuridad total 1 hora 10 rondas linterna aceite',
    cuerpo: [
      '1 hora de juego = 1 hora real (si no puedes medir tiempo real, 1 hora = 10 rondas).',
      'Antorchas y aceite de linterna duran 1 hora real.',
      'Oscuridad total: desventaja en tareas que requieran vista y el entorno se vuelve letal (encuentro aleatorio cada ronda).',
    ],
  },
  {
    id: 'r-rangos',
    titulo: 'Rangos, movimiento, escalar, caídas y nadar',
    sub: 'Incursiones y Luz',
    tags: 'rango melee cerca lejos movimiento turno escalar caida nadar ahogarse',
    cuerpo: [
      'Melee (M): 1,5 m · Cerca (C): ~9 m (movimiento normal) · Lejos (L): todo lo visible.',
      'Turno: 1 acción + 1 movimiento hasta cerca (o 2 movimientos hasta cerca sin acción).',
      'Escalar: FUE o DES a mitad de velocidad; caes si fallas por 5 o más. Caída: 1d6 cada 3 metros.',
      'Nadar: mitad de velocidad (FUE en aguas bravas). CON por ronda sin respirar o 1d6 de daño.',
    ],
  },
  {
    id: 'r-combate',
    titulo: 'Sorpresa, iniciativa, ataques y críticos',
    sub: 'Combate y Muerte',
    tags: 'combate sorpresa iniciativa destreza horario ataque cuerpo a distancia critico multitarea',
    cuerpo: [
      'Sorpresa: quienes sorprenden actúan un turno completo antes de iniciativa y tienen ventaja contra objetivos sorprendidos.',
      'Iniciativa: prueba de Destreza (MJ usa el mayor mod. DES de los monstruos). El más alto empieza y sigue en sentido horario.',
      'Ataque CC: 1d20 + FUE ≥ CA · Ataque Dist: 1d20 + DES ≥ CA. Crítico (20 nat.): duplica dados de daño.',
    ],
  },
  {
    id: 'r-muerte',
    titulo: 'Cobertura, moral, 0 PG (moribundo) y estabilizar',
    sub: 'Combate y Muerte',
    tags: 'cobertura moral sabiduria 15 muerte 0 pg moribundo 1d4 estabilizar inteligencia',
    cuerpo: [
      'Cobertura: desventaja al atacar a quien cubre al menos la mitad de su cuerpo.',
      'Moral: al bajar a la mitad de efectivos (o mitad de PG solo), los enemigos huyen si fallan SAB CD 15.',
      '0 PG (Moribundo): inconsciente; tiras 1d4 + mod. CON (mín. 1) rondas hasta morir. Cada turno tiras 1d20: con 20 natural te levantas con 1 PG.',
      'Estabilizar: aliado en melee supera INT CD 15 (dejas de morir, sigues inconsciente).',
    ],
  },
  {
    id: 'r-magia',
    titulo: 'Lanzamiento de conjuros, concentración, pergaminos y varitas',
    sub: 'Magia e Incidentes',
    tags: 'magia conjuros concentracion cd 10 circulo pergaminos varitas fallo',
    cuerpo: [
      'Prueba: 1d20 + INT (mago) o SAB (sacerdote) vs CD 10 + círculo. En fallo pierdes el conjuro hasta descansar.',
      'Concentración: 1 a la vez. Al inicio de tu turno o al recibir daño repites la prueba; si fallas termina (no pierdes el conjuro salvo 1 natural).',
      'Pergaminos: se consumen tras intentar. Varitas: en fallo se apagan hasta descansar; en 1 natural se rompen.',
    ],
  },
  {
    id: 'r-incidentes',
    titulo: 'Fallo crítico mágico (Incidentes arcanos y Penitencia)',
    sub: 'Magia e Incidentes',
    tags: 'incidente arcano penitencia 1 natural mago sacerdote d12',
    cuerpo: [
      'Mago con 1 natural: pierde el conjuro hasta descansar y tira 1d12 en Incidentes Arcanos del círculo.',
      'Sacerdote con 1 natural: pierde el conjuro hasta cumplir penitencia (5 / 20 / 40 / 90 / 150 mo según círculo) y descansar.',
    ],
  },
  {
    id: 'r-descanso',
    titulo: 'Descanso (8 horas), raciones y sigilo',
    sub: 'Descanso y Sigilo',
    tags: 'descanso dormir raciones curar pg sigilo esconderse',
    cuerpo: [
      'Descanso: 8 horas de sueño consumiendo 1 ración. Recuperas todos los PG, conjuros perdidos y daños temporales a características.',
      'Sigilo: prueba de DES (o enfrentada a SAB). Cota de malla y placas imponen desventaja.',
    ],
  },
  {
    id: 'r-juerga',
    titulo: 'Viaje, PX, subir de nivel y Juerga',
    sub: 'Viaje y Juerga',
    tags: 'viaje px experiencia nivel juerga taberna oro 1d8',
    cuerpo: [
      'PX para subir: Nivel actual × 10 PX (los tesoros y hazañas dan PX; al subir vuelves a 0 PX).',
      'Juerga: gasta oro en el pueblo entre aventuras (30 a 1800 mo) para tirar 1d8 + bonificador y ganar PX extra y eventos.',
    ],
  },
]

const CATS = [
  ['todos', 'Todos'],
  ['conjuro', 'Conjuros'],
  ['monstruo', 'Bestiario'],
  ['regla', 'Reglas'],
  ['equipo', 'Equipo'],
  ['magico', 'Mágicos'],
  ['base', 'Clases y Linajes'],
]

const CAT_BADGE = {
  conjuro: <><IconSparkles size={13} /> Conjuro</>,
  monstruo: <><IconDragon size={13} /> Bestiario</>,
  regla: <><IconBook size={13} /> Regla</>,
  equipo: <><IconSword size={13} /> Equipo</>,
  magico: <><IconCoins size={13} /> Mágico</>,
  base: <><IconShield size={13} /> Manual</>,
}

export default function GlobalSearch({ open, onClose }) {
  const { supps } = useSupplements()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('todos')
  const [selIdx, setSelIdx] = useState(0)
  const [preview, setPreview] = useState(null)
  const [hb, setHb] = useState(loadHomebrew)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => onHomebrewChange(() => setHb(loadHomebrew())), [])

  const index = useMemo(() => {
    const out = []
    const clasesList = getClases(supps)
    const armasList = getArmas(supps)
    const armadurasList = getArmaduras(supps)
    const spellsList = getSpells(supps)
    const monstersList = getMonsters(supps)
    const magicList = getMagicItems(supps)

    for (const c of clasesList) {
      const tag = c.source === 'cs1' ? 'CS1' : c.source === 'cs2' ? 'CS2' : c.source === 'cs3' ? 'CS3' : ''
      out.push({
        id: `cl-${c.id}`,
        cat: 'base',
        titulo: tag ? `${c.nombre} [${tag}]` : c.nombre,
        sub: `Clase${tag ? ` · ${tag}` : ''} · ` + c.resumen,
        ruta: `/clases/${c.id}`,
        rutaLbl: 'Ver clase completa',
        search: norm(`${c.nombre} ${c.source === 'cs1' ? 'cs1 cursed scroll diableria ' : c.source === 'cs2' ? 'cs2 cursed scroll arenas rojas desierto ' : c.source === 'cs3' ? 'cs3 cursed scroll sol de medianoche nordico vikingo ' : ''}clase ${c.resumen} ${c.habilidades.map((h) => h.join(' ')).join(' ')}`),
        tipo: 'clase',
        data: c,
      })
    }
    if (supps.cs1) {
      for (const p of cs1Patrones) {
        out.push({
          id: `pat-${p.id}`,
          cat: 'base',
          titulo: `${p.nombre} (Patrón) [CS1]`,
          sub: `${p.epiteto} · Bendiciones de Brujo`,
          ruta: '/clases/brujo',
          rutaLbl: 'Ver Patrones en Brujo',
          search: norm(`${p.nombre} ${p.epiteto} patron brujo cs1 ${p.desc} ${p.bendiciones.map((b) => b.join(' ')).join(' ')}`),
          tipo: 'regla',
          data: {
            titulo: `${p.nombre} — ${p.epiteto}`,
            sub: 'Patrón del Brujo (CS1)',
            cuerpo: [p.desc, ...p.bendiciones.map(([r, ef]) => `2d6 ${r}: ${ef}`)],
          },
        })
      }
    }
    if (supps.cs2) {
      out.push({
        id: 'cs2-loto-negro',
        cat: 'base',
        titulo: 'Dones del Loto Negro (d12) [CS2]',
        sub: 'Tabla de dones místicos del Ras-Godai',
        ruta: '/clases/ras-godai',
        rutaLbl: 'Ver en Ras-Godai',
        search: norm(`loto negro ras-godai dones cs2 ${cs2DonesLotoNegro.map((d) => d.join(' ')).join(' ')}`),
        tipo: 'regla',
        data: {
          titulo: 'Dones del Loto Negro (d12)',
          sub: 'Ras-Godai (CS2 · Arenas Rojas)',
          cuerpo: cs2DonesLotoNegro.map(([n, ef]) => `d12 ${n}: ${ef}`),
        },
      })
      for (const v of cs2Venenos) {
        out.push({
          id: `ven-${v.d8}`,
          cat: 'equipo',
          titulo: `${v.nombre} [CS2]`,
          sub: `Veneno (${v.rareza}) · ${v.uso} · ${v.efecto}`,
          ruta: '/equipo',
          rutaLbl: 'Ver Venenos en Equipo',
          search: norm(`${v.nombre} veneno cs2 ${v.rareza} ${v.uso} ${v.efecto}`),
          tipo: 'regla',
          data: { titulo: v.nombre, sub: `Veneno · ${v.rareza} · ${v.uso} (CS2)`, cuerpo: [v.efecto] },
        })
      }
      for (const m of cs2Monturas) {
        out.push({
          id: `mnt-${m.id}`,
          cat: 'equipo',
          titulo: `${m.nombre} (Montura) [CS2]`,
          sub: `Montura (${m.rareza}) · ${m.coste} · ¿Se asusta?: ${m.seAsusta}`,
          ruta: '/equipo',
          rutaLbl: 'Ver Monturas en Equipo',
          search: norm(`${m.nombre} montura cs2 ${m.rareza} ${m.coste} ${m.prop}`),
          tipo: 'regla',
          data: { titulo: m.nombre, sub: `Montura · ${m.coste} · ${m.rareza} (CS2)`, cuerpo: [`¿Se asusta?: ${m.seAsusta}`, m.prop] },
        })
      }
    }
    if (supps.cs3) {
      for (const d of cs3Deidades) {
        out.push({
          id: `dios-${norm(d.nombre)}`,
          cat: 'base',
          titulo: `${d.nombre} (Dios Antiguo) [CS3]`,
          sub: `${d.al} · Lobo de Mar: ${d.bendicionLobo}`,
          ruta: '/clases/lobo-de-mar',
          rutaLbl: 'Ver en Lobo de Mar',
          search: norm(`${d.nombre} dios antiguo deidad nordico cs3 ${d.al} ${d.detalle} ${d.bendicionLobo}`),
          tipo: 'regla',
          data: { titulo: `${d.nombre} (${d.al})`, sub: 'Los Dioses Antiguos (CS3)', cuerpo: [d.detalle, `Lobo de Mar: ${d.bendicionLobo}`] },
        })
      }
      for (const b of cs3Embarcaciones) {
        out.push({
          id: `barco-${norm(b.nombre)}`,
          cat: 'equipo',
          titulo: `${b.nombre} (Embarcación) [CS3]`,
          sub: `${b.coste} · Vel. ${b.vel} · ${b.prop}`,
          ruta: '/equipo',
          rutaLbl: 'Ver Embarcaciones en Equipo',
          search: norm(`${b.nombre} barco embarcacion nave drakkar cs3 ${b.coste} ${b.prop}`),
          tipo: 'regla',
          data: { titulo: b.nombre, sub: `Embarcación · ${b.coste} · Vel. ${b.vel} (CS3)`, cuerpo: [`Mar abierto: ${b.navegable}`, b.prop] },
        })
      }
      out.push({
        id: 'cs3-juramentos',
        cat: 'regla',
        titulo: 'Juramentos ante los Dioses Antiguos [CS3]',
        sub: 'Regla de CS3 · Digno, Poderoso, Legendario',
        ruta: '/reglas',
        rutaLbl: 'Ir a Reglas',
        search: norm(`juramentos cs3 sol de medianoche digno poderoso legendario ${cs3Juramentos.map((j) => j.join(' ')).join(' ')}`),
        tipo: 'regla',
        data: { titulo: 'Juramentos (CS3)', sub: '1 vez por nivel ante los Dioses Antiguos', cuerpo: cs3Juramentos.map(([c, , ok, fail]) => `${c}: Cumplimiento: ${ok}. Fracaso: ${fail}.`) },
      })
    }
    for (const l of linajes) {
      out.push({
        id: `lin-${l.id}`,
        cat: 'base',
        titulo: l.nombre,
        sub: `Linaje · ${l.rasgo[0]}`,
        ruta: `/linajes/${l.id}`,
        rutaLbl: 'Ver linaje completo',
        search: norm(`${l.nombre} linaje ${l.resumen} ${l.rasgo.join(' ')}`),
        tipo: 'linaje',
        data: l,
      })
    }
    for (const s of spellsList) {
      const circs = Object.entries(s.circulos).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)} ${v}º`).join(' · ')
      const sTag = s.source === 'cs1' ? 'CS1' : s.source === 'cs3' ? 'CS3' : ''
      out.push({
        id: `sp-${s.id}`,
        cat: 'conjuro',
        titulo: sTag ? `${s.nombre} [${sTag}]` : s.nombre,
        sub: `${circs} · ${s.alcance} · ${s.duracion}`,
        ruta: '/conjuros',
        rutaLbl: 'Ir a Conjuros',
        search: norm(`${s.nombre} ${s.source === 'cs1' ? 'cs1 bruja ' : s.source === 'cs3' ? 'cs3 vidente ' : ''}${circs} ${s.alcance} ${s.duracion} ${s.desc}`),
        tipo: 'conjuro',
        data: s,
      })
    }
    for (const m of [...hb.monsters, ...monstersList]) {
      const mTag = m.source === 'cs1' ? 'CS1' : m.source === 'cs2' ? 'CS2' : m.source === 'cs3' ? 'CS3' : ''
      out.push({
        id: `mn-${m.id}`,
        cat: 'monstruo',
        titulo: m.homebrew ? `★ ${m.nombre}` : mTag ? `${m.nombre} [${mTag}]` : m.nombre,
        sub: `${m.homebrew ? 'Propio · ' : mTag ? `${mTag} · ` : ''}NV ${m.nv} · CA ${m.ca} · PG ${m.pg} · AL ${m.al}`,
        ruta: '/bestiario',
        rutaLbl: 'Ir al Bestiario',
        search: norm(`${m.nombre} ${m.homebrew ? 'propio homebrew ' : mTag ? `${mTag.toLowerCase()} cursed scroll ` : ''}${m.desc} ${m.stats} ${(m.rasgos || []).join(' ')}`),
        tipo: 'monstruo',
        data: m,
      })
    }
    for (const r of REGLAS_INDEX) {
      out.push({
        id: r.id,
        cat: 'regla',
        titulo: r.titulo,
        sub: r.sub,
        ruta: '/reglas',
        rutaLbl: 'Ir a Reglas',
        search: norm(`${r.titulo} ${r.sub} ${r.tags} ${r.cuerpo.join(' ')}`),
        tipo: 'regla',
        data: r,
      })
    }
    for (const a of armasList) {
      const aTag = a.source === 'cs2' ? 'CS2' : a.source === 'cs3' ? 'CS3' : ''
      out.push({
        id: `ar-${a.id}`,
        cat: 'equipo',
        titulo: aTag ? `${a.nombre} [${aTag}]` : a.nombre,
        sub: `Arma${aTag ? ` · ${aTag}` : ''} · ${a.dado} · ${a.alc} · ${fmtPrecio(a.precio)}`,
        ruta: '/equipo',
        rutaLbl: 'Ir a Equipo',
        search: norm(`${a.nombre} ${aTag ? `${aTag.toLowerCase()} cursed scroll ` : ''}arma ${a.tipo} ${a.alc} ${a.dado} ${a.prop}`),
        tipo: 'arma',
        data: a,
      })
    }
    for (const a of armadurasList) {
      const aTag = a.source === 'cs3' ? 'CS3' : ''
      out.push({
        id: `am-${a.id}`,
        cat: 'equipo',
        titulo: aTag ? `${a.nombre} [${aTag}]` : a.nombre,
        sub: `Armadura${aTag ? ` · ${aTag}` : ''} · ${fmtPrecio(a.precio)} · ${a.espacios} esp.`,
        ruta: '/equipo',
        rutaLbl: 'Ir a Equipo',
        search: norm(`${a.nombre} ${aTag ? 'cs3 cursed scroll ' : ''}armadura escudo ${a.prop}`),
        tipo: 'armadura',
        data: a,
      })
    }
    out.push({
      id: 'eq-kit',
      cat: 'equipo',
      titulo: kitIncursor.nombre,
      sub: `Kit · ${fmtPrecio(kitIncursor.precio)} · 7 espacios`,
      ruta: '/equipo',
      rutaLbl: 'Ir a Equipo',
      search: norm(`${kitIncursor.nombre} ${kitIncursor.contenido.join(' ')}`),
      tipo: 'kit',
      data: kitIncursor,
    })
    for (const e of equipoBasico) {
      out.push({
        id: `eq-${e.id}`,
        cat: 'equipo',
        titulo: e.nombre,
        sub: `Equipo · ${fmtPrecio(e.precio)}${e.gratis ? ' · 1ª gratis' : ''}`,
        ruta: '/equipo',
        rutaLbl: 'Ir a Equipo',
        search: norm(`${e.nombre} equipo basico`),
        tipo: 'basico',
        data: e,
      })
    }
    for (const m of [...mergeHomebrewMagic(hb.magic, loadTableHomebrewMagic()), ...magicList]) {
      const mTag = m.source === 'cs1' ? 'CS1' : m.source === 'cs2' ? 'CS2' : m.source === 'cs3' ? 'CS3' : ''
      out.push({
        id: `mg-${m.id}`,
        cat: 'magico',
        titulo: m.homebrew ? `★ ${m.nombre}` : mTag ? `${m.nombre} [${mTag}]` : m.nombre,
        sub: m.homebrew ? 'Objeto mágico · Propio' : mTag ? `Objeto mágico · ${mTag}` : 'Objeto mágico',
        ruta: '/tesoros',
        rutaLbl: 'Ir a Tesoros y Mágicos',
        search: norm(`${m.nombre} ${m.homebrew ? 'propio homebrew ' : mTag ? `${mTag.toLowerCase()} cursed scroll ` : ''}magico tesoro ${m.desc || m.resumen || ''} ${(m.rasgos || []).join(' ')}`),
        tipo: 'magico',
        data: m,
      })
    }
    return out
  }, [hb, supps])

  const resultados = useMemo(() => {
    const nq = norm(q).trim()
    const pool = cat === 'todos' ? index : index.filter((x) => x.cat === cat)
    if (!nq) return pool.slice(0, 24)
    const tokens = nq.split(/\s+/).filter(Boolean)
    const scored = []
    for (const item of pool) {
      if (!tokens.every((t) => item.search.includes(t))) continue
      const nt = norm(item.titulo)
      let score = 1
      if (nt === nq) score = 100
      else if (nt.startsWith(nq)) score = 60
      else if (nt.includes(nq)) score = 30
      else if (tokens.every((t) => nt.includes(t))) score = 20
      scored.push([score, item])
    }
    scored.sort((a, b) => b[0] - a[0] || a[1].titulo.localeCompare(b[1].titulo, 'es'))
    return scored.slice(0, 40).map((x) => x[1])
  }, [q, cat, index])

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    setPreview(null)
    setSelIdx(0)
    document.body.classList.add('modal-open')
    const t = setTimeout(() => inputRef.current?.focus(), 20)
    return () => {
      clearTimeout(t)
      document.body.classList.remove('modal-open')
      if (prev && typeof prev.focus === 'function') prev.focus()
    }
  }, [open])

  useEffect(() => {
    setSelIdx(0)
  }, [q, cat])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (preview) setPreview(null)
        else onClose()
        return
      }
      if (preview) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelIdx((i) => Math.min(resultados.length - 1, i + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelIdx((i) => Math.max(0, i - 1))
      } else if (e.key === 'Enter' && resultados[selIdx]) {
        e.preventDefault()
        setPreview(resultados[selIdx])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, preview, resultados, selIdx, onClose])

  if (!open) return null

  const irA = (ruta) => {
    onClose()
    navigate(ruta)
  }

  return createPortal(
    <div className="gs-back" role="dialog" aria-modal="true" aria-label="Búsqueda global en Sombraoscura" onClick={onClose}>
      <div className="gs-modal" onClick={(e) => e.stopPropagation()}>
        <div className="gs-head">
          <span className="gs-ico" aria-hidden="true"><IconSearch size={18} /></span>
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPreview(null) }}
            placeholder="Buscar en el compendio…"
            aria-label="Buscar en todo el compendio"
          />
          <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Cerrar búsqueda"><IconClose size={16} /></button>
        </div>

        <div className="gs-cats" role="tablist" aria-label="Categorías">
          {CATS.map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={cat === k}
              className={`gs-chip${cat === k ? ' on' : ''}`}
              onClick={() => { setCat(k); setPreview(null) }}
            >
              {lbl}
            </button>
          ))}
        </div>

        {preview ? (
          <div className="gs-preview">
            <div className="gs-preview-bar">
              <button type="button" className="btn ghost sm" onClick={() => setPreview(null)}>← Volver a resultados</button>
              <button type="button" className="btn sm" onClick={() => irA(preview.ruta)}>{preview.rutaLbl} →</button>
            </div>
            <div className="gs-preview-body">
              <span className="gs-badge">{CAT_BADGE[preview.cat]}</span>
              <h3>{preview.titulo}</h3>
              <p className="gs-sub">{preview.sub}</p>

              {preview.tipo === 'conjuro' && (
                <p className="gs-text">{preview.data.desc}</p>
              )}

              {preview.tipo === 'monstruo' && (
                <>
                  <p className="gs-italic">{preview.data.desc}</p>
                  <p className="gs-statblock">{preview.data.stats}</p>
                  {(preview.data.rasgos || []).length > 0 && (
                    <ul className="gs-list">
                      {preview.data.rasgos.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </>
              )}

              {preview.tipo === 'regla' && (
                <ul className="gs-list">
                  {preview.data.cuerpo.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              )}

              {preview.tipo === 'arma' && (
                <div className="gs-kv">
                  <div><b>Tipo:</b> {preview.data.tipo}</div>
                  <div><b>Alcance:</b> {preview.data.alc}</div>
                  <div><b>Daño:</b> {preview.data.dado}</div>
                  <div><b>Precio:</b> {fmtPrecio(preview.data.precio)}</div>
                  <div><b>Propiedades:</b> {preview.data.prop}</div>
                  <div><b>Espacios:</b> {preview.data.espacios || 1}</div>
                </div>
              )}

              {preview.tipo === 'armadura' && (
                <div className="gs-kv">
                  <div><b>Precio:</b> {fmtPrecio(preview.data.precio)}</div>
                  <div><b>Espacios:</b> {preview.data.espacios}</div>
                  <div><b>Detalles:</b> {preview.data.prop}</div>
                </div>
              )}

              {preview.tipo === 'kit' && (
                <>
                  <p><b>Precio:</b> {fmtPrecio(preview.data.precio)} · <b>Espacios:</b> 7</p>
                  <p><b>Incluye:</b> {preview.data.contenido.join(', ')}.</p>
                </>
              )}

              {preview.tipo === 'basico' && (
                <p><b>Precio:</b> {fmtPrecio(preview.data.precio)} · {preview.data.gratis ? 'La primera unidad no ocupa espacio.' : `${preview.data.por > 1 ? `Hasta ${preview.data.por} por espacio.` : '1 espacio.'}`}</p>
              )}

              {preview.tipo === 'magico' && (
                <>
                  <p className="gs-text">{preview.data.desc}</p>
                  {(preview.data.rasgos || []).length > 0 && (
                    <ul className="gs-list">
                      {preview.data.rasgos.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </>
              )}

              {preview.tipo === 'clase' && (
                <>
                  <p className="gs-italic">{preview.data.resumen}</p>
                  <div className="gs-kv">
                    {preview.data.stats.map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}
                  </div>
                  <ul className="gs-list">
                    {preview.data.habilidades.map(([k, v]) => <li key={k}><b>{k}.</b> {v}</li>)}
                  </ul>
                </>
              )}

              {preview.tipo === 'linaje' && (
                <>
                  <p className="gs-italic">{preview.data.resumen}</p>
                  <p className="gs-text"><b>{preview.data.rasgo[0]}.</b> {preview.data.rasgo[1]}</p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="gs-results" role="listbox">
            {resultados.length === 0 ? (
              <p className="gs-empty">No se encontraron resultados para «{q}».</p>
            ) : (
              resultados.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={i === selIdx}
                  className={`gs-item${i === selIdx ? ' on' : ''}`}
                  onMouseEnter={() => setSelIdx(i)}
                  onClick={() => setPreview(item)}
                >
                  <div className="gs-item-main">
                    <b>{item.titulo}</b>
                    <span>{item.sub}</span>
                  </div>
                  <span className="gs-badge">{CAT_BADGE[item.cat]}</span>
                </button>
              ))
            )}
          </div>
        )}

        <div className="gs-foot">
          <span>↑↓ navegar · Enter vista previa · Esc {preview ? 'volver' : 'cerrar'}</span>
          <span>{resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'}</span>
        </div>
      </div>
    </div>,
    document.body
  )
}
