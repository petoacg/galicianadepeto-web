# Galiciana de Peto · Comparación 0.6.179 y 0.6.180

Las mediciones son locales, en Chromium móvil, con datos de prueba. La petición al facsímil público devolvió HTTP 503 en el entorno de revisión. No son mediciones de campo ni de un Pixel físico. Se verificaron cambios de código en las versiones compiladas. Los datos se recogieron antes de los últimos ajustes de espaciado del marcador de carga y de la validación del despliegue.

## Medianas en milisegundos
Cuatro recorridos por versión a 390 × 844, búsquedas con 400 ms de demora, originales pequeños con 350 ms de demora y miniaturas con 120 ms. Desde el clic programático hasta observar el elemento o imagen lista y un fotograma posterior. La pausa previa no se suma al paso.

| Operación | .179 | .180 |
|---|---:|---:|
| Primer indicador de búsqueda | 245 | 328 |
| Primer resultado | 980 | 841 |
| Aparición del visor | 168 | 83 |
| Imagen lista al abrir el resultado | 676 | 514 |
| Avance tras 180 ms leyendo | 560 | 318 |
| Avance tras 1600 ms leyendo | 75 | 35 |
| Retroceso tras 300 ms | 182 | 42 |

El primer indicador tardó más en esta muestra. El avance rápido mejoró en las cuatro pruebas. Al volver pronto de la cuarta página, la quinta ya se había pedido. Es el coste de anticipar antes el sentido de lectura. En reposo se prepara como máximo un vecino por vez para la página actual, frente a los dos anteriores. Con ahorro de datos, conexión lenta o pestaña oculta se omite la nueva precarga de vecinos.

## Abrir una recomendación
Recorte publicado y original simulado con 350 ms de demora, conexión declarada 4G. En una comparación alternada con tres aperturas inmediatas por versión, la mediana pasó de 913 a 828 ms. Rangos 765–1037 y 776–1164 ms. En la primera tanda separada de dos muestras la candidata tardó 1440 y 858 ms, frente a 743 y 865 ms en la revisión anterior. No hay evidencia suficiente para asegurar una mejora estable. Con 1,5 s de lectura previa, la candidata tardó 97 y 51 ms desde el toque. En cada caso se pidió una sola vez la imagen del facsímil.

## Imágenes cargadas antes de desplazarse
Se cuentan imágenes de la lista listas 850 ms después de aparecer la primera con 200 ms de demora simulada. Una muestra por tamaño y versión. No equivale a contar todos los recursos de la pantalla.

| Vista | 390 px antes → después | 320 px antes → después |
|---|---:|---:|
| Portadas de 40 carpetas | 26 → 9 | 22 → 6 |
| Miniaturas de 40 resultados | 8 → 3 | 8 → 3 |
| Imágenes de la fila de Explorar | 6 → 4 | 6 → 4 |

En Explorar se observaron seis identificadores de miniaturas en el tráfico global de cada prueba, incluidas las ajenas a esa fila. No se asigna a esa vista un ahorro global de red.

## Cambios y comprobaciones
- F1–F3. Confirmación del paso pendiente, aviso si se cancela y anuncios distintos de imagen, índice y coincidencias.
- F4–F5. Controles de resultados estables, aviso largo bajo la barra y marcadores que reservan sitio al título, ayuda e imagen.
- F6–F7. Prioridad alta para el original activo y promoción de la petición compartida. Anticipación de un vecino tras 120 ms, según dirección, visibilidad y red.
- F8. Observador de proximidad compartido con margen de 144 px y primera imagen del resultado prioritaria.
- F9. Si el recorte aún está cargando, el visor espera su llegada y vuelve a comprobar las condiciones de precarga.
- F10. Límite de 256 proporciones con renovación de las entradas reutilizadas.

80 pruebas unitarias, comprobación estricta de TypeScript y 26 casos de navegador superados entre las tandas. Un caso de paso con barras ocultas requirió repetición. Se corrigió una prueba de cancelación para observar el contador visible durante la búsqueda. Se verificaron apertura sin conexión y actualización. Las pruebas no cubren todos los modelos de dispositivo ni toda la colección.
