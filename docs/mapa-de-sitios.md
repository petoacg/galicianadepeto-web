# Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Web publicada | https://petoacg.github.io/galicianadepeto-web/ (GitHub Pages; la publica el CI «Publicar» en cada push a `main` que toque `pwa/**`) |
| Código, pruebas, guías y skills | Este repositorio, rama `main`. Es la fuente de verdad |
| Servidor | Google Cloud Run, servicio `gdpeto-api` (`europe-southwest1`). Código y despliegue en [`gateway/`](../gateway/README.md) |
| Recomendacións da casa | Cloud Storage privado, sólo accesible desde el servidor |
| Datos de cada lector | En su navegador (IndexedDB). No salen del dispositivo salvo en la copia ZIP que exporte |

Se trabaja en la nube por defecto. Un ordenador o un teléfono real sólo hacen falta para medir rendimiento, comprobar gestos o consultar Galiciana sin intermediarios; al terminar, el resultado se sube aquí.
