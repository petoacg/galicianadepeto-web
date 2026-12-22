# Navegación nativa del navegador — 18 de diciembre de 2026

La persona responsable rechazó el reconocimiento de Atrás introducido en 0.6.161: con gestos del sistema la navegación se volvía incómoda y apreció desajustes al aparecer el teclado. Pidió volver a la navegación ordinaria de Chrome y confiar en la instalación o los botones internos. Sustituye la decisión de `2026-12-18-navegacion-gestual-pantalla-completa.md`.

## Criterio y cambio

UI UX Pro Max, búsqueda de Back Button, Gesture Conflicts, Viewport Meta y Viewport Units. El navegador gestiona los gestos del sistema y la salida de su pantalla completa. El historial interno sólo responde a la navegación real. Botones internos conservan fullscreen si ya está activo; pulsar Pantalla completa en Inicio o Axustes permite activarla deliberadamente. Evitar el aviso en respuesta a salir de fullscreen o si ya hay edición. Se retiraron el observador táctil y su módulo `fullscreenBack`, la gestión de bordes del lector, la reactivación automática al navegar y su bloqueo persistente de actualización. El teclado sigue usando el alto de `visualViewport` coordinado con el shell actual. Las animaciones breves de 0.6.160 y actualización automática segura continúan.

## Verificación

- 173 Playwright, 69 unitarias, compilación TypeScript y layout idempotente. Dos regresiones del recorrido Android ordinario sustituyen cuatro que comprobaban la intervención en el gesto descartada por la persona responsable. Se conservan las pruebas de navegación interna, zoom, recorte, búsqueda de lector y teclado.
- Chrome en Android 16 del emulador `galiciana_pixel10_talkback`: Inicio → activar fullscreen → Ajustes; primer ADB swipe izquierdo permanece en Ajustes y muestra las barras transitorias; segundo sale de fullscreen y permanece en Ajustes. Atrás interno vuelve a Inicio con fullscreen desactivado. El gesto queda en manos del navegador.
- Teclado nativo tras volver al navegador ordinario: consulta ficticia «Ponte» conservada, `visualViewport` 820 → 460 → 820 px; variable CSS `--visible-height` y borde inferior de navegación coinciden con el alto visible. En fullscreen: 924 → 588 → 924 px con consulta conservada y navegación inferior ajustada. Fullscreen se mantiene durante esta prueba de teclado. No se usó el Pixel físico.
- Commit público `0938e5d`; CI Publicar `50207789502` y Pages `50207821083` exitosos; compilación `10ae6b2`; `APP_VERSION=0.6.162` y todos los recursos referenciados por index de Pages coinciden con la compilación descargada, incluida la cadena de versión.
