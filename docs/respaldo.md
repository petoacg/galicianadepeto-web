# Respaldo y vuelta atrás de la web

Cada cambio de la PWA se sube directamente a `main` y se publica solo (19 dic 2026). La condición es poder volver en el acto a la versión anterior. Este documento dice cómo.

## Dos niveles

| Cuándo | Qué | Dónde |
|---|---|---|
| Antes de **cada** push a `main` | Etiqueta `respaldo/<versión>-<sha>` sobre el `origin/main` publicado, o al menos su SHA apuntado | GitHub (sirve desde la nube, el Mac y el móvil) |
| Cada tanda de cambios o al cerrar el día | Zip completo del repositorio | Fuera de GitHub |

La etiqueta es instantánea y no pesa: es el respaldo de cada cambio pequeño. El zip protege de un desastre con GitHub y no hace falta en cada push.

## Antes de cada push

Desde cualquier sitio con permiso para subir etiquetas:

```bash
git fetch origin main
V=$(git show origin/main:pwa/src/version.ts | sed -n "s/.*APP_VERSION = '\(.*\)'.*/\1/p")
T="respaldo/$V-$(git rev-parse --short origin/main)"
git tag "$T" origin/main && git push origin "$T"
```

Las etiquetas no activan el CI. Apunta la etiqueta (o el SHA) en la cabecera de `docs/traspaso.md`.

**Desde la nube** el proxy rechaza subir etiquetas (HTTP 403, comprobado el 19 dic 2026). Ahí basta con apuntar el SHA de `origin/main` antes del push: el historial de `main` no se reescribe nunca, así que ese commit sigue existiendo y sirve igual que la etiqueta. La etiqueta se puede crear después desde otro sitio con el mismo SHA:

```bash
git tag respaldo/<versión>-<sha> <sha> && git push origin respaldo/<versión>-<sha>
```

## Volver a la versión anterior

Con la etiqueta o el SHA de la compilación anterior (`<ref>`):

```bash
git fetch origin main --tags
git checkout -B volver origin/main
git checkout <ref> -- pwa
git commit -m "Volver á <versión>"
git push origin HEAD:main
```

El CI «Publicar» vuelve a compilar ese código y lo publica con un número de versión nuevo (el número siempre sube). Comprueba que **Publicar** y **pages build and deployment** terminan bien para el nuevo SHA. No reescribas el historial de `main` ni hagas `push --force`.

Si sólo falló el último commit fuente, `git revert <sha-del-commit-fuente>` y push a `main` hace lo mismo.

## Respaldos hechos

- 19 dic 2026, antes de la 0.7.21 (CI sin parches): `0.7.20` = `f76709d`. Etiqueta `respaldo/0.7.20-f76709d`. Los siguientes, en [traspaso.md](traspaso.md).
