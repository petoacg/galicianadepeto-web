# improve-ui · Inicio › Recomendacións da casa (0.7.30)

19 dic 2026. Sólo lectura: no se cambió código. Método: skill `improve-ui` (regla escrita + comprobación en pantalla + una única corrección; máximo 3).

## Lenguaje de diseño
- **Superficie auditada:** Inicio › carrusel «Recomendacións da casa» (`Recomendacions.tsx`, reglas `.house-rec*` de `pwa/src/app.css`), a 320×760 en Chromium móvil emulado, con el simulador de `probas/galiciana.mjs` y dos recomendaciones de prueba.
- **Fuentes de diseño:** `docs/recomendacions-guia-tipografica.md` («Esta guía manda»), `DESIGN.md` (frontmatter `typography.scale-in-use`; «Pulido móvil e instalación (0.6.172)»).
- **Decisiones documentadas:** el texto de la tarjeta de Inicio va en Roboto 14 px, peso 400, color `--reco-voice` (82 % tinta sobre `--muted`), interlineado 1,5, «el mismo estilo en todas partes»; escala de letra 12·14·16·18·20·22·24·28·32, «13 px (→14)»; la 0.6.172 compacta el carrusel «lo necesario» para que «Tal día como hoxe» quede en el primer pliegue a 320×760 y dice expresamente que «la guía de texto, color y enmarque de recomendaciones sigue vigente».
- **Dueños y consumidores:** `.house-rec-note` (l. 1449, la regla de la guía) y `.house-rec-source` (l. 1444-1446, 2180), sobrescritas dentro de la fila por `.house-recs-row .house-rec-note` (l. 2176) y `.house-recs-row .house-rec-source :is(strong,small)` (l. 2178), más específicas.
- **Excepciones explícitas:** sólo la compactación de la 0.6.172 (tamaño y aire), que no cubre el color.

## Hallazgos
| # | Problema | Evidencia | Corrección propuesta | Alcance | Confianza |
| --- | --- | --- | --- | --- | --- |
| 1 | La nota de cada recomendación en Inicio se pinta en tinta plena, no en la voz del admin. | Guía tipográfica, fila «Texto de la tarjeta de Inicio»: color `--reco-voice`, «el mismo estilo en todas partes». La 0.6.172 mantiene vigente el color de la guía. `app.css:2176` pone `color:var(--ink)` y gana a `app.css:1449` por especificidad. Estilo calculado: `rgb(240,240,235)` (= `--ink`) en vez de `--reco-voice` (≈ `rgb(231,232,227)`). En el visor el comentario sí usa `--reco-voice` (`app.css:1488`), así que hoy Inicio y visor no hablan igual. | Quitar `color:var(--ink)` de `.house-recs-row .house-rec-note` (`app.css:2176`) para que herede `--reco-voice` de `.house-rec-note`. | Inicio, carrusel; claro y oscuro | Alta |
| 2 | La obra y la fecha bajo cada recomendación salen a 13 px, fuera de la escala. | `DESIGN.md`, frontmatter: escala sin 13 px («13 px (→14)»). `app.css:2178` usa `var(--sp-13,.8125rem)`; `--sp-13` no está definida, así que pinta 13 px (calculado: `13px/18.2px 500`). Gana a `app.css:2180` (`--md-body-m`, 14 px). Con 14 px la fila crece ~1 px por línea; «Tal día como hoxe» empieza hoy en y=550 de 760, así que el primer pliegue de la 0.6.172 se conserva. | En `app.css:2178`, cambiar `var(--sp-13,.8125rem)` por `var(--sp-14,.875rem)`. | Inicio, carrusel | Media-alta |

## Mejorar primero
El hallazgo 1: contradice una regla fijada en la guía y la 0.6.172 la dejó vigente a propósito; la corrección es un borrado de una declaración, sin cambio de tamaño ni de maquetación.

## Descartados
- Interlineado 1,4 de la nota en el carrusel (guía: 1,5): podría ser parte de la compactación de la 0.6.172; sin prueba de que no lo sea, la corrección sería inventar intención.
- 13 px en la cápsula (`app.css:2370`) y en el Estoxo a menos de 360 px (`2324`, `2334`): la Mesa compacta (0.6.193) permite adaptar controles en tamaños pequeños y la cápsula está fuera de lo que se toca sin pedirlo.
- Línea de enmarque (ocre `#A98230`, 1,5 px, rayas 5/4, halo `#F4EFE3` al 50 %): cumple (`Recomendacions.tsx:198`, `app.css:1459-1469`).

## Límites
Sin teléfono físico; datos simulados; sólo Chromium. Las dos correcciones tocan color o tamaño de letra de Inicio: aunque vuelven a lo escrito, las decide la persona responsable.
