# Ir y volver: una sola forma de cambiar de pantalla (22 dic 2026)

Auditoría de movimiento de la 0.7.76 a partir de una grabación de uso real, vista fotograma a fotograma (sin sonido), y lo que se cambió. Guías: `improve-animations`, `choreograph`, `apple-design` e `interrupt-ui`.

## Hallazgos

| # | Gravedad | Qué pasaba | Causa | Arreglo |
|---|---|---|---|---|
| 1 | Alta | Volver con el gesto se animaba dos veces | La app no miraba si el navegador ya había hecho la transición | `hasUAVisualTransition`: si es así, la app no mueve nada |
| 2 | Alta | Entrar y cambiar de pestaña pasaban casi por negro | La pantalla vieja se apagaba antes de que existiera la nueva | Copia quieta de la vieja; la nueva pasa por encima |
| 3 | Alta | La misma portada volaba unas veces sí y otras no | El vuelo se anulaba si la página ya estaba cargada; dos secciones de Inicio, los resultados por título, Gardados y el historial no estaban marcados | Vuela siempre; `data-cover` en todas |
| 4 | Alta | El gesto de Atrás pasaba página en el visor y cambiaba «Continuar lendo» | Un toque nacido en el borde contaba como arrastre | Los 28 px de cada lado no pasan página |
| 5 | Media | El aviso saltaba a media pantalla al cambiar de pestaña, o se veían dos | Su copia de salida vivía dentro de la pantalla que se movía | La copia vive fuera; un aviso nuevo retira el anterior |
| 6 | Media | El aviso tapaba la barra al volver del visor | Se medía una barra que ya no existía | Se sigue a la barra que haya |
| 7 | Media | «Ver N máis» se abría de golpe | No usaba la pieza común | `Reveal`, y el primer extracto crece a la vez |
| 8 | Media | La portada se oscurecía al posarse | Se iba antes de que la página fuese opaca | Se entrega con la página entera debajo |
| 9 | Media | La barra subía con el teclado en «Novo cartafol» | La regla sólo cubría el buscador de Inicio | `typing.ts`, para cualquier campo |
| 10 | Baja | Frenar una lista iluminaba botones | Todo toque contaba como pulsación | Sin luz si la lista aún se movía |
| 11 | Baja | El esqueleto de Resultados bajaba de golpe al salir el texto de espera | El hueco no estaba reservado | Ocupa el hueco de la pista o se despliega |

## Medido

Teléfono simulado, CPU ×4, mediana de 3 repeticiones. Milisegundos desde el toque hasta el primer movimiento, y fotogramas perdidos durante la animación.

| Paso | 0.7.76 | Ahora |
|---|---|---|
| Cambiar de pestaña | 63 ms · 1 | 53 ms · 2 |
| Entrar en Axustes | 57 ms · 1 | 52 ms · 0 |
| Abrir una portada | 70 ms · 0 | 66 ms · 3 |
| Volver del visor | 36 ms · 0 | 53 ms · 0 |

La herramienta cuenta ahora también la copia de la pantalla y las barras del visor. La diferencia entre repeticiones es de ese mismo orden: arranca igual de rápido que antes, no más.

## Sin tocar

- Al salir del Subliñador con el gesto, el navegador enseña una imagen guardada anterior al subrayado. Lo guardado está bien. Convendría estudiar `CloseWatcher`.
- Paleta, tipografía, cápsula, muelles, umbrales y zoom del visor.

## Límites

Todo se comprobó en Chromium emulando un teléfono. El gesto de Atrás del sistema sólo se puede simular en parte: hay que confirmarlo en un teléfono físico.

## Después (0.7.78)

- **Subliñador y Atrás:** resuelto. En Android ya no deja un paso en el historial, así que el gesto no enseña la imagen anterior al subrayado. Vale también para menús, hojas y diálogos; la nota de referencia ya lo hacía, por ser un `<dialog>` nativo.
- **Controles que se escondían justo antes de salir:** un toque a menos de 28 px de un lado ya no los esconde.
- **«Continuar lendo» con la lectura anterior al volver con el gesto:** sin cambio. Inicio ya tiene la lectura nueva en su primer fotograma (hay prueba). Lo que asoma mientras el dedo arrastra es la imagen que el navegador tomó al salir de Inicio, y la web no puede rehacerla. Evitarlo pediría retrasar la entrada al visor o renunciar al gesto que sigue al dedo.
