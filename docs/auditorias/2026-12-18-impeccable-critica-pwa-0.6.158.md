Método: dos evaluaciones independientes (A: critique158_a · B: critique158_b).

# Galiciana de Peto · Impeccable Critique 0.6.158

18 de diciembre de 2026. Fuente `c3b570c`, compilación desplegada `b01aece`, verificada contrastando los hashes de CSS/JS con GitHub Pages. Evaluación de la PWA vertical móvil, instalada, en navegador y a pantalla completa.

## Calificación

**27/40 (67,5 %, 6,75/10) · Aceptable.** La crítica anterior, 0.6.157, obtuvo 29/40. La nueva evaluación identifica un defecto de recuperación de referencias en el visor de facsímiles. El código que emplea el `fullHit` actual en Desfacer ya existía en 0.6.157 (verificado en ambas revisiones). El hallazgo explicado y reproducido penaliza Control y libertad y Recuperación de errores.

| H | Heurística | Antes | Ahora | Para mejorar un punto en la rúbrica |
|---|---|---:|---:|---|
| 1 | Visibilidad del estado | 3 | 3 | F6, F11 |
| 2 | Correspondencia con el mundo real | 3 | 3 | F5 |
| 3 | Control y libertad | 3 | 2 | F1 |
| 4 | Consistencia y estándares | 3 | 3 | F5, F8 |
| 5 | Prevención de errores | 2 | 2 | F1 |
| 6 | Reconocimiento frente a memoria | 3 | 3 | F2, F4, F11 |
| 7 | Flexibilidad y eficiencia | 3 | 3 | F4, F9, F10 |
| 8 | Estética y economía | 3 | 3 | F2, F3, F7, F8, F12 |
| 9 | Reconocimiento y recuperación de errores | 3 | 2 | F1 |
| 10 | Ayuda y documentación | 3 | 3 | F2, F4 |
| | **Total** | **29/40** | **27/40** | **Aceptable** |

## Veredicto de diseño

Identidad visual reconocible, con la vieira, las portadas históricas, el archivo personal y las notas vinculadas. Las tres pestañas separan de forma inteligible búsqueda, descubrimiento y organización. El lector oscuro da protagonismo al papel. La navegación del PDF, el salto a página y el texto de la página son coherentes con el objetivo de investigación. El defecto de Desfacer exige una intervención prioritaria por la integridad del trabajo archivístico.

El detector sobre `pwa/src` (24 archivos TSX candidatos) produjo cero hallazgos, salida 0. El detector de la URL pública a 390×844, salida 2, señaló dos `hover-layout-shift` relacionados con la ayuda y lupa de Inicio, una causa compartida. En navegación medida, la etiqueta interior cambia de posición 8 px a 390/100 y 9 px a 320/115. El contenedor exterior, acciones y borde de foco de 2 px permanecen estables. Se recoge un único hallazgo de pulido F12, sin considerarlo salto externo del diseño. La lupa visual de 40×40 tiene 48×48 mediante pseudoelemento. Los carruseles parcialmente visibles son deliberados.

## Fortalezas

- Identidad archivística de Gardados y de Explorar. Las imágenes del fondo funcionan como contenido y las carpetas organizan la investigación.
- Continuidad entre consulta, apertura de documento y nota vinculada. Las referencias muestran el contexto registrado.
- El lector PDF presenta controles explícitos de paginación y ampliación, salto directo y texto de la página elegida. El facsímil conserva controles, resaltados y recorte.

## Prioridades

1. **F1 · P1 · `/impeccable harden`**. Desfacer debe restaurar el Hit, la nota y las asociaciones de la operación que generó el aviso. La recuperación no puede depender de la página visible después. Prueba específica con giro de página entre quitar y deshacer.
2. **F2, F3, F7 · P2/P3 · `/impeccable adapt` y `/impeccable layout`**. Ayuda que no tape el extracto, controles de Gardados adaptables y barra de selección con margen.
3. **F4, F5, F8, F10, F11 · P2/P3 · `/impeccable clarify`, `/impeccable adapt` y `/impeccable audit`**. Copia explícita de texto, identidad de acciones PDF, contador corto, alternativa de ampliación y estado de búsqueda legible.
4. **F6, F9, F12 · P2/P3 · `/impeccable polish`**. Actualización inmediata de recuentos, prioridad de filtros bibliográficos y comportamiento de foco de etiquetas.

## Todos los hallazgos

**12 hallazgos: 0 P0, 1 P1, 7 P2 y 4 P3.** Evaluación A aportó F1–F10; evaluación B aportó F11–F12.

| ID | P | H | Ubicación y evidencia | Problema | Corrección |
|---|---|---|---|---|---|
| F1 | P1 | 3,5,9 | Visor facsímil, 390×820 standalone simulado. | Nota creada en página 2. Quitar con la vieira, confirmar «Quitar as dúas», avanzar a 3 y pulsar «Desfacer» del aviso que sigue visible. Gardados contiene sólo página 3 con nota de página 2. El handler `Viewer.tsx` usa `fullHit` actual con `undoNote` anterior. | Capturar Hit, clave y datos de la operación al quitar. Restaurar idempotentemente la página original, sus notas y asociaciones, aunque se navegue antes de pulsar Desfacer. Probar retirada, giro y deshacer. |
| F2 | P2 | 6,8,10 | Resultados, primera búsqueda, 320×700, 115 %. | El bocadillo inicial cubre el extracto y gran parte de la miniatura; «Entendido» es visible. A 412 queda debajo de la tarjeta. | Darle un espacio propio asociado a la fila de acciones y preservar la lectura del documento. |
| F3 | P2 | 8 | Gardados, cartafol poblado, 320/115 %. | «Orde: Última actividade» termina aproximadamente en x=316 y la caja supera el ancho disponible; pierde margen de 20 px. | Permitir que el control se contraiga o envuelva, o agruparlo en una fila propia bajo esa combinación. |
| F4 | P2 | 6,7,10 | Visores facsímil y PDF, hoja «Ler e copiar texto». | El texto es seleccionable con mecanismos del navegador. La copia completa depende de selección manual. | Añadir «Copiar texto» con confirmación accesible y conservar selección parcial. |
| F5 | P2 | 2,4 | Acciones del PDF. | La baldosa «PDF» lleva icono de descarga y es un enlace externo; el nombre accesible sí dice que abre Galiciana. | Identificar visualmente «Abrir PDF orixinal» con icono externo y distinguir una eventual descarga. |
| F6 | P3 | 1 | Organizar → Novo cartafol. | «Pistas de investigación» queda marcada y subtítulo «Baleiro», aunque al abrir el cartafol contiene página y nota. | Actualizar el recuento de la hoja tras asociación o creación. |
| F7 | P3 | 8 | Gardados, selección, 320/115 %. | «Cartafol · Quitar · Descargar (0)» excede su ancho con último botón pegado al borde. | Distribuir adaptativamente acciones manteniendo blanco táctil y margen. |
| F8 | P3 | 4,8 | Visor PDF, 320/115 %. | «Páxina 1 de 4» divide el último número en otra línea. | Etiqueta corta «Páx. 1 / 4» con nombre/estado accesible completo. |
| F9 | P2 | 7,8 | Buscar con filtros, 320/115 %. | El bloque de ocho temas orientativos está antes que los bibliográficos. En la primera vista sólo aparecen dos temas; los criterios bibliográficos quedan más abajo. | Priorizar publicación, autor, lugar y período; ofrecer los temas como sección secundaria o desplegable. |
| F10 | P2 | 7 | Visor facsímil móvil. | Ampliación mediante pellizco o doble toque. Los controles explícitos del menú de ampliación se reservan al puntero fino. | Añadir Acercar, Alejar y Ajustar al menú táctil como alternativa a gestos, con verificación física de accesibilidad por el usuario. |
| F11 | P2 | 1,6 | `Viewer.tsx`, `MatchPagesRow`, 320/115 y 390/100. | «Outras páxinas sen revisar» queda en «Outras ...» o «Outras páxinas sen re...». Se pierde el alcance de revisión. | Usar etiqueta breve «Sen revisar» o reservar dos líneas junto a «Buscar nas N páxinas». |
| F12 | P3 | 8 | Inicio, `.native-search-field:focus-within`, `app.css` 339/420. | Al enfocar la ayuda/lupa la etiqueta se mueve 8–9 px, de forma interna a la caja. | Asociar la flotación al foco del campo o a que haya contenido, preservando el foco visible de los botones. |

## Carga cognitiva, recorrido y perfiles

Carga moderada, 2 de 8 criterios incumplidos. Foco, jerarquía, agrupación, conservación del contexto y división general de tareas funcionan. La ayuda interfiere temporalmente y ocho temas orientativos ofrecen muchas opciones simultáneas. Dar prioridad a los filtros bibliográficos facilitaría la investigación habitual.

Inicio produce curiosidad; las esperas y explicaciones del OCR gestionan incertidumbre. Abrir la imagen y localizar coincidencias da una recompensa directa. Guardar y anotar genera confianza. El punto crítico es recuperar una referencia tras quitarla: la confirmación de Desfacer puede dejar la nota en una referencia diferente.

- Primera visita: recibe instrucciones para guardar, pero la primera ayuda puede tapar el extracto en estrecho.
- Uso móvil interrumpido: Gardados facilita volver; la acción Desfacer debe mantener la operación original. El orden y selección estrechos admiten refinamiento.
- Accesibilidad: existen controles nombrados y alternativa al arrastre de recorte. Conviene ofrecer ampliación por botones de menú táctil y copia completa del texto.
- Investigador habitual: la referencia contextual facilita el trabajo. Las notas recuperadas deben mantener la identidad bibliográfica, y los temas orientativos deben ocupar una prioridad secundaria.

## Comparación con los hallazgos de 0.6.157

La crítica de 0.6.157 tenía 16 hallazgos. En 0.6.158 se implementaron los cambios documentados. La nueva crítica detecta 12 hallazgos, varios distintos. El P1 anterior de PDF tuvo regresiones de almacenamiento, reapertura, exportaciones y nota offline superadas en las 163 pruebas Playwright y 68 unitarias de publicación. El fallo P1 actual afecta al Desfacer del facsímil y ya estaba en el código anterior; su reproducción es nueva.

| Hallazgo anterior | Situación observada o comprobada al revisar la corrección |
|---|---|
| F1 PDF, referencia interna | Corregido según regresión de página 2, notas y reapertura de la publicación y nuevo flujo PDF. |
| F2 PDF, aviso offline | Corregido en regresión específica previa a publicación; esta crítica no repitió offline. |
| F3 PDF controles | Agrupaciones de paginación/zoom corregidas; el contador estrecho pide abreviación (nuevo F8). |
| F4 PDF salto | Corregido y probado de nuevo. |
| F5 PDF texto | Corregido y probado de nuevo. El nuevo F4 propone copia directa adicional para ambos visores. |
| F6 PDF Lectura vacía | Corregido incorporando la acción de texto. |
| F7 temas horizontales ocultos | Los temas ahora envuelven y son descubribles. F9 pide cambiar el orden y prioridad del bloque. |
| F8 consulta abreviada | Parcial. Mejora de espacio a dos líneas, pero a 320/115 aún se abrevia un término y la nota de alcance del OCR requiere atención (F11). |
| F9 resultados, selección aislada | Corregido en prueba específica a 320; no confundir con nuevos F3/F7 de Gardados. |
| F10 Historial, número impreso | Corregido y comprobado en prueba específica de publicación. |
| F11 PDF nota offline | Corregido en la regresión de PDF guardado sin red. |
| F12 nombre Historial | Corregido en el texto bilingüe. |
| F13 tamaño de ayuda | Corregido mediante tokens y prueba de crecimiento. |
| F14 ayuda bajo navegación | Parcial. Entendido accesible; a 320/115 el bocadillo reposicionado tapa el extracto. Nuevo F2. |
| F15 títulos fijos | Corregido mediante texto adaptable y prueba de tamaño. |
| F16 contraste miniatura ausente | Corrección de color sobre fondo papel incluida en la versión. |

El cambio de 29/40 a 27/40 responde a la detección de un riesgo preexistente. Las notas no se han modificado por esta evaluación. Las evidencias nuevas y las regresiones de publicación tienen alcances distintos.

## Alcance y límites

A: Chromium con contextos aislados en 320×700, 390×820 y 412×880, orientaciones verticales, claro/oscuro, token tipográfico al 115 %, PWA instalada simulada y Fullscreen API confirmada. Inicio, Explorar, filtros, búsqueda, Resultados, selección, visor facsímil y PDF, texto, recorte, organización, notas, Gardados vacío y poblado, Historial, preferencias, copia, hemeroteca, colecciones, índices y ficha. F1 íntegramente reproducido. B: seis contextos, 320/360/390/412, ambos temas, escala CSS de respaldo 100/115, 60 observaciones de diez rutas, filtros por navegación real y cuatro pruebas fullscreen. Versión 0.6.158 en Axustes. Sin desbordamiento horizontal global en las rutas medidas por B; los defectos locales en Gardados poblado se verificaron en A. El caso adicional de Gardados poblado fullscreen en B tuvo timeout. El navegador habitual mostró una versión anterior en caché, cerró la pestaña sin tocar preferencias. Evaluación de la compilación exacta servida localmente y detector URL en producción. Preflight de overlay no disponible por API de evaluación de sólo lectura; fallback CLI URL y mediciones. Contextos, servidores y temporales de ambos evaluadores cerrados. No se usaron notas personales, Pixel físico, teclado real ni lector de pantalla físico. Revisión de UX, sin nueva medición de Lighthouse ni nueva exportación/importación completa.

## Resolución publicada en 0.6.159

La ronda de implementación siguió el prompt de mejoras y el orden de prioridad de Impeccable. Los doce hallazgos se abordaron; el trabajo se publicó en `d8be7dd` y el CI generó `e9a23bc`. GitHub Pages coincide con los recursos de la compilación. 165 pruebas Playwright, 69 unitarias, compilación TypeScript y comprobación del layout correctas.

- F1: Desfacer captura la identidad de la referencia retirada y su nota; si se avanza a otra página restaura la original, preservando cambios posteriores. La prueba reproduce el recorrido completo.
- F2: ayuda contextual en su propio espacio, antes del primer resultado.
- F3 y F7: controles de Gardados a 320 px y con letra ampliada.
- F4 y F5: copia de texto en los visores y acción explícita para el PDF original.
- F10: ampliación del facsímil accesible desde el menú.
- F6: actualización de recuentos en Organizar, con la asociación ya persistida.
- F8: contador PDF visual compacto y nombre accesible completo.
- F9: los filtros bibliográficos se presentan antes de los temas orientativos.
- F11: indicación visible del texto pendiente de revisar.
- F12: la ayuda del campo deja de mover la etiqueta al recibir foco un botón interno.

La puntuación de 27/40 corresponde exclusivamente a la revisión anterior a estos cambios. Las pruebas físicas del Pixel corresponden a la persona responsable.
