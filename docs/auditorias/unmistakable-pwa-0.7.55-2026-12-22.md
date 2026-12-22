# Auditoría Unmistakable de la PWA 0.7.55 (22 dic 2026)

Fuente: `galicianadepeto-web` en `53f3a43`, `pwa/src` (36 archivos) y `pwa/index.html`. Modo `audit`: sin tocar código. Herramientas: `detect_slop.py` (57 reglas) y `check_foundations.py` (18 puertas) de la skill, más lectura de las líneas señaladas.

Veredicto de integridad: **Pasa** (sin degradados, brillos, cristal, sombras pesadas, estilos de IA ni prueba social inventada).

| # | Dimensión | Nota |
|---|---|---|
| 1 | Accesibilidad | 3/4 |
| 2 | Rendimiento y CWV | 3/4 |
| 3 | Tokens y coherencia gráfica | 2/4 |
| 4 | Responsive, desbordes e i18n | 3/4 |
| 5 | SEO y GEO | 2/4 (casi todo no aplica a una PWA instalada) |
| 6 | Integridad (anti-slop) | 3/4 |
| | **Total** | **16/24: Sólida** |

El detector da 33 hallazgos (7 P0, 11 P1, 12 P2, 3 P3). Revisadas las líneas: de los 7 P0 ninguno es real y de los 11 P1 hay 5 falsos positivos. Lo que queda es deuda de tokens y unos pocos arreglos pequeños. Informe completo entregado en el chat del hilo.

## Seguimiento (22 dic 2026, tras revisar los puntos 3, 5 y 6)

Medido en móvil emulado (390 px, Slow 4G, CPU ×4, sin caché) con `probas/saltos.mjs` sobre la 0.7.56 (`1cd3a9d`): CLS de carga **0,000** en Inicio, Resultados, Visor, Explorar, Colección, Hemeroteca, Gardados, Carpeta, Historial, Lendo y Buscar. No se cambió código de la PWA:

- **Punto 3 (imágenes sin width/height):** ya reservan hueco por CSS. `Recomendacions.tsx:36` y `:39` van dentro de `.house-rec-image` (`aspect-ratio:2/1`, la segunda en `position:absolute`); `Loupe.tsx:24` va en `.loupe-page`, que lleva el tamaño en línea, y la lupa es un overlay fijo; `Clipping.tsx:41` está en una tarjeta con `opacity:0` hasta que carga el blob local; `Thumbnail` (`components.tsx:128`) hereda anchura y alto o `aspect-ratio` de cada contexto. Añadir atributos no mejora nada medido y arriesga cambiar el aspecto.
- **Punto 5 (raya larga):** `components.tsx:137-139` es una expresión regular de `Mark` que reconoce guiones en el texto OCR de las obras; no es texto de la interfaz. Se deja. La única otra raya en el código es el separador de `dossierFormats.ts:49` (exportación), fuera del alcance.
- **Punto 6 (`outline:0`, `app.css:527`):** lo cubre `app.css:1244` (con teclado, anillo de 2 px en `--primary`, mayor especificidad); con el dedo, la etiqueta flota y sube el teclado. Sin cambio.
- **Saltos de Resultados al cargar y al volver del visor:** no reproducidos (volver con Atrás desde el visor y recargar Resultados: 0 saltos en la lista). Lo único medido: al tocar «Gardar páxina» en Resultados la lista sube 70 px (tras un toque, 0,049), y en el visor un `small` de la barra de coincidencias pasa de 4 a 16 px de alto (valor 0,0000). No se toca nada a ciegas.
- Etiquetas de respaldo `respaldo/0.7.52-8156014` … `0.7.55-53f3a43` y `0.7.56-1cd3a9d` creadas y subidas (comprobado con `git ls-remote`); las 0.7.21–0.7.25 ya existían.
