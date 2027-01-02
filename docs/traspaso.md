# Estado publicado

**Este es el único sitio donde se apuntan la versión publicada, sus SHA y el respaldo.** Los demás documentos enlazan aquí. Lo más reciente, arriba.

- PWA publicada: **0.7.86** (2 xan 2027). Compilación `5fc73e7`. Respaldo: `respaldo/0.7.85-40e379b` (0.7.85). En modo **Historia 9:16**, se copia una URL corta y limpia (`storyLink`, solo `screen`, `path`, `page`, `pdfPage`/`imageId`) justo antes de abrir la hoja de compartir (mientras la app conserva el foco) y también al descargar, lista para pegar en el sticker de Enlace de Instagram. Unitarias 132/132; verificada `gdpAppVersion="0.7.86"` en GitHub Pages. Sin probar en un teléfono físico.
- Servidor: Google Cloud Run, servicio `gdpeto-api` (`europe-southwest1`), código en [`gateway/`](../gateway/). La pasarela anterior de Apps Script está retirada.
- Sin encargos abiertos anteriores al 19 dic 2026: lo pendiente de informes más antiguos es histórico.

## Versiones y respaldos

El respaldo de una versión es el SHA de su compilación. Para volver a ella: [respaldo.md](respaldo.md).

| Versión | Compilación | Qué cambió |
|---|---|---|
| 0.7.86 | `5fc73e7` | Al compartir o descargar en modo Historia se copia una URL corta y limpia (`storyLink`) antes de abrir la hoja de compartir, lista para el sticker de Enlace de Instagram (`0fd941b`) |
| 0.7.85 | `40e379b` | Al compartir en modo Historia se envía solo el archivo JPEG (`{ files }`) sin texto añadido para que aparezca Instagram Historias en Android (`d0bdbc1`) |
| 0.7.84 | `069d623` | Formato **Historia 9:16** (`1080×1920`, tema actual de la app) para compartir páginas enteras desde el Estoxo y fragmentos desde Recortar (`98aaad8`), y arreglo de cambio de mes en `publicar.yml` (`660465e`) |
| 0.7.83 | `5b6917b` | Estoxo agrupado en «Na páxina» y «Texto e saída» y cabecera de Resultados ligeramente compactada (`f2b949b`) |
| 0.7.82 | `5e0ec7d` | Extraídas las hojas (`ViewerSheets.tsx`) y utilidades (`viewerHelpers.ts`) de `Viewer.tsx`, tipado `WorkInfo`/`WorkPage` en `works.ts` y eliminados `any` en 8 módulos (`ba6f143`) |
| 0.7.81 | `08752cd` | Compilación web consolidada con Rollup/Vite (`experimentalMinChunkSize: 3000`): de 61 a 26 ficheros JS, 0 micro-chunks `<1 KB`, 1 único JS de arranque para Inicio y `sw.js` reducido de 53 a 26 entradas de precaché (`3036632`) |
| 0.7.80 | `01511f2` | Capturas del manifiesto `2-resultados.jpg` y `3-visor.jpg` regeneradas a 800×1776 sobre la app actual (texto «cargadas», `<mark>` con aire y Mesa de traballo en el visor) (`cc3fc08`) |
| 0.7.79 | `f258fe0` | `AppErrorBoundary` en `<main>`, `useEffect` de eventos globales en `App.tsx` sin re-registro, tres avisos de error pasan a `tryAgain()`, portada clicable como `<button>`, `<main>` en instalación, `var(--app-font)` en la Mesa y `--sp-*` en `KeyboardHelp`/selector de fecha, `404.html` con tema guardado y tokens de `DESIGN.md`, y aire lateral en `<mark>` (`a5b7c78`). En paralelo, pasarela endurecida: IP de Cloud Run en `X-Forwarded-For`, caché binaria con `304` sin re-descargar, `Vary: Origin`, streaming acotado y `SIGTERM` (`dcd190b`) |
| 0.7.78 | `d976199` | En Android, Atrás cierra menús, hojas, diálogos y el Subliñador sin enseñar una imagen vieja de la página; un toque en el borde del visor ya no esconde los controles ([informe](auditorias/2026-12-22-ir-y-volver.md)) (`58a5789`) |
| 0.7.77 | `ad62bf3` | Una sola forma de ir y volver, sin pasar por negro ni animar dos veces el gesto de Atrás; toda miniatura que abre el visor viaja; avisos en su sitio; el borde del visor ya no pasa página ([informe](auditorias/2026-12-22-ir-y-volver.md)) (`5af64bc`) |
| 0.7.76 | `a1ced85` | Los hallazgos del [audit de la 0.7.75](auditorias/2026-12-22-impeccable-audit-0.7.75.md), menos A7: marco de selección entero y fila entera al seleccionar en Gardados, títulos que crecen con la letra del teléfono, aviso de vídeo sin cortes y foco fuera de la cabecera (`bf8092e`) |
| 0.7.75 | `cca18c9` | Los trece hallazgos de la [crítica de la 0.7.74](auditorias/2026-12-22-impeccable-critica-pwa-0.7.74.md): aviso a los 3 s en colecciones lentas, la conexión sólo se nombra si falta, autor y año bajo el título de la ficha, abecedario entero al tocar y un solo selector de vistas (`1141a43`) |
| 0.7.74 | `8cfbcff` | La versión nueva ya no se queda atascada al activarse si Inicio está pidiendo «Tal día», ni deja la pantalla sin responder hasta 10 s (`b5d04fd`) |
| 0.7.73 | `af157a2` | Pulido final: un solo margen lateral, 16 o 24 px bajo la cabecera, papel con radio 6 y filas sin caja en toda la app; Axustes y Reorganizar ya no se descolocan a 320 px (`90204c5`) |
| 0.7.72 | `e02162d` | Toda grabación lleva imagen con un solo criterio, la ficha dice cuál es si es prestada, y Gravacións sonoras tiene portada (`46817ca`) |
| 0.7.71 | `b75de78` | «Arquivos persoais» explica que la Biblioteca sólo publica dos y enlaza el listado de fondos del Arquivo Dixital de Galicia (`faec813`) |
| 0.7.70 | `77d8786` | Un solo criterio de movimiento: entrar en colecciones, publicaciones e índices, desplegables, filas que se quitan o cambian de orden, barra de selección, menús, diálogos y avisos ([mapa](auditorias/2026-12-22-movimiento-un-criterio.md)) (`42b12b0`) |
| 0.7.69 | `275174d` | Los Índices dan todo lo que coincide (hasta 1.000), dicen cuántos hay y siguen con «Cargar máis»; antes cortaban en 50 personas, 100 obras o 25 títulos (`3bff988`). «Arquivos persoais» se comprobó con Galiciana: su Biblioteca sólo tiene dos fondos y la app muestra sus 131 obras |
| 0.7.68 | `148dd35` | Nombres de campo de las fichas en gris secundario (`2135674`) |
| 0.7.67 | `fe85fca` | Pulido de la crítica: índice de la Hemeroteca que sigue al llegar al final, borrar una sola búsqueda o lectura del historial con «Desfacer», silueta de carga de Resultados, márgenes de filtros y publicación, «Lectura e fonte», icono sin conexión y menú de Gardados |
| 0.7.66 | `a9e504d` | Un solo bloque de error en todas las pantallas, la conexión sólo se nombra en el visor cuando falta, y en Axustes la flecha hacia abajo despliega y la lateral cambia de pantalla |
| 0.7.65 | `2d363fd` | Zonas de toque de 44 px sin cambios a la vista, foco al cancelar «Novo cartafol», frase si falla la lista de un día y errores de red sin inglés técnico ([audit](auditorias/2026-12-22-impeccable-audit-0.7.62.md)) |
| 0.7.64 | `379efec` | Números de la Hemeroteca en filas con portada y fecha escrita; la portada vuela a la ficha (`91dbb5e`) |
| 0.7.63 | `f3e62de` | Espacios de Explorar completos: son y vídeo en la ficha, portadas propias, búsqueda y recuentos ([informe](auditorias/2026-12-22-espacios-de-explorar.md)) |
| 0.7.62 | `1ff96ed` | Comentarios y pruebas con palabras neutras; el código compilado no cambia (`eadfb92`) |
| 0.7.61 | `c65038d1` | Al volver, cada lista queda en la misma fila; las portadas laten sólo mientras cargan; foco en «Copia dos teus datos» ([informe](auditorias/2026-12-22-volver-al-sitio.md)) |
| 0.7.60 | `fe80539c` | `app.css` partida en trozos de menos de 1.000 líneas (`2a8850e`) |
| 0.7.59 | `52d4335` | Reorganizar: por debajo de 360 px se oculta la miniatura y los nombres cortos ya no se parten (`7324029`) |
| 0.7.58 | `9950109` | Escalas de iconos, espacios, radios y letra ([informe](auditorias/2026-12-22-tokens-escalas-0.7.58.md)) |
| 0.7.57 | `955e8ce` | Página 404 en gallego y español, dirección canónica |
| 0.7.56 | `1cd3a9d` | Límite del servidor con espera y repetición, menos peticiones en Resultados y Gardados ([informe](auditorias/2026-12-22-pixel-tres-skills-arreglos.md)) |
| 0.7.55 | `53f3a43` | Pruebas al día, manifiesto (`enctype`) y vigilancia de miniaturas rotas |
| 0.7.54 | `692fee3` | Página siguiente descodificada por adelantado, marcas al ampliar, menos cargas en Inicio y Explorar ([medición](mediciones/2026-12-22-mac-0.7.54/README.md)) |
| 0.7.53 | `df22dc3` | La pantalla empieza a moverse en el fotograma del toque ([informe](auditorias/2026-12-21-fluidez-animaciones.md)) |
| 0.7.52 | `8156014` | Pulido visual y de movimiento |
| 0.7.47 | `0955d32` | Rutas binarias del servidor, caché y compresión |
| 0.7.38 | `950083f` | Subliñador: el lápiz sólo se apaga cuando la persona lo apaga |
| 0.7.34 | `d029f0a` | Recomendaciones incluidas al compilar, LCP ([informe](auditorias/2026-12-20-lcp-recomendacions.md)) |
| 0.7.33 | `ceeb583` | Subliñador de un solo gesto |
| 0.7.26 | `45387b8` | `app.css` ordenada sin cambios en pantalla ([auditoría 0.7.21](auditorias/2026-12-19-auditoria-nova-0.7.21.md)) |
| 0.7.21 | `aba0bd1` | El CI deja de aplicar parches y ejecuta las pruebas unitarias |

## Falta comprobar en un teléfono real

- Movimiento de la 0.7.70: desplegar, quitar una fila del Historial, Reorganizar y entrar en una colección.
- Paso de página con imágenes grandes. Si sigue a tirones, el siguiente paso es servir una copia al ancho de la pantalla desde el servidor.
- Volver del visor a Gardados y portadas de la Hemeroteca (0.7.61).
- Reproductor de son (también con la pantalla bloqueada), vídeo y vuelo de la portada a la ficha (0.7.64).
- Escalas de la 0.7.58.
- Barra inferior durante una búsqueda con el teclado abierto.

## Deuda técnica menor (sin urgencia)

- **Anotaciones `any` restantes (~30 en `pwa/src/`):** tras tipar `Viewer.tsx`, `works.ts`, `recoData.ts`, `Search.tsx`, `Archive.tsx`, `App.tsx`, `downloads.ts` y `storage.ts` en la `0.7.82`, los `any` pendientes se concentran en `Catalogue.tsx` (17, respuestas dinámicas de colecciones/fichas), `preferences.ts` (7) y `backup.ts` (6, compatibilidad con campos futuros/desconocidos de copias Android). Sin impacto en ejecución; sustituibles por `unknown` + tipos explícitos en una limpieza dedicada.
- **Tamaño de `Viewer.tsx` (~94 KB):** tras extraer `ViewerSheets.tsx` y `viewerHelpers.ts`, conviene evitar añadir nuevas hojas o utilidades dentro de `Viewer.tsx` para mantener acotada la física de gestos y zoom.
