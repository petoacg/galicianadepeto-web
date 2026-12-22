# Revisión pendiente de navegación y claridad · base 0.6.195

Base: PWA 0bf9e9e, notas c8ddec3.

## Evidencia y límites

La herramienta disponible presenta fotogramas y ventanas de los tres vídeos, sin reproducción visual continua. Se recorrió la duración mediante muestras y se ampliaron intervalos rápidos; no se ha visto cada instante y no se afirma reproducción íntegra. Los vídeos no tienen audio. Para la aplicación se usaron navegador automatizado y datos simulados; la persona responsable probará hardware real.

## Hallazgos y decisiones

1. Subliñador: el signo + no identificaba su función. Ahora dice Novo/Nuevo, la eliminación identifica accesiblemente la marca y las instrucciones distinguen creación y ajuste. Controles de 44 px y una fila comprobados a 320/115 en GL/ES. Se preservan las acciones, marcas, selección y posición.
2. Estoxo: «Copiar texto» abría primero una lectura. Ahora dice Ler/Leer texto; copiar continúa dentro de esa hoja. Se conserva la cuadrícula, acceso directo y las diferencias reales de Axustar/Enteira en imagen y PDF; no se ha rediseñado su arquitectura.
3. Gardados: crear o renombrar desmontaba el diálogo antes de persistir, perdiendo la entrada ante error. Conserva texto, error y foco; anuncia guardado y protege contra doble envío/cierre mientras escribe. Fallo, reintento, Escape y Enter comprobados en Chromium y WebKit.
4. Explorar: el catálogo de prueba extrema detectó cortes de nombres a 320/115. Comparadas alternativas de 84 y 96 px: 84 dejaba letras aisladas; 96×127 conserva palabras frecuentes completas y la indicación de más tarjetas. Nombres de altura natural con salto de palabra como último recurso. Pruebas de ambos temas e idiomas; capturas antes/después en revision-195/.
5. Resultados, Historial, organización y estados: examinados con datos y pruebas simuladas. Se conservan miniaturas, extractos y accesos. La redistribución general de filas, revisión exhaustiva de todas las pantallas no mostradas y una crítica global completa no quedan acreditadas por estas comprobaciones.
6. Movimiento: no se incorporaron nuevas animaciones; se conservan las correcciones de Nota de 0.6.195 y se verifica su entrada/salida, foco, reducida e interrupción mediante regresiones existentes. No se ha registrado una traza completa de rendimiento de animación en teléfono.
7. Esperas: Pixel 7 emulado en Mac, caché nueva, una ejecución simulada: visor hasta imagen lista 902 ms; Explorar hasta imagen presente 97 ms. La preparación aislada con lienzo sintético plano 2000×3000, recorte 1000×1000 y tres repeticiones midió createImageBitmap 3–6 ms, draw 1 ms y JPEG 7–11 ms; no equivale a un recorte real. El fixture integrado no generó vista previa en 4 s. Tres peticiones sin caché a una imagen real de Galiciana recibieron HTTP 500 en 0,501/0,159/0,112 s con 341 bytes de error. No hay medición válida de imagen real ni prueba de causa de las esperas originales; no se cambió la vía de carga sin evidencia.
8. Axustes y estados: se inspeccionaron con fixtures, no se confunden con observaciones de los vídeos. La herramienta impeccable shot capturó Explorar mientras estaba el arranque, y no acredita una captura de contenido estable; la comparación de etiquetas usó capturas con datos simulados.

## Validación

En la entrega anterior el trabajo y la crítica global se consideraron incompletos. No se han revisado continuamente los vídeos ni todos los recorridos y estados solicitados; no se ha medido el recorte real ni se han grabado y revisado exhaustivamente los movimientos. La comprobación física y el funcionamiento real del teclado, gestos y zonas seguras quedan para la persona responsable.

La compilación final superó TypeScript, 82 pruebas unitarias, compilación y 263 pruebas Chromium. La prueba adicional de renombrado con error y reintento pasó aisladamente en Chromium y WebKit. En WebKit las pruebas específicas de los cambios pasaron, pero la batería general detectó dependencias exclusivas de Chromium (CDP, permisos de portapapeles y pantalla completa); un agotamiento de tiempo al recuperar una página con nota pasó al repetirlo aisladamente. Se adaptó la prueba de copiar detalles para simular el portapapeles en WebKit y pasó en prueba aislada; esto no acredita el portapapeles real del sistema. La batería general de WebKit se interrumpió tras 142 aprobadas, 21 fallos, una omitida, una interrumpida y 98 sin ejecutar. Varias fallaron por APIs exclusivas de Chromium o pantalla completa no disponible; no se ha establecido la causa de todas. No puede considerarse aprobada. La repetición aislada de desplazamiento e índice dio 11 aprobadas y 5 fallos: dos por rueda de ratón no disponible en WebKit móvil y tres por CDP exclusivo de Chromium.

Pendientes antes de publicación: completar la revisión visual íntegra de los vídeos y los recorridos que faltan, ejecutar las mejoras pertinentes pendientes, verificar el recorte con fuente real y condiciones reproducibles cuando estén disponibles, completar la matriz móvil/accesibilidad y resolver o adaptar con rigor la batería WebKit. En ese momento la publicación seguía siendo 0.6.195 y los cambios permanecían sin publicar.

## Continuación de la revisión

Se conservaron los cambios locales mediante un parche verificable. Al inicio se verificó la 0.6.195 pública: 31 archivos comparados por hash sin discrepancias.

En Resultados se corrigió Desfacer para restaurar la página y la nota mediante una sola operación, preservar la asociación de carpetas y ofrecer reintento si el almacenamiento falla. Una prueba con fallo de IndexedDB y reintento pasó aisladamente en Chromium y WebKit; las unitarias de almacenamiento cubren idempotencia y una nota más reciente.

Se examinó de nuevo el cambio rápido de Organizar a Nota del tercer vídeo en 99–100,25 s: el fotograma de 100 s muestra la superposición en la versión grabada; la corrección ya incorporada en 0.6.195 se comprueba por pruebas de opacidad, foco e interrupción. Se ampliaron también recorte y Subliñador. La herramienta solo entrega fotogramas, no reproducción continua: la visión íntegra de los vídeos no queda acreditada.

Rendimiento: fuente real 11025380 devolvió HTTP 500 con 341 bytes tanto para la imagen original (159 ms hasta respuesta) como para la variante de 7000 (155 ms). Con Chromium y Pixel 7 emulado, JPEG de prueba 100×140 y transporte simulado, desde el clic automatizado hasta el botón Descargar transcurrieron 815, 816 y 821 ms (incluye Playwright y transición); createImageBitmap tardó 0,7–1,2 ms y JPEG 9,2–11,2 ms. No se separó drawImage. No se extrapola a imágenes grandes, red real ni hardware y no se atribuye al código la espera del vídeo.

Validación de esta continuación: tipos, compilación y 82 unitarias aprobados; batería Chromium 265/265. La prueba WebKit específica de restauración y su reintento también pasó. Se investigan las exclusiones y la batería WebKit compatible en ejecución. La prueba de portapapeles en WebKit usa una implementación simulada y no acredita el portapapeles del sistema. El test de Gardados se cambió para navegar mediante su botón real: pasó cinco veces en WebKit bajo carga; la causa interna de la anterior intermitencia no queda demostrada.

Se revisaron Historial, Axustes y búsqueda sin conexión con capturas y datos simulados. `rotura-app` en estados extremo y vacío terminó sin errores en 320 oscuro, 412 claro, 412 claro/español y 412 oscuro/115 %. En las capturas revisadas se leen filtros, instrucciones y acciones; los títulos largos pueden abrirse. La búsqueda sin conexión ofrece reintento, Gardados y copia de detalles; el recorrido funcional hacia Gardados pasó. Se conservó su disposición al no identificarse una corrección adicional justificada. No se cubrieron todos los errores ni hardware.

La batería WebKit reveló defectos de su infraestructura. Una prueba de pasarela mostró en la traza que el interceptor de red bloqueaba una URL `blob:`; se limitó a HTTP(S), se verificó que el JPEG se decodifica en ambos motores y el caso completo pasó 3/3 en WebKit tras el ajuste. Una microprueba no reprodujo por sí sola el bloqueo, por lo que la evidencia se refiere al recorrido completo. La configuración también ejecutaba pruebas de actualización con el service worker bloqueado; se corrigió su clasificación y tres casos pasaron con worker activo. Se repiten las baterías con la infraestructura corregida.

El commit de fuentes preparado es `1aa05ed`. Tras corregir el simulador, se repitió Chromium: 265/265 pruebas aprobadas. La selección de WebKit se ejecuta con las pruebas que requieren service worker clasificadas por separado; sus exclusiones por APIs incompatibles deben documentarse y no contarse como aprobaciones.

Se envió el commit `1aa05ed`; el flujo de GitHub generó la versión 0.6.196 en `c1c3382`. La verificación de Pages estaba pendiente al redactar esta nota. La batería compatible de WebKit se interrumpió para publicar; no se presenta como completa. La revisión de vídeo continuo sigue sin acreditarse y la persona responsable comprobará el teléfono. Existe una adaptación incompleta de una prueba de portapapeles en `probas/publicada.spec.mjs` sin publicar.
