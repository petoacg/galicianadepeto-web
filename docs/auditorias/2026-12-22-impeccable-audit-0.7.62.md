# Impeccable audit · PWA 0.7.62 (22 dic 2026)

## Resumen

**17/20, buena.** No hay fallos P0 ni P1. Dos P2 pequeños y tres P3. La auditoría fue de sólo lectura; los dos P2 se arreglaron después, en la 0.7.65.

| # | Dimensión | Nota | Lo principal |
|---|---|---|---|
| 1 | Accesibilidad | 3/4 | axe sin ningún fallo; quedan botones algo bajos; lector de pantalla sin probar |
| 2 | Rendimiento | 3/4 | Inicio pinta lo grande en 2,4 s con red lenta y CPU frenada |
| 3 | Temas claro y oscuro | 4/4 | Sin fallos de contraste de texto en los dos |
| 4 | Adaptación al móvil | 3/4 | Sin desbordes ni textos cortados de 320 a 390 px |
| 5 | Coherencia de la implementación | 4/4 | El detector de Impeccable no encuentra nada |

## Veredicto de integridad

Pasa. La interfaz responde a un sistema propio (archivo, vieira, Mesa, escalas de la 0.7.58). El detector da 0 hallazgos sobre `pwa/src` y sobre Inicio renderizado a 390 × 844.

## Hallazgos

### P2 · Un fallo de red puede enseñarse en inglés técnico
- **Dónde:** Hemeroteca, catálogo y cualquier pantalla que use `friendlyError` (`pwa/src/api.ts`, última línea). El servidor devuelve `error.message` tal cual (`gateway/server.mjs`, en `lote` y en el `POST`).
- **Qué pasa:** un mensaje que la app no reconoce se muestra como llega. «fetch failed», «terminated», «read ECONNRESET» o «getaddrinfo ENOTFOUND…» no coinciden con ninguna regla.
- **Cómo se comprobó:** con un error inventado («simulado»), Hemeroteca lo puso como titular. Los cuatro mensajes anteriores se probaron contra las reglas. No se ha provocado el fallo contra Galiciana real.
- **Arreglo:** añadir esos casos a la regla de «sin conexión con Galiciana» y que lo desconocido muestre «Produciuse un erro inesperado» en gallego o español. El texto técnico sigue en «Copiar detalles do erro». Sin tocar el servidor. (`/impeccable harden`)

### P2 · Algunos botones miden menos de 44 px de alto
- «Reorganizar» y «Novo cartafol» en Gardados: 40 px (`.archive-shelf-head .text-button`).
- Selector de página en «Lectura e fonte»: 39 px.
- Título de la obra en Resultados a 320 px: 36 px.
- Título del documento en la cabecera del visor: 42 px.
- Todos cumplen el mínimo AA (24 px). Arreglo: ampliar la zona de toque sin cambiar el aspecto. (`/impeccable adapt`)

### P3 · A 320 px algunos textos se parten
«Galiciana de Peto» en Inicio, el título en la cabecera del visor (tres líneas con el número de página) y la busca dentro de la Mesa. Nada se corta ni se pierde. Con 360 px o más no ocurre. Se deja.

### P3 · La pantalla de instalación no tiene región principal (`<main>`)
Sólo afecta a lector de pantalla. A la tanda.

### P3 · Hojas de estilo en capas
`paridade-1/2/3.css` acumulan 23 `!important`, y la paleta clara está escrita dos veces (tema del sistema y tema elegido). No se ve. Para una limpieza, no ahora.

## Accesibilidad: lo evidente y lo fino

**Evidente**
- Contraste de texto: bien en claro y oscuro.
- Toque: el P2 de arriba.
- Foco con teclado: visible en las ocho pantallas recorridas (30 tabulaciones en cada una).
- Movimiento reducido: en Inicio, cambio de pestaña, apertura del visor y Estoxo no se desplaza nada; sólo fundidos y cambios de color.

**Fino, para la tanda**
- `<main>` en la pantalla de instalación.
- Lo ya anotado antes (años y niveles de encabezado).

## Lo que está bien
- 0 fallos de axe (WCAG 2.2 A y AA y buenas prácticas) en 26 pantallas y estados.
- Sin desborde horizontal ni texto cortado, también con letra al 115 % y en español a 320 px.
- Red lenta (1,6 Mb/s, 150 ms) y CPU ×4, con gzip: primer pintado 1,0 s, contenido principal 2,4 s, unos 500 KB.
- Con las recomendaciones publicadas incluidas en la página no hay saltos de diseño en la primera carga de Inicio, Explorar ni Resultados.
- Estados vacíos, ruta inexistente y aviso de sin conexión explican qué pasa y ofrecen salida.

## Cómo se midió y límites
- Compilación 0.7.62 de la raíz del repositorio (la misma que publica Pages; la web pública no es accesible desde la nube).
- Chromium emulando Pixel 7: oscuro y claro, gallego y español, 320, 360 y 390 px, letra 115 %.
- Galiciana simulada con datos inventados: miniaturas y páginas son huecos de relleno.
- Sin probar: teléfono real, lector de pantalla, Safari, gestos táctiles, foco atrapado en diálogos, datos reales de Galiciana. El paso de página con imágenes grandes sigue pendiente de prueba en un teléfono real.
- No entra el contenido de las colecciones de Explorar (audio y vídeo incluidos), que está en otro hilo.

## Orden propuesto
1. `/impeccable harden`: mensajes de error.
2. `/impeccable adapt`: zonas de toque.
3. `/impeccable polish` como cierre.
