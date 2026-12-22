# Galiciana de Peto 0.6.188 · Revisión del visor y la investigación documental

Versión af85adb. El visor conserva una identidad coherente y herramientas reconocibles. La extracción requiere revisión humana, especialmente para selecciones parciales en PDF. Dos problemas de prioridad alta afectan a la fidelidad y a la conservación de las correcciones. No hay un bloqueo general de lectura.

## Impeccable Audit

**14/20 · Buena base.** La puntuación mide la interfaz. No certifica la precisión de las citas. 0 P0, 2 P1, 4 P2 y 1 P3.

| Dimensión | Puntos | Evidencia |
|---|---:|---|
| Accesibilidad | 3/4 | axe-core sin infracciones en seis estados principales. El campo manual de emergencia carece de etiqueta explícita. |
| Rendimiento | 3/4 | La petición ALTO se hace al pedir la cita. Cada reapertura repite la extracción. No hay medición de latencia real. |
| Temas | 3/4 | Superficies y texto comparten variables. El amarillo del indicador está fijado en CSS. Verificar contraste en claro. |
| Adaptación | 3/4 | Sin desplazamiento horizontal de la página en 320 px. Las etiquetas se parten al aumentar el texto. |
| Integridad | 2/4 | Se pierde el borrador y la selección puede no coincidir con la transcripción. |

## Incidencias y criterios de aceptación

1. **P1 · Citas PDF.** PdfReader.tsx 151–163. El código acepta una unidad de texto completa si se solapa horizontalmente con la zona y su centro vertical está dentro. Al encuadrar GALICIA en ANTES GALICIA DESPUES se propusieron las tres palabras. Determinar límites por palabra con geometría fiable. Cuando solo se pueda identificar la línea, advertir «Selección aproximada», mostrar el original y pedir confirmación. Probar texto por bloques, ligaduras, columnas, páginas giradas y selección parcial. Nunca presentar una línea entera como selección exacta sin avisar.
2. **P1 · Borrador perdido.** Quote.tsx 30–53 y Passages.tsx 115. Tras reemplazar mestre canteiro por CORRECCIÓN, cerrar con Escape y volver a abrir, reapareció mestre canteiro. Retener temporalmente la corrección por documento, página y zona. Si la zona cambia, dar opción de recuperar o descartar. Probar cierre con Atrás, gesto y botón, además de edición de dos fragmentos distintos. No añadir el texto corregido a la referencia sin autorización.
3. **P2 · Comparación con el original.** Quote.tsx 43–53. A 320 × 640 la hoja de revisión deja casi todo el documento cubierto, precisamente cuando pide verificarlo. Incorporar una vista recortada del fragmento encima del campo con ampliación accesible, preservando cursor y borrador al comparar.
4. **P2 · Errores indistinguibles.** Quote.tsx 34–36 y 51. La ruta de error y la selección sin palabras desembocan en el mismo mensaje. Distinguir fallo de red, texto no disponible y zona vacía. Ofrecer reintento sin perder la selección. Validar 503, ausencia de coordenadas y recuadro en blanco.
5. **P2 · Texto ampliado.** app.css 2312–2337. A 320 px con raíz al 150 % se dividen Subliñador y Descargar dejando una sola letra al final. Pasar a dos columnas según el espacio efectivo de cada etiqueta. Verificar gallego y español hasta 200 % sin recortar contenido ni reducir la preferencia del usuario.
6. **P2 · Copia manual.** Quote.tsx 50. El segundo textarea de emergencia carece de nombre explícito. Riesgo WCAG 4.1.2 pendiente de confirmar forzando la denegación del portapapeles. Etiquetar «Cita completa para copiar», dirigir el foco al campo y separar el aviso del contenido.
7. **P3 · Movimiento.** app.css 2331–2332 y FolderSheet.tsx. La hoja entra en 300 ms y el icono gira en 160 ms, detrás de la hoja. Con movimiento reducido se midió fundido de 150 ms. Eliminar el giro oculto y probar 200 ms en el estuche, conservando el cierre interrumpible y la respuesta inmediata a teclado.

## Emil Design Engineering

El estuche mantiene el foco y vuelve al botón al cerrar. La acción más valiosa sería permitir alternar fragmento y transcripción sin reconstruir el panel. Conservar la selección, el cursor y el encuadre. Reservar la confirmación visual para la copia efectivamente completada. Medir apertura y cierre rápidos consecutivos, también sin animación.

## UI UX Pro Max

Se consultaron las reglas de foco modal, objetivos táctiles, recuperación de errores y movimiento reducido. Mantener el acceso directo al subrayador, el orden de las nueve herramientas y la devolución de foco. Dar prioridad a recuperar el trabajo del usuario, identificar la causa de los fallos y preservar las palabras completas. En web distinguir el mínimo AA de 24 px con excepciones del objetivo ergonómico de 44–48 px.

## Verificación y límites

Chromium local sobre los archivos compilados de la versión publicada. Páginas de prueba controladas con ALTO simulado y PDF generado con texto seleccionable. Capturas a 320 × 640 y 390 × 844. Tres estados por formato con axe-core, apertura y Escape, foco, animaciones y escritura en portapapeles simulado. La cadena corregida llegó a la copia junto con título, página, fuente y enlace en ambos formatos. El subrayador permaneció abierto al cerrar la cita y se recuperó el foco de Copiar cita.

El detector nativo de Impeccable no estuvo disponible. Se aplicó su guía de auditoría con inspección de código, Chromium y axe-core. Las peticiones directas a tres recursos de Galiciana devolvieron 503 desde el entorno. No permiten evaluar la precisión del OCR histórico ni atribuir al servicio una caída general. Pendientes Safari, TalkBack, teclado físico móvil y documentos reales con varias columnas. No se modificó ni se publicó la aplicación.
