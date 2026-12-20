// Pedro, 15 dic (vídeo): en Gardados e na Hemeroteca a páxina cargaba, pero non se podía pasar á seguinte e nada
// dicía que houbese máis: só «Páx. 4 / …» en gris. Mentres chega o índice de páxinas, a barra segue, o contador
// non parece desactivado, as frechas seguen vivas e un paso pedido entre tanto gárdase e faise ao chegar o índice.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, obra} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
// Como desde Gardados: a páxina e a súa imaxe, sen busca e sen o índice da obra.
const visor = `#screen=viewer&path=${obra.path}&page=3&imageId=7003&title=${encodeURIComponent(obra.title)}`;

async function abrir(browser, options = {}, device = {viewport: {width: 412, height: 860}}) {
  const context = await browser.newContext(device);
  let release; const gate = new Promise(resolve => { release = resolve; });
  await simulate(context, [], undefined, {waitMets: () => gate, ...options});
  const page = await context.newPage();
  await page.goto(site.url + visor);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  return {context, page, release};
}

test('mentres chega o índice, a barra segue e o contador non parece desactivado', async ({browser}) => {
  const {context, page, release} = await abrir(browser);
  try {
    await expect(page.locator('.viewer-progress')).toBeVisible();
    await expect(page.locator('.viewer-progress')).toHaveAccessibleName('Cargando o índice de páxinas');
    const contador = page.locator('.viewer-page-count');
    await expect(contador).toHaveText('Imaxe 3');
    expect(await contador.evaluate(n => getComputedStyle(n).opacity)).toBe('1');
    await expect(page.getByRole('button', {name: 'Seguinte'})).toBeEnabled();
    await expect(page.getByRole('button', {name: 'Anterior'})).toBeEnabled();
    release();
    await expect(contador).toHaveText('Imaxe 3');
    await expect(page.locator('.viewer-progress')).toHaveCount(0);
  } finally { release(); await context.close(); }
});

test('«Seguinte» antes do índice queda apuntado e pasa ao chegar', async ({browser}) => {
  const {context, page, release} = await abrir(browser);
  try {
    const seguinte = page.getByRole('button', {name: 'Seguinte'});
    await seguinte.click();
    await expect(seguinte).toHaveClass(/queued/);
    await expect(page.getByText('Seguinte páxina pendente do índice…')).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/page=3/);
    release();
    await expect(page).toHaveURL(/page=4/);
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 4');
    await expect(seguinte).not.toHaveClass(/queued/);
  } finally { release(); await context.close(); }
});

test('coas frechas do teclado, igual', async ({browser}) => {
  const {context, page, release} = await abrir(browser);
  try {
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', {name: 'Anterior'})).toHaveClass(/queued/);
    release();
    await expect(page).toHaveURL(/page=2/);
  } finally { release(); await context.close(); }
});

test('deslizar antes do índice segue o dedo sen resistencia e deixa o paso apuntado', async ({browser}) => {
  const {context, page, release} = await abrir(browser);
  try {
    const box = await page.locator('.viewer-viewport').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx + 100, cy); await page.mouse.down(); await page.mouse.move(cx - 100, cy, {steps: 10});
    // 1:1 co dedo (200 px), non a resistencia do final, e ao lado asoma unha folla en branco.
    const x = await page.locator('.viewer-viewport').evaluate(n => new DOMMatrixReadOnly(getComputedStyle(n).transform).m41);
    expect(x).toBeLessThan(-190);
    await expect(page.locator('.turn-layer .blank-sheet')).toBeVisible();
    await page.mouse.up();
    await expect(page.getByRole('button', {name: 'Seguinte'})).toHaveClass(/queued/);
    await expect(page).toHaveURL(/page=3/);
    release();
    await expect(page).toHaveURL(/page=4/);
  } finally { release(); await context.close(); }
});

test('se o índice falla, o paso apuntado esquécese', async ({browser}) => {
  const {context, page, release} = await abrir(browser, {fallos: args => args[0] === 'mets'});
  try {
    const seguinte = page.getByRole('button', {name: 'Seguinte'});
    await seguinte.click(); await expect(seguinte).toHaveClass(/queued/);
    release();
    await expect(page.getByText('Non se puido consultar o índice de páxinas', {exact: false})).toBeVisible({timeout: 10000});
    await expect(seguinte).not.toHaveClass(/queued/);
    await expect(seguinte).toBeDisabled();
    await expect(page).toHaveURL(/page=3/);
    await expect(page.locator('.viewer-progress')).toHaveCount(0);
  } finally { release(); await context.close(); }
});

test('Gardados pide de antemán os índices das obras gardadas', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}}), log = [];
  await simulate(context, log); const page = await context.newPage();
  try {
    await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
    await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
    await expect(page.getByRole('button', {name: /^Quitar de Gardados/})).toHaveCount(1);
    // Sen o índice gardado, e coa obra xa asentada (o repaso de unha vez non o pediría).
    await page.evaluate(p => { localStorage.removeItem('gdp-works'); localStorage.setItem('gdp-settled', JSON.stringify([p])); }, obra.path);
    await page.goto(site.url + '#screen=saved'); await page.reload(); log.length = 0;
    await expect(page.locator('.archive-shelf-lead')).toBeVisible();
    await expect.poll(() => page.evaluate(p => (localStorage.getItem('gdp-works') || '').includes(`"${p}"`), obra.path)).toBe(true);
    await page.goto(site.url + visor);
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 3');
  } finally { await context.close(); }
});

// Como no Pixel: app táctil a 412 × 915, co dedo de verdade (CDP), tamén coa páxina en «quiet».
for (const quiet of [false, true]) test(`co dedo, deslizar antes do índice apunta o paso${quiet ? ' (quiet)' : ''}`, async ({browser}) => {
  const {context, page, release} = await abrir(browser, {}, {viewport: {width: 412, height: 915}, isMobile: true, hasTouch: true, deviceScaleFactor: 2.6});
  try {
    const box = await page.locator('.viewer-viewport').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    if (quiet) { await page.touchscreen.tap(cx, cy); await expect(page).toHaveURL(/quiet=1/); }
    const cdp = await context.newCDPSession(page);
    const toque = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y], id) => ({x, y, id}))});
    await toque('touchStart', [[cx + 150, cy]]);
    for (let i = 1; i <= 10; i++) { await toque('touchMove', [[cx + 150 - 30 * i, cy]]); await page.waitForTimeout(16); }
    const x = await page.locator('.viewer-viewport').evaluate(n => new DOMMatrixReadOnly(getComputedStyle(n).transform).m41);
    expect(x).toBeLessThan(-280);
    await toque('touchEnd', []);
    await page.waitForTimeout(300); await expect(page).toHaveURL(/page=3/);
    release();
    await expect(page).toHaveURL(/page=4/);
    if (quiet) await expect(page).toHaveURL(/quiet=1/);
  } finally { release(); await context.close(); }
});

test('Inicio pide de antemán o índice de «Continuar lendo» e «Gardado hai pouco»', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}});
  await simulate(context, []); const page = await context.newPage();
  try {
    await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
    await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
    await expect(page.getByRole('button', {name: /^Quitar de Gardados/})).toHaveCount(1);
    await page.evaluate(() => localStorage.removeItem('gdp-works'));
    await page.goto(site.url + '#screen=home'); await page.reload();
    await expect(page.locator('.native-saved-item').first()).toBeVisible();
    await expect.poll(() => page.evaluate(p => (localStorage.getItem('gdp-works') || '').includes(`"${p}"`), obra.path)).toBe(true);
  } finally { await context.close(); }
});

test('desde Inicio, Ver cartafoles abre o estante e Atrás volve a Inicio', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []); const page = await context.newPage();
  try {
    await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
    await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
    await expect(page.getByRole('button', {name: /^Quitar de Gardados/})).toHaveCount(1);
    await page.goto(site.url + '#screen=home'); await page.reload();
    const showAll = page.getByRole('button', {name: 'Ver gardados', exact: true});
    const list = page.getByRole('heading', {name: 'Todo o gardado'});
    const shelf = page.getByRole('navigation', {name: 'Cartafoles'});
    await showAll.click(); await expect(list).toBeVisible();
    await page.getByRole('button', {name: 'Atrás', exact: true}).click();
    await expect(page).toHaveURL(/#screen=home$/);

    await showAll.click(); await expect(list).toBeVisible();
    await page.setViewportSize({width: 320, height: 760});
    await page.getByRole('textbox', {name: 'Buscar páxinas e notas'}).fill('consulta de proba');
    const folders = page.getByRole('button', {name: 'Ver cartafoles', exact: true});
    await expect(folders).toBeInViewport({ratio: 1});
    await folders.click();
    await expect(page).toHaveURL(/#screen=saved$/);
    await expect(shelf).toBeVisible();
    await shelf.getByRole('button', {name: /^Todo o gardado/}).click();
    await expect(list).toBeVisible();
    await page.goBack();
    await expect(shelf).toBeVisible();
    await page.goBack(); await expect(page).toHaveURL(/screen=home/);

    await showAll.click(); await expect(list).toBeVisible();
    await page.goBack(); await expect(page).toHaveURL(/#screen=home$/);
    await showAll.click(); await expect(list).toBeVisible();
    await page.locator('.bottom-nav').getByRole('button', {name: 'Gardados'}).click();
    await expect(shelf).toBeVisible();
  } finally { await context.close(); }
});

test('en español, Inicio identifica el destino de los guardados recientes', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 320, height: 760}});
  await context.addInitScript(() => localStorage.setItem('ui_language','es'));
  await simulate(context, []); const page = await context.newPage();
  try {
    await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
    await page.getByRole('button', {name: /Guardar página/}).first().click();
    await expect(page.getByRole('button', {name: /^Quitar de Guardados/})).toHaveCount(1);
    await page.goto(site.url + '#screen=home'); await page.reload();
    const showSaved = page.getByRole('button', {name: 'Ver guardados', exact: true});
    await expect(showSaved).toBeVisible();
    await expect(showSaved).toBeInViewport();
    await showSaved.click();
    await expect(page.getByRole('heading', {name: 'Todo lo guardado'})).toBeVisible();
  } finally { await context.close(); }
});

test('a miniatura xa vista acompaña o dedo e queda ata chegar o facsímile', async ({page,context}) => {
  await simulate(context, []);
  const miniatures = [];
  await context.route(/object-miniature\.do/, route => {
    miniatures.push(route.request().url());
    return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="140"><rect width="100" height="140" fill="tan"/></svg>'});
  });
  let release;
  const waiting = new Promise(done=>{release=done});
  await context.route(/imagen_id\.do\?.*idImagen=7003/, async route => {
    await waiting;
    await route.fallback().catch(()=>{});
  });
  try {
    await page.goto(site.url+'#screen=search&preset='+encodeURIComponent(JSON.stringify({query:'canteiro portada',fullText:true})));
    const mini=id=>page.locator('.thumb-button img[src*="id='+id+'"]');
    await page.locator('.hit .thumb-button').nth(2).scrollIntoViewIfNeeded();
    await expect(mini(7003)).toBeAttached();
    await expect.poll(()=>mini(7003).evaluate(img=>img.naturalWidth)).toBe(100);
    const before=miniatures.filter(url=>url.includes('id=7003')).length;
    await mini(7002).click();
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 2');
    await expect(page.locator('.facsimile img.ready')).toBeVisible();
    const area=await page.locator('.viewer-viewport').boundingBox();
    const y=area.y+area.height/2, cdp=await context.newCDPSession(page);
    const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]});
    await touch('touchStart',area.width*.85);
    for(const fraction of [.7,.55,.4,.25])await touch('touchMove',area.width*fraction);
    await expect(page.locator('.turn-layer canvas')).toBeVisible();
    await touch('touchEnd');
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 3');
    await expect(page.locator('.facsimile canvas.page-standin')).toBeVisible();
    expect(miniatures.filter(url=>url.includes('id=7003'))).toHaveLength(before);
    release();
    await expect(page.locator('.facsimile img.ready')).toBeVisible();
    await expect(page.locator('.facsimile canvas.page-standin')).toHaveCount(0);
  } finally {release()}
});

test('buscar cancela o paso pendente e avisa sen cambiar de páxina',async({browser})=>{
  const {context,page,release}=await abrir(browser);
  try{
    await page.getByRole('button',{name:'Seguinte',exact:true}).click();
    await page.getByRole('button',{name:'Buscar no documento'}).click();
    await expect(page.getByText('Cancelouse o cambio de páxina.')).toBeVisible();
    release();
    await expect(page.getByText('Páxina 3 de 6',{exact:true})).toBeVisible();
  }finally{release();await context.close()}
});

for(const saveData of [true,false])test('lectura anticipada con aforro de datos '+saveData,async({page,context})=>{
  const log=[];
  await context.addInitScript(flag=>Object.defineProperty(navigator,'connection',{value:{saveData:flag,effectiveType:'4g'}}),saveData);
  await simulate(context,log);
  await page.goto(site.url+'?captura'+visor);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  // Na primeira visita o service worker toma o control da páxina e Chrome volve pedir a imaxe xa precargada: cóntase despois.
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller);
  if(!saveData)await expect.poll(()=>log.includes('imaxe:7004')).toBe(true);
  log.length=0;
  await page.reload();
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 3');
  if(!saveData)await expect.poll(()=>log.includes('imaxe:7004')).toBe(true);
  await page.waitForTimeout(1000);
  expect(log.filter(x=>x.startsWith('imaxe:'))).toEqual(saveData?['imaxe:7003']:['imaxe:7003','imaxe:7004']);
  await page.getByRole('button',{name:'Seguinte',exact:true}).click();
  await expect(page.locator('.facsimile img.ready')).toHaveAttribute('src',/7004/);
  expect(log.filter(x=>x==='imaxe:7004')).toHaveLength(1);
});
