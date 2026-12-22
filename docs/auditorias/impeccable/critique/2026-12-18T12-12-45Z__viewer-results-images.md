---
target: "PWA visor, resultados e imágenes .179"
target_identity: "flow:viewer-results-images"
slug: "viewer-results-images"
timestamp: "2026-12-18T12:12:45Z"
total_score: 29
max_score: 40
p0_count: 0
p1_count: 1
p2_count: 7
p3_count: 2
heuristics: [{"n": 1, "score": 2}, {"n": 2, "score": 3}, {"n": 3, "score": 3}, {"n": 4, "score": 3}, {"n": 5, "score": 3}, {"n": 6, "score": 3}, {"n": 7, "score": 3}, {"n": 8, "score": 3}, {"n": 9, "score": 3}, {"n": 10, "score": 3}]
---
# Galiciana de Peto · Rendimiento percibido y carga · 0.6.179
Compilación 53d0814. Método dual-agent de Impeccable Critique (design179 y tech179), revisión de UI UX Pro Max y mediciones de Impeccable Optimize con Performance and Web Vitals, Web PWA Service Workers, Gestures y Animation Performance. Uso móvil vertical, consulta y lectura.

**29/40 en este recorrido**. Estado 2, lenguaje 3, control 3, consistencia 3, prevención 3, reconocimiento 3, eficiencia 3, síntesis 3, recuperación 3, ayuda 3. La consulta permanece visible, la página puede leerse sin el índice y las flechas mantienen su lugar. El lector pierde la referencia al pedir la página siguiente durante la espera. El alcance es distinto del de la crítica general de la .178. No interpretar la variación como pérdida de un punto de calidad.

## Método y resultados
Chromium en Linux, aplicación compilada servida en localhost en modo captura, service worker desactivado para aislar la interfaz. Datos de prueba sin notas personales. Respuestas de Galiciana simuladas. El acceso directo al original de muestra devolvió HTTP 503 en este entorno. No equivale a una caída general. Las cifras de laboratorio miden desde el clic programático hasta observar el elemento o imagen lista y un fotograma posterior. No miden INP, decodificación de prensa de gran tamaño, velocidad de un Pixel ni el coste real en bytes de los originales.

### Resultados y lectura
390 × 844, 4 contextos nuevos, dos coincidencias, 400 ms impuestos a la búsqueda, 350 ms a cada original JPEG de prueba y 120 ms a miniaturas. Índice simulado rápido. Milisegundos redondeados.

| Operación | Mediana | Intervalo |
|---|---:|---:|
| Primer indicador de búsqueda | 245 | 64–455 |
| Primer resultado en el documento | 980 | 620–1083 |
| Aparición del visor | 168 | 59–211 |
| Original listo desde el resultado | 676 | 574–725 |
| Avance tras 180 ms de lectura | 560 | 438–629 |
| Avance tras 1600 ms de lectura | 75 | 41–131 |
| Retroceso tras 300 ms | 182 | 138–228 |

La pausa previa no se suma al tiempo de respuesta. En cada secuencia solo se pidieron los originales 2, 3 y 4 una vez. En reposo en la página 2, la inspección de red sí mostró la descarga de los dos vecinos, 3 y 1, y las marcas OCR de 3. Desde el resultado la página activa empezó con prioridad Low igual que las vecinas. El índice METS se reutilizó. El selector Ir á páxina es numérico y no pidió imágenes. El botón de avanzar no reproduce toda la física de un gesto de arrastre.

### Desde la recomendación
Recorte WebP de la compilación, índice simulado coherente con la imagen 12526514, conexión declarada 4g y demora de original 350 ms. Toque al aparecer el recorte, 743 y 865 ms. La solicitud se inició 28 y 122 ms después del toque. Con 1500 ms de lectura previa, 174 y 64 ms desde el toque. La solicitud ya llevaba 585 y 705 ms en marcha. Una sola solicitud en cada caso. La prueba anterior esperaba img.framed, que usa el original como portada. No sirve para concluir que empeoró la versión. Se excluyó una prueba con un identificador de índice simulado distinto del recorte.

### Menús y listas con imágenes
Una muestra por tamaño y vista. Imágenes simuladas con 200 ms de demora. Medición 850 ms después de aparecer la primera imagen. Visibles incluye las parcialmente visibles fuera de la franja de navegación estimada de 80 px. Anchos 390 al 100 % y 320 al 115 %.

| Vista | Ancho | Imágenes visibles / cargadas / totales | Primer elemento img / primera imagen lista en ms |
|---|---:|---:|---:|
| Explorar | 390 | 4 / 6 / 8 | 481 / 813 |
| Explorar | 320 | 0 / 6 / 8 | 397 / 869 |
| Gardados, portadas de carpetas | 390 | 6 / 26 / 40 | 611 / 1338 |
| Gardados, portadas de carpetas | 320 | 3 / 22 / 40 | 824 / 1303 |
| Resultados, 40 páginas de una obra | 390 | 2 / 8 / 40 | 1077 / 1428 |
| Resultados, 40 páginas de una obra | 320 | 2 / 8 / 40 | 728 / 938 |

La primera imagen lista puede quedar fuera de pantalla. El navegador anticipa imágenes incluso con loading=lazy. No se puede atribuir toda la demora al número de solicitudes. Comparar un margen de una o dos filas con el comportamiento actual y comprobar que el desplazamiento rápido no deja huecos.

## Hallazgos y criterios de aceptación
| ID | P | H | Lugar en pwa/src | Evidencia y cambio |
|---|---|---|---|---|
| F1 | P1 | 1,5,6 | Viewer.tsx 264,557–558 y app.css 2088 | Con el índice retenido, Seguinte solo cambia de color. Mostrar y anunciar una petición pendiente. Liberar el índice y verificar un solo avance. |
| F2 | P2 | 3,7 | Viewer.tsx 264 | Ampliar, buscar o marcar descarta el paso. Mantener el veto al salto inesperado y anunciar su cancelación. |
| F3 | P2 | 1,2,10 | Viewer.tsx 554 | Se anuncia carga de página cuando falta el índice. Diferenciar documento, índice y marcas. |
| F4 | P2 | 4,5 | Search.tsx 268–283 | Filtros y Orde pasan de y244 a y208. Estabilizar la cabecera a 320 y 390 px. |
| F5 | P3 | 8 | Search.tsx 283, components.tsx | Primer marcador en y284 y miniatura en y404 a 390 px. Anticipar título y ayuda. Los 56 px corresponden al fallo simulado, mantener espacio de carga para la imagen válida. |
| F6 | P2 | 7 | Viewer.tsx 77–81, pageImages.ts 85–100 | Priorizar el original activo desde resultados y al recuperar una petición vecina. Confirmar prioridad y ausencia de duplicados en red. |
| F7 | P2 | 7 | Viewer.tsx 300 | Espera fija de 800 ms seguida de dos vecinos sin comprobar ahorro. Probar primero uno en sentido de lectura, limitar con ahorro o pestaña oculta y medir avance rápido y retroceso. |
| F8 | P2 | 7 | Archive.tsx 189, Explore.tsx 101, components.tsx 107 | Demasiadas portadas fuera de pantalla. Probar observación de proximidad primero en carpetas. Preservar proporciones y foco. |
| F9 | P2 | 7 | Recomendacions.tsx 65–74 | Si la vista previa está incompleta a los 650 o 450 ms, el callback vuelve sin reintentar. Reevaluar al cargar con los mismos límites de conexión y visibilidad. Riesgo por código. |
| F10 | P3 | 7 | pageImages.ts 23–27 | ratios no tiene límite, frente a cinco originales y dieciséis miniaturas. Acotar tras perfilar la sesión larga. No se ha demostrado una fuga de imágenes. |

## Orden recomendado
Primero F1–F3 y F6–F7. Después F8 y F9. Terminar con F4–F5 y F10. Mantener el índice compartido, el retorno a la página leída y la reutilización de las imágenes en curso. El service worker se ocupa de la aplicación y recursos locales. No añadir una caché persistente de originales sin medir antes volumen y caducidad.

Para comparar cambios repetir varias veces en la misma máquina con la misma red, separar primera apertura de relectura y medir toque, señal visual, imagen legible y OCR. Validar en un móvil físico con imágenes grandes, ahorro de datos, arrastre interrumpido e índice lento.
