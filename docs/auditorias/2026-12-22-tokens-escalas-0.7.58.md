# Tokens de app.css y escalas de DESIGN.md · 0.7.58 · 22 dic 2026

Ejecuta el punto «P2 tokens» de la [auditoría Unmistakable](unmistakable-pwa-0.7.55-2026-12-22.md). Versión, SHA y respaldo: [traspaso](../traspaso.md). Reglas resultantes: [DESIGN.md](../../DESIGN.md) › «Escalas».

## Qué opinó cada skill y qué eligió la persona responsable

Emil no tiene escrita una escala de iconos, espacios ni radios: sus respuestas aplican su criterio general. Las de Impeccable salen de su guía de layout y las de UI UX Pro Max, de su base de reglas.

| Pregunta | Elección de la persona responsable | UI UX Pro Max |
|---|---|---|
| Iconos | 18 con texto y 24 solos (Emil) | De acuerdo: pide tamaños fijos por función |
| Espacios | De 4 en 4; de miniatura a texto, 16 (layout) | De acuerdo con el ritmo 4/8; no contempla los 2 y 6 |
| Radios | 16 en Estoxo y 12 en Recortar (Emil) | De acuerdo, por coherencia entre iguales |
| Letra | 13 a 14 y 11 a 12 (Emil) | De acuerdo: 12 como mínimo |

## Revisión de UI UX Pro Max antes del push

- Iconos: tamaños por función y limitados por el tipo `IconSize`. Correcto.
- Ritmo: 4/8 fuera del visor. Quedan 2 y 6 en lo pequeño, decisión de la persona responsable.
- Zonas de toque a 320 px en seis pantallas (Inicio, Buscar, Resultados, Explorar, Gardados y Acerca de): ningún control nuevo por debajo de 44 px. Los dos que salían ya salían en la versión publicada.
- Desbordes: ninguno nuevo a 320 ni a 412 px.
- Contraste: la paleta no cambia.

## Pruebas

- Primer cambio (variables): al sustituir cada variable por su valor sale el CSS anterior, y los estilos calculados de 21 pantallas a 412 px coinciden.
- `probas/`: 304/304 sobre el código publicado. Unitarias: 112/112. Tipos: sin errores.
- Dos rondas anteriores, con cambios a medias, dieron 303/304 cada una: `mesa-claridade.spec.mjs:89` y `fluidez.spec.mjs:30`. Las dos pasaron después; se tratan como intermitentes.
- Todo con Chromium emulando un móvil y Galiciana simulada. Falta verlo en un teléfono físico.

## Lo que sigue avisando el detector

- UNM-30 (38 hex): casi todos son definiciones de variables por tema, máscaras y sombras.
- UNM-48 y UNM-49 (radios y espacios): las excepciones de DESIGN.md, sobre todo de la Mesa y el visor.
- UNM-14 (8 tamaños de letra): la escala vigente, aprobada.
- UNM-54 (4 tamaños de icono en `Archive.tsx`): 16, 18, 24 y 48, cada uno con su función.

## Hallazgo resuelto en la 0.7.59

A 320 px, en «Reorganizar», un nombre corto de cartafol como «Prensa» se parte en dos líneas. Ya pasaba en la 0.7.57. En la 0.7.59, por debajo de 360 px la fila de reorganizar oculta la miniatura y el nombre gana ese sitio.
