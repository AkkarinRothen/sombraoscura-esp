# Deploy a GitHub Pages: "Timeout reached, aborting!"

`actions/deploy-pages` usa el SHA del commit como id del deployment de Pages.
Si un deployment de ese commit queda atascado (estado vacío hasta agotar el
timeout de 10 min), **re-ejecutar el mismo run o lanzar "Run workflow" sobre el
mismo commit vuelve a colisionar** con ese deployment y expira igual.

Solución: generar un commit nuevo en `main` (aunque sea mínimo, como un cambio
de docs) para que el deployment tenga un id distinto.
