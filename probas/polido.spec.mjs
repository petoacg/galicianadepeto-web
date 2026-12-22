// Pulido do 6 dec 2026 (DESIGN.md › «Pulido global»): o que se arranxou queda vixiado.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, obra} from './galiciana.mjs';

// Unha obra con texto recoñecido e outra só con páxinas, como as dá Galiciana: as probas non dependen da rede.
const conSenTexto = `<html><body><div class="navegacion_resultados">1 al 2 de 2</div><div class="nav_registros"><div class="nav_registro"><span class="titulo">${obra.title}</span><div class="unidad_textual"><a href="grupo.do?path=${obra.path}&posicion=2&idImagen=7002" data-analytics-recordtitle="${obra.title}">Páxina 2</a><ul class="texto_ocurrencias"><li>O porto de Vigo</li></ul></div></div><div class="nav_registro"><span class="titulo">Folla sen texto</span><a href="grupo.do?path=900004&posicion=1&idImagen=7101" data-analytics-recordtitle="Folla sen texto">Folla sen texto</a></div></div></body></html>`;
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('Hemeroteca: mentres carga, a silueta da lista vai baixo o buscador e nada salta ao chegar', async ({page, context}) => {
  // A pasarela (Cloud Run, simulada) tarda 2,5 s en contestar.
  await simulate(context, []);
  await context.route(/script\.google(usercontent)?\.com|\.run\.app/, async route => { await new Promise(r => setTimeout(r, 2500)); await route.fallback().catch(() => {}); });
  await page.setViewportSize({width: 360, height: 800});
  await page.goto(site.url + '#screen=hemeroteca');
  const skeleton = page.locator('.hemeroteca-content .list-skeleton');
  await expect(skeleton).toBeVisible();
  const [form, rows] = await Promise.all([page.locator('form.catalogue-search').boundingBox(), skeleton.boundingBox()]);
  expect(rows.y).toBeGreaterThanOrEqual(form.y + form.height + 16);
  const top = (await page.locator('.hemeroteca-content > h2').boundingBox()).y;
  await expect(skeleton).toHaveCount(0, {timeout: 30000});
  expect((await page.locator('.hemeroteca-content > h2').boundingBox()).y).toBe(top);
});

for (const language of ['gl', 'es']) test(`Resultados a 320 px (${language}): Filtros, Orde e Seleccionar caben nunha fila`, async ({page, context}) => {
  await simulate(context, []);
  await context.addInitScript(l => localStorage.setItem('ui_language', l), language);
  await page.setViewportSize({width: 320, height: 760});
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'Vigo'})));
  const pick = page.locator('.result-pick');
  await expect(pick).toBeVisible({timeout: 45000});
  const box = await page.locator('.result-controls').evaluate(row => {
    const buttons = [...row.querySelectorAll('.text-button')].map(b => b.getBoundingClientRect());
    const pick = row.querySelector('.result-pick');
    return {tops: new Set(buttons.map(b => Math.round(b.top))).size, right: pick.getBoundingClientRect().right, fits: pick.scrollWidth <= pick.clientWidth, view: innerWidth};
  });
  expect(box.tops).toBe(1);
  expect(box.fits).toBe(true);
  expect(box.right).toBeLessThanOrEqual(box.view);
});

// Optimize do 6 dec: o día de Explorar queda ata a medianoite ou «Outro día»; volver non pide outra plancha (~2,3 MB).
test('Explorar: ao volver segue o mesmo día e non pide outra plancha; «Outro día» cámbiao', async ({page,context}) => {
  await simulate(context, []);
  await page.setViewportSize({width: 412, height: 900});
  await page.goto(site.url + '#screen=explore');
  const date = page.locator('.explore-day');
  // Once its plate is on screen the day stays until the reader chooses another.
  await page.locator('.explore-masthead.loaded').waitFor({timeout: 60000});
  const first = await date.textContent();
  const plates = [];
  page.on('request', r => { if (/imagen_id\.do|\/api\/image/.test(r.url())) plates.push(r.url()); });
  await page.locator('.bottom-nav button').first().click();
  await page.locator('.bottom-nav button').nth(1).click();
  await expect(date).toHaveText(first);
  expect(plates.filter(u => !u.includes(plates[0]?.match(/idImagen=(\d+)/)?.[1] ?? 'x')).length).toBeLessThanOrEqual(1);
  await page.reload();
  await expect(date).toHaveText(first);
  await page.getByRole('button', {name: /Outro día/}).click();
  await expect(date).not.toHaveText(first);
});

test('se falla a portada, conserva o día e ofrece reintentar', async ({page}) => {
  await page.route('**/imagen_id.do?*', route => route.abort());
  await page.route('**/api/image*', route => route.abort());
  await page.route('**/api/page*', route => route.abort());
  await page.route(url => url.hostname === 'script.google.com' || url.hostname.endsWith('.run.app'), route => route.abort());
  await page.goto(site.url + '#screen=explore');
  const date = page.locator('.explore-day-date');
  await expect(date).toBeVisible();
  const first = await date.textContent();
  await expect(page.getByText('Non se puido cargar a portada.')).toBeVisible({timeout:15000});
  await expect(date).toHaveText(first);
  await expect(page.getByRole('button',{name:'Reintentar'})).toBeVisible();
  await expect(page.locator('.explore-masthead')).not.toHaveClass(/waiting/);
  await expect(page.locator('.explore-masthead img')).toHaveCount(0);
});

test('Explorar distingue fallo de coleccións de lista baleira e permite reintentar', async ({page,context}) => {
  await simulate(context, []);
  await page.goto(site.url);
  await page.evaluate(()=>{
    const fetchOriginal=window.fetch;let fail=true;
    window.fetch=(input,init)=>{
      if(fail&&typeof input==='string'&&input==='/api/collections/sections'){
        fail=false;return Promise.resolve(new Response(JSON.stringify({error:'simulado'}),{status:503,headers:{'Content-Type':'application/json'}}));
      }
      return fetchOriginal(input,init);
    };
  });
  await page.getByRole('button',{name:'Explorar',exact:true}).click();
  const section=page.locator('.explore-part').filter({has:page.getByRole('heading',{name:'Coleccións'})});
  await expect(section.getByText('Non se puideron cargar as coleccións.')).toBeVisible();
  const collections=section.getByRole('button',{name:'Coleccións'}),retry=section.getByRole('button',{name:'Reintentar'});
  await expect(collections).toBeVisible();
  await retry.focus();await retry.press('Enter');
  await expect(collections).toBeFocused();
  await expect(section.getByText('Non se puideron cargar as coleccións.')).toHaveCount(0);
  await expect(section.locator('.explore-shelf-item')).toHaveCount(8);
});

for (const [language,label] of [['gl','Buscar no documento'],['es','Buscar en el documento']]) test(`Axustes describe o atallo de busca documental (${language})`, async ({page}) => {
  await page.addInitScript(l=>localStorage.setItem('ui_language',l),language);
  await page.goto(site.url+'#screen=about');
  await expect(page.locator('.about-shortcuts')).toContainText(label);
});

test('o sorteo de Explorar pode escoller anos afastados do mes de hoxe', async ({page, context}) => {
  await simulate(context, []);
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto(site.url + '#screen=explore');
  const date = page.locator('.explore-day-date');
  await expect(date).toBeVisible();
  await page.getByRole('button', {name: /Outro día/}).click();
  await expect(date).toContainText('1800');
  await page.evaluate(() => { Math.random = () => .99999; });
  await page.getByRole('button', {name: /Outro día/}).click();
  await expect(date).toContainText('2003');
  await page.reload();
  await expect(date).toContainText('2003');
});

test('se falla o índice do sorteo, Explorar mostra un aviso e deixa reintentar', async ({page}) => {
  await page.route('**/dias/publicacions.json', route => route.abort());
  await page.goto(site.url + '#screen=explore');
  const first = await page.locator('.explore-day-date').textContent();
  await page.getByRole('button', {name: /Outro día/}).click();
  await expect(page.getByText('Non se atopou outro número. Téntao de novo.')).toBeVisible();
  await expect(page.locator('.explore-day-date')).toHaveText(first);
  await expect(page.getByRole('button', {name: /Outro día/})).toBeEnabled();
  await expect(page.getByRole('heading', {name: 'Hemeroteca', exact: true})).toBeVisible();
});

test('Explorar debuxa e conserva un número local sen esperar polo índice remoto', async ({page}) => {
  await page.route('**/dias/publicacions.json', route => route.abort());
  await page.goto(site.url + '#screen=explore');
  const date = page.locator('.explore-day-date');
  await expect(date).toBeVisible();
  const first = await date.textContent();
  await expect(page.locator('.explore-masthead')).toBeVisible();
  await page.reload();
  await expect(date).toHaveText(first);
  await expect(page.getByText('Non se atopou outro número. Téntao de novo.')).toHaveCount(0);
});

test('Coleccións amosa a categoría cando falta a portada, sen símbolo de imaxe rota', async ({page}) => {
  await page.route('**/object-miniature.do?*', route => route.abort());
  await page.goto(site.url + '#screen=explore');
  const shelf = page.locator('.explore-shelf');
  await expect(shelf.locator('.explore-shelf-item')).toHaveCount(8);
  for (const item of await shelf.locator('.explore-shelf-item').all()) await item.scrollIntoViewIfNeeded();
  const covers = page.locator('.explore-cover-kind');
  await expect(covers).toHaveCount(8);
  await expect(covers).toHaveText(['Libro','Mapa','Manuscrito','Imaxe','Arquivo','Son','Vídeo','Partitura']);
  await expect(page.locator('.explore-shelf .lucide-image-off')).toHaveCount(0);
  await expect(page.getByRole('button', {name:'Mapas e planos'})).toBeVisible();
});

for (const theme of ['dark','light']) for (const language of ['gl','es']) test(`Coleccións conserva os nomes completos co texto ampliado a 320 (${theme}, ${language})`, async ({page,context}) => {
  await simulate(context, []); await page.setViewportSize({width:320,height:740});
  await page.addInitScript(({theme,language})=>{localStorage.setItem('ui_theme',theme);localStorage.setItem('ui_language',language)},{theme,language});
  await page.goto(site.url + '#screen=explore');
  await page.evaluate(()=>{document.documentElement.style.setProperty('--sp-14','16.1px');document.documentElement.style.setProperty('--sp-20','23px')});
  const items=page.locator('.explore-shelf-item:not(.waiting)>span:last-child');
  await expect(items).toHaveCount(8);
  for(const item of await items.all()){
    await item.scrollIntoViewIfNeeded();
    const dim=await item.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight}));
    expect(dim.scrollWidth).toBeLessThanOrEqual(dim.width+1);
    expect(dim.scrollHeight).toBeLessThanOrEqual(dim.height+1);
  }
});

// 6 dec: as obras sen texto recoñecido van ao final, pregadas; as que teñen texto van diante.
test('Resultados: as obras sen texto recoñecido quedan pregadas ao final', async ({page, context}) => {
  await simulate(context, [], () => 0, {resultados: () => conSenTexto});
  await context.addInitScript(() => localStorage.setItem('gdp_hint_result_actions', '1'));
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'Vigo'})));
  await expect(page.locator('.work').first()).toBeVisible({timeout: 60000});
  const toggle = page.locator('.silent-toggle');
  await expect(toggle).toBeVisible();
  const before = await page.locator('.work').count();
  expect(await page.locator('.work').evaluateAll(works => works.every(w => w.querySelector('.snippet')))).toBe(true);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await page.locator('.work').count()).toBeGreaterThan(before);
});

test('Índices: o modo é unha elección segmentada e os chips só afinan o índice', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(site.url + '#screen=data');
  const modes = page.locator('.data-modes .archive-segment');
  await expect(modes).toHaveCount(2);
  await expect(modes.first()).toHaveAttribute('aria-pressed', 'true');
  for (const box of await modes.evaluateAll(b => b.map(e => e.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(46);
});
