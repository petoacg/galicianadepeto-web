# Design Engineering Audit: la PWA instalada, pantalla por pantalla

**Perspective**: Design Engineer
**Date**: 2026-12-14
**Plan**: sin plan; auditoría del estado publicado (0.6.112, `8942c8d`) «en cada detalle de la PWA instalada». Sólo informe, no se ha cambiado código.

## Plan Summary

La app ya está muy cerca de su propio sistema de diseño: los colores salen de tokens, la tipografía es la del sistema, el movimiento se rinde a «reducir movimiento» y el foco con teclado se ve. Lo que queda es deriva pequeña y localizada (texto de 11 px, escalas de radio y de tamaño de letra que ya no coinciden con lo que dice `DESIGN.md`), no problemas de diseño de fondo.

Adaptación de la skill: aquí no hay oklch, `globals.css` ni Tailwind. Se ha leído contra `pwa/src/app.css` (2065 líneas), los tokens de `DESIGN.md` y la escala 8/12/16/cápsula. La decisión de `DESIGN.md` (paleta fijada, cápsula opaca del visor, física del visor, vieira, tipografía del sistema) no se cuestiona.

## Cómo se ha medido (y qué no)

- Inventario estático con postcss sobre `app.css`.
- Sonda de Playwright a 412×860, oscuro y claro, 8 pantallas, reglas `display-mode: standalone` activadas a mano: objetivos táctiles, contraste de texto, texto < 12 px, desbordes, animaciones.
- Pasada propia de esta sesión: 402 paradas de Tab (8 pantallas × 2 temas), área táctil efectiva con `elementFromPoint` (cuenta los `::before` ampliados), `getAnimations()` con `prefers-reduced-motion: reduce` al cargar, en reposo, al cambiar de pestaña y en el visor, y contrastes calculados a mano de bordes e iconos.
- **Sin verificar**: Pixel real, TalkBack, VoiceOver, Safari/iPhone, 320 y 360 px (sólo se midió 412), letra al 115 %, el aspecto del pulgar sobre cada zona táctil.
- **Limitación de las capturas**: el modo instalado se simula con CSS, no con `display-mode` real. En `dis-*-inicio.png` aparece la franja «Instala a aplicación», que en la app instalada de verdad no existe (la oculta JS). No cuenta como defecto.

## Files Reviewed

| File | Visual Role | Risk |
|------|-------------|------|
| `pwa/src/app.css` | Todo el estilo: tokens, barras, chips, estante, visor, movimiento | Medio: 2065 líneas, capas superpuestas (reglas viejas en una sola línea de ~3 KB, líneas 248-253, y capas nuevas encima) |
| `DESIGN.md` | Reglas decididas | Bajo; la tipografía de su frontmatter ya no describe lo que se usa |
| 20 capturas (`dis-{dark,light}-*.png`) | Estado visual de 10 pantallas | Ver abajo |
| `probe.json` + mediciones de esta sesión | Datos medidos | Ver «Cómo se ha medido» |

## Verdict: APPROVE WITH CHANGES

Nada bloquea compartirla. Hay un arreglo barato con efecto real (el texto de 11 px; la zona táctil de Explorar era un falso positivo, ver R1) y una limpieza de coherencia (tamaños de letra y radios) que conviene decidir contigo antes de tocar.

## Critical Issues (Must Fix)

| # | Issue | File(s) | Impact | Fix |
|---|-------|---------|--------|-----|
| — | Ninguno. No hay contraste de texto fallido, ni desborde horizontal, ni elemento interactivo sin foco visible, ni animación de layout con «reducir movimiento» | — | — | — |

## Recommendations

| # | Issue | File(s) | Why | Fix |
|---|-------|---------|-----|-----|
| R1 | ~~Enlaces de sección de Explorar con zona táctil de 24 px~~ **RETIRADO: falso positivo.** Vuelto a medir con el enlace en pantalla: `Coleccións` y `Índices do catálogo` tienen 56 px efectivos y `Hemeroteca` 64. La primera medición los tenía fuera de pantalla (`elementFromPoint` devuelve null allí). Texto original: enlaces de sección de Explorar con zona táctil de 24 px (`Coleccións`, `Índices do catálogo`; `Hemeroteca` sí llega a ~54 porque su cabecera lleva descripción debajo). El `::after{inset:0}` del enlace sólo estira hasta la caja de la cabecera, que aquí es el propio `h2`. Medido: 89×24 y 158×24 sin ampliar | `app.css:1776-1779` (`.explore-part-link`, `.explore-part-head`) | Es el único objetivo táctil real por debajo de 44 px, y es la puerta a colecciones y catálogo. `DESIGN.md` pide 48 px para la acción primaria; estos son navegación secundaria, pero 24 px en el pulgar falla | Dar a `.explore-part-head` un `min-height:48px` (o `padding-block` que sume 48) para que el enlace estirado cubra eso. Sin cambio visual si se compensa con margen |
| R2 | **Texto de 11 px**: las décadas de la línea del tiempo (1800…2020), tokens `--md-label-s`. Es lo único que hay bajo 12 px en las 22 pantallas medidas | `app.css:226` (token) y `:1925` (`.timeline-year>small`) | Son la única referencia numérica de la línea; con la letra del sistema al 100 % ya es pequeño y con la edad media de quien busca hemeroteca, más. El contraste sí pasa (`--muted`) | Subir `--md-label-s` a 12 px o dar a `.timeline-year>small` 12 px con su propio `line-height`. Comprobar que dos décadas contiguas no se pisan a 320 px (cada barra mide 6 px + 4 de hueco: etiquetas cada 10 barras = 100 px, sobra) |
| R3 | **Escala tipográfica documentada ≠ usada.** `DESIGN.md` declara cuatro tamaños (32/22/16/14). El CSS usa 41 valores distintos en 256 declaraciones, escritos de dos maneras (`var(--sp-N, fallback)` con y sin espacio) y con fraccionarios fuera de escala: `.9rem`, `.95rem`, `1.05rem`, `1.075rem`, `1.1rem`, `1.2rem`, `1.3rem`, `1.9rem` y 15 px ×3 | `app.css` (p. ej. `:248` `.destination small{.95rem}`, `.destination strong{1.075rem}`, `.continue strong{1.1rem}`, `.work-title{1.2rem}`) | La mayoría vive en pantallas viejas (`.destination`, `.continue`, `.work`) que probablemente ya no se ven (ver R5). Si se ven, los saltos de 0,05 rem no se perciben pero ensucian el sistema | Primero decidir qué manda: **o** se actualiza el frontmatter de `DESIGN.md` con la escala Material que ya usa el CSS (11/12/14/16/22/24/32), **o** se redondean los fraccionarios a ella. Hacerlo con `/impeccable` o a mano, tras confirmar con la sonda que cada clase sigue en uso |
| R4 | **Radios fuera de la escala 8/12/16/cápsula**: 22 valores distintos. Mirados uno a uno: intencionados (concéntricos con un hijo de 12-16 px, o Material) → 6 px miniaturas del estante dentro de tarjeta de 12; 4 px del snackbar; 3 px de la barra de desplazamiento y de los años; 18 px del botón del snackbar (36 px de alto = cápsula); 22 px del pastillón de la barra inferior (44 px = cápsula). **Deriva probable**: 10 px (`.archive .toolbar .button[aria-pressed]`, línea 253), 7 px (`.skeleton-line`), 6 px en el anillo de foco de `.on-this-day-card` y `.day-page-issue` (el anillo debería seguir el radio de la tarjeta, que es 12-16) | `app.css:253, 856, 1143, 1310` | El anillo de foco con 6 px sobre una tarjeta de 16 se ve «cortado» en las esquinas. El resto es invisible | Cambiar sólo los dos `outline` de `:focus-visible` (1143, 1310) al radio de su tarjeta y comprobar con Tab en las dos pantallas. Dejar el resto |
| R5 | **Capas de CSS viejo bajo las nuevas.** `app.css` lleva clases de la primera versión (`.destination`, `.continue`, `.work`, `.hit`, `.modal`, `.restore-controls` a 10 px) que la sonda no ha visto en pantalla. No es un fallo visible, pero es donde se esconde la deriva de R3 y R4 | `app.css:248-255` | Cada línea de 3 KB mezcla 30 reglas; cualquier retoque es a ciegas | Pasar `inventario-css.mjs` contra las clases que `pwa/src/*.tsx` aún usa y marcar las huérfanas. No tocar hasta que digas |
| R6 | **Contorno de campo y de tarjeta de acción débil.** `--md-outline-variant` (354B5C sobre 101A23 = **1,94:1** en oscuro; C3CAD1 sobre F1F5F9 = **1,51:1** en claro) es el borde del bloque «Novo cartafol» y el color de las barras no seleccionadas de la línea del tiempo. El campo de búsqueda no lleva borde: sólo `--muted-surface` (20313F) sobre canvas = **1,32:1**. WCAG 1.4.11 pide 3:1 para el límite de un control cuando es lo único que lo identifica | `app.css:1921` y fila de «Novo cartafol» | En la práctica el control se reconoce por su etiqueta y su icono (la lupa, la «?»), por eso no es crítico; sí lo es para baja visión en claro | Sólo si lo decides: usar `--md-outline` (5,7:1 oscuro, 4,1:1 claro) en el borde de «Novo cartafol». El campo de búsqueda es una decisión de `DESIGN.md` («un solo buscador»); no se toca sin preguntar |

## Nice-to-Haves

| # | Suggestion | Rationale |
|---|------------|-----------|
| N1 | Dos literales de color en `app.css` marcados por el inventario como «iguales a un token» (`#253746`, `#ffb4ab`) son sólo el **fallback** de un `var(--md-outline-variant, …)` y `var(--md-error, …)`; no se aplican nunca porque el token existe. Se puede dejar | Evita «arreglar» algo que no está roto |
| N2 | Tres sombras con color propio sin token (`.crop-dim` rgba(28,26,23,.55), `.clip-card`, `.loupe`) | Una variable `--shadow-clip` bastaría; no tiene efecto visible |
| N3 | Una sola grabación con `prefers-reduced-motion`: sigue habiendo `opacity` a 120-160 ms (fundido de `main`, `gdp-fade-in` del visor, ripple, tip de Resultados). Es lo que `DESIGN.md` manda («sólo funde») | Informativo; no es fallo |
| N4 | `.viewer-bibliography-wrap` anima `grid-template-rows` (layout), con comentario de que con reducir movimiento sólo funde. No salió en la sonda porque el visor no la abre sola | Revisar con el panel abierto si algún día se nota un tirón en el Pixel |
| N5 | Switch `.m3-switch` 52×32 y chips de Axustes (40 px de alto): **no son fallo**. El switch está dentro de `label.m3-switch-row` con 56 px de alto; los chips llevan `::before{inset:-8px 0}` y miden ~54 px de zona efectiva. Lo mismo el botón «Instalar» (48), la lupa del buscador (48) y el ejemplo de «Como buscar» (48) | Evita volver a listarlos como fallos |

## Design System Compliance

- **Tokens de color**: muy bien. De 34 literales de color en declaraciones, 28 son negros/blancos translúcidos (sombras, velos, máscaras), 2 son fallbacks de variable (N1) y 4 propios sin token (N2). Todo lo demás son variables. No hay hex sueltos en componentes.
- **Oscuro y claro**: paridad correcta en las 10 pantallas medidas. Contraste de texto, 0 fallos con el método de la sonda; la lectura a ojo de las capturas no encuentra nada que la medida se pierda. **No hay texto sobre imagen ni sobre degradado** (los pies de «Tal día como hoxe» y las tarjetas de Gardados van debajo de la miniatura; los degradados son sólo máscaras de desvanecido y fondo de barra), así que la limitación de la sonda con `background-image` no esconde nada aquí.
- **Espaciado**: 4·8·16·24·32 y margen de 20 respetados en las capturas; los bloques de Gardados, Explorar, Axustes y Copia empiezan en 20 px.
- **Tipografía**: ver R3. Es la mayor distancia entre lo documentado y lo real, y es de documentación tanto como de código.
- **Radios**: ver R4. La escala se cumple en tarjetas, campos y botones; la deriva es de anillos de foco y detalles.
- **Movimiento**: 59 transiciones, 42 animaciones y 18 `@keyframes`; 30 bloques `prefers-reduced-motion`. Medido en runtime con «reducir movimiento»: lo que queda animado es sólo `opacity` (fundido de `main` 150 ms, `gdp-bar-edge` sobre el scroll, ripple, fundido del visor). **Nada de `transform` ni de layout.**
- **Foco**: 16 reglas `:focus-visible`. 402 paradas de Tab, 0 sin indicador visible una vez descartados 14 falsos positivos de la sonda (en los enlaces de sección de Explorar, la línea del tiempo y los campos de búsqueda, el anillo lo dibuja el contenedor con `:has(…:focus-visible)` o `:focus-within`, no el propio elemento). El anillo de Hemeroteca (captura `/tmp/ux/foco-dark-link-foto.png`) cubre el bloque entero, con 2 px de `--primary` y `outline-offset:4px`: bien.
- **Hover**: sólo con `(hover:hover) and (pointer:fine)`. El pulgar nunca deja un hover pegado. Correcto.

## Visual State Coverage

Leyenda: ✔ medido o visto; ○ por reglas del CSS, no probado en runtime; — no aplica. Hover sólo cuenta con puntero fino (prioridad 3).

| Component/Element | Hover | Focus | Active | Disabled | Loading | Empty | Error | Dark Mode |
|-------------------|-------|-------|--------|----------|---------|-------|-------|-----------|
| Botón relleno / contorneado (m3) | ○ | ✔ | ✔ ripple | ○ | ○ | — | — | ✔ |
| Chips (Idioma, Tema, Materias…) | ○ | ✔ | ✔ | — | — | — | — | ✔ |
| Interruptor m3 | ○ | ✔ | ✔ | ○ | — | — | — | ✔ |
| Campo de búsqueda (`ClearableField`) | ○ | ✔ vía contenedor | ✔ | — | — | ✔ vacío | ✔ (texto de error) | ✔ |
| Tarjeta de obra (Resultados) | ○ | ✔ | ✔ | — | ✔ esqueleto | ✔ «sen resultados» | ✔ «Reintentar» | ✔ |
| Estante de Gardados + filas de cartafol | ○ | ✔ | ✔ | — | — | ✔ | — | ✔ |
| Diálogos y hojas (Gardar en, Nota) | — | ✔ foco atrapado | ✔ | ○ | — | — | ✔ | ✔ |
| Snackbar («Desfacer») | — | ✔ foco al botón con teclado | ✔ | — | — | — | — | ✔ |
| Menús ⋮ | ○ | ✔ | ✔ | — | — | — | — | ✔ |
| Píldora «Arriba» | — | ✔ | ✔ | — | — | — | — | ○ |
| Barras (arriba / abajo) | — | ✔ | ✔ | — | — | — | — | ✔ opacas |
| Barra inferior (pestañas) | ○ | ✔ | ✔ | — | — | — | — | ✔ |
| Visor + controles | ○ | ✔ | ✔ | ○ | ✔ esqueleto | — | ✔ | ✔ siempre oscuro por diseño |
| Línea del tiempo (Explorar) | ○ | ✔ | ✔ | — | ○ | — | — | ✔ |
| «Tal día como hoxe» (tarjetas) | ○ | ✔ (radio 6, ver R4) | ✔ | — | ✔ | ✔ | — | ✔ |

## Verdict Details

- Design Token Fidelity: **PASS** (la deriva es de documentación, R3)
- Visual State Coverage: **PASS** (con un componente «CONCERNS» por zona táctil: R1)
- Dark Mode Parity: **PASS**
- Animation Quality: **PASS** (sólo opacity en reduced motion; N4 pendiente de ver en el Pixel)
- Visual Consistency: **CONCERNS** (R3 escala de letra, R4 anillos de foco con 6 px, R2 11 px)

## Qué se ha comprobado y se descarta como fallo

- Los «40 px de alto» de chips, switch, «Instalar», lupa y ejemplo de «Como buscar» no son fallos: la zona táctil efectiva medida es de 48 a 56 px.
- Los 14 «sin foco visible» de la sonda del teclado eran falsos positivos por medir el hijo en vez de su contenedor.
- El texto gris sobre imagen que se temía en las miniaturas no existe.

## Qué queda sin verificar

Pixel 10 con el dedo, TalkBack, 320/360 px y letra al 115 % (sólo se midió 412 y 100 %), iPhone/Safari, el aspecto real de la franja «Instala a aplicación» en la app instalada de verdad (sólo se activó con CSS) y el panel de bibliografía del visor abierto (N4).

## Aplicado el 14 dic («Todos»)

| # | Resultado |
|---|-----------|
| R1 | Nada que arreglar (falso positivo) |
| R2 | `--md-label-s` 11 → 12 px |
| R3 | Documentado en `DESIGN.md` (`scale-in-use`); código sin redondear para no mover pantallas aprobadas |
| R4 | Anillo de `.on-this-day-card` a 8 px; `.day-page-issue` queda en 6 (miniatura de 4 px) |
| R5 | Sólo listado, no borrado: la comprobación por texto da 8 posibles huérfanas (`Tile`, `archive-bulk`, `catalogue-collections`, `catalogue-query-field`, `folder-sheet-done`, `history-off`, `search-go`, `ts`) pero hay clases que se construyen en ejecución (`catalogue-${screen}`), así que no es fiable para borrar |
| R6 | Borde de la tarjeta vacía «Novo cartafol» con `--md-outline`; barras de la línea del tiempo y campo de búsqueda sin tocar |
