# Crítica Impeccable · Galiciana de Peto 0.6.174

Método dual-agent: Assessment A `critique174_a` (evaluación UX), Assessment B `critique174_b` (detector y navegador), independientes y sin consulta del otro informe. Verificación separada de los cambios: `critique174_functional`, más batería completa del agente principal. Se incorporaron las capturas y el nuevo criterio de la persona responsable sobre las barras del visor. La nota de las diez heurísticas procede de A; las comprobaciones adicionales explican el alcance de los hallazgos sin recalcular la nota retrospectivamente. Versión pública `38d3a8f`.

## Puntuación de salud del diseño

| # | Heurística | Nota | Hallazgo y siguiente punto |
|---|---|---:|---|
| 1 | Visibilidad del estado | 3/4 | F3, F10, F14: comunicar alcance, errores y consulta pendiente. |
| 2 | Correspondencia con realidad | 3/4 | F1, F2, F4, F6: referencias, procedencia de folio y fechas. |
| 3 | Control y libertad | 4/4 | Atrás, guardar/deshacer, confirmar reemplazo y cerrar instalación. |
| 4 | Coherencia y estándares | 3/4 | F7, F12, F16: controles útiles, escala y capturas actuales. |
| 5 | Prevención de errores | 3/4 | F1, F2: no inducir citas erróneas. |
| 6 | Reconocimiento | 3/4 | F4, F5, F6, F7 y F8: contexto visible y acciones descubribles. |
| 7 | Flexibilidad y eficiencia | 3/4 | F3, F7 y F9: más espacio de lectura y recuperar copia. |
| 8 | Estética y economía | 3/4 | F3, F5, F11, F18: disponer contenido y controles según uso. |
| 9 | Recuperación de errores | 3/4 | F9, F10, F13: recuperaciones de instalación y exportación. |
| 10 | Ayuda y documentación | 3/4 | F7 y F8: ayuda concreta en lectura. |
| **Total** | | **31/40 · 7,75/10 · Buena** | Próximo objetivo: solucionar problemas de precisión, instalación y lectura en 320/115%. |

## Especificidad e impresión general

Galiciana de Peto tiene identidad propia de archivo gallego en el móvil: vieira, facsímiles, búsqueda OCR, marcas, comentarios y notas de referencia, portadas reales y descubrimiento de prensa por fecha. Grafito/celeste, papel original, ámbar y amarillo de hallazgo organizan los significados. La navegación de tres pestañas, las ayudas de copia, notas y carpetas transmiten control. El hilo buscar, leer, guardar, anotar y exportar es reconocible. El mayor margen está en precisión de referencia, recuperación fiable después de una actualización y comodidad de lectura con pantalla estrecha y letra ampliada.

Fortalezas: (1) documento como centro, (2) archivo personal protegido, con confirmaciones, deshacer y ZIP previsualizado, (3) interfaz móvil y estados de red coherentes. La carga cognitiva es moderada: quedan fricciones de agrupación y opciones en el menú del visor (más de 9 acciones en la hoja), memoria para corregir referencias, y jerarquía en anchos estrechos. La búsqueda y las listas usan revelación progresiva. El pico emocional es encontrar una página, abrir el recorte real y guardarlo con su nota; el valle es una referencia imprecisa, esperar sin resultado visible o recuperar una instalación antigua. La versión actual conserva la navegación y el contenido útil.

## Todos los hallazgos (18)

| ID | P | H | Dónde | Problema y evidencia | Propuesta |
|---|---|---|---|---|---|
| F1 | P1 | 2,4,5 | Visor, Compartir | En seis perfiles simulados, cápsula «Páx. 1 · 2/6» y título compartido «páx. 2» pese a enlace correcto con `page=2&label=1`. | Usar la referencia de folio y posición del visor, conservar enlace y validar imagen, folio romano, sin etiqueta y PDF. |
| F2 | P1 | 2,5 | Cadernos de Lingua, nº 8 | Imagen real imprime 128 y app muestra 130 (la etiqueta de Galiciana es 130). La fuente puede suministrar un número posicional; no se ha determinado su procedencia. | Investigar la procedencia; distinguir etiqueta del catálogo o imagen de folio comprobado, conservar identificador y permitir anotar el folio real. |
| F3 | P1 | 1,7,8 | Visor, alcance OCR a 320×760 y 115% | «Só aquí nos resultados» se estrecha en cinco líneas, corta «resulta/dos» junto a «Buscar nas 169 páxinas»; cápsula ~205 px, resta espacio al facsímil. | Distribuir estado y acción en dos filas o abreviar la acción con nombre accesible completo; verificar números largos y 100/115%. |
| F4 | P2 | 2,6 | Resultados / visor | Se pierde el mes y año en «Cadernos de Lingua: Número 8 - 1993 xullo» al abreviar. | Mostrar fecha parcial «xullo de 1993 · Número 8», sin inventar día. |
| F5 | P2 | 6,8 | Inicio | Tal día completo a 320×760 instalado 100% (y=601–657, nav=680); a 115% y=640–696, oculto por barra. En navegador 320/100–115% queda parcial/fuera. | Disposición adaptativa para la cabecera y recomendación; mantener comentario, escala y gesto. Prioridad PWA instalada. |
| F6 | P2 | 2,6 | Explorar | «789 xornais e revistas · 1800–2…» corta el año final a 320/115%. | Mostrar recuento y rango completo en dos líneas cuando no quepan. |
| F7 | P2 | 4,6,7,10 | Visor ⋮ | «Outros controis de lectura» visible en táctil y vacío al abrirlo. Confirmado en captura física de la persona responsable y emulación; `Viewer.tsx:557` sólo renderiza contenido con `fineMouse`. | En móvil ocultar desplegable sin contenido; mostrar únicamente controles que funcionen en cada modalidad. |
| F8 | P2 | 6,10 | Recomendación en visor | Comentario editorial flotante sin indicio visible de salida; diseño limpio aprobado por la persona responsable. | Indicio breve al primer uso o acción secundaria «Ocultar comentario» si se acepta, respetando la preferencia del usuario. |
| F9 | P2 | 7,9 | Nota de referencia | Si falla el portapapeles se avisa, pero falta la cita completa seleccionable. Demostrado en código, no activado el fallo en navegador. | Mostrar cita completa seleccionable en el propio editor ante rechazo. |
| F10 | P2 | 1,9 | Visor, compartir | Se ignora cualquier rechazo de `navigator.share`, incluidos errores técnicos. Código confirmado; payload probado, error técnico no simulado. | Tratar aparte la cancelación voluntaria; recuperar la acción copiando enlace y referencia. |
| F11 | P3 | 8 | Axustes, 320/115% | La versión y nota de actualización se estrechan en seis líneas al lado de «Comprobar». | Reorganizar fila sólo cuando no haya espacio. |
| F12 | P2 | 4,8 | Comentario editorial en visor | `1.0625rem` literal elude la escala nativa Android a 115% (los tokens cambian, la raíz no). | Aplicar escala tipográfica del diseño, verificar altura, scroll y legibilidad. |
| F13 | P1 | 1,3,9 | Recuperación del navegador 0.6.172 | Dos pestañas antiguas y gate diferido jamás abierto: reparación reduce 2218→390, pero al confirmar Instalar falta el chunk antiguo `c-6BLKMTOC.js` y aparece «Non se puido abrir a axuda de instalación». Dos reproducciones. `abrir.html` sí instala con el contexto conservado. | Recuperación transparente hacia gate actual o compatibilidad de dependencias del shell viejo; probar con dos pestañas desde raíz y badge, hasta petición del prompt. |
| F14 | P2 | 1,3,7 | Filtros durante consulta | «Buscar de novo» con mismos criterios deja form=true después de completar la solicitud y cero resultados visibles; sólo una petición. Con criterios distintos funciona, incluida respuesta vieja tardía. | Cerrar Filtros y mostrar Resultados con la solicitud ya pendiente; conservar deduplicación e historial. |
| F15 | P3 | 1,3 | Explorar | Si falla portada directa y pasarela, el efecto cambia automáticamente la fecha aunque no se pulse «Outro día». | Mantener fecha seleccionada y dar opción de reintentar/cambiar por decisión del lector. |
| F16 | P3 | 4,8 | Captura Inicio para instalación | Captura actual correcta de interfaz, pero se ven dos portadas vacías/pendientes de Tal día. | Recapturar con las tres portadas cargadas, comprobar imagen antes de distribuir. |
| F17 | P3 | 7 | Presupuesto de arranque | Prueba automatizada mide 779.040 bytes de JS frente al máximo propio de 779.000, también aislada. PDF sigue fuera de primera carga. | Recuperar margen real de JS, sin elevar el límite para hacer pasar la prueba. |
| F18 | P2 | 4,8 | Visor ampliado, barras de posición | la persona responsable confirma en Pixel barras vertical/horizontal visibles al descansar el dedo y pide ocultarlas al finalizar el gesto. CSS usa `scrollbar-width:thin` y `scrollbar-color` del viewport; el navegador no garantiza la caducidad que quiere. | Según criterios Emil, hacer indicadores superpuestos, sin espacio reservado ni captura de toques. Aparecen instantáneamente al empezar a desplazar o ampliar; siguen el gesto 1:1, quedan 200 ms desde la liberación del último dedo y desaparecen en 150 ms de opacidad con `--ease-out` (0.23,1,0.32,1). Si vuelve a tocar y mover se interrumpe el fundido. Con reducir movimiento, ocultar directamente al vencimiento. No cambiar física/zoom ni estado del documento. |

P0=0, P1=4, P2=10, P3=4. F1–F12 proceden de A, F13–F16 de verificación funcional, F17 de la suite, F18 de la persona responsable y revisión Emil. Recomendaciones de mayor prioridad: `$impeccable harden`, `$impeccable clarify` para F13/F1/F2/F14 (confirmar fuente de numeración), `$impeccable adapt` y `$impeccable layout` para F3/F5/F6/F11, `$impeccable harden` para F9/F10/F15, `$emil-design-eng`/`gestures`/`animation-performance` para F18, `$impeccable optimize` para F17 y `$impeccable polish` final. La espera de 200 ms y salida de 150 ms son una decisión concreta derivada del criterio de Emil de feedback inmediato y animación breve para acciones frecuentes, no una cita literal de la skill.

## Verificación de los cambios anteriores

| Cambio anterior | Estado verificado |
|---|---|
| F1 número local en Explorar | Parcial. Fecha y botón listos en 81 ms con portada remota retrasada 600 ms, conserva selección al volver y recargar; «Outro día» cambia; falla estabilidad si también falla la imagen. |
| F2 un extracto OCR | Pasa. 1 → 3 extractos al pulsar «Ver 2 máis». |
| F3 primer pliegue | Parcial. Pasa en 390×844 y 320/100% instalada. No en 320/115% y navegador 320. |
| F4 respaldo de categorías | Pasa. Ocho miniaturas fallidas, categorías semánticas y 84×112 px. |
| F5 temas plegados | Pasa. Ocho opciones, selección «Tema: Anuncios» persistente y aria-expanded coherente. |
| F6 buscar durante consulta | Parcial. Nuevos criterios sobrescriben correctamente una respuesta anterior tardía; criterios idénticos dejan Filtros abiertos. |
| F7 carrusel y anchura | Pasa. 8 recomendaciones reales y gestos táctiles CDP, 1/8→8/8, scroll local 2148, documento/viewport 390 y scrollX=0; accesible. |
| F8 capturas e iconos | Pasa con matiz. 3×800×1776, iconos 192/512/180 y zona maskable correcta; dos portadas pendientes en Inicio. |
| F9 imagen social | Pasa. 1200×630 y metadatos/URL concordantes en index y abrir. |
| F10 badge | Pasa. Identidad, accesibilidad y enlace a mismo ámbito de instalación. |
| Correcciones 0.6.173–174 | PWA limpia y navegador de producción con 8 recomendaciones, tres pestañas, diálogo y Gate correctos; CDP installability sin errores y solicitud emulada. Caché .172: ancho recuperado y datos conservados, pero shell anterior con Gate no descargado falla si espera actualización, mientras abrir.html funciona. |

## Personas y carga cognitiva

Casey (móvil distraído): el visor y comentario a 320/115% comen espacio y cuesta reconocer su salida. Riley (prueba deliberada): comparte folio distinto, encuentra control vacío y errores de copiar/compartir sin alternativa. Alex (investigación recurrente): necesita confianza en fecha y folio, acceso a consulta pendiente y archivo protegido. Usuario con versión antigua: su ancho se recupera, pero si no había abierto la ayuda y otra pestaña bloquea la activación requiere la entrada de red. El documento original, el historial y la copia son fortalezas que ayudan a todos estos recorridos.

## Detector y pruebas

Fuente `pwa/src` CLI `detect --json` exit 0, `[]`; inventario 24 TSX, 34 TS, 7 JSON y CSS (no se confunde inventario con recuento de archivos analizados). Chromium móvil visible, inyección en 10 combinaciones (5 vistas × 390×844/320×760), cada una con contexto fresco. Tres avisos de dos reglas en Explorar: jerarquía plana por relación 1,22 frente a 1,25 (el peso y el espaciado distinguen roles), tarjeta casi al borde (asomo deliberado de estante horizontal). Se consideran observaciones de baja confianza/falsos positivos en contexto. No se hallan otros patrones; cero errores JS o desbordamientos generales en los estados finales inspeccionados. A cubrió estados reales y de error, búsquedas, archivo, nota, ZIP, visor y consulta OCR; B usó fixtures controlados. Agente funcional examinó ocho recomendaciones reales, escala 100/115%, idiomas y navegador/instalada simulada. La prueba física del Pixel, WebAPK, TalkBack y VoiceOver no está automatizada; la persona responsable confirmó que la versión actual funciona y aportó las dos capturas de F7/F18.

TypeScript correcto, 69/69 unitarias. Playwright 193 pruebas en 16 bloques, 191 aprobadas inicialmente; gesto de recorte pasó aislado; presupuesto de primera carga sigue fallando (779.040 vs 779.000). Resultado acumulado 192/193 tras reintento; ninguna modificación de producto en este encargo. Los servidores e instancias de Chrome se cerraron. Fuente de evidencia independiente: informes adjuntos de A, B y funcional. Las pruebas no autorizan certificar iPhone físico ni toda la colección de Galiciana.

## Preguntas para la siguiente ronda

1. ¿Aplicar primero los cuatro P1 o los 18 problemas de punta a punta con nueva validación de instalación?
2. Para F8, ¿indicio sólo la primera vez o acción discreta de menú «Ocultar comentario»? F18 ya queda decidido por la persona responsable: indicadores sólo durante el gesto y pequeña espera de salida.
