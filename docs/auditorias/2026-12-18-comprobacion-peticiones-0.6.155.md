# Comprobación de las peticiones y del plan móvil · 0.6.155

18 de diciembre de 2026. Revisión del encargo original, las decisiones de la persona responsable, los informes de Impeccable y UI UX Pro Max y la compilación publicada. Fuente `43ec317`, compilación `65fda32`, GitHub Actions Publicar y Pages en éxito. Alcance móvil en PWA instalada, navegador y navegador a pantalla completa. El 18 de diciembre la persona responsable indicó que todo le parecía correcto. Esa valoración se conserva como confirmación general.

## Peticiones y evidencia

| Petición | Resultado comprobado |
| --- | --- |
| Conservar filtros al cambiar las palabras y distinguir búsquedas iguales en Historial | `Search.tsx` conserva el borrador al reenviar la búsqueda y muestra «Filtros aplicados» y «Quitar filtros». `History.tsx` incluye los criterios debajo del término. El [seguimiento de Impeccable](2026-12-17-seguimiento-critica-pwa-0.6.147.md) recoge los 14 hallazgos que la persona responsable pidió corregir juntos. |
| Conservar la lista de recomendaciones y el control editorial de la carpeta | El flujo de administración usa la carpeta de Gardados, admite hasta ocho, permite ordenar y previsualizar y requiere publicar de forma expresa. La prueba de publicación es simulada. La selección pública se consultó en lectura y no se alteró. |
| Miniatura de El Compostelano, derivado ligero para nuevas recomendaciones y apertura rápida | En la lista real hay ocho tarjetas con recorte por encuadre exacto y los ocho WebP responden. El de El Compostelano del 2 de diciembre de 1939 es `reco-2c6b31c50957.webp`. `prepareCards` genera los derivados al publicar y conserva la selección anterior si falla la preparación. El HTML adelanta la petición y la primera miniatura. La precarga del original del visor se conserva. El caso de página demasiado grande está cubierto por la recuperación de imágenes del visor y la suite. |
| Volver a la ficha, colección y resultados sin repetir la carga y dar margen a las cabeceras | La prueba de catálogo verifica colección → ficha → visor → Atrás dos veces, posición y ausencia de nuevas peticiones. Resultados queda montada al ir al visor. Se probaron títulos largos y anchos móviles. [Revisión de la vuelta y el zoom](2026-12-17-ui-ux-pro-max-pwa-0.6.149.md). |
| Leer las esquinas con zoom, mover y ampliar el recorte, ajustar sin arrastrar | El visor se detiene en los bordes. El recorte admite desplazar el papel, pellizcar, extenderse hacia el borde y ajustar los cuatro límites por pasos con toque o teclado. `visor-atras.spec.mjs` y `organizar.spec.mjs` prueban la ruta compartida. |
| Ocultar barras del visor sin añadir un retroceso y conservar la animación de «Ver ese día» | El estado de lectura modifica la entrada del visor y conserva la página al recuperar las barras. «Ver ese día» conserva la llegada progresiva de portadas y el patrón quedó documentado en DESIGN. Movimiento reducido usa la variante estática. |
| «Ver todos» y acceso comprensible a la vista general de Gardados | «Ver todos» abre «Todo o gardado». «Ver cartafoles» abre la vista principal y limpia el filtro de la lista para mostrar las carpetas. Atrás desde el acceso directo vuelve a Inicio. Se comprobó a 320 px y en Android virtual. |
| «Un número ao chou» y variedad en las tres efemérides | El sorteo usa el índice por años de la Hemeroteca y las pruebas seleccionan años fuera del antiguo conjunto fijo, conservan el número al volver y comprueban el error recuperable. Las tres etiquetas «hai N anos» usan la misma presentación. La variedad depende de las publicaciones de cada fecha y de las portadas que suministra Galiciana. |
| Recuperar la prueba ALTO que se omitía | La referencia local está incluida desde `a0d0a06`. La batería de esta revisión pasó sin omisiones. |
| Cuatro decisiones de la auditoría de la 0.6.150 | Se aplicaron el adelanto de Inicio, el ajuste accesible de bordes y la corrección del arnés de tema claro. La miniatura externa intermitente quedó en observación por decisión expresa. [Seguimiento de las cuatro decisiones](2026-12-17-ui-ux-pro-max-seguimiento-0.6.151.md). |

## Cobertura de UI UX Pro Max

| Área | Cobertura y límite |
| --- | --- |
| Accesibilidad | Nombres, foco, teclado, recorte por pasos y TalkBack en recorridos del Android virtual. Axe se repitió en siete pantallas por tema tras reparar el contador. Contraste manual por muestra. |
| Tacto | Zoom, bordes, recorte, pantalla completa y navegación en emulación. La comodidad y los gestos del Pixel físico corresponden a la persona responsable. |
| Rendimiento | Recortes reales, prioridad de descarga, carga inicial y apertura del visor medidos en laboratorio. El INP de campo y los tiempos del teléfono físico siguen sin medirse. |
| Estilo y coherencia | Reglas de producto y diseño, términos de Gardados, controles coherentes y tres efemérides alineadas. |
| Adaptación | Vistas estrechas, escalas de texto, claro y oscuro, gallego y español, estados vacíos y datos extremos. El arnés ya activa el tema real. |
| Tipografía y color | Títulos largos, cabeceras y contraste de los pares revisados. La muestra no permite certificar todas las combinaciones. |
| Movimiento | Regreso con contenido y posición, patrón aprobado de «Ver ese día», movimiento reducido y gestos de lector y recorte. |
| Formularios y avisos | Búsqueda, notas, copia, estados de red, avisos y administración simulada. El aviso de instalación identificado más abajo sigue abierto. |
| Navegación | Atrás, fichas, visor, pestañas y accesos de Gardados. Navegador e instalada verificados en Android virtual. A pantalla completa se verificaron los controles de la aplicación. |
| Gráficos y datos | Línea del tiempo con año y recuento en un control deslizante accesible por teclado. La comodidad del gesto en el teléfono corresponde a la persona responsable. |

## Pendientes y límites

1. **Aviso de instalación.** En Android virtual «Listo» apareció al aceptar el diálogo aunque Play Store rechazó el primer intento. Con sesión de prueba se instaló un WebAPK y abrió en modo autónomo. La corrección pendiente es distinguir que se ha solicitado la instalación de que Android ya la ha completado. [Comportamiento documentado por Chrome](https://web.dev/learn/pwa/detection#app_installation).
2. **Límite del visor.** La página grande que motivó la petición tiene recuperación y prueba. Las obras que Galiciana entrega únicamente como PDF siguen abriéndose externamente. La petición literal de abrir también esos ejemplares dentro del visor queda sin cubrir. No hay un fallo nuevo comprobado en El Compostelano.
3. **Verificación física.** Consta la conformidad general de la persona responsable. Quedan sin confirmación específica documentada el gesto Atrás del sistema en Chrome a pantalla completa, la ergonomía del editor de notas con el teclado en pantalla del Pixel y la publicación de una recomendación nueva en su sesión real de administración. La PWA virtual verificó teclado, foco, instalación, navegación y TalkBack en recorridos concretos. Los ensayos automáticos y de laboratorio no certifican todas las superficies ni combinaciones posibles.
4. **Documentación y herramientas.** El traspaso de GitHub privado conserva la versión histórica 0.6.134. Su edición local indica 0.6.143 y aún no está incorporada. La auditoría integral original de Impeccable también sigue local sin seguimiento de Git. Este informe deja la referencia actual en el repositorio privado sin modificar esos archivos. Las skills solicitadas y Lighthouse están presentes en el Mac. La disponibilidad en otros entornos no se ha verificado.

## Repetición sobre los archivos exactos publicados

TypeScript correcto, **67 pruebas unitarias y 157 Playwright**. Se cotejaron `app-NUJIA3H3.js` y `app-484340D0.css` contra GitHub Pages. Lighthouse móvil 13.9.0 en Inicio público dio **91/100** de rendimiento, **100/100** de accesibilidad automatizada, LCP **3,49 s**, CLS **0,0033**, TBT **2,5 ms** y **2,14 MB** transferidos en una visita fría. Es una medición de laboratorio. El objetivo orientativo de 2,5 s de LCP se evalúa con el percentil 75 de visitas reales. [Definición de LCP](https://web.dev/articles/lcp).

El [plan móvil](2026-12-17-plan-ui-ux-pro-max-completo.md) y el [registro de recorridos y Android virtual](2026-12-17-ui-ux-pro-max-areas-y-recorridos.md) conservan la evidencia de las rondas anteriores. La revisión de cierre no cambia la aplicación publicada, los datos de administración ni la pasarela.
