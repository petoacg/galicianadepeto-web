# Tanda 5 · mobile-native y repetición de la tanda 1

Base actual: PWA `0.6.199`, fuente pública `c843297`, compilación `0c1f4c6`.

Se revisó el visor y Estoxo con `mobile-native/SKILL.md`. El resaltado `:hover`
de los mosaicos del Estoxo estaba fuera de la consulta de capacidades y podía
persistir tras tocar en combinaciones táctiles. Ahora el hover se aplica solo
con `(hover:hover) and (pointer:fine)`; `:focus-visible` conserva el indicador
de teclado y el estado `:active` conserva la respuesta al dedo. Cambio en
`pwa/src/app.css`.

Validación: `npm run build` (TypeScript, Vite, service worker), cinco recorridos
Playwright de Estoxo aprobados. GitHub Actions `Publicar` y Pages terminaron
correctamente. Se compararon SHA-256 de 28 archivos públicos con la compilación
local (HTML, manifiesto, service worker y recursos cambiados): 28/28 iguales.

Repetición de tanda 1 sobre 0.6.199: viewport con `viewport-fit=cover` e
`interactive-widget=resizes-content`; altura `dvh`; entradas táctiles de al
menos 16px; áreas seguras de barras y hojas; `theme-color` y
`apple-mobile-web-app-status-bar-style` actualizados al cambiar tema; color de
la superficie instalado; hover general condicionado a capacidad. No se halló
otro cambio de código justificado en esta revisión.

La sensación del arrastre, el teclado del sistema, el indicador de navegación
y las áreas seguras en una PWA realmente instalada requieren la prueba de la persona responsable
en su teléfono. La emulación y los tests no acreditan ese hardware.
