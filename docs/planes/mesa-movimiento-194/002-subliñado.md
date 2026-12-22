# 002 — Continuidad del Subliñador
- Estado: ejecutado y comprobado en navegador automatizado. Base: f40ff63. Prioridad: media. Alcance: Passages.tsx y estilos propios.
## Problema
`pwa/src/Passages.tsx` monta de golpe instrucciones y `.research-context`; `pwa/src/app.css:2247` cambia de modo con `display:none`. El documento y la selección no deben moverse ni retrasarse.
## Objetivo
Transición de entrada breve sobre contenido de nueva aparición cuando evita un salto, 150 ms con `--ease-out: cubic-bezier(.23,1,.32,1)` y propiedades opacity/transform. Ninguna secuencia de botones ni espera para tocar; no animar la altura de búsqueda. Movimiento reducido sin traslación; teclado inmediato.
## Pasos
1. Mantener la selección y los borradores montados al abrir Nota y cita.
2. Tratar la cápsula como un objeto y evitar animaciones en cada acción frecuente o sobre el papel.
3. Verificar selección, añadir/quitar, cita/nota, Entera, guardar y cancelar sin pérdida de estado.
## Verificación
Pruebas de visor en 320/412 px, teclado, textos ampliados, movimiento reducido, interrupción a 30/70% y observación fotograma a fotograma. Mantener física nativa.
