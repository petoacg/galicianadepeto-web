# Revisión de diseño, navegación y conservación de datos

Base examinada: PWA 0.6.194, compilación 952100d; notas 8adbc27.

Evidencia: los tres vídeos del 19 de diciembre se revisaron temporalmente de principio a fin mediante fotogramas cada segundo y ventanas densas; no se examinó cada fotograma. No tienen audio. El resto de recorridos se contrastó con código y pruebas simuladas. El problema Nota/Organizar se reprodujo además en navegador: durante la entrada la nota era parcialmente transparente sobre la hoja anterior. Se aplicaron los criterios de `impeccable` distill/clarify, `ui-ux-pro-max` para recuperación de errores y objetivos táctiles, y `mobile-native` para la revisión móvil, sin reemplazar el diseño de la app.

## Crítica y decisiones

1. **Nota sobre Organizar**: la superficie ahora es opaca en entrada y salida; al cerrar se retira sin interceptar interacción. Teclado y movimiento reducido omiten el desplazamiento. Se conservan borradores, confirmaciones y foco.
2. **Densidad del Subliñador**: se conserva su secuencia y todas sus acciones; no se ha aplicado un rediseño completo de la edición. Sigue siendo necesario valorar su claridad en uso real.
3. **Contadores**: el contador de marcas usa el icono del subrayador y se anuncia como tal; se distingue de coincidencias y folio. La búsqueda local conserva altura y señales sin fila de texto.
4. **Nuevo subrayado, añadir y quitar**: se conserva la instrucción y la disponibilidad según selección; no se ha rediseñado la secuencia completa, por lo que queda para valoración en teléfono.
5. **Enteira y Axustar**: se mantienen porque no son equivalentes en todos los lectores, especialmente PDF.
6. **Estoxo y acceso directo**: se conserva la cuadrícula y el acceso directo previamente aprobado; no se redistribuyen las nueve herramientas sin evidencia de una mejora clara de pasos y contexto.
7. **Preparación del recorte**: el mensaje ya no dice que se está guardando: el recorte se prepara antes de elegir descargar o compartir. La duración observada no se ha atribuido a una causa sin medición.
8. **Guardar frente a descargar**: la descarga de página se anuncia como descarga y su resultado señala las descargas del navegador. La repetición de una pregunta nativa no se trató como fallo demostrado de la PWA.
9. **Aviso de Nota**: deja de repetir Subliñador cuando su acceso directo sigue visible, y lo conserva si no está disponible. Organizar permanece a un toque.
10. **Organizar**: escritura pendiente, errores y reintento se aseguran antes del cierre. Un fallo conserva el nombre; se maneja también una creación parcialmente completada. Crear lentamente conserva otras selecciones y protege el formulario.
11. **Nota y guardar**: se conservan las acciones superior e inferior, útiles con teclado y bajo el pulgar. No se ha reordenado el contenido de la ficha.
12. **Resultados y Gardados**: se revisan sus recorridos; no se retiran miniaturas, folio, notas o acciones por simple duplicidad. No se ha hecho una redistribución general de las filas.
13. **Búsqueda del documento**: las fichas numéricas se identifican visualmente como páginas y su grupo accesible dice que contienen coincidencias. La búsqueda de página sigue siendo independiente.
14. **Salto de folio**: se subraya el número accionable y se añade título descriptivo; se mantienen numeración y comportamiento.
15. **Portada de Explorar**: si falla, deja de simular carga. La espera larga vista en vídeo no se ha medido en las condiciones originales, así que no se atribuye a una causa ni se promete mayor velocidad.
16. **Carpetas**: se corrigen identificadores de casilla que colisionaban, destino obsoleto al interrumpir y cancelar, y retirada múltiple no atómica. Se conserva el árbol, orden y recuperación.
17. **Zoom, fuente y Estoxo**: se mantiene la separación existente porque agrupa funciones de documento y página con distintos contextos; no se aplica una nueva arquitectura de menús.
18. **Carga de página**: se conservan navegación, progreso y recuperación; la espera de la grabación no se midió en las mismas condiciones y no se presenta como fallo o mejora de rendimiento demostrados.
19. **Coherencia y pantallas no grabadas**: la lista de colecciones distingue error de vacío y ofrece reintento; Axustes describe correctamente el atajo de búsqueda documental en ambos idiomas. Las comprobaciones móviles se hicieron con datos simulados y no sustituyen Android/iPhone físicos.

## Movimiento

`ask-emil` dirige `improve-animations` (auditoría de lectura y planes en `animation-plans-194/`), `animate` y `choreograph` para el relevo de Nota, y `interrupt-ui` y `review-animations` para verificar. La Nota es la superficie principal; sus controles se desplazan con ella, sin animar cada elemento ni retrasar el foco. La entrada usa `transform` y la curva existente en 200 ms; la salida retira una copia visual inerte y sin eventos. Si se reabre la misma nota durante la salida, el modal retoma la posición actual al reemplazar la copia; otra nota no hereda esa posición. Se registraron vídeos simulados en `nota-revision-video/` y se inspeccionó la entrada de Organizar fotograma a fotograma a 25 fps. La suavidad y gestos físicos quedan pendientes en teléfono.

## Validación y publicación

PWA 0.6.195; fuente 9027596, compilación pública 0bf9e9e. Tipos estrictos y compilación aprobados; 82 pruebas unitarias, 257 Playwright Chromium y 82 Playwright WebKit aprobadas; una prueba se omitió en WebKit. Se comprobó el despliegue y se compararon los archivos públicos con la compilación. Pruebas con datos simulados: no se ha probado hardware físico, Firefox no estaba instalado y el fixture de recorte verifica espera/error, no genera un JPEG real. Las esperas del vídeo no se midieron en sus condiciones originales.

El flujo [Publicar](https://github.com/petoacg/galicianadepeto-web/actions/runs/50440809543) y el [despliegue de Pages](https://github.com/petoacg/galicianadepeto-web/actions/runs/50440899282) terminaron correctamente. Coincidieron por SHA-256 los 31 archivos comparados: HTML, entrada alternativa, service worker, manifiesto y 27 recursos cambiados. La prueba omitida en WebKit usa CDP para simular toques.

Planes y grabaciones locales de la revisión: `(archivo local)` y `(archivo local)`. El vídeo final de interrupción es `reapertura-final.webm`; sus datos son simulados.
