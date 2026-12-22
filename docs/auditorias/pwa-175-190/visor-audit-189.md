# Galiciana de Peto · El documento arriba, la página abajo

Impeccable Audit · Visor 0.6.189 · 565f4d2 · Propuesta de diseño para lectura y trabajo documental

**Veredicto de integridad — requiere cambios.** La cápsula mezcla dos ámbitos y el rótulo de búsqueda integral promete más de lo que comprueba. El diseño mantiene la identidad del visor, el acceso a la vieira, la posición de las herramientas y la recuperación del número impreso. Cambia el alcance de las acciones.

| Dimensión | Puntos | Evidencia |
|---|---:|---|
| Accesibilidad | 3/4 | Buen tamaño táctil y contador leído en contexto. El alcance anunciado de las flechas se rompe al avanzar. |
| Rendimiento | 3/4 | Ya reutiliza páginas conocidas y limita la concurrencia a dos consultas. El reintento repite trabajo. |
| Temas | 3/4 | Las superficies y el acento usan variables compartidas. Verificación visual en oscuro, sin certificación del tema claro. |
| Adaptación | 3/4 | La fila de ámbito ocupa 49 px en las dos pruebas. Los números compiten con la acción de búsqueda. |
| Integridad | 2/4 | Se puede saltar de página sin pedirlo y la revisión de documentos largos puede terminar con cobertura parcial. |
| **Total** | **14/20** | **Buena base.** La puntuación corresponde al visor actual, no a la maqueta. |

**5 incidencias.** 0 P0, 2 P1, 3 P2, 0 P3. Prioridad para la fiabilidad de la búsqueda y la continuidad de lectura.

## Hallazgos por prioridad

1. **P1 · Cobertura incompleta. Integridad.** En pwa/src/pageHints.ts 30–37, scanOrder devuelve hasta 120 posiciones cercanas, excluida la actual. En pwa/src/Viewer.tsx 319–325, 689 y 696–703 se consume una única lista aunque el botón cite el total. En una obra de 1173 imágenes quedarían 1052 fuera del recorrido incluso contando la actual aparte. Los resultados previos pueden señalar páginas adicionales sin verificar las demás. Impide descartar que haya otras menciones. Usar bloques reanudables hasta agotar el índice, distinguir posiciones pendientes, sin texto, fallidas y consultadas, y evitar conclusiones absolutas sobre páginas sin OCR. $impeccable harden.
2. **P1 · Salto involuntario. Integridad y accesibilidad.** Viewer.tsx 387–390 y 647. En Chromium, con pulsaciones táctiles simuladas, la flecha inferior pasó de 1/2 a 2/2 en página 2 y después a página 5. También se habilita con cero coincidencias locales si hay alguna externa. Separar las flechas locales de los saltos de documento. Anunciar la posición y el ámbito. $impeccable clarify.
3. **P2 · Un editor para dos propósitos. Integridad.** Viewer.tsx 305–309, 638–639 y 647. Arriba y abajo abren el mismo editor de página. Bajar el teclado puede cerrarlo y la cruz borra la búsqueda aplicada. Separar términos, borradores, foco y cancelación. Conservar los resultados al ocultar el teclado. $impeccable shape.
4. **P2 · Densidad y jerarquía. Adaptación.** Viewer.tsx 595–599, 647 y 680–704, app.css 2073–2076 y 2297–2324. La franja de números ocupa casi un tercio de la altura con búsqueda y deja las herramientas en dos símbolos sin rótulo visible. Los objetivos medidos de 44–48 px son adecuados. Darles texto y retirar la franja. $impeccable distill y $impeccable adapt.
5. **P2 · Reintento redundante y progreso oculto. Rendimiento y accesibilidad.** Viewer.tsx 319–325, 692–699. Reintentar reconstruye la lista desde la página actual, incluso si se navegó a otra zona. Cuando ya hay números la rama de resultados puede ocultar el progreso. Reintentar solo identificadores fallidos. Mostrar y anunciar por hitos el avance junto a los resultados, sin un anuncio por página. $impeccable optimize.

La causa común es usar la misma consulta y el mismo conjunto de páginas para encontrar una palabra, navegar y afirmar la cobertura. Los resultados del catálogo son pistas. La cobertura se mide por imágenes realmente procesadas. Ninguna incidencia se atribuye automáticamente a una infracción WCAG.

## Diseño definitivo

La lámina muestra tres estados independientes. Sus títulos exteriores son explicativos y no se incorporan a la aplicación.

**Arriba · Buscar no documento / Buscar en el documento.** Conservar el encabezado cerrado, con título, datos de edición o numeración, vieira y menú. La lupa y el atajo / abren el panel bajo el título. Mostrar la extensión a la derecha del rótulo y un único botón Buscar. Si existe consulta de documento, recuperarla. En la primera apertura, sugerir el término de la página sin empezar la revisión. Si llega desde resultados, presentar los números conocidos de inmediato como «Resultados previos». Cambiar el texto oculta resultados que ya no correspondan. Una sola fila desplazable de páginas con la actual señalada también por aria-current. No confundir número impreso con posición del archivo.

Buscar o Intro oculta el teclado y mantiene abierto el panel. Recorre texto OCR bajo demanda, sin descargar las imágenes para buscar. Aprovechar el índice si está disponible. Conservar el límite de dos solicitudes simultáneas como máximo, priorizar la página visible, admitir pausa, continuación y cancelación. No lanzar una búsqueda masiva al entrar ni al abrir la lupa. Mantener el progreso por obra y consulta. Cambiar de obra o confirmar otra consulta cancela la tarea anterior e invalida respuestas atrasadas. Al plegar el panel se pausa el barrido pendiente y se conserva la posición. Mostrar, por ejemplo, «120 de 1173 revisadas · Continuar». Si faltan textos, informar de esas lagunas incluso al terminar. Nunca declarar ausencia de menciones en el documento a partir de texto incompleto.

Elegir 705 pliega el panel, abre su imagen correcta y pasa una copia de la consulta a la búsqueda local. Enfoca la primera coincidencia localizable y respeta movimiento reducido. Si el OCR carece de posiciones, mantener la página y ofrecer leer el texto. Volver a la lupa recupera consulta, resultados, desplazamiento de la lista y progreso. Plegar sin elegir no altera la página, el zoom, el subrayado ni el término local.

**Abajo · Mesa de trabajo.** En lectura hay una única fila. Flechas laterales de página, número impreso pulsable, hoja con lupa para «Buscar nesta páxina / Buscar en esta página», Subliñador y Estoxo. El número abre Ir á páxina con la relación completa entre página e imagen. Cuando no existe impreso, indicar «Imaxe 706». Conservar la relación completa en el nombre accesible y en la cabecera cuando proceda. El subrayador entra directamente en edición. Estoxo despliega las herramientas actuales. Ambos llevan símbolo y nombre visible, con fondo tonal solo para Estoxo.

Al buscar, la hoja con lupa sube a una fila editable con término, contador y flechas verticales. Editar aquí mantiene el campo abajo, por encima del teclado. El aspa local quita solo las marcas de búsqueda de esta página y vuelve al modo lectura. No altera los subrayados guardados ni los resultados de arriba. Si se pasa página con las flechas laterales se conserva el término activo y se recalcula el contador, sin forzar zoom. La búsqueda vertical vuelve de 8/8 a 1/8 en la misma página. Con una o ninguna coincidencia se desactivan las flechas. Con cero, distinguir «Sen coincidencias», ausencia de OCR y fallo recuperable. La ayuda de búsqueda guardada se resume en el término y la acción Localizar, sin otra fila de contexto. En edición o recorte siguen mandando los controles de la tarea. No mostrar búsquedas sin soporte en PDF ni prometer OCR donde no existe.

**Adaptación.** En la maqueta de 390 px las dos alturas son 64 y 120 px. A 320 px o con letras ampliadas, permitir que navegación y herramientas se separen en filas si no caben. Preservar rótulos completos y áreas táctiles de al menos 44 × 44 px. No reducir la fuente elegida. Probar títulos largos, cuatro dígitos, gallego y español hasta el 200 %. Escape y Atrás cierran primero el editor activo y devuelven el foco a su origen. El teclado oculto no debe llevarse los resultados. El cambio de modo no debe desplazar el punto que se estaba leyendo.

## Evidencia y validación pendiente

Código de 0.6.189, dos capturas del usuario y Chromium local sobre la compilación publicada con documento simulado de seis páginas. A 390 × 844 y 320 × 640 con raíz ampliada al 150 % en el segundo caso, la cápsula midió 161 px y la fila de ámbito 49 px. axe-core no detectó infracciones en los dos estados del visor analizados con reglas WCAG A y AA seleccionadas. La interacción se comprobó con toque sintetizado. El límite de 120 se verificó en código. No se consultaron 1173 páginas reales. La lámina es una maqueta estática renderizada en Chromium. Faltan pruebas del nuevo flujo en implementación real, móvil físico, tecnologías de apoyo, ambos temas y red intermitente. El detector y el almacenador del paquete Impeccable no estaban disponibles en el entorno.

## Acciones recomendadas

1. P1 · $impeccable harden y $impeccable clarify para cobertura comprobable y flechas locales. Probar más de 121 posiciones, fallo parcial, reintento tras navegar, consulta cambiada y última coincidencia.
2. P2 · $impeccable shape y $impeccable distill para separar editores, mover la lista y conservar la página al cerrar. Actualizar las pruebas de búsqueda, teclado y borrado en probas/publicada.spec.mjs, organizar.spec.mjs y visor-busca-teclado.spec.mjs.
3. P2 · $impeccable adapt y $impeccable optimize para ajuste con texto grande, recuperación de foco, cobertura progresiva y reutilización de resultados.
4. $impeccable polish para revisar el movimiento, los rótulos y el encuadre final.
