# Crítica de Impeccable · PWA publicada 0.7.74 (22 dic 2026)

⚠️ Evaluación en un solo contexto: Impeccable pide dos evaluaciones independientes con subagentes y la regla del proyecto no los usa sin encargo expreso. Es el mismo método de la crítica de la 0.7.62, así que las dos notas se pueden comparar.

**Nota: 32/40, buena.** Cuatro puntos más que la 0.7.62 (28/40). No hay fallos P0 ni P1. Quedan 2 hallazgos P2 y 11 P3.

## Puntuación

| # | Heurística | 0.7.62 | 0.7.74 | Por qué | Qué la sube |
|---|---|---|---|---|---|
| 1 | Estado del sistema | 3 | 3 | «20 de 6.578 obras» ya dice cuántas hay; una colección lenta espera en silencio | H1 |
| 2 | Lenguaje del mundo real | 3 | 3 | Portadas propias y fichas en gallego; queda algún campo en español y jerga técnica | H3, H4 |
| 3 | Control y libertad | 3 | **4** | Borrar una sola búsqueda o lectura, «Desfacer» y Atrás en su sitio | |
| 4 | Coherencia | 2 | **3** | Un solo error, una sola flecha y una sola fecha; quedan detalles sueltos | H5, H6, H7 |
| 5 | Prevención de errores | 3 | **4** | El son y el vídeo se abren en su ficha y la obra restringida lo avisa arriba | |
| 6 | Reconocer antes que recordar | 3 | 3 | Los números llevan portada; la ficha esconde autor y fecha | H8 |
| 7 | Eficiencia | 3 | 3 | El índice de la Hemeroteca sigue solo; llegar a la «T» exige arrastrar el abecedario | H9 |
| 8 | Estética y sencillez | 3 | 3 | Márgenes, papel y filas ya son uno; sobran repeticiones | H10, H11, H12 |
| 9 | Recuperarse de errores | 2 | **3** | Bloque único con salida; cuatro mensajes siguen culpando a la conexión | H2 |
| 10 | Ayuda | 3 | 3 | «Como buscar» sigue siendo excelente; la ayuda de Axustes habla de teclado en el móvil | H13 |
| | **Total** | **28** | **32** | | |

## Qué ha mejorado desde la 0.7.62

- **Explorar ya está al nivel del resto.** Era lo peor de la crítica anterior. Cada colección enseña una obra suya, el son se escucha en la ficha con sus pistas y la portada aparece también en la ficha.
- **Un solo criterio.** Mismo bloque de error, misma flecha para desplegar, misma forma de escribir la fecha y mismos márgenes.
- **Hemeroteca reconocible.** Cada número lleva su portada, su mes y su fecha escrita.
- **Más control.** El historial se puede borrar fila a fila.

De los 21 hallazgos anteriores:

| Estado | Cuáles |
|---|---|
| Arreglados y vistos en esta revisión | F1, F3, F5 a F12, F14, F15, F19, F20 y F21 |
| Arreglados a medias | F2 (ver H2) y F4 (ver H3) |
| Arreglados según el estado publicado, sin volver a verlos aquí | F13, F18 y el vuelo de la portada de F16 (la portada en la ficha sí se vio) |
| No se hace, por decisión | F17: duraciones en el código, nada visible |

## ¿Parece hecha para esto?

Sí. La vieira, «hai 80 anos», las Recomendacións, la Mesa de traballo y los recortes girados no servirían para otra app. Coleccións, que antes parecía genérica, ya tiene carácter.

El detector de Impeccable da 0 hallazgos en `pwa/src`. En cinco pantallas a 390 × 844 dio dos avisos que no se cuentan como fallos:

- **Explorar:** los títulos se separan poco del texto en tamaño. La tipografía está decidida y el peso ya los distingue.
- **Axustes:** «texto invisible». Es un falso positivo: son los apartados plegados y los nombres de los iconos.

## Lo que mejor funciona

1. **Del hallazgo a la página.** Frase marcada en Resultados y la palabra localizada dentro del documento real.
2. **La ficha del son.** Portada, dos pistas con su nombre, barra y duración. Cuando la imagen es prestada, lo dice.
3. **La sinceridad de los textos.** «Os teus gardados aínda non están en ningunha copia» o «Galiciana non ofrece a copia dixital desta obra» explican qué pasa sin alarmar.

## Hallazgos

P2 molesta y P3 es pulido.

| ID | P | Heur. | Dónde | Qué pasa | Arreglo |
|---|---|---|---|---|---|
| H1 | P2 | 1 | Colección, al cargar | «Libros e monografías» tardó 10,6 s con Galiciana real y sólo enseñó dos huecos. Las demás listas avisan a los 3 s con «Galiciana está tardando máis do habitual…» (`Catalogue.tsx`, `gridLoading`) | El mismo aviso a los 3 s y huecos hasta llenar la pantalla |
| H2 | P2 | 9 | Son y vídeo, «Revisar cita», Recortar y «Comprobar» versión | Dicen «Comproba a conexión» aunque haya red. En la prueba falló Galiciana con el teléfono conectado (`Media.tsx`, `Quote.tsx`, `Viewer.tsx`, `About.tsx`) | La regla que ya usa el visor: nombrar la conexión sólo cuando falta |
| H3 | P3 | 2 | Ficha, en gallego | «Otros temas relacionados» sale en español; falta en la lista de nombres de campo (`Catalogue.tsx`, `fields`) | Añadir «Outros temas relacionados» |
| H4 | P3 | 2 | Ficha y «Fontes e formatos» | «In Copyright (InC)», OAI y SPARQL no significan nada para quien lee prensa antigua | «Con dereitos de autor» junto al término original; dejar las siglas al final |
| H5 | P3 | 4 | Índices y Cronoloxía | El mismo selector de dos opciones es una píldora de 48 px en Índices y un rectángulo de radio 8 y 46 px en Cronoloxía | Una sola forma |
| H6 | P3 | 4 | Enlaces que salen de la app | Tres formas: subrayado con icono (ficha), icono a la derecha (Axustes) y «· navegador» escrito sin icono (Fontes) | Icono de salida en todos |
| H7 | P3 | 4 | Hemeroteca | El abecedario se corta en el margen (370 de 390 px); las tres filas deslizables de Inicio llegan al borde | Llevarlo al borde de la pantalla |
| H8 | P3 | 6 | Ficha | El autor y el año se ven en la cuadrícula y desaparecen al entrar: quedan más abajo, entre los datos del catálogo | Una línea con autor y año bajo el título |
| H9 | P3 | 7 | Hemeroteca | Para ir a la «T» hay que arrastrar el abecedario a ciegas: sólo se ven seis letras | Mostrar todas en una cuadrícula al tocar, o plegarlas en dos filas |
| H10 | P3 | 8 | Ficha e Índices | «Título» repite el encabezado y «Ver obras relacionadas» se repite en las 21 filas | Quitar la repetición; la flecha ya lo dice |
| H11 | P3 | 8 | Cuadrículas | Cuando el autor ocupa la línea, el año baja solo y empieza por «·» («· 1922») | Que el punto quede al final de la línea anterior |
| H12 | P3 | 8 | Resultados, al seleccionar | El marco queda a unos 5 px de «2 extractos» y de la miniatura, con mucho más aire a la derecha | Dejar 8 px arriba y a los lados |
| H13 | P3 | 10 | Axustes, «Axuda e navegación» | En el teléfono explica atajos de teclado (Alt+1, Alt+2, Alt+3) | Mostrarlos sólo con teclado físico |

Una observación sin contar como fallo: Índices avisa de que «Galiciana tarda case un minuto» y la única búsqueda probada respondió en menos de 12 s. Conviene medirlo varias veces antes de cambiar la frase.

## Orden recomendado

1. **H1 y H2.** Son los dos P2 y las piezas ya existen en la app (`/impeccable harden`).
2. **H3, H8, H10 y H11.** Terminar la ficha y las cuadrículas (`/impeccable clarify`, `/impeccable layout`).
3. **H5, H6, H7, H9 y H12.** Una sola forma para cada cosa (`/impeccable polish`).
4. **H4 y H13.** Palabras (`/impeccable clarify`).

Con H1 y H2 arreglados, y sin nada nuevo, las heurísticas 1 y 9 podrían subir un punto cada una: 34/40.

## Carga mental y recorrido emocional

Carga baja a moderada, con 2 fallos de 8, como en la 0.7.62: Estoxo ofrece nueve herramientas a la vez y la cabecera de Resultados junta Opcións, Filtros, Orde y Seleccionar con el buscador.

El mejor momento sigue siendo ver la palabra localizada en la página. El peor ya no es un icono roto, sino esperar diez segundos ante dos huecos sin saber si la app sigue ahí.

## Tres personas usando la app

- **Con prisa y una mano:** busca, abre y guarda sin tropiezos. Puede abandonar una colección lenta porque nada le dice que siga esperando.
- **Primera visita:** entiende Inicio y Explorar. Se pierde con «In Copyright (InC)».
- **Quien investiga:** gana mucho con las portadas de cada número. Echa en falta el autor y el año al principio de la ficha.

## Preguntas para pensar

- Si la ficha ya enseña la portada, ¿por qué no enseña a la vez quién y cuándo?
- ¿Tiene que caber todo Estoxo en una pantalla, o hay tres herramientas que hacen casi todo el trabajo?

## Cómo se hizo y límites

- Web publicada 0.7.74 con datos reales de Galiciana, en un navegador de escritorio emulando un móvil de 390 × 844, en oscuro y gallego: Inicio, Explorar, Coleccións, Libros, Gravacións sonoras, dos fichas, Resultados, visor, Hemeroteca, una publicación, un día e Índices.
- La misma compilación con datos inventados: 58 capturas a 390 px (oscuro, gallego) y otras 58 a 320 px (claro, español). Sin desbordes. De ahí salen Gardados con contenido, los errores, H2, H5, H7 y H12.
- H1 es una sola medición, no una media.
- Sin probar: teléfono real, app instalada, reproducción completa del son y del vídeo, gestos, fluidez, lector de pantalla y falta total de conexión.
- La nota es orientativa: la da una sola evaluación.
- No se cambió código de la app.

## Aplicación

Los trece hallazgos se aplicaron el mismo día, en la versión siguiente ([estado publicado](../traspaso.md)). H9 se resolvió con la cuadrícula al tocar, junto a la fila deslizable de H7. El marco de H12 se cambió también en Gardados, para que siga siendo el mismo. La nota no se ha vuelto a medir.
