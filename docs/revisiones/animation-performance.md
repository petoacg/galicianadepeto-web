# Animation performance — 13 dic 2026

| Elemento | Motor | Propiedades | Cuándo |
|---|---|---|---|
| Llegada de pantalla (`#main`) | WAAPI | opacity, transform | cambio de ruta (hilo ocupado) |
| Barra inferior al volver del visor | WAAPI | opacity | cambio de ruta |
| Arrastre de página | estilo por ref | transform | dedo |
| Rebote y paso de página | WAAPI | transform | soltar |
| Zoom (doble toque) | WAAPI | transform + `width` al final | toque |
| Recorte, lupa, ripple, vieira | WAAPI | transform, opacity, fill-opacity | toque |
| Bibliografía | CSS | grid-template-rows (acordeón medido) | toque |

Ninguna `transition: all`, ningún `will-change`, ningún blur animado.

**Volver a Resultados**: App.tsx `withTransition`
Causa: hilo ocupado. La animación es solo de opacity, pero su primer fotograma espera a la tarea larga de 253–294 ms (montar N tarjetas).
Arreglo: no está en la animación. Hay que quitar el trabajo (mantener Resultados montado).
Verificado: con medición (CPU ×4, 80 resultados, Chromium emulado).

**Pasar página**: Viewer.tsx
Causa: ninguna en el código. Arrastre por ref, WAAPI con transform.
Verificado: 0 fotogramas >34 ms y 0 tareas largas a ×4, con páginas simuladas pequeñas. Los escaneos reales necesitan grabación en el dispositivo.
