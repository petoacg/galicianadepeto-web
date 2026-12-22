# Planes de movimiento pendientes · revisión 0.7.15

La auditoría inicial de `improve-animations` pidió documentar planes, no autorizó por sí sola implementarlos. Los dos hallazgos siguen presentes en el código público 0.7.15 y se conservan aquí para retomar con una base vigente. No se incluyeron en la tanda de estados vacíos/carga/error cerrada el 19 de diciembre.

- [001 — Retorno del feedback táctil](001-asymmetric-press-feedback.md): cambio visual pequeño; mantener el inicio actual y hacer más breve la vuelta al soltar.
- [002 — Centralizar helpers WAAPI](002-centralize-waapi-motion-tokens.md): refactor de mantenimiento; conservar exactamente curvas, duraciones y excepciones.

Antes de ejecutar cualquiera, volver a cotejar los selectores y las llamadas con `origin/main`. Requieren compilación, unitarias y revisión de teclado/movimiento reducido según el propio plan. El Pixel físico le corresponde a la persona responsable.
