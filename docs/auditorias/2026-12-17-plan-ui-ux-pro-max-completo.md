# Plan de revisión móvil con ui-ux-pro-max

## Encargo

Partir de la PWA publicada 0.6.152 y de PRODUCT.md, DESIGN.md y la guía de recomendaciones. Priorizar la PWA instalada, navegador móvil y pantalla completa. Sólo la persona responsable hace pruebas en el Pixel 10; registrar por separado las comprobaciones físicas pendientes. No modificar datos reales ni la pasarela durante las pruebas.

## Ejecución

1. Reproducir y arreglar el acceso desde Inicio › Gardado hai pouco › Ver todos: mantener la lista de todo lo guardado, permitir ir a la vista general desde la pestaña Gardados y comprobar Atrás, carpetas, filtros y conservación de datos. Consultar navegación previsible en ui-ux-pro-max.
   Añadido por la persona responsable durante la ejecución: investigar el sorteo «Un número ao chou» y ampliar su alcance a la Hemeroteca real; comprobar carga, fecha, portada, conservación al volver, errores y funcionamiento sin conexión.
2. Revisar por prioridad accesibilidad, interacción táctil y rendimiento: nombres accesibles, foco, contraste y lector de pantalla; objetivos de toque, gestos y zonas del sistema; LCP, imágenes, carga inicial y apertura del visor. Medir sin empeorar la velocidad existente. Aplicar `fixing-accessibility`, `gestures`, `mobile-native`, `lighthouse` y `performance-and-web-vitals` donde aporten.
3. Revisar estilo y coherencia con DESIGN.md, adaptación a 320/412 px, datos vacíos y extremos, gallego/español, claro/oscuro y letra aumentada. Medir desbordes y contrastes, revisar cabeceras, barras y zona segura. Usar `break-ui` con datos ficticios para pruebas visuales.
4. Revisar tipografía, color, animaciones y movimiento reducido; mantener el patrón de carga de Ver ese día aprobado. Revisar formularios, validación, conservación de entradas y estados de red, carga y error. Usar `review-animations` o `fixing-motion-performance` si se detecta un problema concreto.
5. Recorrer Inicio, busca, resultados, ficha, visor, Atrás, Explorar, Hemeroteca, Ver ese día, Gardados, cartafoles, notas, Axustes, copia y administración simulada; comprobar posición, foco, navegación, filtros, selección, imágenes y errores recuperables. Examinar los gráficos únicamente si existen.
6. Para cada hallazgo, anotar evidencia, prioridad, alcance, posible solución y límites. No inventar problemas a partir de las reglas genéricas de la skill. Corregir fallos confirmados respetando las decisiones del usuario; para decisiones de producto no autorizadas, plantear alternativas con recomendación.
7. Validar cambios con TypeScript, unitarias, Playwright, capturas pertinentes y `layout_apply.py`. En cambios de carga comparar métricas y apertura del visor. Enviar el lote autorizado a main, esperar Publicar y Pages, verificar assets, informar de la versión y dejar a la persona responsable las pruebas del Pixel.

## Estado y límites

Plan elaborado al inicio de la ejecución. El informe de resultados debe distinguir lo probado, las simulaciones, lo que no pudo comprobarse y las pruebas físicas pendientes. No declarar completa una categoría por haber consultado una regla o por una sola prueba.
