# 003 — Traspaso de Estoxo a herramientas
- Estado: ejecutado y comprobado en navegador automatizado. Base: f40ff63. Prioridad: media. Alcance: Viewer.tsx / hoja existente si la prueba confirma un salto evitable.
## Problema
`pwa/src/Viewer.tsx:691-700` usa `setKit(false)` junto a las acciones; esto desmonta Estoxo inmediatamente. La hoja existente tiene gestos, resorte y reversión ya implementados en `FolderSheet.tsx:23-103`.
## Objetivo
Coordinación sin espera ni pérdida de pulsaciones, con el objeto destino como protagonista, usando la curva existente `--ease-drawer: cubic-bezier(.32,.72,0,1)` y 200 ms donde proceda. El menú nativo Compartir y la respuesta a acciones inmediatas no esperan animaciones.
## Pasos
1. Inspeccionar todas las herramientas y distinguir acciones instantáneas de nuevas capas.
2. Mantener el gestor modal existente y evitar vistas dobles accesibles o capas que bloqueen el toque; no reemplazar su física de arrastre.
3. Aplicar solo cambios verificables compatibles con guardar, foco, Atrás y el documento; si no se puede garantizar, dejar constancia y no introducir una solución que pierda acciones.
## Verificación
Probar apertura, cierre y cambio durante entrada/salida; Escape/Atrás, teclado, reduced motion, foco y cada herramienta, con grabación fotograma a fotograma y prueba física pendiente.
