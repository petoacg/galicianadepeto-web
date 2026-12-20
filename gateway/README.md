# Pasarela de Galiciana de Peto (Cloud Run)

Servidor Node.js 22 **sin dependencias externas**, compatible 1:1 con el contrato actual de `pwa/experiments/apps-script-reference/transport.js` (`POST /` y `POST /exec`).

## Cómo subirla a tu repositorio

Copia esta carpeta `gateway/` entera en la raíz de `petoacg/galicianadepeto-web`:

```text
galicianadepeto-web/
├── gateway/
│   ├── Dockerfile
│   ├── package.json
│   ├── server.mjs
│   ├── .dockerignore
│   └── .env.example
├── pwa/
└── ...
```

Súbela a la rama `main`. El flujo de GitHub Pages (`publicar.yml`) **no se dispara** con cambios en `gateway/`.

## Variables de entorno en Cloud Run (opcionales / recomendadas)

En la pestaña de configuración del servicio `gdpeto-api` en Cloud Run (**Variables del entorno** o **Secrets**):

- `CLAVE_ADMIN`: tu clave secreta para publicar «Recomendacións da casa» (mejor como **Secret**).
- `ALLOWED_ORIGINS`: por defecto `https://petoacg.github.io` (más `127.0.0.1:5173` / `localhost:5173` para desarrollo).
- `GCS_BUCKET`: opcional. Si creas un bucket privado en Cloud Storage y pones aquí su nombre, las recomendaciones sobreviven aunque Cloud Run escale a cero o reinicie el contenedor.

## Despliegue y conexión con la PWA

1. Con la carpeta `gateway/` ya en `main` y la ubicación `/gateway/Dockerfile` guardada en Cloud Build, pulsa **Crear** en Cloud Run.
2. Cuando termine la compilación, copia la URL asignada por Cloud Run (por ejemplo `https://gdpeto-api-xxxx-no.a.run.app`).
3. Comprueba `https://gdpeto-api-xxxx-no.a.run.app/health` — debe responder `{ "ok": true, ... }`.
4. En `.github/workflows/publicar.yml`, sustituye la URL de `GDP_APPS_SCRIPT_URL` por **`https://gdpeto-api-xxxx-no.a.run.app/exec`** (el servidor atiende `/exec` para que `build.mjs` funcione sin tocar ni una línea).
