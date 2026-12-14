// Contenido de "Pergamino Maldito #1: ¡Diablería!" (Cursed Scroll #1: Diablerie!)
// Adaptado y normalizado a la terminología de Sombraoscura 0.6b.
const base = import.meta.env.BASE_URL;
const img = (n) => `${base}img/${n}`;

export const cs1Clases = [
  {
    id: 'caballero-san-ydris',
    nombre: 'Caballero de San Ydris',
    source: 'cs1',
    imagen: img('caballero-san-ydris.webp'),
    resumen:
      'Guerreros malditos y sombríos que unen el acero y la brujería infernal. Muchos sirven a órdenes implacables o cargan con un fragmento de poder demoníaco en su sangre.',
    stats: [
      ['Armas', 'Todas las armas cuerpo a cuerpo, ballesta'],
      ['Armadura', 'Todas las armaduras y escudos'],
      ['Puntos de golpe', '1d6 por nivel'],
    ],
    habilidades: [
      ['Idiomas', 'Conoces Infernal (Diabólico).'],
      [
        'Posesión Demoníaca',
        '3 veces al día, puedes desatar tu poder demoníaco para ganar +1 a tus tiradas de daño durante 3 rondas. Además, suma la mitad de tu nivel (redondeando hacia abajo) a esa bonificación de daño.',
      ],
      [
        'Lanzamiento de conjuros',
        'A partir de nivel 3, puedes lanzar los conjuros de bruja que conozcas usando Carisma (CD 10 + círculo). Si fallas, pierdes el conjuro hasta descansar. Con un 1 natural, tiras en la tabla de Percances Diabólicos del círculo correspondiente.',
      ],
    ],
    talentos: [
      ['2', 'Tu bonificación de daño de Posesión Demoníaca aumenta en +1'],
      ['3-6', '+1 a ataques cuerpo a cuerpo o a distancia'],
      ['7-9', '+2 a la característica Fuerza, Destreza o Constitución'],
      ['10-11', '+2 a Carisma o +1 a pruebas de lanzamiento de conjuros de bruja'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    conjuros: {
      titulo: 'Conjuros de bruja conocidos (Caballero de San Ydris)',
      filas: [
        [1, '-', '-', '-', '-', '-'],
        [2, '-', '-', '-', '-', '-'],
        [3, 1, '-', '-', '-', '-'],
        [4, 2, '-', '-', '-', '-'],
        [5, 3, '-', '-', '-', '-'],
        [6, 3, 1, '-', '-', '-'],
        [7, 3, 2, '-', '-', '-'],
        [8, 3, 3, '-', '-', '-'],
        [9, 3, 3, 1, '-', '-'],
        [10, 3, 3, 2, '-', '-'],
      ],
    },
    pagina: 'CS1 · pág. 10',
  },
  {
    id: 'brujo',
    nombre: 'Brujo',
    source: 'cs1',
    imagen: img('brujo.webp'),
    resumen:
      'Pactantes que sirven a un patrón sobrenatural a cambio de dones arcanos, mutaciones y favores imposibles. Su poder crece con cada bendición concedida por su señor.',
    stats: [
      ['Armas', 'Ballesta, daga, espada larga, garrote, maza'],
      ['Armadura', 'Gambesón, cota de malla, escudos'],
      ['Puntos de golpe', '1d6 por nivel'],
    ],
    habilidades: [
      ['Idiomas', 'Conoces uno a elegir entre Celestial, Infernal, Dracónido, Primordial o Silvano.'],
      [
        'Patrón',
        'Eliges un patrón sobrenatural al que servir (Almazzat, Kytheros, Mugdulblub, Shune la Vil, Titania o El Hombre Sauce). Tu patrón es la fuente de tus dones y puede concederlos o retirarlos según tu servicio.',
      ],
      [
        'Bendición Patronal',
        'A nivel 1 obtienes una bendición aleatoria (2d6) de la tabla de tu patrón. Cada vez que ganes una tirada de talento, puedes elegir tirar en la tabla de Bendiciones de tu Patrón en lugar de la tabla de Talentos de Brujo.',
      ],
    ],
    talentos: [
      ['2', 'Obtienes una bendición patronal aleatoria de cualquier patrón (un regalo inexplicable)'],
      ['3-6', '+1 a dos características diferentes'],
      ['7-9', '+1 a ataques cuerpo a cuerpo o a distancia'],
      ['10-11', 'Tira dos bendiciones en la tabla de tu patrón y elige una para conservar'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    pagina: 'CS1 · pág. 12',
  },
  {
    id: 'bruja',
    nombre: 'Bruja',
    source: 'cs1',
    imagen: img('bruja.webp'),
    resumen:
      'Practicantes de la vieja magia de bosques, pantanos y encrucijadas. Acompañadas por un familiar leal, tejen maldiciones, augurios y conjuros susurrados a la oscuridad.',
    stats: [
      ['Armas', 'Daga, bastón'],
      ['Armadura', 'Gambesón'],
      ['Puntos de golpe', '1d4 por nivel'],
    ],
    habilidades: [
      ['Idiomas', 'Conoces Infernal, Primordial y Silvano.'],
      [
        'Familiar',
        'Tienes un pequeño animal (cuervo, rata o rana) que te sirve lealmente y puede hablar Común. Puede actuar como origen de los conjuros que lanzas para determinar el alcance. Si muere, puedes devolverlo a la vida sacrificando permanentemente 1d4 PG.',
      ],
      [
        'Lanzamiento de conjuros',
        'A nivel 1 conoces tres conjuros de bruja de círculo 1º y aprendes más según la tabla. Lanzamiento con Carisma (CD 10 + círculo). Si fallas, pierdes el conjuro hasta descansar. Con 1 natural, tiras en Percances Diabólicos.',
      ],
    ],
    talentos: [
      ['2', '1/día, teletranspórtate a la ubicación de tu familiar como tu movimiento (duplicado = +1 uso/día)'],
      ['3-7', '+2 a Carisma o +1 a pruebas de lanzamiento de conjuros de bruja'],
      ['8-9', 'Ganas ventaja al lanzar un conjuro conocido que elijas'],
      ['10-11', 'Aprendes un conjuro de bruja adicional de cualquier círculo que puedas lanzar'],
      ['12', 'Elige cualquier talento o +2 puntos a distribuir en características'],
    ],
    conjuros: {
      titulo: 'Conjuros de bruja conocidos',
      filas: [
        [1, 3, '-', '-', '-', '-'],
        [2, 4, '-', '-', '-', '-'],
        [3, 4, 1, '-', '-', '-'],
        [4, 4, 2, '-', '-', '-'],
        [5, 4, 2, 1, '-', '-'],
        [6, 4, 3, 2, '-', '-'],
        [7, 4, 3, 2, 1, '-'],
        [8, 4, 4, 2, 2, '-'],
        [9, 4, 4, 3, 2, 1],
        [10, 4, 4, 4, 2, 2],
      ],
    },
    pagina: 'CS1 · pág. 18',
  },
];

export const cs1DadoVida = {
  'caballero-san-ydris': 6,
  brujo: 6,
  bruja: 4,
};

export const cs1ArmasPermitidas = {
  'caballero-san-ydris': [
    'ballesta',
    'baston',
    'daga',
    'bastarda',
    'cortaesp',
    'larga',
    'montante',
    'garrote',
    'hacha',
    'jabalina',
    'lanza',
    'martillo',
    'maza',
  ],
  brujo: ['ballesta', 'daga', 'larga', 'garrote', 'maza'],
  bruja: ['daga', 'baston'],
};

export const cs1ArmadurasPermitidas = {
  'caballero-san-ydris': null, // todas las armaduras y escudos
  brujo: ['gambeson', 'malla', 'mithral', 'escudo'],
  bruja: ['gambeson'],
};

// Orden de columnas igual a data.js: [Legal, Neutral, Caótico]
export const cs1TitulosNivel = {
  'caballero-san-ydris': [
    ['Árbitro', 'Hermano/Hermana', 'Traidor'],
    ['Ejecutor', 'Exorcista', 'Caído'],
    ['Caballero Mariscal', 'Reverendo Caballero', 'Rompejuramentos'],
    ['Juez', 'Inquisidor', 'Guardia Negro'],
    ['Justiciador', 'Gran Inquisidor', 'Señor Demonio'],
  ],
  brujo: [
    ['Favorecido', 'Elegido', 'Marcado'],
    ['Heraldo', 'Canalizador', 'Zelote'],
    ['Eminente', 'Profetizado', 'Ocultista'],
    ['Exaltado', 'Trascendente', 'Campeón'],
    ['Encarnación', 'Avatar', 'Presagio'],
  ],
  bruja: [
    ['Adivino', 'Chamán', 'Susurrador'],
    ['Vidente lejano', 'Prestidigitador', 'Maleficio'],
    ['Profeta', 'Adivino', 'Bruja/Brujo'],
    ['Sabio', 'Conducto', 'Anciana/Anciano'],
    ['Baba', 'Baba', 'Baba'],
  ],
};

export const cs1Familiares = [
  { id: 'cuervo', nombre: 'Cuervo', desc: 'Ojos agudos y vuelo silencioso sobre los árboles.' },
  { id: 'rata', nombre: 'Rata', desc: 'Se cuela por grietas, túneles y pasadizos cerrados.' },
  { id: 'rana', nombre: 'Rana', desc: 'Anfibia y discreta en pantanos, pozos y cuevas húmedas.' },
];

export const cs1Patrones = [
  {
    id: 'almazzat',
    nombre: 'Almazzat',
    epiteto: 'El Archidemonio de Cabeza de Lobo',
    desc: 'Un archidemonio con cabeza de lobo, seis ojos y seis cuernos. Busca arrebatar las Arenas de las Eras a su padre, Kytheros.',
    notaDuplicados: 'Resultados duplicados de 2 otorgan +1 uso/día.',
    bendiciones: [
      ['2', '1/día, obtienes ventaja en ataques cuerpo a cuerpo durante 3 rondas'],
      ['3-7', 'Aprendes a empuñar 1 arma cuerpo a cuerpo u obtienes +1 en ataques cuerpo a cuerpo'],
      ['8-9', '+2 a Fuerza o Constitución, o +1 al daño cuerpo a cuerpo'],
      ['10-11', 'Ventaja en tiradas de iniciativa (repite si está duplicado)'],
      ['12', 'Elige una bendición de esta tabla o +2 puntos a distribuir en características'],
    ],
  },
  {
    id: 'kytheros',
    nombre: 'Kytheros',
    epiteto: 'El Señor del Tiempo',
    desc: 'El Señor del Tiempo, que contempla todos los futuros posibles. Busca el cumplimiento de todos los destinos tal como fueron trazados.',
    notaDuplicados: 'Resultados duplicados de 2 otorgan +1 uso/día.',
    bendiciones: [
      ['2', '1/día, obligas al MJ a repetir una sola tirada'],
      ['3-7', '+1 a tu CA mediante previsión sobrenatural'],
      ['8-9', '+2 a Fuerza, Destreza o Sabiduría'],
      ['10-11', '3/día, suma tu bonificador de Sabiduría a cualquier tirada (repite si está duplicado)'],
      ['12', 'Elige una bendición de esta tabla o +2 puntos a distribuir en características'],
    ],
  },
  {
    id: 'mugdulblub',
    nombre: 'Mugdulblub',
    epiteto: 'El Cieno Anciano',
    desc: 'Un cieno primordial que se filtra entre las grietas de la memoria y la oscuridad entre las estrellas. Busca la disolución de toda forma física.',
    notaDuplicados: 'Resultados duplicados de 2 otorgan +1 uso/día.',
    bendiciones: [
      ['2', '1/día, te conviertes en un charco de baba reptante durante 3 rondas'],
      ['3-7', 'Maximizas 2 tiradas de dados de PG (pasadas o futuras)'],
      ['8-9', '+2 a Destreza o Constitución'],
      ['10-11', 'Inmunidad a 1 tipo de daño: ácido, frío o veneno (repite si ya tienes las tres)'],
      ['12', 'Elige una bendición de esta tabla o +2 puntos a distribuir en características'],
    ],
  },
  {
    id: 'shune',
    nombre: 'Shune la Vil',
    epiteto: 'La Madre Bruja',
    desc: 'Diosa y Madre Bruja que habla a sus hijos en el parpadeo de las velas y el chasquido de huesos secos. Busca secretos ocultos y saberes perdidos.',
    notaDuplicados: 'Resultados duplicados de 2 otorgan +1 uso/día.',
    bendiciones: [
      ['2', '1/día, lees la mente de una criatura que toques durante 3 rondas'],
      ['3-7', 'Aprendes un conjuro de mago de círculo ≤ mitad de tu nivel (mín. 1); lo lanzas con Inteligencia'],
      ['8-9', '+2 a Destreza o Inteligencia'],
      ['10-11', '+1 PX cada vez que descubres un secreto valioso o significativo'],
      ['12', 'Elige una bendición de esta tabla o +2 puntos a distribuir en características'],
    ],
  },
  {
    id: 'titania',
    nombre: 'Titania',
    epiteto: 'Reina de los Feéricos',
    desc: 'La voluble Reina de los Feéricos, que ve la existencia como un sueño caprichoso lleno de drama. Busca picardía, belleza y arte.',
    notaDuplicados: 'Resultados duplicados de 2 otorgan +1 uso/día; repite 10-11 si está duplicado.',
    bendiciones: [
      ['2', '1/día, hipnotizas a una criatura de NV 5 o menos durante 3 rondas'],
      ['3-7', 'Aprendes a empuñar arco largo o ganas +1 en ataques a distancia'],
      ['8-9', '+2 a Destreza o Carisma'],
      ['10-11', 'Los conjuros hostiles dirigidos contra ti siempre se lanzan con desventaja (difíciles de lanzar)'],
      ['12', 'Elige una bendición de esta tabla o +2 puntos a distribuir en características'],
    ],
  },
  {
    id: 'hombre-sauce',
    nombre: 'El Hombre Sauce',
    epiteto: 'Señor de las Pesadillas',
    desc: 'Un ser fantasmal y alargado que acecha bosques brumosos y observa desde el borde de las pesadillas. Busca miedo.',
    notaDuplicados: 'Resultados duplicados de 2 y 10-11 otorgan +1 uso/día.',
    bendiciones: [
      ['2', '1/día, te teletransportas a un lugar hasta alcance lejos que puedas ver como tu movimiento'],
      ['3-7', '+1 a ataques cuerpo a cuerpo o a distancia'],
      ['8-9', '+2 a Fuerza o Destreza'],
      ['10-11', '1/día, obligas a una criatura cercana a hacer una prueba de moral, aunque sea inmune'],
      ['12', 'Elige una bendición de esta tabla o +2 puntos a distribuir en características'],
    ],
  },
];

export const cs1Trasfondos = [
  ['Ermitaño', 'La naturaleza (y sus criaturas) son tu familia.'],
  ['Paria', 'Fuiste expulsado por delitos reales o supuestos.'],
  ['Nacido del bosque', 'Te encontraron en el hueco de un roble.'],
  ['Amnésico', 'Tu pasado es una neblina, pero algunos recuerdos regresan.'],
  ['Embrujado', 'Un espíritu inquieto quiere algo de ti.'],
  ['Fugitivo', 'Un salvador anónimo te ayudó a desaparecer.'],
  ['Tocado por los feéricos', 'Un hada se hizo amiga tuya en la infancia.'],
  ['Nacido de brujas', 'Quemaron a tu madre, pero te perdonaron la vida.'],
  ['Recolector', 'Sabes distinguir lo comestible de lo mortal.'],
  ['Redentor', 'Debes redimir el nombre de tu familia.'],
  ['Marcado', 'Llevas una marca sobrenatural. ¿Es una maldición o un don?'],
  ['Sacrificio', 'Ibas a ser sacrificado en un ritual, pero escapaste.'],
  ['Abandonado', 'Te dejaron atrás, pero te negaste a morir.'],
  ['Caído', 'Caíste en desgracia. ¿Lo expiarás o lo abrazarás?'],
  ['Atraído', 'Escuchas una llamada susurrada y la sigues.'],
  ['Asceta', 'La gente te teme, pero acude a ti buscando guía.'],
  ['Niño lobo', 'Hace mucho tiempo entraste a la ciudad vistiendo pieles.'],
  ['Sanador', 'Comprendes cómo se entrelazan la vida y la muerte.'],
  ['Elegido', 'Un ser sobrenatural te seleccionó con un propósito.'],
  ['Nacido de demonio', 'Un antepasado tuyo es un demonio poderoso.'],
];

// Los 10 conjuros del manual básico que también forman parte de la lista de Bruja
export const cs1SharedSpellCircles = {
  'hechizar-persona': 1,
  'alterar-propio-aspecto': 2,
  augurio: 2,
  invisibilidad: 2,
  adivinacion: 3,
  'hablar-con-los-muertos': 3,
  'puerta-dimensional': 4,
  polimorfar: 4,
  escudrinar: 5,
  'cambio-de-forma': 5,
};

export const cs1Percances = {
  '1-3': [
    ['1', '¡Diablería! Tira dos veces más y combina ambos efectos (repite cualquier 1).'],
    ['2', '¡Marchitarse! Tu cuerpo se reseca y sufres 1d6 de daño por círculo del conjuro.'],
    ['3', '¡Tritón! Te transformas en un pequeño tritón de 1 PG durante 3 rondas; no puedes lanzar conjuros.'],
    ['4', '¡La mirada siniestra de Shune! No puedes lanzar este conjuro ni otro elegido al azar durante 1 semana.'],
    ['5', '¡Hadas ladronas! Un grupo de hadas traviesas roba una pieza aleatoria de tu equipo y desaparece.'],
    ['6', '¡Telarañas! Telarañas espectrales envuelven tus manos; no puedes lanzar este conjuro durante 1 semana.'],
    ['7', '¡Carcajadas! Caes al suelo riendo de forma incontrolable durante 3 rondas.'],
    ['8', '¡Doble problema! Pierdes la capacidad de lanzar un conjuro aleatorio que conozcas hasta completar un descanso.'],
    ['9', '¡Gas de pantano! Un cubo de tamaño cerca de gas sulfuroso te rodea durante 3 rondas; quien termine su turno dentro queda cegado y sufre 1d6 de daño.'],
    ['10', '¡Murciélago! Un murciélago furioso se aferra a tu rostro; quedas cegado durante 3 rondas o hasta usar una acción para quitártelo.'],
    ['11', '¡Sal! Aparece a tu alrededor un anillo de sal que no puedes tocar ni cruzar hasta que algo externo lo rompa.'],
    ['12', '¡Sifón! Sufres desventaja al lanzar conjuros del mismo círculo o inferior durante 10 rondas.'],
  ],
  '4-5': [
    ['1', '¡Torbellino! Tira dos veces más y combina ambos efectos (repite cualquier 1).'],
    ['2', '¡Ruina! La magia oscura te consume y sufres 1d8 de daño por círculo del conjuro.'],
    ['3', '¡Mente podrida! Olvidas permanentemente un conjuro aleatorio que conozcas.'],
    ['4', '¡El Hombre Sauce! Invocas al Hombre Sauce furioso contigo a rango cerca durante 1d6 rondas.'],
    ['5', '¡Malditos diablillos! Diablillos chillones roban 3 piezas aleatorias de tu equipo y huyen volando.'],
    ['6', '¡Explosión de relámpago! Una descarga arcana inflige 3d6 de daño a ti y a todas las criaturas a rango cerca.'],
    ['7', '¡Hierro frío! Púas etéreas de hierro frío te atraviesan: sufres 2d6 de daño y quedas paralizado durante 2 rondas.'],
    ['8', '¡Madre de la Noche! Desagradas a la Madre Oscura y pierdes este conjuro hasta que logres expiar tu falta.'],
    ['9', '¡Catatonia! Quedas con la mirada perdida y sin poder actuar durante 1 hora.'],
    ['10', '¡Lengua de perro! Tu lengua cuelga cada vez que intentas lanzar conjuros de un círculo elegido al azar, arruinándolos hasta completar un descanso.'],
    ['11', '¡Palos de violín! Sufres desventaja al lanzar cualquier conjuro durante 10 rondas.'],
    ['12', '¡Némesis! En algún lugar del mundo nace un niño que crecerá hasta convertirse en tu enemigo jurado y poderoso.'],
  ],
};

export const cs1TesoroDiabolico = [
  ['1', 'Hueso tallado', 'Se enciende en llamas 1/día durante 1d4 rondas.'],
  ['2', 'Globo ocular', 'Repele insectos y arañas a rango melee.'],
  ['3', 'Ídolo lobo', 'Flota en el aire en el punto exacto donde se coloque.'],
  ['4', 'Rosa seca', 'Gira lentamente hacia el norte cuando nadie la toca.'],
  ['5', 'Diablillo en escabeche', 'Atrae criaturas demoníacas hacia su ubicación.'],
  ['6', 'Manojo de salvia', 'Quien lo sostiene no puede mentir a sabiendas.'],
  ['7', 'Pica de hierro frío', 'Te permite percibir por el olfato si algo es venenoso.'],
  ['8', 'Cráneo deformado', 'Gotea sangre oscura en presencia de no-muertos.'],
  ['9', 'Espejo roto', 'Canta una nana inquietante cada vez que se sacude.'],
  ['10', 'Dedo cortado', 'Pertenece a una bruja que hará lo necesario por recuperarlo.'],
  ['11', 'Vela negra', 'Provoca dolor y repulsión a las criaturas feéricas.'],
  ['12', 'Cabeza reducida', 'Puede abrir una puerta de un solo sentido al Infierno una única vez.'],
  ['13', 'Anillo de margaritas', 'Permite contener la respiración durante 1 hora.'],
  ['14', 'Símbolo impío', 'Un demonio le debe un favor al portador.'],
  ['15', 'Llave oxidada', '1/día, otorga inmunidad al fuego durante 1d4 rondas.'],
  ['16', 'Frasco de sangre', 'Se aleja lentamente arrastrándose por sí solo si se suelta.'],
  ['17', 'Medallón descolorido', '1/día, permite leer brevemente la mente de una criatura cercana.'],
  ['18', 'Bolsa de dientes', 'No puede ser aplastada ni rasgada por ningún medio.'],
  ['19', 'Flauta de pan', 'Pesa tanto como un yunque cuando nadie la lleva encima.'],
  ['20', 'Cerebro en un frasco', 'Provoca dudas y vacilación en los demonios que lo ven.'],
];

export const cs1MagicItems = [
  {
    id: 'cs1-espada-esmeralda',
    nombre: 'Espada Esmeralda',
    source: 'cs1',
    desc: 'Una espada bastarda de hoja verde traslúcida grabada con hojas de roble y enredaderas.',
    rasgos: [
      'Facultad. Es una espada bastarda +2.',
      'Mientras la empuñas, puedes hablar y comunicarte con animales salvajes.',
    ],
  },
  {
    id: 'cs1-pudre-ruina',
    nombre: 'Pudre-Ruina',
    source: 'cs1',
    desc: 'Una espada larga de acero manchado de herrumbre verdosa que huele a pantano.',
    rasgos: [
      'Facultad. Es una espada larga +1.',
      '1/día, al tocar un objeto metálico no mágico de hasta el tamaño de una puerta, lo oxida instantáneamente hasta convertirlo en polvo.',
    ],
  },
  {
    id: 'cs1-baston-ynnith',
    nombre: 'Bastón Ynnith',
    source: 'cs1',
    desc: 'Un nudoso bastón de roble antiguo coronado por plumas talladas de búho.',
    rasgos: [
      'Facultad. Es un bastón +1.',
      '1/día, puedes invocar un búho gigante que te sirve lealmente durante 5 rondas.',
    ],
  },
  {
    id: 'cs1-varita-rayo-lunar',
    nombre: 'Varita de Rayo Lunar',
    source: 'cs1',
    desc: 'Una vara fina de madera plateada fría al tacto.',
    rasgos: [
      'Facultad. Puede ser utilizada por cualquier lanzador de conjuros para lanzar el conjuro rayo lunar.',
      'Se agita suavemente en tu mano siempre que haya un licántropo a rango cerca.',
    ],
  },
  {
    id: 'cs1-collar-colibri-dorado',
    nombre: 'Collar de Colibrí Dorado',
    source: 'cs1',
    desc: 'Un delicado colgante de oro con forma de colibrí suspendido en vuelo.',
    rasgos: [
      'Facultad. 1/día, obtienes ventaja en una prueba de Destreza.',
    ],
  },
  {
    id: 'cs1-corazon-hendido',
    nombre: 'Corazón Hendido',
    source: 'cs1',
    desc: 'Un rubí carmesí del tamaño de un puño tallado con forma de corazón latiendo con calor interno.',
    rasgos: [
      'Facultad. Mientras lo portes, eres inmune al fuego y obtienes +2 a Fuerza y +2 a Carisma.',
      'Maldición. Te ganas la enemistad jurada del dralech Tzakoru, que te perseguirá para reclamar la gema.',
    ],
  },
  {
    id: 'cs1-daga-rayo-de-ira',
    nombre: 'Daga Rayo de Ira',
    source: 'cs1',
    desc: 'Una daga curva de obsidiana veteada con filamentos rojizos.',
    rasgos: [
      'Facultad. Es una daga +1.',
      'Maldición. Cualquiera que intente arrebatar esta daga a su poseedor anterior (esté vivo o muerto) sufre 1d100 de daño.',
    ],
  },
];

export const cs1CrepusculoRumores = [
  ['1', 'Un monstruo terrible acecha las orillas del Lago Negro y arrastra botes enteros hacia el fondo.'],
  ['2', 'Un sacerdote loco conocido como el Padre de la Podredumbre predica en las ruinas del pantano.'],
  ['3', 'Los Caballeros de San Ydris patrullan los caminos buscando herejes, pero algunos de ellos esconden pactos oscuros.'],
  ['4', 'Si ves un árbol con ramas que parecen dedos largos moverse sin viento, corre: es el Hombre Sauce.'],
  ['5', 'Las brujas del bosque se reúnen en luna llena alrededor de piedras antiguas para comerciar secretos por recuerdos.'],
  ['6', 'Una corona de esmeraldas y un arma feérica descansan en un túmulo hundido entre los juncos.'],
  ['7', 'El agua de ciertos estanques del pantano cambia a quienes la beben, dándoles ojos de pez o piel gomosa.'],
  ['8', 'Un pueblo entero desapareció tras una noche de campanas sumergidas y lluvia de ranas.'],
  ['9', 'Dicen que el rubí llamado Corazón Hendido fue escondido en el Crepúsculo por un caballero traidor.'],
  ['10', 'Un viejo cieno primordial duerme bajo las colinas fangosas y sus cultistas buscan despertarlo.'],
];

// Tabla de Zona de Encuentro (d8) -> categoría
export const cs1CrepusculoZonas = {
  Bosque: ['Demonio', 'Demonio', 'Animal', 'Animal', 'Animal', 'Personas', 'Personas', 'Acuático'],
  Pantano: ['Demonio', 'Demonio', 'Acuático', 'Acuático', 'Animal', 'Animal', 'Personas', 'Personas'],
  Camino: ['Personas', 'Personas', 'Personas', 'Animal', 'Animal', 'Demonio', 'Demonio', 'Acuático'],
  Agua: ['Acuático', 'Acuático', 'Acuático', 'Acuático', 'Animal', 'Demonio', 'Demonio', 'Personas'],
};

export const cs1CrepusculoEncuentros = {
  Acuático: [
    '1d4 Bagres Mutantes* al acecho bajo aguas turbias',
    '1d6 Pirañas gigantes atraídas por sangre o salpicaduras',
    '1 Exudado de Icor* deslizándose sobre troncos sumergidos',
    '1d4 Bogthorns* camuflados entre raíces inundadas',
    '1 Plogrina Bittermold* con 1d4 Bittermolds* recolectando algas',
    '1 Cocodrilo gigante dormitando en un banco de lodo',
    '1d6 Ranas gigantes hambrientas rodeando un bote varado',
    '1 Hidra o serpiente lacustre emergiendo entre la niebla',
  ],
  Animal: [
    '2d4 Murciélagos de Alquitrán* atraídos por cualquier llama abierta',
    '1d6 Lobos famélicos siguiendo el rastro del grupo',
    '1d4 Skrells* saltando entre las copas de los árboles',
    '1 Jabalí gigante furioso defendiendo su territorio',
    '1d6 Cuervos gigantes observando en silencio (posibles espías de bruja)',
    '1 Araña gigante tejiendo una red entre dos robles muertos',
    '1 Oso pardo herido con una flecha de plata en el costado',
    '1 Ciervo blanco espectral que huye hacia unas ruinas cercanas',
  ],
  Demonio: [
    '1d4 Hexlings* susurrando nombres falsos desde la bruma',
    '1d6 Diablillos traviesos intentando robar antorchas o raciones',
    '1d4 Bittermolds* cargando un ídolo chorreante de icor',
    '1 Dralech* buscando víctimas dignas para su hacha de hueso',
    '1 Demonio de Médula* devorando restos junto a un árbol hueco',
    '1d4 Sabuesos infernales rastreando a un fugitivo',
    '1 Bruja anciana con su familiar ofreciendo un trato sospechoso',
    'El Hombre Sauce* observando desde el borde de la luz de la antorcha',
  ],
  Personas: [
    '1d4 Caballeros de San Ydris† patrullando a caballo',
    '1d6 Aulladores* reuniendo leña para un ritual nocturno',
    'Gordock Breeg* acompañado de 1d4 mercenarios curtidos',
    '1d4 Leñadores asustados que huyen de algo en el bosque',
    '1d6 Cultistas encapuchados cantando letanías a Mugdulblub',
    '1 Mercader ambulante con carro atascado en el barro',
    '1d4 Bandidos emboscados tras un tronco caído',
    '1 Ermitaño ciego que advierte sobre un peligro inminente',
  ],
};
