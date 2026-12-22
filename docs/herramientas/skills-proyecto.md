# Skills del proyecto (qué usar para qué)

Las skills del proyecto están en `.claude/skills/` de este repositorio, así que cualquier sesión que lo clone las tiene. Procedencia y licencia de cada una: [LICENCIAS.md](../../.claude/skills/LICENCIAS.md). Son obra de sus autores.

No se duplican las que ya llegan como plugin: las de Emil (`emil:`) y las auditorías (`audit-suite:`, que incluye `web-design-guidelines`).

## Impeccable: una sola copia

Desde el 20 de diciembre de 2026 Impeccable se instala sólo con su instalador oficial, a nivel de usuario, y ya no como plugin de este repositorio (se quitó `.claude/settings.json`, que declaraba `impeccable@impeccable`).

```sh
npx impeccable install --global -y
```

- En el Mac queda en `~/.agents/skills/impeccable` (4.13.16), con `~/.claude/skills/impeccable` como enlace, los cinco agentes `~/.claude/agents/impeccable-*.md` y sus ganchos en `~/.claude/settings.json`. El instalador también refresca las copias de otros programas (`.gemini`, `.github`, `.kiro`, `.trae`…); es lo esperado.
- En un entorno en la nube basta con `npx impeccable install --global -y --providers=claude` en el script de arranque, una sola vez. No hay que volver a declarar el plugin ni añadir la skill a `.claude/skills/`, o aparecerá duplicada.

| Tarea | Skill |
|---|---|
| Pulir, criticar o auditar la interfaz | `/impeccable` (instalada con `npx impeccable install`) y `ui-ux-pro-max` |
| Arreglar espaciado, jerarquía y detalles pequeños | `baseline-ui`, `improve-ui` |
| Accesibilidad (ARIA, teclado, foco, contraste) | `fixing-accessibility`, `audit-suite:audit-as-a11y-eng` |
| Movimiento: revisar, interrumpir, rendimiento | `review-animations`, `interrupt-ui`, `fixing-motion-performance`, `emil:*` |
| Microinteracciones y transiciones | `interaction-design` |
| Service worker, caché, sin conexión, actualizaciones | `web-pwa-service-workers`, `pwa-development` |
| Peso de carga, LCP, CLS, INP | `performance-and-web-vitals` |
| Metadatos, manifiesto, compartir | `fixing-metadata` |
| Pasar correcciones de la persona responsable a `DESIGN.md` | `learn-taste` (y `create-design-md` para rehacerlo) |
| Investigar una solución antes de construir | `ui-research`, `pick-ui-library` |
| Probar varias versiones de una pieza | `prototype` |
| Capturas y vídeos de la app | `photographing-software`, `filming-software`, `device-frames` |
| Rendimiento de componentes React (renderizados, carga, paquete) | `vercel-react-best-practices` (copia al día de vercel-labs/agent-skills; también llega en `audit-suite:`) |
| Lienzo para comparar e iterar ideas o ver componentes y variantes | `create-canvas`, `component-canvas` |
| Sacar el gusto de una referencia y afinarlo por versiones | `extract-taste`, `refine-taste` |
| Dirección artística de una web o página nueva (fuera de la PWA) | `design-taste-frontend` (Taste Skill 2.6). Sus gustos por defecto (fuentes, color, «ocho secciones») no mandan sobre `DESIGN.md` de la PWA |
| Elegir qué skill de interfaz cargar (CLI `ui-skills`) | `ui-skills-root` |
| Vídeos cortos de sesiones de trabajo pasadas | `session-reels` (servidor sólo en `127.0.0.1`) |
| Buscar si existe una skill para una tarea (sólo a petición de la persona responsable) | `find-skills` (vercel-labs/skills, idéntica a su `main`; sólo SKILL.md, sin scripts). Describe `npx skills find/add`: no se ejecuta en la nube, se clona y se revisa antes de copiar |
| Medir en un Chrome real: LCP por fases, accesibilidad, memoria, cookies (hace falta el servidor MCP de Chrome DevTools) | `debug-optimize-lcp`, `a11y-debugging`, `memory-leak-debugging`, `chrome-devtools`, `chrome-devtools-cli`, `cookie-debugging`, `inspect-in-devtools`, `troubleshooting` (ChromeDevTools/chrome-devtools-mcp `a14ac44`, 18 dic; sólo SKILL.md y referencias, sin scripts) |
| Auditoría de calidad web con evidencia (Core Web Vitals, rendimiento, accesibilidad, buenas prácticas, SEO) | `web-quality-audit`, `core-web-vitals`, `performance`, `accessibility`, `best-practices`, `seo` (addyosmani/web-quality-skills `afa8da9`, 24 ago; `web-quality-audit` trae `analyze.sh`, sólo lectura). Se solapan con `performance-and-web-vitals`. `seo`: el `noindex` de la web es decisión de la persona responsable, no se «arregla» |
| Rendimiento, seguridad (XSS en notas y citas, datos guardados), accesibilidad con axe/pa11y y pruebas en navegador | `performance-optimization`, `security-and-hardening`, `accessibility-engineering`, `browser-testing-with-devtools` (addyosmani/agent-skills `6d9652e`, 19 dic; sólo estas cuatro de 26; `audit-a11y.sh` ejecuta `npx` con axe-core 4.13.0 y pa11y 9.1.1 fijados, y no se lanza sin pedirlo) |
| CSS moderno (view transitions, `@starting-style`, `linear()`, contenedores) | `modern-css` (paulirish/skills; no se incluye aquí porque su repositorio no declara licencia: se instala aparte). Respeta `DESIGN.md`: movimiento, paleta y tipografía no cambian por lo que diga la skill |
| No sé cuál usar | `ask-emil` |
| Diseño y auditoría sin «aspecto de IA» (antipatrones, tokens, SEO/GEO, A4 de marca) | `unmistakable` (AntonioCardenas/unmistakable 1.2.1, `c65eddb`). Sólo skill, referencias y scripts Python de la biblioteca estándar (`detect_slop.py`, `check_foundations.py`, `render_brand_book.py`); sin ganchos, flujos, evals ni imágenes. Sus reglas no mandan sobre `DESIGN.md` de la PWA |

## improve-ui como método de revisión de diseño (desde el 19 dic de 2026)

Para la próxima revisión de diseño se usa `improve-ui` en vez de otra crítica amplia:

- Una sola superficie por pasada (por ejemplo, Inicio › Recomendacións da casa o la Mesa del visor), elegida y dicha al empezar.
- Como mucho **3 hallazgos**, y cada uno con tres pruebas: la regla escrita que lo manda (`DESIGN.md`, `PRODUCT.md` o la guía tipográfica, citada con su sección), la comprobación de que esa regla llega a la pantalla (estilo calculado, captura o recorrido del código) y **una única corrección**. Si la corrección admite dos salidas o hay que inventar intención, el hallazgo se descarta.
- Sólo informa: no toca código. El informe se entrega entero en el chat y la copia va a `docs/auditorias/`. La persona responsable elige qué hallazgos se aplican.
- Paleta, tipografía, cápsula y física del visor siguen fuera: un hallazgo cuya corrección los toque se apunta, pero se pregunta antes.
- Primer uso: [Recomendacións da casa, 0.7.30](../auditorias/2026-12-19-improve-ui-recomendacions-0.7.30.md).

Recordatorio: `DESIGN.md`, `PRODUCT.md` y la guía tipográfica mandan sobre lo que diga cualquier skill. Paleta, tipografía, cápsula y física del visor no se tocan sin que la persona responsable lo pida. `bencium-innovative-ux-designer` está instalada, pero su cambio de la 0.6.163 se revirtió: úsala sólo si la persona responsable la pide.

Las de ibelick/skills (`baseline-ui`, `improve-ui`, `fixing-*`, `create-design-md`, `*-canvas`, `*-taste`, `device-frames`, `filming-software`, `photographing-software`, `session-reels`, `ui-skills-root`) se compararon el 19 dic de 2026 con su `main` (`9cbc21e`, 11 dic): las 15 copias eran idénticas. Sus scripts sólo abren servidores locales; no envían datos fuera.

Las de emilkowalski/skills se compararon el 19 dic de 2026 con su `main` (`82d613b`, 17 dic; 23 skills). Las siete que hay aquí (`ask-emil`, `interrupt-ui`, `learn-taste`, `pick-ui-library`, `prototype`, `review-animations`, `ui-research`) son idénticas; `interrupt-ui` y `ui-research` no vienen en el plugin. Las otras 16 llegan con el plugin `emil:` en una versión algo anterior: sólo cambia la redacción (la presentación cuando se invocan sin pregunta, el tono de algunas reglas) y `fix-layout-shift`, que ahora pide escribir el arnés de Playwright en lugar de traer un script. No se copian aquí para no tenerlas dos veces (`animate` y `emil:animate`); para estrenar esa versión, basta actualizar el plugin `emil` desde la cuenta de Claude. No traen scripts propios: sólo mencionan `npx expo install` y `playwright-core` dentro de sus instrucciones.

`design-taste-frontend` es el paquete compacto oficial de Leonxlnx/taste-skill (versión 2.6.0, `design-taste-frontend-2.6.0.zip`, 2 MB, SHA-256 comprobado con el `SHA256SUMS.txt` de la versión), instalado el 19 dic de 2026. No se copió la carpeta completa del repositorio (122 MB) porque su `SKILL.md` añade un gancho `Stop` que ejecuta `gate.mjs` al terminar cada respuesta; el compacto no lo lleva. Sus scripts sólo usan Node, el Chrome local y un servidor en `127.0.0.1`; no envían datos fuera. Para la PWA sirve, como mucho, para la crítica: no aplicar sus fuentes, paleta ni estructura de página sin que la persona responsable lo pida.

## Medios del proyecto: servidor propio (desde el 20 dic 2026)

Se acabó la pasarela de Apps Script. La PWA habla con un **servidor de verdad**: Google Cloud Run, servicio `gdpeto-api` en `europe-southwest1` (Madrid), código en `gateway/` del repositorio público y despliegue con Cloud Build desde `main`. Más datos: [el traspaso](../traspaso.md) y [el mapa de sitios](../mapa-de-sitios.md).

Toda skill que se use en el proyecto parte de esto, no de las limitaciones antiguas:

- **Ya no valen** los topes de Apps Script: respuestas en base64, límite de 2,8 MB, arranques en frío de varios segundos, peticiones en serie con `lote` ni las esperas de ~50 s que cortaba Google. Un consejo de una skill (o una regla antigua de `DESIGN.md`) que se justifique por «la pasarela es lenta» se revisa antes de aplicarlo.
- **Lo que hay ahora:** rutas binarias `GET /image`, `GET /media` y `GET /pdf` con `Cache-Control` de 24 h y `ETag`/`304`; `gzip` en RPC grandes; HTTP/2 con llamadas en paralelo; `GET /health` para despertar el servicio; Cloud Storage privado para las «Recomendacións da casa»; escalado de 0 a 3 instancias.
- **Rendimiento y LCP** (`performance`, `core-web-vitals`, `lighthouse`, `performance-and-web-vitals`, `debug-optimize-lcp`): el servidor es parte de lo que se mide y se puede mejorar (cabeceras de caché, compresión, formato de imagen, latencia desde Madrid). Ya no es una caja negra.
- **Movimiento** (`emil:*`, `review-animations`, `interrupt-ui`, `fixing-motion-performance`): sin esperas de red largas, una transición no tiene que tapar una carga lenta. Que la animación sea fluida depende del hilo principal del teléfono, no del servidor.
- **PWA y service worker** (`web-pwa-service-workers`, `pwa-development`): las imágenes del servidor llegan con caché HTTP y `ETag`; cuenta con ello al decidir qué guarda `sw.js`.
- **Seguridad** (`security-and-hardening`): el servidor tiene CORS restringido, lista de URL permitidas y `CLAVE_ADMIN` sólo en sus variables. Nunca en el repositorio ni en el chat.

## Cuándo pedir el Mac (regla de la persona responsable, 20 dic 2026)

Si una medición o prueba va mejor en el Mac, cualquier hilo o agente puede proponérselo a la persona responsable, que da el visto bueno: LCP y rendimiento con Chrome en primer plano y red/CPU limitadas, Galiciana real, Playwright con el navegador del sistema. Se hace con una sesión de Remote Control en `la carpeta local de trabajo`. El navegador integrado sin foco da tiempos de pintado falsos (el primer pintado salió a 5–9 s): no sirve para LCP. Las skills de medición de Chrome DevTools (`debug-optimize-lcp`, `a11y-debugging`, `memory-leak-debugging`) necesitan el servidor MCP de Chrome DevTools, que sólo está en el Mac.

Para medir el LCP de la web publicada en el Mac, sin el MCP de Chrome DevTools: `node docs/herramientas/medir-lcp.mjs /tmp/lcp.json` (Playwright de `galicianadepeto-web/probas` + Chrome del sistema, contexto limpio, sin SW ni caché, 390×844 a 2×, perfiles sin limitar y Fast 3G + CPU 4×) y después `node docs/herramientas/analizar-lcp.mjs /tmp/lcp.json` para las tablas. Primera medición y método: [auditorías › 2026-12-20-lcp-recomendacions.md](../auditorias/2026-12-20-lcp-recomendacions.md).
