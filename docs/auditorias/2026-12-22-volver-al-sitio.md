# Volver al mismo sitio y portadas que laten (22 dic 2026)

Encargo: la lista de Gardados saltaba al volver del visor, y las portadas seguían con la animación de carga después de llegar. Se partió de dos vídeos de un teléfono, revisados por fotogramas, y se midió en Chromium emulando un móvil.

## Salto al volver

**Causa.** Las filas fuera de pantalla llevan `content-visibility` y una altura estimada (150 px) hasta que se dibujan. Al volver, la lista se construye de nuevo y los mismos píxeles corresponden a otra fila. Además, tres mecanismos colocaban la página cada uno por su cuenta: la posición en píxeles, un ancla guardada en Gardados y los datos que llegaban tarde.

**Dónde pasaba.**

| Pantalla | Antes | Ahora |
|---|---|---|
| Gardados y carpetas | 11 de 12 recorridos saltaban | En su sitio desde el primer fotograma |
| Inicio | 208 px en los primeros fotogramas | Igual |
| Historial | 73 px | Igual |
| Explorar | 68 px | Igual |
| Cronología de Gardados | Se cerraba la década abierta | Se conserva |
| Día de la hemeroteca | Los datos llegaban después de colocar la página | Se conservan durante la visita |
| Resultados y hoja «Gardar en» | Sin salto | Sin cambios |

**Arreglo.** `pwa/src/place.ts` recuerda qué filas se veían (atributo `data-place`) y a qué altura, y vuelve a esa fila. Mantiene el sitio 2,5 s como máximo mientras se asientan las alturas; un toque, la rueda o una tecla lo sueltan al instante. Las pantallas se dibujan con lo último que se vio en la visita. El formato de los datos guardados no cambia.

## Portadas que no paraban de latir

**Causa.** Desde la 0.7.53, una imagen que ya estaba en el teléfono avisaba de su llegada antes de que un efecto de montaje borrase ese aviso. Se quedaban latiendo 12 de 12 portadas entre la 0.7.53 y la 0.7.58, y ninguna en la 0.7.52.

**Arreglo.** `Thumbnail` guarda la llegada junto a la dirección de la imagen. La animación sigue igual mientras la portada viene, también al volver del visor si aún no ha llegado, y para cuando llega.

## Criterio de las herramientas de diseño

| Herramienta | Qué aporta aquí |
|---|---|
| Emil (`fix-layout-shift`) | Arreglar la causa y tener la lista lista en el primer fotograma. No taparlo con un fundido |
| UI UX Pro Max | Conservar estado y posición al volver; el contenido no se mueve sin que la persona lo pida |
| Impeccable | Mantener `content-visibility` por rendimiento y conservar la identidad del movimiento |

## Movimiento conservado

Se compararon con la 0.7.60 las animaciones de cada recorrido: transición de pantalla, vuelo de la portada, barra inferior, esqueletos y entradas escalonadas. La comparación descubrió que un primer arreglo quitaba la entrada escalonada de Gardados al llegar desde Inicio. Se recuperó y quedó con prueba.

## Pruebas y límites

- `probas/volta-ao-sitio.spec.mjs` (12) y `probas/portadas-quietas.spec.mjs` (2). Sobre la versión anterior fallan 9 de las 10 pruebas de recorrido que se ejecutaron contra ella, y la de las portadas.
- Batería completa 319/319 y unitarias 113/113 antes de publicar.
- Sobre la compilación publicada, el JavaScript de la primera carga pasaba el tope por 0,6 KB (806,6 KB; el total crece unos 1 KB). El tope sube de 806 a 807 KB. Una prueba nueva medía a veces antes de que la lista estuviera montada; ahora espera por ella.
- De paso: en «Copia dos teus datos» el foco podía perderse al terminar de guardar el ZIP (1 de 12 veces en la 0.7.60). Corregido, 45 de 45.
- Todo se midió emulando un móvil con datos simulados. Falta verlo en un teléfono real.
