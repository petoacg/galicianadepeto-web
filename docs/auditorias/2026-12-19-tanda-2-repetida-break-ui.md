# Tanda 2 repetida · break-ui

Base: PWA 0.6.199. Se repitió la prueba en la interfaz real con datos inyectados en IndexedDB mediante `probas/rotura-mesa.mjs`, que no se incluye en el producto. Estados `demo`, `worst`, `empty` y `one`, elegibles con parámetro `?data=` y control de desarrollo. Se probaron 320 y 412 px, tema oscuro y claro, texto al 100, 115 y 200 %. También se ejecutaron `rotura-app.mjs` y `rotura-estante.mjs` a 320 px con datos adversos, y el estante con 1284 páginas.

Campos adversos: título externo de 190 caracteres (sin límite encontrado), nota de 4000 caracteres (límite de `storage.ts`), carpeta larga dentro del máximo de 60 caracteres del formulario, colecciones vacías y de un elemento, además de las nueve herramientas de Estoxo, Subliñador, Cartafol, recorte, descarga y zoom. La nota completa permanece editable; el título completo se consulta en Datos da publicación. Las hojas se desplazan y sus acciones siguen accesibles.

## Hallazgo y corrección

**Broken, diálogo de descarga a 320 px y texto al 200 %.** Los botones «Cancelar», «JPEG» y «PDF» se solapaban. Causa: `.m3-dialog-actions` no permitía envolver las acciones, y el diálogo no tenía un límite de alto desplazable. En `pwa/src/app.css` se habilitó el salto de fila de los botones y el desplazamiento del diálogo dentro del viewport. El contenedor emplea alineación segura para conservar el borde superior accesible si aumenta el texto. Las capturas anterior y posterior de la prueba muestran las tres acciones separadas y legibles. La prueba ahora detecta solapamientos geométricos entre acciones.

No se observaron otros desbordes ni errores JavaScript en las variantes de Chromium. Gardados con 1284 páginas tardó 1231 ms en mostrar la pantalla y 68 ms en mostrar «Todo o gardado» en la máquina de prueba; son tiempos simulados y no equivalen a un teléfono. WebKit mostró Nota, Cartafol y el menú de zoom sin desbordes al 200 %, pero su imagen simulada no terminó de cargar: las herramientas dependientes de ella no se dieron por verificadas en WebKit.

Validación: compilación TypeScript y de PWA, 82 unitarias, 42 pruebas de navegador de capas y organización. No hubo prueba física en teléfono.

## Cierre y publicación

El arreglo se publicó desde el commit de fuente `becdf45`; GitHub Actions generó la compilación pública `9a2a40c`. La PWA publicada es la **0.6.200**. La comparación pública verificó 28 archivos (HTML, manifiesto, service worker y recursos) con cero diferencias. Estas notas se sincronizaron en el repositorio privado con el commit `176477b` antes de este añadido; este cierre se sube como una actualización de la misma auditoría.

## Comprobaciones que faltaban

Se completó la revisión visual de los puntos omitidos. En Chromium se repitió el peor caso a 2560 px, 412 px con `dir=rtl`, y 320 px con texto al 200 %. El detector no encontró cajas fuera del viewport, scroll horizontal ni acciones de diálogo solapadas. La captura RTL invierte el orden visual del encabezado y mantiene Estoxo dentro de pantalla; Galiciana ofrece gallego y español, ambos LTR, por lo que RTL es una condición adversarial y no un idioma soportado.

Se abrió la captura de Gardados con 1.284 elementos generados y una carpeta de 32 páginas a 320 px: miniaturas, nombres, opciones y navegación aparecen dentro de sus contenedores, sin cortes laterales. El tiempo de render de la pantalla de Gardados fue 1231 ms y el de «Todo o gardado» 68 ms en Chromium local; son mediciones de fixture y equipo de desarrollo, no un móvil ni datos reales.

La captura del diálogo de descarga a 320 px y 200 % se revisó visualmente tras el cambio: Cancelar ocupa una fila y JPEG/PDF la siguiente, separados y accesibles. Se mantienen los resultados previos: 82 unitarias, 42 pruebas de navegador y comparación de 28 recursos públicos sin diferencias. WebKit sigue sin proporcionar la imagen simulada; sus herramientas dependientes de imagen no se cuentan como verificadas en ese motor.
