# Verificación del visor · Galiciana de Peto 0.6.190

**Integridad aprobada para el flujo revisado.** Las listas de folios y la cobertura del documento se consultan en la lupa superior. La Mesa de traballo sólo hace búsquedas en la página abierta. La aplicación conserva el folio impreso y su relación con la imagen al navegar.

| Dimensión | Antes | Ahora | Evidencia |
|---|---:|---:|---|
| Accesibilidad | 3 | 3 | Seis estados sin incidencias en las reglas WCAG A y AA seleccionadas en axe-core. Pruebas de foco, Escape y Atrás. |
| Rendimiento | 3 | 3 | Se reutilizan resultados y se solicitan como máximo dos textos simultáneos para la revisión. No se midió la latencia real del archivo. |
| Temas | 3 | 3 | Inspección en claro y oscuro, en español y gallego. |
| Adaptación | 3 | 3 | A 320 y 390 px con la escala normal, la mesa midió 119 px con término y 67 en lectura, frente a los 161 anteriores con término. Con letra grande puede necesitar otra fila. |
| Integridad | 2 | 4 | Las flechas verticales vuelven al primer resultado de la misma página. La consulta integral supera 120 imágenes y conserva el progreso al plegarla. |
| **Total** | **14** | **16** | **Buena base.** Valoración técnica limitada a los controles del visor. |

## Resultado de las cinco incidencias originales

- P1. Cobertura. En un índice de prueba con 125 posiciones, se encontró la última y se recuperó la número 8 tras simular un fallo. El segundo intento sólo solicitó la 8. Se contó aparte una imagen sin texto.
- P1. Continuidad. Dos pulsaciones de avance desde 1/2 devolvieron 1/2 en el mismo folio. El salto a otro resultado requirió seleccionar su número arriba.
- P2. Editores independientes. Bajar el teclado mantiene la búsqueda documental. La cruz del editor inferior conserva el término y los resultados de arriba.
- P2. Jerarquía. Se retiraron los números de otras páginas y la orden de revisar la obra de la cápsula. Subliñador y Estoxo muestran nombre e icono. La etiqueta de la mesa comparte espacio con la navegación.
- P2. Reintento. Al plegar se interrumpe el barrido. Continuar omite las posiciones ya resueltas. Las páginas conocidas por Resultados se aprovechan sin volver a pedir su OCR.

## Evidencia y límites

17 pruebas Playwright satisfactorias. Pasaron TypeScript y los tres archivos de pruebas de datos de página, geometría e índice. Tras el ajuste final de espaciado para pantallas estrechas se revisaron las seis vistas con Chromium local, toque simulado y los archivos compilados del despliegue 3b33255. Coincidieron los 27 archivos públicos comparados. Las capturas usan un índice sintético de 1173 posiciones para comprobar el diseño, sin descargar una obra real de esa longitud. Las comprobaciones con texto ampliado se hicieron durante el desarrollo. El detector integrado de Impeccable no estaba disponible. Queda la validación en dispositivos físicos con TalkBack y VoiceOver. Para esa revisión se recomienda $impeccable audit y, si aparecen diferencias, $impeccable polish.
