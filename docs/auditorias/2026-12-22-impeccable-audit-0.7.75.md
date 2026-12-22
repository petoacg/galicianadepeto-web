# Impeccable audit · PWA 0.7.75 (22 dic 2026)

> **Después (22 dic 2026):** A1, A2, A3, A4, A5, A6 y A8 están aplicados, con sus pruebas en `probas/audit-0.7.75.spec.mjs` (A5, en las que ya abrían «Ler texto»). Al crecer los títulos (A2), la cabecera «Cartafoles» se salía con la letra al 200 %, y la barra «Descargar» ya lo hacía: ahora bajan de línea. El 13 de la Mesa sigue sin crecer, a propósito. A7 espera a la tanda de lector de pantalla. El selector de fecha de Explorar lleva su letra escrita a mano (16 px) y tampoco crece: queda anotado.

**17/20, buena.** La misma nota que la [0.7.62](2026-12-22-impeccable-audit-0.7.62.md). No hay fallos P0 ni P1. Hay tres P2 y cinco P3. Es un informe: no se ha cambiado código de la app.

La nota no sube, aunque los dos P2 anteriores están arreglados, porque esta vez se probó lo que entonces quedó fuera (letra del sistema por encima del 115 %, son y vídeo, foco atrapado en las hojas) y ahí aparecieron fallos. Uno de los tres P2 es nuevo de la 0.7.75.

## Puntuación

| # | Dimensión | 0.7.62 | 0.7.75 | Lo principal |
|---|---|---|---|---|
| 1 | Accesibilidad | 3/4 | 3/4 | Hojas, teclado y contraste bien; algunos títulos no crecen con la letra del sistema |
| 2 | Rendimiento | 3/4 | 3/4 | Inicio pinta lo grande en 2,4 s, igual que antes; con 300 páginas guardadas responde en menos de 0,2 s |
| 3 | Temas claro y oscuro | 4/4 | 4/4 | Colores por variable en los dos temas |
| 4 | Adaptación al móvil | 3/4 | 3/4 | Sin desbordes de 320 a 390 px; el aviso de fallo del vídeo se corta |
| 5 | Coherencia de la implementación | 4/4 | 4/4 | El detector no encuentra nada; un marco mal recortado, aislado |
| | **Total** | **17** | **17** | |

## Veredicto de integridad

Pasa. La interfaz sigue un sistema propio y reconocible. El detector de Impeccable da 0 hallazgos en `pwa/src`. Los `!important` bajan de 23 a 17.

## Qué fue de los hallazgos de la 0.7.62

| Hallazgo | Estado |
|---|---|
| P2 · Errores de red en inglés técnico | Arreglado: con «fetch failed», Coleccións y Hemeroteca muestran «Galiciana non responde agora» |
| P2 · Botones de menos de 44 px | Arreglados los cuatro que se señalaron. Queda la casilla de Gardados (A8) |
| P3 · Textos partidos a 320 px | Sigue, por decisión. Nada se pierde |
| P3 · Instalación sin región principal | Sigue, para la tanda de lector de pantalla |
| P3 · Hojas de estilo en capas | Mejora: menos `!important` |

## Hallazgos

### A1 · P2 · El marco de lo seleccionado en Gardados sale sin los lados
- **Dónde:** Gardados, «Todo o gardado», al pulsar «Seleccionar». `pwa/src/estilos/paridade-3.css`: `.picked::after` (línea 378) y `.archive-work` (línea 699).
- **Qué pasa:** se ven la línea de arriba y la de abajo, pero no las laterales. En Resultados el marco está completo. Ocurre en claro y oscuro, a 320 y 390 px.
- **Por qué:** el marco sobresale 10 px y la obra sólo deja pintar 8 px fuera de su caja (`overflow-clip-margin:8px`). Es nuevo de la 0.7.75: antes sobresalía menos.
- **Arreglo:** ampliar ese margen por encima de lo que sobresale el marco, y una prueba que mire los lados. Con 12 px puestos a mano en el navegador, el marco sale entero.
- **Categoría y orden:** coherencia. `/impeccable polish`

### A2 · P2 · Algunos títulos no crecen con la letra del sistema
- **Dónde:** «Todo o gardado», «Cartafoles» y «Subcartafoles» en Gardados; la fecha, «Hemeroteca», «Coleccións» e «Índices do catálogo» en Explorar. `pwa/src/main.tsx`, línea 12.
- **Qué pasa:** con la letra al 130 %, esos títulos siguen a 18 px mientras los nombres de cartafol suben a 20. Con el 200 %, el título queda mucho más pequeño que el texto de debajo.
- **Por qué:** `startNativeTextScale` recibe la lista de tamaños que debe ampliar y falta el 18. El 13 también falta, pero sólo lo usan el visor y la Mesa. En Axustes, tres textos llevan el tamaño escrito a mano y tampoco crecen (`.about-name` y `.about-note`, `paridade-2.css`, líneas 12 y 16).
- **Desde cuándo:** ya pasaba en la 0.7.62. Aquel audit probó el 115 % y sólo buscó textos cortados.
- **Norma:** WCAG 2.2, 1.4.4 (AA).
- **Arreglo:** añadir el 18 a la lista, usar variables en Axustes y una prueba que compare los `--sp-*` del CSS con la lista. Decidir aparte si la Mesa debe crecer.
- **Categoría y orden:** accesibilidad. `/impeccable typeset`

### A3 · P2 · Si falla el vídeo, «Abrir en Galiciana» se corta
- **Dónde:** ficha de un vídeo. `visor-catalogo.css`, líneas 65 y 71 (`.record-cover.film`), y `Media.tsx`, `VideoPlayer`.
- **Qué pasa:** a 320 px el enlace queda pegado al borde de la caja. Con la letra al 150 % en un móvil de 360 px, o al 200 % en uno de 390, se corta. Es la única salida además de «Reintentar».
- **Por qué:** el aviso va dentro de una caja con proporción fija de 16:9 que oculta lo que sobra.
- **Arreglo:** que la caja tome la altura de su contenido cuando muestra el aviso, manteniendo 16:9 como mínimo.
- **Categoría y orden:** adaptación. `/impeccable harden`

### A4 · P3 · Con la letra al 200 % se cortan dos datos
«Orde: Última actividade» en «Todo o gardado» y «40 números dispoñibles» en una publicación se salen por la derecha a 390 px. El botón de orden sigue funcionando. Al 130 % (360 y 390 px) y al 150 % (360 px) no ocurre. Arreglo: dejar que esas dos filas bajen de línea. `/impeccable adapt`

### A5 · P3 · El botón «Ler texto» se llama de otra manera por dentro
En Estoxo se lee «Ler texto», pero su nombre accesible es «Ler e copiar texto» (`Viewer.tsx`, línea 732). Quien maneja el teléfono por voz dice lo que ve y puede no encontrarlo (WCAG 2.5.3, A). Es una palabra. `/impeccable clarify`

### A6 · P3 · En Resultados, el foco de teclado puede quedar bajo la cabecera
Con la lista desplazada unos 90 px, al volver con el tabulador al buscador, el campo y sus dos botones reciben el foco tapados por la cabecera (WCAG 2.4.11, AA). La página reserva sitio abajo (`scroll-padding-bottom`), pero no arriba. Sólo afecta con teclado físico. `/impeccable adapt`

### A7 · P3 · La pantalla de instalación sigue sin `<main>`
Para la tanda de lector de pantalla.

### A8 · P3 · En Gardados, seleccionar exige acertar en la casilla o en la miniatura
En Resultados se marca tocando cualquier parte de la fila. En Gardados responde la miniatura, pero no el espacio vacío de la derecha ni un toque 10 px por debajo de la casilla, que mide 20 px. La miniatura es grande y evita el fallo de WCAG, pero la misma acción se comporta de dos maneras. Arreglo: que responda la fila entera, como en Resultados. `/impeccable adapt`

## Avisos de las herramientas que no cuentan

- **Casillas de 20 px en Resultados:** toda la fila responde al toque, según el código. En Gardados no es así: ver A8.
- **«Reorganizar» y «Novo» con 0 px de toque:** se midieron con el menú abierto, que los cubre a propósito.
- **Títulos de «Un día» recortados:** son largos y acaban en puntos suspensivos.

## Medidas

Red de 1,6 Mb/s con 150 ms, procesador frenado cuatro veces, gzip. Mediana de tres cargas por versión, con las recomendaciones publicadas:

| Inicio | 0.7.62 | 0.7.74 | 0.7.75 |
|---|---|---|---|
| Primer pintado | 0,97 s | 0,98 s | 0,96 s |
| Contenido principal | 2,48 s | 2,48 s | 2,44 s |
| Saltos de diseño | 0 | 0 | 0 |

Respuesta al toque con 300 páginas guardadas y 40 cartafoles, procesador frenado cuatro veces, una pasada:

| Acción | Tiempo |
|---|---|
| Abrir Gardados | 80 ms |
| Abrir «Todo o gardado» | 88 ms |
| Seleccionar | 112 ms |
| Seleccionar todas | 88 ms |
| Cancelar la selección | 168 ms |
| Escribir en el buscador | 96 ms |
| Ir a Buscar | 120 ms |

Todas quedan por debajo de los 200 ms que se consideran buenos.

## Lo que está bien

- **Pantallas:** 57 a 390 px (oscuro, gallego) y 56 a 320 px (claro, español), sin desborde horizontal. axe sólo señala A5 y las casillas de 20 px.
- **Hojas:** en Elixir ano, Novo cartafol, Organizar, Estoxo y «Lectura e fonte» el foco no se escapa, Escape cierra y el foco vuelve al botón de origen.
- **Foco visible** en las ocho pantallas recorridas, con 45 tabulaciones en cada una.
- **Abecedario nuevo:** 27 letras de 50 × 48 px.
- **Movimiento reducido:** nada se desplaza al cambiar de pestaña, desplegar Opcións, abrir el visor ni abrir Estoxo.
- **Letra al 130 %:** nada cortado a 360 ni a 390 px en 14 pantallas.

## Patrones que se repiten

- **Listas escritas a mano que se quedan atrás.** El 18 entró en la escala de letra y no en la lista que la amplía (A2).
- **Dos números que dependen uno del otro sin saberlo.** El marco y su margen de pintado (A1). Una variable común o una prueba lo evita.

## Orden propuesto

1. **[P2] `/impeccable polish`:** el marco de Gardados (A1).
2. **[P2] `/impeccable typeset`:** el 18 en la lista y los textos de Axustes (A2).
3. **[P2] `/impeccable harden`:** el aviso del vídeo (A3).
4. **[P3] `/impeccable adapt` y `/impeccable clarify`:** A4, A5, A6 y A8.
5. **`/impeccable polish`** como cierre. A7 espera a su tanda.

Son arreglos pequeños. Con todo menos A7 resuelto, accesibilidad y adaptación podrían subir un punto cada una: 19/20.

## Cómo se midió y límites

- Compilación publicada `cca18c9`, servida desde el repositorio. La web pública no es accesible desde la nube.
- Chromium emulando un móvil táctil. Galiciana simulada con datos inventados: miniaturas y páginas son huecos de relleno.
- La letra del sistema se simuló haciendo creer a la app que el teléfono pedía 130, 150 o 200 %. Falta verlo en un Android real.
- axe no sabe decidir el contraste de los textos que están sobre imágenes o capas; esos no se midieron uno a uno.
- No se repitió la batería de pruebas: la 0.7.75 pasó 378 de 379 al publicarse y el código no ha cambiado.
- Sin probar: teléfono real, lector de pantalla, Safari, gestos con el dedo, reproducción real de son y vídeo, uso sin conexión y datos reales de Galiciana. El paso de página con imágenes grandes sigue pendiente de prueba en un teléfono real.
