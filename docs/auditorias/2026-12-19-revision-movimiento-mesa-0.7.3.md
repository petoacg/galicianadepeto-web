# Revisión de movimiento del visor y la Mesa · 0.7.4

## Alcance y decisión

Se revisaron las entradas, salidas e interrupciones del visor y de las herramientas que nacen de la Mesa: Estoxo, Subliñador, Nota de referencia, Cartafol, recorte, búsqueda local, avisos y controles de lectura. Tras ampliar el alcance, se examinó también la continuidad de las capas de texto OCR y de las recomendaciones por zona. La pasada comprobó el uso con teclado, porque la regla vigente exige respuesta instantánea en ese modo.

La norma de `DESIGN.md` aprobada en 0.6.194 se actualizó para cubrir esos recorridos y resolver el conflicto con «Reducir movimiento». La PWA solo expone hoy `prefers-reduced-motion` del sistema; no hay una preferencia interna en Axustes. La regla privada se corrigió para describirlo con precisión.

## Hallazgos y resolución

1. **Movimiento residual al soltar una hoja con movimiento reducido.** `FolderSheet` seguía el dedo sin transición, pero al limpiar el `transform` podía activarse la transición CSS de posición. Se añadió `transition:none` a la regla de movimiento reducido. El arrastre permanece directo; al soltar no hay deslizamiento automático.
2. **Feedback de botón con teclado.** La regla compartida de pulsación aplicaba escala y transición de 160 ms también durante una activación de teclado. Se desactivan transformaciones y transiciones mientras `data-input=keyboard` está activo. El tacto conserva su feedback.
3. **Aviso y visibilidad de subrayados con teclado.** La entrada del snackbar tenía una traslación de 220 ms y la capa de subrayados una transición de opacidad de 150 ms. Ahora ambos estados se aplican instantáneamente con teclado. El movimiento de entrada por toque conserva su finalidad y duración.
4. **Preferencias de Axustes.** `find-animation-opportunities` encontró una transición útil en los desplegables de Idioma y Tema: 180 ms con `--ease-out`, para expresar el cambio de estado sin aparición brusca. Con teclado o movimiento reducido es instantánea.
5. **Capas OCR y recomendaciones del visor.** La capa OCR y las marcas de zona llegaban con 160 ms de movimiento normal incluso si el sistema pedía reducirlo; la Nota de recomendación aún podía desplazarse 6 px y mantener una transición de 200 ms. Se conserva la entrada breve por tacto. Con `prefers-reduced-motion` queda sólo el fundido de opacidad de 150 ms, sin desplazamiento; con teclado, OCR, marcas y Nota aparecen al instante. La regla de `DESIGN.md` ahora nombra expresamente estos tres elementos.

## Elementos revisados y conservados

- Las hojas ocasionales entran desde abajo y se pueden interrumpir; el gesto sigue el dedo, la salida retoma desde la posición visible y el botón que las abrió puede reabrirlas. Menús del sistema y acciones de teclado no esperan una animación.
- Los menús emergentes conservan origen junto a su control; diálogos centrados conservan su entrada breve. Nota de referencia enlaza las capas sin duplicar texto y mantiene el foco y el borrador.
- No se añadió movimiento a cambio de página, lectura o respuesta a la búsqueda: son acciones frecuentes o datos que se están consultando.
- Las hojas, menús y diálogos conservaron su origen y su jerarquía; las acciones de teclado, la búsqueda, los cambios de página, el desplazamiento del papel y las herramientas del sistema no incorporaron esperas. No se encontró otra desviación visible que justificara cambiar el movimiento. La sensación física final requiere comprobación en teléfono.

## Comprobaciones y publicación

- TypeScript, `npm run build` y generación del shell instalable: correctos. Vite mantiene un aviso de fragmentos por encima de 500 kB; no es un fallo de compilación.
- Unitarias: **82 pasaron, 0 fallaron**.
- Playwright del visor y la Mesa: **68 pasaron, 0 fallaron**, incluidas búsqueda local/OCR, claro/oscuro, gallego/español, 320/412 px, texto ampliado, teclado, movimiento reducido, capas, guardado, regreso de Estoxo, Subliñador, Nota, Cartafol e interrupciones rápidas.
- Prueba física en teléfono: pendiente de la persona responsable; no se afirma como realizada.
- Versión pública: **0.7.4**. Commit de código `fa33728660fe1365e711374c419bfd91fce20a28`; compilación publicada `e4dc33b5f911d41982a9ac33ab6f3f3d3556024a`. Publicación y despliegue de Pages correctos. Los hashes de `index.html`, `manifest.webmanifest`, `sw.js`, CSS y JavaScript públicos coinciden con la compilación local.

## Criterio final de movimiento

La animación se permite cuando explica continuidad espacial, estado o respuesta; no se añade por decoración. El tacto directo sigue al dedo. Con `prefers-reduced-motion`, no hay desplazamiento automático al soltar o interrumpir: el estado cambia al instante o con un fundido de hasta 150 ms. Las acciones de teclado son instantáneas. Si en el futuro Axustes incorpora una preferencia interna de movimiento, debe aplicar ese mismo criterio.
