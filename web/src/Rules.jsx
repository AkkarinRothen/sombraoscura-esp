import { useState } from 'react'
import { cs1Percances } from './cs1Data'
import { cs2CombatesFoso, cs2Djurum, cs2HeridasPersistentes, cs2Venenos } from './cs2Data'
import { cs3Andrik, cs3Juramentos, cs3PenitenciaVidente, cs3Refuerzos } from './cs3Data'
import { useSupplements } from './supplements'
import SupplementToggle from './SupplementToggle'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const d = (n) => 1 + Math.floor(Math.random() * n)

const INCIDENTES = {
  '1-2': [
    '¡Devastación! Tira dos veces y combina ambos efectos (repite los 1 siguientes).',
    '¡Explosión! Recibes 1d8 de daño.',
    '¡Refracción! Eres el objetivo de tu conjuro.',
    '¡Desliz! Apuntas a un aliado aleatorio con el conjuro.',
    '¡Lesión mental! No puedes volver a lanzar este conjuro durante una semana.',
    '¡Descorporización! Una pieza aleatoria de tu equipo desaparece para siempre.',
    '¡Conjuro gusano! Pierdes la capacidad de lanzar un conjuro aleatorio cada turno hasta superar una prueba de Constitución CD 12. Los recuperas tras un descanso.',
    '¡Fallo armónico! Pierdes la capacidad de lanzar un conjuro aleatorio hasta completar un descanso.',
    '¡Puf! Suprimes toda la luz cercana, incluyendo luz solar y mágica, durante 10 rondas.',
    '¡El horror! Gritas sin control durante 3 rondas en idioma primordial, llamando mucho la atención.',
    '¡Oleada de energía! Brillas con color púrpura intenso durante 10 rondas; los enemigos tienen ventaja al atacarte.',
    '¡Conducto inestable! Tienes desventaja al lanzar conjuros del mismo círculo durante 10 rondas.',
  ],
  '3-4': [
    '¡Devastación! Tira dos veces y combina ambos efectos (repite los 1 siguientes).',
    '¡Radio de explosión! Tú y todas las criaturas cercanas recibís 2d6 de daño.',
    '¡Refracción duplicada! Te apuntas a ti mismo y al aliado más cercano con dos copias idénticas del conjuro.',
    '¡Equivocaste el conjuro! Lanzas un conjuro aleatorio de tus conjuros conocidos a los mismos objetivos, incluso si normalmente es imposible.',
    '¡Zamarrajo etéreo! Dos piezas aleatorias de tu equipo desaparecen para siempre.',
    '¡Arcanomutagénesis! Supera una prueba de Constitución CD 12 o una estadística aleatoria bajará a 3 hasta completar un descanso.',
    '¡Bum! Abres un pozo de 9 m de profundidad contigo en el centro. Tú y las criaturas cercanas debéis superar Destreza CD 15 o caeréis en él.',
    '¡Petrificación! 1d4 de tus extremidades se petrifican durante las próximas 24 horas.',
    '¡Estupefacción! Pierdes la capacidad de lanzar todos los conjuros del mismo círculo hasta completar un descanso.',
    '¡No dejas de verlo! Supera Sabiduría CD 12 o caerás en un delirio de locura durante 1d20 minutos.',
    '¡Energías radiactivas! Provocas la hostilidad y los ataques de todos los enemigos que puedan verte durante 1d4 rondas.',
    '¡Canalización sin control! Tienes desventaja al lanzar conjuros del mismo círculo o inferior durante 10 rondas.',
  ],
  '5': [
    '¡Devastación! Tira dos veces y combina ambos efectos (repite los 1 siguientes).',
    '¡Extrusión piroclástica! Infliges 3d8 de daño a ti mismo y a todas las criaturas cercanas.',
    '¡Incisión astral! Una cuchilla de otro mundo corta tu mente: olvidas para siempre un conjuro aleatorio.',
    '¡El macabril! Invocas accidentalmente un macabril hostil a rango cerca durante 2d4 rondas.',
    '¡Aura de plasma oscuro! Los ataques contra ti infligen el doble de daño durante 1d6 minutos.',
    '¡Portal! Abres un portal a otro lugar o plano. Algo terrible lo atravesará en 1d4 rondas salvo que lo cierres con Inteligencia CD 18 en tu turno.',
    '¡Bucle arcano desbocado! El conjuro apunta a una criatura aleatoria visible. Cada turno siguiente debes superar la prueba de lanzamiento o volverá a lanzarse sobre otra criatura aleatoria.',
    '¡Obstrucción arcana! Pierdes la capacidad de lanzar todos los conjuros de un círculo aleatorio hasta completar un descanso.',
    '¡Me acecha tras el velo! Supera Sabiduría CD 15 o caerás en delirio de locura durante 1d4 horas.',
    '¡El equilibrio de Ord! Debes sacrificar permanentemente un objeto mágico o la habilidad de lanzar un conjuro de círculo 3º o superior que conozcas.',
    '¡Reacción en cadena! Tienes desventaja al lanzar todos los conjuros durante las próximas 10 rondas.',
    '¡Desgarro! Abres un agujero sin luz en el tejido del universo cerca de ti, que crece en cada ronda.',
  ],
}

const JUERGA_EVENTOS = [
  ['30 mo', 'Una noche digna de bebida y fiesta.', 0],
  ['100 mo', 'Un día y una noche llenos de juerga, juegos de azar y relatos de tus hazañas.', 1],
  ['300 mo', 'Dos días recorriendo docenas de tabernas para cantar, invitar a rondas y festejar.', 2],
  ['600 mo', 'Un periplo de tres días entre la mejor comida, bebida y juegos de azar.', 3],
  ['900 mo', 'Una borrachera difusa de una semana que deja secas varias tabernas.', 4],
  ['1200 mo', 'Una fiesta brutal de diez días que se apodera de un distrito o pueblo entero.', 5],
  ['1800 mo', 'Dos semanas legendarias de desenfreno que se apoderan de una ciudad entera.', 6],
]

const JUERGA_RES = [
  ['1', 'Te despiertas cansado en tu cama.', 'Ganas 2 PX'],
  ['2', 'Te prenden en el cepo 1d4 días y multa del 20% de tu riqueza por incendiar un edificio.', 'Ganas 2 PX'],
  ['3', 'Te despiertas en una cuneta con el 15% de tu riqueza total gastada.', 'Ganas 3 PX'],
  ['4', 'Recuerdas vagamente haber donado el 10% de tu riqueza a un sacerdote.', 'Ganas 3 PX y un aliado sacerdote'],
  ['5', 'Pierdes el 10% de tu riqueza por iniciar una pelea masiva en la taberna.', 'Ganas 3 PX y te prohíben volver a esa taberna'],
  ['6', 'El gremio de ladrones te estafó el 5% de tu riqueza total.', 'Ganas 4 PX'],
  ['7', 'Jaleaste a toda una taberna con una canción ofensiva sobre un noble odiado.', 'Ganas 4 PX y un bardo famoso de aliado'],
  ['8', 'Sobreviviste ileso a una exhibición de lanzamiento de cuchillos con los ojos vendados.', 'Ganas 4 PX y una ficha de suerte'],
  ['9', 'Por talento (50%) o astucia (50%), vences a un incursor rival en una prueba de habilidad.', 'Ganas 5 PX y un PNJ aliado o enemigo'],
  ['10', 'Un mago furioso te lanzó un conjuro mortal, pero lo reflejaste con tu jarra brillante.', 'Ganas 5 PX y una ficha de suerte'],
  ['11', 'Le hiciste una broma humillante a un comerciante corrupto.', 'Ganas 5 PX y un aliado en la Guardia de la Ciudad'],
  ['12', 'Derrotaste a un noble en un concurso de bebida de apuestas altas.', 'Ganas 5 PX y una deuda contraída por el noble'],
  ['13', 'Llevaste a cabo un robo imprudente dentro de la torre de un temido hechicero.', 'Ganas 6 PX y un objeto de 80–100 de tu tabla de tesoro'],
  ['14+', 'Despiertas en la fortaleza del gobernante local guardando una reliquia familiar. Se acercan pasos.', 'Ganas 6 PX y un objeto de 90–100 de tu tabla de tesoro si escapas'],
]

const CATS = [
  ['todas', 'Todas'],
  ['dados', 'Dados y CD'],
  ['incursion', 'Incursiones y Luz'],
  ['combate', 'Combate y Muerte'],
  ['magia', 'Magia e Incidentes'],
  ['descanso', 'Descanso y Sigilo'],
  ['viaje', 'Viaje y Juerga'],
]

export default function Rules() {
  const { supps } = useSupplements()
  const [cat, setCat] = useState('todas')
  const [q, setQ] = useState('')
  const [incTab, setIncTab] = useState('1-2')
  const [incRoll, setIncRoll] = useState(null)
  const [diabTab, setDiabTab] = useState('1-3')
  const [diabRoll, setDiabRoll] = useState(null)
  const [heridaRoll, setHeridaRoll] = useState(null)
  const [climaRoll, setClimaRoll] = useState(null)
  const [vientoMarRoll, setVientoMarRoll] = useState(null)
  const [refuerzoRoll, setRefuerzoRoll] = useState(null)
  const [jBonus, setJBonus] = useState(0)
  const [jRoll, setJRoll] = useState(null)

  const nq = norm(q)
  const show = (c, texto) => (cat === 'todas' || cat === c) && (!nq || norm(texto).includes(nq))

  const tirarIncidente = () => setIncRoll(d(12))
  const tirarJuerga = () => {
    const r = d(8)
    setJRoll({ r, total: r + jBonus })
  }

  return (
    <section className="lib rules">
      <div className="page-head-row">
        <h1 className="ctitle">Reglas de juego</h1>
        <SupplementToggle compact />
      </div>
      <p className="hint">Referencia rápida para la mesa basada en el manual «Sombraoscura 0.6b»{supps.cs1 ? ' + CS1' : ''}{supps.cs2 ? ' + CS2' : ''}{supps.cs3 ? ' + CS3' : ''}.</p>

      <div className="filters">
        <input type="search" placeholder="Buscar regla (ej. muerte, antorcha, moral, penitencia)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar reglas" />
      </div>
      <div className="seg rules-tabs">
        {CATS.map(([k, n]) => <button key={k} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{n}</button>)}
      </div>

      {show('dados', 'tirando dados ventaja desventaja cancelacion 20 natural 1 natural d6 decide fichas suerte clase dificultad cd facil normal dificil extrema pruebas enfrentadas caracteristicas') && (
        <div className="rule-block">
          <h2>Dados, pruebas y fichas de suerte</h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Ventaja y desventaja</h3>
              <p><b>Ventaja:</b> tira dos dados iguales y usa el <b>mejor</b> resultado.</p>
              <p><b>Desventaja:</b> tira dos dados iguales y usa el <b>peor</b> resultado.</p>
              <p><b>Cancelación:</b> ventaja y desventaja juntas se cancelan mutuamente.</p>
              <p><b>20 natural:</b> éxito máximo; un ataque impacta automáticamente y es crítico.</p>
              <p><b>1 natural:</b> fallo máximo; un ataque falla automáticamente y puede golpear a un aliado.</p>
              <p><b>El d6 decide:</b> para probabilidades aleatorias, <b>1–3</b> es mal resultado y <b>4–6</b> es buen resultado.</p>
            </div>
            <div className="panel">
              <h3>Clases de Dificultad (CD)</h3>
              <p>Solo se tira cuando hay consecuencia negativa al fallar, requiere habilidad y hay presión de tiempo.</p>
              <table>
                <thead><tr><th>Dificultad</th><th>CD</th><th>Ejemplo</th></tr></thead>
                <tbody>
                  <tr><td>Fácil</td><td><b>9</b></td><td>Saltar un hueco estrecho, pasar junto a un guardia distraído</td></tr>
                  <tr><td>Normal</td><td><b>12</b></td><td>Abrir una puerta de una patada, forzar un candado</td></tr>
                  <tr><td>Difícil</td><td><b>15</b></td><td>Nadar contra corriente, estabilizar a un moribundo</td></tr>
                  <tr><td>Extrema</td><td><b>18</b></td><td>Escalar superficie resbaladiza con una mano</td></tr>
                </tbody>
              </table>
              <p><b>Pruebas enfrentadas:</b> ambos tiran a la vez; gana el total más alto (repetir empates).</p>
            </div>
          </div>
          <div className="panel">
            <h3>Fichas de suerte</h3>
            <p>El MJ otorga fichas por gran interpretación, heroísmo o ideas brillantes (máximo <b>1 ficha por jugador</b> a la vez). Puedes canjearla para <b>repetir cualquier tirada</b> que hayas hecho (debes usar el nuevo resultado) o <b>regalársela a un compañero</b>.</p>
          </div>
        </div>
      )}

      {show('incursion', 'tiempo real turnos rondas antorcha luz oscuridad total incursiones rango melee cerca lejos escalar caida atravesar nadar reagruparse condiciones') && (
        <div className="rule-block">
          <h2>Tiempo, incursiones y luz</h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Tiempo real y luz</h3>
              <p><b>1 hora de juego = 1 hora real</b> (si no puedes medir tiempo real, 1 hora = 10 rondas).</p>
              <p>La mayoría de fuentes de luz (antorchas, aceite de linterna) duran <b>1 hora real</b>.</p>
              <p><b>Oscuridad total:</b> las criaturas no adaptadas tienen <b>desventaja</b> en tareas que requieran vista, y el entorno se vuelve <b>letal</b> (encuentro aleatorio cada ronda).</p>
              <p><b>Múltiples luces:</b> la nueva fuente comparte el contador actual, o se apagan las anteriores para iniciar uno nuevo.</p>
            </div>
            <div className="panel">
              <h3>Rangos y movimiento</h3>
              <ul>
                <li><b>Melee (M):</b> 1,5 metros.</li>
                <li><b>Cerca (C):</b> unos 9 metros (tu movimiento normal por turno).</li>
                <li><b>Lejos (L):</b> todo lo visible en la escena o encuentro.</li>
              </ul>
              <p><b>Turno:</b> 1 acción + 1 movimiento hasta <i>cerca</i> (o dos movimientos hasta <i>cerca</i> si no haces acción).</p>
              <p><b>Escalar:</b> FUE o DES a mitad de velocidad; caes si fallas por 5 o más.</p>
              <p><b>Caída:</b> 1d6 de daño por cada 3 metros.</p>
              <p><b>Nadar:</b> mitad de velocidad (FUE en aguas bravas). Prueba de CON por ronda sin respirar; si fallas, 1d6 de daño por ronda.</p>
            </div>
          </div>
        </div>
      )}

      {show('combate', 'combate sorpresa iniciativa acciones ataque cuerpo a distancia daño critico noquear terreno cobertura moral muerte contador estabilizar') && (
        <div className="rule-block">
          <h2>Combate y muerte</h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Iniciativa y ataques</h3>
              <p><b>Sorpresa:</b> quienes sorprenden actúan un turno completo antes de tirar iniciativa, y tienen <b>ventaja</b> contra objetivos sorprendidos.</p>
              <p><b>Iniciativa:</b> todos tiran prueba de <b>Destreza</b> (el MJ usa el mayor mod. DES de los monstruos). El más alto empieza y sigue en sentido horario.</p>
              <p><b>Ataque cuerpo a cuerpo:</b> 1d20 + mod. FUE (+ talentos) ≥ CA.</p>
              <p><b>Ataque a distancia:</b> 1d20 + mod. DES (+ talentos) ≥ CA.</p>
              <p><b>Crítico (20 natural):</b> duplica los dados de daño del arma (o un efecto numérico de un conjuro).</p>
              <p><b>Multitarea:</b> hablar, levantarse o beber una poción no suele consumir la acción.</p>
            </div>
            <div className="panel">
              <h3>Terreno, moral y muerte</h3>
              <p><b>Cobertura:</b> atacar a quien cubre al menos la mitad de su cuerpo tiene <b>desventaja</b>.</p>
              <p><b>Moral:</b> al reducirse a la mitad de efectivos (o mitad de PG si está solo), los enemigos huyen si fallan <b>Sabiduría CD 15</b>.</p>
              <p><b>0 PG (Moribundo):</b> caes inconsciente. Tiras <b>1d4 + mod. CON</b> (mín. 1): morirás en ese número de rondas salvo curación o estabilización.</p>
              <p>En cada turno posterior tiras 1d20: con <b>20 natural</b> te levantas con 1 PG.</p>
              <p><b>Estabilizar:</b> aliado a rango melee supera <b>Inteligencia CD 15</b> (dejas de morir, pero sigues inconsciente).</p>
            </div>
          </div>
        </div>
      )}

      {show('magia', 'magia lanzamiento conjuros concentracion critico fallo incidente arcano percance diabolico bruja penitencia sacerdote mago pergaminos varitas') && (
        <div className="rule-block">
          <h2>Magia e incidentes arcanos</h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Lanzamiento y concentración</h3>
              <p>Requiere 1 acción. Prueba: <b>1d20 + INT</b> (mago), <b>1d20 + SAB</b> (sacerdote{supps.cs3 ? ' / vidente' : ''}){supps.cs1 ? ' o 1d20 + CAR (bruja / Caballero de San Ydris)' : ''} contra <b>CD 10 + círculo</b>.</p>
              <p><b>Fallo:</b> el conjuro no surte efecto y no puedes volver a lanzarlo hasta completar un descanso.</p>
              <p><b>Concentración:</b> solo un conjuro de concentración a la vez. Al inicio de tu turno (o al recibir daño/distracción) repite la prueba de lanzamiento; si fallas, termina pero no pierdes el conjuro (salvo 1 natural).</p>
              <p><b>Pergaminos:</b> se consumen tras el intento. <b>Varitas:</b> en fallo dejan de funcionar hasta descansar; en 1 natural se rompen para siempre.</p>
            </div>
            <div className="panel">
              <h3>Fallo crítico (1 natural) y penitencia</h3>
              <p><b>Mago:</b> pierde el conjuro hasta descansar y tira <b>1d12</b> en la tabla de Incidentes arcanos del círculo correspondiente.</p>
              <p><b>Sacerdote:</b> su deidad revoca el conjuro hasta cumplir una <b>penitencia</b> (misión, expiación o sacrificio) y descansar.</p>
              <table>
                <thead><tr><th>Círculo</th><th>1º</th><th>2º</th><th>3º</th><th>4º</th><th>5º</th></tr></thead>
                <tbody><tr><td>Coste penitencia</td><td>5 mo</td><td>20 mo</td><td>40 mo</td><td>90 mo</td><td>150 mo</td></tr></tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h3>Tabla de Incidentes Arcanos (d12)</h3>
            <div className="row" style={{ marginBottom: 10 }}>
              <div className="seg">
                {[['1-2', 'Círculos 1º–2º'], ['3-4', 'Círculos 3º–4º'], ['5', 'Círculo 5º']].map(([k, n]) => (
                  <button key={k} className={incTab === k ? 'on' : ''} onClick={() => { setIncTab(k); setIncRoll(null) }}>{n}</button>
                ))}
              </div>
              <button className="btn" onClick={tirarIncidente}>🎲 Tirar d12</button>
              {incRoll && <span className="hint">Resultado: <b>{incRoll}</b></span>}
            </div>
            <div className="tablewrap">
              <table>
                <thead><tr><th>d12</th><th>Efecto</th></tr></thead>
                <tbody>
                  {INCIDENTES[incTab].map((txt, i) => (
                    <tr key={i} className={incRoll === i + 1 ? 'hl' : ''}><td><b>{i + 1}</b></td><td>{txt}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {supps.cs1 && (
            <div className="panel" style={{ marginTop: 14 }}>
              <h3>
                Tabla de Percances Diabólicos — Bruja y Caballero de San Ydris (d12){' '}
                <span className="tag cs1">CS1</span>
              </h3>
              <div className="row" style={{ marginBottom: 10 }}>
                <div className="seg">
                  {[['1-3', 'Círculos 1º–3º'], ['4-5', 'Círculos 4º–5º']].map(([k, n]) => (
                    <button key={k} className={diabTab === k ? 'on' : ''} onClick={() => { setDiabTab(k); setDiabRoll(null) }}>{n}</button>
                  ))}
                </div>
                <button className="btn" onClick={() => setDiabRoll(d(12))}>🎲 Tirar d12</button>
                {diabRoll && <span className="hint">Resultado: <b>{diabRoll}</b></span>}
              </div>
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 60 }}>d12</th><th>Efecto</th></tr></thead>
                  <tbody>
                    {cs1Percances[diabTab].map(([n, txt]) => (
                      <tr key={n} className={diabRoll === Number(n) ? 'hl' : ''}><td><b>{n}</b></td><td>{txt}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {supps.cs3 && (
            <div className="panel" style={{ marginTop: 14 }}>
              <h3>
                Penitencia del Vidente (1 natural) <span className="tag cs3">CS3</span>
              </h3>
              <p className="hint" style={{ marginTop: 0 }}>
                Si un Vidente saca un 1 natural al lanzar un conjuro, no puede volver a lanzarlo hasta cumplir el sacrificio correspondiente:
              </p>
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 70 }}>Círculo</th><th>Sacrificio requerido</th></tr></thead>
                  <tbody>
                    {cs3PenitenciaVidente.map(([r, txt]) => <tr key={r}><td><b>{r}</b></td><td>{txt}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {show('descanso', 'descanso racion dormir 8 horas interrupcion fogata antorchas sigilo esconderse escabullirse detectar sorpresa') && (
        <div className="rule-block">
          <h2>Descanso y sigilo</h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Descanso y fogata</h3>
              <p>Consume <b>1 ración</b> y duerme <b>8 horas</b> (hacer guardia no lo interrumpe). Recuperas todos los PG, daño temporal a características y conjuros/usos.</p>
              <p><b>Interrupción abrupta (combate):</b> prueba de <b>Constitución CD 12</b>; si fallas, gastas la ración sin obtener beneficios.</p>
              <p><b>Fogata:</b> combina <b>3 antorchas</b> para crear una fogata fija que dura 8 horas e ilumina hasta <i>cerca</i>.</p>
              <p><b>Encuentros al descansar:</b> Inseguro cada 3 h · Arriesgado cada 2 h · Letal cada hora.</p>
            </div>
            <div className="panel">
              <h3>Sigilo y sorpresa</h3>
              <p><b>Esconderse/Escabullirse:</b> prueba de <b>Destreza</b>. Imposible esconderse si otra criatura te tiene a la vista.</p>
              <p><b>Detectar:</b> mirar en el lugar correcto revela automáticamente; si no, prueba activa de <b>Sabiduría</b>.</p>
              <p><b>Sorpresa:</b> atacar desde ocultación da ventaja y revela tu posición automáticamente.</p>
            </div>
          </div>
        </div>
      )}

      {show('viaje', 'viaje hexagonos caminando cabalgando navegando orientacion comida agua tiempo muerto aprendizaje juerga px magos ladrones') && (
        <div className="rule-block">
          <h2>Viaje y tiempo muerto</h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Viaje por hexágonos (10 km)</h3>
              <table>
                <thead><tr><th>Modo</th><th>Hex/día</th></tr></thead>
                <tbody>
                  <tr><td>Caminando</td><td>2</td></tr>
                  <tr><td>Cabalgando</td><td>4</td></tr>
                  <tr><td>Navegando</td><td>8</td></tr>
                  <tr><td>Terreno difícil / arduo</td><td>½ normal / 1</td></tr>
                </tbody>
              </table>
              <p><b>Orientación:</b> en territorio desconocido el guía tira INT al salir de un hexágono; si falla, va a uno adyacente al azar.</p>
              <p><b>Comida y agua:</b> máx. 3 días sin agua y 3 semanas sin comida; luego 1d8 de daño diario incurable hasta comer/beber.</p>
              <p><b>Aprendizaje (tiempo muerto):</b> busca instructor y supera <b>Inteligencia CD 18</b> (−1 a la CD en cada intento posterior).</p>
            </div>
            <div className="panel">
              <h3>Juerga (convertir oro en PX)</h3>
              <p>Cada participante paga el coste del evento y tira <b>1d8 + bonificación</b>:</p>
              <table>
                <thead><tr><th>Coste</th><th>Bonif.</th><th>Evento</th></tr></thead>
                <tbody>
                  {JUERGA_EVENTOS.map(([c, ev, b]) => (
                    <tr key={c}><td>{c}</td><td><b>+{b}</b></td><td>{ev}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h3>Resultados de la Juerga (1d8 + bonif.)</h3>
            <div className="row" style={{ marginBottom: 10 }}>
              <label>Bonificación del evento:
                <select value={jBonus} onChange={(e) => setJBonus(+e.target.value)} style={{ marginLeft: 8 }}>
                  {JUERGA_EVENTOS.map(([c, , b]) => <option key={b} value={b}>+{b} ({c})</option>)}
                </select>
              </label>
              <button className="btn" onClick={tirarJuerga}>🎲 Tirar juerga</button>
              {jRoll && <span className="hint">1d8 ({jRoll.r}) + {jBonus} = <b>{jRoll.total}</b></span>}
            </div>
            <div className="tablewrap">
              <table>
                <thead><tr><th>Total</th><th>Resultado</th><th>Beneficio</th></tr></thead>
                <tbody>
                  {JUERGA_RES.map(([n, res, ben], i) => {
                    const hit = jRoll && (i === JUERGA_RES.length - 1 ? jRoll.total >= 14 : jRoll.total === i + 1)
                    return <tr key={n} className={hit ? 'hl' : ''}><td><b>{n}</b></td><td>{res}</td><td>{ben}</td></tr>
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {supps.cs2 && show('combate', 'heridas persistentes venenos cs2 lesiones raiz aminiita yerba azul polvo somnoliento eter matarreyes nuzule verdad leng') && (
        <div className="rule-block">
          <h2>Heridas persistentes y venenos <span className="tag cs2">CS2</span></h2>
          <div className="panel" style={{ marginBottom: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>Tabla de Heridas Persistentes (d20) <span className="tag cs2">CS2</span></h3>
              <button type="button" className="btn sm" onClick={() => setHeridaRoll(d(20))}>🎲 Tirar d20</button>
            </div>
            <p className="hint" style={{ marginTop: 0 }}>
              Si un PJ sobrevive tras caer a 0 PG por una lesión grave, debe superar <b>CON CD 12</b> o tirar en esta tabla para sufrir un efecto inmediato.
            </p>
            {heridaRoll && (
              <p className="hint" style={{ marginTop: 0 }}>
                Resultado d20: <b>{heridaRoll}</b> — {cs2HeridasPersistentes[heridaRoll - 1][1]}
              </p>
            )}
            <div className="tablewrap">
              <table>
                <thead><tr><th style={{ width: 60 }}>d20</th><th>Efecto inmediato</th></tr></thead>
                <tbody>
                  {cs2HeridasPersistentes.map(([n, txt]) => (
                    <tr key={n} className={heridaRoll === Number(n) ? 'hl' : ''}><td><b>{n}</b></td><td>{txt}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h3>Venenos (d8) <span className="tag cs2">CS2</span></h3>
            <p className="hint" style={{ marginTop: 0 }}>
              Usar un veneno requiere superar <b>DES CD 12</b> o te envenenas por error (los entrenados solo con 1 natural). Solo afecta a criaturas vivas de <b>NV 10 o inferior</b>.
            </p>
            <div className="tablewrap">
              <table>
                <thead><tr><th style={{ width: 50 }}>d8</th><th>Veneno</th><th>Rareza</th><th>Uso</th><th>Efecto</th></tr></thead>
                <tbody>
                  {cs2Venenos.map((v) => (
                    <tr key={v.d8}><td><b>{v.d8}</b></td><td><b>{v.nombre}</b></td><td>{v.rareza}</td><td>{v.uso}</td><td>{v.efecto}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {supps.cs2 && show('viaje', 'combates de foso arena thraxis tiempo muerto apuestas lugar giro inesperado monturas viajar por las arenas djurum desierto temperatura viento tormenta calor abrasador cs2') && (
        <div className="rule-block">
          <h2>Arenas Rojas: Combates de foso, monturas y El Djurum <span className="tag cs2">CS2</span></h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Combates de Foso (Tiempo muerto)</h3>
              <p>Durante el tiempo de inactividad, los PJ pueden combatir en arenas por tesoros, PX y fama. Se tira <b>Lugar (2d6)</b>, <b>Apuestas (NMG + 1d6)</b> y <b>Giro Inesperado (2d6)</b>.</p>
              <p><b>Peligro Bajo:</b> hasta mitad de PG o inconsciencia. <b>Medio:</b> inconsciencia o rara vez muerte. <b>Alto/Épico:</b> luchar a muerte es habitual.</p>
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 70 }}>2d6</th><th>Lugar</th></tr></thead>
                  <tbody>
                    {cs2CombatesFoso.lugar.map(([r, l]) => <tr key={r}><td><b>{r}</b></td><td>{l}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="panel">
              <h3>Monturas en viaje y combate</h3>
              <p><b>Ranuras de equipo:</b> igual a FUE o CON de la montura (la mayor). Llevar jinete ocupa la mitad.</p>
              <p><b>Combate:</b> usas la velocidad de tu montura; puede moverse mientras tú actúas, o realizar un ataque en su lugar. <b>Forzar montura:</b> doble velocidad por un día (consume 1 ración extra y requiere descanso).</p>
              <p><b>Permanecer montado:</b> tras daño o embestida, DES o FUE CD 10. <b>Espantarse:</b> monturas asustadizas hacen moral (SAB CD 12) al sufrir daño o terror.</p>
              <p><b>Comida y agua:</b> 1 ración y 1 odre/día (el doble en calor). Los camellos aguantan hasta <b>5 días</b> sin agua.</p>
            </div>
          </div>

          <div className="panel" style={{ marginTop: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>Viajar por las Arenas (El Djurum) <span className="tag cs2">CS2</span></h3>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  const t = d(6) + d(6)
                  const v = d(6) + d(6)
                  const matchRange = (rows, val) => rows.find(([rg]) => { const [a, b] = rg.split('-').map(Number); return val >= a && val <= (b ?? a) })
                  setClimaRoll({ t, v, temp: matchRange(cs2Djurum.temperatura, t), viento: matchRange(cs2Djurum.viento, v) })
                }}
              >
                🎲 Tirar clima del desierto (2×2d6)
              </button>
            </div>
            <p>Tira cada día <b>Temperatura (2d6)</b> y <b>Viento (2d6)</b>. Viajar de día es <i>inseguro</i> (encuentro cada 3 h); de noche es <i>arriesgado</i> (cada 2 h, visibilidad cercana).</p>
            <p><b>Calor:</b> consume 1 ración extra al día. <b>Abrasador:</b> 1d6 de daño por hora. <b>Huracanado:</b> mitad de velocidad y navegación +1 paso más difícil. <b>Tormenta de arena:</b> dura 1d4 días, viajar imposible, sin visibilidad.</p>
            {climaRoll && (
              <p className="hint" style={{ marginTop: 6 }}>
                <b>Temp (2d6={climaRoll.t}):</b> Día <b>{climaRoll.temp[1]}</b> / Noche <b>{climaRoll.temp[2]}</b> · <b>Viento (2d6={climaRoll.v}):</b> Día <b>{climaRoll.viento[1]}</b> / Noche <b>{climaRoll.viento[2]}</b>
              </p>
            )}
            <div className="rule-grid" style={{ marginTop: 10 }}>
              <div className="tablewrap">
                <table>
                  <thead><tr><th>2d6</th><th>Temp. Día</th><th>Temp. Noche</th></tr></thead>
                  <tbody>
                    {cs2Djurum.temperatura.map(([r, dia, noche]) => (
                      <tr key={r} className={climaRoll?.temp?.[0] === r ? 'hl' : ''}><td><b>{r}</b></td><td>{dia}</td><td>{noche}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tablewrap">
                <table>
                  <thead><tr><th>2d6</th><th>Viento Día</th><th>Viento Noche</th></tr></thead>
                  <tbody>
                    {cs2Djurum.viento.map(([r, dia, noche]) => (
                      <tr key={r} className={climaRoll?.viento?.[0] === r ? 'hl' : ''}><td><b>{r}</b></td><td>{dia}</td><td>{noche}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
      {supps.cs3 && show('viaje', 'sol de medianoche juramentos estaciones larga oscuridad viajes maritimos viento tempestad embarcaciones drakkar refuerzos nivel 0 gauntlet cs3 andrik') && (
        <div className="rule-block">
          <h2>Sol de Medianoche: Juramentos, Viajes Marítimos y ¡Refuerzos! <span className="tag cs3">CS3</span></h2>
          <div className="rule-grid">
            <div className="panel">
              <h3>Juramentos ante los Dioses Antiguos</h3>
              <p>Se pronuncian en voz alta ante un vidente o un igual (<b>1 vez por nivel</b>). Cumplirlo antes de subir de nivel otorga recompensa permanente; fracasar desata la cólera divina.</p>
              <div className="tablewrap">
                <table>
                  <thead><tr><th>Calidad</th><th>Cumplimiento</th><th>Fracaso</th></tr></thead>
                  <tbody>
                    {cs3Juramentos.map(([cal, , ok, fail]) => (
                      <tr key={cal}><td><b>{cal}</b></td><td>{ok}</td><td>{fail}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="panel">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>Estaciones y Viajes Marítimos</h3>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => {
                    const v = d(6) + d(6)
                    const row = cs3Andrik.viento.find(([rg]) => { const [a, b] = rg.split('-').map(Number); return v >= a && v <= (b ?? a) })
                    setVientoMarRoll({ v, row })
                  }}
                >
                  🎲 Viento (2d6)
                </button>
              </div>
              <p><b>Sol de Medianoche (Prim./Ver.):</b> claridad constante 24 h. <b>Cosecha (Otoño):</b> día y noche normales. <b>Larga Oscuridad (Invierno):</b> noche perpetua.</p>
              <p><b>Alta mar:</b> encuentro cada 3 h. <b>Impetuoso:</b> mitad de velocidad. <b>Racheado:</b> +1 hex/día. <b>Calma:</b> barcos sin remos 1 hex/día. <b>Tempestad (1d4 días):</b> 1:6 de zozobrar y arrastrado 1d4 hex/día.</p>
              {vientoMarRoll && (
                <p className="hint" style={{ marginTop: 4 }}>
                  Viento (2d6={vientoMarRoll.v}): Día <b>{vientoMarRoll.row[1]}</b> / Noche <b>{vientoMarRoll.row[2]}</b>
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead><tr><th>2d6</th><th>Día</th><th>Noche</th></tr></thead>
                  <tbody>
                    {cs3Andrik.viento.map(([r, dia, noche]) => (
                      <tr key={r} className={vientoMarRoll?.row?.[0] === r ? 'hl' : ''}><td><b>{r}</b></td><td>{dia}</td><td>{noche}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="panel" style={{ marginTop: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>¡Refuerzos! — Desafío Nivel 0 (d20) <span className="tag cs3">CS3</span></h3>
              <button type="button" className="btn sm" onClick={() => setRefuerzoRoll(d(20))}>🎲 Tirar d20</button>
            </div>
            <p className="hint" style={{ marginTop: 0 }}>
              Cuando muere tu campesino de Nivel 0 en un Desafío (Gauntlet), tira 1d20 para ver cómo aparece tu siguiente personaje.
            </p>
            {refuerzoRoll && (
              <p className="hint" style={{ marginTop: 0 }}>
                Resultado d20: <b>{refuerzoRoll}</b> — {cs3Refuerzos[refuerzoRoll - 1]}
              </p>
            )}
            <details className="spell">
              <summary>Ver tabla completa de ¡Refuerzos! (d20)</summary>
              <div className="tablewrap">
                <table>
                  <thead><tr><th style={{ width: 54 }}>d20</th><th>Tu nuevo personaje de nivel 0…</th></tr></thead>
                  <tbody>
                    {cs3Refuerzos.map((txt, idx) => (
                      <tr key={idx + 1} className={refuerzoRoll === idx + 1 ? 'hl' : ''}><td><b>{idx + 1}</b></td><td>{txt}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </div>
      )}
    </section>
  )
}
