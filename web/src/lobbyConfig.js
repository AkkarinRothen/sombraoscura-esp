// Configuración del Lobby de partida.
// Cuando publiques tu Google Apps Script como Aplicación Web, pegá la URL acá abajo
// y hacé push a GitHub para que todos tus jugadores se conecten automáticamente.

export const LOBBY_CONFIG = {
  sheetId: '1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA',
  sheetUrl: 'https://docs.google.com/spreadsheets/d/1odS5ZHHzxu6Cbd_EbmtIoH2skg_oEzAd0PAvDOY8IoA/edit',
  scriptUrl: 'https://script.google.com/macros/s/AKfycbzeZdEs_OHzFrVvEg7DhBDJAkAgv3hfj2SpDpUmODSQEDxquDVw1vY2RagmFKnUoIgqgw/exec',
  partida: {
    titulo: 'Kneel Before the Goblin King',
    subtitulo: 'Oneshot · Nivel 1 · Sombraoscura',
    mj: 'Akkarin',
    mj_nota: 'Maestro de Juego · Árbitro de la oscuridad',
    mj_imagen: '',
    fecha: 'Por definir',
    cupo: '4',
    nivel_inicio: '',
    clases_permitidas: '',
    antorcha_fin: '',
    homebrew_magicos: '',
    bloqueada: '',
    cs1: '',
    envios_pj: '',
    anuncio: '',
    reglas_casa: '',
    notas_mj: '',
    clave_mj: '',
    tono: 'Fantasía oscura · Exploración letal · OSR',
    duracion: '1 sesión (~3–4 horas)',
    briefing: 'Las antorchas duran 1 hora en tiempo real | Pensá fuera de la hoja: el ingenio vale más que tus números | La oscuridad es mortal: cuidá la luz y el ruido | No hace falta saber las reglas de memoria',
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
    ataques: 'Hacha de guerra +3 (1d8+1 / 1d10+1)',
    conjuros: '',
    historia: 'Veterano de los túneles de piedra que busca saldar una deuda de honor en las profundidades.',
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
    ataques: 'Daga +3 (1d4) · Arco corto +3 (1d4, lejos)',
    conjuros: '',
    historia: 'Creció escabulléndose por las alcantarillas; conoce cada truco sucio de los goblins.',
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
    ataques: 'Daga +2 (1d4) · Bastón -1 (1d4)',
    conjuros: 'Dormir · Proyectil Mágico · Luz (+4 al lanzar)',
    historia: 'Oblicuo y curioso, sigue el rastro de un tomo perdido en la corte del Rey Goblin.',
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
    ataques: 'Maza +1 (1d6)',
    conjuros: 'Expulsar No Muertos · Curar Heridas · Escudo de Fe (+3 al lanzar)',
    historia: 'Enviada a purificar el santuario subterráneo profanado por la tribu del Rey Goblin.',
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
    ataques: 'Espada montante +4 (1d12+1) · Jabalina +3 (1d4)',
    conjuros: '',
    historia: 'Mercenario sin patrón fijo que no dice que no a un saco de oro bien pagado.',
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
    ataques: 'Espada corta +0 (1d6) · Ballesta +3 (1d6, lejos)',
    conjuros: '',
    historia: 'Aceptó el contrato solo por la promesa de probar los hongos legendarios de la cueva.',
    equipo: 'Gambesón, espada corta, ballesta (20 virotes), gancho, cuerda',
    imagen: 'mediano',
    jugador: '',
  },
]

export const CSV_PLANTILLA = `Nombre,Linaje,Clase,Nivel,Trasfondo,Rasgo,FUE,DES,CON,INT,SAB,CAR,PG,CA,Ataques,Conjuros,Equipo,Historia,Imagen,Jugador
Torbin Martillopiedra,Enano,Guerrero,1,Soldado,"Robusto (+2 PG, ventaja PG) · Maestría: Hacha",+2,+0,+3,-1,+1,-1,11,15,"Hacha de guerra +3 (1d8+1 / 1d10+1)",,"Cota de malla, escudo, hacha de guerra, 2 antorchas","Veterano de los túneles de piedra.",guerrero,
Nix Dedoslargos,Goblin,Ladrón,1,Gremio de ladrones,"Sentidos agudizados · Ataque furtivo +1d",-1,+3,+1,+1,+0,+0,5,14,"Daga +3 (1d4) · Arco corto +3 (1d4)",,"Gambesón, 2 dagas, arco corto, ganzúas, cuerda","Conoce cada truco de los goblins.",ladron,
Eliara Veloestelar,Elfo,Mago,1,Erudito,"Agudeza (+1 conjuros)",-1,+2,+0,+3,+1,+0,4,12,"Daga +2 (1d4) · Bastón -1 (1d4)","Dormir, Proyectil Mágico, Luz","Bastón, daga, mochila, 2 antorchas, raciones","Busca un tomo perdido.",mago,
Clara de Terragnis,Humano,Sacerdote,1,Acólito,"Ambicioso (+1 talento)",+1,+0,+1,+0,+3,+1,7,15,"Maza +1 (1d6)","Expulsar No Muertos, Curar Heridas, Escudo de Fe","Cota de malla, escudo, maza, símbolo sagrado","Enviada a purificar el santuario.",sacerdote,
Gralk Colmilloferoz,Semiorco,Guerrero,1,Mercenario,"Poderoso (+1 ataque/daño CC) · Audacia (FUE)",+3,+1,+2,-1,+0,-1,9,14,"Espada montante +4 (1d12+1)",,"Cota de malla, espada montante, jabalinas","Mercenario sin patrón fijo.",semiorco,
Willow Piesligeros,Mediano,Ladrón,1,Explorador,"Sigiloso (invisible 3 rondas 1/día) · Latrocinio",-1,+3,+1,+0,+2,+1,5,14,"Espada corta +0 (1d6) · Ballesta +3 (1d6)",,"Gambesón, espada corta, ballesta, cuerda","Explora las cavernas.",mediano,`

export const CSV_PARTIDA = `Campo,Valor
titulo,Kneel Before the Goblin King
subtitulo,Oneshot · Nivel 1 · Sombraoscura
mj,Akkarin
mj_nota,Maestro de Juego · Árbitro de la oscuridad
mj_imagen,
fecha,Por definir
cupo,4
nivel_inicio,
clases_permitidas,
antorcha_fin,
homebrew_magicos,
bloqueada,
cs1,
envios_pj,
anuncio,
reglas_casa,
notas_mj,
clave_mj,
tono,Fantasía oscura · Exploración letal · OSR
duracion,1 sesión (~3–4 horas)
briefing,"Las antorchas duran 1 hora en tiempo real | Pensá fuera de la hoja: el ingenio vale más que tus números | La oscuridad es mortal: cuidá la luz y el ruido"
descripcion,"Las antorchas parpadean en los túneles bajo la montaña. Los goblins exigen tributo y solo un grupo de incursores desesperados se atreve a cruzar la puerta del Rey Goblin."
portada,
link,
link_texto,Unirse a la partida`

export const APPS_SCRIPT_CODE = `// Pegá este código en tu Google Sheet: Extensiones → Apps Script
// 1) Cambiá ADMIN_PASS por tu clave secreta de MJ
// 2) Guardá (Ctrl+S) y actualizá: Implementar → Gestionar implementaciones → ✎ → Nueva versión → Implementar

var ADMIN_PASS = 'cambia-esta-clave';

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Personajes') || ss.getSheets()[0];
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
      if (key && key !== 'clave_mj') partida[key] = String(pr[k][1] || '').trim();
    }
  }
  return json({ ok: true, partida: partida, personajes: personajes });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var body = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName('Personajes') || ss.getSheets()[0];
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
      .map(function (h) { return String(h).trim().toLowerCase(); });

    if (body.action === 'login_admin') {
      if (String(body.clave || '') !== ADMIN_PASS) return json({ ok: false, error: 'Clave de MJ incorrecta' });
      return json({ ok: true });
    }

    if (body.action === 'reservar' || body.action === 'liberar') {
      var colJug = headers.indexOf('jugador') + 1;
      if (colJug < 1) throw new Error('Falta la columna "Jugador"');
      var row = Number(body.id);
      var cell = sh.getRange(row, colJug);
      var actual = String(cell.getValue() || '').trim();
      if (body.action === 'reservar') {
        if (actual) return json({ ok: false, error: 'Ya fue reservado por ' + actual });
        var shP = ss.getSheetByName('Partida');
        var cupo = 0;
        if (shP) {
          var pr = shP.getDataRange().getValues();
          for (var k = 1; k < pr.length; k++) {
            if (String(pr[k][0] || '').trim().toLowerCase() === 'cupo') cupo = Number(pr[k][1]) || 0;
          }
        }
        if (cupo > 0) {
          var vals = sh.getRange(2, colJug, Math.max(1, sh.getLastRow() - 1), 1).getValues();
          var ocupados = vals.filter(function (r) { return String(r[0] || '').trim() !== ''; }).length;
          if (ocupados >= cupo) return json({ ok: false, error: 'Mesa completa (cupo ' + cupo + '/' + cupo + ')' });
        }
        cell.setValue(String(body.jugador || '').trim());
        return json({ ok: true });
      }
      cell.setValue('');
      return json({ ok: true });
    }

    // Solicitud de personaje enviada por un jugador (requiere envios_pj=si y aprobación del MJ)
    if (body.action === 'solicitar_personaje') {
      var shP2 = ss.getSheetByName('Partida');
      var enviosOk = false;
      if (shP2) {
        var pr2 = shP2.getDataRange().getValues();
        for (var q = 1; q < pr2.length; q++) {
          var k2 = String(pr2[q][0] || '').trim().toLowerCase();
          if (k2 === 'envios_pj' && /^(si|sí|true|1)$/i.test(String(pr2[q][1] || '').trim())) enviosOk = true;
        }
      }
      if (!enviosOk) return json({ ok: false, error: 'El MJ no habilitó el envío directo de personajes en esta mesa.' });
      var pjSol = body.personaje || {};
      pjSol.estado = 'pendiente';
      pjSol.oculto = '';
      Object.keys(pjSol).forEach(function (k) {
        var kl = k.toLowerCase();
        if (headers.indexOf(kl) === -1) {
          headers.push(kl);
          sh.getRange(1, headers.length).setValue(k);
        }
      });
      var rowSol = headers.map(function (h) {
        var val = pjSol[h];
        return val === undefined || val === null ? '' : String(val);
      });
      sh.appendRow(rowSol);
      return json({ ok: true, pending: true });
    }

    // Acciones exclusivas de Admin (MJ)
    if (String(body.clave || '') !== ADMIN_PASS) return json({ ok: false, error: 'No autorizado (clave de MJ incorrecta)' });

    if (body.action === 'guardar_partida') {
      var shPart = ss.getSheetByName('Partida') || ss.insertSheet('Partida');
      var pRows = shPart.getDataRange().getValues();
      if (!pRows.length || !pRows[0][0]) pRows = [['Campo', 'Valor']];
      var idxByKey = {};
      for (var r = 1; r < pRows.length; r++) {
        var kk = String(pRows[r][0] || '').trim().toLowerCase();
        if (kk) idxByKey[kk] = r + 1;
      }
      var data = body.partida || {};
      Object.keys(data).forEach(function (k) {
        var kl = k.toLowerCase();
        if (kl === 'clave_mj') return;
        if (idxByKey[kl]) shPart.getRange(idxByKey[kl], 2).setValue(String(data[k] || ''));
        else shPart.appendRow([kl, String(data[k] || '')]);
      });
      return json({ ok: true });
    }

    if (body.action === 'guardar_personaje') {
      var pj = body.personaje || {};
      // Asegurar columnas nuevas si no existen todavía
      Object.keys(pj).forEach(function (k) {
        var kl = k.toLowerCase();
        if (kl === 'id' || headers.indexOf(kl) !== -1) return;
        headers.push(kl);
        sh.getRange(1, headers.length).setValue(k.charAt(0).toUpperCase() + k.slice(1));
      });
      var rowVals = headers.map(function (h) { return pj[h] === undefined ? '' : String(pj[h]); });
      if (body.id) sh.getRange(Number(body.id), 1, 1, rowVals.length).setValues([rowVals]);
      else sh.appendRow(rowVals);
      return json({ ok: true });
    }

    if (body.action === 'borrar_personaje') {
      var delRow = Number(body.id);
      if (delRow < 2) throw new Error('Fila inválida');
      sh.deleteRow(delRow);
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
