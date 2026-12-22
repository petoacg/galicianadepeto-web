---
target: PWA Galiciana de Peto completa · 0.6.169
p3_count: 2
url: "https://petoacg.github.io/galicianadepeto-web/"
pr: 
title: "Galiciana de Peto"
total_score: 31
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
p2_count: 8
heuristics: [{"n":1,"score":3},{"n":2,"score":3},{"n":3,"score":3},{"n":4,"score":3},{"n":5,"score":3},{"n":6,"score":3},{"n":7,"score":4},{"n":8,"score":3},{"n":9,"score":3},{"n":10,"score":3}]
target_identity: "file:galicianadepeto-web/pwa/src"
timestamp: 2026-12-18T05-30-00Z
slug: pwa-src
---
Method: dual-agent (A: /root/experiencia · B: /root/comprobacion)

# Crítica global de Galiciana de Peto 0.6.169

**7,75/10 · 31/40 · Buena.** Evaluación de la PWA móvil del 18 de diciembre de 2026.

Su mejor recorrido es el que justifica llevar una hemeroteca en el bolsillo. Encuentras una frase, abres la página donde aparece, dejas una nota y puedes volver a ella. Los dos problemas más importantes surgen al trabajar con material propio, cuando una cita larga se recorta al pegarla o cuando una comparación de copias identifica mal la página anotada.

## Qué funciona especialmente bien

- **La app tiene carácter propio.** Una portada de prensa invita a entrar desde Inicio. En Explorar, la cronología te dice cuántos números hay. En el visor manda el documento original, con las coincidencias OCR señaladas sobre el papel. Estas tres pantallas ofrecen entradas distintas al mismo archivo.
- **Conserva el hilo de la investigación.** En la web publicada, «ferrocarril» llevó desde un fragmento de texto hasta la página 19 de un programa de fiestas de Mondoñedo de 1956. En las pruebas de navegación se pudo volver de la copia a la ficha y al listado conservando la posición. La selección por lotes y el recorte mediante controles también benefician a quien trabaja con muchos documentos.
- **Guardar tiene un cierre claro.** «Nota gardada» confirma el resultado y «Organizar» permite llevarlo a un cartafol en ese momento. Se comprobó que la nota podía abrirse de nuevo y que deshacer una retirada recuperaba la página original con su nota y su carpeta.

## De dónde sale la nota

| H | Criterio | Puntos sobre 4 | Qué le daría el siguiente punto |
|---|---|---:|---|
| 1 | Estado visible del sistema | 3 | Confirmar la copia de texto y el guardado de búsquedas donde se pulsan, F6 y F10 |
| 2 | Correspondencia con el mundo real | 3 | Nombrar la página correcta y describir correctamente una consulta por fechas, F2 y F5 |
| 3 | Control y libertad | 3 | Poder comparar antes de sustituir y volver al año elegido, F3 y F9 |
| 4 | Consistencia | 3 | Usar la misma identificación del folio en la cápsula, la pestaña y el nombre accesible, F4 |
| 5 | Prevención de errores | 3 | Proteger la cita pegada y explicar el intervalo inválido junto al campo, F1 y F7 |
| 6 | Reconocimiento sin memorizar | 3 | Identificar las versiones de una nota y hacer localizable la búsqueda ampliada, F2 y F8 |
| 7 | Flexibilidad y eficiencia | **4** | Selección múltiple, historial, retornos y alternativas a los gestos |
| 8 | Diseño estético y minimalista | 3 | Eliminar dos enlaces al mismo original en el menú PDF, F11 |
| 9 | Recuperación de errores | 3 | Ofrecer una salida pertinente ante fechas inválidas o un período sin resultados, F5 y F7 |
| 10 | Ayuda y documentación | 3 | Hacer que la ayuda OCR indique el paso que realmente aparece en pantalla, F8 |

## Prioridades

1. **F1 · P1. Proteger las citas largas.** Al pegar 3.999 caracteres seguidos de «ESTA É A CITA», sólo entró la «E» final. El aviso llegó después del recorte y «Gardar» seguía disponible. Conservaría el borrador completo, indicaría cuánto sobra y dejaría guardar cuando vuelva al límite. Es el primer arreglo que haría. `$impeccable harden`.
2. **F2 · P1. Identificar con precisión las notas al combinar copias.** Al comparar dos redacciones de una nota de la página 2 de un PDF, una comparación decía sólo «Nota de referencia» y otra situaba el contenido en la página 1. La combinación conservó las dos versiones. Antes de decidir, la persona necesita ver obra, página interna y texto de cada versión. `$impeccable clarify`.
3. **F4 · P2. Unificar cómo se cita una página.** En una imagen que correspondía al folio impreso 1, la cápsula decía «Páx. 1 · 3/6», mientras que la pestaña y la descripción accesible llamaban a esa misma página «3». Usaría «Páxina impresa 1, imaxe 3 de 6» allí donde se necesita la descripción completa. `$impeccable clarify`.
4. **F5 · P2. Responder a la búsqueda que realmente se hizo.** Una consulta sólo por año devolvió «Nada con «»» y sugirió cambiar la ortografía. Aquí ayuda decir qué período se consultó y ofrecer ampliarlo. `$impeccable clarify`.

## Los 12 hallazgos

| ID | P | H | Lugar | Problema | Cambio recomendado |
|---|---|---|---|---|---|
| F1 | P1 | 5 | Editor de notas | Recorta al pegar más de 4.000 caracteres | Conservar el borrador completo y señalar el exceso |
| F2 | P1 | 2,6 | Comparación de notas PDF | Omite o confunde su página | Mostrar obra, página interna y ambas redacciones |
| F3 | P2 | 3 | Copias en modo «Substituír» | Se puede pulsar «Revisar diferenzas» sin que aparezca la comparación | Mostrar las diferencias en modo de lectura |
| F4 | P2 | 4 | Visor | Identifica de tres maneras el mismo folio | Distinguir página impresa y posición de la imagen en todos los nombres |
| F5 | P2 | 2,9 | Búsqueda sin resultados | Una consulta vacía de texto y con fecha recibe un consejo de ortografía | Resumir los filtros usados y ofrecer ampliar el período |
| F6 | P2 | 1 | Copia de texto de la versión conservada | Falta confirmación y alternativa al fallo del portapapeles | Confirmar la copia y permitir seleccionar el texto |
| F7 | P2 | 5,9 | Búsqueda por años | El aviso de intervalo inválido aparece después de ocho temas y carece de asociación accesible con el campo | Situarlo junto al año final y vincularlo al campo |
| F8 | P2 | 6,10 | Ayuda OCR y resultados | La acción que promete la ayuda se oculta bajo el recuento de obras y páginas | Indicar cómo desplegarla en la ayuda y en el control |
| F9 | P2 | 3 | Cronología | El código vuelve al año inicial al montar de nuevo la vista | Conservar el año al volver desde un día y verificarlo con una prueba de Atrás |
| F10 | P2 | 1 | Guardar búsqueda | La confirmación aparece unos 600 px más abajo que el botón en el móvil probado | Confirmar en el propio botón y anunciar el resultado al lector de pantalla |
| F11 | P3 | 8 | Menú del PDF | Dos enlaces al mismo destino | Mantener una única acción para el PDF original |
| F12 | P3 | 4 | Copias | «1 páxinas» y «1 Notas» donde Gardados ya usa el singular | Reutilizar la pluralización de Gardados |

Cero bloqueos P0, dos problemas mayores P1, ocho P2 y dos de pulido P3. F9 procede de la lectura del código. En F6 se inspeccionaron el control y su implementación, sin simular una denegación del portapapeles.

## Cómo se siente al usarla

Para quien llega por curiosidad, pasar de una portada histórica a la frase exacta en el original es el mejor momento. Para quien aprende a buscar, el tropiezo es que la ayuda nombra una acción y la pantalla muestra un recuento que hay que saber desplegar. Para quien investiga y cita, la duda más seria llega al comparar dos anotaciones sin poder fiarse de la página indicada. Quien se guía por un lector de pantalla también recibe una referencia distinta de la que se ve en la cápsula. Esto último se comprobó en los nombres accesibles.

La carga de decisiones se concentra en dos lugares. La búsqueda avanzada ofrece ocho temas entre el intervalo de años y su aviso de error. Al revisar una copia siguen presentes «Gardar o ZIP» y «Abrir unha copia» mientras se decide si combinar o sustituir. El flujo principal de buscar, leer y guardar mantiene una secuencia clara. Conservaría la disposición de las tres pestañas y concentraría el trabajo en esos momentos concretos.

## Comprobación independiente

El detector de código devolvió cero avisos sobre `pwa/src`. En Chromium móvil a 390 × 844 se ejecutó también sobre Resultados, Gardados, Visor, Axustes y Explorar. Sus dos avisos aparecieron en Explorar. El supuesto contraste de 2,4:1 de las décadas era un falso positivo. Había medido el color de las barras y las fechas se dibujan debajo, con 9,81:1 sobre su fondo real. El otro aviso señalaba un salto tipográfico de 1,22 frente al umbral orientativo de 1,25. Los títulos también se distinguen por peso y la revisión visual no encontró una dificultad que justificara agrandarlos.

La revisión abarcó Inicio, Historial, búsqueda avanzada, catálogo, cronología, visor de imagen y PDF, Gardados, notas, copias, Axustes y guía de instalación. Se combinaron una consulta en producción, recorridos con datos controlados y siete pruebas de integración que pasaron. La valoración corresponde al uso móvil emulado. Las pruebas físicas en Pixel, iPhone y lector de pantalla quedan fuera de esta nota.

## Desde la crítica anterior

La última crítica global anterior corresponde a la 0.6.158 y figura cerrada. Esta revisión puntúa la 0.6.169 de manera independiente.
