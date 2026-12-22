# LCP de la web publicada: la imagen de «Recomendacións da casa» (20 dic 2026)

Sólo medición: no se ha tocado ni subido nada de la web. Hecho en el Mac de la persona responsable con la skill `debug-optimize-lcp` como guía.

## Cómo se midió

- **URL:** https://petoacg.github.io/galicianadepeto-web/ (la portada, `#screen=home`, sin estado previo).
- **Navegador:** Chrome del sistema 159.0.8154.108, `channel: 'chrome'`, headless nuevo (pinta como en primer plano). Playwright 1.65 de `galicianadepeto-web/probas`.
- **Contexto limpio en cada ejecución:** un navegador nuevo por carga, `serviceWorkers: 'block'`, caché desactivada por CDP (`Network.setCacheDisabled`), sin `localStorage`. Así el script en línea siempre inyecta el `preload` de `reco-*.webp` (sólo lo hace si no hay SW ni recomendaciones guardadas).
- **Viewport:** 390×844, `deviceScaleFactor: 2`, `isMobile`, táctil.
- **Perfiles** (5 ejecuciones cada uno):
  - **(a)** sin limitar (fibra de casa).
  - **(b)** `Network.emulateNetworkConditions` 1,6 Mbps de bajada, 750 kbps de subida, 150 ms de latencia + `Emulation.setCPUThrottlingRate` 4.
  - **(b-abort)** igual que (b), abortando con `page.route` todas las peticiones `assets/c-*.js` (experimento pedido).
  - **(b-sinpreload)** igual que (b), sirviendo el HTML sin las 19 líneas `<link rel="modulepreload">` (experimento añadido, porque el anterior rompe la app; ver abajo).
- **Métricas:** TTFB y tiempos de recursos de Resource/Navigation Timing; FCP de `paint`; LCP con `PerformanceObserver` `largest-contentful-paint` `buffered` (startTime, loadTime, renderTime, elemento, URL); CLS sumando `layout-shift` sin entrada reciente; prioridad de Chrome por CDP.
- **Herramientas guardadas** para repetirlo: `docs/herramientas/medir-lcp.mjs` (mide) y `docs/herramientas/analizar-lcp.mjs` (tablas y cascada).

Todos los tiempos en milisegundos desde el inicio de la navegación. «Peor» es el máximo de las 5 ejecuciones.

## Resumen

| Perfil | TTFB | FCP | LCP | CLS | Elemento LCP |
|---|---:|---:|---:|---:|---|
| (a) sin limitar | 31 (peor 250) | 100 (604) | **1168 (1320)** | 0,007 | `img` `reco-3221dd70d96e.webp` |
| (b) Fast 3G + CPU 4× | 181 (210) | 1544 (1572) | **2228 (2252)** | 0,007 | `img` `reco-3221dd70d96e.webp` |
| (b-abort) sin `c-*.js` | 172 (188) | 1088 (1108) | 1600 (1640)* | 0,000 | `p` (mensaje de error) |
| (b-sinpreload) HTML sin modulepreload | 39 (71)** | 964 (972) | **2196 (2212)** | 0,007 | `img` `reco-3221dd70d96e.webp` |

\* No comparable: sin los trozos la app no arranca y lo que se pinta es «Non se puido iniciar Galiciana de Peto. Volve cargar a páxina.».
\** El HTML lo sirve Playwright (`route.fulfill`), así que no pasa por la limitación de red: llega unos 140 ms antes que en (b). Aun con esa ventaja, el LCP no mejora.

El LCP es bueno en los dos perfiles (por debajo de 2,5 s incluso con 3G y CPU lenta), siempre es la imagen `reco-3221dd70d96e.webp` (640×480 natural, se muestra a 300×225 CSS; 99 418 bytes), y el CLS es despreciable (0,007).

**Lo que manda no es lo mismo en cada red:**

- **Red rápida:** la imagen está descargada a los ~70 ms, pero no se pinta hasta que responde la pasarela de Apps Script (`leerRecomendaciones`). En las 5 ejecuciones el LCP llega entre 36 y 48 ms después de que acabe esa petición. **El LCP de (a) es, en la práctica, la latencia de Apps Script (~1,1 s) + 40 ms.**
- **Red lenta:** Apps Script responde antes (~1,4 s) que la imagen; el cuello de botella es la **descarga de la imagen (1,86 s)**, que comparte 1,6 Mbps con ~220 KB de CSS, JS y fuentes que se piden a la vez. Además, la app tiene que haber ejecutado `app-*.js` (acaba a ~2,0 s) para montar la tarjeta.
- **Quitar los modulepreload no sirve:** libera ancho de banda (la imagen acaba 555 ms antes, a 1525 ms), pero los 19 trozos pasan a descubrirse después de `app-*.js` y forman una cascada que acaba a ~1990 ms. El LCP queda igual (2196 frente a 2228, dentro del ruido). Los modulepreload están bien puestos.

## Perfil (a): sin limitar

| Métrica | Mediana | Peor |
|---|---:|---:|
| TTFB | 31 | 250 |
| FCP (splash en línea) | 100 | 604 |
| LCP | 1168 | 1320 |
| LCP loadTime | 1142 | 1295 |
| LCP renderTime | 1168 | 1320 |
| DOMContentLoaded | 87 | 626 |
| `reco-*.webp`: inicio | 40 | 264 |
| `reco-*.webp`: fin | 69 | 441 |
| Apps Script (1.ª petición): inicio | 39 | 264 |
| Apps Script (1.ª petición): fin | 1128 | 1284 |
| `app-*.css`: fin | 55 | 574 |
| 19 modulepreload `c-*.js`: último fin | 64 | 466 |
| `app-*.js`: fin | 66 | 467 |
| CLS | 0,007 | 0,007 |

La peor ejecución de cada columna es la primera conexión con DNS y TLS en frío (TTFB 250 ms); las otras cuatro tienen TTFB de ~30 ms.

### Desglose del LCP en 4 partes (a)

| Parte | Mediana | Peor | Parte del LCP |
|---|---:|---:|---:|
| TTFB | 31 | 250 | 3 % |
| Retraso de carga (TTFB → inicio de la imagen) | 9 | 15 | 1 % |
| Duración de descarga | 31 | 177 | 3 % |
| **Retraso de pintado** (fin de la imagen → LCP) | **994** | **1251** | **85 %** |

Retraso de pintado frente a fin de Apps Script (renderTime − fin de la petición): 40, 38, 36, 36, 48 ms. La imagen espera a los datos.

## Perfil (b): Fast 3G + CPU 4×

| Métrica | Mediana | Peor |
|---|---:|---:|
| TTFB | 181 | 210 |
| FCP (splash en línea) | 1544 | 1572 |
| LCP | 2228 | 2252 |
| LCP loadTime | 2194 | 2222 |
| LCP renderTime | 2228 | 2252 |
| DOMContentLoaded | 2079 | 2104 |
| `reco-*.webp`: inicio | 225 | 248 |
| `reco-*.webp`: fin | 2080 | 2103 |
| Apps Script (1.ª petición): inicio | 222 | 246 |
| Apps Script (1.ª petición): fin | 1398 | 1531 |
| `app-*.css`: fin | 1509 | 1532 |
| 19 modulepreload `c-*.js`: último fin | 1171 | 1195 |
| `app-*.js`: fin | 2011 | 2035 |
| CLS | 0,007 | 0,007 |

### Desglose del LCP en 4 partes (b)

| Parte | Mediana | Peor | Parte del LCP |
|---|---:|---:|---:|
| TTFB | 181 | 210 | 8 % |
| Retraso de carga | 38 | 46 | 2 % |
| **Duración de descarga** | **1855** | **1861** | **83 %** |
| Retraso de pintado | 148 | 157 | 7 % |

Aquí Apps Script ya ha respondido (fin a 1398) entre 670 y 940 ms antes del LCP: no es el freno. El freno es la descarga, que se reparte el ancho de banda con todo lo que sale a la vez a los ~220 ms:

| Recurso | Bytes | Prioridad Chrome |
|---|---:|---|
| `reco-3221dd70d96e.webp` (preload, `fetchpriority=high`) | 99 418 | High |
| `app-EC5CSJ66.js` | 85 854 | High |
| 19 × `c-*.js` (modulepreload) | 66 696 | High |
| `app-77DE587B.css` | 37 191 | VeryHigh |
| `transport-7cee46fc.js` | 16 479 | High |
| 2 fuentes Material Symbols | 12 852 | High |
| **Total en paralelo** | **318 490** | |

318 KB a 1,6 Mbps son ~1,6 s: cuadra con lo medido. La imagen es la pieza más grande de ese lote (31 %).

### Cascada (b), ejecución mediana (LCP 2228)

| Inicio | Fin | Bytes | Prioridad | Tipo | Recurso |
|---:|---:|---:|---|---|---|
| 213 | 766 | 6 153 | High | link | `fonts/MaterialSymbols-AndroidUI-846aab11.ttf` |
| 213 | 842 | 6 699 | High | link | `fonts/MaterialSymbols-AndroidFilled-9d2efe1e.ttf` |
| 216 | 1284 | — | — | fetch | script.google.com (`leerRecomendaciones`, `gdpRecsEarly`) |
| 219 | 2080 | 99 418 | High | link | `assets/reco-3221dd70d96e.webp` |
| 220 | 1509 | 37 191 | VeryHigh | link | `assets/app-77DE587B.css` |
| 222 | 1165 | 16 479 | High | script | `assets/transport-7cee46fc.js` |
| 222–224 | 407–1171 | 351–15 917 | High | other | 19 × `assets/c-*.js` (modulepreload) |
| 225 | 2011 | 85 854 | High | script | `assets/app-EC5CSJ66.js` |
| 2121 | 3196 | 45 746 | High | img | `hoxe/mini/11025668.webp?2` |
| 2160 | 3175 | 37 310 | Low | img | `hoxe/mini/10700600.webp?2` |
| 2178 | 3376 | — | — | fetch | script.google.com (2.ª petición) |
| 2217 | 3330 | 55 006 | Low | img | `assets/reco-5e1aef041972.webp` |
| 2244–2433 | 2431–3234 | 516–25 930 | High | script | 7 × `c-*.js` cargados al vuelo |
| 2466 | 2746 | 2 379 | High | fetch | `hoxe/2027-01.json` |

Orden: la imagen sale **la primera de los recursos pesados** (a 219 ms, a la vez que la CSS y antes que los trozos), así que el `preload` en línea con `fetchpriority=high` ya hace su trabajo de descubrimiento; el problema es sólo de ancho de banda compartido. Todos los modulepreload van a High como la imagen; Chrome no la deja delante.

### Cascada (a), ejecución mediana (LCP 1168)

| Inicio | Fin | Bytes | Prioridad | Tipo | Recurso |
|---:|---:|---:|---|---|---|
| 55 | 68 | 37 191 | VeryHigh | link | `assets/app-77DE587B.css` |
| 56 | 74–94 | — | High | script/other | `transport`, 19 × `c-*.js`, `app-EC5CSJ66.js` |
| 58 | 79 | 12 852 | High | link | 2 fuentes Material Symbols |
| 59 | **1128** | — | High | fetch | **script.google.com (`leerRecomendaciones`)** |
| 60 | 104 | 99 418 | High | link | `assets/reco-3221dd70d96e.webp` |
| 122 | 132 | 45 746 | High | img | `hoxe/mini/11025668.webp?2` (primer candidato a LCP, 1268 ms) |
| 137 | 1523 | — | High | fetch | script.google.com (2.ª petición) |
| 139–151 | 149–164 | — | High | script | 7 × `c-*.js` al vuelo |
| 432 | 442 | 2 379 | High | fetch | `hoxe/2027-01.json` |
| 1150 | 1161 | 55 006 | Low | img | `assets/reco-5e1aef041972.webp` (siguiente recomendación) |

Candidatos a LCP en (a): `p` (texto, ~1232 en la ejecución de prueba) → miniatura `hoxe/mini/11025668.webp` → `reco-3221dd70d96e.webp` (definitivo). En (b) salta directamente del `p` a la imagen.

## Experimentos

### (b-abort): bloquear los `c-*.js` con `route.abort`

| Métrica | Mediana | Peor |
|---|---:|---:|
| TTFB | 172 | 188 |
| FCP | 1088 | 1108 |
| LCP | 1600 | 1640 |
| `reco-*.webp`: fin | 1665 | 1674 |
| Apps Script: fin | 1733 | 1734 |
| `app-*.css`: fin | 1057 | 1075 |
| `app-*.js`: fin | 1576 | 1606 |

Se abortan 38 peticiones por carga: las 19 de modulepreload y otra vez las mismas 19 cuando `app-*.js` las importa. **La app no arranca** (sale el mensaje de `gdpFail`), así que el LCP de 1600 ms es el de un párrafo de error, no el de la portada. Sirve sólo para ver el techo: sin la competencia de los 67 KB de trozos, la imagen acaba a 1665 ms (415 ms antes que en b) y la CSS a 1057 (450 ms antes). Pero ese día Apps Script tardó hasta 1734 ms: aunque los trozos no existieran, la imagen no se habría pintado antes de ~1,75 s.

### (b-sinpreload): el mismo HTML sin las 19 líneas `modulepreload`

| Métrica | Mediana | Peor |
|---|---:|---:|
| TTFB (sin limitar, ver nota) | 39 | 71 |
| FCP | 964 | 972 |
| LCP | 2196 | 2212 |
| `reco-*.webp`: fin | 1525 | 1554 |
| Apps Script: fin | 1232 | 1547 |
| `app-*.js`: fin | 1442 | 1456 |
| 19 `c-*.js` (pedidos por `app-*.js`): fin | ~1990 | — |
| Desglose: carga / descarga / pintado | 28 / 1456 / **671** | 34 / 1464 / 684 |

La imagen llega antes, pero ahora el retraso de pintado sube a 671 ms porque la app espera a la cascada de trozos que empieza a 1446 ms. Resultado neto: −32 ms, ruido. Conclusión: **los modulepreload no frenan el LCP; quitarlos sólo cambia un cuello de botella por otro.**

## Recomendaciones (sin aplicar)

Por orden de impacto esperado. Ninguna se ha tocado; son para decidir.

1. **Que la tarjeta de recomendaciones no espere a Apps Script para pintar la imagen.** En red buena es el 85 % del LCP. Opciones: publicar con cada despliegue un `recomendacions.json` estático (lo que ya devuelve `leerRecomendaciones`) junto a `reco-*.webp`, pintar con él y refrescar con Apps Script detrás; o pintar la primera tarjeta con los datos que el script en línea ya conoce (sabe qué imagen precargar). Ganancia esperada en (a): de ~1,17 s a ~0,2–0,3 s. En (b) poco, porque allí manda la descarga.
2. **Aligerar `reco-*.webp`.** 99 KB para 640×480 es mucho; se muestra a 600×450 píxeles reales. Volver a codificar (WebP calidad ~70–75, o AVIF) debería dejarla en 35–50 KB. En (b) la descarga es el 83 % del LCP; con la mitad de bytes y el mismo reparto, el LCP bajaría unos 300–500 ms. Lo mismo para `reco-5e1aef041972.webp` (55 KB) y las siguientes.
3. **Dejar los modulepreload como están.** Medido: quitarlos no mejora nada. Si algún día se quiere ganar algo aquí, sería juntar trozos pequeños (hay ocho de menos de 1,5 KB) para reducir peticiones, no quitar el preload.
4. **Fuentes Material Symbols (13 KB, High):** salen a la vez que la imagen. Peso pequeño; no merece la pena tocarlas por el LCP.
5. **CLS (0,007):** sin acción.

## Notas de método

- El FCP que se mide es el del splash en línea (`#gdp-splash`), por eso en (a) sale a ~100 ms.
- En (b) la latencia de 150 ms se nota menos en el TTFB del documento (~180 ms) que en los recursos; Chrome aplica la emulación por petición y la conexión de GitHub Pages ya está abierta cuando se pide el resto.
- La petición a Apps Script no lleva `Timing-Allow-Origin`, así que sólo se tienen inicio y fin (no TTFB propio); para el desglose basta.
- La skill `debug-optimize-lcp` pide el MCP de Chrome DevTools; aquí se usó Playwright con CDP directo para controlar caché, SW y limitación en cada ejecución y repetir 5 veces. El método es repetible con los dos scripts de `docs/herramientas/`.

## Después: 0.7.34 publicada (mismo método, 20 dic)

Se aprobó aplicar las mejoras. En la 0.7.34 (fuente `48ef2f8`, compilación `d029f0a`):

- **Recomendación 1, hecha.** La compilación de Pages ya leía `leerRecomendaciones` para elegir la imagen que precarga. Ahora mete también la lista entera en la página (`globalThis.gdpRecsSnapshot`, ~3 KB; si pasara de 20 KB no se mete). `cachedRecos()` (`pwa/src/recoData.ts`) usa la más reciente de las dos: la guardada en el teléfono o la de la página. La respuesta de la pasarela la sustituye en cuanto llega, igual que ya pasaba con la guardada.
- **Recomendación 2, hecha de otra forma.** Volver a codificarlas a 640×480 apenas ahorra: con calidad 0,6 baja sólo un 15 %, porque la trama del papel no se comprime. A 600×450, el doble exacto de la tarjeta de 300 px, con calidad 0,75, pesan un 33 % menos: 627 → 419 KB en total y 99 → 65 KB la primera. El texto se sigue leyendo igual.
- **Recomendación 3:** los modulepreload se quedan como estaban. No se juntan trozos: esbuild no ofrece una forma segura de hacerlo.

| Perfil | LCP antes (0.7.33) | LCP después (0.7.34) | CLS antes → después |
|---|---:|---:|---:|
| (a) sin limitar | 1168 (peor 1320) | **180 (peor 816)** | 0,007 → 0 |
| (b) Fast 3G + CPU 4× | 2228 (peor 2252) | **2124 (peor 2172)** | 0,007 → 0 |

La peor ejecución de (a), 816 ms, es la primera, con DNS y TLS en frío (TTFB 168 ms). La mediana es 180 ms.

| Desglose (mediana) | (a) antes | (a) después | (b) antes | (b) después |
|---|---:|---:|---:|---:|
| TTFB | 31 | 56 | 181 | 191 |
| Retraso de carga | 9 | 9 | 38 | 37 |
| Duración de descarga | 31 | 53 | 1855 | **1561** |
| Retraso de pintado | **994** | **81** | 148 | 329 |

- **Red rápida:** el LCP llega ahora entre 0,9 y 1,1 s **antes** de que conteste la pasarela. El retraso de pintado pasa de 994 a 81 ms.
- **Red lenta:** la imagen se descarga 300 ms antes, pero ahora espera a que se ejecute `app-*.js` (acaba a 1906 ms). La ganancia neta es de 104 ms. Para bajar más con 3G habría que aligerar el JS de arranque, sobre todo `app-*.js` (86 KB). Sería otro encargo.
- **Riesgo aceptado:** si se cambian o retiran recomendaciones después de una compilación, una primera visita ve la lista vieja hasta que responde la pasarela (~1 s). Se corrige sola y desaparece en la siguiente compilación.
