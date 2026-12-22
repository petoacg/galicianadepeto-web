# Comprobación en el Mac · 22 dic 2026 · 0.7.54

Mac M1, Chrome 159 con ventana, perfil limpio. Todo como móvil emulado: 390 × 844, DPR 2,625, táctil, CPU ×4 (la batería usa el Pixel 7 de Playwright, sin freno de CPU). Compilación `692fee3`, comparada con `df22dc3` (0.7.53).

## Resultado

- **Publicación:** la web sirve la 0.7.54. Coinciden con el commit los 269 archivos de `assets/`, el HTML, el manifiesto y `sw.js`. El service worker se activa, sin versión pendiente.
- **Pruebas nuevas:** `fluidez` y `recomendacions`, 18 de 18. Las cuatro de los arreglos fallan contra la 0.7.53.
- **Batería:** 275 de 299 a la primera. A solas, tres veces cada uno, 14 de los 24 fallos pasan siempre y 10 fallan siempre. Los 10 son de los 11 ya conocidos: `capas:333`, `critique-fixes:498`, `mesa-claridade:72`, `pasarela-imaxe:12`, `publicada:53`, `:280` (×2), `:540`, `:696` y `textos:16`. `polido:14` pasa en el Mac.
- **Paso de página:** el Mac no distingue las dos versiones. No confirma ni desmiente la mejora; falta el Pixel.

## Animaciones (mediana de 5, página de 2922 × 3951)

| Escena | Versión | delay (ms) | inAnimDropped | worstRun | compDropped |
|---|---|---|---|---|---|
| turn, 1.ª y 2.ª pasada | 0.7.53 | 63 / 56 | 1 / 1 | 1 / 1 | 2 / 2 |
| turn, 1.ª y 2.ª pasada | 0.7.54 | 66 / 56 | 1 / 1 | 1 / 1 | 2 / 2 |
| lenta | 0.7.53 | 56 | 2 | 1 | 3 |
| lenta | 0.7.54 | 64 | 1 | 1 | 2 |
| tab | 0.7.54 | 120 | 0 | 0 | 12 |
| push | 0.7.54 | 127 | 0 | 0 | 1 |
| voo | 0.7.54 | 77 | 0 | 0 | 1 |
| volver | 0.7.54 | 89 | 0 | 0 | 0 |

Descodificación registrada en la ventana del giro (tres cargas): 278, 296 y 331 ms en la 0.7.53; 240, 233 y 237 en la 0.7.54. La suma cuenta eventos anidados e incluye páginas vecinas: sirve para comparar, no como duración real.

## Web en vivo, con Galiciana real

- **Recomendaciones:** una petición al abrir y ninguna más tras volver dos veces a Inicio.
- **Portada de Explorar:** se baja una vez (2,2 MB). Tras pasar seis páginas y volver, no se pide otra vez.
- **Ir a una coincidencia:** la página pasa de 390 a 1950 px y la capa de marcas no se separa (0 px en 93 muestras).
- **Seis «Seguinte»:** rAF sin fotogramas perdidos, peor intervalo 19 ms. El compositor perdió 9, 0, 3, 0, 1 y 1 en la ventana de 1,2 s; la racha de 8 del primero no se ha explicado. Las páginas eran de unos 1220 × 1780, no las de 11,5 megapíxeles del Pixel.
- **Consola:** un aviso del manifiesto (falta `enctype`) y un error de red por una miniatura de Galiciana que no respondió. Otra miniatura quedó bloqueada (`ERR_BLOCKED_BY_ORB`).

## Límites

- El freno de CPU de Chrome no alcanza a los hilos que descodifican imágenes; por eso el Mac no reproduce el tirón del Pixel.
- En la app instalada en el Mac sólo se vio la ventana (abre en Explorar). No se pudo pulsar ni leer su versión.
- La desviación «133,79» de `vivo.log` es un error de esa medida: comparaba la marca activa, que cambia de palabra. Vale `marcas.log`. Ese guion no llegó a cargar resultados en la 0.7.53 local.
- Una primera tanda no midió nada: `bench.mjs` busca la portada fija 1116719, que el día 22 ya no sale. Se usó la primera de «Tal día» (`bench.diff`); conviene llevarlo a la herramienta.
