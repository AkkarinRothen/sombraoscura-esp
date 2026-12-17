import { useEffect, useRef, useState } from 'react'
import gmData from './gmData.json'
import { nombres } from './data'
import { cs1CrepusculoEncuentros, cs1CrepusculoRumores, cs1CrepusculoZonas } from './cs1Data'
import { cs2CombatesFoso, cs2Djurum } from './cs2Data'
import { cs3Andrik, cs3MarArtico } from './cs3Data'
import { useSupplements } from './supplements'
import SupplementToggle from './SupplementToggle'
import HomebrewStudio from './HomebrewStudio'
import CombatTracker from './CombatTracker'
import TrackerStrips from './TrackerStrips'
import CombatSimulator from './CombatSimulator'
import { esAdmin, esAdminCuenta } from './adminSession'
import { useAuth } from './auth'
import { IconD20, IconMessage, IconScroll, IconSword, IconWrench } from './Icons'

const d = (n) => 1 + Math.floor(Math.random() * n)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const buscarD100 = (arr, r) => arr.find((x) => r >= x.min && r <= x.max) || arr[0]

const PNJ_EDAD = ['Niño', 'Adolescente', 'Adulto', 'Adulto', 'Maduro', 'Maduro', 'Senior', 'Anciano']
const PNJ_RIQ = ['Pobre', 'Modesto', 'Modesto', 'Adinerado', 'Adinerado', 'Rico']
const PNJ_AL = ['Legal', 'Legal', 'Neutral', 'Neutral', 'Caótico', 'Caótico']
const PNJ_OFICIO = ['Sepulturero', 'Carpintero', 'Erudito', 'Herrero', 'Recaudador', 'Agricultor', 'Cantinero', 'Mendigo', 'Panadero', 'Cocinero', 'Marinero', 'Carnicero', 'Cerrajero', 'Zapatero', 'Monje/Monja', 'Mercader']
const PNJ_APAR = ['Calvo', 'Robusto', 'Muy alto', 'Lunar', 'Tuerto', 'Cabello trenzado', 'Musculoso', 'Cabello blanco', 'Cicatriz en la cara', 'Esbelto', 'Sudoroso', 'Barbilla hendida', 'Frágil', 'Cejas grandes', 'Tatuado', 'Sombrero flexible', 'Diente de oro', 'Seis dedos', 'Muy bajo', 'Nariz grande']
const PNJ_MANIA = ['Escupe', 'Siempre comiendo', 'Se mueve rápido', 'Hace trucos de cartas', 'Reza en voz alta', 'Escribe en un diario', 'Arrepentido', 'Da palmadas en la espalda', 'Deja caer cosas', 'Hace juramentos', 'Juegos de palabras', 'Acento raro', 'Se asusta fácil', 'Olvidadizo', 'Habla en voz baja', 'Espasmódico', 'Se mueve despacio', 'Habla fuerte', 'Fanfarrón', 'Fuma en pipa']
const PNJ_SEC = ['Esconde a un fugitivo', 'Adora los cachorros', 'Obsesionado con el fuego', 'Pertenece a una secta religiosa', 'Es medio demonio', 'Fue aprendiz de mago', 'Cleptómano', 'Tiene una identidad falsa', 'Miedo a las tormentas', 'Tiene branquias funcionales', 'Grandes deudas de juego', 'Contrabandista', 'Es un hombre lobo', 'Puede oler las mentiras', 'Su rica familia lo expulsó', 'Enamorado de un camarero', 'Dejó el gremio de ladrones', 'Mejor amigo de un príncipe', 'Incursor retirado', 'Tiene un basilisco mascota']

const TAB_N1 = ['Rata', 'Bailarina', 'Perro', 'Anguila', 'Cáliz', 'Canto', 'Jabalí', 'Daga', 'Rueda', 'Capitán', 'Alegre', 'Sabio', 'Capa', 'Real', 'Campana', 'Espada', 'Borracho', 'Copa', 'Yunque', 'Rana']
const TAB_N2 = ['Carmesí', 'Moza', 'Linterna', 'Oxidado', 'Demonio', 'Tridente', 'Vela', 'Plata', 'Sucio', 'Cerdo', 'Serpiente', 'Camello', 'Dragón', 'Hacha', 'Dorado', 'Jarra', 'Escudo', 'Espada', 'Enjoyado', 'Bardo']
const TAB_FAMA = ['Apuestas de alto riesgo', 'Venta ilícita de veneno', 'Clientes magos', 'Rituales de culto en el sótano', 'Comidas y bebidas exóticas', 'Concursos de baile', 'Peleas violentas', 'Antiguos túneles en el sótano', 'Matones a sueldo', 'Espías del Gremio de Ladrones', 'Hostilidad hacia conjuradores', 'Clientes de la Guardia', 'Luchas subterráneas en el foso', 'Actuaciones de bardos famosos', 'Reuniones traicioneras', 'Prohibición de todas las armas', 'Hostilidad hacia los no habituales', 'Colección de taxidermia exótica', 'Clientes piratas y contrabandistas', 'Concursos de bebida']
const MENU_POBRE = ['Repollo hervido', 'Dátiles y aceitunas', 'Estofado de cabra', 'Huevos en escabeche', 'Queso y pan', 'Caldo sustancioso', 'Pastel de carne', 'Kebab de champiñones', 'Pichón asado', 'Pan de ajo', 'Muslo de pavo', 'Rata al espeto']
const MENU_NORM = ['Filete de caimán', 'Jamón al romero', 'Pez maza crudo', 'Venado braseado', 'Avestruz al horno', 'Ternera al curry', 'Ancas de rana saladas', 'Caracoles a las finas hierbas', 'Anguila a la brasa', 'Jabalí al espeto', 'Pato al azafrán', 'Pudín carmesí']
const MENU_RIC = ['Ojos de basilisco fritos', 'Filete de serpiente gigante', 'Huevos de grifo', 'Escarabajos confitados', 'Huesos de trol', 'Alas de cocatriz', 'Gusanos de seda asados', 'Murciélago a la parrilla', 'Cola de langosta gigante', 'Lengua de guiverno', 'Algas chillonas', 'Contramuslo de dragón']
const BEBIDAS = [
  'Grog de percebe (1 mc · CON CD 9 o ceguera 1 hora)',
  'Agua del mendigo (3 mc · tóxica, −1 CON, 1 hora)',
  'Vino avinagrado (5 mc · tiñe los dientes de morado, −1 CAR, 1 hora)',
  'Cerveza agria (5 mc · adormece los sentidos, −1 SAB, 1 hora)',
  'Espíritu limpio (1 mp · quema, elimina 1 efecto negativo de otra bebida)',
  'Cerveza de la casa (2 mp · fresca y limpia, la primera jarra es gratis)',
  'Hidromiel de otoño (3 mp · floral, duplica el efecto de la siguiente bebida)',
  'Tinto de verano (5 mp · espumoso, +1 CAR, 1 hora)',
  'Brandy élfico (5 mp · especiado, +1 INT, 1 hora)',
  'Cerveza dorada enana (5 mo · muy fría, recupera 1d4 PG por jarra)',
  'Vino real añejo (2 mo · suave y rico, +1 SAB, 1 hora)',
  'Whisky Van Dinkle (20 mo el sorbo · solo existen 5 botellas, +1 PX)',
]

const TIENDAS = {
  pobre: ['Panadería sucia', 'Equipo de aventura usado', 'Recolector de cadáveres', 'Casa de empeños / perista', 'Prestamista', 'Recolector de estiércol', 'Curtiduría', 'Cirujano clandestino', 'Cazador de ratas', 'Pescadería', 'Casa de juego', 'Narcotraficante'],
  normal: ['Cervecero', 'Carnicero', 'Sastre', 'Herrero común', 'Equipo de aventurero', 'Peletero', 'Carpintero de ribera', 'Cantero', 'Pregonero', 'Ganadero'],
  acaudalada: ['Sastre de alta costura', 'Soplador de vidrio', 'Joyero', 'Boticario', 'Artista', 'Escriba', 'Casa del Gremio', 'Orfebre', 'Maestro herrero', 'Antigüedades'],
}

const ENVS = Object.keys(gmData.encuentros)

function uniqPick(arr, n) {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n)
}

function genPNJ() {
  const rL = d(12)
  const linKey = rL <= 4 ? 'humano' : rL <= 6 ? 'elfo' : rL <= 8 ? 'enano' : rL <= 10 ? 'mediano' : rL === 11 ? 'semiorco' : 'goblin'
  const linLabel = { humano: 'Humano', elfo: 'Elfo', enano: 'Enano', mediano: 'Mediano', semiorco: 'Semiorco', goblin: 'Goblin' }[linKey]
  return {
    nombre: pick(nombres[linKey]),
    linaje: linLabel,
    alineamiento: pick(PNJ_AL),
    edad: pick(PNJ_EDAD),
    riqueza: pick(PNJ_RIQ),
    oficio: pick(PNJ_OFICIO),
    apariencia: pick(PNJ_APAR),
    mania: pick(PNJ_MANIA),
    secreto: pick(PNJ_SEC),
  }
}

function genTaberna(nivel) {
  const nombre = `${pick(TAB_N1)} y ${pick(TAB_N2)}`
  const fama = pick(TAB_FAMA)
  let platos = [], bebidas = []
  if (nivel === 'pobre') {
    platos = uniqPick(MENU_POBRE, 3).map((x) => `${x} (${d(4)} mc)`)
    bebidas = uniqPick(BEBIDAS.slice(0, 6), 2)
  } else if (nivel === 'normal') {
    platos = [`${pick(MENU_POBRE)} (${d(4)} mc)`, ...uniqPick(MENU_NORM, 2).map((x) => `${x} (${d(6)} mp)`)]
    bebidas = uniqPick(BEBIDAS, 3)
  } else {
    platos = [`${pick(MENU_NORM)} (${d(6)} mp)`, ...uniqPick(MENU_RIC, 2).map((x) => `${x} (${d(8)} mo)`)]
    bebidas = uniqPick(BEBIDAS.slice(4), 3)
  }
  return { nombre, fama, nivel, platos, bebidas }
}

export default function GMTools() {
  const { supps } = useSupplements()
  const [tab, setTab] = useState('encuentros')
  const { user } = useAuth()
  const [adminCuenta, setAdminCuenta] = useState(false)
  useEffect(() => {
    let vivo = true
    esAdminCuenta(user).then((ok) => { if (vivo) setAdminCuenta(ok) })
    return () => { vivo = false }
  }, [user])
  const admin = esAdmin() || adminCuenta
  const [env, setEnv] = useState('Túneles')
  const [encRoll, setEncRoll] = useState(null)
  const [crepTerr, setCrepTerr] = useState('Bosque')
  const [crepRoll, setCrepRoll] = useState(null)
  const [djurumTerr, setDjurumTerr] = useState('Desierto')
  const [djurumRoll, setDjurumRoll] = useState(null)
  const [fosoNmg, setFosoNmg] = useState(2)
  const [fosoModo, setFosoModo] = useState('grupo')
  const [fosoRoll, setFosoRoll] = useState(null)
  const [djurumRumor, setDjurumRumor] = useState(null)
  const [andrikTerr, setAndrikTerr] = useState('Mar')
  const [andrikRoll, setAndrikRoll] = useState(null)
  const [articoRoll, setArticoRoll] = useState(null)
  const [andrikRumor, setAndrikRumor] = useState(null)
  const [pnj, setPnj] = useState(() => genPNJ())
  const [tabNivel, setTabNivel] = useState('normal')
  const [taberna, setTaberna] = useState(() => genTaberna('normal'))
  const [tienda, setTienda] = useState(null)
  const [rumoresRoll, setRumoresRoll] = useState([])
  const [crepRumor, setCrepRumor] = useState(null)
  const encRef = useRef(null)

  const tirarCrepusculo = () => {
    const zRoll = d(8)
    const cat = cs1CrepusculoZonas[crepTerr][zRoll - 1]
    const eRoll = d(8)
    const texto = cs1CrepusculoEncuentros[cat][eRoll - 1]
    setCrepRoll({ terreno: crepTerr, zRoll, cat, eRoll, texto })
  }

  const tirarDjurum = () => {
    const colIdx = { Desierto: 1, Cañón: 2, Montaña: 3, Salar: 4 }[djurumTerr] || 1
    const zRoll = d(8)
    const cat = cs2Djurum.zonasEncuentro[zRoll - 1][colIdx]
    const key = cat.toLowerCase()
    const eRoll = d(8)
    const texto = cs2Djurum.encuentros[key][eRoll - 1]
    setDjurumRoll({ terreno: djurumTerr, zRoll, cat, eRoll, texto })
  }

  const tirarCombateFoso = () => {
    const matchRange = (rows, val) => rows.find(([rg]) => {
      if (rg.endsWith('+')) return val >= parseInt(rg, 10)
      const [a, b] = rg.split('-').map(Number)
      return val >= a && val <= (b ?? a)
    })
    const rLug = d(6) + d(6)
    const lugar = matchRange(cs2CombatesFoso.lugar, rLug)?.[1] || ''
    const rApNiv = fosoNmg + d(6)
    const apNiv = matchRange(cs2CombatesFoso.apuestasNivel, rApNiv)?.[1] || 'Bajas'
    const apKey = apNiv === 'Bajas' ? 'bajas' : apNiv === 'Medias' ? 'medias' : apNiv === 'Altas' ? 'altas' : 'epicas'
    const premio = cs2CombatesFoso.apuestas[apKey][d(4) - 1][1]
    const rGiro = d(6) + d(6)
    const giro = matchRange(cs2CombatesFoso.giroInesperado, rGiro)?.[1] || 'Ninguno'
    const encKey = apKey === 'epicas' ? 'altas' : apKey
    const tablaEnc = fosoModo === 'individual' ? cs2CombatesFoso.encuentrosIndividual[encKey] : cs2CombatesFoso.encuentrosGrupo[encKey]
    const enc = tablaEnc[d(tablaEnc.length) - 1]
    const publico = cs2CombatesFoso.publicoThraxis[d(8) - 1][1]
    setFosoRoll({ rLug, lugar, rApNiv, apNiv, premio, rGiro, giro, enc, publico })
  }

  const tirarAndrik = () => {
    const colIdx = { Mar: 1, Río: 2, Montaña: 3, Bosque: 4 }[andrikTerr] || 1
    const zRoll = d(8)
    const cat = cs3Andrik.zonasEncuentro[zRoll - 1][colIdx]
    const key = cat.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const eRoll = d(8)
    const texto = cs3Andrik.encuentros[key][eRoll - 1]
    setAndrikRoll({ terreno: andrikTerr, zRoll, cat, eRoll, texto })
  }

  const tirarMarArtico = () => {
    const roll = d(100)
    const fila = cs3MarArtico.find((r) => roll >= r.min && roll <= r.max)
    setArticoRoll({ roll, fila })
  }

  const tirarEncuentro = () => {
    const r = d(100)
    setEncRoll({ roll: r, fila: buscarD100(gmData.encuentros[env], r) })
    requestAnimationFrame(() => encRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  const tirarRumores = (cant = 1) => {
    const out = []
    for (let i = 0; i < cant; i++) {
      const r = d(100)
      out.push({ roll: r, fila: buscarD100(gmData.rumores, r) })
    }
    setRumoresRoll(out)
  }

  return (
    <section className="lib">
      <div className="page-head-row">
        <h1 className="ctitle">Generadores de MJ</h1>
        <SupplementToggle compact />
      </div>
      <p className="hint">Tablas de improvisación de «Sombraoscura 0.6b»{supps.cs1 ? ' + El Crepúsculo (CS1)' : ''}{supps.cs2 ? ' + El Djurum y Combates de Foso (CS2)' : ''}{supps.cs3 ? ' + Islas de Andrik y Mar Ártico (CS3)' : ''}: {ENVS.length} entornos (1.100 encuentros), PNJs, Tabernas, Tiendas y Rumores.</p>

      <div className="seg rules-tabs">
        {[
          ['encuentros', <><IconSword size={15} /> Encuentros (22)</>],
          ['pnj', <><IconScroll size={15} /> PNJs</>],
          ['tabernas', <><IconD20 size={15} /> Tabernas y Tiendas</>],
          ['rumores', <><IconMessage size={15} /> Rumores (50)</>],
          ['combate', <><IconSword size={15} /> Combate</>],
          ...(admin ? [['simulador', <><IconD20 size={15} /> Simulador</>]] : []),
          ['tiras', <><IconSword size={15} /> Tiras</>],
          ['homebrew', <><IconWrench size={15} /> Homebrew</>],
        ].map(([k, lbl]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{lbl}</button>
        ))}
      </div>

      {tab === 'encuentros' && (
        <div>
          <div className="filters">
            <select aria-label="Entorno de encuentro" value={env} onChange={(e) => { setEnv(e.target.value); setEncRoll(null) }}>
              {ENVS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            <button className="btn" onClick={tirarEncuentro}>🎲 Tirar encuentro (d100)</button>
          </div>

          {encRoll && (
            <div ref={encRef} className="panel mon-pick">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{env} — d100: {encRoll.roll === 100 ? '00' : String(encRoll.roll).padStart(2, '0')}</h3>
                <button className="btn ghost sm" onClick={() => setEncRoll(null)}>✕</button>
              </div>
              <p style={{ margin: '8px 0 2px', fontSize: '1.1rem' }}><b>{encRoll.fila.texto}</b></p>
            </div>
          )}

          <div className="tablewrap">
            <table>
              <thead><tr><th style={{ width: 76 }}>d100</th><th>Encuentros en {env}</th></tr></thead>
              <tbody>
                {gmData.encuentros[env].map((r) => {
                  const hit = encRoll && encRoll.roll >= r.min && encRoll.roll <= r.max
                  return <tr key={r.rango} className={hit ? 'hl' : ''}><td><b>{r.rango}</b></td><td>{r.texto}</td></tr>
                })}
              </tbody>
            </table>
          </div>

          {supps.cs1 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  Encuentros en El Crepúsculo <span className="tag cs1">CS1</span>
                </h2>
                <button type="button" className="btn sm" onClick={tirarCrepusculo}>🎲 Tirar encuentro (2×d8)</button>
              </div>
              <div className="seg" style={{ marginBottom: 12 }}>
                {Object.keys(cs1CrepusculoZonas).map((t) => (
                  <button key={t} type="button" className={crepTerr === t ? 'on' : ''} onClick={() => setCrepTerr(t)}>{t}</button>
                ))}
              </div>
              {crepRoll && (
                <div className="panel mon-pick" style={{ marginBottom: 12 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <h3 style={{ margin: 0 }}>
                      {crepRoll.terreno} → {crepRoll.cat} (zona d8: {crepRoll.zRoll} · encuentro d8: {crepRoll.eRoll})
                    </h3>
                    <button type="button" className="btn ghost sm" onClick={() => setCrepRoll(null)}>✕</button>
                  </div>
                  <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{crepRoll.texto}</b></p>
                </div>
              )}
              <p className="hint" style={{ marginTop: 0 }}>
                <code>*</code> Criatura de Cursed Scroll 1 (en Bestiario). <code>†</code> Caballeros de San Ydris: Legales (1 entre 6 es un traidor secreto Caótico).
              </p>
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 46 }}>d8</th><th>Acuático</th><th>Animal</th><th>Demonio</th><th>Personas</th></tr></thead>
                  <tbody>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                      <tr key={idx}>
                        <td><b>{idx + 1}</b></td>
                        <td>{cs1CrepusculoEncuentros.Acuático[idx]}</td>
                        <td>{cs1CrepusculoEncuentros.Animal[idx]}</td>
                        <td>{cs1CrepusculoEncuentros.Demonio[idx]}</td>
                        <td>{cs1CrepusculoEncuentros.Personas[idx]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {supps.cs2 && (
            <>
              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Encuentros en El Djurum <span className="tag cs2">CS2</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarDjurum}>🎲 Tirar encuentro (2×d8)</button>
                </div>
                <div className="seg" style={{ marginBottom: 12 }}>
                  {['Desierto', 'Cañón', 'Montaña', 'Salar'].map((t) => (
                    <button key={t} type="button" className={djurumTerr === t ? 'on' : ''} onClick={() => setDjurumTerr(t)}>{t}</button>
                  ))}
                </div>
                {djurumRoll && (
                  <div className="panel mon-pick" style={{ marginBottom: 12 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0 }}>
                        {djurumRoll.terreno} → {djurumRoll.cat} (zona d8: {djurumRoll.zRoll} · encuentro d8: {djurumRoll.eRoll})
                      </h3>
                      <button type="button" className="btn ghost sm" onClick={() => setDjurumRoll(null)}>✕</button>
                    </div>
                    <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{djurumRoll.texto}</b></p>
                  </div>
                )}
                <div className="tablewrap">
                  <table>
                    <thead><tr><th style={{ width: 46 }}>d8</th><th>Caminante</th><th>Volador</th><th>Excavador</th><th>Gente</th></tr></thead>
                    <tbody>
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                        <tr key={idx}>
                          <td><b>{idx + 1}</b></td>
                          <td>{cs2Djurum.encuentros.caminante[idx]}</td>
                          <td>{cs2Djurum.encuentros.volador[idx]}</td>
                          <td>{cs2Djurum.encuentros.excavador[idx]}</td>
                          <td>{cs2Djurum.encuentros.gente[idx]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Generador de Combates de Foso <span className="tag cs2">CS2</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarCombateFoso}>⚔ Generar combate</button>
                </div>
                <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                  <label className="hint" style={{ margin: 0 }}>
                    NMG del grupo:{' '}
                    <select value={fosoNmg} onChange={(e) => setFosoNmg(+e.target.value)} style={{ width: 70 }}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                  <div className="seg">
                    <button type="button" className={fosoModo === 'individual' ? 'on' : ''} onClick={() => setFosoModo('individual')}>Individual</button>
                    <button type="button" className={fosoModo === 'grupo' ? 'on' : ''} onClick={() => setFosoModo('grupo')}>Grupo</button>
                  </div>
                </div>
                {fosoRoll && (
                  <div className="panel mon-pick">
                    <p style={{ margin: '0 0 6px' }}><b>Lugar (2d6={fosoRoll.rLug}):</b> {fosoRoll.lugar}</p>
                    <p style={{ margin: '0 0 6px' }}><b>Apuestas ({fosoRoll.apNiv}, NMG+1d6={fosoRoll.rApNiv}):</b> {fosoRoll.premio}</p>
                    <p style={{ margin: '0 0 6px' }}><b>Oponentes ({fosoModo}):</b> {fosoRoll.enc[1]}{fosoRoll.enc[2] !== '—' ? ` + ${fosoRoll.enc[2]}` : ''}{fosoRoll.enc[3] !== '—' ? ` · Complicación: ${fosoRoll.enc[3]}` : ''}</p>
                    <p style={{ margin: '0 0 6px' }}><b>Giro inesperado (2d6={fosoRoll.rGiro}):</b> {fosoRoll.giro}</p>
                    <p style={{ margin: 0 }}><b>Público (Arena de Thraxis):</b> {fosoRoll.publico}</p>
                  </div>
                )}
              </div>
            </>
          )}

          {supps.cs3 && (
            <>
              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Encuentros en Las Islas de Andrik <span className="tag cs3">CS3</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarAndrik}>🎲 Tirar encuentro (2×d8)</button>
                </div>
                <div className="seg" style={{ marginBottom: 12 }}>
                  {['Mar', 'Río', 'Montaña', 'Bosque'].map((t) => (
                    <button key={t} type="button" className={andrikTerr === t ? 'on' : ''} onClick={() => setAndrikTerr(t)}>{t}</button>
                  ))}
                </div>
                {andrikRoll && (
                  <div className="panel mon-pick" style={{ marginBottom: 12 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0 }}>
                        {andrikRoll.terreno} → {andrikRoll.cat} (zona d8: {andrikRoll.zRoll} · encuentro d8: {andrikRoll.eRoll})
                      </h3>
                      <button type="button" className="btn ghost sm" onClick={() => setAndrikRoll(null)}>✕</button>
                    </div>
                    <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{andrikRoll.texto}</b></p>
                  </div>
                )}
                <div className="tablewrap">
                  <table>
                    <thead><tr><th style={{ width: 46 }}>d8</th><th>Acuático</th><th>Volador</th><th>Caminante</th><th>Gente</th></tr></thead>
                    <tbody>
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                        <tr key={idx}>
                          <td><b>{idx + 1}</b></td>
                          <td>{cs3Andrik.encuentros.acuatico[idx]}</td>
                          <td>{cs3Andrik.encuentros.volador[idx]}</td>
                          <td>{cs3Andrik.encuentros.caminante[idx]}</td>
                          <td>{cs3Andrik.encuentros.gente[idx]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Encuentros en el Mar Ártico (d100) <span className="tag cs3">CS3</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarMarArtico}>🌊 Tirar d100</button>
                </div>
                {articoRoll && (
                  <div className="panel mon-pick" style={{ marginBottom: 10 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0 }}>Mar Ártico (d100 = {articoRoll.roll})</h3>
                      <button type="button" className="btn ghost sm" onClick={() => setArticoRoll(null)}>✕</button>
                    </div>
                    <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{articoRoll.fila?.texto}</b></p>
                  </div>
                )}
                <details className="spell">
                  <summary>Ver tabla completa del Mar Ártico (50 entradas · d100)</summary>
                  <div className="tablewrap">
                    <table>
                      <thead><tr><th style={{ width: 70 }}>d100</th><th>Encuentro</th></tr></thead>
                      <tbody>
                        {cs3MarArtico.map((r) => (
                          <tr key={r.rango} className={articoRoll && articoRoll.roll >= r.min && articoRoll.roll <= r.max ? 'hl' : ''}>
                            <td><b>{r.rango}</b></td>
                            <td>{r.texto}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'combate' && <CombatTracker onOpenStrips={() => setTab('tiras')} />}

      {admin && tab === 'simulador' && <CombatSimulator onOpenCombat={() => setTab('combate')} />}

      {tab === 'tiras' && <TrackerStrips />}

      {tab === 'pnj' && (
        <div className="panel">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>{pnj.nombre}</h2>
            <button className="btn" onClick={() => setPnj(genPNJ())}>🎲 Nuevo PNJ</button>
          </div>
          <p className="lead">{pnj.linaje} · {pnj.oficio} · {pnj.edad} · {pnj.alineamiento} · {pnj.riqueza}</p>
          <dl>
            <div><dt>Apariencia</dt><dd>{pnj.apariencia}</dd></div>
            <div><dt>Peculiaridad</dt><dd>{pnj.mania}</dd></div>
            <div><dt>Secreto</dt><dd>{pnj.secreto}</dd></div>
          </dl>
        </div>
      )}

      {tab === 'tabernas' && (
        <div className="rule-grid">
          <div className="panel">
            <h2>Taberna</h2>
            <div className="row" style={{ marginBottom: 12 }}>
              <div className="seg">
                {[['pobre', 'Pobre'], ['normal', 'Normal'], ['acaudalada', 'Acaudalada']].map(([k, l]) => (
                  <button key={k} className={tabNivel === k ? 'on' : ''} onClick={() => { setTabNivel(k); setTaberna(genTaberna(k)) }}>{l}</button>
                ))}
              </div>
              <button className="btn sm" onClick={() => setTaberna(genTaberna(tabNivel))}>🎲 Nueva taberna</button>
            </div>
            <h3>«{taberna.nombre}»</h3>
            <p><b>Conocida por:</b> {taberna.fama}.</p>
            <p><b>Menú:</b></p>
            <ul>{taberna.platos.map((p) => <li key={p}>{p}</li>)}</ul>
            <p><b>Bebidas:</b></p>
            <ul>{taberna.bebidas.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>

          <div className="panel">
            <h2>Tiendas</h2>
            <p className="hint">Tirá una tienda aleatoria según la riqueza del distrito:</p>
            <div className="row" style={{ marginBottom: 12 }}>
              <button className="btn ghost sm" onClick={() => setTienda({ tipo: 'Pobre', nombre: pick(TIENDAS.pobre) })}>🎲 Barrio pobre</button>
              <button className="btn ghost sm" onClick={() => setTienda({ tipo: 'Normal', nombre: pick(TIENDAS.normal) })}>🎲 Barrio normal</button>
              <button className="btn ghost sm" onClick={() => setTienda({ tipo: 'Acaudalado', nombre: pick(TIENDAS.acaudalada) })}>🎲 Barrio acaudalado</button>
            </div>
            {tienda && (
              <div className="panel mon-pick">
                <span className="tag">{tienda.tipo}</span>
                <h3 style={{ margin: '6px 0 0' }}>{tienda.nombre}</h3>
              </div>
            )}
            <details className="spell"><summary>Ver todas las tiendas</summary>
              <p><b>Pobre:</b> {TIENDAS.pobre.join(', ')}.{'\n'}<b>Normal:</b> {TIENDAS.normal.join(', ')}.{'\n'}<b>Acaudalada:</b> {TIENDAS.acaudalada.join(', ')}.</p>
            </details>
          </div>
        </div>
      )}

      {tab === 'rumores' && (
        <div>
          <div className="filters">
            <button className="btn" onClick={() => tirarRumores(1)}>🎲 Tirar rumor (d100)</button>
            <button className="btn ghost" onClick={() => tirarRumores(3)}>🎲 Taberna (×3 rumores)</button>
          </div>

          {rumoresRoll.length > 0 && (
            <div className="panel mon-pick">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>Rumores escuchados</h3>
                <button className="btn ghost sm" onClick={() => setRumoresRoll([])}>✕</button>
              </div>
              <ul style={{ margin: '10px 0 2px', paddingLeft: 20 }}>
                {rumoresRoll.map((r, i) => (
                  <li key={i} style={{ margin: '5px 0' }}>
                    <span className="tag">{r.roll === 100 ? '00' : String(r.roll).padStart(2, '0')}</span>{' '}
                    <b>{r.fila.texto}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="tablewrap">
            <table>
              <thead><tr><th style={{ width: 76 }}>d100</th><th>Rumor</th></tr></thead>
              <tbody>
                {gmData.rumores.map((r) => {
                  const hit = rumoresRoll.length === 1 && rumoresRoll[0].roll >= r.min && rumoresRoll[0].roll <= r.max
                  return <tr key={r.rango} className={hit ? 'hl' : ''}><td><b>{r.rango}</b></td><td>{r.texto}</td></tr>
                })}
              </tbody>
            </table>
          </div>

          {supps.cs1 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  Rumores de El Crepúsculo (d10) <span className="tag cs1">CS1</span>
                </h2>
                <button type="button" className="btn sm" onClick={() => setCrepRumor(d(10))}>🎲 Tirar rumor (d10)</button>
              </div>
              {crepRumor && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Rumor #{crepRumor}: <b>{cs1CrepusculoRumores[crepRumor - 1][1]}</b>
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d10</th><th>Rumor de El Crepúsculo</th></tr></thead>
                  <tbody>
                    {cs1CrepusculoRumores.map(([n, txt]) => (
                      <tr key={n} className={crepRumor === Number(n) ? 'hl' : ''}>
                        <td><b>{n}</b></td>
                        <td>{txt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {supps.cs2 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  Rumores de El Djurum (d10) <span className="tag cs2">CS2</span>
                </h2>
                <button type="button" className="btn sm" onClick={() => setDjurumRumor(d(10))}>🎲 Tirar rumor (d10)</button>
              </div>
              {djurumRumor && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Rumor #{djurumRumor}: <b>{cs2Djurum.rumores[djurumRumor - 1]}</b>
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d10</th><th>Rumor de El Djurum</th></tr></thead>
                  <tbody>
                    {cs2Djurum.rumores.map((txt, idx) => (
                      <tr key={idx + 1} className={djurumRumor === idx + 1 ? 'hl' : ''}>
                        <td><b>{idx + 1}</b></td>
                        <td>{txt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {supps.cs3 && (
            <div className="panel" style={{ marginTop: 20 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>
                  Rumores de Las Islas de Andrik (d10) <span className="tag cs3">CS3</span>
                </h2>
                <button type="button" className="btn sm" onClick={() => setAndrikRumor(d(10))}>🎲 Tirar rumor (d10)</button>
              </div>
              {andrikRumor && (
                <p className="hint" style={{ marginTop: 0 }}>
                  Rumor #{andrikRumor}: <b>{cs3Andrik.rumores[andrikRumor - 1]}</b>
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d10</th><th>Rumor de Andrik</th></tr></thead>
                  <tbody>
                    {cs3Andrik.rumores.map((txt, idx) => (
                      <tr key={idx + 1} className={andrikRumor === idx + 1 ? 'hl' : ''}>
                        <td><b>{idx + 1}</b></td>
                        <td>{txt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {supps.cs2 && (
            <>
              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Encuentros en El Djurum <span className="tag cs2">CS2</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarDjurum}>🎲 Tirar encuentro (2×d8)</button>
                </div>
                <div className="seg" style={{ marginBottom: 12 }}>
                  {['Desierto', 'Cañón', 'Montaña', 'Salar'].map((t) => (
                    <button key={t} type="button" className={djurumTerr === t ? 'on' : ''} onClick={() => setDjurumTerr(t)}>{t}</button>
                  ))}
                </div>
                {djurumRoll && (
                  <div className="panel mon-pick" style={{ marginBottom: 12 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0 }}>
                        {djurumRoll.terreno} → {djurumRoll.cat} (zona d8: {djurumRoll.zRoll} · encuentro d8: {djurumRoll.eRoll})
                      </h3>
                      <button type="button" className="btn ghost sm" onClick={() => setDjurumRoll(null)}>✕</button>
                    </div>
                    <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{djurumRoll.texto}</b></p>
                  </div>
                )}
                <div className="tablewrap">
                  <table>
                    <thead><tr><th style={{ width: 46 }}>d8</th><th>Caminante</th><th>Volador</th><th>Excavador</th><th>Gente</th></tr></thead>
                    <tbody>
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                        <tr key={idx}>
                          <td><b>{idx + 1}</b></td>
                          <td>{cs2Djurum.encuentros.caminante[idx]}</td>
                          <td>{cs2Djurum.encuentros.volador[idx]}</td>
                          <td>{cs2Djurum.encuentros.excavador[idx]}</td>
                          <td>{cs2Djurum.encuentros.gente[idx]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Generador de Combates de Foso <span className="tag cs2">CS2</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarCombateFoso}>⚔ Generar combate</button>
                </div>
                <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                  <label className="hint" style={{ margin: 0 }}>
                    NMG del grupo:{' '}
                    <select value={fosoNmg} onChange={(e) => setFosoNmg(+e.target.value)} style={{ width: 70 }}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                  <div className="seg">
                    <button type="button" className={fosoModo === 'individual' ? 'on' : ''} onClick={() => setFosoModo('individual')}>Individual</button>
                    <button type="button" className={fosoModo === 'grupo' ? 'on' : ''} onClick={() => setFosoModo('grupo')}>Grupo</button>
                  </div>
                </div>
                {fosoRoll && (
                  <div className="panel mon-pick">
                    <p style={{ margin: '0 0 6px' }}><b>Lugar (2d6={fosoRoll.rLug}):</b> {fosoRoll.lugar}</p>
                    <p style={{ margin: '0 0 6px' }}><b>Apuestas ({fosoRoll.apNiv}, NMG+1d6={fosoRoll.rApNiv}):</b> {fosoRoll.premio}</p>
                    <p style={{ margin: '0 0 6px' }}><b>Oponentes ({fosoModo}):</b> {fosoRoll.enc[1]}{fosoRoll.enc[2] !== '—' ? ` + ${fosoRoll.enc[2]}` : ''}{fosoRoll.enc[3] !== '—' ? ` · Complicación: ${fosoRoll.enc[3]}` : ''}</p>
                    <p style={{ margin: '0 0 6px' }}><b>Giro inesperado (2d6={fosoRoll.rGiro}):</b> {fosoRoll.giro}</p>
                    <p style={{ margin: 0 }}><b>Público (Arena de Thraxis):</b> {fosoRoll.publico}</p>
                  </div>
                )}
              </div>
            </>
          )}

          {supps.cs3 && (
            <>
              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Encuentros en Las Islas de Andrik <span className="tag cs3">CS3</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarAndrik}>🎲 Tirar encuentro (2×d8)</button>
                </div>
                <div className="seg" style={{ marginBottom: 12 }}>
                  {['Mar', 'Río', 'Montaña', 'Bosque'].map((t) => (
                    <button key={t} type="button" className={andrikTerr === t ? 'on' : ''} onClick={() => setAndrikTerr(t)}>{t}</button>
                  ))}
                </div>
                {andrikRoll && (
                  <div className="panel mon-pick" style={{ marginBottom: 12 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0 }}>
                        {andrikRoll.terreno} → {andrikRoll.cat} (zona d8: {andrikRoll.zRoll} · encuentro d8: {andrikRoll.eRoll})
                      </h3>
                      <button type="button" className="btn ghost sm" onClick={() => setAndrikRoll(null)}>✕</button>
                    </div>
                    <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{andrikRoll.texto}</b></p>
                  </div>
                )}
                <div className="tablewrap">
                  <table>
                    <thead><tr><th style={{ width: 46 }}>d8</th><th>Acuático</th><th>Volador</th><th>Caminante</th><th>Gente</th></tr></thead>
                    <tbody>
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                        <tr key={idx}>
                          <td><b>{idx + 1}</b></td>
                          <td>{cs3Andrik.encuentros.acuatico[idx]}</td>
                          <td>{cs3Andrik.encuentros.volador[idx]}</td>
                          <td>{cs3Andrik.encuentros.caminante[idx]}</td>
                          <td>{cs3Andrik.encuentros.gente[idx]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel" style={{ marginTop: 20 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                  <h2 style={{ margin: 0 }}>
                    Encuentros en el Mar Ártico (d100) <span className="tag cs3">CS3</span>
                  </h2>
                  <button type="button" className="btn sm" onClick={tirarMarArtico}>🌊 Tirar d100</button>
                </div>
                {articoRoll && (
                  <div className="panel mon-pick" style={{ marginBottom: 10 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0 }}>Mar Ártico (d100 = {articoRoll.roll})</h3>
                      <button type="button" className="btn ghost sm" onClick={() => setArticoRoll(null)}>✕</button>
                    </div>
                    <p style={{ margin: '8px 0 2px', fontSize: '1.05rem' }}><b>{articoRoll.fila?.texto}</b></p>
                  </div>
                )}
                <details className="spell">
                  <summary>Ver tabla completa del Mar Ártico (50 entradas · d100)</summary>
                  <div className="tablewrap">
                    <table>
                      <thead><tr><th style={{ width: 70 }}>d100</th><th>Encuentro</th></tr></thead>
                      <tbody>
                        {cs3MarArtico.map((r) => (
                          <tr key={r.rango} className={articoRoll && articoRoll.roll >= r.min && articoRoll.roll <= r.max ? 'hl' : ''}>
                            <td><b>{r.rango}</b></td>
                            <td>{r.texto}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'homebrew' && <HomebrewStudio />}
    </section>
  )
}
