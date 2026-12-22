# Auditoría técnica de la regresión 0.6.172

Alcance: Inicio en navegador Android, ocho recomendaciones cargadas, desplazamiento y entrada de instalación. Se inspeccionó el vídeo aportado por la persona responsable (11,22 s) y se reprodujo el fallo en Chrome con emulación táctil de Pixel a 320, 390 y 412 px. La nota se refiere a este recorrido afectado; no sustituye una auditoría de todos los flujos de la PWA.

| Dimensión | Nota anterior al arreglo | Evidencia |
|---|---:|---|
| Accesibilidad | 2/4 | El desbordamiento impide llegar visualmente a los controles; incumple la adaptación de la interfaz a 320 píxeles CSS (WCAG 1.4.10). |
| Rendimiento | 3/4 | La actualización del contador consulta geometría durante el scroll; no se atribuye al vídeo una pérdida de fotogramas medida. |
| Tema | 4/4 | La paleta oscura y sus superficies son coherentes en las vistas observadas. |
| Adaptación | 0/4 | El documento llega a medir 2218 px con pantalla de 390 px. |
| Integridad | 1/4 | Una etiqueta accesible invisible de cada tarjeta se posiciona respecto del documento y rompe el aislamiento del carrusel, las pestañas y el diálogo. |
| Total | 10/20 | Aceptable por la escala agregada, con un bloqueo P0 que domina el juicio de publicación. |

## Hallazgos

**P0 — Inicio e instalación bloqueados por el desbordamiento global.** En el vídeo, a 2, 4 y 6 s aparece una región vacía tras mover la página; a 8–10 s se oscurece la pantalla sin que aparezca el diálogo y a 11 s la interfaz se desplaza horizontalmente. La causa es el `span.sr-only` añadido en `pwa/src/Recomendacions.tsx` en 0.6.172, con `position:absolute` y sin una tarjeta posicionada que delimite su espacio. Chrome amplía la región de documento; el diálogo se centra fuera del área física visible. La navegación deja de caber. Los datos de 390 px fueron: documento 2218 px, `innerWidth` 1560 px, diálogo x=500 (ancho 560); tras el arreglo, documento y ventana 390 px, diálogo x=24–366, desplazamiento horizontal de documento cero. El mismo diagnóstico se obtiene a 320 y 412 px. Los síntomas comparten causa y se contabilizan como un único P0.

**P3 — Cálculo de la tarjeta visible.** El scroll lee `offsetLeft` dentro del bucle de tarjetas, y se consulta repetidamente. Con ocho elementos no se ha medido una degradación significativa; se conserva como observación técnica para una futura optimización si resultara perceptible. El contador funcionó al desplazar realmente el carrusel mediante eventos táctiles emulados.

Detector de fuente `impeccable detect --json pwa/src`: cero hallazgos antes y después. El defecto aparece al ejecutar Chrome móvil con todos los datos. La batería anterior probaba la posición del carrusel, pero no comprobaba el ancho del documento ni la instalación desde Inicio con ocho recomendaciones. Se añadió una prueba que reproduce exactamente esa combinación.

## Acciones

- P0: `impeccable harden`, `adapt`, `polish`, accesibilidad. Posicionar cada tarjeta como bloque de referencia a su etiqueta oculta, comprobar el deslizamiento localizado, pestañas visibles y el diálogo y pantalla de instalación. Mantener el anuncio de posición accesible.
- P3: `impeccable optimize` si se detecta degradación perceptible al desplazar el carrusel.

La nueva prueba detectó el fallo sobre la 0.6.172 (2218 frente a 390 px) y pasó sobre la compilación corregida. Pasaron cinco pruebas dirigidas de carrusel e instalación, 69 unitarias, compilación TypeScript y los cinco controles de layout. La solicitud de instalación se verificó con evento de navegador simulado. La creación real del icono se verifica en el móvil físico.

## Publicación

Corrección `db6a86d`, compilación `775052b`, versión **0.6.173**. Publicar (50248664089) y Pages (50248761568) en success. Por HTTP se verificaron el CSS corregido y el módulo de versión. En la web pública, Chrome móvil emulado, con las ocho recomendaciones reales, midió 390 px de documento y tres pestañas completas (0–130, 130–260, 260–390). El diálogo de instalación quedó en x=24–366 y su pantalla de instalación ocupó 390×844. El service worker estaba activo. La comprobación de installability de Chromium indicó únicamente `in-incognito` del contexto de pruebas; el manifiesto se leyó, con aviso no crítico de `enctype` por el share target GET. La instalación nativa en un móvil físico sigue pendiente de verificar.

## Segunda corrección (0.6.174)

La persona responsable seguía viendo la regresión en su navegador después de la 0.6.173. La comprobación anterior se hizo con un contexto nuevo, por lo que faltaba el navegador que conservaba la 0.6.172. Se reprodujo el estado de dos pestañas con archivos de producción de la 0.6.172, worker antiguo, caché y actualización pendiente. Se quitó del carrusel la etiqueta absoluta, sustituyéndola por el nombre accesible de cada botón con su posición. El worker nuevo repara sólo la hoja de estilo defectuosa de aquella versión, incluso antes de activar la actualización. Se añadió `abrir.html` como entrada de recuperación de red dentro del mismo origen y ámbito de instalación. Sin borrar los datos personales.

La sesión antigua de 390 px dio 2218 px antes y 390 después de recargar mientras otro cliente mantenía el worker nuevo en espera. La entrada alternativa cargó la compilación nueva con 390 px, ninguna etiqueta absoluta y el valor previo de almacenamiento intacto. Pasaron 9 pruebas dirigidas de carrusel, instalación, actualización, preservación de tema y nota en edición, más 69 unitarias, TypeScript y cinco controles de layout. Commit `ea8abf4`, compilación `38d3a8f`, Publicar `50249646460` y Pages `50249753872` en success. HTTP verificó index, abrir, worker, manifiesto y versión. En producción, un perfil persistente de Chrome móvil emulado con las ocho recomendaciones reales devolvió 390 px, las tres pestañas correctas, `Page.getInstallabilityErrors` vacío, diálogo visible y botón «Instalar a app». La instalación efectiva en el móvil físico sigue a verificar.
