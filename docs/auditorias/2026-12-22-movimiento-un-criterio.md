# Movimiento: mapa de cobertura y un solo criterio (22 dic 2026)

Base: 0.7.68. Se leyó el código de cada pantalla y se midió con el teléfono emulado (Pixel 7, táctil). El criterio resultante está en [DESIGN.md](../../DESIGN.md) › «Movimiento: un solo criterio».

## Qué pasaba

El movimiento estaba cuidado al cambiar de pestaña, al abrir una portada, en las hojas y en Axustes. En cambio, todo lo que ocurría **dentro de la misma pantalla** aparecía de golpe. La causa principal: la transición sólo se activaba si cambiaba el nombre de la pantalla, así que pasar de Coleccións a una colección, o de Hemeroteca a una publicación, no contaba como navegar.

## Mapa

| Pantalla | Ya estaba bien | Iba de golpe | Ahora |
|---|---|---|---|
| Inicio | Pestañas, vuelo de portadas, latido | — | Igual |
| Buscar (formulario) | Llegada de la pantalla | Publicación, Período, Tema; paso de formulario a resultados | Se despliegan; la página acompaña al período; el paso es una navegación |
| Resultados | Ola al llegar | Opcións, obras sin texto, «Ver as N fichas», más resultados, barra de selección | Despliegue, deslizamiento y barra que sube |
| Explorar | Vuelo, estante | Línea del tiempo | Se despliega con su hueco |
| Coleccións y colección | Vuelo de la portada | Entrar en la colección; obras al llegar y al cargar más | Navegación y ola |
| Ficha | Vuelo de ida y vuelta | Texto completo | Se despliega |
| Son y vídeo | Van en la ficha | — | Igual |
| Hemeroteca y publicación | Ola en los títulos | Entrar en la publicación; números al cambiar de año o de mes; título completo | Navegación; los números que siguen se deslizan y los nuevos llegan en ola |
| Un día | — | Llegada de las portadas; «Como se escolle?» | Ola y despliegue |
| Índices y registros OAI | Pestañas | Entrar en un concepto; abrir un registro; identificadores | Navegación, paso dentro de la página y despliegue |
| Gardados | Ola, hojas, vuelo | Quitar, deshacer y mover páginas; ramas del árbol; barra de selección | Deslizamiento, despliegue y barra que sube |
| Reorganizar | — | ↑ y ↓ | La fila se desliza a su nuevo sitio |
| Cronoloxía | — | Décadas; entrar | Despliegue y navegación |
| Gardar en | La hoja | Árbol, «Novo», «Dentro de» | Se despliegan |
| Historial | — | Quitar y deshacer una fila | Deslizamiento |
| Axustes | Idioma, Tema, Axuda | Acerca de, Atallos, Outros recursos | Mismo despliegue en todos |
| Axuda da busca | Flecha y fundido | La altura | Mismo despliegue |
| Visor, cápsula y Mesa | Física propia | — | Sin cambios; sólo la bibliografía toma los tiempos comunes |
| Recortar | Fundidos en su sitio | — | Sin cambios: la barra se mide y no debe crecer |
| Menús, diálogos, avisos | Entrada | La salida sólo se apagaba | Vuelven hacia donde salieron |

## Coreografía de cada momento

| Momento | Guía | Acompaña | Relación |
|---|---|---|---|
| Desplegar | El panel que se abre | La flecha; lo de abajo | Juntos, misma familia de tiempo |
| Quitar una fila | Las filas que cierran el hueco (320 ms) | La que se va, apagándose donde estaba (160 ms) | Juntas desde el primer fotograma |
| Subir un cartafol | La fila tocada | Su vecina, en sentido contrario | Juntas |
| Cambiar de año | Los números nuevos, en ola de 150 ms de retardo como mucho | Los que siguen | Solapadas |
| Entrar en un sitio | La pantalla | Su contenido, dentro de ella | Llevado |

## Descartado

- Un fundido en cada miniatura al cargar: con muchas a la vez parpadea y compite con el latido.
- Mover toda la lista al cambiar de orden, filtro o letra: es otra lista y el ojo no puede seguirla.
- Ola en las filas de menús y desplegables: retrasa algo que se abre muchas veces.

## Comprobación

- **En reposo nada cambia de sitio:** 17 vistas comparadas con la 0.7.68, elemento a elemento, con todos los desplegables abiertos y cerrados. Sólo varía en 12 px el texto de «Como se escolle?».
- **Camino e interrupción:** cada paso se midió fotograma a fotograma. Al volver a tocar un desplegable a los 110–130 ms, se cierra desde la altura en que estaba.
- **Fluidez,** procesador frenado cuatro veces, una pasada por recorrido, durante 0,8 s desde el toque:

| Recorrido | Fotogramas perdidos antes | Ahora | Peor espera antes | Ahora |
|---|---|---|---|---|
| Desplegar Opcións | 0 | 1 | 17 ms | 33 ms |
| Cerrar Opcións | 0 | 0 | 17 ms | 17 ms |
| Acerca de | 1 | 0 | 33 ms | 17 ms |
| Línea del tiempo | 3 | 3 | 50 ms | 50 ms |
| Quitar en Historial | 2 | 1 | 50 ms | 33 ms |
| Subir un cartafol | 0 | 0 | 17 ms | 17 ms |
| Entrar en una colección | 1 | 5 | 33 ms | 50 ms |
| Seleccionar con 48 páginas | 5 | 5 | 67 ms | 50 ms |

Entrar en una colección pierde más fotogramas porque antes no había nada que animar. La pérdida cae al montar la pantalla, mientras la vieja ya se está apagando.

Límite: todo está medido emulando un teléfono. La sensación en la mano se juzga en un aparato real.
