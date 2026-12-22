# Navegación gestual del navegador a pantalla completa — 18 de diciembre de 2026

**Informe histórico.** La 0.6.162 retiró esta intervención por decisión de la persona responsable. Véase [navegación nativa](2026-12-18-navegacion-nativa-pantalla-completa.md). La publicación de 0.6.161 fue verificada en Pages, compilación `76b60c7`.

## Evidencia y decisión

La persona responsable reportó que la regla de 0.6.160 obligaba a repetir el retroceso y provocaba la salida de pantalla completa. UI UX Pro Max orientó la corrección con Back Button, Gesture Conflicts, Standard Gestures, System Gestures, Gesture Alternative y la conservación del historial. La norma HTML da prioritariamente a Chrome el cierre de pantalla completa ante la solicitud de cierre del sistema. [HTML Standard](https://html.spec.whatwg.org/multipage/interaction.html#close-requests), [Fullscreen API Standard](https://fullscreen.spec.whatwg.org/#ui).

En una página aislada de prueba, Android 16 del emulador `galiciana_pixel10_talkback` y Chrome 133.0.6943.137 con navegación gestual revelaron dos recorridos distintos (ADB input swipe, 1080 × 2424 físicos, 2,625 de DPR):

- Primer gesto izquierdo desde x=2 físicos hacia x=355: Chrome reveló las barras transitorias, mantuvo `document.fullscreenElement`, entregó `touchstart` a x≈0,76 CSS, `pointercancel` y posteriormente `touchend` a x≈135,24 CSS, sin activación transitoria y sin `popstate`.
- Segundo gesto inmediato: `touchstart`, `pointercancel` y `touchcancel` a x≈8,45 CSS, seguidos de `fullscreenchange` a falso. No hubo activación ni navegación. No se puede obligar a Chrome a permanecer en pantalla completa ni reentrar sin otro toque válido.
- En el visor real con el artículo ampliado, el primer gesto entregó también `pointerup`. Se coordinó exclusivamente la zona exterior con el lector para que no se convierta en cambio de página o pan horizontal.

## Implementación

- Reconocimiento pasivo de un solo dedo, desde cualquiera de los 12 px exteriores, con recorrido horizontal hacia dentro. La ruta debe conservarse durante el gesto y existir un paso propio de la app o de su capa. Un toque corto, diagonal/vertical, multitáctil o un cambio de pantalla completa sin evidencia de gesto no genera retroceso.
- El primer gesto completado mueve un paso de historial cuando Chrome conserva la pantalla completa; el segundo gesto entregado parcialmente se asocia a Atrás sólo si la cancelación lateral precede al cierre nativo. No se bloquea el gesto Android. En el lector se comparte el reconocimiento para conservar los giros interiores y el zoom.
- Los oyentes táctiles se activan sólo durante pantalla completa de Chrome Android. El módulo separado se conserva y carga bajo demanda en el navegador; queda fuera del inicio y precaché esencial de la PWA instalada.

## Verificación

1. Chrome real en Android virtual, Ajustes → gesto izquierdo → Inicio (`fullscreenElement` true).
2. Recomendación pública El Pueblo Gallego, 13 de mayo de 1960, página 11, imagen lista y ampliada → gesto derecho → Inicio (`fullscreenElement` true).
3. Historial (índice 2, fullscreen true) → gesto primero → Ajustes (índice 1, fullscreen true) → inmediatamente segundo gesto → Inicio (índice 0, fullscreen false). Dos gestos, dos retrocesos.
4. 175 pruebas Playwright y 69 unitarias, compilación TypeScript y layout correctos. Regresiones explícitas: ambos bordes, toque corto/vertical/múltiple, cierre de menú, cierre nativo confirmado, y giro de página interior frente a gesto de retroceso en visor. Presupuesto inicial de JS por debajo de 779 000 bytes.

Se cerraron exclusivamente las pestañas de prueba y sus conexiones ADB temporales. Las pruebas físicas en Pixel 10 son de la persona responsable. Commit público `a21c62a`.
