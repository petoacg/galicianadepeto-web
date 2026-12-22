⚠️ DEGRADED: single-context (las reglas del proyecto no permiten subagentes salvo que la persona responsable lo pida; `docs/traspaso.md`)

# Crítica de UX integral de la PWA (17 dic 2026)

> **Estado (17 dic, tarde):** arreglados y publicados en 0.6.137 los 9 que no cambian criterios (F2, F4, F5, F7, F8, F9, F10, F11, F13), con su regla en `DESIGN.md` › «Crítica de UX (17 dic)». F1 también, en 0.6.138 («Páx. 9 · 11/85» y número impreso en fichas e «Ir á páxina»). F3 en 0.6.139 (página guardada sin red: qué está a salvo y «Ver a nota»). F6 en 0.6.140 («Sacar deste cartafol»). F12 en 0.6.141 (vieira en «Todo o gardado»). F14 resuelto: el aviso del primer guardado se mantiene y queda apuntado como excepción. F15 en 0.6.142 («Gardar» de la Nota también abajo, sobre el teclado). **Los 15 hallazgos están cerrados.**

`/impeccable critique` sobre la web publicada **0.6.136** (`main` en 5981297), pasarela 28, con datos reales de Galiciana.

**Cómo se miró.** Chromium (Playwright) con perfil de Pixel (412 × 915, táctil, Android 16), primero como app instalada (`display-mode: standalone` simulado en CSS y JS, como dice `docs/traspaso.md`), después en el navegador del móvil y por último en el escritorio (1440 × 900); oscuro, claro y letra al 115 %. Recorrido real: buscar, guardar con la vieira, Organizar, visor (busca en la página, Accións), Gardados (crear cartafol, Todo o gardado, nota, meter en cartafol, quitar), Historial, Explorar, «Un día», Hemeroteca (letra y año de una publicación), Coleccións, Índices y Axustes. Estados: carga, vacío (primer uso y busca sin resultados), error de la pasarela y sin conexión. No es el Pixel de verdad: los gestos, la barra del sistema y el teclado real no se pueden ver así.

Cuenta: 15 hallazgos (0 P0 · 2 P1 · 5 P2 · 8 P3). 9 se pueden arreglar sin cambiar criterios; 6 tocan algo decidido en `DESIGN.md` (o en el código como decisión) y se proponen.

## Puntuación (heurísticas de Nielsen)

| # | Heurística | Nota | Problema clave y lo que daría el punto siguiente |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | Barras finas, esqueletos y avisos claros; pero una miniatura en camino enseña la marca de «Sen miniatura» (F4) y el aviso de sin conexión tapa el error del visor (F2). F2, F4 → 4 |
| 2 | Lenguaje del mundo real | 3 | Gallego cuidado y términos de archivo; dos numeraciones de página en la misma pantalla (F1). F1 → 4 |
| 3 | Control y libertad | 3 | Deshacer en todo lo que borra, hojas con «Feito», Atrás fiable; desde un cartafol sólo se puede «Quitar de Gardados» (F6). F6 → 4 |
| 4 | Coherencia | 3 | Sistema muy unido; fallan la numeración (F1), la etiqueta que cambia al llegar el índice (F7), el icono de «Todo o gardado» (F12) y el aviso del primer guardado (F14). F1, F7 → 4 |
| 5 | Prevención de errores | 3 | Confirmación antes de perder una nota, «Crear» apagado con nombre repetido; «Quitar de Gardados» dentro de un cartafol borra más de lo que parece (F6). F6 → 4 |
| 6 | Reconocer antes que recordar | 3 | Historial, Continuar lendo, Tal día, consejo de la vieira; el icono de cartafol de cada tarjeta va sin texto. F6 → 4 |
| 7 | Flexibilidad y eficiencia | 3 | Selección múltiple, buscas guardadas, atajos, filtros; el diálogo de cartafol obliga a un toque de más (F5). F5 → 4 |
| 8 | Estética y minimalismo | 3 | Limpio y con carácter; la portada de Índices pide demasiadas decisiones (F8) y la Hemeroteca filtra meses con dos números (F10). F8 → 4 |
| 9 | Recuperarse de errores | 3 | Mensajes que dicen qué pasa y qué hacer, con «Copiar detalles do erro»; en el visor sin conexión la salida es circular (F3). F2, F3 → 4 |
| 10 | Ayuda y documentación | 3 | «Como buscar», gestos en Axustes, consejo de la vieira; Índices no avisa de que Galiciana tarda casi un minuto (F8). F8 → 4 |
| **Total** | | **30/40** | **Bien** (base sólida; arreglar lo flojo) |

(La auditoría del 15 dic dio «unos 16/20» con otra escala: técnica, no heurística. No son comparables.)

## Veredicto de especificidad

**Hecho para este producto, no intercambiable.** El estante de Gardados con recortes de periódico un poco girados, la vieira como gesto de guardar y como pestaña, «Tal día como hoxe» con portadas reales y «hai 100 anos» en color, el visor oscuro para que el papel sea lo más luminoso, el lenguaje de archivo («Nota de referencia», «cartafol», «Atopada buscando “Rianxo”»): nada de esto lo podría usar otra app tal cual. Donde se vuelve genérica es en las pantallas de catálogo (Índices, el año de una publicación), que son formularios de Material sin la voz de las demás.

- **Detector (código):** `pwa/src` e `index.html`: 1 aviso, «Repeating-gradient stripes» en `index.html`. Falso positivo: es la barra indeterminada de la pantalla de arranque, el mismo caso que el «marquee» que ya está ignorado en `.impeccable/config.json`.
- **Detector (web publicada, 390 × 844):** 2 avisos «hover-layout-shift» («Como buscar» y la lupa de Inicio moverían un vecino 8 px al recibir el foco). Medido con foco por programa y con Tab: 0 px de movimiento. Falso positivo.
- **Superposición en el navegador:** no se inyectó (se usó el detector por URL y capturas propias).

## Impresión general

La app ya se siente instalada y propia: los flujos centrales (buscar → guardar → organizar → volver a leer) funcionan con datos reales y casi todo lo que borra se puede deshacer. Lo que más daña ahora no es el aspecto, sino dos momentos de confianza: el investigador no sabe qué número de página citar (la página impresa o la imagen) y, sin red, el visor de una página guardada le tapa el error y le manda a Gardados, que es de donde viene. La mayor oportunidad: que la espera de la red se lea siempre como espera y no como fallo.

## Lo que funciona

1. **Gardados como estante.** La portada con «Todo o gardado» y las miniaturas giradas, los cartafoles con su última página de sello y «1 páxina · 1 nota · última: hoxe»: se reconoce lo guardado de un vistazo, que era el problema del 13 dic.
2. **Errores con salida.** Sin conexión y con la pasarela caída, Resultados dice qué pasa («Non hai conexión con Galiciana» / «Galiciana non responde agora. Téntao de novo nuns minutos»), ofrece Reintentar y Abrir Gardados y permite copiar los detalles. Una busca sin resultados explica el OCR en vez de decir «0».
3. **Organizar en una sola hoja.** Nota de referencia arriba, «Todo o gardado» fijo y los cartafoles debajo, con «Feito» a mano; el aviso «Gardada en «Castelao en Rianxo»» confirma sin ruido.

## Problemas por prioridad

**[F1 · P1] Dos numeraciones de página en la misma pantalla.** Resultados dice «Páxina 9», «Páxina 10», «Páxina 13», «Páxina 18»; en el visor, la cabecera dice «Páxina 9 · imaxe 11 de 85», pero la cápsula dice «Páx. 11 / 85» y las páginas con coincidencias son «11 12 15 20». *Por qué importa:* quien investiga cita páginas; ver 9 y 11 a la vez para la misma hoja siembra la duda de qué número es el bueno, y las fichas de coincidencias no se corresponden con la lista de Resultados. *Arreglo:* una sola regla: la página impresa cuando existe y la imagen sólo como dato secundario («Páx. 9 · 11/85» en la cápsula; las fichas con el número impreso). *Comando:* `/impeccable clarify`. **Toca `DESIGN.md`** (filas fijas de la cápsula): se propone.

**[F2 · P1] Sin conexión, el aviso de arriba tapa el error del visor.** Al abrir sin red una página guardada, la franja «Sen conexión. Os teus gardados e notas consérvanse…» se dibuja encima del mensaje «Non se puido abrir a páxina…»; sólo asoma «Os teus Gardados ábrense sen conexión.» (captura 92). *Por qué importa:* el lector no ve qué ha fallado; sólo ve una frase que parece decir lo contrario de lo que pasa. *Arreglo:* en el visor, la franja empuja el contenido o el error se coloca bajo ella; comprobarlo en instalada y en pantalla completa. *Comando:* `/impeccable harden`. Se arregla sin cambiar criterios.

**[F4 · P2] Una miniatura que aún no ha llegado se pinta como «Sen miniatura».** En «Un día na hemeroteca» las tres portadas salen con la imagen tachada durante el primer medio segundo, y en el escritorio las miniaturas de Resultados seguían así a los 2,5 s; Explorar sin red deja el recuadro de papel vacío. *Por qué importa:* la marca tachada significa «roto»; el lector cree que falta la imagen cuando sólo viene despacio, justo lo que `PRODUCT.md` pide evitar («lo lento es la red, y se diseña la espera»). *Arreglo:* mientras no haya URL o la imagen esté en camino, el papel liso con el pulso del esqueleto; la marca tachada sólo tras `onError`. *Comando:* `/impeccable harden`. Se arregla sin cambiar criterios.

**[F3 · P2] En el visor sin red, «Abrir Gardados» es una salida circular.** El aviso común (`OfflineWayOut`) dice «Os teus Gardados ábrense sen conexión» y ofrece «Abrir Gardados», también cuando la página que falla se abrió desde Gardados y está «Gardada con nota». *Por qué importa:* promete algo que en ese momento no se cumple (la imagen no está en el dispositivo) y devuelve al punto de partida. *Arreglo:* en el visor de una página guardada: «Esta páxina vese cando volva a rede. A túa nota e os teus cartafoles están a salvo.», con Reintentar y, si hay nota, «Ver a nota». *Comando:* `/impeccable clarify`. **Toca `DESIGN.md`** (› Interacción, «Detalles con carácter»: el aviso vale para el visor): se propone.

**[F5 · P2] «Novo cartafol» abre sin el teclado.** Con el dedo, el foco va al diálogo, no al campo «Nome do cartafol» (medido: `activeElement` es la `section` del diálogo), así que hay que tocar otra vez para escribir; lo mismo en «Renomear». *Por qué importa:* es el diálogo más usado de Gardados y su único fin es escribir un nombre. *Arreglo:* si el diálogo lleva un campo, el foco va al campo también con el dedo; la regla del 30 nov («el diálogo toma el foco para que ningún botón parezca pulsado») sigue para los diálogos sólo de botones. *Comando:* `/impeccable polish`. Se arregla sin cambiar criterios (la regla está en el código, `FolderSheet.tsx` › `AlertDialog`, no en `DESIGN.md`; conviene confirmarlo con la persona responsable igualmente).

## Señales por persona

- **Casey, móvil con una mano y red lenta:** la busca tarda unos 20 s con la barra fina como única pista tras el esqueleto; las portadas tachadas del día parecen rotas (F4); el «Gardar» del editor de Nota está arriba a la derecha, fuera del pulgar (F15); el diálogo de cartafol pide un toque de más (F5).
- **Jordan, primera vez:** el consejo «A vieira garda a páxina…» aparece en el momento justo y se cierra con «Entendido»; en cambio la portada de Índices le pone delante «Índices / Por título», «Máis opcións», tres chips, el campo y tres ejemplos, y después casi un minuto sin respuesta (F8).
- **Sam, lector de pantalla y teclado:** las etiquetas son buenas («Gardar páxina 10», «Organizar páxina 10 en cartafoles»), pero mientras llega el índice la página sin número se anuncia como «Abrir a páxina –» y luego cambia (F7).
- **Investigadora (perfil del producto, `PRODUCT.md`):** guarda, anota y archiva bien; tropieza al citar (F1) y al querer sacar una página de un cartafol sin borrarla de todo (F6).

## Observaciones menores

- **F6 · P2:** dentro de un cartafol, el ⋮ de una página sólo ofrece «Quitar de Gardados» (que pregunta «Quitar a páxina e a súa nota?»); para sacarla sólo de ese cartafol hay que ir a Organizar y desmarcarlo. *Propuesta* («El menú ⋮ no cambia», `DESIGN.md` › Organizar): en la vista de cartafol, «Sacar deste cartafol».
- **F7 · P3:** la etiqueta de página cambia al llegar el índice: «Páxina sen número» → «Páxina 6», «Páxina 9» → «Páxina 9 · imaxe 11». Arreglo: «Páxina …» con la misma tinta hasta tener el dato, como la cápsula.
- **F8 · P2:** Índices del catálogo: la causa es Galiciana (SPARQL ~51 s), pero la pantalla no lo dice antes de buscar. Arreglo: una línea junto al campo, «Galiciana tarda case un minuto en responder aquí».
- **F9 · P3:** una busca vacía de una sola palabra ofrece «Buscar tamén páxinas sen todas as palabras», que no aplica. Ocultarlo con una palabra.
- **F10 · P3:** año de una publicación con dos números (Abrente, 1929): filtro «Todo o ano · Outubro · Novembro» para dos filas. Sin filtro de meses por debajo de, por ejemplo, 8 números.
- **F11 · P3:** «Ano 1929 · Cambiar» (icono a ~38 px) y «Copiar detalles do erro» (texto a 28 px) no empiezan en el margen de 20 px que manda `DESIGN.md` › Espacio. Arreglo: cumplir la regla.
- **F12 · P3:** en Organizar y Gardar en, «Todo o gardado» lleva una caja de archivo; la pestaña y el estante, la vieira. *Propuesta:* la vieira de línea también ahí.
- **F13 · P3:** Explorar sin red: «Un número ao chou» enseña un papel vacío y «Ver ese día» sigue activo, aunque fallará. Arreglo: el aviso de sin conexión en la tarjeta o el botón apagado con su motivo.
- **F14 · P3:** el primer guardado dice «A túa primeira páxina. Está en Gardados · Organizar»; `DESIGN.md` dice que el aviso es «siempre «Páxina gardada · Organizar»». *Pregunta:* o se apunta la excepción en la regla o se quita.
- **F15 · P3:** editor de Nota: «Gardar» arriba a la derecha, en gris hasta escribir. *Propuesta:* repetir «Gardar» a la altura del pulgar sobre el teclado.

## Preguntas para pensar

- ¿Qué número cita un investigador: la página impresa o la imagen de Galiciana? Si es la impresa, ¿debería la imagen desaparecer de todo salvo de «Datos da publicación»?
- ¿Tiene sentido que una página guardada guarde también su imagen en el dispositivo (sólo las guardadas, no un archivo offline)? Resolvería F2/F3 de raíz, pero cambia `PRODUCT.md` («no incorpora un archivo offline de imágenes»).
- Índices tarda un minuto por Galiciana: ¿merece seguir en Explorar a la vista o mejor detrás de «Máis»?

## Todos los hallazgos

| ID | P | H | Dónde | Qué | Arreglo | ¿Toca `DESIGN.md`? |
|---|---|---|---|---|---|---|
| F1 | P1 | 2, 4 | Resultados ↔ visor (cabecera, cápsula, fichas) | Página impresa e imagen mezcladas (9 / 11) | Una regla: impresa primero, imagen secundaria | Sí (cápsula): propuesta |
| F2 | P1 | 1, 9 | Visor sin conexión | La franja «Sen conexión» tapa el error | Que la franja empuje o el error vaya debajo | No |
| F3 | P2 | 9 | Visor sin conexión, página guardada | «Abrir Gardados» circular y promesa falsa | Texto propio del visor, Reintentar y «Ver a nota» | Sí («Detalles con carácter»): propuesta |
| F4 | P2 | 1 | Un día, Resultados (escritorio), Explorar sin red | Imagen en camino = marca «Sen miniatura» | Papel con pulso hasta `onError` | No |
| F5 | P2 | 7 | Gardados › Novo cartafol / Renomear | El foco no va al campo con el dedo | Foco al campo si lo hay | No (regla de código del 30 nov) |
| F6 | P2 | 3, 5 | Cartafol › ⋮ de página | Sólo «Quitar de Gardados» | «Sacar deste cartafol» | Sí (⋮ no cambia): propuesta |
| F8 | P2 | 8, 10 | Índices do catálogo | Muchas decisiones y un minuto sin aviso | Avisar del tiempo antes de buscar | No |
| F7 | P3 | 4 | Resultados, accesibilidad | «sen número» / «–» cambia a «Páxina 6» | «Páxina …» hasta tener el dato | No |
| F9 | P3 | 8 | Busca sin resultados | Ofrece «sen todas as palabras» con una palabra | Ocultarlo con una palabra | No |
| F10 | P3 | 8 | Hemeroteca › año | Filtro de meses para dos números | Sin filtro bajo un umbral | No |
| F11 | P3 | 4 | Hemeroteca › año; errores | Fuera del margen de 20 px | Cumplir la regla del margen | No |
| F12 | P3 | 4 | Organizar, Gardar en | Caja de archivo en vez de vieira | Vieira de línea | Sí (icono): propuesta |
| F13 | P3 | 1, 5 | Explorar sin red | Papel vacío y «Ver ese día» activo | Avisar o apagar con motivo | No |
| F14 | P3 | 4 | Aviso del primer guardado | Contradice «siempre Páxina gardada» | Apuntar la excepción o quitarla | Sí: pregunta |
| F15 | P3 | 7 | Editor de Nota | «Gardar» fuera del pulgar | Repetirlo sobre el teclado | Sí (patrón de cabecera): propuesta |

## Carga cognitiva

Moderada-baja: fallan 2 de 8 puntos. «Opciones mínimas» en la portada de Índices (más de 4 decisiones a la vez) y «Memoria de trabajo» por F1 (recordar qué número era el de Resultados al llegar al visor). Inicio, Gardados y el visor están dentro del límite (≤ 4 acciones visibles por punto de decisión).

## Recorrido emocional

El pico está en el visor con la palabra marcada y en el estante de Gardados; el final de cada flujo (guardar → «Gardada en «Castelao en Rianxo»») cierra bien. Los valles: la espera de la busca (~20 s) y de Índices (~1 min) y, sobre todo, abrir sin red una página guardada, que es el momento de más necesidad de calma y el que peor se explica.

## Notas del método (no se guardan como instantánea)

- Método degradado (un solo contexto) por la regla del proyecto sobre subagentes; Assessment A (diseño) se hizo antes de mirar el detector.
- Instantánea de impeccable: no se guardó en `.impeccable/critique/` del repo público (aunque esté en `.gitignore`), por petición de la tarea; este documento la sustituye. Sin tendencia: primera crítica guardada aquí.
- No había `.impeccable/critique/ignore.md`; se respetaron las exclusiones de `PRODUCT.md` (horizontal y letra al 200 % fuera).
- Falso positivo conocido (`DESIGN.md`): las capturas de página entera de Playwright enseñan «Atallos de teclado» en Axustes; no se cuenta.
- Capturas y guiones en el directorio temporal de la sesión; nada en el repositorio público.
