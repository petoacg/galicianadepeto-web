# 001 — Hacer más rápido el retorno del feedback táctil

- **Estado**: PENDIENTE — auditoría de solo lectura; este encargo no implementó el plan
- **Commit de la auditoría local**: `67d25fb`
- **Base pública verificada para retomarlo**: PWA `0.7.15`, fuente `4f3c2f7`, compilación `554a2aa`
- **Gravedad**: MEDIUM
- **Categoría**: Interrupción y duración; propósito y frecuencia
- **Alcance estimado**: 1 archivo, CSS local

## Problema

La misma duración se usa al presionar y al soltar. El efecto se repite en los botones principales, menús de acción, chips y paginación, de modo que soltar puede sentirse tan lento como iniciar el feedback. La acción funcional ocurre de inmediato; solo debe acelerarse el retorno visual.

Código actual de `pwa/src/app.css:940-941`:

```css
@media (prefers-reduced-motion:no-preference){
:is(.m3-filled-button,.m3-outlined-button,.m3-text-button,.text-button,.icon-button,.select-chip,.catalogue-chip,.button,.load-more,.match-query){transition:transform .16s var(--ease-out),background .15s,border-color .15s}
:is(.m3-filled-button,.m3-outlined-button,.m3-text-button,.text-button,.icon-button,.select-chip,.catalogue-chip,.button,.load-more,.match-query):active:not(:disabled){transform:scale(.97)}
```

## Objetivo

Mantener la pulsación hacia `scale(.97)` en 160 ms y devolver el control a su tamaño normal en 100 ms. El `transform` sigue usando `var(--ease-out)`. Colores y bordes mantienen sus duraciones actuales de 150 ms. No añadir retraso a la acción ni cambiar el feedback de controles no incluidos en este selector.

## Convenciones del repositorio

- `pwa/src/app.css` ya limita este feedback a `prefers-reduced-motion:no-preference`.
- El teclado cancela explícitamente la transición y la escala en `pwa/src/app.css:948`; conservar esa regla sin cambios.
- El factor `scale(.97)` y `--ease-out` son la respuesta táctil existente; no sustituirlos por otro movimiento.
- El presupuesto de feedback de botón de `AUDIT.md` permite 100–160 ms. La fase de pulsación queda en el extremo de 160 ms y la liberación en 100 ms.

## Pasos

1. En `pwa/src/app.css`, cambia únicamente la duración base de `transform` de `.16s` a `100ms`:

   ```css
   transition:transform 100ms var(--ease-out),background .15s,border-color .15s
   ```

2. En la regla `:active:not(:disabled)` del mismo grupo añade `transition-duration:160ms,.15s,.15s` y conserva `transform:scale(.97)`:

   ```css
   transition-duration:160ms,.15s,.15s;
   transform:scale(.97)
   ```

   El orden de valores debe corresponder al orden de la lista `transform`, `background`, `border-color`.

3. No cambies la regla para `pointer:coarse`, la regla de teclado, el modo de movimiento reducido ni los controles grandes `.native-continue`/`.section-tile`.

## Límites

- No tocar JSX, rutas, acciones, áreas táctiles ni estructura.
- No añadir dependencias ni modificar otras transiciones de la PWA.
- No cambiar el comportamiento si el fragmento fuente difiere del actual: primero reconciliar el selector con la rama que se vaya a implementar.

## Verificación

- **Mecánica**: desde `pwa/`, ejecutar `npm run build` y `npm test`; ambos deben terminar correctamente.
- **CSS**: con movimiento normal, comprobar en DevTools que `transition-duration` para `transform` es `100ms` en reposo y `160ms` mientras el botón está activo. Fondo y borde deben seguir en `150ms`.
- **Interacción**: probar pulsar y soltar repetidamente un botón de acción, una flecha del visor y un chip. La acción debe ocurrir al primer toque; al levantar el dedo, la escala debe asentarse más rápido que al bajarla.
- **Accesibilidad**: activar movimiento reducido y navegación por teclado. No debe verse una escala de pulsación ni una transición asociada al teclado.
- **Hecho cuando**: el feedback visual es más breve al soltar, todos los controles mantienen el tamaño y las acciones actuales y ambas verificaciones de accesibilidad siguen intactas.
