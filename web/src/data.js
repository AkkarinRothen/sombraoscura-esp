// Contenido tomado del manual "Sombraoscura 0.6b" (págs. 15-25 del libro)
const base = import.meta.env.BASE_URL;
const img = (n) => `${base}img/${n}`;

export const clases = [
  {
    id: 'guerrero',
    nombre: 'Guerrero',
    imagen: img('guerrero.webp'),
    resumen:
      'Soldados con armaduras abolladas y empapadas de sangre, duelistas acrobáticos lanzando rápidas estocadas o arqueros de afilada puntería, tallan sus leyendas con acero y coraje.',
    stats: [
      ['Armas', 'Todas las armas'],
      ['Armadura', 'Todas las armaduras y escudos'],
      ['Puntos de golpe', '1d8 por nivel'],
    ],
    habilidades: [
      ['Porteador', 'Si es positivo, suma tu modificador de Constitución al total de tus espacios de equipo.'],
      ['Maestría en armas', 'Elige un tipo de arma, como espadas largas. Obtienes +1 al ataque y al daño con ese tipo de arma. Además, añade la mitad de tu nivel a estas tiradas (redondeando hacia abajo).'],
      ['Audacia', 'Elige Fuerza o Destreza. Tienes ventaja en las pruebas de ese tipo para superar una oposición física, como abrir de una patada una puerta atascada (Fuerza) o liberarte de unas cadenas oxidadas (Destreza).'],
    ],
    talentos: [
      ['2', 'Ganas Maestría en armas con un tipo de arma adicional'],
      ['3-6', '+1 a ataques cuerpo a cuerpo y a distancia'],
      ['7-9', '+2 a la característica Fuerza, Destreza o Constitución'],
      ['10-11', 'Elige un tipo de armadura. Tienes +1 CA con ese tipo.'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    pagina: 18,
  },
  {
    id: 'ladron',
    nombre: 'Ladrón',
    imagen: img('ladron.webp'),
    resumen:
      'Asesinos en los tejados, estafadores sonrientes o ladrones encapuchados capaces de arrancar una gema de las garras de un demonio dormido y venderla por el doble de su valor.',
    stats: [
      ['Armas', 'Arco corto, ballesta, daga, espada corta, garrote'],
      ['Armadura', 'Gambesón, cota de malla de mithral'],
      ['Puntos de golpe', '1d4 por nivel'],
    ],
    habilidades: [
      ['Ataque furtivo', 'Si golpeas a una criatura desprevenida con tu ataque, infliges un dado de daño de arma adicional. Además, añades tantos dados de daño de arma como la mitad de tu nivel (redondeado hacia abajo).'],
      ['Latrocinio', 'Eres experto en habilidades de robo y llevas ocultas las herramientas necesarias (no ocupan espacios de equipo). Estás entrenado y tienes ventaja en: escalar; escabullirse y esconderse; disfrazarse; encontrar y desactivar trampas; tareas de destreza manual como robar carteras y abrir cerraduras.'],
    ],
    talentos: [
      ['2', 'Ganas ventaja en las tiradas de iniciativa (repite si hay empate)'],
      ['3-5', 'Tu ataque furtivo tira +1 dado de daño de arma'],
      ['6-9', '+2 a la característica Fuerza, Destreza o Carisma'],
      ['10-11', '+1 a ataques cuerpo a cuerpo y a distancia'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    pagina: 20,
  },
  {
    id: 'mago',
    nombre: 'Mago',
    imagen: img('mago.webp'),
    resumen:
      'Adeptos con runas tatuadas, eruditos enfrascados entre estanterías de libros y videntes que conjuran llamas, osando manipular las crípticas fuerzas de la magia.',
    stats: [
      ['Armas', 'Daga, bastón'],
      ['Armadura', 'Ninguna'],
      ['Puntos de golpe', '1d4 por nivel'],
    ],
    habilidades: [
      ['Idiomas', 'Conoces dos idiomas populares adicionales y dos idiomas raros.'],
      ['Aprendizaje de conjuros', 'Puedes aprender permanentemente un conjuro de un pergamino si lo estudias durante un día y tienes éxito en una prueba de Inteligencia CD 15. Tanto si tienes éxito como si fallas, el pergamino se consume. Los conjuros que aprendes así no cuentan para tu límite de conjuros conocidos.'],
      ['Lanzamiento de conjuros', 'Puedes lanzar cualquier conjuro que conozcas. A nivel 1, conoces tres conjuros del círculo 1º a tu elección en la lista de conjuros de mago. Cada vez que subes de nivel, eliges nuevos conjuros según la tabla de conjuros de mago conocidos.'],
    ],
    talentos: [
      ['2', 'Creas un objeto mágico aleatorio del tipo que elijas'],
      ['3-7', '+2 a la característica Inteligencia o +2 a lanzamiento de conjuros'],
      ['8-9', 'Ganas ventaja al lanzar un conjuro conocido que elijas'],
      ['10-11', 'Aprendes un conjuro de mago de cualquier círculo conocido'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    conjuros: {
      titulo: 'Conjuros de mago conocidos',
      filas: [
        [1, 3, '-', '-', '-', '-'], [2, 4, '-', '-', '-', '-'], [3, 4, 1, '-', '-', '-'],
        [4, 4, 2, '-', '-', '-'], [5, 4, 2, 1, '-', '-'], [6, 4, 3, 2, '-', '-'],
        [7, 4, 3, 2, 1, '-'], [8, 4, 4, 2, 2, '-'], [9, 4, 4, 3, 2, 1], [10, 4, 4, 4, 2, 2],
      ],
    },
    pagina: 22,
  },
  {
    id: 'sacerdote',
    nombre: 'Sacerdote',
    imagen: img('sacerdote.webp'),
    resumen:
      'Sacerdotes cruzados, chamanes proféticos o puros fanáticos de la fe que ejercen el poder de sus dioses para purificar a los impíos. Son el vínculo terrenal con los seres divinos y actúan como sus soldados y protectores.',
    stats: [
      ['Armas', 'Ballesta, bastón, daga, espada larga, garrote, martillo de guerra, maza'],
      ['Armadura', 'Todas las armaduras y escudos'],
      ['Puntos de golpe', '1d6 por nivel'],
    ],
    habilidades: [
      ['Idiomas', 'Sabes celestial, infernal o primordial.'],
      ['Expulsar no-muertos', 'Conoces el conjuro Expulsar no-muertos. No cuenta para tu total de conjuros conocidos.'],
      ['Deidad', 'Elige un dios al que servir que coincida con tu alineamiento. Portas un símbolo sagrado de tu dios (no ocupa espacios de equipo).'],
      ['Lanzamiento de conjuros', 'Puedes lanzar cualquier conjuro que conozcas. A nivel 1 conoces dos conjuros del círculo 1º a tu elección en la lista de conjuros de sacerdote. Cada vez que subes de nivel, eliges nuevos conjuros según la tabla de conjuros de sacerdote conocidos.'],
    ],
    talentos: [
      ['2', 'Ganas ventaja al lanzar un conjuro conocido que elijas'],
      ['3-6', '+1 en ataque cuerpo a cuerpo o a distancia'],
      ['7-9', '+1 en pruebas de lanzamiento de conjuros'],
      ['10-11', '+2 a la característica Fuerza o Sabiduría'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    conjuros: {
      titulo: 'Conjuros de sacerdote conocidos',
      filas: [
        [1, 2, '-', '-', '-', '-'], [2, 3, '-', '-', '-', '-'], [3, 3, 1, '-', '-', '-'],
        [4, 3, 2, '-', '-', '-'], [5, 3, 2, 1, '-', '-'], [6, 3, 2, 2, '-', '-'],
        [7, 3, 3, 2, 1, '-'], [8, 3, 3, 2, 2, '-'], [9, 3, 3, 2, 2, 1], [10, 3, 3, 3, 2, 2],
      ],
    },
    pagina: 24,
  },
];

export const linajes = [
  {
    id: 'enano', nombre: 'Enano', imagen: img('enano.webp'),
    resumen: 'Gente valiente y recia, tan resistentes como los reinos de piedra que forjan en las montañas.',
    idiomas: 'Común y enano.',
    rasgo: ['Robusto', 'Empieza con +2 PG. Tira puntos de golpe por nivel con ventaja.'],
  },
  {
    id: 'elfo', nombre: 'Elfo', imagen: img('elfo.webp'),
    resumen: 'Un pueblo etéreo y grácil que venera el conocimiento y la belleza. De ojos agudos y muy longevos.',
    idiomas: 'Común, élfico y silvano.',
    rasgo: ['Agudeza', 'Obtienes un bonificador de +1 a las tiradas de ataque con armas a distancia o un bonificador de +1 a las pruebas de lanzamiento de conjuros.'],
  },
  {
    id: 'goblin', nombre: 'Goblin', imagen: img('goblin.webp'),
    resumen: 'Seres verdosos e inteligentes que prosperan en lugares oscuros y estrechos. Tan feroces como pequeños.',
    idiomas: 'Común y goblin.',
    rasgo: ['Sentidos agudizados', 'Es imposible sorprenderte.'],
  },
  {
    id: 'humano', nombre: 'Humano', imagen: img('humano.webp'),
    resumen: 'Los humanos son audaces, adaptables y diversos. Aprenden con rapidez y logran hazañas extraordinarias.',
    idiomas: 'Común y otro idioma popular adicional.',
    rasgo: ['Ambicioso', 'Obtienes una tirada de talento adicional en el nivel 1.'],
  },
  {
    id: 'mediano', nombre: 'Mediano', imagen: img('mediano.webp'),
    resumen: 'Pequeños y alegres campesinos de aires juguetones y traviesos. Disfrutan de los placeres sencillos de la vida.',
    idiomas: 'Común.',
    rasgo: ['Sigiloso', 'Una vez al día, puedes volverte invisible durante 3 rondas.'],
  },
  {
    id: 'semiorco', nombre: 'Semiorco', imagen: img('semiorco.webp'),
    resumen: 'Guerreros imponentes y colmilludos, tan audaces como los humanos y tan implacables como los orcos.',
    idiomas: 'Común y orco.',
    rasgo: ['Poderoso', 'Tienes una bonificación de +1 a las tiradas de ataque y daño con armas cuerpo a cuerpo.'],
  },
];

// ---------- Datos para el creador de personajes ----------
export const trasfondos = [
  ['Huérfano','Creciste en las duras calles de una gran ciudad.'],
  ['Buscado','Han puesto precio a tu cabeza, pero tienes aliados.'],
  ['Cultista iniciado','Conoces secretos y rituales blasfemos.'],
  ['Gremio de ladrones','Tienes conexiones, contactos y deudas.'],
  ['Desterrado','Tu pueblo te expulsó por presuntos crímenes.'],
  ['Adoptado','Un extraño personaje te rescató y te crió.'],
  ['Aprendiz de mago','Tienes un don para la magia.'],
  ['Joyero','Puedes tasar y evaluar autenticidad de objetos valiosos.'],
  ['Herbolario','Conoces plantas, medicinas y venenos.'],
  ['Bárbaro','Abandonaste a la horda, pero ella no te abandonó a ti.'],
  ['Mercenario','Luchaste contra amigos y enemigos por dinero.'],
  ['Marinero','Pirata, corsario o comerciante: los mares son tuyos.'],
  ['Acólito','Estás bien entrenado en ritos y doctrinas religiosas.'],
  ['Soldado','Serviste como militar en un ejército organizado.'],
  ['Guardabosques','Los bosques y la naturaleza son tu hogar.'],
  ['Explorador','Sobreviviste gracias al sigilo y la observación.'],
  ['Juglar','Has viajado lejos con tu encanto y talento.'],
  ['Erudito','Sabes mucho sobre historia y tradición antiguas.'],
  ['Noble','Un nombre famoso te ha abierto muchas puertas.'],
  ['Cirujano','Conoces anatomía, cirugía y primeros auxilios.'],
].map(([nombre, detalle]) => ({ nombre, detalle }))

export const alineamientos = [
  ['Legal', 'Justicia, orden y virtud: «el bien común ante todo».'],
  ['Neutral', 'Equilibrio entre Ley y Caos: «la naturaleza sigue su curso».'],
  ['Caótico', 'Libre albedrío, ambición e individualismo: «la supervivencia del más fuerte».'],
].map(([nombre, detalle]) => ({ nombre, detalle }))

export const deidades = [
  { nombre: 'Santa Terragnis', al: 'Legal', detalle: 'Patrona de la mayoría de humanos legales. Encarnación de la rectitud y la justicia.' },
  { nombre: 'Madeera, el Pacto', al: 'Legal', detalle: 'Primera manifestación de la Ley. Lleva escrito en su piel el Pacto.' },
  { nombre: 'Gede', al: 'Neutral', detalle: 'Diosa de las fiestas, la alegría y la naturaleza. Adorada por elfos y medianos.' },
  { nombre: 'Ord', al: 'Neutral', detalle: 'El Inquebrantable. Dios de la magia, el conocimiento, los secretos y el equilibrio.' },
  { nombre: 'Memnon', al: 'Caótico', detalle: 'Primera manifestación del Caos. Gemelo de Madeera.' },
  { nombre: 'Ramlaat', al: 'Caótico', detalle: 'El saqueador, el Bárbaro, la Horda. Adorado por muchos orcos.' },
  { nombre: 'Shune la Vil', al: 'Caótico', detalle: 'Susurra secretos arcanos a hechiceros y brujas.' },
]

export const idiomasPopulares = ['Común','Élfico','Enano','Gigante','Goblin','Marinio','Orco','Reptiliano','Silvano','Thaniano']
export const idiomasRaros = ['Celestial','Infernal','Dracónido','Primordial']

export const idiomasBase = { enano: ['Común','Enano'], elfo: ['Común','Élfico','Silvano'], goblin: ['Común','Goblin'], humano: ['Común'], mediano: ['Común'], semiorco: ['Común','Orco'] }

export const nombres = {
  elfo: ['Eliara','Ryarn','Sariel','Tirolas','Galira','Varos','Daeniel','Axidor','Hiralia','Cyrwin','Lothiel','Zaphiel','Nayra','Ithior','Amriel','Elyon','Jirwyn','Natinel','Fiora','Ruhiel'],
  enano: ['Hilde','Torbin','Marga','Bruno','Karina','Naugrim','Brenna','Darvin','Elga','Alric','Isolde','Gendry','Bruga','Junnor','Vidrid','Torson','Brielle','Ulfgar','Sarna','Grimm'],
  goblin: ['Iggs','Tark','Nix','Lenk','Roke','Fitz','Tila','Riggs','Prim','Zeb','Finn','Borg','Yark','Deeg','Nibs','Brak','Fink','Rizzo','Squib','Grix'],
  humano: ['Zali','Bram','Clara','Nattias','Rina','Denton','Mirena','Aran','Morgan','Giralt','Tamra','Oscar','Ishana','Rogar','Jasmin','Tarin','Yuri','Malchor','Lienna','Godfrey'],
  mediano: ['Willow','Benny','Annie','Tucker','Marie','Hobb','Cora','Gordie','Rose','Ardo','Alma','Norbert','Jennie','Barvin','Tilly','Pike','Lydia','Marlow','Astrid','Jasper'],
  semiorco: ['Vara','Gralk','Ranna','Korv','Zasha','Hrogar','Klara','Tragan','Brolga','Drago','Yelena','Krull','Ulara','Tulk','Shiraal','Wulf','Ivara','Hirok','Aja','Zoraan'],
}

export const titulos = {
  guerrero: { Legal: 'Paje', Neutral: 'Luchador', Caótico: 'Bribón' },
  ladron: { Legal: 'Golfo', Neutral: 'Caco', Caótico: 'Matón' },
  mago: { Legal: 'Aprendiz', Neutral: 'Chamán', Caótico: 'Adepto' },
  sacerdote: { Legal: 'Acólito', Neutral: 'Buscador', Caótico: 'Prosélito' },
}

export const dadoVida = { guerrero: 8, ladron: 4, mago: 4, sacerdote: 6 }
export const mod = (v) => (v <= 3 ? -4 : v <= 5 ? -3 : v <= 7 ? -2 : v <= 9 ? -1 : v <= 11 ? 0 : v <= 13 ? 1 : v <= 15 ? 2 : v <= 17 ? 3 : 4)

// ---------- Equipo (precios en monedas de cobre: 1 mo = 100, 1 mp = 10) ----------
export const fmtPrecio = (c) => (c >= 100 && c % 100 === 0 ? `${c / 100} mo` : c >= 10 && c % 10 === 0 ? `${c / 10} mp` : `${c} mc`)
export const fmtOro = (c) => { const mo = Math.floor(c / 100), mp = Math.floor((c % 100) / 10), mc = c % 10; return [mo && `${mo} mo`, mp && `${mp} mp`, mc && `${mc} mc`].filter(Boolean).join(' ') || '0 mo' }

// por: unidades por espacio de equipo. sinEspacio: cuántas unidades gratis (mochila: la primera; no cuenta)
export const equipoBasico = [
  { id: 'abrojos', nombre: 'Abrojos (una bolsa)', precio: 50, por: 1 },
  { id: 'aceite', nombre: 'Aceite, frasco', precio: 50, por: 1 },
  { id: 'antorcha', nombre: 'Antorcha', precio: 50, por: 1 },
  { id: 'clavos', nombre: 'Clavos de hierro (10)', precio: 100, por: 1 },
  { id: 'cuerda', nombre: 'Cuerda, 20 m', precio: 100, por: 1 },
  { id: 'espejo', nombre: 'Espejo', precio: 1000, por: 1 },
  { id: 'flechas', nombre: 'Flechas (cada una)', precio: 100, por: 20, nota: 'precio por paquete de 20 · aquí 1 mo = 1 paquete' },
  { id: 'frasco', nombre: 'Frasco o botella', precio: 30, por: 1 },
  { id: 'gancho', nombre: 'Gancho de escalada', precio: 100, por: 1 },
  { id: 'linterna', nombre: 'Linterna', precio: 500, por: 1 },
  { id: 'mochila', nombre: 'Mochila', precio: 200, por: 1, gratis: 1 },
  { id: 'palanca', nombre: 'Palanca', precio: 50, por: 1 },
  { id: 'pedernal', nombre: 'Pedernal y acero', precio: 50, por: 1 },
  { id: 'pertiga', nombre: 'Pértiga', precio: 50, por: 1 },
  { id: 'raciones', nombre: 'Raciones (3)', precio: 50, por: 1 },
  { id: 'virotes', nombre: 'Virotes de ballesta (paquete de 20)', precio: 100, por: 1 },
]
equipoBasico.find((e) => e.id === 'flechas').nombre = 'Flechas (paquete de 20)'
equipoBasico.find((e) => e.id === 'flechas').por = 1
equipoBasico.find((e) => e.id === 'flechas').nota = undefined

export const kitIncursor = { nombre: 'Kit de incursor', precio: 700, espacios: 7, contenido: ['Antorcha ×2', 'Clavos de hierro (10)', 'Cuerda 20 m', 'Gancho de escalada', 'Mochila', 'Pedernal y acero', 'Raciones ×3'] }

export const armaduras = [
  { id: 'gambeson', nombre: 'Gambesón', precio: 1000, espacios: 1, base: 11, des: true, prop: 'CA 11 + mod DES' },
  { id: 'malla', nombre: 'Cota de malla', precio: 6000, espacios: 2, base: 13, des: true, prop: 'CA 13 + mod DES · desventaja en sigilo y natación' },
  { id: 'placas', nombre: 'Placas metálicas', precio: 13000, espacios: 3, base: 15, des: false, prop: 'CA 15 · desventaja en sigilo, imposible nadar' },
  { id: 'mithral', nombre: 'Cota de malla de mithral', precio: 24000, espacios: 1, base: 13, des: true, prop: 'CA 13 + mod DES · sin penalización a sigilo ni natación (precio ×4)' },
  { id: 'escudo', nombre: 'Escudo', precio: 1000, espacios: 1, bonus: 2, escudo: true, prop: '+2 CA · ocupa una mano' },
]

export const armas = [
  { id: 'arcocorto', nombre: 'Arco corto', precio: 600, tipo: 'AD', alc: 'Lejos', dado: '1d4', prop: 'A dos manos' },
  { id: 'arcolargo', nombre: 'Arco largo', precio: 800, tipo: 'AD', alc: 'Lejos', dado: '1d8', prop: 'A dos manos' },
  { id: 'ballesta', nombre: 'Ballesta', precio: 800, tipo: 'AD', alc: 'Lejos', dado: '1d6', prop: 'A dos manos, Recarga' },
  { id: 'baston', nombre: 'Bastón', precio: 50, tipo: 'CC', alc: 'Melee', dado: '1d4', prop: 'A dos manos' },
  { id: 'daga', nombre: 'Daga', precio: 100, tipo: 'CC/AD', alc: 'Melee/Cerca', dado: '1d4', prop: 'Sutil, Arrojadiza' },
  { id: 'bastarda', nombre: 'Espada bastarda', precio: 1000, tipo: 'CC', alc: 'Melee', dado: '1d8/1d10', prop: 'Versátil, 2 espacios', espacios: 2 },
  { id: 'cortaesp', nombre: 'Espada corta', precio: 600, tipo: 'CC', alc: 'Melee', dado: '1d6', prop: '-' },
  { id: 'larga', nombre: 'Espada larga', precio: 900, tipo: 'CC', alc: 'Melee', dado: '1d8', prop: '-' },
  { id: 'montante', nombre: 'Espada montante', precio: 1200, tipo: 'CC', alc: 'Melee', dado: '1d12', prop: 'A dos manos, 2 espacios', espacios: 2 },
  { id: 'garrote', nombre: 'Garrote', precio: 5, tipo: 'CC', alc: 'Melee', dado: '1d4', prop: '-' },
  { id: 'hacha', nombre: 'Hacha de guerra', precio: 1000, tipo: 'CC', alc: 'Melee', dado: '1d8/1d10', prop: 'Versátil, 2 espacios', espacios: 2 },
  { id: 'jabalina', nombre: 'Jabalina', precio: 50, tipo: 'CC/AD', alc: 'Melee/Lejos', dado: '1d4', prop: 'Arrojadiza' },
  { id: 'lanza', nombre: 'Lanza', precio: 50, tipo: 'CC/AD', alc: 'Melee/Cerca', dado: '1d6', prop: 'Arrojadiza' },
  { id: 'martillo', nombre: 'Martillo de guerra', precio: 1000, tipo: 'CC', alc: 'Melee', dado: '1d10', prop: 'A dos manos' },
  { id: 'maza', nombre: 'Maza', precio: 500, tipo: 'CC', alc: 'Melee', dado: '1d6', prop: '-' },
]

export const armasPermitidas = {
  guerrero: null,
  ladron: ['arcocorto', 'ballesta', 'daga', 'cortaesp', 'garrote'],
  mago: ['daga', 'baston'],
  sacerdote: ['ballesta', 'baston', 'daga', 'larga', 'garrote', 'martillo', 'maza'],
}
export const armadurasPermitidas = {
  guerrero: null,
  ladron: ['gambeson', 'mithral'],
  mago: [],
  sacerdote: null,
}

// Títulos por tramo de nivel (1-2, 3-4, 5-6, 7-8, 9-10): [Legal, Neutral, Caótico]
export const titulosNivel = {
  guerrero: [['Paje','Luchador','Bribón'],['Escudero','Temerario','Bandido'],['Caballero','Osado','Sanguinario'],['Campeón','Intrépido','Saqueador'],['Señor','Jerarca','Caudillo']],
  ladron: [['Golfo','Caco','Matón'],['Pillo','Forajido','Sicario'],['Sagaz','Pícaro','Sombrío'],['Astuto','Renegado','Asesino'],['Patrón','Rey bandido','Espectro']],
  mago: [['Aprendiz','Chamán','Adepto'],['Conjurador','Vidente','Canalizador'],['Arcanista','Guardián','Brujo'],['Hechicero','Sabio','Diablista'],['Archimago','Druida','Conjurador']],
  sacerdote: [['Acólito','Buscador','Prosélito'],['Cruzado','Invocador','Zelote'],['Templario','Arúspice','Devoto'],['Adalid','Místico','Azote'],['Paladín','Oráculo','Caballero del caos']],
}
export const tituloDe = (clase, al, nivel) => titulosNivel[clase]?.[Math.floor((nivel - 1) / 2)]?.[['Legal', 'Neutral', 'Caótico'].indexOf(al)] || ''
