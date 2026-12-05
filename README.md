# Sombraoscura — Guía y Creador de Personajes (ES)

Aplicación web en español para **Shadowdark RPG** (*Sombraoscura 0.6b*), construida con React + Vite y lista para publicar en GitHub Pages.

## Contenido
- **Clases y Linajes:** galería ilustrada y fichas completas con talentos, rasgos y tablas de conjuros.
- **Conjuros:** los 85 conjuros del manual con buscador y filtros por clase y círculo.
- **Equipo:** armas, armaduras, escudos, equipo básico y kit de incursor.
- **Reglas de juego:** referencia rápida para la mesa con tiradores interactivos de *Incidentes Arcanos (d12)* y *Juerga (1d8 + bonif.)*.
- **Bestiario:** 232 criaturas con buscador, filtros por nivel/alineamiento y encuentro aleatorio.
- **Creador de personajes (niveles 1–10):** asistente paso a paso con tiradas o ingreso manual, equipo con cálculo de CA y espacios, selección de conjuros, guardado automático en navegador e impresión/PDF.

## Desarrollo local
```bash
cd web
npm install
npm run dev
```

## Publicación en GitHub Pages
El repositorio incluye el workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):
1. Crea un repositorio en GitHub y sube la rama `main`.
2. En el repositorio, ve a **Settings → Pages**.
3. En **Build and deployment → Source**, elige **GitHub Actions**.
4. Cada `git push` a `main` compilará `web/` y publicará el sitio automáticamente.

## Créditos
Proyecto de fans basado en la traducción «Sombraoscura 0.6b». Shadowdark RPG es obra de The Arcane Library; las ilustraciones pertenecen a sus respectivos autores.
