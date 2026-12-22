# Limpieza y depuración de la PWA 0.6.191

Fuente `a73e4d9`, limpieza separada `4a26b1f`, compilación `4f0f777`. Publicación automática `50406817498`; despliegue Pages `50406922292`.

- Se hicieron internos cinco símbolos usados dentro de sus módulos. Los 15 archivos señalados por knip y Playwright en desarrollo se conservaron: incluyen compilación, publicación, compatibilidad y pruebas. TypeScript no detectó símbolos locales sin uso y jscpd no encontró duplicados exactos.
- Se recuperó la procedencia de la numeración de Galiciana en las referencias con folio catalogado. La nota, la copia, la cita y la acción de compartir usan la misma referencia; sin atribuir folio a una página PDF o a un número de imagen sin etiqueta. La nota personal no se añade a la referencia.
- Se corrigieron pruebas antiguas: recorrido de scroll suficiente, espera a la estabilidad del facsímil, reconocimiento del resaltado intencionado al regresar y portada de Explorar simulada. Se añadió una prueba unitaria de etiquetas y PDF.
- Vite de desarrollo pasó de 7.3.7 a 7.3.8, que corrige GHSA-p4f5-76q4-ffq7. npm audit, incluyendo desarrollo, terminó sin avisos en pwa y probas. El servidor de desarrollo de la PWA se configura en 127.0.0.1.
- Comprobación: compilación y tipos; 82 unitarias; 221 Playwright en Chromium con dos trabajadores y portada simulada en el caso indicado; dos pruebas de referencias en WebKit; layout_apply.py con todas las comprobaciones «ya». Antes de estos ajustes, la suite registró fallos y dos pruebas intermitentes se repitieron de forma aislada. El resultado automatizado no equivale a una prueba física.
- Se preservaron `.codex-attachments/` y la rama local main divergente. No se modificó la pasarela, el repositorio histórico ni los datos del usuario. La comprobación de TalkBack, VoiceOver, móvil físico y condiciones reales sigue pendiente.
