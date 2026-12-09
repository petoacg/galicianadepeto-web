---
name: Galiciana de Peto
description: Archivo gallego contemporáneo, centrado en buscar, leer y documentar hallazgos.
colors:
  galiciana-blue: "#8BCCFF"
  galiciana-blue-deep: "#12476D"
  galiciana-blue-light: "#1F6394"
  shell-celeste: "#7EC8E3"
  canvas: "#101A23"
  canvas-light: "#F1F5F9"
  surface: "#15222D"
  surface-light: "#FBFDFF"
  surface-muted: "#20313F"
  ink: "#E5EDF3"
  ink-light: "#161C22"
  ink-muted: "#B2C3D0"
  selection: "#253D50"
  outline: "#354B5C"
  reader-stage: "#1C1A17"
typography:
  headline:
    fontFamily: "Roboto (Android, Windows) · letra del sistema de Apple (Mac, iPhone, iPad)"
    fontSize: "32px"
    fontWeight: 700
  title:
    fontFamily: "Roboto · letra del sistema de Apple"
    fontSize: "22px"
    fontWeight: 600
  body:
    fontFamily: "Roboto · letra del sistema de Apple"
    fontSize: "16px"
    fontWeight: 400
  label:
    fontFamily: "Roboto · letra del sistema de Apple"
    fontSize: "14px"
    fontWeight: 500
rounded:
  small: "8px"
  medium: "12px"
  large: "16px"
  capsule: "la mitad del alto: 20px en 40, 24px en 48, 28px en la cápsula del visor"
spacing:
  scale: "4 · 8 · 16 · 24 · 32"
  label-to-content: "8px"
  row-to-row: "16px"
  group-to-group: "24px"
  margin: "20px"
components:
  primary-action:
    backgroundColor: "{colors.galiciana-blue}"
    textColor: "{colors.surface}"
    height: "48px minimum"
  reference-note:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.medium}"
---

# Design System: Galiciana de Peto

<!-- impeccable:design-map -->
Name: Galiciana de Peto
Colors: galiciana-blue #8BCCFF, galiciana-blue-deep #12476D, galiciana-blue-light #1F6394, shell-celeste #7EC8E3, canvas #101A23, canvas-light #F1F5F9, surface #15222D, surface-light #FBFDFF, surface-muted #20313F, ink #E5EDF3 (+5 more in the frontmatter)
Fonts: Roboto (Android (headline); Roboto · letra del sistema de Apple (title, body, label)
Spacing: scale 4 · 8 · 16 · 24 · 32, label-to-content 8px, row-to-row 16px, group-to-group 24px, margin 20px
Radius: small 8px, medium 12px, large 16px
Map: pwa/src/
Map: probas/
Map: pwa/src/theme.ts
Map: pwa/src/app.css
Map: probas/gusto.spec.mjs
Map: pwa/src/main.tsx
Map: pwa/src/layers.ts
Map: pwa/tests/manifest.test.ts
Full: .impeccable/design-full.md (read a section when you need its detail)

## Arranque

La pantalla `#gdp-splash` de `index.html` repite a mano el claro y el oscuro (`#101A23`, `#F1F5F9`, `#8BCCFF`, `#253D50`, `#D2E5F6`, `#40484F`) y un radio de 2 px en la barra. Existe antes de `app.css`, así que no puede usar los tokens. El texto de fallo en claro (`#40484F` sobre `#F1F5F9`) pasa 4.5:1.
