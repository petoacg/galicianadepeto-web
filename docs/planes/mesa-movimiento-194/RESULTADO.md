# Resultado · Mesa de traballo 0.6.194

Fuente `fb01e99`; compilación `952100d`. Transición de Nota 200 ms; salida visual 160 ms y relevo inerte de Estoxo 160 ms. Las acciones contextuales del Subliñador aparecen juntas en 160 ms. Se usan transform y opacidad con la curva existente `--ease-out`; no se secuencian botones, no se anima el teclado ni se desplaza el contenido con movimiento reducido.

| Elemento | Función | Comienzo | Duración | Relación |
|---|---|---:|---:|---|
| Estoxo saliente hacia Nota, Cartafol o texto | Apoyo visual inerte | 0 ms | 160 ms | Coincide con la llegada; no retiene foco ni tacto |
| Nota | Superficie principal | 0 ms | 200 ms | Una entrada que transporta todo el contenido |
| Acciones contextuales | Indicación de estado | 0 ms | 160 ms | Aparecen juntas y son operables al instante |
| Papel, búsqueda y gesto del dedo | Estáticos | — | — | No se animan ni retrasan |

Se revisó la grabación simulada del paso Estoxo→Nota fotograma a fotograma y se corrigió el hueco visible y la doble oscuridad del velo móvil. Se corrigieron también la traslación duplicada al interrumpir, la inclusión accidental de una confirmación en la copia y el cierre en caso de fallo de la animación. `review-animations`: aprobado para el diff, pendiente de valorar la sensación en hardware.

Verificación: tipos estrictos, compilación, 82 unitarias, 228 Playwright generales, pruebas adicionales de relevo a Cartafol/texto y fallo de animación, y recorridos de Nota y Subliñador en Chromium y WebKit. Los tests usan datos simulados. Falta prueba física en móvil, teclado real, lector de pantalla y medición de fotogramas bajo carga real; no dar estos puntos por superados.
