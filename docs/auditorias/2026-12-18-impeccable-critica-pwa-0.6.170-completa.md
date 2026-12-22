---
target: PWA Galiciana de Peto completa · 0.6.170 · nueva revisión con estados cargados
p3_count: 1
url: "https://petoacg.github.io/galicianadepeto-web/"
pr: 
title: "Galiciana de Peto"
total_score: 34
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
p2_count: 4
heuristics: [{"n":1,"score":3},{"n":2,"score":4},{"n":3,"score":4},{"n":4,"score":4},{"n":5,"score":4},{"n":6,"score":3},{"n":7,"score":3},{"n":8,"score":2},{"n":9,"score":4},{"n":10,"score":3}]
target_identity: "file:galicianadepeto-web/pwa/src"
timestamp: 2026-12-18T06-11-25Z
slug: pwa-src
---
Method: dual-agent (A: /root/revision_diseno_completa · B: /root/revision_detector_completa)

# Nueva crítica global de la PWA 0.6.170

**34/40 · 8,5/10 · Buena.** Sube 3 puntos frente a la revisión anterior de 31/40. La evaluación de diseño se hizo sin leer la nota anterior ni el detector. Incluyó Resultados cargados, Gardados con página, carpeta y nota, PDF, búsqueda vacía y error de conexión con salida de recuperación.

## Design Health Score

| H | Criterio | Puntos / 4 | Para el siguiente punto |
|---|---|---:|---|
| 1 | Estado visible del sistema | 3 | F2 |
| 2 | Correspondencia con el mundo real | 4 | Términos y referencias adecuados |
| 3 | Control y libertad | 4 | Retorno, cancelación y organización claros |
| 4 | Consistencia | 4 | Lenguaje y controles coherentes |
| 5 | Prevención de errores | 4 | Guardado, nota y recuperación observados |
| 6 | Reconocimiento | 3 | F1, F4 |
| 7 | Flexibilidad y eficiencia | 3 | F4 |
| 8 | Diseño minimalista | 2 | F1–F5 |
| 9 | Recuperación | 4 | Error de red con salida clara |
| 10 | Ayuda | 3 | F4 |
| **Total** | | **34/40** | **Buena** |

## Especificidad, detector e impresión general

La app se siente hecha para consultar un archivo gallego desde el móvil. Páginas originales, OCR resaltado, vieira, cronología y nota unida a su página le dan una identidad precisa. En el recorrido probado, una coincidencia llevó al folio, después a la nota y a su carpeta. Al fallar una búsqueda por conexión, la pantalla explicó qué pasaba con los datos guardados y ofreció «Reintentar» y «Abrir Gardados».

El detector sobre `pwa/src` devolvió cero avisos. Esta vez `detect.js` se ejecutó realmente en cinco vistas de Chromium móvil a 390 × 844. Resultados cargados, Gardados poblado, Visor y Axustes quedaron sin avisos. Explorar mostró un aviso de jerarquía tipográfica por un paso 1,22 frente al umbral orientativo de 1,25. La revisión visual vio títulos diferenciados por peso y posición. El aviso es de baja confianza y no justifica agrandarlos por sí solo. La superposición se comprobó en la sesión headless cerrada, sin pestaña humana abierta.

## Qué funciona

- Identidad de archivo gallego en el contenido y los controles.
- Continuidad entre resultado, folio, nota y carpeta.
- Recuperación honesta del error de conexión, con acciones concretas.

## Prioridades

1. **F1 · P2 · Gardados.** Una fila muestra título, folio, iconos, tres líneas de nota, cita OCR y consulta de origen; puede ocupar unos 230 px a 390 px de ancho. Dejar visibles título, folio, miniatura y una nota breve, con cita y consulta al desplegar detalles. `$impeccable quieter`.
2. **F2 · P2 · Resultados.** «1 obra · 2 páxinas · Opcións» va seguido de «2 páxinas · 2 extractos» en la obra. Separar el botón de opciones del estado general y reservar en la obra información nueva. `$impeccable distill`.
3. **F3 · P2 · Filtros.** Ocho temas orientativos se presentan a la vez junto al ámbito, expansores y ayuda. Mostrar inicialmente tres o cuatro y «Ver todos os temas», conservando visible el tema seleccionado. `$impeccable quieter`.
4. **F4 · P2 · Menú del visor.** Nueve acciones y destinos forman una hoja larga. Agrupar por intención, con acceso inmediato a Nota, Cartafol y el control rápido de ampliación. `$impeccable layout`.
5. **F5 · P3 · Explorar.** Número al azar, cronología, colecciones e índices encadenan varias invitaciones. Resumir cada vía en una línea y hacer más compacta la vista previa de colecciones e índices. `$impeccable clarify`.

## Personas, carga y recorrido emocional

La carga cognitiva es moderada. Los puntos más exigentes son los ocho temas, los nueve destinos del visor y la fila extensa de Gardados. La búsqueda principal y la revelación progresiva de filtros de publicación y período funcionan bien. Una persona primeriza encuentra el resultado y entiende el OCR, pero debe leer demasiadas opciones en Filtros y el visor. Alguien que usa el móvil con interrupciones puede guardar la nota fácilmente; al volver a Gardados necesita separar nota, cita y consulta. Quien investiga habitualmente tiene Historial, orden y selección, pero tarda en localizar una acción concreta en la hoja. No se validó TalkBack físicamente.

El momento más satisfactorio es pasar del hallazgo OCR a la página y guardarlo con su nota. La espera de fuentes externas sigue siendo el momento más débil, aunque el error probado da una salida clara. Preguntas de diseño: ¿qué consulta más la persona responsable en Gardados, cita OCR o consulta de origen? ¿Cuáles son las tres acciones del visor que necesita a mano?

## Todos los hallazgos

| ID | P | H | Dónde | Problema observado | Cambio propuesto |
|---|---|---|---|---|---|
| F1 | P2 | 6,8 | Gardados, fila de página | Nota, cita y consulta compiten con la acción de abrir | Nota breve y detalles desplegables |
| F2 | P2 | 1,8 | Resultados | Se repiten los recuentos general y de obra | Separar opciones y eliminar información duplicada |
| F3 | P2 | 8 | Buscar con filtros | Ocho temas simultáneos | Mostrar algunos y permitir desplegar el resto |
| F4 | P2 | 6,7,8,10 | Visor, menú ⋮ | Nueve destinos en una hoja | Agrupar por tarea y mantener las acciones principales accesibles |
| F5 | P3 | 8 | Explorar | Varias vías acumulan contenido vertical | Resumir y compactar las entradas secundarias |

La compilación local usó datos simulados para cubrir los recorridos. Las miniaturas o imágenes abortadas por el simulador no se atribuyen al producto. No se repitió la prueba física en el Pixel ni se validó TalkBack. Cero P0, cero P1, cuatro P2 y un P3.

## Desde la crítica anterior

La instantánea anterior de 0.6.170 puntuó 31/40 y permanece registrada. Su F1, «Buscar» desactivado durante una consulta pendiente, no se reprodujo en este recorrido concreto: sin volver a comprobar. Su F2, ocho temas dominantes, sigue abierto y coincide con el nuevo F3. Su F3, espera grande en la primera pieza de Explorar, sigue presente en el código y se relaciona con el nuevo F5, aunque esta revisión valoró la composición de Explorar con el contenido cargado. Su F4, falta de contador del carrusel, quedó sin volver a comprobar. Su F5, explicación del día con más números, sigue sin una frase adicional en el código; esta evaluación no lo consideró prioritario. La puntuación nueva no se ajustó con esos hallazgos históricos.
