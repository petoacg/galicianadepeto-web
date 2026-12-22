# Revisión completa de la PWA · 0.7.16

Dos pasadas móviles (375×812 y 320×640, oscuro y claro) sobre la versión pública. Cubierto: Inicio, Explorar (línea del tiempo, Hemeroteca, Coleccións), Buscar con filtros, Resultados, Visor, Estoxo, Nota, Gardados con datos, Historial, Copia dos datos, Axustes. Medido: DCL 600 ms, CLS 0, LCP 1,29 s, ~143 KB de JS y 36 KB de CSS comprimidos en la primera carga; contraste mínimo medido 5,7:1.

Corregido en 0.7.17: A1 (iconos de Estoxo desalineados: la regla `.estoxo-grid .viewer-action-tile>span` alcanzaba al icono Material y le daba `min-height:2.4em`) y B1 (el contador «N obras · M páxinas cargadas» se partía tras el número a 320 px).

Descartado tras revisar: «Gardar» duplicado en la Nota (decisión de la persona responsable, F15 del 17 dic), Mesa sin total (el total está bajo el título, «Páxina 1 de 8»), «Instalar» de 40 px (zona táctil de 48 px).

Abiertos: A2 «Continuar lendo» tercero en Inicio (worktree `codex/orden-inicio-lectura`); A3 error de service worker en el panel del navegador, a comprobar en el Pixel; A4 iconos con `font-display:block`; B2 portadas repetidas en Coleccións; B3 espera de ~12 s al listar números de una publicación; B5 diálogos que salen quedan un instante en el árbol. No cubierto: PDF, Recortar, Ler texto, Descargar, Compartir, Seleccionar, crear cartafol, sin conexión, letra al 115 %, Pixel, VoiceOver.

## Segunda tanda (Recortar, Ler texto, Seleccionar, cartafoles, Ver ese día)

Todo correcto. Corregido en 0.7.18: C1 (aviso de texto automático en «Ler texto»). Abierto: C2 (la URL usa `folder=Archivador+general`, invisible); D1 sin confirmar: tras crear un cartafol de prueba, quitar la página y borrar el cartafol, el botón «Cartafol» de Estoxo decía «xa está nun cartafol» en una página no guardada mientras la hoja Organizar mostraba cero cartafoles (el botón usa `folderMap` en bruto). Reproducir en el Pixel antes de tocar `storage.ts`.
