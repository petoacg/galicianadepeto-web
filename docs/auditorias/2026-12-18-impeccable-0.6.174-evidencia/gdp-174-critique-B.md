# Assessment B — Impeccable, Galiciana de Peto PWA v0.6.174

Independent detector and browser evidence, 18 December 2026. Target: `pwa/src` for static scan; the published-build files in the repository root (`index.html`, `assets/app-PGR6PKTW.js`, `assets/app-950ADAB4.css`) for rendering, confirmed against `pwa/src/version.ts`. No product files edited. Assessment A and previous reports were not consulted. The root agent owns target slug and final critique synthesis. Neither the root nor `pwa` `.impeccable/critique/ignore.md` exists.

## Deterministic CLI scan

`.agents/skills/impeccable/scripts/impeccable detect --json 'pwa/src'`. Exit 0, stdout `[]`, stderr empty. Target directory contains 66 files (24 TSX, 34 TS, 7 JSON, 1 CSS); the detector does not report its parsed-file count, so these are the directory inventory, not a claim that the engine parsed every file. Exact result: **0 diagnostics**. This only tests the detector's source patterns and has no implication for usability, coverage of runtime states or automatic accessibility certification.

## Browser overlay

- Exact compiled static site served from the checkout root on local port 18874. Independent headed Google Chrome via Playwright, temporary profile, Android Pixel 7 emulation, CSS widths 390 and 320, heights 844 and 760, touch enabled and DPR 1 for evidence images. Fresh context and tab for each route. Default Galician, dark theme, capture mode suppressing optional install offer, service worker blocked to avoid persistent cache; no live Galiciana traffic for fixture-backed results. Home house recommendations and search/OCR content were controlled fixtures; thumbnails came from the repository's archival images (`hoxe/mini/`), facsimile is synthetic and clearly labeled, not an actual transcription. The Archive state is genuinely empty in the fresh context. Explore uses built-in collections and a controlled illustrative image. No performance timings or live-server/Galiciana availability claims are made from this run.
- Mutable preflight was successful: set `document.title`, append inline `<script>`, check JS executed (`window.__gdpPreflight`), restore title/remove preflight tag. Initial dedicated browser showed visible page at 390×844.
- Impeccable `live-server --background --port=18875` started in a temporary directory, independent from app checkout. Every inspected tab was brought to front, browser title set to `[Human] ...`, scroll reset to top, then the external `http://localhost:18875/detect.js` appended in-document and allowed 3 s. Ten of ten final pages had `script.onload` true and `document.visibilityState === 'visible'` before and after injection. No CSP errors or 'detector core unavailable'. Chrome windows were shown during the run, then closed as part of cleanup. No current live overlay remains.

| Screen | 390×844 | 320×760 |
|---|---:|---:|
| Buscar / home | 0 | 0 |
| Resultados (Galicia, one fixture work, six pages) | 0 | 0 |
| Explorar (first fold, shelf of collections at lower edge) | 2 | 1 |
| Gardados (first-use empty archive) | 0 | 0 |
| Visor (facsimile and search/ALTO fallback panel) | 0 | 0 |
| **Total** | **2** | **1** |

**3 warning occurrences, 2 distinct rules, 1 affected route; 8/10 clean detector views.** Eight console outputs matched `[impeccable] No anti-patterns found.` The two nonzero groups reported:

390×844 Explorar:

```
[impeccable] 2 anti-patterns found
flat-type-hierarchy Role sizes: body 16px, h2 18px, h1 22px (largest adjacent step 1.22:1; target 1.25:1; weight separates headings from body text)
edge-flush-cards 1 card flush against the right edge of ul.explore-shelf at rest (-2px gap, e.g. img.thumbnail)
```

320×760 Explorar:

```
[impeccable] 1 anti-pattern found
flat-type-hierarchy Role sizes: body 16px, h2 18px, h1 22px (largest adjacent step 1.22:1; target 1.25:1; weight separates headings from body text)
```

On Explore the overlay banner appears visibly at both widths, and at 390 the collection shelf has a labeled bounding line. The final ten pages show zero page errors, zero failed requests, and document scroll widths equal to the exact viewport widths (no global horizontal overflow). An initial run encountered transient connection resets from the simple loopback static server affecting four pages and caused a Material icon font fallback in one 320px screen. Repeated those four after increasing HTTP server queue and using HTTP/1.1; all succeeded, replacing their flawed screenshots. This was an audit-harness failure, not a product finding. Known `Service Worker registration blocked by Playwright` warning is deliberate isolation, and not a product failure.

## Validation against rendering and code

1. `flat-type-hierarchy` (twice) is a low-risk detector threshold hit. `pwa/src/app.css:1696` and `:1710` size day and section headings at 18px/600. The rendered 22px top bar, 18px section headers, 14px muted description, CTA colors/rhythm and 32px section gaps already make hierarchy legible in both screenshots. The diagnostic itself recognizes that weight separates roles. Treat as contextual false positive or P3 discretionary polish only. A 20px section header would clear this detector threshold but could make labels compete with the top bar and increase wrapping at 320. Preserve compact Material-based hierarchy unless review A identifies a corresponding scanning problem.
2. `edge-flush-cards` (390 only) identifies an intentional horizontal scroll preview from the shelf design (`pwa/src/Explore.tsx:95–101`; `pwa/src/app.css:1714–1720, 2141–2142`). Shelf extends to viewport via negative 20px margin and has explicit 20px scroll padding and snapping. At 390px, the final visible 84px thumbnail is just about flush with 2px clipped, as the overlay confirms. At 320 the next thumbnail peeks in more obviously. No global clip/overflow. Treat rule as expected design pattern, with a potential P3 only if user testing shows that a near-flush thumbnail conceals horizontal scroll. An intentional 12–24px glimpse at wider widths or a subtle horizontal cue could communicate more, preserving the shelf affordance. No requirement to add a card border or general right padding.
3. Additional observed interaction detail, not a detector warning: The visible submit icon in Buscar/Resultados is 40×40, but `app.css:1667` expands the target by 4px each edge; no undersized-hit claim is warranted from the visual box. At 320 results icon and all text render correctly in the clean retry, and the empty Gardados illustration and CTA stay in view. The Visor fallback panel fits at 320, although several lines and its retry action use more screen height; the direct 'Reintentar' affordance is visible. This specific screenshot intentionally simulates unavailable ALTO. No conclusion about real OCR quality or normal-state panel density should be inferred.

## Evidence and cleanup

- Evidence directory `/tmp/gdp-174-B-evidence/`, contains 20 PNGs (base and injected for each screen/width), `run.json` (ten final detailed browser records) and `cli.json` (raw exact CLI stdout). Examples `explore-390.png`, `explore-390-overlay.png`, `explore-320.png`, `explore-320-overlay.png`; other base files `home-390.png`, `home-320.png`, `results-390.png`, `results-320.png`, `archive-390.png`, `archive-320.png`, `viewer-390.png`, `viewer-320.png`.
- Both live-server runs stopped through `impeccable live-server stop --keep-inject` with explicit `Stopped live server on port 18875.` Both local static HTTP servers stopped. All ten final tabs and their Chrome browser instances closed; no shared browser state used. Removed temporary scripts and server state, retained only requested audit evidence. No HTML injection on disk. No fallback signal remains. Questions skipped: delegated assessment.
