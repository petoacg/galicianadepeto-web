---
target: PWA Galiciana de Peto completa · 0.6.170
p3_count: 2
url: "https://petoacg.github.io/galicianadepeto-web/"
pr: 
title: "Galiciana de Peto"
total_score: 31
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 3
heuristics: [{"n":1,"score":3},{"n":2,"score":3},{"n":3,"score":4},{"n":4,"score":4},{"n":5,"score":4},{"n":6,"score":2},{"n":7,"score":3},{"n":8,"score":2},{"n":9,"score":3},{"n":10,"score":3}]
target_identity: "file:galicianadepeto-web/pwa/src"
timestamp: 2026-12-18T05-58-32Z
slug: pwa-src
---
Method: dual-agent (A: /root/critica_diseno · B: /root/critica_detector)

# Crítica global de la PWA 0.6.170

**31/40 · 7,75/10 · Buena.** La nota global se mantiene respecto a la 0.6.169. Esta revisión encontró cinco oportunidades de mejora, frente a los doce hallazgos de la anterior. Son evaluaciones independientes; la cifra igual no implica que persistan los problemas corregidos.

## Design Health Score

| H | Criterio | Puntos / 4 | Para subir el siguiente punto |
|---|---|---:|---|
| 1 | Estado visible del sistema | 3 | F1, F3 |
| 2 | Correspondencia con el mundo real | 3 | F5 |
| 3 | Control y libertad | 4 | Atrás, cierre y cancelación mantienen recorridos claros |
| 4 | Consistencia | 4 | Navegación, búsqueda e iconografía mantienen un criterio reconocible |
| 5 | Prevención de errores | 4 | Vínculo entre nota y página y protecciones de guardado |
| 6 | Reconocimiento | 2 | F2, F4 |
| 7 | Flexibilidad y eficiencia | 3 | F4 |
| 8 | Diseño minimalista | 2 | F2, F3 |
| 9 | Recuperación | 3 | F1 |
| 10 | Ayuda | 3 | F5 |
| **Total** | | **31/40** | **Buena** |

## Veredicto de especificidad

Galiciana tiene una identidad reconocible: gallego, vieira, recortes de prensa, referencias bibliográficas y «Nota de referencia» forman parte del recorrido. La composición responde a un archivo histórico móvil. El visor da protagonismo real al documento. El detector sobre `pwa/src` devolvió cero avisos. En el navegador público la API sólo permitió lectura, por lo que no hubo una superposición visual fiable. El intento alternativo de analizar URL falló al iniciar Chromium.

## Qué funciona

- Inicio deja buscar enseguida y mantiene tres destinos claros en la navegación inferior.
- El visor centra el facsímil y agrupa las acciones en una hoja.
- El editor explica que la nota se guarda en el dispositivo y se vincula a la página.

## Prioridades

1. **F1 · P2. Buscar queda desactivado sin explicación visible.** Al abrir Filtros durante una consulta pendiente, «Buscar» permanece desactivado aunque allí ya no se indica la actividad. Permitir sustituir la consulta o explicar su estado junto al botón. `$impeccable harden`.
2. **F2 · P2. Los ocho temas dominan los filtros.** Ocupan dos filas antes de «Publicación, autor e lugar» y «Período de publicación». Agruparlos en un bloque optativo con resumen de la elección, manteniendo acceso a los ocho. `$impeccable quieter`.
3. **F3 · P2. La espera del número aleatorio desplaza Hemeroteca.** «Escollendo un número da Hemeroteca…» ocupó unos 230 px vacíos y empujó la entrada estable bajo el primer pliegue. Reducir el estado de carga a una banda con el contexto «Un número ao chou», o situar Hemeroteca primero durante la espera. `$impeccable layout`.

## Personas, carga y recorrido emocional

Los ocho temas son el único momento observado con más de cuatro opciones visibles a la vez. Inicio despierta curiosidad con documentos auténticos; la espera grande de Explorar interrumpe ese ritmo. Para quien investiga por fecha o publicación, los temas preceden a los filtros que necesita. Para quien recorre recomendaciones, falta una indicación de posición. El visor y el guardado de notas recuperan la sensación de control. Una persona primeriza puede interpretar el «día con máis números» sin saber cómo se eligió. Un lector de pantalla recibe etiquetas para los controles principales, pero el carrusel carece de posición.

## Observaciones menores y preguntas de diseño

F4 propone un contador discreto de posición del carrusel. F5 pide explicar el criterio «día con máis números». La pregunta de diseño es si Explorar debe abrir por una sorpresa visual grande o facilitar antes las entradas estables al archivo. La respuesta debe valorarse en la PWA móvil real.

## Todos los hallazgos

| ID | P | H | Dónde | Problema | Corrección propuesta |
|---|---|---|---|---|---|
| F1 | P2 | 1,9 | Buscar con filtros | Botón desactivado sin estado visible durante una consulta pendiente | Indicar actividad y motivo o permitir sustituir la solicitud |
| F2 | P2 | 6,8 | Filtros | Ocho temas simultáneos antes de publicación y período | Agruparlos como opción secundaria accesible |
| F3 | P2 | 1,8 | Explorar | Espera vacía dominante del número aleatorio | Mostrar primero Hemeroteca o compactar la espera |
| F4 | P3 | 6,7 | Recomendaciones de Inicio | No se indica «1 de 8» junto al carrusel | Añadir un contador discreto sin cambiar el deslizamiento |
| F5 | P3 | 2,10 | Cronología de Explorar | «Día con máis números» no explica el criterio de selección | Dar una frase breve junto a la acción |

Cinco hallazgos, tres P2 y dos P3. La crítica de diseño recorrió Inicio, Explorar, Hemeroteca, Gardados vacío, búsqueda y filtros, una recomendación, el visor, sus acciones y el editor a 390 × 844. La búsqueda y el índice dependían de la red y no terminaron durante la observación. No se evaluaron listas de resultados cargadas ni Gardados con datos. No hubo una nueva prueba física en el Pixel.
