# Auditoría técnica móvil de Galiciana de Peto

18 de diciembre de 2026. Revisión de la PWA 0.6.168 y verificación del ajuste del visor en la candidata 0.6.169. La PWA se usa para consultar el archivo y leer prensa. El documento marca la jerarquía del visor.

**Integridad aprobada.** Inicio, Explorar, Gardados, Axustes y el visor comparten controles y papeles de color reconocibles. El detector de Impeccable devolvió cero avisos al revisar el código de pwa/src y al inspeccionar el visor renderizado mediante CDP. La comparación entre temas y la medición del teléfono descubrieron dos incidencias fuera de la cobertura del detector.

| Dimensión | Puntos | Evidencia |
|---|---:|---|
| Accesibilidad | 3/4 | Un título principal visible por pantalla. Tinta principal 15,41:1 y secundaria 7,26:1 sobre las barras claras. Paso de página y retorno del foco probados. Falta un recorrido de lector de pantalla en dispositivo. |
| Rendimiento | 3/4 | El ajuste usa CSS. La prueba de primera carga cumple el presupuesto existente. La batería cubre el paso de página durante una transición. Sin medición de fotogramas de este cambio en el Pixel. |
| Temas | 3/4 | El marco, el PDF y el estado de carga responden al tema. La zona de gestos exterior puede conservar su color en Android. |
| Adaptación | 4/4 | En las 20 combinaciones medidas no hubo desbordamiento horizontal del documento. Los controles de las cinco vistas conservaron su distribución a 320, 412 y 768 px. |
| Integridad | 4/4 | Separamos la tinta para marcas sobre papel del color del escenario. Se mantienen los roles del texto, el foco y el azul de acción. |
| **Total** | **17/20** | **Bueno** |

## Hallazgos

**P2 · La zona del gesto permanece oscura al elegir Claro.** Afecta a la continuidad visual en Android. Medidas a la misma altura y fuera del indicador blanco: la franja vale RGB(32,36,37) en las cinco capturas de la persona responsable. Encima, en Inicio y Gardados claros, la barra vale RGB(252,252,250). Los valores se refieren al archivo de captura, con su codificación. El visor claro muestra el mismo corte. La captura por sí sola no determina la versión del navegador ni demuestra un problema de caché.

En pwa/src/theme.ts, syncBars comunica el tema resuelto. En pwa/src/app.css, la zona segura de la ventana instalada toma la superficie de los controles. En la candidata, al emular 24 px de zona inferior cedida al documento, se verificaron píxeles de los dos extremos y del centro en las tres últimas alturas muestreadas, tanto en las pestañas como en el visor. El resultado fue RGB(252,252,249) en claro y RGB(33,36,37) en oscuro. En la instalación anterior comprobada en el emulador Android con Chrome 133, el área exterior permanecía negra. El mecanismo de Chromium distingue el área bajo el contenido de la que pinta la ventana nativa. Brave tiene además una incidencia comunicada en arranque en frío. Su desencadenante en el Pixel de la persona responsable queda abierto. [Chromium](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/android/java/src/org/chromium/chrome/browser/customtabs/BaseCustomTabActivity.java) · [Informe de Brave](https://github.com/brave/brave-browser/issues/59130)

**P2 · La página clara aparecía enmarcada por una banda casi negra.** Afectaba al escenario del facsímil y podía reaparecer en el PDF o entre páginas durante la carga. En pwa/src/app.css las dos rutas claras de color usan un gris piedra cálido #D9D5CB. El esqueleto claro usa papel #E9E4D8 con líneas #C7C4BA. El escenario oscuro conserva #1C1A17. La tinta del marcador de miniatura y el contorno auxiliar de recorte conservan un papel independiente del escenario. Corregido y cubierto en probas/capas.spec.mjs. Ajuste visual solicitado, sin incidencia normativa identificada.

**Distribución.** 0 bloqueantes, 0 graves, 2 de prioridad media, 0 de pulido menor. Una incidencia media corregida y otra abierta en la ventana nativa.

## Comprobaciones y alcance

- Recorrido de Inicio, Explorar, Gardados, Axustes y visor a 320 px en claro, 412 px en los dos temas y 768 px en claro. Cada tema explícito se probó contra la preferencia de sistema opuesta. Se comprobó también el cambio de apariencia del sistema durante una lectura.
- Imágenes de prueba en el visor real: fragmento de papel obtenido de la captura enviada por la persona responsable y portada clara de El Regional procedente de los recursos de la app. Sin filtros sobre el facsímil. Las capturas son de un recorrido de prueba con ficha simulada.
- La altura de 24 px del texto de tres enlaces de Explorar podía parecer un defecto táctil. El pseudoelemento de .explore-part-link extiende la zona activa al encabezado completo, de al menos 56 px. Se descarta como incidencia.
- 178 pruebas Chromium y 69 unitarias aprobadas. Cuatro comprobaciones de WebKit aprobadas sobre selección de tema, visor, teclado y error de PDF. Una prueba adicional de arrastre usa CDP, disponible sólo en Chromium. El arrastre se comprobó allí. Hardware del Pixel, inspección de la ventana Brave instalada y VoiceOver/TalkBack quedaron fuera de esta ejecución.

## Acciones recomendadas

1. **P2 · Impeccable audit.** Al investigar el gesto en Brave, registrar versión del navegador y distinguir el cambio de tema con la ventana abierta de la apertura desde el icono. Tomar como referencia las capturas del teléfono, incluyendo la zona exterior.
2. **P2 · Impeccable colorize.** Aplicado al marco y a la carga del visor. Conservar ambas apariencias en la prueba de regresión.
3. **Impeccable polish.** Para la próxima revisión física, comparar la llegada de una página amarillenta y otra blanca manteniendo la cápsula a la vista.
