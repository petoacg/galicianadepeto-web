# Seguimiento de la crítica móvil · PWA 0.6.147

La crítica de la 0.6.146 permanece como línea de base en `2026-12-17-critica-pwa-0.6.146.md`. La persona responsable pidió resolver los 14 hallazgos y publicar un único lote. Código fuente `602bc8d`, compilación de Pages `bf1034d`. Publicación verificada el 17 de diciembre de 2026.

| Hallazgos | Cambio publicado | Verificación |
|---|---|---|
| F1, F7 | Resultados indica años, tema y otros filtros aplicados. «Quitar filtros» conserva las palabras. En el formulario también se pueden quitar todos. | Chromium aislado con consulta «Ponte», años 1910–1920 y Sucesos. |
| F2, F5 | Historial nombra las búsquedas por periodo cuando no hay palabras y muestra lugar, tema y años en el resumen y las acciones. | Revisión de componentes y suite de navegación. |
| F3 | Consulta y contador se reparten el ancho disponible. Los botones de coincidencias conservan su posición. | Capturas y medidas a 320, 360, 390 y 412 px, con escala tipográfica del 100 % y 115 %. |
| F4, F6, F8 | El vacío de Catálogo tiene su propio mensaje. El formulario explica que el tema necesita otro criterio y el año inválido recibe el foco al intentar guardar. | Suite de navegación y verificación de estados en Chromium. |
| F9, F10 | La entrada a Historial usa el mismo nombre que su destino. Aviso legal conserva el texto y elimina un título repetido. | Suite de navegación y revisión del contenido. |
| F11 | El trazo de la vieira vacía tiene un mínimo legible en pantallas de alta densidad. | Estilos y emulación móvil. La percepción real queda para la persona responsable en Pixel 10. |
| F12 | El calendario ofrece un campo de fecha visible y cancelable cuando falta el selector nativo. | Chromium con `showPicker` desactivado sin salir de Explorar. |
| F13 | Admin informa qué miniatura prepara y cuándo envía la lista. | Prueba del flujo de publicación con datos simulados. Falta la comprobación en la sesión real del admin. |
| F14 | Las portadas pendientes en «Ver ese día» y la cabecera de Explorar usan la pauta de respiración, con movimiento reducido estático. | Revisión de estados, CSS y pruebas de navegación. Falta la comprobación perceptiva en Pixel 10. |

Pasaron 65 pruebas unitarias y 146 pruebas de navegación. Una prueba fue omitida porque falta el fichero externo de referencia ALTO. TypeScript, compilación y `layout_apply.py` pasaron. GitHub Actions «Publicar» y Pages terminaron correctamente. El HTML, el service worker y el archivo JavaScript de la 0.6.147 se comprobaron en producción.

La versión móvil física solo la prueba la persona responsable. La prueba de navegador no mide TalkBack ni tiempos de carga reales del Pixel. Se conservaron los cambios ajenos ya presentes en `docs/traspaso.md` y en otra auditoría sin incorporarlos a esta publicación.
