# Galiciana de Peto · Impeccable Audit y Layout · 0.6.184

**15/20 · Buena.** Integridad aprobada. El visor da prioridad al papel y los controles de navegación, acciones y edición tienen funciones diferenciadas. La concha, la paleta temática y las jerarquías Material forman un sistema reconocible. Las excepciones locales del visor y las reglas de anchura superpuestas explican las discrepancias más visibles.

|Dimensión|Sobre 4|Evidencia|
|---|---:|---|
|Accesibilidad|3|Sin infracciones automáticas en las vistas muestreadas. Foco devuelto al año final al corregir un periodo inválido. Algunas acciones miden 40 px.|
|Rendimiento|3|Recomendaciones cercanas mediante IntersectionObserver, decodificación asíncrona y componentes diferidos. Reserva de espacio inexacta.|
|Temas|3|Superficies claras y oscuras coherentes. El amarillo se define dos veces.|
|Adaptación|2|Salto a 381 px y contador ambiguo en tablet.|
|Integridad|4|Una navegación estable, patrones propios para guardar y regresar y acciones independientes en el visor.|

## Diagnóstico y pruebas de aceptación

0 bloqueos P0 · 0 problemas graves P1 confirmados · 5 P2 · 2 P3. Las prioridades son de producto. Una recomendación de tamaño no constituye por sí misma una infracción WCAG.

1. **P2 · Visor, temas.** En las dos fotos de La Región cambia el papel dentro de la misma selección. En pwa/src/app.css 2268–2280, el fondo pasa de #ffb93721 (12,94 %) a rgba(255,215,32,.32). Usar el primer valor compartido en selección y lectura. Eliminar el multiplicador .78 y limitar la regla .55 a edición. Distinguir la activa por su flecha. Probar una y varias marcas, ojo, guardado y reapertura, imagen y PDF. Comparar un píxel interior con idéntico zoom sobre la misma página. Mantener el amarillo de búsqueda independiente.
2. **P2 · Inicio, adaptación.** app.css 2179–2183 y 2220–2232. En modo navegador, con tres recomendaciones, a 380 px la primera imagen mide 300 × 90 y empieza en y=280. A 381 mide 300 × 168,75 y empieza en y=308. Su borde inferior se desplaza casi 107 px. Usar una única proporción estable para el mismo ancho de tarjeta, centrada en el fragmento editorial. Probar además el modo instalado, donde la regla 10/3 no se aplica. Evitar que una miniatura ausente cambie el encuadre.
3. **P2 · Inicio, adaptación.** Recomendacions.tsx 122–137 calcula la tarjeta más cercana al borde izquierdo. En 800 px al final muestra 2/3 y se ven completas la segunda y la tercera. Usar «2–3 de 3» cuando quepan varias, recalcular al girar y ocultar si se ven todas. Mantener «1/8» en el móvil de la foto.
4. **P2 · Inicio, integridad visual.** app.css 1439, 1575–78, 2178–92. En la foto los dos títulos de sección y la marca compiten. Antes de llegar al recorte hay una explicación de dos líneas y después otra de tres. Conservar la voz del admin y dar prioridad al comentario concreto. Ensayar títulos de sección 20/26 seminegrita, entradilla 14/20 secundaria, comentario 16/22, periódico 14/20 medio y fecha 14/20 normal. Mantener la búsqueda arriba y 20 px de margen lateral. Dejar 4 px entre título y entradilla, 12 hasta la imagen, 8 hasta el comentario y 6 hasta la fuente. Sin forzar alturas al ampliar texto. Comprobar que Tal día como hoxe enseña más portada sin reducir la letra del cuerpo ni tapar contenido con la barra.
5. **P2 · Lectura, consistencia.** app.css 376–380 y 2172–2185. Gardado hai pouco usa 12 y 11 px frente a 16 y 14 en recomendaciones. Explorar limita los títulos a dos líneas en 84 px. Probar 14/20 y 13/18 para guardados recientes, 112 px para colecciones en tablet y una tercera línea con ampliación. Comprobar nombres largos en gallego y español antes de fijar medidas.
6. **P3 · Inicio, rendimiento.** app.css 1450, 1457 y 2191. La reserva de la nota provisional equivale a 63 px y tres líneas finales a 72. Coordinar las métricas y medir el desplazamiento al recibir una nota corta y otra larga. Es un riesgo de salto, sin medición de CLS real.
7. **P3 · Accesibilidad táctil.** app.css 322 y controles de Axustes y Explorar. Las opciones de 40 px se beneficiarían de una superficie efectiva de 44 px si no la tienen ya. Comprobar zonas extendidas y evitar solapamientos. 40 px supera el mínimo dimensional de 24 px de WCAG 2.2 AA 2.5.8.

## Recorrido y límites

- Inicio lleva de la búsqueda a las recomendaciones y después a las efemérides. La segunda tarjeta asomando ayuda a descubrir el gesto. Conservarla. Evitar una altura común que deje huecos artificiales bajo comentarios breves.
- En filtros e historial conservar la acción de corregir que devuelve el foco. En resultados revisar con textos largos el cambio de etiqueta de guardar en el umbral de 360 px (Search.tsx y app.css 2240–51). No se confirmó pérdida de funcionalidad.
- En Explorar se distinguen fecha, hemeroteca y colecciones. Gardados vacío ofrece salida a la búsqueda. Mantener la separación por filas de carpetas. Axustes y copia conservan una secuencia lineal. La navegación lateral en tablet libera altura.
- En visor mantener el ojo independiente del lápiz, la transición reducida y la navegación. No extender el cambio de amarillo a OCR ni a recomendaciones.
- Evidencia directa de tres capturas de pantalla. Chromium local con recursos externos bloqueados, 390 px oscuro y 320 px claro al 115 %, axe-core en inicio, Explorar, Gardados vacío, filtros inválidos, historial, ajustes y copia. La ruta de prueba de visor sin documento volvió a Inicio y se excluye. Carrusel con datos simulados a 380, 381 y 800 px. Revisión de código y pruebas previas de la misma versión para resultados, visor, PDF y marcas. Las miniaturas bloqueadas en laboratorio no indican fallos en producción.
- El detector de Impeccable no pudo ejecutarse por permisos. Inspección manual de CSS, componentes y geometría. No equivale a certificar WCAG ni a medir rendimiento de red real. Pendientes TalkBack, Safari, zoom al 200 %, traducciones largas y pruebas en dispositivo físico.
