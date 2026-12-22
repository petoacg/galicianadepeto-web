# Medidas en el Pixel 10 · 21 dic 2026 · 0.7.53

Pixel 10, Android 17, Chrome 159, por USB con Chrome DevTools. Sin limitar CPU ni red. Pantalla de 120 Hz. Batería a 30–34 °C, sin señales de que el calor frenase nada.

Criterios: Impeccable (`audit`, `optimize`), Emil (`animation-performance`, `interrupt-ui`, `mobile-native`, `fix-layout-shift`) y UI UX Pro Max. `DESIGN.md` manda sobre todas.

## Resumen

1. **El tirón que queda está en pasar página con imágenes reales.** Galiciana las entrega a 2922 × 3951 px y se ven a unos 974 px de ancho. Chrome tarda 79–102 ms en descodificar cada una durante el giro: se pierden 10–13 fotogramas, 8–11 seguidos. Con las imágenes simuladas (1600 × 2300) sólo se perdían 2.
2. **El desenfoque del velo no cuesta nada apreciable en este teléfono.** Se puede dejar.
3. **La app instalada abre muy rápido:** LCP mediano de 156 ms, CLS 0 y ninguna tarea larga.
4. **Un fallo de código:** al ampliar desde el menú con coincidencias marcadas, la capa de marcas recibe un origen `NaN`.
5. **Dos descargas que sobran:** 160 KB en cada vuelta a Inicio y una portada de 2,6 MB en Explorar.

## Animaciones (datos simulados, mediana de 5)

| Escena | delay (ms) | inAnimDropped | worstRun | compDropped | loafMax | rafDropped | rAF (ms) |
|---|---|---|---|---|---|---|---|
| tab | 63 | 0 | 0 | 1 | 0 | 0 | 16,7 |
| push | 69 | 0 | 0 | 2 | 0 | 0 | 16,7 |
| back | 14 | 1 | 1 | 6 | 0 | 1 | 16,7 |
| voo | 122 | 1 | 1 | 5 | 0 | 0 | 16,7 |
| volver | 101 | 1 | 1 | 11 | 0 | 1 | 16,7 |
| turn | 63 | 2 | 2 | 12 | 0 | 1 | 16,7 |
| estoxo | 71 | 1 | 1 | 12 | 0 | 1 | 16,7 |
| menu | 54 | 0 | 0 | 12 | 0 | 0 | 16,7 |
| pechar | 32 | 0 | 0 | 0 | 0 | 0 | 16,7 |
| ler | 51 | 2 | 2 | 4 | 0 | 0 | 16,7 |
| lenta | 63 | 3 | 2 | 37 | 0 | 1 | 16,7 |

`loafMax` 0 = ninguna tarea de más de 50 ms. `compDropped` cuenta toda la ventana, también cuando no se mueve nada. Chrome anima las transiciones a 60 Hz aunque la pantalla sea de 120. `rafDropped` se calcula sobre 60 Hz.

### Con y sin desenfoque

| Escena | inAnimDropped con → sin | worstRun | compDropped | dibujo (ms) |
|---|---|---|---|---|
| estoxo | 1 → 1 | 1 → 1 | 12 → 13 | 0,4 → 0,2 |
| menu | 0 → 0 | 0 → 0 | 12 → 12 | 0,4 → 0,2 |
| pechar | 0 → 0 | 0 → 0 | 0 → 0 | 0,4 → 0,2 |
| ler | 2 → 1 | 2 → 1 | 4 → 3 | 0,6 → 0,3 |

El dibujo sólo cuenta el trabajo de CPU del compositor, no el de la tarjeta gráfica: vale como indicio. Lo que decide son los fotogramas perdidos, y no cambian más que el ruido entre pasadas.

**Modo oscuro** (tab, voo, estoxo, ler): igual que el claro.

### «Seguinte» con Galiciana real (6 pasos)

| Paso | INP (ms) | Perdidos | Racha | Descodificar (ms) |
|---|---|---|---|---|
| 1 | 208 | 12 | 11 | 91 |
| 2 | 168 | 11 | 10 | 83 |
| 3 | 168 | 12 | 11 | 94 |
| 4 | 184 | 13 | 11 | 102 |
| 5 | 160 | 10 | 8 | 79 |
| 6 | 160 | 11 | 9 | 85 |

El JavaScript del clic ocupa unos 10 ms. En la app instalada, un «Seguinte» aislado dio 304 ms. El umbral bueno de INP es 200.

### Interrupciones

Cerrar Estoxo a los 80, 160 y 280 ms de abrirlo: la hoja da la vuelta desde donde está, sin saltos. Tocar Explorar y Gardados seguidos: gana el último.

## App instalada (red, servidor y Galiciana reales)

| Apertura (5) | Mediana | Rango |
|---|---|---|
| Lanzamiento Android | 73 ms | 62–132 |
| FCP | 116 ms | 104–156 |
| LCP | 156 ms | 148–204 |
| CLS | 0 | 0 |
| Memoria JS | 4,5 MB | 4,5–4,6 |

Volver a la app ya abierta: 35–54 ms. Son aperturas con el proceso de Chrome vivo: no se forzó su cierre para no perder pestañas de la persona responsable, así que falta el arranque totalmente en frío. Service worker activo y sin versión pendiente.

- **Pantallas (17 pasos) y scroll (14 listas):** una sola tarea larga, de 51 ms, en Copia. Memoria entre 3,6 y 10 MB. En scroll, 0–15 fotogramas perdidos de 400–840 y rachas de 2 como mucho. Índices, Fontes y Copia no se desplazan, así que su cifra no cuenta.
- **Red:** búsqueda real 928 ms, Hemeroteca 274 ms, letras de la Hemeroteca hasta 1,5 s.
- **Botones y submenús:** 324 estados entre datos simulados, app instalada y catálogo real. INP mediano de 56–64 ms. Sin desborde horizontal ni campos de menos de 16 px.

## Otros navegadores (comparación corta)

- **Firefox** (3 por escena, 6 escenas): funciona sin errores y anima a 120 Hz. Peor fotograma, 25–39 ms.
- **Brave** (sólo 2 por escena; se da el peor de los dos): igual que Chrome salvo el vuelo de la portada, que perdió 8 fotogramas. Con dos pasadas no es concluyente.

## Hallazgos

**[P1] Pasar página descodifica 11,5 megapíxeles durante el giro.** Emil: trabajo pesado que coincide con el movimiento. Impeccable: imagen mucho mayor que su tamaño en pantalla. Propuesta: tener descodificadas las páginas vecinas antes del giro. Se descartó en la nube, pero con imágenes más pequeñas; hay que repetirlo con el tamaño real. Si no basta, pedir al servidor una copia del ancho de la pantalla y dejar la grande para el zoom. No toca la física del visor. La imagen de prueba debe pasar a 2922 × 3951.

**[P2] Origen `NaN` al ampliar desde el menú.** `Viewer.tsx:59` usa `offsetLeft` y `offsetTop`, que no existen en elementos SVG. Chrome descarta el valor y avisa en la consola. Es de esperar que las marcas se separen de la página mientras dura el movimiento; esto último se deduce del código, no se ha visto.

**[P2] `leerRecomendaciones` baja 160 KB en cada vuelta a Inicio** (3 de 3). El dato ya está guardado en el teléfono. Propuesta: preguntar primero si hay versión nueva.

**[P2] Salto de 0,124 en Resultados** al llegar las obras (el límite bueno es 0,1). Visto una vez, en la app instalada, y no repetido en los demás recorridos. UI UX Pro Max y Emil: reservar el hueco. Hay que reproducirlo antes de tocar nada.

**[P3] La portada de Explorar pesa 2,6 MB** y sólo se ve su parte de arriba.

**[P3] Zonas de toque por debajo de 48 px:** `viewer-covers` (36 de alto), `load-more` (40), `text-button` (43) y casillas de 20 × 20. Las casillas son las primeras que conviene comprobar con el dedo.

**[P3] Fallos pasajeros de Galiciana:** dos 502 en imágenes. La de Explorar cargó minutos después.

El servidor respondió 429 durante el recorrido automático por el ritmo de la prueba. No es un fallo de uso normal.

## Puntuación de Impeccable (sólo lo medido)

| Dimensión | Nota | Motivo |
|---|---|---|
| Rendimiento | 3/4 | Todo fluido salvo pasar página con imágenes reales |
| Adaptación y tacto | 3/4 | Sin desbordes; algunas zonas de toque pequeñas |
| Accesibilidad, temas, integridad | Sin nota | No se auditaron: no hay contraste, lector de pantalla ni detector |

No se da un total sobre 20 porque faltan tres dimensiones.

## Método y límites

- La herramienta se adaptó a CDP directo. El `launchBrowser` de Playwright para Android cierra Chrome a la fuerza y se engancha a todas las pestañas.
- La portada fija 1116719 ya no salía: se usó la primera de «Tal día».
- Entre pasadas se borró el almacenamiento del origen de prueba, no la caché HTTP de Chrome.
- Los toques son sintetizados por DevTools (en Firefox, por adb).
- En la app instalada no se pulsó guardar, borrar, restaurar ni publicar. Guardar una página se probó con datos inventados. No se midió la escritura de una nota o de un recorte de principio a fin.
- Fallaron 14 pulsaciones (varios de «Organizar en cartafoles», «Lectura sen controis» y tres de Axustes). Las listas largas se muestrearon.
- Las trazas son sólo de la pestaña de prueba. Se quitaron los nombres de carpetas.

## Qué se arregló (0.7.54, 21 dic)

- [P1] Pasar página: la página leída por adelantado se descodifica antes del giro (`pageImages.ts`). En la nube, con una imagen de 2922 × 3951: 5 → 3 fotogramas perdidos en el giro (racha 3 → 2). Falta verlo en el Pixel; si no basta, la siguiente opción es una copia al ancho de pantalla desde el servidor.
- [P2] Origen `NaN`: reproducido y corregido (`Viewer.tsx`, `settleZoom`).
- [P2] Recomendaciones: una petición por visita; otra a los 10 min o con Reintentar.
- [P2] Salto de Resultados: no se reproduce en local (búsqueda previa, red lenta, CPU ×4). No se toca.
- [P3] Portada de Explorar: ya no se baja otra vez en cada vuelta. La primera descarga sigue: Galiciana ignora `ancho`.
- [P3] Zonas de toque: «Cargar máis» pasa a 48 px. `explore-part-link`, las casillas de Gardar en y de Resultados y el campo de búsqueda ya recibían el dedo en su fila o etiqueta (el recorrido medía sólo el elemento). `viewer-covers` (36 px) y algunos `text-button` (43 px) superan los 24 px de WCAG 2.2 AA; agrandarlos les quitaría sitio al título del visor, así que se quedan como están.
