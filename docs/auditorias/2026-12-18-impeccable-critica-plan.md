# Crítica Impeccable de Galiciana de Peto 0.6.171 — estado anterior a los cambios

**Method: dual-agent (A: evaluación de diseño independiente · B: detector y navegador independiente).** Objetivo estable: `galicianadepeto-web/pwa/src`, PWA móvil 0.6.171. La evaluación A terminó antes de incorporar los resultados del detector B. Esta puntuación describe el estado **anterior** al trabajo F1–F10; los cambios posteriores no alteran retrospectivamente la nota.

## Design Health Score

| # | Heurística | Puntos | Qué permitiría subir |
|---|---|---:|---|
| 1 | Visibilidad del estado del sistema | 2/4 | F1, F6 y F7 → 3: entrada a Explorar con contenido inmediato, espera de Buscar comprensible y posición del carrusel visible. |
| 2 | Correspondencia con el mundo real | 4/4 | La aplicación usa prensa, facsímiles y vocabulario bibliográfico propio. |
| 3 | Control y libertad | 4/4 | Se conservan las salidas y la navegación entre las tres pestañas y el visor. |
| 4 | Consistencia y estándares | 3/4 | F8, F9 y F10 → 4: capturas de instalación, imagen de compartir e insignia acordes a la aplicación actual. |
| 5 | Prevención de errores | 4/4 | Sin fallo adicional demostrado en los recorridos de esta evaluación. |
| 6 | Reconocimiento frente a memoria | 3/4 | F4, F5 y F7 → 4: reconocer categoría sin portada, ubicar temas y conocer la posición en el carrusel. |
| 7 | Flexibilidad y eficiencia | 4/4 | Las entradas y acciones principales permiten llegar al documento sin rodeos graves. |
| 8 | Estética y economía | 2/4 | F2 y F3 → 3: reducir extractos iniciales y equilibrar recomendación con «Tal día como hoxe». |
| 9 | Reconocimiento y recuperación de errores | 4/4 | Los vacíos y la copia local ofrecen un camino de salida en los estados revisados. |
| 10 | Ayuda y documentación | 4/4 | La ayuda revisada explica las acciones principales. |
| **Total** | | **34/40 · 8,5/10 · Buena** | Diez heurísticas aplicables; ninguna n/a. |

## Veredicto de especificidad

**La app se siente escrita para esta consulta de prensa gallega.** La portada histórica, la vieira como marca y gesto de guardar, las tres pestañas y el visor de facsímiles forman una secuencia reconocible. El documento original, la búsqueda OCR y la nota de referencia son el contenido y la utilidad; la interfaz no depende de adornos intercambiables. Hay desajustes localizados entre la experiencia actual y sus superficies de distribución: capturas de instalación, tarjeta para compartir e insignia del README.

**Evaluación de diseño:** diez hallazgos, sin P0 ni P1; ocho P2 y dos P3. **Detector determinista:** `impeccable detect --json pwa/src` terminó con código 0 y `[]`: cero hallazgos de fuente. El directorio contiene 24 componentes TSX; es un inventario independiente, pues el detector no informó cuántos archivos leyó. El navegador detectó dos avisos en Explorar y ninguno en las otras cuatro vistas válidas muestreadas. Ninguno de los dos avisos de Explorar se incorpora automáticamente como defecto de producto; se explica su confianza abajo.

## Impresión general y fortalezas

El recorrido desde el interés por una portada hasta la lectura y el guardado tiene carácter y continuidad. El mayor margen de mejora está en **mostrar contexto útil antes de que llegue la red** y en disminuir la competencia visual de las primeras pantallas. Los estados de vacío y los datos guardados refuerzan la sensación de seguridad.

1. La identidad nace del propio archivo: prensa, facsímiles y vieira. El contenido tiene peso sin una capa decorativa extra.
2. Tres pestañas y un visor separan buscar, descubrir, conservar y leer, con una navegación que la revisión A consideró coherente.
3. Los vacíos y la copia de datos comunican qué conserva la aplicación, incluso cuando falta contenido remoto.

## Prioridades

1. **F1 · P2 · Explorar.** La primera pieza puede quedar como portada vacía mientras se sortea un número en la red, hasta unos ocho segundos en el recorrido observado. Esa espera resta sentido a abrir Explorar y empuja la Hemeroteca hacia abajo. **Arreglo:** elegir al entrar un número con portada del índice local, conservarlo estable durante el día y mantener «Outro día» para el sorteo amplio. **Comando:** `/impeccable harden`.
2. **F6 · P2 · Buscar.** Durante una consulta lenta, el botón de búsqueda queda desactivado sin una explicación visible junto a la acción. La persona puede interpretarlo como un control averiado. **Arreglo:** nombrar el estado pendiente donde se pulsa o permitir sustituir la consulta sin perder la anterior hasta que la nueva responda. **Comando:** `/impeccable harden`.
3. **F2 · P2 · Resultados.** Dos extractos OCR iniciales por resultado compiten con la identificación de la obra y alargan el barrido. **Arreglo:** dejar el extracto más útil como entrada y revelar el siguiente con una acción clara, sin eliminar coincidencias. **Comando:** `/impeccable quieter`.
4. **F3 · P2 · Inicio.** Una recomendación de gran tamaño deja «Tal día como hoxe» por debajo del primer pliegue en el estado observado. **Arreglo:** ajustar la altura y el ritmo de la recomendación conservando recorte, texto y gesto; comprobar la efeméride en móvil real y a 320/390 px. **Comando:** `/impeccable layout`.
5. **F4 · P2 · Colecciones en Explorar.** Cuando una miniatura no llega aparece un glifo genérico de imagen rota, aunque el tipo de colección se conoce. **Arreglo:** dentro del mismo hueco de papel, identificar libro, mapa, imagen, sonido, vídeo o partitura según el título; dejar la categoría genérica cuando no haya una coincidencia segura. Conservar la etiqueta de navegación. **Comando:** `/impeccable harden`.

## Hallazgos menores y oportunidades

F5 pide reducir la decisión simultánea de cuatro chips temáticos más un expansor; el tema elegido debe seguir reconocible. F7 pide anunciar posición y total en el carrusel móvil de recomendaciones sin alterar su desplazamiento. F8–F10 afectan la primera impresión fuera del flujo principal: tres capturas del manifiesto, la imagen de compartir y la insignia del README muestran un aspecto anterior. Los recursos deben corresponder a pantallas y marca reales, con las variantes y descripciones correctas.

## Carga cognitiva

**Moderada, con tres fallos del checklist de A.** La organización principal en tres pestañas favorece el reconocimiento; los puntos de decisión que exceden la lectura rápida son los dos extractos OCR visibles por obra, cuatro temas junto al expansor y la larga recomendación que desplaza la siguiente vía de entrada. F2 y F5 fallan en agrupación progresiva; F3 falla en economía del primer pliegue. El carrusel sin “posición/total” obliga a recordar cuántas tarjetas se han pasado. No se atribuye una medición clínica ni se extrapola a usuarios reales: es una revisión de interfaz.

## Recorrido emocional y personas

El punto alto es encontrar la página original y guardarla bajo la vieira con una referencia propia. Los valles están antes de llegar al documento: portada grande sin contenido inmediato, búsqueda pendiente sin señal local y el descubrimiento retrasado de «Tal día como hoxe». Las salidas de error y la copia reducen la inquietud por perder lo guardado.

- **Jordan, investigador digital:** entra por Buscar para localizar una página y citarla. Dos extractos iniciales por obra le retrasan la comparación; un botón desactivado sin estado le deja sin saber cuándo lanzar otra consulta (F2, F6). El visor y la nota son sus puntos fuertes.
- **Casey, persona recién llegada:** abre Explorar por curiosidad. La portada vacía inicial y la categoría ilegible cuando falla una miniatura le quitan pistas; cuatro chips más «ver más» concentran demasiadas posibilidades en un punto (F1, F4, F5).
- **Sam, lector con interrupciones:** vuelve a Inicio, pasa recomendaciones y quiere retomar por «Tal día como hoxe». La tarjeta grande desplaza esa entrada y el carrusel no le dice dónde quedó (F3, F7).
- **Archivera que cruza documentos (persona del producto):** necesita pasar de un resultado a la fuente y conservar la referencia. Los recursos de instalación y compartir obsoletos no rompen esa tarea, pero representan de forma inconsistente la herramienta que recomienda a otra persona (F8–F10).

Son recorridos simulados sobre la interfaz; no son entrevistas ni pruebas físicas en el Pixel.

## Todos los hallazgos

| ID | P | H | Dónde | Problema observado | Cambio concreto |
|---|---|---|---|---|---|
| F1 | P2 | 1 | Explorar, número al azar | La portada inicial puede quedar vacía hasta unos 8 s. | Mostrar de inmediato un número local con portada y conservarlo hasta «Outro día» o el cambio de día. |
| F2 | P2 | 8 | Resultados, tarjetas de obra | Dos extractos OCR iniciales compiten con título y contexto. | Mostrar uno y ofrecer acceso explícito a los demás. |
| F3 | P2 | 8 | Inicio, Recomendacións da casa | Una tarjeta grande deja «Tal día como hoxe» bajo el pliegue. | Ajustar altura y jerarquía sin perder imagen, comentario ni acción. |
| F4 | P2 | 6 | Explorar, miniaturas de Coleccións | El fallo de portada usa el mismo glifo de imagen rota para cualquier categoría. | Fallback con categoría reconocible y etiqueta accesible; mantener papel de 6 px de radio. |
| F5 | P3 | 6 | Buscar, temas orientativos | Cuatro chips y un expansor demandan elegir antes de entender la búsqueda. | Presentar menos elecciones simultáneas y conservar visible la elegida. |
| F6 | P2 | 1 | Buscar, consulta lenta | «Buscar» queda desactivado sin estado cerca de la acción. | Explicar la espera o permitir lanzar la consulta sustituta. |
| F7 | P2 | 1,6 | Inicio, carrusel de recomendaciones | No se muestra posición ni total en móvil. | Indicador discreto de posición y total, actualizado con scroll y accesible. |
| F8 | P2 | 4 | Manifiesto PWA, tres capturas | Capturas de instalación de una interfaz anterior. | Recapturar tres estados reales y verificar dimensiones, orden, idioma, etiquetas y manifiestos. |
| F9 | P2 | 4 | `compartir.jpg` / metadatos sociales | La imagen de compartir muestra una identidad anterior. | Sustituirla por una composición fiel a la marca actual y revisar `og:image`, tamaño y texto alternativo. |
| F10 | P3 | 4 | Insignia del README | El badge azul anterior contradice el icono y las superficies actuales. | Actualizar la insignia y comprobar su enlace de instalación. |

**Recuento:** 10 hallazgos: 0 P0, 0 P1, 8 P2 y 2 P3.

## Evidencia B, falsas alarmas y límites

La evaluación B abrió cinco contextos Chrome móviles nuevos e independientes. Tras fijar `document.title`, inyectó `http://127.0.0.1:8400/detect.js` y esperó 2,8 s; apareció una línea `[impeccable]` en cada ejecución válida. Vistas: Inicio oscuro 390×844, Explorar claro 390×844, Gardados vacío oscuro 390×844, Resultados claro 320×844 y visor sintético oscuro 390×844. Explorar produjo dos avisos y una superposición visible en la captura local `/tmp/gdp-impeccable-explore-light-390.png`; las otras vistas válidas produjeron cero avisos. La superposición se comprobó en Chrome headless, sin pestaña humana presentada.

- `flat-type-hierarchy`: body 16 px, h2 18 px, h1 22 px, paso máximo adyacente 1,22 frente al umbral 1,25. El propio detector reconoce que el peso diferencia títulos. **Baja confianza:** es una regla limítrofe, no prueba de defecto tipográfico ni licencia para cambiar la escala aprobada.
- `edge-flush-cards`: encontró una tarjeta a −2 px del borde derecho de `ul.explore-shelf` en reposo. El estante es horizontal y deliberadamente deja asomar la siguiente tarjeta (`margin: 0 -20px; padding: 0 20px; scroll-snap`). **Probable falso positivo**, especialmente sobre marcadores de carga. El hallazgo debe contrastarse con contenido cargado antes de cambiar el estante.

En los primeros intentos de Gardados y Resultados hubo `ERR_CONNECTION_RESET`; el primer intento de Resultados mostró la pantalla de fallo de arranque y su línea “sin hallazgos” no sirve. El segundo intento a 320 px cargó «Resultados» con esqueleto y no produjo errores de consola ni avisos, aunque los datos todavía no se habían asentado. El visor usó una página SVG sintética. B no cubrió todas las rutas, diálogos, teclado, letra aumentada, paisaje, modo sin red ni TalkBack. Chrome necesitó ejecución aprobada fuera del sandbox tras fallar su primer arranque con SIGABRT. No se realizó prueba física en el Pixel; esa comprobación corresponde a la persona responsable. Los servidores temporales 8765/8400 se cerraron al terminar la revisión y no quedaron pestañas visibles abiertas. Cero avisos del detector significa solo que sus reglas no encontraron patrones en esa muestra.

## Preguntas de diseño que quedan abiertas

¿Qué debe ocupar el primer pliegue de Inicio cuando la recomendación es muy alta? ¿El primer extracto OCR basta para decidir qué obra abrir si el resto queda a un toque? ¿Qué categorías de Coleccións pueden identificarse con seguridad sin imagen? Las decisiones funcionales de F1–F10 ya estaban autorizadas en este encargo; estas preguntas sirven para evaluar el resultado, no para retrasarlo.

Questions skipped: delegated run; el agente principal entrega el informe y recoge cualquier respuesta de la persona responsable.

---

# Segundo prompt / plan de ejecución hasta publicación

**Instrucción de alcance.** Aplica F1–F10 de la crítica pre-cambios de la PWA 0.6.171 a la aplicación móvil existente. Conserva la navegación de tres pestañas, las portadas reales y su radio de 6 px, la vieira, la física del visor, el texto de las recomendaciones, los datos guardados, la paleta y la escala tipográfica aprobadas. Interfaz en gallego con alternativa española mediante `tr`. No añadas atribución de herramientas ni de IA al repositorio público. La crítica anterior es la línea de base: no presentes 34/40 como puntuación posterior a las correcciones.

1. **Leer contexto y fijar estados de referencia.** Leer `galicianadepeto-notas/CLAUDE.md`, `DESIGN.md`, `docs/recomendacions-guia-tipografica.md`, `docs/traspaso.md`, la crítica completa, `reference/craft-floor.md` y los playbooks Impeccable concretos. Conservar capturas de Inicio, Explorar, Resultados, Filtros, Gardados y visor en 320/390/412 px, oscuro/claro donde corresponda. Aplicar `/impeccable harden` a F1, F4 y F6: estado inicial de número local estable, categorías de miniatura cuando falta imagen y estado visible de consulta lenta. Separar imagen pendiente de imagen confirmada como ausente. Verificar de forma dirigida entrada inicial sin red remota, vuelta a la pestaña, recarga, error y «Outro día».
2. **Reducir carga sin perder datos.** Aplicar `/impeccable quieter` a F2 y F5. Un extracto OCR por obra debe quedar visible y los siguientes disponibles bajo una acción clara; el tema elegido sigue a la vista aunque se replieguen opciones. Aplicar `/impeccable layout` a F3 para que la recomendación mantenga su contenido, recorte, nota, acción y deslizamiento, y «Tal día como hoxe» aparezca antes en móvil. Comprobar 320/390/412 px, texto aumentado y ambas lenguas. No modificar la guía tipográfica de Recomendacións ni el gesto del visor.
3. **Orientar el carrusel.** Aplicar `/impeccable clarify` y `/impeccable adapt` a F7: posición/total en móvil para las recomendaciones, calculado a partir del elemento visible, sin añadir controles que compitan con el deslizamiento; actualizarlo al desplazar y al cambiar la lista, y ofrecer nombre accesible. Respetar movimiento reducido.
4. **Actualizar los recursos de instalación y compartir.** Aplicar `/impeccable document` o la guía de identidad existente para F8–F10. Conservar la vieira como icono de producto y revisar los iconos SVG, PNG 192/512 y Apple touch, además del margen de seguridad de las variantes `any` y `maskable`. Crear tres capturas **actuales** de Inicio, Resultados y visor con datos reales o simulados señalados como tales; usar la proporción y dimensiones declaradas, sin enseñar estados de carga ni información privada. Actualizar ambas copias del manifiesto (`manifest.webmanifest` y `pwa/public/manifest.webmanifest`) para que rutas, `sizes`, `type`, `form_factor`, `label`, `theme_color` y `background_color` correspondan a los archivos. Comprobar `compartir.jpg` a 1200×630 y sus metadatos Open Graph (`og:image`, ancho, alto, tipo, texto alternativo) en el HTML publicado y en la fuente de compilación. Renovar `install-badge.svg` enlazado desde README. Revisar coherencia de las tres piezas en claro y oscuro, en la vista previa de instalación y de enlace, sin asumir que una instalación existente sustituirá el icono de inmediato.
5. **Pruebas funcionales y visuales.** Ejecutar TypeScript, 69 unitarias, Playwright dirigido para cada hallazgo y la suite de `probas/` completa. Incluir red lenta/fallo, miniatura fallida, carrusel al principio/medio/final, Filtros durante consulta, OCR con múltiples extractos, 320/390/412 px, tema claro/oscuro y escala de texto aumentada. Revisar capturas comparables sin leer las superposiciones del detector como instrucciones automáticas. Repetir `impeccable detect --json pwa/src` y revisar cualquier cambio. Verificar manifiestos, tamaños reales de iconos/capturas y que la función «Compartir» apunta al archivo nuevo.
6. **Publicar siguiendo la receta privada.** Ejecutar `python3 .github/layout_apply.py` y exigir «ya» en todas sus líneas; si sincroniza un archivo, incorporarlo al commit. Revisar el diff para no incluir `.codex-attachments/`, temporales ni informe privado. Commit en gallego sin coautoría. `git pull -q --rebase && git push -q origin HEAD:main`. Esperar a `Publicar` y a `pages build and deployment` del SHA compilado en estado `success`; verificar por HTTP la versión y los recursos. Guardar informe y prueba de publicación en `galicianadepeto-notas/docs/auditorias/`, nunca en el repo público. Indicar que la prueba física en Pixel 10 queda a la persona responsable.
7. **Cierre.** Entregar la crítica íntegra en el chat, luego el resultado de aplicación con cada F1–F10, pruebas, límites y SHA publicado. Si se hace una nueva crítica tras los cambios, empezar una evaluación A/B nueva e independiente y puntuarla desde cero; no subir la nota por simple cumplimiento del plan.

**Skills/playbooks empleados en este plan:** `impeccable` (context, critique y craft floor), `/impeccable harden`, `/impeccable quieter`, `/impeccable layout`, `/impeccable clarify`, `/impeccable adapt`, `/impeccable document` y pasada final `/impeccable polish`. El plan indica el uso adecuado; no afirma que todas las llamadas de esos playbooks se hayan ejecutado durante la redacción del informe.


---

# Ejecución y publicación verificadas

- Fuente aprobada: `7636588` («Pulir a experiencia móbil e renovar a instalación»); compilación automática: `4cbeee0`; versión en Axustes: **0.6.172**.
- F1–F10 aplicados conforme al plan. Capturas finales 800×1776, iconos 192/512/180, social 1200×630 y badge renovados; sus fuentes están en `pwa/public/`. Las imágenes de instalación se revisaron a 320/360/400 px, con visor y Resultados de la interfaz real.
- TypeScript sin errores; 69/69 unitarias; 191/191 Playwright en 16 bloques breves, debido al cierre automático de Chrome del Mac al alargar las sesiones; dos fallos causados por expectativas antiguas de las pruebas se adaptaron a los nuevos temas plegados. Los cierres de Chrome se aislaron y sus pruebas pasaron.
- Revisión visual en 320×760 y 390×844, oscuro y claro: sin desbordamientos ni errores JS, ocho temas seleccionables, visor y Gardados comprobados; en 320×760 «Tal día como hoxe» queda completo sobre la barra inferior. `impeccable detect --json pwa/src` y su alcance `layout` devolvieron `[]`. `layout_apply.py` imprimió cinco «ya».
- Workflow «Publicar» `50247037610` y Pages `50247086258`: **success**. Una comprobación HTTP comparó byte por byte `index.html`, manifiesto, iconos, social y las tres capturas con la compilación local: 10/10 iguales. El módulo JS de versión publicado contiene `0.6.172` y coincide con el local.
- No se añadió este informe al repositorio público. La instalación y los gestos físicos en Pixel 10/iPhone siguen pendientes de la comprobación de la persona responsable.
