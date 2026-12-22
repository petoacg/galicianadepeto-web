# Cómo arreglaría cada skill los puntos del Pixel, y el límite del servidor

22 dic 2026 · código leído: web `53f3a43` (0.7.55) · continúa [el análisis de los datos](2026-12-22-pixel-tres-skills.md).

**La persona responsable pidió ejecutar lo que decidieran las skills y publicarlo. Está en la 0.7.56**, salvo lo que ellas mismas condicionan a una prueba en el teléfono.

## Qué se ha hecho

| Punto | Estado |
|---|---|
| Límite del servidor | Publicado: 600 por minuto y dirección. El cupo se repone poco a poco, así que al agotarlo la espera es de 1 segundo, no de lo que falte del minuto. |
| Aviso y reintento | Publicado: la app espera lo que diga el servidor y repite sola, hasta dos veces. Si sigue lleno: «Demasiadas consultas seguidas. Agarda uns segundos e téntao de novo.» |
| Peticiones por búsqueda | Publicado: sólo los índices de las obras a la vista y la pantalla siguiente. «canteiro» en la web publicada, ventana de 1024×768 del Mac: 3 peticiones al abrir (48 en el Pixel con la 0.7.53) y 7 tras saltar al resultado 26. |
| Gardados | Publicado: pide como mucho 12 índices por adelantado, en vez de 25. El dispositivo sólo conserva 12, así que los demás se volvían a pedir. |
| Botones de portada del visor | Publicado: 44 px para el dedo, mismo dibujo de 36 px. |
| `medir-fluidez` | Corregido: cuenta desde `pointerdown`. Con la traza guardada del vuelo da 52 ms, no 122. |
| Paso de página | Sin tocar. Las skills piden medir antes la 0.7.55 o posterior en el Pixel. |
| Barra inferior | Sin tocar. Falta confirmar la causa con un vídeo del Pixel. |
| Salto de Resultados | Sin tocar. No se ha podido reproducir. |
| Portada de Explorar | Sin tocar. Depende de añadir la reducción de imágenes al servidor. |

**Comprobado:** 106 pruebas unitarias; batería de `probas/` 303 de 304. La que falla, `publicada.spec.mjs:168`, es intermitente y falla igual (1 de 6) con la 0.7.55 publicada. Cinco pruebas nuevas o ampliadas (`limite-servidor`, `indices-preto`, `deleite`). Compilación, Pages y Cloud Build correctos; `/health` responde. **Sin comprobar:** el 600 en producción, porque habría que agotarlo, y nada de esto se ha visto en el Pixel.

**Volver atrás:** 0.7.55 = `53f3a43` (compilación `342b777`).

Las respuestas salen de aplicar las guías de cada skill a estos puntos: Impeccable (`harden`, `optimize`, `adapt`), Unmistakable (`harden`, `optimize`) y Emil (`animation-performance`, `fix-layout-shift`, `mobile-native`, `gestures`, elegidas con `ask-emil`). Cuando una skill no tiene regla para algo, se dice.

---

Lo que sigue son las respuestas que llevaron a esos cambios; describe la 0.7.55.

## Subir el límite del servidor

**Sí, subirlo de 180 a 600 peticiones por minuto, y a la vez pedir menos.** El tope lo ponemos nosotros en `gateway/server.mjs`. Conviene mantener alguno, porque cada petición sin caché llega a Galiciana y porque el servidor se paga (alerta de 5 €/mes, que avisa pero no corta).

| Skill | ¿Subirlo? | Qué más haría |
|---|---|---|
| Impeccable | Sí, pero no como único arreglo | Atacar la causa: una búsqueda nueva hace 48 peticiones, 46 o 47 para índices de obras que quizá no se lleguen a ver. Mantener siempre un tope en el servidor y explicar bien el fallo. |
| Unmistakable | Sí, como margen | Que la app se recupere sola: el servidor dice cuánto esperar (`Retry-After`), la app espera y reintenta, y sólo avisa si vuelve a fallar. |
| Emil | No tiene regla sobre límites de servidor | Su criterio sólo alcanza a lo que se nota: el trabajo adelantado en segundo plano no debe estorbar a lo que la persona acaba de tocar. |

- Con 180 caben 3 búsquedas nuevas por minuto. Con 600 caben 12. El 600 es un valor prudente, no medido.
- Las obras ya consultadas se guardan en el teléfono y no se vuelven a pedir. El caso peor son búsquedas nuevas seguidas, o varias personas tras la misma conexión.
- Si se piden sólo los índices de las obras visibles y las siguientes, una búsqueda debería quedarse en unas 10 peticiones (estimación, por medir). Entonces 600 daría para unas 60.
- **No recuperar los lotes.** `lote` sigue en el servidor y contaría 25 consultas como una, pero se quitó en la 0.7.47 para que una obra lenta no retuviese a las demás. Además, esconde al límite la carga real sobre Galiciana.
- El límite sigue siendo blando: se cuenta por instancia (hay hasta 3) y se fía del primer valor de `x-forwarded-for`, que puede falsificarse. Queda anotado; no se ha cambiado porque hay que confirmar antes qué dirección añade Google.
- Según el traspaso no hay `RATE_LIMIT_PER_MIN` configurado en Cloud Run, así que debería regir el 180 del código. No se ha comprobado en la consola.

**Un fallo aparte:** al superar nuestro límite, la app dice «Galiciana non responde agora. Téntao de novo nuns minutos.» No es cierto: Galiciana funciona, el tope es nuestro y se libera en menos de un minuto. Propuesta de texto: «Demasiadas consultas seguidas. Agarda uns segundos.» / «Demasiadas consultas seguidas. Espera unos segundos.»

## Punto por punto

### 1. Paso de página: tarda unos 100 ms en arrancar (P1)

| Skill | Arreglo |
|---|---|
| Impeccable | Medir primero la 0.7.55 en el Pixel. Si sigue, servir la página al ancho de la pantalla: hoy descodifica 2922×3951 para un teléfono. |
| Unmistakable | Lo mismo, con tamaños alternativos (`srcset`, WebP o AVIF) y el original sólo al ampliar. |
| Emil | El giro no debe esperar a la imagen. Arrancar en el acto con la miniatura que el visor ya sabe usar y poner la página cuando esté descodificada. El muelle no se toca. |

**Recomendación:** probar en el Pixel antes de cambiar nada. Si aún se nota, primero lo de Emil, que es un cambio pequeño en la app. La copia reducida, después: exige añadir al servidor una librería de imagen (hoy no tiene ninguna dependencia), memoria y caché, y vigilar el cambio al original al ampliar. **Discrepancia:** Impeccable y Unmistakable abaratan la imagen; Emil hace que el movimiento no dependa de ella.

### 2. Barra inferior: se mueve 6 veces al buscar (P2)

| Skill | Arreglo |
|---|---|
| Impeccable | Tratar el teclado como un cambio de pantalla y probarlo en el teléfono real. |
| Unmistakable | Que la barra vuelva una sola vez, ya en su sitio definitivo. |
| Emil | Confirmar la causa con vídeo antes de tocar. No taparlo con otra animación. |

**Recomendación:** la barra ya se esconde mientras se escribe. Mantenerla escondida hasta que la pantalla recupere su altura y entonces mostrarla quieta. Antes, un vídeo del Pixel: que la causa sea el teclado es probable, no está confirmado.

### 3. Resultados: un salto de 0,124 al cargar (P2, visto una vez)

| Skill | Arreglo |
|---|---|
| Impeccable | Reservar el espacio de lo que llega tarde. |
| Unmistakable | Que el esqueleto tenga la misma forma y altura que el resultado final. |
| Emil | Reproducirlo con red lenta, encontrar qué empuja y arreglar eso. No disimularlo con un fundido. |

**Recomendación:** seguir a Emil. Las tres coinciden en reservar espacio, pero todavía no se sabe a qué. No cambiar nada hasta reproducirlo.

### 4. Portada de Explorar: 2,2 a 2,6 MB (P3)

| Skill | Arreglo |
|---|---|
| Impeccable | Copia al tamaño en que se ve. |
| Unmistakable | Copia reducida en WebP o AVIF, con dimensiones declaradas. |
| Emil | Sin regla sobre peso. Sólo pide que el hueco esté reservado. |

**Recomendación:** si se añade la reducción en el servidor, estrenarla aquí. No hay zoom ni gestos, así que es el sitio más seguro para probarla. A cambio, al abrir la portada en el visor habría que bajar el original, que hoy ya viene descargado.

### 5. Botones de portada del visor: 36 px de alto (P3)

| Skill | Arreglo |
|---|---|
| Impeccable | Llegar a 44×44 px. |
| Unmistakable | Aceptable como control secundario (mínimo 24); 44 si es principal. |
| Emil | 44 px de zona táctil invisible, sin agrandar el dibujo. |

**Recomendación:** lo de Emil. Cumple con las tres y no cambia el aspecto. Hay que comprobar que la zona ampliada no pise a sus vecinos.

### 6. Herramienta `medir-fluidez`: cuenta desde antes del toque

Impeccable y Emil piden medir bien antes de arreglar; Unmistakable no tiene regla sobre la herramienta. **Recomendación:** contar desde `pointerdown`. Es un cambio en las notas, no en la app, y conviene hacerlo antes de la próxima medición.

## Orden propuesto

1. **Servidor y búsqueda:** límite a 600 con `Retry-After`, aviso correcto, un reintento automático y sólo los índices cercanos a lo que se ve. Es lo único con un fallo real registrado.
2. **Zona táctil** de los botones de portada y arreglo de `medir-fluidez`.
3. **Pixel:** paso de página en la 0.7.55 y vídeo de una búsqueda. De ahí salen los puntos 1 y 2.
4. **Copia reducida en el servidor,** empezando por Explorar, sólo si la prueba del Pixel o el peso lo justifican.
5. **Salto de Resultados,** cuando se consiga reproducir.
