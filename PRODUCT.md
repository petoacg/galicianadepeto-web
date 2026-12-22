# Galiciana de Peto

 <!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

App principal (desde el 25 nov 2026): web instalable (PWA) en `pwa/`, con React 19, TypeScript y Vite (la versión publicada se apunta en el [traspaso](docs/traspaso.md)). Se publica en GitHub Pages (`petoacg/galicianadepeto-web`) y llega a Galiciana a través de la pasarela en Google Cloud Run (`gateway/server.mjs` en el mismo repositorio; detalles y URL en el [traspaso](docs/traspaso.md)).

Segunda versión, en pausa desde el 6 dic 2026: APK de Android en Kotlin / Jetpack Compose, Material 3, Navigation Compose, OkHttp, Coil y Jsoup (0.4.5). Mientras siga en pausa, todo el trabajo va a la PWA. **La PWA dirige el criterio y la APK se adapta a ella en lo posible:** lo que se decide y funciona en la web se lleva después a la APK, no al revés.

## Product Purpose

Consultar los documentos de Galiciana, investigar en su hemeroteca, leer páginas digitalizadas con búsqueda OCR y organizar hallazgos mediante páginas guardadas, carpetas (anidadas, como los marcadores del navegador) y notas de referencia.

Desde el 6 dic 2026 (arquitectura A), Gardados se abre con los cartafoles como portada: «Todo o gardado» (el Arquivador xeral) primero y después cada cartafol, en el orden fijo que guarda el lector (`fav_folders`; ni la actividad ni entrar y volver lo cambian, ver DESIGN.md › Espacio), con lo que hay dentro sin bajar de nivel y «última: …» cuando hay fecha real. Dentro de un cartafol hay una sola lista de páginas; la nota es parte de su página y «Con nota» es un filtro, no una pestaña. Las buscas guardadas viven en Historial («Gardadas»). Quitar con la vieira una página que tiene nota pregunta antes («Quitar as dúas») y ofrece «Desfacer»; guardar justo después de estar en un cartafol ofrece «Engadir a [cartafol]». Esto sustituye a los segmentos Páxinas / Notas / Buscas del 3 dic.

## Operating Context

El usuario investiga nombres, publicaciones y noticias históricas. La búsqueda y la lectura deben conservar el contexto entre pantallas. Se prueba en un Pixel 10 y en los Mac del usuario; no hay iPhone para pruebas. La app tiene que sentirse instalada y ágil en cualquier teléfono: lo lento es el camino hasta los datos (GitHub Pages, la pasarela en Cloud Run y Galiciana), no el aparato.

Prioridad (14 dic): 1) PWA instalada, 2) navegador del móvil, 3) escritorio, que solo tiene que funcionar: el proyecto es «de peto»; para el escritorio ya está la Galiciana original (ver DESIGN.md › Prioridad de plataformas).

Uso real: teléfono en vertical, con la letra al 100 % o al 115 % (el ajuste del teléfono de pruebas); las dos se revisan. La orientación horizontal y la letra ampliada al 200 % quedan fuera de las revisiones de diseño por decisión del usuario (lista en `.impeccable/critique/ignore.md`); la app no se bloquea en vertical.

## Capabilities and Constraints

Los documentos, metadatos e índices proceden del servicio de Galiciana. El texto OCR y las coordenadas ALTO pueden diferir; los fallos de conexión no deben presentarse como cero resultados. Las páginas gardadas, los cartafoles y las notas existentes deben conservarse. Los documentos se muestran con sus colores originales.

## Brand Commitments

Nombre confirmado: «Galiciana de Peto». El aviso legal ya lleva autor (petocg) y contacto. El código (web y Android) se distribuye bajo GPL-3.0-only en los dos idiomas (decisión del 9 dic 2026, que sustituye a la CC BY-NC 4.0 que quedaba en el castellano). El aviso remite a los derechos indicados en cada documento, sin presumir dominio público de todos los fondos.

El tema se elige en Axustes: «Escuro» (lo predeterminado, desde el 9 dic 2026; antes «Como o teléfono»), «Claro» o «Como o teléfono»; la elección manda desde el primer pintado. El oscuro es el de las capturas aportadas. El visor sigue el tema elegido: cabecera y cápsula usan la superficie del tema, mientras que el escenario alrededor del papel es gris piedra cálido en claro y oscuro cálido en oscuro. El documento escaneado conserva sus colores originales. La APK sigue siendo sólo oscura; debe ganar los mismos tres temas que la web.

El usuario mantiene los colores principales de identidad gallega y aprueba un diseño moderno, rápido e intuitivo. Se conserva la vieira. El término exacto «Nota de referencia» es una decisión explícita del usuario y un guiño al mundo archivístico e investigador.

## Product Principles

**Arriba se consulta el documento. Abajo se trabaja sobre la página.** Este criterio guía cualquier ampliación del visor. La lupa superior reúne la consulta de toda la obra y reutiliza las páginas ya identificadas en Resultados. La «Mesa de traballo» sirve para leer, localizar palabras dentro de la página, pasar de hoja y trabajar con el material. Un investigador que recorre coincidencias locales debe seguir en la misma página, incluso al llegar a la última.

- Agilidad: todo responde al instante y nada hace esperar; lo lento es la red, y se diseña la espera.
- Buscar, leer y guardar con pocos pasos y controles reconocibles.
- Dar protagonismo a los documentos y a los hallazgos.
- Mostrar los límites del OCR y del servicio sin perder el contexto.
- Proteger las anotaciones y los cambios sin guardar.
- Cada control dice lo que hace, y el texto que cambia nunca empuja a las acciones fijas.

## Evidence on Hand

Página real aportada: El Pueblo Gallego, 01/07/1975, página 15, grupo 1264535. Siete consultas comprobadas en servicio, texto y coordenadas; evidencia en verification/REFERENCE_PAGE.md. La aplicación contiene páginas gardadas y notas reales del usuario; las pruebas de almacenamiento de esta revisión usan preferencias aisladas.

## Navigation and scope

Hemeroteca ofrece el índice alfabético de periódicos y revistas y sus años/números. «Tal día como hoxe» (Inicio) y «Un día na hemeroteca» (Explorar) abren los diarios de un día concreto: es una puerta de entrada al archivo, no un calendario de efemérides redactado. «Tal día» está precalculado por meses (`pwa/public/hoxe/`) y, cuando la miniatura de Galiciana es pequeña, usa portadas propias, sin marco y con el tono del papel (hasta noviembre de 2027).

«Recomendacións da casa» (Inicio, desde el 30 nov 2026) son hasta ocho páginas o publicaciones que elige el admin desde un cartafol de sus Gardados, con su Nota de referencia como porqué y zonas señaladas en la página, cada una con su comentario. Se publican desde el teléfono del admin a la pasarela en Cloud Run (`GCS_BUCKET`), con una clave que sólo está en ese teléfono y en la variable `CLAVE_ADMIN` de Cloud Run; quien visita sólo las lee. Sustituyen a «Obras destacadas».

Primer uso: Inicio ya no propone buscas de ejemplo («Proba con» se quitó el 30 nov 2026); los ejemplos que se pueden tocar están en «Como buscar», tras el «?» de la caja. Una busca sin resultados no se presenta como «0 obras»: dice que no se encontró nada en las páginas de Galiciana y explica que el OCR confunde letras. Colecciones agrupa otros tipos de documentos, con una ficha antes de abrir la copia. «Índices do catálogo» (antes Materias y datos del catálogo) separa índices y herramientas técnicas de la búsqueda OCR. «Sucesos y sociedad» es una opción temática orientativa dentro de los filtros generales, no un repositorio ni una clasificación editorial del archivo.

## Datos de investigación y portabilidad

La app se utiliza online para consultar Galiciana. No incorpora un archivo offline de imágenes, documentos ni OCR. Se mantienen las descargas existentes de JPEG y PDF. Sin cuentas ni inicio de sesión.

Los datos personales de investigación se almacenan en el teléfono: páginas gardadas, cartafoles y asociaciones, Notas de referencia (cada una con su página: no quedan notas sueltas), consultas recientes, búsquedas guardadas, borrador con filtros, contexto de lectura y preferencias. Una copia ZIP ligera y versionada permite exportarlos/importarlos sin incluir documentos descargados. La importación se previsualiza; «Combinar cos meus datos» es lo predeterminado y conserva las diferencias, y «Substituír os teus datos actuais» («Reemplazar…» en español) exige confirmación explícita.

La etiqueta abreviada del icono es «GdPeto», por indicación del usuario. No sustituye el nombre «Galiciana de Peto» dentro de la app o en su aviso legal.

## La PWA, app principal

Desde el 25 de noviembre de 2026 la web instalable es la app principal y la referencia de diseño (DESIGN.md); la APK ya no es su modelo. Conserva el nombre «Galiciana de Peto», la abreviatura «GdPeto», la vieira, los destinos Buscar / Explorar / Gardados y el término «Nota de referencia». Se usa sin instalar, pero invita a instalarla: una tarjeta en Inicio («Instalar» / «Agora non») y un aviso tras la primera búsqueda de cada visita, hasta que se instale; un interruptor de Axustes los apaga. Instalada, aparece en el menú de compartir de Android, tiene accesos directos y comparte páginas con un enlace que abre GdPeto.

La investigación personal reside en IndexedDB, separada por navegador, perfil y origen. No hay cuentas ni sincronización automática; la copia ZIP compatible con Android permite trasladarla. La interfaz puede abrir los datos locales sin conexión; imágenes, documentos, metadatos y OCR se consultan online. La pasarela mantiene sesiones de consulta temporales y aisladas, sin almacenar la investigación personal.

Publicada en https://petoacg.github.io/galicianadepeto-web/ (GitHub Pages), con Google Cloud Run (`gateway/`) como pasarela hacia Galiciana y Cloud Storage para «Recomendacións da casa». La pasarela JVM y el contenedor Docker de mismo origen quedan como alternativa no usada; detalles en `docs/PWA_IMPLEMENTATION.md`.

## Idioma

La interfaz está en gallego por defecto y en español a elección del usuario en Axustes, por indicación del usuario. El contenido de los documentos se muestra como lo ofrece Galiciana.

Axustes reúne lo que se elige una vez (idioma, tema, historial, instalar) y, debajo, Acerca de con el aviso legal y las fuentes. El Historial junta las buscas hechas y las obras abiertas; anotar las obras está apagado por defecto: es un rastro personal y no viaja en la copia.

## Modos de uso

La PWA se usa de tres maneras en el móvil y todo se diseña y prueba para las tres: instalada, en una pestaña del navegador y en una pestaña a pantalla completa.
