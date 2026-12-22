# 001 — Transición de la Nota
- Estado: ejecutado y comprobado en navegador automatizado. Base: f40ff63. Prioridad: alta. Alcance: NoteEditor.tsx y estilos propios.
## Problema
`pwa/src/NoteEditor.tsx`: `ref.current?.showModal()` abre el diálogo sin transición específica; `onClose()` / `onSaved?.(...)` lo desmontan inmediatamente. La salida requiere conservar las confirmaciones y el borrador, sin demorar la operación de guardado.
## Objetivo y convenciones
Entrada y salida de la superficie como un solo objeto: transform y opacity, 200 ms con `--ease-out: cubic-bezier(.23,1,.32,1)`, sin retrasar interactividad. En teclado inmediato; con movimiento reducido sin desplazamiento, con opacidad discreta. Cancelar o revertir desde el estado actual al interrumpir. La hoja del Estoxo conserva su movimiento y el texto entra junto al contenedor.
## Pasos
1. Mantener el diálogo nativo y sus rutas de guardar, descartar, errores y foco; coordinar solamente el cierre visual.
2. Abrir sin secuenciar hijos. En cerrar/guardar iniciar la salida desde el estado calculado y desmontar al completar; no bloquear la interacción durante apertura.
3. Mantener el borrador, capa modal, restauración de foco, Atrás/Escape y superposición de confirmaciones.
## Verificación
TypeScript, unitarias y Playwright: abrir desde Estoxo y Subliñador, cerrar durante entrada y a los 30/70%, guardar, cancelar, confirmar descarte, reabrir, teclado y movimiento reducido. Revisar grabación fotograma a fotograma y en un teléfono físico cuando esté disponible. No tocar el proyecto Android.
