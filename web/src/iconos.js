// Iconos de respaldo para las fichas sin retrato: se elige por palabras del nombre del monstruo o por la clase del PJ (criterio nuestro, solo estético).
const fold = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const MONSTRUOS = [
  [/dragon|guiverno|wyrm/, '🐉'], [/esqueleto|liche|necrario|tumulario|macabril/, '💀'], [/zombi|gul\b|momia/, '🧟'], [/fantasma|aparicion|sombra|espectro|banshee|fuego fatuo/, '👻'],
  [/vampiro|vampirico/, '🧛'], [/goblin|hobgoblin|osgo|kobold|orco|gnoll|troglodita/, '👺'], [/ogro|troll|gigante|cíclope|ciclope|oni|minotauro/, '👹'],
  [/demonio|diablo|diablillo|archidiablo|sabueso infernal|balor|rakshasa/, '😈'], [/angel|arcangel|couatl|unicornio|pegaso/, '😇'], [/hada|driada|sirena|leprechaun|dria|fenix/, '🧚'],
  [/arana|aracnido|ettercap|drana/, '🕷️'], [/escorpion/, '🦂'], [/serpiente|cobra|naga|hidra|viperiano|basilisco|medusa/, '🐍'], [/rata|raton/, '🐀'], [/murcielago/, '🦇'],
  [/lobo|huargo|mastin|sabueso|hombre lobo/, '🐺'], [/oso|tejon/, '🐻'], [/leon|pantera|dientes de sable|mantícora|manticora|quimera/, '🦁'], [/aguila|roc\b|grifo|hipogrifo|harpia|buitre/, '🦅'],
  [/cocodrilo|hombre lagarto|lagarto|tiranosaurio|velociraptor|triceratops|dinosaurio|braquiosaurio|pterodactilo/, '🦖'], [/tiburon|pirana|kraken|pulpo|sahuagin|profundo|plesiosaurio|mantarraya/, '🦈'],
  [/elemental|salamandra|ifrit|djinn|azer/, '🔥'], [/golem|armadura animada|gargola|destructor|espantapajaros/, '🗿'], [/cieno|limo|pudin|plasta|cubo gelatinoso|monstruo corrosivo|hongo|micónido|miconido|broza|flor/, '🟢'],
  [/mago|hechicero|archimago|aprendiz|druida|sacerdote|sacerdotisa|chaman|culti|acolito|saga|oraculo/, '🧙'], [/ladron|asesino|bandido|pirata|maton|lacero/, '🗡️'], [/soldado|guardia|caballero|gladiador|berserker|campesino|mercader/, '🛡️'],
  [/escarabajo|avispa|ciempies|kruthik|enjambre|sanguijuela|cangrejo|grick|chuul|ankheg|bulette/, '🪲'], [/rana|gusano|remorhaz|otyugh/, '🐛'], [/elefante|mamut|rinoceronte|hipopotamo|jabalí|jabali|alce|caballo|camello|gorila|simio/, '🐗'],
]
const CLASES = [[/guerrer|luchador|fighter/, '⚔️'], [/mago|wizard|hechicer/, '🪄'], [/clerig|sacerdote|cleric|paladin/, '✝️'], [/ladron|picaro|thief|bribon|rogue/, '🗡️'], [/explorador|ranger|cazador|arquero/, '🏹'], [/bardo|bard/, '🎵'], [/druida|druid/, '🌿'], [/monje|monk/, '👊'], [/barbaro|berserker/, '🪓']]

export const nombreBaseIcono = (n) => String(n || '').replace(/\s+\d+$/, '').trim()

/** Emoji para una ficha: PJ por clase, monstruo por su nombre. Devuelve '' si no hay uno razonable (entonces van las iniciales). */
export function iconoDe(nombre, bando, clase = '') {
  if (bando === 'pj') {
    const c = fold(clase)
    for (const [re, ic] of CLASES) if (re.test(c)) return ic
    return '🧍'
  }
  const n = fold(nombreBaseIcono(nombre))
  for (const [re, ic] of MONSTRUOS) if (re.test(n)) return ic
  return '👾'
}
