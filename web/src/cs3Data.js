// Contenido de "Pergamino Maldito #3: Sol de Medianoche" (Cursed Scroll #3: Midnight Sun)
// Adaptado y normalizado a la terminología de Sombraoscura 0.6b.
const base = import.meta.env.BASE_URL;
const img = (n) => `${base}img/${n}`;

export const cs3Clases = [
  {
    id: 'lobo-de-mar',
    nombre: 'Lobo de Mar',
    source: 'cs3',
    imagen: img('lobo-de-mar.webp'),
    resumen:
      'Asaltantes marinos que surcan las islas en drakkars con mascarones de dragón en busca de botín. Fieros berserkers y doncellas escuderas que anhelan complacer a los Dioses Antiguos con una muerte valerosa.',
    stats: [
      ['Armas', 'Daga, gran hacha, hacha de mano, arco largo, espada larga, lanza'],
      ['Armadura', 'Gambesón (cuero), cota de malla, escudos'],
      ['Puntos de golpe', '1d8 por nivel'],
    ],
    habilidades: [
      [
        'Navegante',
        'Tienes ventaja en las pruebas relacionadas con pilotar y tripular embarcaciones.',
      ],
      [
        'Dioses Antiguos',
        'Cada día tras descansar, alineas tu propósito con un Dios Antiguo hasta tu próximo descanso: Odín (recuperas 1d4 PG al matar a un enemigo), Freya (ganas una ficha de suerte si no tienes; al usarla sumas +1d6 a la tirada) o Loki (ventaja al mentir, moverte en sigilo y esconderte).',
      ],
      [
        'Muro de Escudos',
        'Si empuñas un escudo, puedes usar tu acción para adoptar una postura defensiva. Tu CA pasa a ser 20 durante este tiempo.',
      ],
    ],
    talentos: [
      ['2', '1/día, entrar en frenesí berserker: inmune al daño durante 3 asaltos (duplicado = +1 uso/día)'],
      ['3-6', 'Tus ataques infligen +1 de daño'],
      ['7-9', '+2 a Fuerza o Constitución, o +1 a los ataques'],
      ['10-11', 'Dualidad: elige dos efectos distintos de los Dioses Antiguos cada día (duplicado = repetir)'],
      ['12', 'Elige un talento o reparte +2 puntos entre tus características'],
    ],
    pagina: 'CS3 · pág. 10',
  },
  {
    id: 'vidente',
    nombre: 'Vidente',
    source: 'cs3',
    imagen: img('vidente.webp'),
    resumen:
      'Aciagos adivinos que huelen a humo y sangre. Desentrañan los susurros de los dioses leyendo las runas, los huesos y las estrellas, moldeando el destino a su voluntad.',
    stats: [
      ['Armas', 'Daga, bastón, lanza'],
      ['Armadura', 'Gambesón (cuero)'],
      ['Puntos de golpe', '1d6 por nivel'],
    ],
    habilidades: [
      [
        'Destinado',
        'Siempre que utilices una ficha de suerte, añade 1d6 a la tirada.',
      ],
      [
        'Presagio',
        '3 veces al día, puedes hacer una prueba de Sabiduría CD 9. Si tienes éxito, obtienes una ficha de suerte (máximo 1 a la vez).',
      ],
      [
        'Lanzamiento de conjuros',
        'Lanzas conjuros de vidente usando Sabiduría (CD 10 + círculo). A nivel 1 conoces un conjuro de círculo 1º y aprendes más según la tabla. Si fallas, pierdes el conjuro hasta descansar. Con un 1 natural, no puedes lanzarlo hasta cumplir la Penitencia del Vidente.',
      ],
    ],
    talentos: [
      ['2', 'Aprende un conjuro adicional de vidente de cualquier círculo que puedas lanzar'],
      ['3-6', 'Obtén un uso adicional de tu talento Presagio cada día'],
      ['7-9', '+2 a Sabiduría o Carisma, o +1 a las pruebas de lanzamiento de conjuros'],
      ['10-11', 'Aumenta la categoría del dado de tu talento Destinado en un paso (ej. d6 a d8)'],
      ['12', 'Elige un talento o reparte +2 puntos entre tus características'],
    ],
    conjuros: {
      titulo: 'Conjuros de vidente conocidos',
      filas: [
        [1, 1, '-', '-', '-', '-'],
        [2, 2, '-', '-', '-', '-'],
        [3, 2, 1, '-', '-', '-'],
        [4, 2, 2, '-', '-', '-'],
        [5, 2, 2, 1, '-', '-'],
        [6, 2, 2, 2, '-', '-'],
        [7, 2, 2, 2, 1, '-'],
        [8, 2, 2, 2, 2, '-'],
        [9, 2, 2, 2, 2, 1],
        [10, 2, 2, 2, 2, 2],
      ],
    },
    pagina: 'CS3 · págs. 12–13',
  },
];

export const cs3DadoVida = {
  'lobo-de-mar': 8,
  vidente: 6,
};

export const cs3ArmasPermitidas = {
  'lobo-de-mar': ['daga', 'hacha', 'hachamano', 'arcolargo', 'larga', 'lanza'],
  vidente: ['daga', 'baston', 'bastoncs3', 'lanza'],
};

export const cs3ArmadurasPermitidas = {
  'lobo-de-mar': ['gambeson', 'malla', 'escudo', 'escudoredondo'],
  vidente: ['gambeson'],
};

// Títulos por tramo de nivel (1-2, 3-4, 5-6, 7-8, 9-10): [Legal, Neutral, Caótico]
export const cs3TitulosNivel = {
  'lobo-de-mar': [
    ['Hombre libre', 'Vagabundo', 'Chusma'],
    ['Guerrero/Escudera', 'Explorador', 'Asaltante'],
    ['Thane', 'Aventurero', 'Despojador'],
    ['Jarl', 'Renombrado', 'Conquistador'],
    ['Rey / Reina', 'Legendario', 'Usurpador'],
  ],
  vidente: [
    ['Guía', 'Adivino', 'Bruja de aldea'],
    ['Salmista', 'Cantor', 'Susurrador'],
    ['Lector de runas', 'Lector estelar', 'Lector de huesos'],
    ['Sabio', 'Bendito', 'Temido'],
    ['Vidente de Odín', 'Vidente de Freya', 'Vidente de Loki'],
  ],
};

// Penitencia del Vidente — CS3 pág. 13
export const cs3PenitenciaVidente = [
  ['1º', 'Renuncia temporalmente a 1d4 PG (mínimo te quedas con 1 PG); regresan en una semana.'],
  ['2º', 'Reduce temporalmente tu puntuación de SAB en 2 puntos; regresa en dos semanas.'],
  ['3º', 'Sacrifica 1 punto permanente de Carisma; nunca regresa.'],
  ['4º', 'Hunde ritualmente en el mar un drakkar en llamas.'],
  ['5º', 'Sacrifica ritualmente 9 vidas humanoides.'],
];

// Los Dioses Antiguos — CS3 pág. 17
export const cs3Deidades = [
  {
    nombre: 'Odín',
    al: 'Legal',
    source: 'cs3',
    detalle: 'El Padre de Todos. Valora la fuerza y el ingenio; sus cuervos gemelos espían sueños y recuerdos. Los guerreros dignos festejan en el Valhalla.',
    bendicionLobo: 'Recuperas 1d4 PG cada vez que matas a un enemigo.',
  },
  {
    nombre: 'Freya',
    al: 'Neutral',
    source: 'cs3',
    detalle: 'Diosa del amor y del odio, Reina de las Doncellas Escuderas y Primera Vidente. Deposita sus presagios en los huesos, la sangre y las vísceras.',
    bendicionLobo: 'Ganas una ficha de suerte si no tienes ninguna. Cada vez que uses una ficha de suerte, añade 1d6 a tu tirada.',
  },
  {
    nombre: 'Loki',
    al: 'Caótico',
    source: 'cs3',
    detalle: 'El Embaucador que triunfa mediante el ingenio y la astucia. El lobo disfrazado con piel de cordero; sus devotos no anhelan el Valhalla.',
    bendicionLobo: 'Tienes ventaja en las pruebas para mentir, moverte en sigilo y esconderte.',
  },
];

// 20 Trasfondos Nórdicos — CS3 pág. 15
export const cs3Trasfondos = [
  ['Liberto', 'Fuiste un esclavo (thrall), pero lograste escapar o ganaste tu libertad.'],
  ['Desplazado', 'Huiste después de que un jarl rival arrasara tu aldea.'],
  ['Criminal', 'Fuiste desterrado de tu aldea natal por un grave delito.'],
  ['Errante', 'Aún no has encontrado un jarl digno de tu lealtad incondicional.'],
  ['Agricultor', 'Trabajas la tierra y conoces todas las plantas y ciclos de cultivo.'],
  ['Ganadero', 'Tienes un instinto natural y afinidad con toda clase de animales.'],
  ['Cazador', 'Sabes cómo moverte en silencio por las tierras salvajes y rastrear presas.'],
  ['Pescador', 'Conoces a fondo las criaturas del océano y sus antiguas leyendas.'],
  ['Ejecutor', 'Haces cumplir con firmeza la ley del jarl en tu asentamiento.'],
  ['Comerciante', 'Tienes contactos mercantiles y de confianza en cada aldea.'],
  ['Artesano', 'Puedes confeccionar y reparar cualquier utensilio u objeto práctico.'],
  ['Fabricante de arcos', 'Puedes construir y reparar cualquier arco o flecha.'],
  ['Aprendiz de vidente', 'Conoces los primeros rudimentos de las artes místicas.'],
  ['Constructor naval', 'Sabes construir y reparar drakkars y botes de remos.'],
  ['Herrero', 'Armas, armaduras, herraduras: forjas todo lo que requiera metal.'],
  ['Viajero lejano', 'Conoces a gentes de tierras remotas y sus singulares costumbres.'],
  ['Escaldo', 'Eres poeta y custodias en tu memoria todas las baladas ancestrales.'],
  ['Linaje heroico', 'Desciendes en línea directa de un legendario guerrero del norte.'],
  ['Cuna noble', 'Eres vástago de un (1d6: 1-5. jarl, 6. rey nórdico).'],
  ['Sangre divina', 'Por tus venas corre la estirpe de un dios; una señal lo atestigua.'],
];

// Nuevo Equipo — CS3 pág. 20 (precios en mc: 1 mo = 100)
export const cs3Armas = [
  { id: 'hachamano', nombre: 'Hacha de mano', precio: 200, tipo: 'CC/AD', alc: 'Melee/Cerca', dado: '1d6', prop: 'Sutil, Arrojadiza', source: 'cs3' },
  { id: 'bastoncs3', nombre: 'Bastón nórdico', precio: 200, tipo: 'CC', alc: 'Melee', dado: '1d6', prop: 'A dos manos, Destrucción (destruirlo anula 1 impacto CC)', source: 'cs3' },
];

export const cs3Armaduras = [
  { id: 'escudoredondo', nombre: 'Escudo redondo', precio: 1500, espacios: 1, bonus: 2, escudo: true, prop: '+2 CA · ocupa una mano · Destrucción (destruirlo anula 1 impacto CC)', source: 'cs3' },
];

// Embarcaciones — CS3 pág. 21
export const cs3Embarcaciones = [
  { nombre: 'Galeón', coste: '1.000 po', vel: 8, navegable: 'Sí', prop: 'Remos, armas (4 ballestas pesadas 2d8), CA 15, 70 PG' },
  { nombre: 'Drakkar', coste: '500 po', vel: 9, navegable: 'Sí', prop: 'Remos, porteo, CA 12, 40 PG' },
  { nombre: 'Balsa', coste: '40 po', vel: 2, navegable: 'No', prop: 'Porteo, CA 10, 5 PG' },
  { nombre: 'Bote de remos', coste: '200 po', vel: 4, navegable: 'No', prop: 'Porteo, CA 12, 10 PG' },
  { nombre: 'Velero', coste: '700 po', vel: 8, navegable: 'Sí', prop: 'CA 15, 60 PG' },
];

// Juramentos — CS3 pág. 22
export const cs3Juramentos = [
  [
    'Digno',
    '«Juro arrojar el botín más valioso de mi próxima incursión al mar como ofrenda a Odín.»',
    'Gana 1 PG permanentemente',
    'Pierde 1d4 PG permanentemente',
  ],
  [
    'Poderoso',
    '«Juro degollar al jarl que ordenó el saqueo de mi aldea y beber hidromiel en su cráneo.»',
    'Gana 1d4 PG o +1 a una característica a tu elección permanentemente',
    'Pierde 1d6 PG permanentemente o sufre -2 a una característica al azar',
  ],
  [
    'Legendario',
    '«¡Juro liberar el alma de mi hermano del reino de Loki para que alcance el Valhalla!»',
    'Gana 1d6 PG o +2 a una característica a tu elección permanentemente',
    'Pierde 1d8 PG permanentemente o sufre -3 a una característica al azar',
  ],
];

// ¡Refuerzos! (Desafío Nivel 0, d20) — CS3 pág. 23
export const cs3Refuerzos = [
  'Está atrapado en la telaraña de una araña gigante (¡la araña regresa en 1d4 asaltos!).',
  'Se estrella a través del techo desplomándose al suelo y se pone en pie, extrañamente ileso.',
  'Está encerrado en un armario carcomido repleto de ropas completamente pasadas de moda.',
  'Está atado de pies y manos a una soga que cuelga de un gancho de hierro en el techo.',
  'Entra corriendo aterrorizado mientras es perseguido por una criatura de encuentro aleatorio.',
  'Está metido dentro de un barril de arenques en salmuera; el hedor que desprende es insoportable.',
  'Es arrojado de golpe a través de un portal extraplanar que se cierra de golpe a su espalda.',
  'Excava frenéticamente con las uñas para salir de una fosa poco profunda en el suelo.',
  'Está atrapado dentro de un espejo encantado que lo libera en pedazos al romperse.',
  'Es el único superviviente aterrado de otra partida anterior de exploradores de nivel 0.',
  'Activó una trampa de teletransporte en algún lugar lejano y acaba de materializarse.',
  'Es una «estatua» cuya petrificación mágica finalmente se disipa tras muchos años.',
  'Está de pie estupefacto justo detrás de la siguiente puerta que abren los PJs.',
  'Está inmovilizado en la pared por un par de grilletes herrumbrosos con cadenas cortas.',
  'Está atado a un espetón giratorio sobre una hoguera; el cocinero caníbal no tardará en volver.',
  'Llega corriendo y tropezando ruidosamente por el pasillo, pareciendo al inicio un monstruo.',
  'Es un fugitivo solitario que acaba de escapar de un grupo de prisioneros encerrados.',
  'Tomó un desvío equivocado en el sendero hacia la aldea y continuó caminando sin rumbo.',
  '¡Está infiltrado entre los enemigos de la sala, disfrazado como uno de ellos!',
  '¡Llega directo desde la aldea más cercana! Obtiene +1 objeto de equipo al azar.',
];

// Las Islas de Andrik — Estaciones, Viento, Encuentros, Rumores y Botín (CS3 págs. 3, 38, 68)
export const cs3Andrik = {
  viento: [
    ['2', 'Tempestad', 'Tempestad'],
    ['3-5', 'Impetuoso', 'Racheado'],
    ['6-9', 'Racheado', 'Brisa'],
    ['10-11', 'Brisa', 'Brisa'],
    ['12', 'Calma', 'Calma'],
  ],
  zonasEncuentro: [
    // [d8, Mar, Río, Montaña, Bosque]
    ['1', 'Acuático', 'Acuático', 'Volador', 'Caminante'],
    ['2', 'Acuático', 'Acuático', 'Volador', 'Caminante'],
    ['3', 'Acuático', 'Caminante', 'Volador', 'Caminante'],
    ['4', 'Acuático', 'Caminante', 'Volador', 'Caminante'],
    ['5', 'Acuático', 'Caminante', 'Caminante', 'Caminante'],
    ['6', 'Volador', 'Volador', 'Caminante', 'Volador'],
    ['7', 'Volador', 'Gente', 'Caminante', 'Gente'],
    ['8', 'Gente', 'Gente', 'Gente', 'Gente'],
  ],
  encuentros: {
    acuatico: [
      'Serpiente marina*',
      '1d4 ninfas del mar*',
      '1d4 tiburones',
      'Hidra',
      '1d4 orcas*',
      'Bruja marina',
      '1d4 mantarrayas gigantes',
      '2d6 tritones',
    ],
    volador: [
      'Gran dragón*',
      'Dragón menor*',
      'Fantasma',
      '1d4 fuegos fatuos',
      '2d4 murciélagos aguijón',
      '1d6 murciélagos gigantes',
      '1d4 hadas',
      '2d4 buitres',
    ],
    caminante: [
      'Lobo invernal',
      '2d4 lobos',
      '1d4 draugr*',
      'Bruja de la espesura',
      'Troll',
      'Oso pardo',
      'Treant',
      'Dríade',
    ],
    gente: [
      'Asaltantes (3d6 berserkers N en un drakkar)',
      '1d4 dverg*',
      '1d4 elfos',
      '2d6 bandidos',
      '1d8 campesinos',
      '2d6 nórdicos*',
      '1d4 oráculos*',
      'Valquiria*',
    ],
  },
  rumores: [
    'Una anciana sabia vive en una gran isla boscosa hacia el sur.',
    'Los dioses han transmitido un funesto presagio al vidente de Valthis.',
    'Un rey lobo de mar reposa en algún lugar dentro de las cuevas marinas.',
    'Una serpiente marina de escamas plateadas acecha en las aguas del sur.',
    'Enanos herméticos construyen ciudades increíbles en las montañas.',
    'Las ninfas del mar no dañarán a un músico talentoso.',
    'Hay lugares mágicos ocultos en los bosques perdidos de las islas.',
    'Los espíritus de Freya protegen las tumbas de guerreros caídos.',
    'Un oso inteligente ronda las colinas al sur de Skargat.',
    'Hay dos puertas hacia Alfheim; una es verde y la otra es azul.',
  ],
  botinLoboDeMar: [
    'Un símbolo sagrado de un león de plata en una cadena trenzada (10 po).',
    'Un incensario de plata repleto de virutas de mirra aromática (20 po).',
    'Un rollo de oraciones ilustrado en tinta en un tubo de plata maciza (30 po).',
    'Ropajes de seda blanca con bordados en hilo de oro (40 po).',
    'Una daga ondulada de plata con pomo en forma de luna creciente (50 po).',
    'Un cuenco de agua bendita de cobre martilleado con incrustaciones de plata (60 po).',
    'Una estatuilla de oro y mármol de una dama solemne (70 po).',
    'Un cáliz de plata engastado con un rubí en talla de diamante (80 po).',
    'Un cofre de monedas de oro acuñadas con la efigie de un emperador difunto (90 po).',
    'Seis pesados candelabros de oro bruñido (100 po).',
    'Un sagrario antiguo de plata engastado con esmeraldas ovaladas (110 po).',
    'Un grueso anillo de oro con un zafiro tallado como sello heráldico (120 po).',
    'Una bandeja de oro con el relieve de un sol radiante de plata (130 po).',
    'Un guantelete de filigrana de oro salpicado con decenas de perlas (140 po).',
    'Una pesada estatua de un ángel fundida en oro macizo (150 po).',
    'Una calavera de oro tachonada de pequeños zafiros (160 po).',
    'Un relicario pesado de oro con huesos sagrados en su interior (170 po).',
    'Un símbolo sagrado de un yunque de mitral en una cadena maciza (180 po).',
    'Una rosa de oro de Santa Terragnis moteada con rubíes (190 po).',
    'Un orbe y una cruz de oro con hileras de diminutos diamantes (200 po).',
  ],
};

// Encuentros en el Mar Ártico (d100) — CS3 págs. 26–27
export const cs3MarArtico = [
  { min: 1, max: 1, rango: '01', texto: 'Un kraken emerge de las profundidades abisales y ataca durante 1 asalto.' },
  { min: 2, max: 3, rango: '02-03', texto: 'Dos osos polares que nadan en el mar intentan abordar el barco.' },
  { min: 4, max: 5, rango: '04-05', texto: 'Una serpiente marina furiosa lucha a muerte en la superficie contra una orca.' },
  { min: 6, max: 7, rango: '06-07', texto: 'Aparece un drakkar con 3d6 berserkers liderados por Gromf el Astuto.' },
  { min: 8, max: 9, rango: '08-09', texto: 'Un dragón de escarcha sobrevuela en círculos sobre el barco, sopesando un ataque.' },
  { min: 10, max: 11, rango: '10-11', texto: 'Un dragón mayor exhausto y azotado por los vientos marinos intenta posarse en cubierta.' },
  { min: 12, max: 13, rango: '12-13', texto: '¡Surge una ola gigante traicionera! CD 15 DES o eres arrojado por la borda.' },
  { min: 14, max: 15, rango: '14-15', texto: '3d6 tritones pálidos exigen a voces que abandonéis de inmediato su territorio de caza.' },
  { min: 16, max: 17, rango: '16-17', texto: 'Un dragón marino enfermo muerde a ciegas a cualquier cosa que se mueva.' },
  { min: 18, max: 19, rango: '18-19', texto: 'Un iceberg colosal avanza descontrolado hacia el barco arrastrado por una fuerte corriente.' },
  { min: 20, max: 21, rango: '20-21', texto: 'Un grupo de 2d4 orcas confunde vuestra embarcación con una ballena enemiga.' },
  { min: 22, max: 23, rango: '22-23', texto: '1d6 tiburones albinos nadan en círculos alrededor del barco, valorando atacar.' },
  { min: 24, max: 25, rango: '24-25', texto: 'Aparece un drakkar escorado; 3d8 nórdicos heridos intentan regresar a su hogar.' },
  { min: 26, max: 27, rango: '26-27', texto: 'Un banco de 2d20 medusas púrpuras gigantes aflora burbujeando a la superficie.' },
  { min: 28, max: 29, rango: '28-29', texto: '1d4 mantarrayas gigantes saltan despavoridas hacia vosotros huyendo de una orca solitaria.' },
  { min: 30, max: 31, rango: '30-31', texto: 'Aparece a la vista una pequeña isla rocosa ocupada por 2d20 piratas despiadados.' },
  { min: 32, max: 33, rango: '32-33', texto: 'Aparece un galeón extranjero; transporta a 1d6 caballeros y 2d12 soldados bien pertrechados.' },
  { min: 34, max: 35, rango: '34-35', texto: 'Una bruja marina intenta asesinar en secreto a un tripulante para suplantar su identidad.' },
  { min: 36, max: 37, rango: '36-37', texto: 'Probabilidad de 3:6 de que la estela de un megalodón gigante que pasa haga zozobrar el barco.' },
  { min: 38, max: 39, rango: '38-39', texto: '2d4 trolls de escarcha que se ríen a carcajadas reman con sus garras sobre una balsa de troncos.' },
  { min: 40, max: 41, rango: '40-41', texto: 'Un simio de las nieves permanece agazapado en un pequeño témpano de hielo a la deriva.' },
  { min: 42, max: 43, rango: '42-43', texto: 'Un nórdico flota a la deriva sobre maderos de un pecio, casi congelado hasta la muerte.' },
  { min: 44, max: 45, rango: '44-45', texto: '2d6 bandidos a bordo de una balsa piden auxilio a gritos; son asesinos condenados.' },
  { min: 46, max: 47, rango: '46-47', texto: 'Un drakkar de velas negras transporta a 2d4 tumularios (wights) sobre las olas heladas.' },
  { min: 48, max: 49, rango: '48-49', texto: 'Un pudín negro flota sobre el agua marina extendiéndose como una enorme mancha de aceite.' },
  { min: 50, max: 53, rango: '50-53', texto: 'El encarnizado combate entre dos hidras de piel azulada pone en peligro a todas las naves cercanas.' },
  { min: 54, max: 55, rango: '54-55', texto: 'Una violenta ráfaga de viento helado amenaza con rasgar y destrozar las velas del barco.' },
  { min: 56, max: 57, rango: '56-57', texto: '1d4 cangrejos gigantes azulados salen a la superficie y nadan veloces hacia el barco.' },
  { min: 58, max: 59, rango: '58-59', texto: 'Un remorhaz nada bajo la superficie marina, dejando tras de sí una densa estela de vapor ardiente.' },
  { min: 60, max: 61, rango: '60-61', texto: 'Un caminante de la escarcha anida en el interior de un barco abandonado y cubierto por el hielo.' },
  { min: 62, max: 63, rango: '62-63', texto: 'La doncella escudera Irdun navega junto a 3d6 leales asaltantes nórdicos.' },
  { min: 64, max: 65, rango: '64-65', texto: 'Una repentina tormenta descarga granizo del tamaño de puños; CD 15 DES o 2d4 de daño.' },
  { min: 66, max: 67, rango: '66-67', texto: 'Un oráculo solitario habita en un islote helado rodeado por 3d6 buitres silenciosos.' },
  { min: 68, max: 69, rango: '68-69', texto: 'Pasa un navío mercante bien protegido con 3d6 soldados armados en guardia sobre cubierta.' },
  { min: 70, max: 71, rango: '70-71', texto: '2d4 hombres lobo pálidos y 2 lobos invernales navegan a bordo de un drakkar.' },
  { min: 72, max: 73, rango: '72-73', texto: '¡Thor descarga su ira! Cae un rayo ensordecedor; prueba de DES CD 15 o sufres 3d6 de daño.' },
  { min: 74, max: 75, rango: '74-75', texto: 'El barco de un grupo rival de exploradores sigue vuestro rumbo a prudente distancia.' },
  { min: 76, max: 77, rango: '76-77', texto: 'Una aurora boreal verde resplandece en el cielo; +1 a las pruebas de lanzamiento de conjuros.' },
  { min: 78, max: 79, rango: '78-79', texto: '2d6 sahuagin pálidos e inmunes al frío intentan trepar sigilosamente por la borda.' },
  { min: 80, max: 81, rango: '80-81', texto: '2d6 ninfas del mar rodean el barco, entonando una melodía de fascinación hipnótica.' },
  { min: 82, max: 83, rango: '82-83', texto: 'Un gigante de la tormenta asoma de las aguas y pide cordialmente noticias de tierra firme.' },
  { min: 84, max: 85, rango: '84-85', texto: 'Una manada de 1d4 dragones menores se aproxima volando rasante sobre el horizonte.' },
  { min: 86, max: 87, rango: '86-87', texto: 'Una bandada de 2d6 murciélagos aguijón albinos aletea velozmente hacia el barco.' },
  { min: 88, max: 89, rango: '88-89', texto: 'Dos drakkars de clanes nórdicos rivales colisionan en un combate a muerte sobre las olas.' },
  { min: 90, max: 91, rango: '90-91', texto: 'Un imponente galeón occidental capturado por guerreros nórdicos aparece en el horizonte.' },
  { min: 92, max: 93, rango: '92-93', texto: 'Un favorable viento de popa duplica la velocidad de navegación durante el resto de la jornada.' },
  { min: 94, max: 95, rango: '94-95', texto: 'Un golpe de mar arroja sobre la cubierta un banco de pirañas árticas que saltan y muerden.' },
  { min: 96, max: 97, rango: '96-97', texto: 'El Mercader Errante flota alegremente sobre un iceberg tocando una flauta de hueso.' },
  { min: 98, max: 99, rango: '98-99', texto: 'Tira dos encuentros distintos y combina sus resultados (si sale 98-99, repite la tirada).' },
  { min: 100, max: 100, rango: '00', texto: 'Aparece una valquiria resplandeciente en el aire y ofrece al grupo un objeto mágico al azar.' },
];

// Objetos mágicos de Cursed Scroll 3 (págs. 39, 40, 58, 59, 63)
export const cs3MagicItems = [
  {
    id: 'cs3-hacha-nueve-ojos',
    nombre: 'Hacha de Nueve Ojos',
    source: 'cs3',
    desc: 'Un gran hacha plateada forjada para el rey Skorgald, con nueve ojos abiertos esculpidos a lo largo de la hoja.',
    rasgos: [
      'Bonificación. Es un gran hacha plateada +1.',
      'Facultad. Su portador puede conocer el Nombre Verdadero de hasta 9 criaturas en total. Un ojo de la hoja se cierra para siempre cada vez que se emplea este poder.',
    ],
  },
  {
    id: 'cs3-jotunblad',
    nombre: 'Jotunblad',
    source: 'cs3',
    desc: 'Espada mítica de la Era de los Gigantes, arrebatada de las manos de Loki en pleno combate y buscada por el dragón marino Mithrandraak.',
    rasgos: [
      'Bonificación. Es una espada montante +2 de brillo verdoso.',
      'Maldición. Cualquier humano abatido por su filo se alza como un draugr en 1d4 días.',
    ],
  },
  {
    id: 'cs3-varita-sabiduria',
    nombre: 'Varita de la Sabiduría',
    source: 'cs3',
    desc: 'Vara nudosa bañada en oro con la palabra «sabiduría» grabada en runas, perteneciente a la legendaria vidente Agatha.',
    rasgos: [
      'Facultad. Solo los videntes pueden empuñarla. Contiene el conjuro Trance. Su contacto abre la puerta secreta del Tesoro Oculto de Skorgald.',
    ],
  },
  {
    id: 'cs3-orbe-gelatinoso',
    nombre: 'Orbe Gelatinoso de las Ninfas',
    source: 'cs3',
    desc: 'Esfera traslúcida de limo marino comestible entregada por las ninfas del mar a músicos virtuosos.',
    rasgos: [
      'Facultad. Al consumirlo, permite respirar bajo el agua con normalidad durante 1 día (o 1 hora en las cuevas marinas).',
    ],
  },
];
