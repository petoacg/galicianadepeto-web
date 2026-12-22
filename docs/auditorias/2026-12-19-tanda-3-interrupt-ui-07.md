# Tanda 3 repetida · interrupt-ui · PWA 0.7.0

Se repitieron interrupciones de capas reales de la Mesa con Chromium: Escape a los 90 y 210 ms de la entrada de Estoxo, reapertura mientras sale y cinco cambios rápidos de sentido en menos de un segundo. Las pruebas verifican cierre y foco devuelto, estado final igual al último toque y fondo utilizable. Pasaron también las pruebas existentes de capas, foco, Atrás/Escape y movimiento reducido.

No apareció un salto nuevo. `BottomSheet` conserva la hoja montada durante la salida, congela su posición actual y calcula la reversión/entrada desde esa posición; la reapertura desde el disparador interrumpe el temporizador y recupera el movimiento. No hizo falta cambiar el comportamiento de producto. Se añadió `probas/interrupt-ui.spec.mjs` para impedir regresiones.

Validación: 33 pruebas Playwright (capas más las nuevas interrupciones), 82 unitarias, compilación TypeScript y PWA. No se grabó vídeo. Los tiempos se probaron en Chromium automatizado, no con dedo físico; la comprobación en teléfono corresponde a la persona responsable.

Versión fijada manualmente en **0.7.0** (`package.json`, lock y `APP_VERSION`). El workflow omite el incremento automático de parche para el commit de lanzamiento 0.7.0.

## Publicación

Fuente: `5f6f804`. Compilación: `14a092b`. Pages terminó correctamente (workflow `50452231989`). La verificación pública comparó 27 archivos: HTML, manifiesto, service worker y recursos JS; cero diferencias. Repositorio de notas: `076f5ef`; este cierre queda sincronizado en el commit siguiente.
