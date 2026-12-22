# Cierre de tanda: estados vacíos, carga y error · PWA 0.7.15

Fecha de comprobación: 19 de diciembre de 2026.

## Base y publicación

- PWA pública: **0.7.15**.
- Commit fuente: `4f3c2f75451e2cb3f2d8d5f606fde7da21ed64e7`.
- Compilación pública: `554a2aaabbdf5f8f60869cec459105fb7ec90e63`.
- GitHub Actions `Publicar` y `pages build and deployment`: éxito. La publicación corresponde a [GitHub Pages](https://petoacg.github.io/galicianadepeto-web/).
- Esta tanda no produjo cambios de producto: las pruebas no reprodujeron un fallo nuevo y las reglas vigentes ya describen los comportamientos observados. No se creó una versión artificial ni se lanzó una compilación sin cambios de PWA.

## Cobertura comprobada

Se recorrieron estados móviles con Playwright/Chromium sobre la compilación local del commit público, con viewport móvil y fixtures o fallos controlados según cada prueba.

1. **Inicio y recomendaciones:** si no hay recomendaciones publicadas, Inicio no deja un bloque vacío. En error de red mantiene la altura reservada, distingue el error de la ausencia, anuncia `role=status` y ofrece reintentar; el éxito sustituye el estado y conserva el encuadre.
2. **Explorar y Hemeroteca:** el esqueleto queda bajo el buscador y no desplaza el título cuando llegan los datos. Si falla la portada, conserva el día y deja reintentar; el fallo de colecciones no se presenta como lista vacía. También se conserva el número local cuando falla el índice remoto.
3. **Resultados y búsqueda local:** una consulta sin coincidencias tiene mensaje propio, no se confunde con error y no desborda a 320, 360 ni 412 px. Un período vacío mantiene los filtros enviados y permite editar el período. La búsqueda local mantiene la altura y muestra la señal de carga y el contador `0/0`, también con movimiento reducido y a 320/412 px.
4. **Visor y conexión:** un PDF que no se entrega ofrece reintento o el original; un fallo de OCR no se llama ausencia de texto, y las publicaciones sin texto no ofrecen revisar OCR. Guardados y notas siguen disponibles sin conexión; el estado sin red ofrece acceso a Gardados.

## Pruebas ejecutadas

Dos ejecuciones focalizadas de Playwright: **9/9** y **10/10** aprobadas. Total **19/19**. Las pruebas cubrieron Home, Explorar, búsqueda, visor, OCR, PDF y modo sin conexión. La primera invocación fue bloqueada por `listen EPERM` y por un cierre externo de Chrome del sandbox; se repitió con el permiso local requerido y pasó completa.

No se repitieron TypeScript, compilación ni las baterías unitarias/generales porque no se modificó código de la PWA en esta tanda; la compilación de 0.7.15 se publicó con el workflow exitoso indicado arriba. No se ejecutó la batería completa de Playwright. Los fixtures demuestran la lógica y la distribución móvil, no la respuesta de cada servicio real en una red concreta. No se probó en teléfono físico ni iPhone; esas comprobaciones corresponden a la persona responsable.

## Criterio vigente

Distinguir siempre **cargando**, **vacío confirmado**, **fallo recuperable** y **sin conexión**. No llamar «vacío» a un error; contextualizar la ausencia con la consulta/filtros cuando ayude; reservar el espacio mientras se resuelve si evita un salto; conservar el contexto de lectura o selección al fallar; ofrecer reintento solo cuando tenga sentido; no ofrecerlo para límites permanentes; y dirigir a datos locales cuando la red falte. En móvil, los avisos y acciones deben caber, ser accesibles y no desplazar sin necesidad los controles que se están usando. Este criterio consolida lo que ya vigilan `DESIGN.md` y las pruebas citadas; no cambia el comportamiento de producto.

## Planes relacionados

Los planes del movimiento 001 y 002, pedidos originalmente como auditoría de solo lectura, se han copiado y actualizado a la base 0.7.15 en [`docs/planes/movement-audit-0.7.15/`](../planes/movement-audit-0.7.15/). No forman parte de esta tanda ni se declaran ejecutados.

