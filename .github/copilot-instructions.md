# Instrucciones para el asistente

Antes de tocar la web, lee `DESIGN.md` (reglas de diseño, movimiento y velocidad) `docs/recomendacions-guia-tipografica.md` (texto, color y enmarque de Recomendacións) y `PRODUCT.md` (qué es la app y para quién). Mandan sobre cualquier costumbre general.

**Haz sólo lo pedido.** Lo que cambie algo ya decidido en `DESIGN.md` o en la guía se le pregunta a Pedro antes de tocarlo.

La PWA dirige el criterio de la app; la APK de Android se adapta a ella en lo posible. Nunca cambies la PWA para parecerse a la APK.

- El código fuente está en `pwa/`; la web publicada es la raíz del repositorio. Cómo compilar y publicar: `pwa/README.md`.
- Interfaz en gallego por defecto y en español: todo texto nuevo va en los dos idiomas, `tr('galego','español')`.
- Nada hace esperar: ninguna animación retrasa el contenido ni bloquea un toque o una tecla. Con el teclado no se anima nada. Con «reducir movimiento» nada se desliza.
- Las pruebas de `probas/` deben pasar (`cd probas && npm ci && npx playwright test`, y `-c webkit.config.mjs` para Safari).
- No escribas datos personales reales (nombres, correos) en pruebas ni ejemplos: usa nombres inventados.
