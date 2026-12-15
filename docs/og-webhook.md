# Vista previa del enlace (OG): cómo se actualiza

El build (`web/scripts/sync-og.mjs`) lee la hoja **Partida** y genera:
- las etiquetas `og:*` / `twitter:*` de `index.html`,
- la tarjeta `og/mesa.jpg` (1200×630, JPEG < 300 KB) con portada, título, fecha/hora y MJ.

El sitio se reconstruye: al hacer push a `main`, **cada 6 h** (cron) y **al editar la planilla** (webhook, abajo).
WhatsApp/Telegram cachean la vista previa por URL: el enlace de invitación lleva `?v=<hash>` que cambia cuando cambian título/fecha/portada.

## Activar el webhook (pasos manuales, una sola vez)

1. En GitHub: *Settings → Developer settings → Personal access tokens → Fine-grained tokens*. Repositorio `sombraoscura-esp`, permiso **Contents: Read and write** (es el que exige `repository_dispatch`). Copiá el token.
2. En la planilla: *Extensiones → Apps Script*. En *Configuración del proyecto → Propiedades del script* agregá `GH_TOKEN` = el token.
3. Pegá en el script (o agregalo al existente) y guardá:

```js
function avisarGitHub() {
  const props = PropertiesService.getScriptProperties();
  // Anti-ráfaga: como mucho un aviso cada 2 minutos
  const now = Date.now();
  if (now - Number(props.getProperty('ULTIMO_AVISO') || 0) < 120000) return;
  props.setProperty('ULTIMO_AVISO', String(now));
  UrlFetchApp.fetch('https://api.github.com/repos/akkarinrothen/sombraoscura-esp/dispatches', {
    method: 'post',
    headers: {
      Authorization: 'Bearer ' + props.getProperty('GH_TOKEN'),
      Accept: 'application/vnd.github+json',
    },
    contentType: 'application/json',
    payload: JSON.stringify({ event_type: 'planilla-actualizada' }),
    muteHttpExceptions: true,
  });
}
```
4. *Activadores (reloj) → Añadir activador*: función `avisarGitHub`, evento **De la hoja de cálculo → Al editar**.
   (El activador simple `onEdit` no puede llamar a servicios externos; tiene que ser "instalable".)
5. Probá: editá el título en la hoja → en *Actions* aparece una ejecución de «Deploy to GitHub Pages» disparada por `repository_dispatch`.

Si el aviso falla, el cron de 6 h lo cubre igual.

## Varias mesas / limitación del HashRouter

La app usa `HashRouter`: el enlace es `…/sombraoscura-esp/#/unirse`. Los rastreadores (WhatsApp, Discord, etc.) **ignoran el `#…`**, así que todas las rutas comparten el mismo HTML y por lo tanto la misma vista previa (la de la mesa configurada en el build).

Alternativa implementada: páginas estáticas por mesa. Definí la variable `OG_EXTRA_SHEETS` en el paso *Build* del workflow (`slug:ID_DE_LA_PLANILLA`, separadas por coma), por ejemplo `OG_EXTRA_SHEETS: "viernes:1AbC..."`. Se genera `…/sombraoscura-esp/m/viernes/` con su propia vista previa; al abrirla redirige a la app con `?sheet=<ID>#/unirse`. Compartí ese enlace en vez del principal. Cada planilla extra necesita su propio webhook (o esperar al cron).
