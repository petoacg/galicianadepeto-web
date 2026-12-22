// «Recomendacións da casa»: Inicio, el visor con la guía, y lo que hace el admin (Sinalar y Publicar).
import {test as base, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));

const publicada = {publicado: 1, items: [{path: obra.path, position: 2, imageId: '7002', title: obra.title, note: 'Mirade o que fai o canteiro.',
  zones: [{x: .2, y: .2, w: .3, h: .05, ax: .25, ay: .22, text: 'Aquí, o mestre canteiro.'}, {x: .5, y: .7, w: .3, h: .1, ax: .6, ay: .75, text: 'E aquí, a ponte.'}]}]};

const test = base.extend({
  options: [{}, {option: true}],
  app: async ({context, page, options}, use) => {
    const site = await serve(root), errors = [], log = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.addInitScript(() => { const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-');
      try { localStorage.setItem('gdpeto-hoxe-' + day, JSON.stringify({date: day, items: []})); } catch {} });
    await page.addInitScript(() => { const original = window.matchMedia.bind(window);
      window.matchMedia = query => /display-mode:\s*standalone/.test(query) ? original('all') : original(query); });
    await simulate(context, log, () => 0, options);
    await use({page, site, log, options});
    await site.close();
    expect(errors).toEqual([]);
  },
});

test.describe('quien visita', () => {
  test.use({options: {recos: publicada}});
  test.describe('con la lista que trae la página', () => {
    test.use({options: {recos: publicada, recosDelay: 4000}});
    test('Inicio pinta la lista publicada sin esperar a la pasarela, y la respuesta la sustituye', async ({app}) => {
      app.site.state.recos = {publicado: 0, items: [{...publicada.items[0], note: 'Da páxina publicada.'}]};
      await app.page.goto(app.site.url);
      const section = app.page.getByRole('region', {name: 'Recomendacións da casa'});
      await expect(section.getByText('Da páxina publicada.')).toBeVisible({timeout: 2500});
      await expect(section.getByRole('status')).toHaveCount(0);
      await expect(section.getByText('Mirade o que fai o canteiro.')).toBeVisible({timeout: 8000});
      await expect(section.getByText('Da páxina publicada.')).toHaveCount(0);
    });
  });
  test('Inicio comparte a petición anticipada das recomendacións', async ({app}) => {
    const calls = [];
    app.page.on('request', request => {
      const host = new URL(request.url()).hostname; if (host !== 'script.google.com' && !host.endsWith('.run.app')) return;
      try { const body = JSON.parse(request.postData());
        if (body.name === 'leerRecomendaciones') calls.push(body);
        if (body.name === 'lote') calls.push(...body.args[0].filter(call => call.name === 'leerRecomendaciones'));
      } catch { /* unrelated request */ }
    });
    await app.page.goto(app.site.url);
    await expect(app.page.getByRole('region', {name: 'Recomendacións da casa'})).toBeVisible();
    expect(calls).toHaveLength(1);
  });
  // Pixel 10, 21 dic: cada volta a Inicio baixaba outra vez a lista enteira (160 KB) aínda que xa estaba gardada.
  test('volver a Inicio non volve pedir as recomendacións', async ({app}) => {
    const calls = [];
    app.page.on('request', request => {
      const host = new URL(request.url()).hostname; if (host !== 'script.google.com' && !host.endsWith('.run.app')) return;
      try { if (JSON.parse(request.postData()).name === 'leerRecomendaciones') calls.push(1); } catch { /* unrelated request */ }
    });
    await app.page.goto(app.site.url);
    const section = app.page.getByRole('region', {name: 'Recomendacións da casa'});
    await expect(section.getByText('Mirade o que fai o canteiro.')).toBeVisible();
    for (let i = 0; i < 2; i++) {
      await app.page.getByRole('button', {name: 'Axustes'}).first().click();
      await expect(section).toHaveCount(0);
      await app.page.goBack();
      await expect(section.getByText('Mirade o que fai o canteiro.')).toBeVisible();
    }
    expect(calls).toHaveLength(1);
  });
  test('Inicio abre coas recomendacións co fragmento, e o visor leva á zona coas observacións', async ({app}) => {
    const {page} = app;
    await page.goto(app.site.url);
    const section = page.getByRole('region', {name: 'Recomendacións da casa'});
    await expect(section).toBeVisible();
    await expect(section).toContainText('O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.');
    // The card says the Nota de referencia; the admin's comment on the zone waits in the viewer (4 dec 2026).
    await expect(section).toContainText('Mirade o que fai o canteiro.');
    await expect(section).not.toContainText('Aquí, o mestre canteiro.');
    // First of Inicio's sections after the search.
    expect(await page.evaluate(() => document.querySelector('.native-home-search')?.nextElementSibling?.className)).toBe('house-recs');
    // Guía tipográfica: the card's note speaks with the admin's voice, the same --reco-voice as the comment in the viewer.
    const voice = await section.locator('.house-rec-note').first().evaluate(note => { const probe = document.createElement('span'); probe.style.color = 'var(--reco-voice)'; document.body.append(probe); const want = getComputedStyle(probe).color; probe.remove(); return {got: getComputedStyle(note).color, want}; });
    expect(voice.got).toBe(voice.want);
    // DESIGN.md › escala: no 13 px; the work and date under each card go at 14.
    expect(await section.locator('.house-rec-source strong').first().evaluate(el => getComputedStyle(el).fontSize)).toBe('14px');
    // The card shows the marked fragment, framed from the page itself, filling its window.
    await expect(section.locator('img.house-rec-frame.framed')).toBeVisible();
    const frame = await section.locator('.house-rec-image').first().evaluate(box => {const b = box.getBoundingClientRect(), i = box.querySelector('img').getBoundingClientRect(); return {wide: i.width / b.width, covers: i.left <= b.left + .5 && i.right >= b.right - .5 && i.top <= b.top + .5 && i.bottom >= b.bottom - .5};});
    expect(frame.wide).toBeGreaterThan(2);
    expect(frame.covers).toBe(true);
    // The framing alone: no marks drawn over the card.
    await expect(section.locator('.house-rec-zone')).toHaveCount(0);
    await section.getByRole('button').first().click();
    const card = page.getByRole('note', {name: 'Comentario do admin'});
    // Only the admin's words: no «Observacións» over them.
    await expect(card).not.toContainText('Observacións');
    await expect(card).not.toContainText('Recomendación da casa');
    await expect(card).toContainText('Aquí, o mestre canteiro.');
    // Only the text: no pager, no buttons in sight, and only the first zone is drawn.
    await expect(card).not.toContainText('Fragmento');
    await expect(card).not.toContainText('E aquí, a ponte.');
    await expect(card.locator('button:not(.sr-only)')).toHaveCount(0);
    await expect(page.locator('.zone-marks .zone')).toHaveCount(1);
    // A fine line round the zones, no mount nor dimming over the rest of the page.
    await expect(page.locator('.zone-marks .zone-mount, .zone-marks .zone-bevel')).toHaveCount(0);
    await expect(page.locator('.zone-marks .zone.active .zone-line')).toHaveCount(1);
    // The line chosen: ochre #A98230 (guía tipográfica, 1 dic), 1.5 px, dashes of 5 and gaps of 4 (DESIGN.md › Recomendacións).
    // The SVG scales with the zoom, so it is compared in proportion: dash/width = 5/1.5, gap/width = 4/1.5.
    const line = await page.locator('.zone-marks .zone.active .zone-line').evaluate(el => { const c = getComputedStyle(el); const w = parseFloat(c.strokeWidth) / 1.5; const [d, g] = c.strokeDasharray.split(/[ ,]+/).map(parseFloat); return {dash: Math.round(d / w * 10) / 10, gap: Math.round(g / w * 10) / 10, color: c.stroke}; });
    expect(line).toEqual({dash: 5, gap: 4, color: 'rgb(169, 130, 48)'});
    // The first zoom is closer than the whole page, and the zone sits above the card.
    await expect.poll(() => page.evaluate(() => document.querySelector('.facsimile').getBoundingClientRect().width / document.querySelector('.viewer-viewport').clientWidth)).toBeGreaterThan(1.3);
    // No line and no point: the marks and the zoom say where to look.
    await expect(page.locator('.guide-line, .zone-point, .guide-dot')).toHaveCount(0);
    await page.waitForFunction(() => !document.querySelector('.facsimile').getAnimations({subtree: true}).length);
    const geometry = await page.evaluate(() => {const card = document.querySelector('.guide-card').getBoundingClientRect(), f = document.querySelector('.facsimile img').getBoundingClientRect();
      return {cardTop: card.top, zoneBottom: f.top + .25 * f.height, zoneTop: f.top + .2 * f.height};});
    expect(geometry.zoneBottom).toBeLessThan(geometry.cardTop);
    expect(geometry.zoneTop).toBeGreaterThan(0);
    // A tap is full screen: the card and the line go with the bars, and the next tap brings them all back (1 dec).
    const box = await page.locator('.viewer-viewport').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * .4);
    await expect(card).toBeHidden();
    await expect(page.locator('.zone-marks')).toBeHidden();
    await page.waitForTimeout(400);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * .4);
    await expect(card).toBeVisible();
    await expect(card).toContainText('Aquí, o mestre canteiro.');
    await expect(page.locator('.zone-marks')).toBeVisible();
  });
  test('en outra páxina do documento, o toque só devolve as barras', async ({app}) => {
    const {page} = app;
    await page.goto(app.site.url);
    await page.getByRole('region', {name: 'Recomendacións da casa'}).getByRole('button').first().click();
    await expect(page.locator('.guide-card')).toBeVisible(); await expect(page.locator('#main.arriving')).toHaveCount(0);
    const box = await page.locator('.viewer-viewport').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * .4);
    await expect(page.locator('.native-viewer.quiet')).toHaveCount(1);
    await page.waitForTimeout(500);
    await page.mouse.move(box.x + box.width * .8, box.y + box.height * .5);
    await page.mouse.down(); await page.mouse.move(box.x + box.width * .1, box.y + box.height * .5, {steps: 8}); await page.mouse.up();
    await page.waitForTimeout(900);
    await expect(page).toHaveURL(/page=3/);
    // The tap only brings the bars back: it does not return to the marked page.
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * .4);
    await expect(page.locator('.native-viewer.quiet')).toHaveCount(0);
    await expect(page).toHaveURL(/page=3/);
    await expect(page.locator('.guide-card')).toHaveCount(0);
    await expect(page.locator('.zone-marks')).toHaveCount(0);
  });
  test('o movemento da guía e das zonas reduce a un sinal breve en modo de movemento reducido', async ({app}) => {
    const {page} = app;
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto(app.site.url);
    await page.getByRole('region', {name: 'Recomendacións da casa'}).getByRole('button').first().click();
    await expect(page.locator('.guide-card')).toBeVisible();
    const motion = await page.evaluate(() => {
      const line = getComputedStyle(document.querySelector('.zone-marks .zone.active .zone-line'));
      const card = getComputedStyle(document.querySelector('.guide-card'));
      return {lineAnimation: line.animationDuration, lineTransition: line.transitionDuration, cardTransition: card.transitionDuration,
        cardProperties: card.transitionProperty};
    });
    expect(motion).toEqual({lineAnimation: '0.15s', lineTransition: '0.15s', cardTransition: '0.15s', cardProperties: 'opacity'});
  });
  test('as capas e marcas da recomendación aparecen sen transición cando se navega co teclado', async ({app}) => {
    const {page} = app;
    await page.emulateMedia({reducedMotion: 'no-preference'});
    await page.goto(app.site.url);
    const open = page.getByRole('region', {name: 'Recomendacións da casa'}).getByRole('button').first();
    await open.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.guide-card')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-input', 'keyboard');
    const motion = await page.evaluate(() => {
      const line = getComputedStyle(document.querySelector('.zone-marks .zone.active .zone-line'));
      const card = getComputedStyle(document.querySelector('.guide-card'));
      return {lineAnimation: line.animationName, lineTransition: line.transitionDuration, cardTransition: card.transitionDuration,
        cardAnimation: card.animationName};
    });
    expect(motion).toEqual({lineAnimation: 'none', lineTransition: '0s', cardTransition: '0s', cardAnimation: 'none'});
  });
});

test.describe('volver do visor', () => {
  const item = position => ({...publicada.items[0], position, imageId: String(7000 + position)});
  test.use({options: {recos: {publicado: 1, items: [item(2), item(3), item(4)]}}});
  test('a fila de recomendacións queda onde estaba', async ({app}) => {
    const {page} = app;
    await page.goto(app.site.url);
    const row = page.locator('.house-recs-row');
    await expect(row.locator('button.house-rec')).toHaveCount(3);
    // Where a finger leaves it: at the end of the row, the last card in sight.
    await row.evaluate(el => {el.scrollLeft = el.scrollWidth;});
    await expect.poll(() => row.evaluate(el => el.scrollLeft)).toBeGreaterThan(100);
    const before = await row.evaluate(el => el.scrollLeft);
    await row.locator('button.house-rec').nth(2).click();
    await expect(page.locator('.viewer-viewport')).toBeVisible();
    await page.goBack();
    await expect(row.locator('button.house-rec')).toHaveCount(3);
    await expect.poll(() => row.evaluate(el => el.scrollLeft)).toBe(before);
  });
});

test('sen nada publicado, Inicio non garda sitio nin mostra unha caixa baleira', async ({app}) => {
  await app.page.goto(app.site.url);
  await expect(app.page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible();
  await expect(app.page.locator('.house-recs')).toHaveCount(0);
  await expect(app.page.getByText('Obras destacadas')).toHaveCount(0);
});

test.describe('erro ao cargar recomendacións', () => {
  test.use({options: {recosError: 'Failed to fetch', recosDelay: 500}});
  test('mantén o espazo reservado e permite reintentar', async ({app}) => {
    const {page, options} = app;
    await page.setViewportSize({width: 320, height: 780});
    await page.goto(app.site.url);
    const section = page.getByRole('region', {name: 'Recomendacións da casa'});
    await expect(section).toHaveAttribute('aria-busy', 'true');
    const before = await page.locator('.on-this-day').evaluate(el => {const r = el.getBoundingClientRect(); return {top: r.top, height: r.height};});
    await expect(section.getByRole('status')).toContainText('Non hai conexión con Galiciana. Comproba a rede e téntao de novo.');
    await expect(section).toHaveAttribute('aria-busy', 'false');
    const after = await page.locator('.on-this-day').evaluate(el => {const r = el.getBoundingClientRect(); return {top: r.top, height: r.height};});
    expect(after.top).toBeCloseTo(before.top, 0);
    expect(after.height).toBeCloseTo(before.height, 0);

    options.recosError = undefined;
    options.recosDelay = 200;
    options.recos = publicada;
    await section.getByRole('button', {name: 'Tentar de novo'}).click();
    await expect(section).toHaveAttribute('aria-busy', 'true');
    await expect(section.getByRole('button', {name: 'Tentar de novo'})).toBeDisabled();
    await expect(section.getByRole('button', {name: /Recomendación 1 de 1/})).toBeVisible();
    await expect(section).toHaveAttribute('aria-busy', 'false');
    await expect(section.getByRole('status')).toHaveCount(0);
  });
});

test('o admin activa o modo con sete toques, sinala unha zona e publica', async ({app}) => {
  const {page} = app;
  await page.goto(app.site.url + '#screen=about');
  const version = page.getByText(/Versión web instalable \d+\.\d+\.\d+/);
  for (let i = 0; i < 7; i++) await version.click();
  const dialog = page.getByRole('dialog', {name: 'Modo admin'});
  await dialog.getByLabel('Clave de admin').fill('clave-de-proba');
  await dialog.getByRole('button', {name: 'Activar'}).click();
  await expect(page.getByRole('heading', {name: 'Admin · Recomendacións da casa'})).toBeVisible();
  await page.goto(app.site.url + `#screen=viewer&path=${obra.path}&page=2&title=${encodeURIComponent(obra.title)}`);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  // The icon is drawn, never its name in letters (it showed «CROP_FREE», 1 dec).
  await expect(page.getByRole('button', {name: /Sinalar para Recomendacións/}).locator('svg.svg-icon')).toHaveCount(1);
  await expect(page.getByRole('button', {name: /Sinalar para Recomendacións/})).not.toContainText('crop_free');
  await page.getByRole('button', {name: /Sinalar para Recomendacións/}).click();
  const box = await page.locator('.zone-draw').boundingBox();
  await page.mouse.move(box.x + box.width * .2, box.y + box.height * .15);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .5, box.y + box.height * .2, {steps: 5});
  await page.mouse.up();
  await expect(page.getByRole('button', {name: 'Zona 1'})).toBeVisible();
  // Without a Nota de referencia the tick to copy it is there but off.
  await expect(page.getByRole('checkbox', {name: /Copiar a Nota de referencia/})).toBeDisabled();
  await page.getByLabel('Comentario da zona 1').fill('Velaquí a parvada.');
  await page.getByRole('button', {name: 'Gardar', exact: true}).click();
  await expect(page.getByText('Zonas gardadas. Publícanse desde Axustes.')).toBeVisible();
  // With a Nota de referencia, the tick copies it into the comment and taking it off empties it (1 dec).
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: 'Nota de referencia'}).click();
  await page.locator('.note-editor textarea').fill('A nota da casa.');
  await page.locator('.note-editor .note-save').click();
  await expect(page.locator('.note-editor')).toHaveCount(0);
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await page.getByRole('button', {name: /Sinalar para Recomendacións/}).click();
  await page.getByRole('button', {name: 'Zona 1'}).click();
  const copy = page.getByRole('checkbox', {name: 'Copiar a Nota de referencia'});
  await expect(copy).not.toBeChecked();
  await copy.check();
  await expect(page.getByLabel('Comentario da zona 1')).toHaveValue('A nota da casa.');
  await copy.uncheck();
  await expect(page.getByLabel('Comentario da zona 1')).toHaveValue('');
  await page.getByLabel('Comentario da zona 1').fill('Velaquí a parvada.');
  await page.getByRole('button', {name: 'Gardar', exact: true}).click();
  await expect(page.getByText('Zonas gardadas. Publícanse desde Axustes.')).toBeVisible();
  await page.goto(app.site.url + '#screen=about');
  const admin = page.getByRole('region', {name: 'Admin · Recomendacións da casa'});
  await expect(admin.locator('.admin-reco')).toHaveCount(1);
  await expect(admin).toContainText('1 zona');
  // The picture only loads in view (2 dec 2026): in Axustes it sits further down.
  await admin.locator('.admin-reco').first().scrollIntoViewIfNeeded();
  await expect(admin.locator('.admin-reco').first().locator('img[src^="data:image/jpeg;base64,"]')).toBeVisible();
  // A second page in the folder comes first (the newest saved); the arrows put it second.
  await page.goto(app.site.url + `#screen=viewer&path=${obra.path}&page=3&title=${encodeURIComponent(obra.title)}`);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await page.getByRole('button', {name: /Sinalar para Recomendacións/}).click();
  await page.getByRole('checkbox', {name: 'Toda a publicación'}).check();
  await page.getByRole('button', {name: 'Gardar', exact: true}).click();
  await expect(page.getByText('Zonas gardadas. Publícanse desde Axustes.')).toBeVisible();
  await page.goto(app.site.url + '#screen=about');
  await expect(admin.locator('.admin-reco')).toHaveCount(2);
  await expect(admin.locator('.admin-reco').first()).toContainText('Toda a publicación');
  await expect(admin.locator('.admin-reco').first()).toContainText('1 · ');
  await admin.getByRole('button', {name: 'Mover despois (agora no posto 1)'}).click();
  await expect(admin.locator('.admin-reco').first()).toContainText('1 zona');
  await expect(admin.getByRole('button', {name: 'Mover despois (agora no posto 2)'})).toBeDisabled();
  await expect(admin.getByRole('button', {name: 'Mover antes (agora no posto 2)'})).toBeFocused();
  await page.reload();
  await expect(admin.locator('.admin-reco').first()).toContainText('1 zona');
  await admin.getByRole('button', {name: 'Publicar'}).click();
  await expect(admin).toContainText('Publicado. Xa o ve todo o mundo en Inicio.');
  expect(app.log).toContain('publicar:clave-de-proba');
  const [item, second] = app.options.recos.items;
  expect(item.zones).toHaveLength(1);
  expect(item.zones[0].text).toBe('Velaquí a parvada.');
  expect(item.crop).toMatch(/^data:image\/jpeg;base64,/);
  expect(item.crop.length).toBeLessThanOrEqual(30000);
  expect(second.position).toBe(3);
  expect(second.whole).toBe(true);
  await page.goto(app.site.url);
  await expect(page.getByRole('region', {name: 'Recomendacións da casa'})).toBeVisible();
});

test('un recorte lento deixa paso á precarga unha vez visible',async({app})=>{
  const {page,site,options,log}=app;
  options.recos=publicada;
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',saveData:false}});
    const crops={'7002-200000-200000-300000-50000':'./late.webp'};
    Object.defineProperty(window,'gdpCrops',{get:()=>crops,set:value=>Object.assign(crops,value)});
  });
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/late.webp',async route=>{
    await gate;
    await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="75"/>'});
  });
  try{
    await page.goto(site.url,{waitUntil:'domcontentloaded'});
    await expect(page.locator('.house-rec img[src*="late.webp"]')).toBeAttached();
    await page.waitForTimeout(1000);
    expect(log).not.toContain('imaxe:7002');
    release();
    await expect.poll(()=>log.filter(x=>x==='imaxe:7002')).toHaveLength(1);
  }finally{release()}
});
