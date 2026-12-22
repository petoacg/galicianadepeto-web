# 002 — Unificar las curvas y duraciones WAAPI

- **Estado**: PENDIENTE — auditoría de solo lectura; este encargo no implementó el plan
- **Commit de la auditoría local**: `67d25fb`
- **Base pública verificada para retomarlo**: PWA `0.7.15`, fuente `4f3c2f7`, compilación `554a2aa`
- **Gravedad**: LOW
- **Categoría**: Coherencia y tokens
- **Alcance estimado**: 7 archivos fuente y 1 módulo pequeño

## Problema

Las duraciones CSS residen en tokens, pero cuatro módulos implementan por separado la misma lectura de duración; varias animaciones WAAPI repiten como literal la curva que `app.css` ya declara como `--ease-out`. Si una curva cambia, las animaciones imperativas pueden quedarse atrás.

Ejemplos actuales:

`pwa/src/App.tsx:38-39`:

```ts
const EASE_OUT='cubic-bezier(.23,1,.32,1)';
function motionMs(token:string,fallback:number){const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));return Number.isFinite(value)?value:fallback}
```

`pwa/src/FolderSheet.tsx:16`:

```ts
const motionDuration=(token:string,fallback:number)=>{const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));return Number.isFinite(value)?value:fallback};
```

`pwa/src/NoteEditor.tsx:12`:

```ts
const motionDuration=(token:string,fallback:number)=>{const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));return Number.isFinite(value)?value:fallback};
```

`pwa/src/Viewer.tsx:89` contiene la misma función `motionDuration`.

Las curvas de salida repetidas aparecen en `pwa/src/App.tsx`, `pwa/src/NoteEditor.tsx`, `pwa/src/Viewer.tsx`, `pwa/src/Clipping.tsx`, `pwa/src/Loupe.tsx` y `pwa/src/components.tsx`. En cambio, el token global ya está definido en `pwa/src/app.css` como `--ease-out:cubic-bezier(.23,1,.32,1)`.

## Objetivo

Crear `pwa/src/motion.ts` para leer de un solo lugar duraciones CSS y la curva WAAPI `--ease-out`, conservando exactamente los valores y resultados actuales. Usar sus funciones en los cuatro componentes que duplican la lectura de duración y en las animaciones imperativas que repiten la curva de salida. Mantener la curva especial de zoom del visor (`cubic-bezier(.32,.72,0,1)`) y `--ease-drawer` sin cambios: cumplen otro propósito.

## Convenciones del repositorio

- Los valores visuales viven en `pwa/src/app.css`: `--ease-out`, `--ease-drawer`, `--motion-route`, `--motion-sheet`, `--motion-handoff` y `--motion-note`.
- Las hojas leen duraciones CSS al usarlas, como `motionDuration('--motion-sheet-exit',220)` en `pwa/src/FolderSheet.tsx`.
- Las animaciones WAAPI existentes reciben curvas CSS completas y duraciones en milisegundos. La función debe entregar la curva computada, no la expresión `var(...)`.

## Pasos

1. Crear `pwa/src/motion.ts` con estas funciones sin dependencias:

   ```ts
   const EASE_OUT_FALLBACK='cubic-bezier(.23,1,.32,1)';

   export function motionDuration(token:string,fallback:number):number{
    const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));
    return Number.isFinite(value)?value:fallback;
   }

   export function motionEaseOut():string{
    const value=getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim();
    return value||EASE_OUT_FALLBACK;
   }
   ```

2. En `App.tsx`, importa ambas funciones; elimina `EASE_OUT` y `motionMs`; usa `motionDuration` para `--motion-viewer-arrival`, `--motion-route-tab` y `--motion-route`, y `motionEaseOut()` en las animaciones de vuelo y ruta.

3. En `FolderSheet.tsx`, `NoteEditor.tsx` y `Viewer.tsx` elimina los helpers locales y sustituye las lecturas `motionDuration(...)` por la importación. Conserva todos los tokens, valores de reserva y exclusiones de teclado/movimiento reducido.

4. En `NoteEditor.tsx`, `Viewer.tsx`, `Clipping.tsx`, `Loupe.tsx` y `components.tsx`, sustituye únicamente los literales idénticos a `cubic-bezier(.23,1,.32,1)` usados como curva estándar de salida por `motionEaseOut()`.

5. Revisa las llamadas resultantes: conserva `ease-out` de movimiento reducido en `Clipping.tsx`, conserva el spring de `Clipping.tsx`, conserva `cubic-bezier(.32,.72,0,1)` en el asentamiento del zoom del visor y conserva `var(--ease-drawer)` en la transición CSS de la hoja.

## Límites

- No cambiar valores de duración, curvas, física de gestos, secuencias de capas ni reglas de `prefers-reduced-motion`.
- No importar `motion.ts` en código que se ejecute fuera del navegador; actualmente estos componentes ya acceden al DOM.
- No modificar reglas de CSS ni mover los tokens fuera de `app.css`.
- Si una llamada literal a `.23,1,.32,1` tiene una finalidad distinta a la curva estándar de salida, conservarla y documentarla; no sustituirla automáticamente.

## Verificación

- **Mecánica**: desde `pwa/`, ejecutar `npm run build` y `npm test`; ambos deben pasar.
- **Importaciones**: confirmar que `App.tsx`, `FolderSheet.tsx`, `NoteEditor.tsx`, `Viewer.tsx`, `Clipping.tsx`, `Loupe.tsx` y `components.tsx` compilan y no conservan una definición local de `motionDuration`/`motionMs` ni una curva estándar copiada fuera de `motion.ts`.
- **Comportamiento**: inspeccionar las curvas y duraciones de entrada del visor, las rutas, la Nota, el recorte, la lupa y la vieira. Sus tiempos y curva deben coincidir con `app.css` y conservar sus excepciones deliberadas.
- **Movimiento reducido y teclado**: repetir la inspección con `prefers-reduced-motion: reduce` y `data-input=keyboard`; no deben aparecer desplazamientos automáticos nuevos.
- **Hecho cuando**: todas las animaciones estándar leen la curva compartida, los tokens CSS siguen siendo la fuente de valores, y no cambian la sensación, las duraciones ni los gestos actuales.
