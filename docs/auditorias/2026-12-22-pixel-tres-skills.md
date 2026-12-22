# Datos del Pixel y del Mac por tres skills · 22 dic 2026

> Resuelto en parte en la 0.7.56: véase [los arreglos](2026-12-22-pixel-tres-skills-arreglos.md).

Encargo de la persona responsable: pasar lo recogido en las pruebas por Unmistakable, Impeccable (`audit`) y la skill de Emil que diga `ask-emil`. Sólo análisis: no se ha cambiado código ni se ha vuelto a medir en el teléfono.

- **Datos:** [Pixel 10, 0.7.53](../mediciones/2026-12-21-pixel-0.7.53/README.md) y [Mac, 0.7.54](../mediciones/2026-12-22-mac-0.7.54/README.md). Se releyeron los registros en bruto y las trazas, no sólo los resúmenes, y se contrastaron con el código de la 0.7.55 (`53f3a43`).
- **Qué hay:** 324 estados recorridos, 11 escenas de animación, 6 pasos de página reales, 17 pantallas, 14 listas y 21 trazas de Chrome.
- **Qué no hay:** ninguna captura ni vídeo. Lo visual (color, tipografía, jerarquía) no se puede juzgar con estos datos.
- **Skill de Emil:** `ask-emil` manda los tirones («it stutters») a `animation-performance`. La siguiente sería `interrupt-ui`, ya aplicada en la prueba y sin saltos.

## Hallazgos nuevos

### [P1] El servidor propio puede cortar a una persona que busca varias veces seguidas

- **Dato:** una sola búsqueda real («canteiro») hizo 48 llamadas al servidor; Gardados, 21–25; Día, 13. El límite es de 180 por minuto y por IP (`gateway/server.mjs:31`). Con la cuarta búsqueda en un minuto se pasa (4 × 48 = 192).
- **Qué ocurrió:** en la app instalada, tres cambios de orden seguidos en Resultados dieron error visible y las 25 llamadas de Gardados fallaron con 429.
- **Causa:** 47 de las 48 llamadas son `recursoReferencia`, casi todas el índice de páginas de cada obra. Antes viajaban agrupadas; con Cloud Run van una a una (`transport.js`, `batched`) y cada una cuenta para el límite.
- **Corrige al informe del Pixel**, que lo daba por «no es un fallo de uso normal». La prueba sí iba más rápido que una persona: recargaba Resultados cada pocos segundos, y esas recargas no salen en su recuento. Pero cuatro búsquedas en un minuto, afinando palabras, es un uso posible. No se ha reproducido a ritmo humano.
- **Propuesta:** subir `RATE_LIMIT_PER_MIN` (variable de Cloud Run, sin tocar la app). Después, si se quiere, volver a agrupar los índices.
- **Además (corregido):** el aviso decía «Galiciana non responde agora. Téntao de novo nuns minutos», cuando quien corta es el servidor propio. La primera versión de este informe citaba otro texto por error.

### [P1, cambia el diagnóstico] Al pasar página no hay tirones: hay retraso y luego va fluida

- **Dato (traza real, 2922 × 3951):** el dedo toca en 0 ms, la imagen se descodifica de 39 a 122 ms y el primer fotograma nuevo sale hacia los 125 ms. Los fotogramas perdidos van casi todos seguidos **antes** de que se mueva nada; a partir de ahí no se pierde ninguno.
- **Comprobación:** el giro está programado para 383 ms. En la traza real ocupa 483 y en la simulada 420: lo que sobra es espera al principio, no saltos por el medio.
- **Consecuencia:** hay que arreglar el arranque. No hay motivo para tocar el muelle ni la física del visor.
- **Estado en la 0.7.55:** la página siguiente ya se descodifica por adelantado. Sigue sin verse en el Pixel, y el Mac no puede confirmarlo.
- **Límites del arreglo, por código:** sólo prepara la página siguiente en el sentido de lectura. Empieza 120 ms después de aparecer la actual y necesita bajarla (unos 200 ms) y descodificarla (unos 90). Quien pase página antes de unos 0,4 s puede notar el retraso de siempre.

### [P2] La barra inferior se recoloca a golpes al lanzar una búsqueda

- **Dato:** al buscar «canteiro», `NAV.bottom-nav` cambia de sitio seis veces en unos 270 ms y suma 0,166 de desplazamiento (el límite bueno es 0,1).
- **Por qué no salió antes:** Chrome no cuenta en el CLS lo que pasa justo después de tocar, así que el resumen ponía 0.
- **Causa probable, sin confirmar:** la barra se esconde mientras el campo tiene el foco (`app.css:2412`). Al enviar reaparece mientras el teclado aún se está cerrando y baja con él.
- **Propuesta:** no enseñarla hasta que el teclado termine de cerrarse. Antes hay que verlo en el Pixel, grabando la pantalla.

### [Corrección] El vuelo de la portada no tarda 122 ms en responder

La herramienta empezaba a contar en un desplazamiento automático previo al toque, unos 70 ms antes. Desde el dedo:

| Escena | Resumen anterior (mediana de 5) | Desde el dedo (una traza) |
|---|---|---|
| Portada → visor | 122 ms | 52 ms |
| Visor → Inicio | 101 ms | 81 ms |
| Pestaña | 63 ms | 48 ms |
| Axustes | 69 ms | 41 ms |
| Estoxo | 71 ms | 28 ms |
| Pasar página, imagen simulada | 63 ms | 19 ms (animación creada) |
| Pasar página, imagen real | 33–53 ms | unos 125 ms (primer fotograma) |

El único toque medido que pasa de 100 ms es el de pasar página con imagen real. En las demás escenas la cifra es el inicio de la animación; el primer fotograma visible puede llegar algo después. Conviene corregir `medir-fluidez` para que cuente desde `pointerdown`.

### [Descartado] Brave y el vuelo de la portada

Los 8 fotogramas perdidos coinciden con 63 ms en los que el navegador rehace su superficie de dibujo (`ReleaseLayerTreeFrameSink`). Es del navegador, no de la app.

## Lo que ya estaba y sigue abierto

- **[P2] Salto de 0,124 en Resultados al llegar las obras:** visto una vez, sin reproducir. No tocar sin repetirlo.
- **[P3] Portada de Explorar, 2,2–2,6 MB:** ya se baja una sola vez, pero sigue pesando lo mismo.
- **[P3] `viewer-covers`, 36 px de alto:** cumple WCAG 2.2 AA (24 px). Se deja.

Arreglado desde la prueba, según el código y el Mac: origen `NaN` de las marcas, recomendaciones en cada vuelta, «Cargar máis» a 48 px y aviso del manifiesto.

## Qué dice cada skill

### Emil · `animation-performance`

| Elemento | Causa | Verificado |
|---|---|---|
| Paso de página real | La animación ya va fuera del hilo principal; espera a que la imagen nueva esté descodificada | Traza del Pixel |
| Pestañas, pantallas, hojas, menú | Sólo `transform` y `opacity`; 0–2 fotogramas perdidos | Pixel, 5 por escena |
| Color de la barra inferior y onda del toque | No van por el compositor, pero no cuestan fotogramas | Trazas; no tocar |
| Desenfoque de los velos (4 px) | Muy por debajo del tope de 20 px | Pixel, con y sin |
| Cerrar Estoxo a medio abrir | Da la vuelta desde donde está | Pixel, 3 momentos |

No pide `will-change`, ni quitar animaciones, ni cambiar duraciones.

### Impeccable · `audit`

Integridad: **pasa**. Su detector no encuentra nada en `pwa/src`.

| Dimensión | Nota | Motivo |
|---|---|---|
| Accesibilidad | Sin nota | Los datos no miden contraste, foco ni lector de pantalla |
| Rendimiento | 3/4 | Arranque excelente (LCP 156 ms); queda el paso de página y el exceso de llamadas |
| Temas | Sin nota | Sólo hay cuatro escenas en oscuro y sin capturas |
| Adaptación y tacto | 3/4 | Sin desbordes ni campos de menos de 16 px; la barra se mueve al buscar |
| Integridad | 4/4 | Detector limpio |

Sin total sobre 20: faltan dos dimensiones. P0: 0 · P1: 2 · P2: 2 · P3: 2.

Órdenes recomendadas: `/impeccable harden` (límite del servidor), `/impeccable optimize` (paso de página, portada de Explorar), `/impeccable adapt` (barra y teclado) y `/impeccable polish` al final.

### Unmistakable · `audit`

Mantiene el **16/24** de la [auditoría de la 0.7.55](unmistakable-pwa-0.7.55-2026-12-22.md): mismo código y los mismos 33 avisos del detector, ya revisados allí. Con los datos del Pixel:

- **Core Web Vitals:** LCP y CLS de arranque, muy por debajo del límite. INP de pasar página, 160–208 ms en seis pasos y 304 en uno aislado, con el límite en 200. Es el único punto que lo roza o lo pasa.
- **Recuperación de errores:** pide que un 429 avise y reintente con espera. Hoy avisa, pero no reintenta solo.
- **Imágenes sin tamaño (UNM-24):** el salto de Resultados podría encajar, pero el detector no prueba la relación.

## Dónde caben dos respuestas

**1. Si en el Pixel el paso de página sigue tardando en arrancar**

- **Emil:** que el movimiento no espere a la imagen. Girar con la miniatura y poner la página nítida al estar lista. No necesita servidor, pero se vería borrosa un instante.
- **Impeccable y Unmistakable:** imagen del tamaño de la pantalla. Unas nueve veces menos píxeles y la grande sólo para ampliar. Hay que generarla en el servidor, porque Galiciana ignora el ancho pedido.
- **Decisión:** la copia al ancho de pantalla. En una hemeroteca, ver borrosa la página al llegar es peor que cargar una más ligera. También sirve para la portada de Explorar.

**2. `viewer-covers`, 36 px**

- **Impeccable** lo señala por bajar de 44. **Unmistakable** lo acepta: 24 es el mínimo y 44 se reserva a los controles principales. **Emil** (esta skill) no opina.
- **Decisión:** dejarlo. Agrandarlo quita sitio al título del visor.

**3. Límite del servidor**

- **Impeccable** (`harden`) apunta a la causa: menos llamadas o un límite mayor. **Unmistakable** apunta a la recuperación: reintentar con espera.
- **Decisión:** primero subir el límite. El reintento queda como red de seguridad.

## Orden propuesto

1. Subir el límite del servidor.
2. Probar el paso de página en el Pixel con la 0.7.55 y grabar a la vez una búsqueda, para ver la barra inferior.
3. Según lo que salga, copia al ancho de pantalla desde el servidor.
4. Barra inferior, si el vídeo lo confirma.

## Límites

- Las trazas guardadas son una por escena; las medianas de 5 están en los JSON.
- La lectura del paso de página sale de una traza real. Los seis pasos dan cifras coherentes (rachas de 8–11), pero sin traza propia.
- La prueba del Pixel es de la 0.7.53. Lo dicho de la 0.7.55 sale del código y del Mac.
- El límite de 180 es el valor por defecto del código; no se ha comprobado si Cloud Run tiene otro configurado.
- «Unas nueve veces menos píxeles» es cálculo (2922 px frente a unos 974), no una medición.
