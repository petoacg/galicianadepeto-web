Método: dos evaluaciones independientes (A: critique157_a · B: critique157_b).

# Galiciana de Peto · Impeccable Critique 0.6.157

18 de diciembre de 2026. Fuente `2f779bf`; compilación publicada `96d7669`. Auditoría de diseño y experiencia para la PWA móvil instalada, el navegador móvil y la pantalla completa. Versión confirmada en Axustes y en GitHub Pages.

## Nota global

**29/40 (72,5 %, 7,25/10) · Buena.** Identidad visual propia y arquitectura de investigación sólida. El punto prioritario es la integración del nuevo lector PDF con el sistema de notas y referencias. El resultado refleja las diez heurísticas de Nielsen que usa la skill, según la evaluación independiente A.

| H | Heurística | Nota | Hallazgos para mejorar un punto |
|---|---|---:|---|
| 1 | Visibilidad del estado | 3/4 | F2, F14, F16 |
| 2 | Lenguaje y correspondencia con el mundo real | 3/4 | F1, F10 |
| 3 | Control y libertad | 3/4 | F4 |
| 4 | Consistencia y estándares | 3/4 | F3, F6, F15, F16 |
| 5 | Prevención de errores | 2/4 | F1 → 3/4 |
| 6 | Reconocimiento frente a memoria | 3/4 | F7, F8 |
| 7 | Flexibilidad y eficiencia | 3/4 | F4, F5, F13, F15 |
| 8 | Estética y minimalismo | 3/4 | F6, F9 |
| 9 | Diagnóstico y recuperación | 3/4 | F2, F11 |
| 10 | Ayuda y documentación | 3/4 | F12, F13, F14 |
| | **Total** | **29/40** | **Buena** |

## Identidad y fortalezas

El producto tiene carácter propio. La vieira, las portadas históricas, las efemérides y la Nota de referencia orientan al investigador y la búsqueda OCR atiende grafías, nombres y errores de reconocimiento.

- Las tres pestañas principales ofrecen un recorrido inteligible. El acceso a búsquedas, exploración cronológica y archivo personal mantiene una relación clara.
- El lector de facsímiles concede protagonismo al documento, con resaltados y controles coherentes. Las nuevas cabeceras funcionan en los tamaños comprobados.
- Gardados y la Nota de referencia preservan el contexto. Al haber cambios, la acción inferior de guardado facilita el trabajo con el teclado.

El detector sobre `pwa/src` (66 archivos en el directorio, entre ellos 24 TSX y 34 TS) devolvió `[]`. La URL publicada a 390 × 844 devolvió dos advertencias de `hover-layout-shift` en el buscador. Al enfocar «Como buscar» o la lupa, la etiqueta interior flota 8 px. La caja, los dos botones exteriores y las acciones inferiores permanecen en la misma posición y tamaño. Se descartan como falsos positivos del detector de desplazamiento de diseño. La lupa mide 40 × 40 px visuales y su área efectiva, mediante pseudoelemento, es 48 × 48 px.

## Prioridades

1. **F1 · P1 · `/impeccable harden`**. Una nota desde la página interna 2 del PDF se atribuye a la página 1. Corregir el modelo de referencia y reapertura de PDF, incluidas las notas y el guardado. Conservar los identificadores de imágenes METS y los datos anteriores.
2. **F2, F11 · P2 · `/impeccable harden`**. Estado de PDF sin conexión que oculta el error y ofrece recuperación sin acceso directo a la nota local. Integrar la recuperación con el patrón del visor.
3. **F3, F4, F5 · P2 · `/impeccable adapt` y `/impeccable audit`**. Agrupar controles, salto directo de página y exposición de la capa de texto PDF cuando esté disponible.
4. **F13, F14, F15, F16 · P2 · `/impeccable adapt`, `/impeccable audit`, `/impeccable colorize`**. Recuperar la escala tipográfica, mostrar ayuda de primer uso y aumentar el contraste del icono de ausencia de portada.
5. **F7, F8, F9, F10, F12 · P2/P3 · `/impeccable layout`, `/impeccable clarify`, `/impeccable harden`**. Hacer descubribles los temas, facilitar la consulta activa, compactar acciones, mantener número impreso y armonizar el nombre de Historial.

## Todos los hallazgos

**16 en total: 0 P0, 1 P1, 13 P2 y 2 P3.** Aportación de la revisión de diseño: F1–F12. Aportación de la revisión de navegador y código: F13–F16.

| ID | P | H | Ubicación y evidencia | Problema | Corrección |
|---|---|---|---|---|---|
| F1 | P1 | 2,5 | `PdfReader.tsx`, `Viewer.tsx`, Gardados. PDF sintético de dos páginas identificables por color. | En la interna 2, la hoja y el editor dicen «Páxina 1». Guardar la nota de página 2 la lista bajo 1 y al reabrir muestra la página interna 1. | Modelar la página interna PDF aparte del identificador METS, usarla en notas, guardados y reapertura. Mantener compatibilidad con datos existentes. Si se eligiera guardar un PDF como documento, identificar esa unidad y explicar el punto de reapertura. |
| F2 | P2 | 1,9 | Visor PDF offline, 320 px/115 %, `.pdf-reader-notice`. | El aviso general de red cubre totalmente «Non se puido abrir o PDF aquí.». | Integrar el estado de error del lector con el aviso global y reservar espacio a texto y acciones. |
| F3 | P2 | 4 | `.pdf-reader-controls`, 320 px/115 %. | Reducir queda en la primera fila, ampliar pasa sola a la segunda. | Mantener cada grupo de paginación y ampliación completo si necesita dos filas. |
| F4 | P2 | 3,7 | `PdfReader.tsx`. | El indicador de página es texto fijo, sólo hay anterior/siguiente. | Reutilizar «Ir á páxina» para introducir una posición interna válida. |
| F5 | P2 | 7 | `PdfReader.tsx`, canvas con `role=img`. | El lector no ofrece la capa de texto de un PDF que la tenga ni «Ler e copiar texto». Evidencia de código y estructura accesible. | Exponer selección o lectura/copia del texto disponible, indicar cuando no existe y conservar acceso al original. |
| F6 | P3 | 4,8 | Hoja de acciones PDF. | Encabezado «Lectura» vacío. | Mostrarlo sólo cuando haya acciones. |
| F7 | P2 | 6 | Buscar con filtros, 320 px/115 %. | Las tres primeras opciones de temas visibles parecen completar la lista; hay cinco más fuera de pantalla. | Mostrar indicio de desplazamiento o revelación progresiva de temas con altura estable. |
| F8 | P2 | 6 | Visor de facsímiles, 320 px/115 %. | `mestre canteiro` aparece como `mest...` junto a contador y flechas. | Dar acceso al término completo sin perder la posición ni alterar controles. |
| F9 | P2 | 8 | Resultados, 320 px/115 %. | «Seleccionar» cae aislado y reduce contenido visible en el primer pliegue. | Agrupar las acciones y espaciar con precisión, manteniendo blancos táctiles. |
| F10 | P2 | 2 | `readingHistory.ts`, `History.tsx`. | `ReadingVisit` conserva posición numérica de imagen, sin `label`, y la presenta como página impresa. Riesgo identificado en código, sin reproducción con numeración divergente en esta revisión. | Conservar el número impreso cuando exista y reutilizar el formateador de página de Resultados/Gardados. Preservar datos antiguos. |
| F11 | P2 | 9 | PDF guardado, sin red. | Sólo reintento y original externo a la vista. Acceso a nota local oculto en la hoja. | Ofrecer «Ver a nota» cuando haya nota y explicar qué se conserva. |
| F12 | P3 | 10 | `SearchHelp.tsx`, «Afinar paso a paso». | «As túas buscas» (y «Tus búsquedas») lleva al nombre anterior de Historial. | Usar «Historial» en gallego y español. |
| F13 | P2 | 10,7 | `app.css` 1214–1237, ayuda «Como buscar», 390 px. | Introducción y cuerpos 16 px, ejemplos 14 px tanto al 100% como al 115%. El título sí pasa de 22 a 25,3 px. | Usar los tokens `--sp` y alturas de línea correspondientes. |
| F14 | P2 | 1,10 | Ayuda inicial de la vieira en Resultados, 320 × 690/115 %. | Ayuda y=601–694 frente a barra fija y=610; «Entendido» queda totalmente oculto. Reproducido en navegador oscuro e instalada simulada clara; desplazarse 130 px la muestra. | Colocar la ayuda encima del control si falta espacio o reservar espacio visible. |
| F15 | P2 | 4,7 | `.tab-root-bar h1` a menos de 360 px. | Las cabeceras principales se mantienen a 19 px al aumentar la letra al 115%. | Adaptar la composición del título a la escala de texto, manteniendo legibles las acciones. |
| F16 | P2 | 1,4 | Inicio «Tal día como hoxe», miniatura ausente provocada en simulación. | Icono `#B2C3D0` sobre papel `#E8E2D4` (1,40:1). Casi imperceptible. | Aplicar un tono oscuro específico para el papel con contraste de al menos 3:1. |

## Carga cognitiva, recorrido y perfiles

Carga moderada (3 de 8 incumplimientos de la rúbrica). Los temas, las acciones del visor y la consulta abreviada reclaman memoria y hacen difícil reconocer opciones fuera de pantalla. En PDF se pierde contexto de la página en que se anota y el agrupamiento del zoom se rompe al desdoblar las acciones. El foco, la agrupación general, jerarquía, secuencia y revelación progresiva son sólidos.

El recorrido lleva de la curiosidad por las portadas al hallazgo OCR y a la satisfacción de conservarlo con una nota. En un PDF, la nota puede confirmar el guardado y aparecer vinculada a otra página interna. Para una aplicación investigadora, ese desajuste erosiona la confianza. Interpretación de recorridos, sin entrevistas.

- Primera visita: Buscar es claro, pero algunos temas quedan fuera del área visible, y el aviso inicial de la vieira se puede quedar bajo la navegación a 320/115.
- Uso móvil interrumpido: acciones al pulgar y navegación convencional eficaces; la reapertura PDF pierde su página y el error offline puede quedar tapado.
- Baja visión o lector de pantalla: los controles esenciales tienen nombres. Los casos con fuente fija y el texto PDF sin salida de lectura reducen autonomía. Sin comprobación sonora real.
- Investigador habitual: consultas, archivo y referencias ofrecen continuidad. La numeración interna PDF e impresa en el historial requieren precisión.

## Alcance y límites

Evaluación A: 24 combinaciones de extremos de ancho, tema, escala 100/115 y modos en Chromium, con datos ficticios. Vistas también a 360 y 390 px. Inicio, Explorar, Hemeroteca, Colecciones, Índices, día, ficha, filtros, búsqueda, resultados, ausencia de coincidencias, visor convencional, PDF, Historial, Gardados, creación de carpeta, nota, ayuda, Axustes y copia. Evaluación B: nueve contextos temporales móviles, medición de geometrías y estilos. Sin desbordamiento horizontal global observado. Inspección del compilado exacto servido localmente. Instalada simulada según el arnés del proyecto (rama JS y CSS); pantalla completa real mediante Fullscreen API de Chromium. La inspección de la web pública con Chrome inicialmente mostró una caché anterior; se cerró esa pestaña sin cambiar sus preferencias y se usó el compilado confirmado en nuevas sesiones. Se ejecutó el detector URL público posteriormente. La evaluación no ejecutó la importación completa del ZIP, una publicación editorial real ni TalkBack físico. No se usó el Pixel 10 de la persona responsable, sus datos ni recomendaciones administrativas privadas. Se conservan las 160 pruebas Playwright y 67 unitarias que pasaron antes de publicar 0.6.157. La pasada es de UX y diseño, no una nueva medición de Lighthouse.

## Comparación

La crítica del 17 de diciembre a 0.6.146 dio 30/40, con tres P1. Esta revisión da 29/40 y un P1 en el lector PDF incorporado posteriormente. No es una medición de velocidad ni una prueba emparejada de todas las pantallas. Los problemas graves anteriores de filtros, identificación de consultas y superposición de controles se han trabajado desde entonces; el riesgo actual de referencia PDF es nuevo. El objetivo anterior de almacenamiento era `pwa/src/App.tsx`; el nuevo abarca `pwa/src`.

## Resolución en 0.6.158

La persona responsable aprobó aplicar la totalidad del informe, con el [plan UI UX Pro Max](2026-12-18-prompt-mejoras-impeccable-0.6.157.md). Código `c3b570c`, compilación `b01aece`.

| Hallazgos | Resultado |
|---|---|
| F1, F10 | Página interna PDF separada del identificador de imagen; clave histórica de página 1 preservada, compatibilidad ZIP, referencia exacta para guardar, anotar, abrir, compartir y descargar. Historial conserva número impreso y posición, verificado de forma específica. |
| F2, F11 | El lector presenta su error completo y acceso directo a la nota local al quedar sin red. Reproducido tras guardar y reabrir página 2. |
| F3, F4, F5, F6 | Agrupaciones de paginación y zoom, control de salto, lectura del texto disponible bajo demanda. «Lectura» contiene una acción pertinente en el PDF. |
| F7, F8, F9 | Temas en filas visibles, consulta de dos líneas y acceso a edición desde el mismo control, agrupación compacta de Filtros/Orde/Seleccionar. |
| F12, F13, F14, F15, F16 | Historial en la ayuda bilingüe; tamaños de ayuda y cabeceras según escala de texto; ayuda inicial reposicionada; icono de ausencia de portada con contraste sobre papel. |

TypeScript y compilación correctos, 163 Playwright y 68 unitarias superadas. La regresión PDF verifica páginas distintas, notas, salto de página, recarga y reapertura desde Gardados, extracción de texto, copia ZIP, exportación JPEG/PDF y nota offline. Se conserva el tope de primera carga y su exclusión de los recursos PDF. Pruebas visuales de los controles a 320, 375 y 412 px, texto ampliado y movimiento reducido, con ambos temas. Las pruebas físicas del Pixel 10 corresponden a la persona responsable. No se asigna una puntuación nueva sin otra crítica independiente.
