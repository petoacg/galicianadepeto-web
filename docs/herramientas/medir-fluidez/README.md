# Medir la fluidez de las transiciones (21 dic 2026)

Mide cada transición de la PWA en Chromium con un teléfono simulado: 390 × 844 a 2×, táctil, CPU ×4 y red lenta (150 ms, 1,6 Mb/s). Galiciana y el servidor se simulan con `probas/galiciana.mjs`, y las páginas son un JPEG de 1600 × 2300 (`paxina.jpg`, como una página real). No llama a nadie.

```sh
# Nube: el clon está en /home/user/galicianadepeto-web
node bench.mjs /ruta/a/la/web/publicada/ 5 tab,push,back,voo,volver,turn,estoxo,menu,pechar,ler,lenta
# Mac: Chrome del sistema con ventana (en primer plano) y el Playwright de probas/
GDP_CHROME=1 GDP_WEB=$PWD/../../.. node bench.mjs /tmp/gdp-web/ 5 estoxo,menu
# Páginas del tamaño real de Galiciana (2922 × 3951): el tirón del Pixel al pasar página
GDP_JPG=/ruta/paxina-grande.jpg node bench.mjs … 5 turn,lenta
# Comparar sin el desenfoque de los velos
NOBLUR=1 node bench.mjs …
```

Cada escena se repite N veces en una carga limpia y se da la mediana:

- `delay`: ms desde el toque hasta que empieza la primera animación grande (pantalla, hoja, vuelo o página). Desde el 22 dic 2026 cuenta desde el `pointerdown`; las cifras anteriores salen más altas y no se comparan con las nuevas.
- `inAnimDropped` y `worstRun`: fotogramas perdidos con la animación en marcha y la racha más larga.
- `drawMs`: mediana de lo que tarda el compositor en dibujar un fotograma (sobre 16,7 ms se pierden fotogramas a 60 Hz; sobre 8,3 ms, a 120 Hz).
- `freeze`: racha más larga de fotogramas perdidos desde el toque. Ojo: no detecta una pantalla congelada que no cambia (Chrome no cuenta esos fotogramas como perdidos); para eso, `delay` y las tiras de fotogramas.
- `compDropped`, `rafDropped`, `loafMax`: fotogramas perdidos en toda la ventana y la tarea más larga del hilo principal.

La portada del vuelo es la primera de «Tal día» del día en que se mide (cambia cada día).

Escenas: `tab` (Inicio → Explorar), `push` (Inicio → Axustes), `back` (Axustes → Inicio), `voo` (portada de «Tal día» → visor), `volver` (visor → Inicio), `turn` (Seguinte), `estoxo`/`menu` (abrir hoja), `pechar` (cerrar Estoxo tocando el velo), `ler` («Ler texto» sobre Estoxo), `lenta` (tres páginas seguidas con la imagen tardando 1,2 s).

Límites: la nube no tiene tarjeta gráfica (el compositor dibuja por software y exagera el coste del desenfoque); el Mac sí, pero es mucho más rápido que un teléfono. Ninguno sustituye a mirar el Pixel. Informe: [auditorías › 2026-12-21-fluidez-animaciones.md](../../auditorias/2026-12-21-fluidez-animaciones.md).
