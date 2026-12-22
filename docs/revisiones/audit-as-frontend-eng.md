# Frontend Engineering Audit: síntomas del móvil de la persona responsable (13 dic 2026)

**Perspective**: Frontend Engineer
**Date**: 2026-12-13
**Plan**: modo repositorio, pwa/src a 0.6.85 (Viewer.tsx, Search.tsx, App.tsx, Archive.tsx, storage.ts)

## Plan Summary
Revisión del código React/TS frente a tres síntomas: tirones, scroll bloqueado al volver del visor a Resultados y nota que no se guarda.

## Files Reviewed
| File | Frontend Role | Risk |
|------|--------------|------|
| App.tsx | Rutas, transición de pantalla, restaurar scroll | Alto |
| Search.tsx | Lista de resultados, caché y scroll propio | Alto |
| Viewer.tsx | Visor (85 KB, un componente) | Medio |
| Archive.tsx | NoteEditor | Medio (arreglado) |
| storage.ts | IndexedDB, `settled()` | Medio (arreglado) |

## Verdict: APPROVE WITH CHANGES

## Critical Issues (Must Fix)
| # | Issue | File(s) | Why It Breaks | Code Fix |
|---|-------|---------|---------------|----------|
| 1 | `settled()` lanzaba un error con una página provisional | storage.ts | Guardar la nota fallaba sin decir por qué | Hecho en 0.6.85: se guarda con el número provisional y la imagen; `settleWork` corrige la clave después |
| 2 | `catch{}` sin variable en NoteEditor | Archive.tsx | Se perdía el motivo del fallo | Hecho en 0.6.85: el aviso añade `e.message` |
| 3 | Search se desmonta bajo el visor | App.tsx `<main>` | Al volver se crean de nuevo las N tarjetas: tarea larga de 253–294 ms (CPU ×4, 80 resultados); en ese rato el toque no mueve la lista | Mantener `<Search>` montado (oculto e `inert`) mientras el visor está encima, o montar la lista por tandas |

## Recommendations
| # | Issue | File(s) | Why | Fix |
|---|-------|---------|-----|-----|
| 1 | Dos restauradores de scroll | App.tsx (useLayoutEffect + ResizeObserver), Search.tsx (doble rAF con `cached.scroll`) | El de Search no se para con un toque y usa otra fuente | Dejar solo el de App (ya se para con touchstart/wheel/key) |
| 2 | `useLayoutEffect` con `getBoundingClientRect` en el aviso de acciones | Search.tsx | Fuerza la maquetación de toda la lista en el commit (121 ms a ×4) | Medir en `requestAnimationFrame` o con anclaje CSS |
| 3 | `html:not(:has(.native-viewer))` | app.css | Invalida la raíz al entrar y salir del visor; en Android no hace nada | Envolver en `@media (pointer:fine)` |

## Nice-to-Haves
| # | Suggestion | Rationale |
|---|------------|-----------|
| 1 | Partir Viewer.tsx (85 KB) en barra, lienzo y panel | Cada cambio de página vuelve a renderizar todo el visor; separado, solo el lienzo |
| 2 | Prueba de nota en página provisional | Hoy el fixture no permite abrir el visor con el índice pendiente |

## Render Path Analysis
- Pasar página: el arrastre escribe `transform` en el DOM por ref (correcto, sin render). Al soltar, `onChange` → `navigate(replace)` → App vuelve a renderizar → todo Viewer vuelve a renderizar una vez por página. Necesario, pero el árbol es grande.
- Volver a Resultados: App cambia de ruta → Viewer se desmonta → Search se monta → `useEffect` aplica la caché (`setData`) → segundo render con N tarjetas → ResizeObserver y doble rAF restauran el scroll. Dos renders completos y una maquetación de la lista entera: es el tirón del vídeo 11 (13–14 s).
- Guardar o quitar: `notify()` de storage avisa a todos los suscriptores, y cada pantalla montada vuelve a leer el snapshot.

## Type Safety Assessment
Tipos estrictos y `tsc --noEmit` limpio. Huecos: `pages:any` en Viewer y `Record<string,any>` en storage (datos de Galiciana sin esquema).

## Verdict Details
- Component Architecture: CONCERNS (Viewer monolítico; Search no sobrevive al visor)
- State Management: PASS
- Type Safety: PASS
- Rendering Performance: CONCERNS (remontaje al volver)
- Bundle Impact: PASS
