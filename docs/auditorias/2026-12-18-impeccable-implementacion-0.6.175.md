# Implementación de la crítica 0.6.174, versión 0.6.175

La persona responsable autorizó aplicar los 18 hallazgos, las propuestas de Emil y publicar el conjunto. Fuente `49fd788`, compilación `0efc95b`, Publicar `50254020919` y Pages `50254074427` en success.

- F1 y F2: Compartir usa la referencia de la página actual, también tras cambiar de hoja. Se comprobó el METS real de `1393191`: `ORDER=130` y `LABEL=130` para la imagen cuyo folio visible es 128. Se conserva ese dato, se indica que la numeración procede de Galiciana y no se inventa el folio visible.
- F3 y F12: alcance de busca del visor se distribuye en dos líneas en móvil estrecho; comentario escala con los tokens del teléfono y conserva 17 px a 100%.
- F4: fechas de mes/año o año sin día se mantienen en la identidad de publicación, sin fabricar día.
- F5 y F6: Inicio se adapta a 320/115%, y el intervalo de años de Explorar puede envolver. Se midió con ocho recomendaciones reales.
- F7 y F8: desaparece el desplegable vacío táctil. El menú del visor incorpora mostrar/ocultar comentario cuando existe.
- F9 y F10: fallo al copiar muestra referencia completa seleccionable con borrador conservado; error de compartir que no sea cancelación intenta copiar enlace y referencia y comunica el resultado.
- F11: la fila de actualización de Axustes se reorganiza a 320 px.
- F13: el bundle diferido original de instalación de 0.6.172 se publica con su hash y el worker lo incorpora a la caché antigua durante la reparación, incluso con dos pestañas. Se probó solicitud de instalación simulada y conservación de datos.
- F14: la búsqueda idéntica pendiente vuelve a Resultados sin duplicar la petición.
- F15: si falla la portada, se conserva el día elegido y se ofrece reintentar.
- F16: captura de Inicio 800×1776 actualizada, con tres portadas reales cargadas. Dos peticiones de imagen se sirvieron en el navegador de captura desde los bytes originales de sus URL de Galiciana, ante bloqueo ORB local.
- F17: el worker reconstruye el prefijo común de las rutas PDF opcionales para reducir el código descargado; no se modificó el presupuesto, ni se retrasó la apertura del visor.
- F18: indicadores de desplazamiento táctiles aparecen al mover, quedan 200 ms al levantar el último dedo y desaparecen en 150 ms con ease-out; movimiento reducido sin transición. No intervienen en el gesto ni capturan toques.

Validación: 70 unitarias, TypeScript, revisión táctil emulada 320/115 y 390, prueba real controlada de caché .172 y dos pestañas, errores de copiar/compartir, cambio de hoja, PDF opcional, sin conexión e instalación. Suite de 198 pruebas en 16 bloques: 195 pasaron de entrada; una navegación interrumpida pasó al repetirla aislada, se actualizaron dos pruebas para la descripción accesible y las rutas compactadas y ambas pasaron. Comprobaciones finales dirigidas 8/8; cinco controles de layout «ya»; detector de fuente sin hallazgos. CI Publicar y Pages en success. En web pública: HTTP verificó HTML, worker, manifiesto, compatibilidad e imagen, módulo 0.6.175; Chrome perfil persistente comprobó 390 px, ocho recomendaciones reales, tres pestañas, instalación sin errores y diálogo visible. Los gestos, lectores y WebAPK en Pixel físico quedan a confirmar por la persona responsable.
