# Puertas de ship (check_foundations.py) · 22 dic 2026

Publicado en la 0.7.57 (`bcf5230`, publicación `955e8ce`). Respaldo previo: `1cd3a9d` (0.7.56). Batería de `probas/` 304/304, `npm test` 108/108, tipos limpios.

| Puerta | Decisión |
|---|---|
| not-found-route | **Hecha.** `pwa/public/404.html`, gallego/español según `ui_language`, enlace absoluto al inicio (Pages lo sirve a cualquier profundidad). El flujo Publicar lo copia y sube. Prueba: `pwa/tests/paxina-404.test.ts`. |
| canonical-and-meta | **Hecha.** `canonical` con `https://petoacg.github.io/galicianadepeto-web/` en `pwa/index.html` y en la compilación (`build.mjs`). |
| structured-data-jsonld, robots-and-sitemap, llms-geo-index, ai-search-crawlers | **No aplican.** La web publica `noindex, nofollow` a propósito (app instalada para pocos usuarios) y es una sola pantalla sin rutas. Un robots/sitemap/llms.txt contradiría el `noindex`. |
| legal-routes | **No se crea.** El Aviso legal y la licencia ya están en Acerca de. Un /privacy y /terms exigen redacción legal: sólo con encargo expreso de la persona responsable. |
| readme-commands | **Ya pasa** con raíz `pwa/` (`pwa/README.md` tiene los comandos). El README de la raíz es la guía de instalación publicada (`pwa/pages-README.md`); no se llena de comandos. |
| social-previews | Falso positivo del código fuente: la compilación inyecta og:image (`compartir.jpg`). |
| ci-verification | Falso positivo según la raíz: `publicar.yml` ejecuta `npm test`. |
| no-giant-files (app.css, 2.452 líneas) | **Pendiente**: partirlo cuando el hilo de tokens (dueño de app.css) publique. |
