# Cliente web de Galiciana de Peto

Este directorio contiene el cliente React y el transporte usados para generar la web publicada en la raíz del repositorio. La pasarela de producción en Google Cloud Run está en `gateway/`.

## Compilar la web

Con Node.js 22 y las dependencias de `pwa/` instaladas:

```sh
cd pwa
npm test
GDP_APPS_SCRIPT_URL='https://gdpeto-api-448793786528.europe-southwest1.run.app/exec' node experiments/apps-script-reference/build.mjs
```

La web generada queda en `experiments/apps-script-reference/build/pages/`. No se copia a mano: al subir a `main` un cambio en `pwa/**`, el flujo Publicar prueba, compila, sube la versión y publica la raíz. También se admite una URL heredada de `https://script.google.com/macros/s/…/exec` para compatibilidad con la pasarela anterior.

Las pruebas de interfaz viven en `../probas/` y apuntan por defecto a la raíz del repositorio; con `GDP_SITE` prueban la salida compilada.
