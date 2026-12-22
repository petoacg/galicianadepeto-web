# Auditoría integral de la PWA de Galiciana de Peto

**Fecha:** 17 de diciembre de 2026\
**Versión publicada y revisada:** 0.6.142\
**Repositorio fuente:** `galicianadepeto-web`, commit `09c202e` (`main`)\
**Ámbito:** PWA instalada, navegador móvil y navegador móvil en pantalla completa. El escritorio queda fuera.\
**Resultado:** auditoría de solo lectura. No se modificó, compiló, publicó ni subió código.

## Resumen

La versión publicada corresponde a la versión local 0.6.142. La PWA tiene una identidad reconocible de herramienta móvil de investigación: búsqueda OCR, lectura de facsímiles, páginas guardadas y notas de referencia. Los flujos de error, teclado, gestos, estados vacíos, temas y anchos pequeños cuentan con cobertura automatizada extensa.

El principal problema medido es el peso y la demora de las imágenes de recomendación de Inicio. Dos mediciones móviles de Lighthouse dieron LCP de 15,4 y 15,2 s, y 3,38–3,43 MiB transferidos. En ambos casos Lighthouse identificó como LCP una imagen de página completa que se solicita desde Galiciana después de cargar la aplicación. La prueba automatizada nueva del botón Guardar del editor de notas falla al simular el teclado reduciendo el viewport; no abre un teclado real, así que hay que separar el límite de esa simulación del comportamiento real en el Pixel 10.

### Estado de gravedad

| Severidad | Cantidad | Lectura |
| --- | ---: | --- |
| P0 | 0 | No se observó un bloqueo general de uso. |
| P1 | 1 | Carga móvil de Inicio: LCP alto y descarga de imágenes grandes. |
| P2 | 1 | Verificación del botón Guardar con el teclado: prueba móvil reproduciblemente fallida, pendiente de distinguir defecto de simulación. |
| P3 | 0 confirmados | Las sugerencias de crítica de UX que no pasan la comprobación de contrato se dejan como preguntas, no como defectos. |

## Alcance, fuentes y método

Se revisaron la app publicada, el repositorio público, las instrucciones de producto y diseño del repositorio privado, los criterios tipográficos, el traspaso de estado y las auditorías previas. La crítica de diseño se hizo en dos evaluaciones separadas. La evaluación A fue de código y documentación; la evaluación B revisó la app publicada a 390 × 844 en Firefox Responsive Design Mode y probó la pantalla completa del navegador. La identidad instalada no se pudo abrir en este Mac con Firefox: el propio flujo indicó que ese navegador no permite instalarla. No se emula ni se da por probada la instalación física.

Se usaron estas habilidades y controles:

- **`impeccable critique`:** dos evaluaciones independientes; evidencia de escritorio excluida. La crítica A no tuvo inspección visual propia; la revisión móvil publicada de B cubrió Inicio y pantalla completa. No se guardó snapshot en el repositorio público.
- **`improve-ui`:** se exigió contrato de diseño, relación con el código que llega a la pantalla y una corrección concreta. Las sugerencias sin esos tres elementos se descartaron.
- **`impeccable audit`:** revisión de accesibilidad, rendimiento, temas, respuesta móvil e integridad de implementación.
- **`web-design-guidelines`:** revisión de reglas de accesibilidad, foco, formularios, movimiento, contenido, imágenes, navegación y áreas táctiles.
- **`break-ui`:** se comprobó la cobertura de datos extremos existente. Los guiones `probas/rotura-*.mjs` sirven el artefacto experimental `pwa/experiments/apps-script-reference/build/pages/`, no el sitio publicado 0.6.142. No se usaron como evidencia de la versión auditada ni se añadieron conmutadores o fixtures al código del producto. Se tomó como cobertura actual la suite Playwright, que incluye anchos de 320/360/412 px, consultas largas y casos de estado.
- **`performance-and-web-vitals` y `lighthouse`:** dos mediciones de Lighthouse en perfil móvil con Chrome.
- **`review-animations`:** lectura de estilos y cambios de pantalla, con revisión de movimiento reducido, foco, propiedades animadas y transiciones.

El detector local de Impeccable escaneó `pwa/src` (60 archivos de código; 23 de marcado) y `pwa/index.html`: cero hallazgos. El escaneo de URL no arrancó Chromium en ese proceso por un error de arranque, por lo que la evidencia publicada se obtuvo en Firefox. La capa visual del detector no se inyectó en esta ejecución de solo lectura. El catálogo remoto de subcomandos de Impeccable tampoco estuvo disponible; se usaron sus referencias instaladas y el detector local.

## Crítica de diseño — `impeccable critique`

### Identidad del producto

**Específica y coherente con el producto.** La navegación, el vocabulario de archivo, la orientación sobre OCR, el lector de páginas escaneadas, las notas de referencia y el guardado con la vieira expresan una herramienta de investigación de Galiciana, no una interfaz genérica.

### Puntuación heurística

| # | Heurística de Nielsen | Puntuación | Siguiente mejora identificada en la evaluación A |
| ---: | --- | ---: | --- |
| 1 | Visibilidad del estado del sistema | 4/4 | — |
| 2 | Correspondencia con el mundo real | 4/4 | — |
| 3 | Control y libertad de la persona | 4/4 | — |
| 4 | Consistencia y estándares | 4/4 | — |
| 5 | Prevención de errores | 3/4 | Aclarar cómo conservar y trasladar datos locales. |
| 6 | Reconocimiento en vez de recuerdo | 3/4 | Hacer visible la portabilidad cuando se guardan datos. |
| 7 | Flexibilidad y eficiencia | 4/4 | — |
| 8 | Diseño estético y minimalista | 3/4 | Comprobar si los ocho filtros temáticos cargan demasiado la búsqueda móvil. |
| 9 | Reconocer, diagnosticar y recuperarse de errores | 4/4 | — |
| 10 | Ayuda y documentación | 3/4 | Comprobar si ayuda contextual adicional sería útil al explorar o leer. |
| **Total** |  | **36/40** | Las mejoras son hipótesis para validar, no defectos confirmados. |

### Carga cognitiva y recorrido

La búsqueda es un punto de entrada claro; los errores y los resultados vacíos explican el OCR y ofrecen recuperación. El lector y el guardado con nota producen un recorrido reconocible de “encontrar y conservar”. La evaluación A señaló ocho opciones temáticas visibles en la búsqueda avanzada y la falta de un acceso a «Como buscar» desde Explorar o el lector. No se obtuvo evidencia visual suficiente de esos estados en el viewport móvil para confirmar que generen fricción.

La posible sorpresa de que los datos residan en un navegador sí queda mitigada por el producto actual: Axustes explica que las páginas, cartafoles y notas sólo viven en ese navegador, y dispone de una entrada propia «Copia dos teus datos». `DESIGN.md` ya exige que esa entrada esté en Axustes además de Gardados. Por eso se descarta como defecto la propuesta de añadir un aviso obligatorio en el primer guardado; añadirlo requiere una decisión de producto, no se desprende de un contrato incumplido.

### Fortalezas observadas

- El producto diferencia la búsqueda OCR de la exploración de publicaciones y de la lectura del facsímil.
- La ayuda de búsqueda y el estado sin resultados explican límites concretos del OCR.
- Guardados ofrece recuperación, notas, cartafoles y acciones de deshacer; la copia de datos está disponible desde Axustes.
- La pantalla completa del navegador móvil se activó correctamente en la prueba de Firefox y ocultó los elementos de navegador de la página.

### Hipótesis de UX descartadas como hallazgo confirmado

1. **Aviso de copia junto al primer guardado:** se descarta como defecto; la ubicación de la copia en Axustes está decidida y el texto actual ya explica el almacenamiento local. Puede reconsiderarse como mejora de producto si se solicita.
2. **Reducir u ocultar los ocho temas:** no se confirma sin evidencia visual del viewport y del recorrido de búsqueda; «Sucesos y sociedad» ya está definido como orientación temática, no como clasificación.
3. **Añadir ayuda de búsqueda a Explorar y al lector:** no se confirma; la ayuda existe desde el buscador y no hay una regla de producto que exija duplicar la entrada.

## Auditoría de implementación — `impeccable audit`

| Dimensión | Nota | Evidencia principal |
| --- | ---: | --- |
| Accesibilidad | 4/4 | Lighthouse: 100; enlace para saltar al contenido, etiquetas accesibles y controles semánticos observados; la suite cubre foco, teclado, Escape y anuncios. |
| Rendimiento | 2/4 | Lighthouse: LCP de 15,2–15,4 s y 3,38–3,43 MiB en perfil móvil. |
| Temas | 4/4 | Claro/oscuro cubiertos por pruebas; el visor conserva su tema oscuro según diseño. |
| Diseño adaptable | 3/4 | La suite recorre anchos de 320–412 px; una prueba de teclado falla al reducir viewport. Falta verificación física en Pixel 10. |
| Integridad de implementación | 4/4 | Detector de código: 0 hallazgos; la app publicada marca 0.6.142 y la fuente local declara la misma versión. |
| **Total** | **17/20 — Bueno** | La dimensión más débil es rendimiento móvil. |

### Hallazgo P1 — Las recomendaciones de Inicio descargan imágenes de página completa

**Categoría:** rendimiento. **Confianza:** alta para el peso medido; media para su impacto exacto en campo.\
**Evidencia:** `pwa/src/Recomendacions.tsx:24, 27–31, 33–55`. `FragmentImage` solicita el JPEG de página completa de Galiciana y lo recorta visualmente para la tarjeta; carga con prioridad alta la primera imagen y prepara la siguiente tarjeta visible. En ambas corridas, Lighthouse identificó esa imagen como elemento LCP, indicó que la solicitud no era descubrible en el HTML inicial y contabilizó alrededor de 1,70 MB para la primera imagen y 1,37 MB para la segunda.\
**Impacto:** en teléfono y con red móvil, Inicio puede tardar mucho en mostrar el elemento mayor y consumir varios megabytes antes de que la persona abra una página.\
**Medición:** LCP 15,4 s y 15,2 s; transferencia total 3.431 KiB y 3.381 KiB; puntuación de rendimiento 74 y 75. FCP 1,3/1,2 s; TBT 10/0 ms; CLS 0,003 en las dos corridas.\
**Recomendación:** generar/servir recortes o derivados pequeños para las tarjetas 4:3 de recomendaciones y conservar la página de resolución completa para abrir el lector. Mantener la carga anticipada del siguiente elemento sólo si su derivado ligero evita la tarjeta en blanco al deslizar. Medir de nuevo con Lighthouse y con datos reales antes de fijar un presupuesto.

La estimación de caché e imágenes puede variar según la respuesta de Galiciana. En la segunda corrida se registró un `ERR_EMPTY_RESPONSE` aislado al descargar una miniatura; no se reprodujo en la primera, por lo que no se asigna como defecto de la app. La puntuación SEO de 63 se explica por `noindex, nofollow` del sitio instalable y se considera una decisión actual, no un fallo.

### Hallazgo P2 — La simulación del teclado no valida la acción Guardar

**Categoría:** respuesta móvil / verificación funcional. **Confianza:** alta en el fallo del test; baja en que represente un fallo en dispositivo.\
**Evidencia:** `probas/nota-gardar-abaixo.spec.mjs:25–29` reduce el viewport de 860 a 530 px con `page.setViewportSize` y espera que el botón quede sobre el borde inferior. La prueba aislada falla otra vez: borde inferior del botón en y=687, frente a una ventana de 530 px. El CSS del editor usa `--visible-height` (`pwa/src/app.css:297–300`), que se actualiza desde `visualViewport` (`pwa/src/main.tsx:12–29`). La prueba no abre el teclado del sistema ni demuestra que cambie `visualViewport.height`; por tanto, no permite concluir si el comportamiento en un Pixel 10 es correcto.\
**Impacto:** la suite queda roja y no puede certificar que «Guardar» permanezca encima del teclado en la app instalada.\
**Recomendación:** comprobar ese flujo en el Pixel 10 con el teclado real y registrar el resultado. Si se confirma el fallo, corregir la presentación; si funciona, ajustar la simulación para modelar el cambio de `visualViewport`, de modo que la regresión vuelva a ser comprobable sin atribuir al producto una limitación del navegador automatizado.

## Revisión de Web Interface Guidelines

El detector de código dio 0 resultados. La lectura manual de la superficie prioritaria encontró enlace para saltar al contenido, foco visible global con excepciones que trasladan el anillo al contenedor, etiquetas y nombres accesibles, controles semánticos, estados vacíos y descripciones de errores. En el CSS se observan áreas táctiles de al menos 48 px, áreas seguras y variantes `prefers-reduced-motion`. No se confirma un incumplimiento adicional con evidencia suficiente.

## Prueba de rotura — `break-ui`

No se introdujo un conmutador «Demo/Worst case» porque habría cambiado el producto y la petición exige solo informe. Los guiones de rotura existentes apuntan al artefacto experimental, por lo que no se afirma que sus capturas representen 0.6.142. Como señal de la suite actual, las pruebas de búsqueda sin resultados recorren 320, 360 y 412 px, incluida una consulta larga sin espacios; los flujos de visor, guardados, cartafoles y formularios también se ejercitan.

**Pendiente para una auditoría de estrés completa de 0.6.142:** adaptar los fixtures adversariales a la compilación publicada/local actual, sin incorporar datos de prueba al producto y con capturas en instalación, navegador y pantalla completa.

## Revisión de movimiento — `review-animations`

No se detectó una animación que bloquee el uso o que justifique un hallazgo. El código aplica `prefers-reduced-motion`, limita los cambios de pantalla a transiciones breves, reserva hover para puntero fino y usa principalmente `transform` y `opacity` para movimiento. La suite contiene comprobaciones de movimiento reducido, teclado y toques durante transiciones.

## Pruebas ejecutadas

- `npm test` en `pwa/`: **65 pasan, 0 fallan**.
- `npm test -- --reporter=line --trace=off` en `probas/`: **145 pasan, 1 omitida, 1 falla** de 147. La primera ejecución dentro del sandbox no pudo abrir el puerto local (`listen EPERM`); repetida con permiso de loopback, la suite se ejecutó y dejó el único fallo indicado arriba.
- Repetición aislada de `nota-gardar-abaixo.spec.mjs`: **falla de nuevo**, misma medida: 687 px con viewport de 530 px.
- Lighthouse en Chrome, perfil móvil, dos corridas sobre la URL publicada.
- Inspección en Firefox Responsive Design Mode a 390 × 844 y modo pantalla completa del navegador. La instalación no está disponible en ese navegador del host.

**No se añadieron ni modificaron pruebas.** La comprobación física en Pixel 10 queda a cargo de la persona responsable, según la regla del proyecto. Ninguna prueba en ese dispositivo se presenta como realizada.

## Mapa de repositorios y ciclo de publicación

- **PWA y publicación pública:** `galicianadepeto-web`. Fuente React/TypeScript en `pwa/src/`; pruebas Playwright en `probas/`; la web que sirve Pages está en la raíz. El CI «Publicar» compila la versión de `main` y despliega GitHub Pages. Estado auditado: `main`, commit `09c202e`, versión 0.6.142.
- **Notas, reglas y estado privado:** `galicianadepeto-notas`. `PRODUCT.md`, `DESIGN.md`, `docs/traspaso.md`, mapa de sitios, auditorías y la fuente de Apps Script están aquí. Estado al auditar: `main`, commit `42a3444`. Este informe se guarda en `docs/auditorias/`.
- **Pasarela de Apps Script:** su fuente de trabajo está en `docs/apps-script-publicado/` del repositorio privado; la versión viva descrita por el mapa es la 28. No se inspeccionó ni modificó como parte de esta auditoría visual/funcional de PWA.

Para publicar futuras mejoras de la PWA, primero hay que decidir qué hallazgo implementar; después se cambia `pwa/src`, se compila y se verifican pruebas y el despliegue CI de `main`. Este informe no publica cambios ni altera la versión que usan las personas.

## Próximos pasos sugeridos

1. La persona responsable valida en el Pixel 10 el editor de nota con el teclado abierto y el botón Guardar; si se confirma, se corrige antes de publicar.
2. Elegir si se aborda la descarga de imágenes grandes de recomendaciones y definir una fuente de recortes ligeros compatible con Galiciana.
3. Actualizar los guiones `break-ui` para la versión fuente vigente si se quiere una segunda ronda de estrés.
4. Antes de publicar cualquier mejora: exigir la suite Playwright en verde, volver a medir Lighthouse móvil y verificar el CI de Pages.

## Preguntas para decidir una próxima iteración

- ¿Quieres priorizar primero la carga de las recomendaciones de Inicio o esperar a la prueba física del botón Guardar en el Pixel 10?
- ¿Conviene adaptar ahora los guiones de estrés a 0.6.142, junto con la siguiente mejora funcional?

## Actualización tras implementar los dos hallazgos

**17 de diciembre de 2026.** la persona responsable eligió abordar tanto las imágenes de Inicio como el editor de notas. Se aplicaron los cambios siguientes en el árbol local de `galicianadepeto-web` (la versión del proyecto sigue en 0.6.142; no se ha hecho commit, push ni publicación):

- Al guardar una zona desde el visor, la PWA crea un JPEG 4:3 del mismo encuadre que muestra la tarjeta. Prueba primero la imagen ya cargada y, si Galiciana impide exportarla desde el canvas, obtiene la imagen por `/api/media`. Reduce dimensiones y calidad hasta quedar en el límite de 30.000 caracteres que ya acepta la pasarela. La miniatura guardada acompaña las zonas en el borrador y en el payload de publicación; las recomendaciones de publicación completa no generan recorte.
- El editor pasa la imagen actual a `saveZones`. Las tarjetas de administración pueden mostrar el derivado guardado; la app usa esa misma fuente para Inicio.
- La prueba Playwright del teclado esperaba la altura CSS antes del `requestAnimationFrame` que la actualiza desde `visualViewport`. Ahora espera a que `--visible-height` refleje la nueva altura, antes de medir Guardar.
- Se actualizaron las expectativas existentes de recomendaciones para exigir una miniatura JPEG de hasta 30.000 caracteres.

### Verificación posterior

- `npm run build` en `pwa/`: **correcto**. Vite muestra el aviso existente de chunks mayores de 500 kB; no bloquea la compilación.
- `npm test` en `pwa/`: **65 pasan, 0 fallan**.
- Las cinco pruebas de `probas/recomendacions.spec.mjs`, servidas desde el artefacto equivalente al build de publicación: **5 pasan, 0 fallan**. Incluye crear, ver y publicar una miniatura JPEG dentro del límite.
- `probas/nota-gardar-abaixo.spec.mjs`, contra el mismo artefacto: **pasa** tras esperar la actualización de la altura visual.
- `git diff --check`: **sin errores**.

La prueba del editor ahora modela el cambio de viewport/altura visual, pero no abre el teclado de Android. La persona responsable hará la comprobación física en Pixel 10; hasta entonces, el comportamiento de teclado del sistema queda pendiente. Tampoco se repitió Lighthouse: la web publicada continúa en 0.6.142 y la lista pública de recomendaciones no se ha modificado. Para ver la mejora de carga en producción habrá que guardar de nuevo las zonas de las recomendaciones existentes y publicarlas desde Ajustes después de desplegar la PWA; entonces se repetirá Lighthouse móvil. No se tocó Apps Script ni se publicó ninguna recomendación real.

**Estado operativo:** los dos cambios están sólo en el árbol local del repositorio público, sin commit ni push. La auditoría inicial y sus mediciones describen el estado previo; esta actualización documenta lo implementado y las verificaciones posteriores. Las secciones «Próximos pasos sugeridos» y «Preguntas para decidir una próxima iteración» anteriores quedan sustituidas por este estado y por las tareas pendientes indicadas aquí.

## Estado de publicación — 17 de diciembre de 2026

La implementación se publicó en GitHub Pages: commit de cambios `237725a` y commit automático `68e54e8`; versión web **0.6.143**. La suite final del artefacto de publicación pasa: **146 pasan, 1 se omite**; `pwa/tests`: **65 pasan**. Esta publicación hace disponible la generación de recortes al guardar recomendaciones, pero no reescribe los elementos ya guardados en Apps Script. Para que las tarjetas actuales de Inicio usen los recortes hay que volver a guardar sus zonas desde la PWA y publicar las recomendaciones desde Ajustes. La persona responsable debe probar el editor con el teclado real en el Pixel 10.
