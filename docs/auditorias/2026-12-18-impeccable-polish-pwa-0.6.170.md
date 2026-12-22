# Cierre de la crítica global de la PWA 0.6.169

## Correcciones verificadas

| ID | Cambio | Comprobación |
|---|---|---|
| F1 | El borrador conserva la cita completa, indica cuánto sobra y bloquea ambos botones de guardado hasta que cabe. | 4.001 caracteres, recarga, corrección a 4.000, guardado y reapertura. |
| F2 | Obra y página interna del PDF identifican la nota tanto en la vista previa como en las diferencias conservadas. | Dos redacciones de la página 2, misma imagen 1, con ambas versiones presentes tras combinar. |
| F3 | Sustituir permite comparar en modo de lectura. La vista previa se dedica a la decisión de importación. | Comparación visible en ambos modos, tres opciones sólo en combinación, cancelación devuelve el foco. |
| F4 | Título de pestaña, nombre accesible de la imagen y cápsula distinguen el folio impreso de la posición física. | Prueba del folio impreso 1 en la imagen 3 de 6. |
| F5 | El vacío de una consulta por filtros resume los criterios enviados. Ampliar el período abre la edición con los valores originales. | Consulta desde 1920 por autora, sin palabras, con respuesta vacía. |
| F6 | Copiar una versión confirma el éxito junto al botón. Si falla, queda el texto completo seleccionado para copiar a mano. | Portapapeles simulado en éxito y denegación. |
| F7 | El aviso de intervalo está junto al campo final, asociado de forma accesible. El pie de acciones deja espacio al corregir. | 1920–1910 inválido, 1920–1920 válido. Comprobación visual a 320 px. |
| F8 | El recuento muestra «Opcións» y la ayuda OCR describe cómo desplegar la búsqueda ampliada. | Recorrido de dos palabras con resultados y control visible al desplegar. |
| F9 | La cronología recupera el año de esa entrada del historial al volver desde el día. | Fallo reproducido en 0.6.169 y prueba de Atrás superada en la candidata. |
| F10 | El botón confirma el guardado cuando el almacén lo completa y recupera su estado al editar la búsqueda. | Activación por teclado, foco conservado y edición posterior. |
| F11 | El menú ofrece un único enlace al PDF original. | Se abre la página interna 2 y se comprueba que sólo hay un enlace a ese recurso. |
| F12 | Singular y plural aplicados a los recuentos en exportación, vista previa, diferencias y resumen. | ZIP con una página y una nota y recorridos en los dos idiomas. |

## Impeccable Polish y entrega

Revisión de la compilación en claro y oscuro, en gallego y castellano, a 320 y 390 px en vertical y a 1100 px en escritorio. Muestras al 100 % y al 115 %, teclado, tacto emulado y movimiento reducido. Se comprobó el texto completo de la nota en color de lectura y la visibilidad del error de fechas por encima de la navegación. Los módulos de Pages se codifican en UTF-8 y la primera carga pasa su presupuesto vigente.

Se conservó la copia privada íntegra de la crítica. El almacén local de Impeccable marcó cerrado el informe al consultar el objetivo de directorio. La verificación de los doce hallazgos queda registrada en este documento.

Las comprobaciones de dispositivo físico corresponden a la persona responsable. No se asignó una nueva nota heurística durante el pulido.

La 0.6.170 quedó publicada el 18 de diciembre. Fuente `1a13692`, compilación `bb18c5b`. [Publicar](https://github.com/petoacg/galicianadepeto-web/actions/runs/50234626771) y [Pages](https://github.com/petoacg/galicianadepeto-web/actions/runs/50234667741) terminaron en éxito.

Pasaron TypeScript, 69 pruebas unitarias, 184 pruebas Chromium y nueve pruebas de referencias y navegación en WebKit. El instrumento de alineación de Impeccable no encontró desajustes en la pantalla de copias a 390 × 844. Un perfil aislado con la 0.6.169 y sus cachés recibió los archivos exactos de la publicación y conservó la página PDF, la nota, la carpeta y su asociación, el castellano y el tema claro. Gardados abrió también tras recargar sin conexión.

En producción, Axustes mostró 0.6.170 y la consulta «ferrocarril» abrió y cargó el facsímil de la página 19 del programa de fiestas de San Lucas de Mondoñedo de 1956. Se compararon además los bytes publicados de HTML, manifiesto, service worker, CSS, JS de entrada y módulo de versión con el commit compilado.
