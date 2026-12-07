// Contenido de "Pergamino Maldito #2: Arenas Rojas" (Cursed Scroll #2: Red Sands)
// Adaptado y normalizado a la terminología de Sombraoscura 0.6b.
const base = import.meta.env.BASE_URL;
const img = (n) => `${base}img/${n}`;

export const cs2Clases = [
  {
    id: 'jinete-desierto',
    nombre: 'Jinete del Desierto',
    source: 'cs2',
    imagen: img('jinete-desierto.png'),
    resumen:
      'Bárbaros aullantes que cabalgan sobre la arena en caballos salvajes, espías élficos empuñando cimitarras sobre camellos plateados, o bandidos envueltos en sedas de colores a lomos de veloces corceles del desierto.',
    stats: [
      ['Armas', 'Garrote, daga, jabalina, espada larga, pica, arco corto, cimitarra, lanza, látigo'],
      ['Armadura', 'Gambesón (cuero), escudos'],
      ['Puntos de golpe', '1d8 por nivel'],
    ],
    habilidades: [
      [
        'Carga',
        '3 veces al día, puedes cargar al combate moviéndote al menos cerca antes de atacar. Cada vez que hagas esto, tus ataques cuerpo a cuerpo causan doble daño ese asalto.',
      ],
      [
        'Montura',
        'Tienes un camello o caballo común de temperamento fiable o adorable. Acude al llamarlo y nunca se espanta. Solo puedes tener una montura a la vez. Mientras montes, ambos recibís un bonificador a la CA igual a la mitad de tu nivel (redondeando a la baja), y tu montura gana niveles adicionales igual a la mitad de tu nivel (redondeando a la baja). Puedes subir o bajar gratis una vez por asalto. Si la pierdes, puedes entrenar otra en tiempo de inactividad con Carisma CD 15 (la CD baja un paso por intento).',
      ],
    ],
    talentos: [
      ['2', 'Puedes usar cualquier criatura como montura si puede llevar jinete (duplicado = volver a tirar)'],
      ['3-6', '+1 a los ataques o al daño con armas a distancia'],
      ['7-9', '+2 a Fuerza o Destreza, o +1 a los ataques cuerpo a cuerpo'],
      ['10-11', 'Obtienes un uso adicional de tu talento Carga cada día'],
      ['12', 'Elige un talento o reparte +2 puntos entre tus atributos'],
    ],
    pagina: 'CS2 · pág. 10',
  },
  {
    id: 'luchador-foso',
    nombre: 'Luchador de Foso',
    source: 'cs2',
    imagen: img('luchador-foso.png'),
    resumen:
      'Guerreros empapados en sangre que se miden en arenas rugientes, combatientes curtidos del desierto que portan cicatrices de batallas imposibles y maestros del combate a muerte que viven por el clamor de la multitud.',
    stats: [
      ['Armas', 'Todas las armas'],
      ['Armadura', 'Gambesón (cuero), escudos'],
      ['Puntos de golpe', '1d8 por nivel'],
    ],
    habilidades: [
      [
        'Floritura',
        '3 veces al día, recuperas 1d6 puntos de golpe cuando impactas a un enemigo con un ataque cuerpo a cuerpo.',
      ],
      [
        'Implacable',
        'Tienes ventaja en las pruebas de Constitución para resistir heridas, venenos y enfermedades.',
      ],
      [
        'Último Aliento',
        'Te levantas de la agonía con 1 punto de golpe con un resultado natural de 18-20 en tu tirada de muerte con d20.',
      ],
      [
        'Imparable',
        '3 veces al día, cuando quedes reducido a 0 PG, haz una prueba de Constitución CD 18. Si la superas, en su lugar te quedas con 1 PG.',
      ],
    ],
    talentos: [
      ['2', '1/día, ignora todo el daño y efectos de un ataque (duplicado = +1 uso al día)'],
      ['3-6', '+1 al daño con armas cuerpo a cuerpo'],
      ['7-9', '+2 a Fuerza o Constitución, o +1 a los ataques cuerpo a cuerpo'],
      ['10-11', 'Aumenta los PG recuperados con Floritura en +1d6'],
      ['12', 'Elige un talento o reparte +2 puntos entre tus atributos'],
    ],
    pagina: 'CS2 · pág. 12',
  },
  {
    id: 'ras-godai',
    nombre: 'Ras-Godai',
    source: 'cs2',
    imagen: img('ras-godai.png'),
    resumen:
      'Asesinos vestidos de negro que entrenan desde la infancia en un monasterio oculto del desierto. Son maestros del sigilo, el asesinato y las artes místicas del loto negro.',
    stats: [
      ['Armas', 'Cerbatana, boleadoras, daga, cadena con púas, cimitarra, shuriken'],
      ['Armadura', 'Gambesón (cuero)'],
      ['Puntos de golpe', '1d6 por nivel'],
    ],
    habilidades: [
      ['Idiomas', 'Conoces Infernal (Diabólico).'],
      [
        'Asesino',
        'Tienes ventaja en las pruebas para acechar y esconderte. Tus ataques infligen doble daño a los objetivos que no hayan detectado tu presencia.',
      ],
      [
        'Paso de Humo',
        '3 veces al día, te teletransportas a un lugar que puedas ver a distancia cercana. Esto no cuenta para tu acción de movimiento.',
      ],
      [
        'Loto Negro',
        'Te has ganado el derecho a ingerir un pétalo de la mítica flor del loto negro. Tira un d12 en la tabla de Dones del Loto Negro.',
      ],
    ],
    talentos: [
      ['2', 'Recibes entrenamiento en el uso de venenos (duplicado = volver a tirar)'],
      ['3-6', 'Obtén un talento adicional de la tabla de Dones del Loto Negro'],
      ['7-9', '+2 a Fuerza o Destreza, o +1 a los ataques cuerpo a cuerpo'],
      ['10-11', 'Obtienes un uso adicional de tu talento Paso de Humo'],
      ['12', 'Elige un talento o reparte +2 puntos entre tus atributos'],
    ],
    pagina: 'CS2 · pág. 14',
  },
];

export const cs2DadoVida = {
  'jinete-desierto': 8,
  'luchador-foso': 8,
  'ras-godai': 6,
};

export const cs2ArmasPermitidas = {
  'jinete-desierto': ['garrote', 'daga', 'jabalina', 'larga', 'pica', 'arcocorto', 'cimitarra', 'lanza', 'latigo'],
  'luchador-foso': null, // Todas las armas
  'ras-godai': ['cerbatana', 'boleadoras', 'daga', 'cadenapuas', 'cimitarra', 'shuriken'],
};

export const cs2ArmadurasPermitidas = {
  'jinete-desierto': ['gambeson', 'escudo'],
  'luchador-foso': ['gambeson', 'escudo'],
  'ras-godai': ['gambeson'],
};

// Títulos por tramo de nivel (1-2, 3-4, 5-6, 7-8, 9-10): [Legal, Neutral, Caótico]
export const cs2TitulosNivel = {
  'luchador-foso': [
    ['Novato', 'Desfavorecido', 'Matón'],
    ['Gladiador', 'Promesa', 'Peleón'],
    ['Héroe', 'Comodín', 'Rufián'],
    ['Campeón', 'Vencedor', 'Villano'],
    ['Leyenda', 'Leyenda', 'Leyenda'],
  ],
  'jinete-desierto': [
    ['Explorador', 'Rata', 'Bandido'],
    ['Corredor de Arenas', 'Zorro', 'Asaltante'],
    ['Pionero', 'Lobo', 'Saqueador'],
    ['Viento Raudo', 'Tigre', 'Azote'],
    ['Señor Tormentas', 'Dragón', 'Rey/Reina Bandido'],
  ],
  'ras-godai': [
    ['Acólito', 'Acólito', 'Acólito'],
    ['Senda del Espejo', 'Senda del Fuego', 'Senda de la Sombra'],
    ['Monje', 'Monje', 'Monje'],
    ['Maestro', 'Hoja Demoníaca', 'Asesino'],
    ['Loto Blanco', 'Loto Rojo', 'Loto Negro'],
  ],
};

// Dones del Loto Negro (d12) — CS2 pág. 15
export const cs2DonesLotoNegro = [
  ['1', 'Obtén dos dones del Loto Negro (vuelve a tirar si sacas otro 1)'],
  ['2', '1/día, paraliza a un objetivo de NV 9 o menor durante 1d4 asaltos al herirlo con un arma cuerpo a cuerpo (Sabiduría CD 15 anula)'],
  ['3', 'Tienes ventaja en las pruebas de Destreza para evitar ser atrapado o sufrir daño'],
  ['4', 'Obtienes +1 a tu CA cuando empuñas un arma cuerpo a cuerpo en cada mano'],
  ['5', 'Obtienes un dado de puntos de golpe adicional'],
  ['6', 'Infliges triple daño con tu talento Asesino'],
  ['7', 'Cuando enemigos que puedan verte hagan una prueba de moral, la CD es 18 en lugar de 15'],
  ['8', '1/día, puedes caminar sobre el agua como si fuese sólida durante 1d4 asaltos'],
  ['9', '1/día, haz que una criatura viva de NV 5 o menor que veas cerca duerma durante 1d4 asaltos (Sabiduría CD 15 anula)'],
  ['10', '1/día, puedes caminar por superficies verticales durante 1d4 asaltos'],
  ['11', 'Infliges +1 al daño con armas cuerpo a cuerpo'],
  ['12', '1/día, una criatura de NV 9 o menor que veas debe superar Sabiduría CD 15 o morirá de terror instantáneamente'],
];

// Nuevas Armas — CS2 pág. 17 (precios en mc: 1 mo = 100, 1 pp = 10)
export const cs2Armas = [
  { id: 'cerbatana', nombre: 'Cerbatana', precio: 500, tipo: 'AD', alc: 'Cerca', dado: '1', prop: 'Disparar oculto no revela tu posición', source: 'cs2' },
  { id: 'boleadoras', nombre: 'Boleadoras', precio: 200, tipo: 'AD', alc: 'Cerca', dado: '—', prop: 'Derriba y MV 0 (hasta tamaño caballo; FUE CD 12 para liberarse)', source: 'cs2' },
  { id: 'lucero', nombre: 'Lucero del alba', precio: 500, tipo: 'CC', alc: 'Melee', dado: '1d6/1d8', prop: 'Versátil', source: 'cs2' },
  { id: 'pica', nombre: 'Pica', precio: 1000, tipo: 'CC', alc: '2× Melee', dado: '1d10', prop: 'A dos manos, 2 espacios', espacios: 2, source: 'cs2' },
  { id: 'cadenapuas', nombre: 'Cadena con púas', precio: 1200, tipo: 'CC/AD', alc: 'Melee/Cerca', dado: '1d6', prop: 'Sutil, Azote (no abandona tu mano al atacar a distancia)', source: 'cs2' },
  { id: 'cimitarra', nombre: 'Cimitarra', precio: 800, tipo: 'CC', alc: 'Melee', dado: '1d6', prop: 'Sutil', source: 'cs2' },
  { id: 'shuriken', nombre: 'Shuriken', precio: 100, tipo: 'AD', alc: 'Cerca', dado: '1d4', prop: 'Arrojable al suelo (1d4 daño y mitad MV 1 asalto al pisarlo)', source: 'cs2' },
  { id: 'honda', nombre: 'Honda', precio: 50, tipo: 'AD', alc: 'Lejos', dado: '1d4', prop: '-', source: 'cs2' },
  { id: 'latigo', nombre: 'Látigo', precio: 1000, tipo: 'CC/AD', alc: 'Melee/Cerca', dado: '1d4', prop: 'Sutil, Azote (no abandona tu mano al atacar a distancia)', source: 'cs2' },
];

// Venenos (d8) — CS2 pág. 27
export const cs2Venenos = [
  { d8: 1, nombre: 'Raíz de aminiita', rareza: 'Común', uso: 'Ingerir', efecto: 'CON CD 12 o 3d6 de daño', source: 'cs2' },
  { d8: 2, nombre: 'Pasta de yerba azul', rareza: 'Común', uso: 'Herida', efecto: 'CON CD 12 o paralizado 1d4 asaltos', source: 'cs2' },
  { d8: 3, nombre: 'Polvo somnoliento', rareza: 'Poco común', uso: 'Contacto (ojos)', efecto: 'CON CD 12 o sueño profundo 1d4 horas', source: 'cs2' },
  { d8: 4, nombre: 'Éter de Idos', rareza: 'Poco común', uso: 'Inhalar', efecto: 'CON CD 12 o pesadillas vívidas y despiertas 1d4 asaltos', source: 'cs2' },
  { d8: 5, nombre: 'Aceite matarreyes', rareza: 'Poco común', uso: 'Ingerir', efecto: 'CON CD 18 o inicio retardado (1 hora) y cae a 0 PG', source: 'cs2' },
  { d8: 6, nombre: 'Aceite de nuzule', rareza: 'Raro', uso: 'Herida', efecto: 'CON CD 15 o inconsciente 3 asaltos', source: 'cs2' },
  { d8: 7, nombre: 'Aceite de la verdad', rareza: 'Raro', uso: 'Contacto', efecto: 'CON CD 18 o balbucea verdades durante 1 hora', source: 'cs2' },
  { d8: 8, nombre: 'Vapor de Leng', rareza: 'Raro', uso: 'Inhalar', efecto: 'CON CD 15 o INT pasa a ser 3 durante 1d4 horas', source: 'cs2' },
];

// Monturas y equipo — CS2 págs. 28-29
export const cs2Monturas = [
  { id: 'camello', nombre: 'Camello', coste: '50 po', seAsusta: 'Sí', rareza: 'Común', prop: 'Puede pasar hasta 5 días sin beber agua' },
  { id: 'camello-plateado', nombre: 'Camello plateado', coste: '200 po', seAsusta: 'No', rareza: 'Raro', prop: 'Puede pasar hasta 5 días sin beber agua' },
  { id: 'burro', nombre: 'Burro', coste: '40 po', seAsusta: 'Sí', rareza: 'Común', prop: '—' },
  { id: 'elefante', nombre: 'Elefante', coste: '400 po', seAsusta: 'No', rareza: 'Raro', prop: '—' },
  { id: 'caballo', nombre: 'Caballo', coste: '50 po', seAsusta: 'Sí', rareza: 'Común', prop: 'VENT en moral' },
  { id: 'caballo-guerra', nombre: 'Caballo de guerra', coste: '100 po', seAsusta: 'No', rareza: 'Poco común', prop: 'Puede llevar armadura' },
  { id: 'scrag', nombre: 'Scrag', coste: '150 po', seAsusta: 'Sí', rareza: 'Poco común', prop: 'Trepa muros (escalar)' },
  { id: 'scrag-guerra', nombre: 'Scrag de guerra', coste: '250 po', seAsusta: 'No', rareza: 'Raro', prop: 'Puede llevar armadura; trepa muros' },
];

export const cs2PersonalidadMontura = [
  ['0-4', 'Horrible', 'Rebelde, obstinado, malicioso'],
  ['5-7', 'Huraño', 'Solo le gusta su dueño, insolente, hosco'],
  ['8-9', 'Fiable', 'Firme, obediente, protector'],
  ['10+', 'Adorable', 'Leal, dulce, cariñoso'],
];

export const cs2EquipoMonturas = [
  { nombre: 'Armadura, cuero', coste: '30 po', prop: 'CA 11 + mod DES' },
  { nombre: 'Armadura, malla', coste: '80 po', prop: 'CA 13 + mod DES; DESV en nadar y sigilo; 2 ranuras' },
  { nombre: 'Armadura, placas', coste: '150 po', prop: 'CA 15; no puede nadar ni sigilo; 3 ranuras' },
  { nombre: 'Armadura, mithral', coste: '×5', prop: 'Solo metal; -1 ranura; sigilo/nadar normales' },
  { nombre: 'Silla de montar', coste: '30 po', prop: 'Jinete tiene VENT para permanecer montado; 1 ranura gratis para la montura' },
  { nombre: 'Carromato', coste: '120 po', prop: 'Sin jinete; mueve a mitad de velocidad; +15 ranuras; límite de 1 por montura' },
];

// Heridas Persistentes (d20) — CS2 pág. 26
export const cs2HeridasPersistentes = [
  ['1', 'Infarto. Supera una prueba de CON CD 15 o pereces al instante'],
  ['2', 'Amputación. Pierdes una extremidad (1d4: 1. Pierna, 2. Brazo, 3. Pie, 4. Mano)'],
  ['3', 'Ceguera. Pierdes un ojo (DESV en pruebas basadas en la vista)'],
  ['4', 'Músculo desgarrado. Pierdes permanentemente 1 punto de FUE'],
  ['5', 'Tendón seccionado. Pierdes permanentemente 1 punto de DES'],
  ['6', 'Rotura de bazo. Pierdes permanentemente 1 punto de CON'],
  ['7', 'Conmoción. Pierdes permanentemente 1 punto de INT'],
  ['8', 'Oídos zumbantes. Pierdes permanentemente 1 punto de SAB'],
  ['9', 'Desfigurado. Pierdes permanentemente 1 punto de CAR'],
  ['10', 'Herida persistente. Pierdes permanentemente 1 PG'],
  ['11', 'Destrozado. Un objeto de tu equipo que empuñes queda destruido'],
  ['12', 'Hemorragia persistente. Pierdes 1d4 PG por asalto durante 1d4 asaltos'],
  ['13', 'Aturdido. Quedas completamente desorientado durante 1d4 asaltos'],
  ['14', 'Arena en los ojos. Quedas cegado durante 1d4 asaltos'],
  ['15', 'Tambaleante. CON CD 12 o pierdes tu acción durante 1d4 asaltos'],
  ['16', 'Groguis. Pierdes tu siguiente acción'],
  ['17', 'Desmoralizado. Tienes DESV en todas tus acciones durante 1d4 asaltos'],
  ['18', 'Mareado. Solo puedes moverte a distancia cercana durante 1d4 asaltos'],
  ['19', 'Cicatriz. Te queda una brutal cicatriz y una historia estremecedora'],
  ['20', 'Milagro. Tienes VENT en tu próximo ataque o prueba de característica'],
];

// Combates de Foso — CS2 págs. 20-24
export const cs2CombatesFoso = {
  lugar: [
    ['2-4', 'Callejón turbio o sótano de taberna de noche'],
    ['5-7', 'Pelea en jaula, arena pequeña'],
    ['8-10', 'Arena grande al aire libre'],
    ['11', 'Lujosa arena privada propiedad de un noble'],
    ['12', 'Coliseo glorioso'],
  ],
  apuestasNivel: [
    ['2-5', 'Bajas'],
    ['6-10', 'Medias'],
    ['11-13', 'Altas'],
    ['14+', 'Épicas'],
  ],
  apuestas: {
    bajas: [
      ['1', '20 po'],
      ['2', 'Pequeño favor de un PNJ'],
      ['3', '+2 a la próxima tirada de juerga'],
      ['4', '20-100 en Tesoro 0-3'],
    ],
    medias: [
      ['1', '50 po'],
      ['2', 'Gran favor de un PNJ'],
      ['3', '+3 a la próxima tirada de juerga'],
      ['4', '50-100 en Tesoro 4-6'],
    ],
    altas: [
      ['1', '100 po'],
      ['2', 'Favor de la realeza'],
      ['3', '+4 a la próxima tirada de juerga'],
      ['4', '70-100 en Tesoro 7-9'],
    ],
    epicas: [
      ['1', 'Un diamante gigante'],
      ['2', 'El deseo de un djinni'],
      ['3', '+5 a la próxima tirada de juerga'],
      ['4', '80-100 en Tesoro 10+'],
    ],
  },
  giroInesperado: [
    ['2-5', 'Peligro adicional (1d4: 1. Foso con pinchos, 2. Aceite, 3. Bestia salvaje, 4. Suelo ardiendo)'],
    ['6-9', 'Ninguno'],
    ['10-11', 'Un mecenas aumenta las apuestas en un nivel'],
    ['12', 'Un asistente arroja una bendición, objeto o conjuro útil a los luchadores'],
  ],
  encuentrosIndividual: {
    bajas: [
      ['1', 'León', 'León', 'Foso de 10\' de prof.'],
      ['2', 'Novato*', 'Bandido', 'Redes con púas'],
      ['3', 'Soldado', 'Ciempiés gigante', 'Aceite ardiendo'],
      ['4', 'Matón', '—', '—'],
      ['5', 'Ciempiés gigante', '—', '—'],
      ['6', 'Bandido', '—', '—'],
    ],
    medias: [
      ['1', '2 leones', '2 ranas gigantes', 'Peligros acuáticos'],
      ['2', '2 ankhegs', 'Escorpión gigante', 'Sin equipo al inicio'],
      ['3', '2 héroes*', '2 leones', 'Fosos de 30\' de prof.'],
      ['4', 'Caballero', '—', 'Rocas rodantes'],
      ['5', '4 novatos*', '—', '—'],
      ['6', '2 bersérkers', '—', '—'],
    ],
    altas: [
      ['1', 'Minotauro', 'Guiverno (encadenado)', 'Zonas antimagia'],
      ['2', 'Ogro', '4 gladiadores', 'Fosos de 60\' de prof.'],
      ['3', 'Simio del cañón*', 'Mago', 'Rocas con púas'],
      ['4', 'Aventurero rival', '—', 'Chorros de fuego'],
      ['5', 'Saqueador', '—', '—'],
      ['6', '2 basiliscos', '—', '—'],
    ],
  },
  encuentrosGrupo: {
    bajas: [
      ['1', '6 bandidos', 'Serpiente cobra', 'Foso de 10\' de prof.'],
      ['2', '6 matones', 'Gladiador', 'Redes con púas'],
      ['3', '2 novatos*', '3 leones', 'Aceite ardiendo'],
      ['4', 'Bersérker', 'Cultista', '—'],
      ['5', 'Héroe*', '2 novatos*', '—'],
      ['6', 'Ankheg', '—', '—'],
    ],
    medias: [
      ['1', 'Basilisco', 'Mago', 'Peligros acuáticos'],
      ['2', 'Elefante', 'Ogro', 'Sin equipo al inicio'],
      ['3', '3 gladiadores', '2 ankhegs', 'Fosos de 30\' de prof.'],
      ['4', '4 escorpiones gigantes', '3 gladiadores', 'Rocas rodantes'],
      ['5', 'Hipopótamo', 'Saqueador', 'Encadenado a un poste'],
      ['6', 'Rinoceronte', '4 serpientes cobra', 'Capturar la bandera'],
      ['7', 'Serpiente gigante', '2 monstruos del óxido', '—'],
      ['8', 'Cangrejo gigante', '—', '—'],
    ],
    altas: [
      ['1', 'Archimago', 'Bulette', 'Sobre una caída fatal'],
      ['2', 'Hidra (6 cabezas)', '4 magos', 'Arena inundada'],
      ['3', '2d4 rivales', '2 simios del cañón*', 'Zonas antimagia'],
      ['4', '6 héroes*', 'Tiranosaurio', 'Fosos de 60\' de prof.'],
      ['5', 'Gólem de piedra', '3 saqueadores', 'Rocas con púas'],
      ['6', 'Cíclope', 'Guiverno (encadenado)', 'Chorros de fuego'],
      ['7', '2 ropers', 'Mantícora (encadenada)', '—'],
      ['8', '4 monstruos del óxido', '—', '—'],
    ],
  },
  publicoThraxis: [
    ['1', 'Despiadado. Un grupo de saqueadores curtidos en combate aúlla pidiendo muerte'],
    ['2', 'Despectivo. Las burlas hacia el perdedor pueden estallar en gritos exigiendo sangre'],
    ['3', 'Aburrido. La multitud exige emociones más fuertes; se enfurecen ante la monotonía'],
    ['4', 'Volátil. Estallan riñas y acusaciones de trampa entre los apostadores de sumas altas'],
    ['5', 'Horrorizado. Se oyen jadeos; peregrinos religiosos exigen que se ponga fin a la lucha'],
    ['6', 'Entusiasta. Caravaneros y mercenarios lanzan dádivas a sus luchadores favoritos'],
    ['7', 'Jovial. Reina el buen humor; se consuela a los perdedores con abundante bebida'],
    ['8', 'Fascinado. Miran absortos; 10% de prob. de que uno sea un djinni disfrazado que recompense a un guerrero'],
  ],
};

// El Djurum — Viajar por las Arenas, Encuentros, Rumores y Bandido Muerto (CS2 págs. 3, 32, 68)
export const cs2Djurum = {
  temperatura: [
    ['2', 'Abrasador', 'Muy caluroso'],
    ['3-7', 'Muy caluroso', 'Calor'],
    ['8-9', 'Calor', 'Templado'],
    ['10-11', 'Templado', 'Fresco'],
    ['12', 'Fresco', 'Gélido'],
  ],
  viento: [
    ['2', 'Tormenta de arena', 'Tormenta de arena'],
    ['3-5', 'Huracanado', 'Racheado'],
    ['6-9', 'Racheado', 'Brisa'],
    ['10-11', 'Brisa', 'Ninguno'],
    ['12', 'Ninguno', 'Ninguno'],
  ],
  zonasEncuentro: [
    // [d8, Desierto, Cañón, Montaña, Salar]
    ['1', 'Volador', 'Volador', 'Volador', 'Volador'],
    ['2', 'Excavador', 'Volador', 'Volador', 'Excavador'],
    ['3', 'Excavador', 'Volador', 'Volador', 'Excavador'],
    ['4', 'Excavador', 'Caminante', 'Volador', 'Caminante'],
    ['5', 'Caminante', 'Caminante', 'Volador', 'Caminante'],
    ['6', 'Caminante', 'Caminante', 'Caminante', 'Caminante'],
    ['7', 'Gente', 'Caminante', 'Caminante', 'Gente'],
    ['8', 'Gente', 'Gente', 'Gente', 'Gente'],
  ],
  encuentros: {
    caminante: [
      'Rakshasa',
      'Naga',
      '2d4 escorpiones gigantes',
      '1d8 demonios de las dunas*',
      '1d6 cobras',
      'Oni y 1d6 bandidos',
      'Simio del cañón*',
      'Espejismo*',
    ],
    volador: [
      'El Azote*',
      'Efreeti',
      'Mantícora',
      '2d12 buitres',
      'Remolino de polvo*',
      'Djinni',
      'Fantasma',
      'Fénix',
    ],
    excavador: [
      'Gusano púrpura',
      '2d4 ankhegs',
      'Bulette',
      'Naga de hueso',
      '2d4 escorpiones',
      '3d6 esqueletos',
      'Momia',
      'Espejismo*',
    ],
    gente: [
      '1d8 Ras-Godai*',
      '3d6 bandidos',
      'Aldeanos',
      '2d4 siruul*',
      'Mago',
      '2d4 ladrones',
      'Gladiador',
      'Caravana (2d20 campesinos L; 1:6 rakshasa disfrazado C)',
    ],
  },
  rumores: [
    'Un águila gigante de fuego puro habita en las Montañas Gilzai.',
    'Una fortaleza llena de oro yace en las Cavernas Aullantes.',
    'Bandidos de las montañas vigilan a los viajeros desde los oasis.',
    'Un efreeti acecha el laberinto de senderos en Los Ecos.',
    'La cima de una pirámide sepultada asoma entre las arenas al este.',
    'Un dragón ancestral llamado El Azote anida en los riscos Gilzai.',
    'Los asesinos Ras-Godai entrenan en un monasterio oculto en un cañón.',
    'Los gusanos púrpura desovan en los salares occidentales.',
    'Elfos crían preciados camellos plateados en un campamento al noroeste.',
    'Una ciudad perdida yace tras los portones del Valle de la Luna.',
  ],
  manoBandidoMuerto: [
    'Ficha de ojo maldito; DESV en tu siguiente prueba o ataque.',
    'Saco de arpillera atado con una cobra furiosa dentro.',
    'Mitad de un mapa del tesoro; la otra mitad al sacar esto de nuevo.',
    'Vasija de arcilla sellada (1d4: 1-2. 20 po, 3-4. enjambre de escarabajos).',
    'Copa de vino de latón con depósito secreto que vierte veneno.',
    'Tres dados trucados para sacar (1d4: 1-2. alto, 3-4. bajo).',
    'Invitación a un combate de foso privado en el palacio de un noble.',
    'Peine de jade que, por ley, perdona a su portador de un delito.',
    'Frasco de vidrio sellado con un diminuto escorpión vivo dentro.',
    'Botella sin abrir de vino Murgazi excepcionalmente potente.',
    'Ficha de escarabajo; VENT en tu siguiente prueba o ataque.',
    'Sello de oro con el blasón de una familia noble de Alkesh.',
    'Bolsa con 1d4 dátiles dulces que sanan 1 PG cada uno al comerlos.',
    'Aceite de gusano; atrae un gusano púrpura en la arena en 1d4 asaltos.',
    'Vial de veneno (1d4: 1-2. común, 3. poco común, 4. raro).',
    'Tubo con 1d4 plumas de fénix; actúan como cerillas impermeables.',
    'Título de propiedad de un cotizado caballo de guerra en Alkesh.',
    'Fragmento de vidrio azul que a veces refleja breves presagios.',
    'Bolsa de semillas de sésamo mágicas; espolvoréalas para abrir puertas.',
    'Lámpara de aceite de bronce grabada con una inscripción borrosa.',
  ],
};

// Objetos mágicos y reliquias de Cursed Scroll 2 (págs. 33, 37, 62, 68)
export const cs2MagicItems = [
  {
    id: 'cs2-desolladora',
    nombre: 'Desolladora',
    source: 'cs2',
    tipo: 'Arma mágica',
    resumen: 'Cadena con púas +2 que otorga inmunidad al veneno. Reliquia sagrada de los Ras-Godai.',
    bono: 'Cadena con púas +2.',
    beneficio: 'Su portador es completamente inmune a todo tipo de veneno. Los asesinos Ras-Godai la consideran una reliquia sagrada y pagarían casi cualquier precio por recuperarla.',
    maldicion: null,
    pagina: 'CS2 · pág. 33 (Hex 109)',
  },
  {
    id: 'cs2-thorgol-yunque',
    nombre: 'Thorgol el Yunque',
    source: 'cs2',
    tipo: 'Arma mágica',
    resumen: 'Martillo de guerra legendario +2 de los duergar que suelda metales al golpear.',
    bono: 'Martillo de guerra +2.',
    beneficio: 'Su portador puede unir o soldar metales con un golpe certero. Los esclavos duergar de la Fortaleza de Hierro se unen de inmediato a quien empuñe esta reliquia ancestral.',
    maldicion: null,
    pagina: 'CS2 · pág. 62 (Área 35)',
  },
  {
    id: 'cs2-bote-hierro',
    nombre: 'Bote de Hierro Enano',
    source: 'cs2',
    tipo: 'Reliquia',
    resumen: 'Bote de remos de hierro negro tallado con nudos enanos que flota sobre el magma.',
    bono: 'Capacidad para 4 remeros.',
    beneficio: 'Flota con seguridad sobre ríos y lagos de magma hirviente sin transmitir el calor a sus ocupantes.',
    maldicion: 'El contacto con agua corriente lo oxida y destruye al instante.',
    pagina: 'CS2 · pág. 62 (Área 35)',
  },
  {
    id: 'cs2-anillo-omid',
    nombre: 'Anillo Maldito de Omid',
    source: 'cs2',
    tipo: 'Objeto maldito',
    resumen: 'Un anillo engañosamente ornamentado hallado en el nido de mantícoras de Gilzai.',
    bono: null,
    beneficio: null,
    maldicion: 'Reduce la Sabiduría de su portador en 1d8 puntos mientras esté puesto. Solo puede retirarse mediante un conjuro de Restauración.',
    pagina: 'CS2 · pág. 37 (Hex 1205)',
  },
  {
    id: 'cs2-semillas-sesamo',
    nombre: 'Bolsa de Semillas de Sésamo Mágicas',
    source: 'cs2',
    tipo: 'Consumible mágico',
    resumen: 'Pequeña bolsa de semillas encantadas capaces de abrir cerraduras y portones.',
    bono: null,
    beneficio: 'Al espolvorear las semillas frente a una puerta o cerradura cerrada, esta se abre mágicamente.',
    maldicion: null,
    pagina: 'CS2 · pág. 68',
  },
  {
    id: 'cs2-peine-jade',
    nombre: 'Peine de Jade del Perdón',
    source: 'cs2',
    tipo: 'Reliquia',
    resumen: 'Un delicado peine tallado en jade verde con sello legal de Alkesh.',
    bono: null,
    beneficio: 'Por antigua ley del desierto, presentar este peine perdona automáticamente a su portador de un único delito ante las autoridades.',
    maldicion: null,
    pagina: 'CS2 · pág. 68',
  },
  {
    id: 'cs2-plumas-fenix',
    nombre: 'Tubo de Plumas de Fénix',
    source: 'cs2',
    tipo: 'Consumible mágico',
    resumen: '1d4 plumas incandescentes caídas del fénix ancestral de las Montañas Gilzai.',
    bono: null,
    beneficio: 'Nunca pierden su calor y actúan como cerillas impermeables que prenden fuego incluso bajo lluvia o viento huracanado.',
    maldicion: null,
    pagina: 'CS2 · págs. 35 y 68',
  },
];
