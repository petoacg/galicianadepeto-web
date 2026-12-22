# Fluidez de las animaciones · 21 dic 2026 · 0.7.52 → 0.7.53

Encargo (21 dic): recorrer toda la app midiendo en Chromium, sin volver atrás de la 0.7.52, y medir también los tropiezos mientras Galiciana entrega la imagen o el texto. Skills seguidas: `emil:animation-performance`, `emil:interrupt-ui`, `emil:choreograph`, `fixing-motion-performance`, Chrome DevTools (trazas) y `performance` de web-quality.

## Resumen

- **Una vez que algo empieza a moverse, va a 60 fps.** En pestañas, pantallas, vuelo de la portada y hojas no se pierde ningún fotograma con la animación en marcha (CPU ×4 en la nube; también en el Mac).
- **El salto que se notaba era el parón al tocar.** Entre el toque y el primer movimiento la app montaba la pantalla nueva entera sin enseñar nada: 150–220 ms con CPU ×4 en la nube y 100–140 ms en el Mac M1 con CPU ×4. Eso se lee como «a saltos».
- **Arreglado en la 0.7.53:** la pantalla vieja empieza a fundirse en el fotograma del toque, la portada se queda quieta en su sitio mientras se monta el visor y la pantalla nueva llega en la tarea siguiente. A CPU ×4: Inicio → Explorar 206 → 100 ms, Inicio → Axustes 171 → 134 ms, portada → visor 196 → 106 ms hasta el primer movimiento (A/B emparejado, misma sesión).
- **Segundo tirón: el desenfoque de los velos de las hojas** (`backdrop-filter: blur(4px)`). Sin tarjeta gráfica multiplica por 5–10 el coste de dibujar cada fotograma y «Ler texto» pierde 8 fotogramas. En el Mac, con tarjeta gráfica, no cuesta nada. **No se ha tocado**: falta medirlo en el Pixel y decide la persona responsable.
- Pasar página y Galiciana lenta: 2–3 fotogramas perdidos en la nube, ninguno o uno en el Mac. No hay una causa que arreglar fuera de la física del visor (que no se toca).

## Cómo se midió

Herramienta en [herramientas/medir-fluidez](../herramientas/medir-fluidez/README.md). Chromium con teléfono simulado (390 × 844 a 2×, táctil), CPU ×4, red lenta (150 ms, 1,6 Mb/s) y Galiciana y el servidor simulados con `probas/galiciana.mjs` (páginas JPEG de 1600 × 2300). Cada escena: 5 cargas limpias y mediana. Trazas de Chrome (`PipelineReporter`, eventos `Animation` con `compositeFailed`, LoAF), cuadros de rAF, perfiles de CPU, tiras de fotogramas (screencast) y A/B con compilaciones locales.

Tres entornos:

1. **Nube, CPU ×4** (lo más parecido a un móvil medio en CPU; el compositor dibuja por software).
2. **Nube, CPU ×1.**
3. **Mac M1, Chrome 159 con ventana, CPU ×4** (Remote Control; sin tocar `la carpeta local de trabajo`, todo en `/tmp`). Tiene tarjeta gráfica pero es mucho más rápido que un teléfono.

Columnas: **parón** = ms del toque al primer movimiento grande; **perdidos** = fotogramas perdidos con la animación en marcha (racha más larga); **dibujo** = mediana de ms del compositor por fotograma (sobre 16,7 se pierden fotogramas a 60 Hz; sobre 8,3, a 120 Hz); **tarea** = tarea más larga del hilo principal en la ventana.

## Recorrido antes (0.7.52)

| Escena | Nube ×4: parón | perdidos | dibujo | tarea | Nube ×1: parón | Mac ×4: parón | Mac: perdidos |
|---|---|---|---|---|---|---|---|
| Inicio → Explorar (pestaña) | 148 | 0 | 3,8 | 105 | 70 | 100 | 0 |
| Inicio → Axustes | 155 | 0 | 3,6 | 106 | 73 | 107 | 0 |
| Axustes → Inicio (Atrás) | 42 | 0 | 4,5 | 76 | — | 15 | 0 |
| Portada → visor (vuelo) | 221 | 0 | 3,4 | 124 | 99 | 141 | 0 |
| Visor → Inicio (Volver) | 148 | 0 | 3,6 | 75 | — | 82 | 0 |
| Pasar página | 119 | 3 (2) | 2,0 | 103 | 62 | 63 | 0 |
| Abrir Estoxo | 113 | 0 | **10,1** | 64 | 67 | 78 | 0 |
| Abrir menú ⋮ | 118 | 0 | **9,7** | 64 | — | 79 | 0 |
| Cerrar Estoxo (velo) | 38 | 0 | **9,7** | — | — | 19 | 0 |
| Ler texto (sobre Estoxo) | 87 | **8** (2) | **17,8** | 88 | — | 63 | 1 |
| Galiciana lenta (3 páginas, imagen a 1,2 s) | 93 | 5 (3) | 1,3 | 85 | — | 61 | 0 |

Con CPU ×1 no hay tareas largas: del clic al movimiento pasan unos 15 ms (un fotograma); el resto del «parón» es el propio toque (el navegador decide que es un clic).

## Causa de cada tirón

### 1. Parón al tocar en la navegación (pestañas, pantallas, vuelo de la portada)

- **Qué se ve:** el dedo toca y la pantalla se queda congelada 1–2 décimas; luego todo llega de golpe ya a media animación.
- **Causa (traza y perfil):** `withTransition` montaba la pantalla nueva con `flushSync` **antes** de crear ninguna animación. Con CPU ×4 esa tarea dura 45–110 ms (render de React, efectos síncronos del clic, estilo y disposición de la pantalla nueva). Las animaciones van por compositor (opacidad y transformación), así que cuando empiezan no pierden fotogramas: lo que falta es el principio.
- **Arreglo (0.7.53, `App.tsx`, fuente `b7ca407`):** en el mismo clic empieza a fundirse la pantalla vieja (140 ms, hasta 0,25; 0,18 si vuela una portada) y, si hay portada, se pone en su sitio una copia quieta de la imagen; la pantalla nueva se monta en la tarea siguiente al primer fotograma pintado y su llegada parte de la opacidad en la que se quedó la vieja (sin parpadeo). Mientras tanto, `#main` no admite toques, y un toque que llegue a otra parte (por ejemplo, la barra inferior) cancela el paso pendiente: gana el último. Con teclado o «reducir movimiento» se mantiene el comportamiento de antes (cambio inmediato y fundido corto). Duraciones, curvas y desplazamientos de llegada, sin cambios.
- **Además:** «Tal día como hoxe» esperaba a guardar la lectura en IndexedDB antes de abrir el visor (~31 ms con CPU ×4). Ahora abre a la vez (`OnThisDay.tsx`).
- **Prueba nueva:** `probas/fluidez.spec.mjs` (3 casos: el fundido empieza en el toque y la llegada no vuelve a opacidad 1; doble toque no apila pantallas; con movimiento reducido no hay fundido previo). Falla 3/3 en la 0.7.52 y pasa en la 0.7.53.

### 2. Desenfoque de los velos de hojas y diálogos

- **Qué se ve:** en un compositor sin tarjeta gráfica, abrir Estoxo o el menú y, sobre todo, «Ler texto» sobre Estoxo pierden fotogramas.
- **Causa:** `backdrop-filter: blur(4px)` en `.m3-sheet-veil`, `.m3-dialog-scrim` y `.modal-backdrop` (y `blur(6px)` en `.clip-scrim`). Con el velo hay que volver a desenfocar todo lo de detrás en cada fotograma. A/B en la nube (`NOBLUR=1`): dibujo 10,1 → 1,8 ms (Estoxo), 9,7 → 1,8 (menú), 17,8 → 3,3 (Ler texto) y perdidos en Ler texto 8 → 3. En el Mac M1 (tarjeta gráfica) igual con y sin desenfoque.
- **No tocado.** Un Pixel tiene tarjeta gráfica, así que lo más probable es que esté más cerca del Mac que de la nube, pero a 120 Hz el margen por fotograma es la mitad. Es aspecto visual (velo con desenfoque): decide la persona responsable.

### 3. Pasar página

- 2–3 fotogramas perdidos con CPU ×4 en la nube; 0 en el Mac. Coinciden con descodificar la imagen de la página nueva dentro de la animación.
- Probado y **descartado** por A/B: precodificar la imagen con `img.decode()` antes del giro no mejora nada medible. El resto es la física del visor (muelle y capas), que no se toca.

### 4. Mientras Galiciana entrega la imagen o el texto

- Escena `lenta` (tres páginas seguidas con la imagen tardando 1,2 s): lo que se ve es la espera de la imagen, no un tirón de la animación; 3–5 perdidos sueltos en la nube y 0 en el Mac. La tarea más larga (~85 ms con CPU ×4) es pintar la imagen al llegar.
- `Ler texto`: el tirón medido es el del desenfoque del velo (punto 2), no la llegada del texto.

### 5. Visor → Inicio (Volver)

- 148 → 134 ms con CPU ×4 (dentro del margen de ruido); 82 ms en el Mac. El arreglo del punto 1 no lo mejora de forma medible. Causa no aislada del todo: la vuelta pasa por el historial del navegador antes de llegar a `withTransition`. Queda como lo siguiente a mirar si en el teléfono se nota.

### 6. Menores, descartados por A/B

- La onda del toque (`gdp-ripple-layer`) anima la opacidad en el hilo principal y los colores de la barra inferior no van por compositor. Quitar la onda no cambia nada medible.

## Antes y después

Nube, CPU ×4, 5 cargas por escena (0.7.52 publicada frente a 0.7.53 publicada). Parón = ms del toque al primer movimiento.

| Escena | Parón antes | Parón después | Perdidos con la animación en marcha | Tarea más larga (ms) | Dibujo (ms) |
|---|---|---|---|---|---|
| Inicio → Explorar | 148 | **85** | 0 → 0 | 105 → 60 | 3,8 → 2,9 |
| Inicio → Axustes | 155 | **92** | 0 → 0 | 106 → 55 | 3,6 → 3,0 |
| Axustes → Inicio (Atrás) | 42 | 35 | 0 → 0 | 76 → 53 | 4,5 → 3,9 |
| Portada → visor (vuelo) | 221 | **98** | 0 → 1 | 124 → 96 | 3,4 → 3,3 |
| Visor → Inicio (Volver) | 148 | 134 | 0 → 0 | 75 → 54 | 3,6 → 2,7 |
| Pasar página | 119 | 81 | 3 → 3 | 103 → 56 | 2,0 → 1,3 |
| Abrir Estoxo | 113 | 109 | 0 → 0 | 64 → 58 | 10,1 → 8,7 |
| Abrir menú ⋮ | 118 | 109 | 0 → 0 | 64 → 63 | 9,7 → 9,5 |
| Cerrar Estoxo | 38 | 38 | 0 → 0 | — | 9,7 → 8,2 |
| Ler texto | 87 | 86 | 8 → 5 | 88 → 73 | 17,8 → 15,4 |
| Galiciana lenta | 93 | 75 | 5 → 3 | 85 → 52 | 1,3 → 1,0 |

El contador de fotogramas perdidos no ve el parón: mientras la pantalla no cambia, Chrome no cuenta fotogramas perdidos (la «racha quieta» que añade la herramienta sale igual antes y después: 8 → 7 en Explorar, 1 → 2 en Axustes y vuelo). El parón sólo se ve en el tiempo hasta el primer movimiento y en las tiras de fotogramas.

A/B emparejado (compilaciones locales, misma sesión y máquina, N = 5), que es la comparación más fiable: Inicio → Explorar **206 → 100 ms**, Inicio → Axustes **171 → 134 ms** (tarea más larga 110 → 51 ms), portada → visor **196 → 106 ms**, Volver sin cambio. Tiras de fotogramas: antes, la pantalla se queda quieta hasta que aparece la nueva a media animación; después, la vieja empieza a apagarse en el primer fotograma y la nueva llega unos 25 ms más tarde que antes.

Las escenas que no se han tocado (pasar página, Estoxo, menú, lenta) varían entre tandas hasta un 30 % (pasar página 119 → 81): son ruido de la máquina, no mejoras.

Con CPU ×1 (nube) el parón medido no cambia (Explorar 69 → 76, Axustes 65 → 72, vuelo 79 → 81 ms): a esa velocidad el montaje ya cabía en un fotograma y la mayor parte del número es el propio toque.

## Publicación

- 0.7.53: fuente `b7ca407`, compilación `df22dc3`; Publicar y pages build and deployment correctos. Respaldo previo: 0.7.52 = `8156014` (crear desde el Mac `respaldo/0.7.52-8156014`).
- tsc (`--noUnused…`) bien; `npm test` 104/104; batería `probas/` con la red del navegador cortada: 282/295 con el cambio frente a 283/295 en la 0.7.52 con el mismo método. Los 11 fallos comunes ya fallaban antes (`capas:333`, `critique-fixes:498`, `mesa-claridade:72`, `pasarela-imaxe:12`, `polido:14`, `publicada:53`, `:280` ×2, `:540`, `:696`, `textos:16`). `referencias-e-regreso:40` falla en paralelo y pasa 3/3 sola. Contra la 0.7.53 compilada: `fluidez` y `referencias-e-regreso` 14/14.

## Límites

- La nube no tiene tarjeta gráfica: exagera el coste del desenfoque y de pintar imágenes.
- El Mac M1 con CPU ×4 no es un teléfono: la CPU limitada imita un móvil medio, la tarjeta gráfica no.
- **Nada de esto sustituye al Pixel.** Para medirlo: Pixel por USB con depuración activada, `chrome://inspect` en el Chrome del Mac y una grabación de Rendimiento abriendo Estoxo y «Ler texto».
- Galiciana y el servidor simulados: los tiempos de red reales no entran en las cifras.

## Pendiente de la persona responsable

- **Desenfoque de los velos:** medir en el Pixel antes de decidir (recomendado), quitarlo sólo en pantallas táctiles, o dejarlo como está.
- Probar la 0.7.53 en el teléfono.
