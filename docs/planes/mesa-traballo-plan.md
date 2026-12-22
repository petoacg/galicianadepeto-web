# Plan de la Mesa de traballo · PWA

Base observada: 0.6.191 (`4f0f777`); indicador publicado en 0.6.192 (`e04502f`). Alcance: visor móvil instalado, su cápsula, búsqueda de página, Subliñador, Estoxo y hojas relacionadas; no cambiar el resto de la aplicación ni el proyecto Android. Las capturas de la persona responsable son evidencia de la disposición y del volumen visual, no una medición de rendimiento o prueba de accesibilidad.

## Lenguaje y límites

- El documento manda. Arriba se consulta toda la obra; abajo se trabaja en la página. Búsqueda documental y búsqueda local siguen independientes. Conservar navegación por folio, Subliñador directo, Estoxo y acciones actuales, número impreso y relación con la imagen.
- Paleta, tipografía, zonas seguras, retroceso del sistema y física del dedo proceden de `DESIGN.md` y de la PWA actual. Los textos visibles de estado de búsqueda local se sustituyen por señales; el significado completo sigue disponible para lectores de pantalla y mediante el signo de información.
- No concluir que un gesto es defectuoso o que sobran funciones solo por las capturas. No dar por aprobado un rediseño completo por el ajuste independiente del indicador.

## Evidencia y prioridades

1. La búsqueda local dedicaba otra fila a «Buscando» o «Sen coincidencias» (capturas 1 y 2; `Viewer.tsx`, `.viewer-matchbar` y `.viewer-search-status`). La 0.6.192 la sustituye y conserva la altura entre estados. Usar un espacio fijo junto al término para progreso, contador o información y reservar el detalle para una acción accesible. Verificar los estados de error y texto no disponible, sin confundirlos con 0/0.
2. El Subliñador muestra en las capturas 4 y 5 varias filas con instrucciones, estado de selección y acciones. En `Passages.tsx` hay modos distintos (nuevo, seleccionado, cita/nota, lectura). Diseñar la transición entre ellos como una única tarea: primero seleccionar, después mostrar acciones aplicables y mantener Guardar/Cancelar claros. Conservar Entera, añadir/quitar marcas, cita y nota; decidir el orden exacto con prototipos, sin esconder acciones necesarias ni añadir pasos sin medirlos.
3. Estoxo presenta nueve acciones en una cuadrícula uniforme (captura 3; `Viewer.tsx`, `.estoxo-grid`). Prototipar una jerarquía que permita encontrar rápido anotar/organizar, extraer texto y compartir/descargar, sin duplicar información ni eliminar accesos. Comparar número de toques y reconocimiento contra la cuadrícula existente. Mantener el acceso directo al Subliñador y su acceso en Estoxo porque ambos son decisiones explícitas.

## Secuencia de diseño y ejecución futura

1. Inventariar todos los estados reales: lectura, búsqueda pendiente/con resultados/sin resultados/error, editor con teclado, Subliñador vacío/con uno o varios trazos, cita/nota, Estoxo, PDF, una página, zoom y sin conexión. Registrar funciones, entradas, cierres y conservación de borradores. Probar primero la versión instalada real cuando la persona responsable pueda.
2. Preparar prototipos móviles de la Mesa, Subliñador y Estoxo sobre capturas y componentes reales; no maquetas editoriales de escritorio. Contrastar 320 y 412 px, 100/115 %, gallego y español, claro y oscuro; medir alto ocupado, zonas táctiles, saltos, longitud de etiquetas y pasos para cada tarea. Presentar visualmente las propuestas a la persona responsable antes de cambiar el diseño general.
3. Determinar una única jerarquía para la navegación y las acciones de página. Mantener una altura estable al cambiar estados de una misma consulta; en texto ampliado y traducciones permitir adaptación accesible sin recortar contenido. No forzar alturas que oculten controles.
4. Refinar la hoja de herramientas con agrupaciones y nomenclatura probadas; conservar foco, Escape/Atrás, cierre por toque exterior, botón de cierre, áreas táctiles y acciones condicionadas por carga o documento. Confirmar que no se pierden notas ni selección al pasar entre capas.
5. Rediseñar la edición del Subliñador con prioridades verificables: señalar → revisar → guardar; permitir regresar, deshacer/cancelar, consultar la página entera, añadir/quitar, citar y anotar. Mantener diferenciadas las marcas privadas de las coincidencias y zonas editoriales. Cualquier reorganización debe preservar todas las funciones y los borradores.
6. Especificar transiciones una por una según frecuencia y origen, con tokens existentes, sin añadir bibliotecas innecesarias. Las acciones frecuentes, teclado y respuesta táctil no esperan animaciones; las capas se pueden interrumpir y respetan movimiento reducido. No alterar la física de zoom o paso de página.
7. Validar foco, teclado, lectores, texto largo y ampliado, conexión irregular, errores reales/simulados y recuperación. Ejecutar TypeScript, unitarias, compilación y recorridos de `probas/`, incluidos `visor-busca-teclado`, `capas`, `organizar`, `critique-fixes`, `numero-impreso` y `visor-atras`. Comparar posición del documento antes/después, altura de cápsula y tiempo de entrada.
8. Solo tras elección del diseño y validación: aplicar los cambios acordados, publicar con el flujo automático (`layout_apply.py` se retiró en la 0.7.21), verificar Pages y registrar decisiones en `docs/`. Las pruebas físicas en Pixel y de TalkBack/VoiceOver corresponden a la persona responsable o a quien disponga del dispositivo; no afirmar que están superadas desde un emulador.

## Criterios de aceptación

- Ninguna función se pierde y la vista de página permanece estable entre estados de una búsqueda con el mismo término.
- Un resultado sin coincidencias se ve como 0/0; la espera y la incidencia tienen señales distintas; la incidencia ofrece explicación y acciones accesibles.
- Foco visible, lectores y alternativas táctiles/teclado; no se tapen los controles con el teclado o áreas seguras. Las etiquetas adaptadas no se cortan.
- Los cambios se justifican con observación o medición; si los prototipos no mejoran los recorridos, se conserva la solución existente.

## Elección y entrega · 0.6.193

La persona responsable eligió la dirección Compacta. Se integra el rótulo de la mesa sobre el número entre las flechas y se ordena el panel de edición del Subliñador en selección, acciones contextuales y guardado. El Estoxo conserva su cuadrícula y las nueve acciones porque ya correspondían a la propuesta elegida. La búsqueda local mantiene su altura y señales sin añadir texto visible. No se modifican los gestos ni el documento. Fuente `5d824fc`, compilación `f40ff63`.

Comprobaciones: tipos, compilación, 82 unitarias, 225 Playwright Chromium y recorrido de Estoxo y Subliñador a 320 px en WebKit. Las pruebas usan datos simulados; la experiencia en dispositivos físicos queda pendiente de la persona responsable.
