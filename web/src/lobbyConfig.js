// Configuración del Lobby de partida.
// Cuando publiques tu Google Apps Script como Aplicación Web, pegá la URL acá abajo
// y hacé push a GitHub para que todos tus jugadores se conecten automáticamente.

export const LOBBY_CONFIG = {
  sheetId: '1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA',
  sheetUrl: 'https://docs.google.com/spreadsheets/d/1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA/edit',
  scriptUrl: '', // opcional: pegá acá tu URL de Apps Script (/exec) para reservar directo desde la web
  partida: {
    titulo: 'Kneel Before the Goblin King',
    subtitulo: 'Oneshot · Nivel 1 · Sombraoscura',
    mj: 'Akkarin',
    fecha: 'Por definir',
    descripcion:
      'Las antorchas parpadean en los túneles bajo la montaña. Los goblins exigen tributo y solo un grupo de incursores desesperados se atreve a cruzar la puerta del Rey Goblin. Elegí tu personaje para reservar tu lugar en la mesa.',
    portada: '',
    link: '',
    link_texto: 'Unirse a la partida',
  },
}

// Pregenerados de ejemplo (se muestran mientras no haya un Google Sheet conectado)
export const DEMO_PERSONAJES = [
  {
    id: 1,
    nombre: 'Torbin Martillopiedra',
    linaje: 'Enano',
    clase: 'Guerrero',
    nivel: 1,
    trasfondo: 'Soldado',
    rasgo: 'Robusto (+2 PG, ventaja PG) · Maestría: Hacha de guerra',
    fue: '+2', des: '+0', con: '+3', int: '-1', sab: '+1', car: '-1',
    pg: 11, ca: 15,
    equipo: 'Cota de malla, escudo, hacha de guerra, 2 antorchas, raciones',
    imagen: 'guerrero',
    jugador: 'Rurik',
  },
  {
    id: 2,
    nombre: 'Nix Dedoslargos',
    linaje: 'Goblin',
    clase: 'Ladrón',
    nivel: 1,
    trasfondo: 'Gremio de ladrones',
    rasgo: 'Sentidos agudizados (imposible sorprender) · Ataque furtivo +1d',
    fue: '-1', des: '+3', con: '+1', int: '+1', sab: '+0', car: '+0',
    pg: 5, ca: 14,
    equipo: 'Gambesón, 2 dagas, arco corto (20 flechas), ganzúas, cuerda 20 m',
    imagen: 'ladron',
    jugador: '',
  },
  {
    id: 3,
    nombre: 'Eliara Veloestelar',
    linaje: 'Elfo',
    clase: 'Mago',
    nivel: 1,
    trasfondo: 'Erudito',
    rasgo: 'Agudeza (+1 conjuros) · Conjuros: Dormir, Proyectil Mágico, Luz',
    fue: '-1', des: '+2', con: '+0', int: '+3', sab: '+1', car: '+0',
    pg: 4, ca: 12,
    equipo: 'Bastón, daga, mochila, 2 antorchas, pedernal y acero, raciones',
    imagen: 'mago',
    jugador: '',
  },
  {
    id: 4,
    nombre: 'Clara de Santa Terragnis',
    linaje: 'Humano',
    clase: 'Sacerdote',
    nivel: 1,
    trasfondo: 'Acólito',
    rasgo: 'Ambicioso (+1 talento) · Expulsar No Muertos, Curar Heridas, Escudo de Fe',
    fue: '+1', des: '+0', con: '+1', int: '+0', sab: '+3', car: '+1',
    pg: 7, ca: 15,
    equipo: 'Cota de malla, escudo, maza, símbolo sagrado, 2 antorchas',
    imagen: 'sacerdote',
    jugador: 'Gash',
  },
  {
    id: 5,
    nombre: 'Gralk Colmilloferoz',
    linaje: 'Semiorco',
    clase: 'Guerrero',
    nivel: 1,
    trasfondo: 'Mercenario',
    rasgo: 'Poderoso (+1 ataque y daño CC) · Audacia (Fuerza)',
    fue: '+3', des: '+1', con: '+2', int: '-1', sab: '+0', car: '-1',
    pg: 9, ca: 14,
    equipo: 'Cota de malla, espada montante (1d12), jabalinas ×2, antorchas',
    imagen: 'semiorco',
    jugador: '',
  },
  {
    id: 6,
    nombre: 'Willow Piesligeros',
    linaje: 'Mediano',
    clase: 'Ladrón',
    nivel: 1,
    trasfondo: 'Explorador',
    rasgo: 'Sigiloso (invisible 3 rondas, 1/día) · Latrocinio',
    fue: '-1', des: '+3', con: '+1', int: '+0', sab: '+2', car: '+1',
    pg: 5, ca: 14,
    equipo: 'Gambesón, espada corta, ballesta (20 virotes), gancho, cuerda',
    imagen: 'mediano',
    jugador: '',
  },
]

export const CSV_PLANTILLA = `Nombre,Linaje,Clase,Nivel,Trasfondo,Rasgo,FUE,DES,CON,INT,SAB,CAR,PG,CA,Equipo,Imagen,Jugador
Torbin Martillopiedra,Enano,Guerrero,1,Soldado,"Robusto (+2 PG) · Maestría: Hacha",+2,+0,+3,-1,+1,-1,11,15,"Cota de malla, escudo, hacha de guerra, 2 antorchas",guerrero,
Nix Dedoslargos,Goblin,Ladrón,1,Gremio de ladrones,"Sentidos agudizados · Ataque furtivo +1d",-1,+3,+1,+1,+0,+0,5,14,"Gambesón, 2 dagas, arco corto, ganzúas, cuerda",ladron,
Eliara Veloestelar,Elfo,Mago,1,Erudito,"Agudeza (+1 conjuros) · Dormir, Proyectil Mágico, Luz",-1,+2,+0,+3,+1,+0,4,12,"Bastón, daga, mochila, 2 antorchas, raciones",mago,
Clara de Terragnis,Humano,Sacerdote,1,Acólito,"Expulsar No Muertos, Curar Heridas, Escudo de Fe",+1,+0,+1,+0,+3,+1,7,15,"Cota de malla, escudo, maza, símbolo sagrado",sacerdote,
Gralk Colmilloferoz,Semiorco,Guerrero,1,Mercenario,"Poderoso (+1 ataque/daño CC) · Audacia (FUE)",+3,+1,+2,-1,+0,-1,9,14,"Cota de malla, espada montante, jabalinas",semiorco,
Willow Piesligeros,Mediano,Ladrón,1,Explorador,"Sigiloso (invisible 3 rondas 1/día) · Latrocinio",-1,+3,+1,+0,+2,+1,5,14,"Gambesón, espada corta, ballesta, cuerda",mediano,`

export const CSV_PARTIDA = `Campo,Valor
titulo,Kneel Before the Goblin King
subtitulo,Oneshot · Nivel 1 · Sombraoscura
mj,Akkarin
fecha,Por definir
descripcion,"Las antorchas parpadean en los túneles bajo la montaña. Los goblins exigen tributo y solo un grupo de incursores desesperados se atreve a cruzar la puerta del Rey Goblin."
portada,
link,
link_texto,Unirse a la partida`

export const APPS_SCRIPT_CODE = `// Pegá este código en tu Google Sheet: Extensiones → Apps Script
// Luego: Implementar → Nueva implementación → Aplicación web
// Ejecutar como: Yo | Quién tiene acceso: Cualquier persona

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheets()[0];
  var rows = sh.getDataRange().getValues();
  var headers = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var personajes = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0]) continue;
    var p = { id: i + 1 };
    for (var j = 0; j < headers.length; j++) {
      p[headers[j]] = rows[i][j] === undefined ? '' : String(rows[i][j]).trim();
    }
    personajes.push(p);
  }
  var partida = {};
  var shP = ss.getSheetByName('Partida');
  if (shP) {
    var pr = shP.getDataRange().getValues();
    for (var k = 1; k < pr.length; k++) {
      var key = String(pr[k][0] || '').trim().toLowerCase();
      if (key) partida[key] = String(pr[k][1] || '').trim();
    }
  }
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, partida: partida, personajes: personajes }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var body = JSON.parse(e.postData.contents);
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
      .map(function (h) { return String(h).trim().toLowerCase(); });
    var colJug = headers.indexOf('jugador') + 1;
    if (colJug < 1) throw new Error('Falta la columna "Jugador"');
    var row = Number(body.id);
    var cell = sh.getRange(row, colJug);
    var actual = String(cell.getValue() || '').trim();

    if (body.action === 'reservar') {
      if (actual) return json({ ok: false, error: 'Ya fue reservado por ' + actual });
      cell.setValue(String(body.jugador || '').trim());
      return json({ ok: true });
    }
    if (body.action === 'liberar') {
      cell.setValue('');
      return json({ ok: true });
    }
    return json({ ok: false, error: 'Acción desconocida' });
  } catch (err) {
    return json({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}`
