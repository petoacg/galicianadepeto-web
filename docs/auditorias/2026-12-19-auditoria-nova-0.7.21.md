# Auditoría nueva · PWA 0.7.21 · 19 dic 2026

Hecha desde la nube sobre la 0.7.21 (fuente `e10537a`, compilación `aba0bd1`), después de descartar todos los encargos anteriores. Es un informe: no se ha cambiado código.

## Qué se ejecutó
- Tipos (`tsc --noEmit --noUnusedLocals --noUnusedParameters`): sin errores.
- `npm test` en `pwa/`: 86/86.
- Compilación con `build.mjs`: correcta.
- Batería `probas/` (Chromium 1243 preinstalado, sin red a Galiciana ni a la pasarela): 274/279. Fallan los cinco de siempre: `polido.spec.mjs` ×4 (Resultados a 320 px gl/es, sorteo de Explorar, obras sen texto) y `reorganizar.spec.mjs:59`. Intentan conectarse a `script.google.com` y `biblioteca.galiciana.gal`.
- Recorrido a 360 × 780 px en tema oscuro y claro: Inicio, Explorar, Gardados, Hemeroteca, Coleccións, Historial, Axustes, Resultados y visor, con el simulador de `probas/galiciana.mjs`.
- axe-core (WCAG 2.0/2.1/2.2 A y AA) en esas 9 pantallas y en los dos temas: **0 infracciones**.

## Límites
- La letra al 115 % no quedó bien simulada: `html{font-size:115%}` no afecta a `--sp-N`. Hay que repetirlo con `--sp-N = N × 1,15 px`.
- No hubo red real, imágenes reales, Pixel, TalkBack ni Safari. Las portadas se ven vacías porque el simulador no tiene imágenes; eso no es un defecto.

## Cifras
- Primera carga: 520 KB de JS en `modulepreload` (179 KB gzip) y 208 KB de CSS que bloquea el render (36 KB gzip). El tope de `publicada.spec.mjs` está en 783 KB y lo publicado ocupa 782 KB.
- Fuente: `app.css` tiene 2403 líneas (252 KB), 179 selectores que empiezan por `html body` y 26 `!important`. `Viewer.tsx` ocupa 105 KB en 755 líneas, y hay 14 líneas de más de 2000 caracteres en `src/`.
- Datos: IndexedDB `galiciana-de-peto` v1. Ya se pide almacenamiento persistente (`StorageSafety`). No hay registro de cuándo se hizo la última copia ZIP.
- Errores: no hay captura de `error` ni de `unhandledrejection`. Si un amigo da con un fallo, no tiene nada que mandarte.

## Propuestas (cada una puede ser un encargo)
1. **Dejar la batería en verde también en la nube.** Simular en `galiciana.mjs` lo que piden los 5 tests que hoy van a la red real. Así la regla «batería completa antes de cada push» se puede cumplir siempre, y un fallo vuelve a significar algo. Pequeño. Sonnet.
2. **Recordar la copia de seguridad.** En Axustes › Copia dos teus datos, mostrar «Última copia: hace N días» y un aviso discreto si hay gardados sin copiar desde hace más de X días. Usaría una clave nueva en `localStorage` y no tocaría el formato de los datos guardados. Es lo que más protege a los usuarios: todo vive solo en su teléfono. Pequeño o mediano. Sonnet.
3. **Ganar margen en la primera carga.** Ver qué de los 520 KB precargados no hace falta para pintar Inicio (por ejemplo, el visor o Gardados) y cargarlo al abrir la pantalla correspondiente; separar el CSS del visor y de las hojas. El objetivo es bajar el tope de 783 KB a unos 650 KB. Mediano. Opus.
4. **Ordenar `app.css` sin cambiar nada visible.** Llevar las reglas `html body …` y los `!important` (restos de los parches ya fundidos) a su regla original, con capturas de antes y después de todas las pantallas comparadas píxel a píxel. Así los cambios futuros de diseño serán más baratos y seguros. Mediano. Opus.
5. **«Copiar informe de erro» en Acerca de.** Guardar localmente los últimos 20 errores no gestionados (sin datos personales: pantalla, versión y mensaje) y ofrecer un botón que los copie, para que quien encuentre un fallo te lo pueda enviar. Pequeño. Sonnet.

Orden recomendado: 1, 2, 5 (rápidas y protegen), luego 3 y 4.
