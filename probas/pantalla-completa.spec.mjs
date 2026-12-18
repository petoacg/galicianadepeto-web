// Pulido da pantalla completa (14 dic): visor en modo «quiet», botón de Inicio e saída con Atrás,
// na app instalada e no navegador do móbil, en claro e escuro. DESIGN.md › Interacción.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

// App instalada simulada (docs/traspaso.md): as regras de `display-mode: standalone` e matchMedia en JS.
const standalone = () => { const o = window.matchMedia.bind(window); window.matchMedia = q => /display-mode/.test(q) ? {matches: /standalone/.test(q), media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; }} : o(q); };
const reglasInstalada = page => page.evaluate(() => { let k = 0; const walk = list => { for (const r of list) { if (r instanceof CSSMediaRule && /^\(display-mode: ?standalone\)$/.test(r.media.mediaText)) { r.media.mediaText = 'all'; k++; } if (r.cssRules) walk(r.cssRules); } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { /* outra orixe */ } } return k; });

async function abrirVisor(browser, {theme = 'dark', instalada = false} = {}) {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []);
  await context.addInitScript(t => { localStorage.setItem('ui_theme', t); localStorage.setItem('gdp_fullscreen_offer', '0'); }, theme);
  if (instalada) await context.addInitScript(standalone);
  const page = await context.newPage();
  await page.goto(site.url + resultados);
  if (instalada) expect(await reglasInstalada(page)).toBeGreaterThan(0);
  await page.locator('.thumb-button').first().click();
  await expect(page).toHaveURL(/page=2/); await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await quieto(page);
  const box = await page.locator('.viewer-viewport').boundingBox();
  return {context, page, centro: [box.x + box.width / 2, box.y + box.height / 2]};
}
// Mídese co visor quieto: a entrada da pantalla e o xiro de páxina son animacións propias, non saltos
// (as que van co scroll, como o filete das barras, non contan).
const quieto = page => expect.poll(() => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.timeline === document.timeline).length)).toBe(0);
const caixa = (page, sel) => page.locator(sel).evaluate(n => { const b = n.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)}; });

for (const theme of ['dark', 'light']) test(`instalada (${theme}): Inicio sen botón de pantalla completa; entrar e saír de «quiet» non move a páxina`, async ({browser}) => {
  const {context, page, centro} = await abrirVisor(browser, {theme, instalada: true});
  const antes = await caixa(page, '.facsimile img');
  await page.touchscreen.tap(...centro);
  await expect(page.locator('.restore-controls')).toBeVisible(); await expect(page).toHaveURL(/quiet=1/); await quieto(page);
  expect(await caixa(page, '.facsimile img')).toEqual(antes);
  // O botón de saír vai 12 px por debaixo do comezo do visor, que xa está baixo a zona segura.
  const visor = await caixa(page, '.viewer'), saír = await caixa(page, '.restore-controls');
  expect(saír.y - visor.y).toBe(12);
  await page.locator('.restore-controls').click();
  await expect(page.locator('.restore-controls')).toHaveCount(0); await expect(page).toHaveURL(/page=2/); await quieto(page);
  expect(await caixa(page, '.facsimile img')).toEqual(antes);
  await page.goBack(); await expect(page).toHaveURL(/screen=search/);
  await page.goBack(); await expect(page.locator('.tab-root-bar')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Pantalla completa'})).toHaveCount(0);
  await context.close();
});

// o visor xa empeza baixo a zona segura (instalada: padding de .app; pantalla completa: --fullscreen-top).
// Sumar env(safe-area-inset-top) outra vez baixaba o botón o dobre nun teléfono con recorte de cámara.
test('o botón de saír de «quiet» non suma outra vez a zona segura de arriba', async ({browser}) => {
  const {context, page} = await abrirVisor(browser);
  const tops = await page.evaluate(() => { const out = []; const walk = list => { for (const r of list) { if (r.selectorText === '.native-viewer .restore-controls' && r.style.top) out.push(r.style.top); if (r.cssRules) walk(r.cssRules); } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { /* outra orixe */ } } return out; });
  expect(tops.length).toBeGreaterThan(0);
  for (const top of tops) expect(top).not.toMatch(/safe-area-inset-top/);
  await context.close();
});

for (const theme of ['dark', 'light']) test(`navegador a pantalla completa (${theme}): a franxa da cámara leva a cor da barra do visor e fúndese con ela`, async ({browser}) => {
  const {context, page, centro} = await abrirVisor(browser, {theme});
  await page.evaluate(() => document.documentElement.requestFullscreen());
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  const franxa = () => page.evaluate(() => { const s = getComputedStyle(document.querySelector('.app'), '::after'); return {cor: s.backgroundColor, opacidade: s.opacity, alto: s.height}; });
  const barra = await page.evaluate(() => { const probe = document.createElement('div'); probe.style.background = 'var(--reader-bar)'; document.body.append(probe); const c = getComputedStyle(probe).backgroundColor; probe.remove(); return c; });
  await expect.poll(franxa).toEqual({cor: barra, opacidade: '1', alto: '24px'});
  await page.touchscreen.tap(...centro);
  await expect(page.locator('.restore-controls')).toBeVisible();
  await expect.poll(async () => (await franxa()).opacidade).toBe('0');
  const visor = await caixa(page, '.viewer'), saír = await caixa(page, '.restore-controls');
  expect(visor.y).toBe(24); expect(saír.y - visor.y).toBe(12);
  // Unha saída que decide o navegador cambia a presentación, non a ruta nin a páxina.
  const url = page.url();
  await page.evaluate(() => document.exitFullscreen());
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await page.waitForTimeout(350);
  await expect(page).toHaveURL(url);
  await page.goBack(); await expect(page).toHaveURL(/screen=search/);
  await context.close();
});

// gestures + interrupt-ui: en «quiet» o dedo pasa páxinas sen saír dela; Atrás sae na páxina que se le e o seguinte vai a Resultados.
test('en «quiet» deslizar pasa páxinas e Atrás non repite ningunha', async ({browser}) => {
  const {context, page, centro: [cx, cy]} = await abrirVisor(browser);
  const cdp = await context.newCDPSession(page);
  const toque = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y], id) => ({x, y, id}))});
  const deslizar = async (x0, x1) => { await toque('touchStart', [[x0, cy]]); for (let i = 1; i <= 10; i++) { await toque('touchMove', [[x0 + (x1 - x0) * i / 10, cy]]); await page.waitForTimeout(16); } await toque('touchEnd', []); };
  await page.touchscreen.tap(cx, cy); await expect(page).toHaveURL(/quiet=1/);
  await deslizar(cx + 150, cx - 150); await expect(page).toHaveURL(/page=3.*quiet=1/); await quieto(page);
  await deslizar(cx + 150, cx - 150); await expect(page).toHaveURL(/page=4.*quiet=1/); await quieto(page);
  await deslizar(cx - 150, cx + 150); await expect(page).toHaveURL(/page=3.*quiet=1/);
  await page.goBack(); await expect(page).toHaveURL(/screen=search/);
  await context.close();
});

// Co teclado nada se anima, e o foco non se perde cando o botón de saír desaparece.
test('saír de «quiet» co teclado: sen animación e co foco na páxina', async ({browser}) => {
  const {context, page, centro} = await abrirVisor(browser);
  await page.touchscreen.tap(...centro); await expect(page.locator('.restore-controls')).toBeVisible();
  await page.locator('.restore-controls').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.restore-controls')).toHaveCount(0);
  expect(await page.locator('.viewer-top').evaluate(n => getComputedStyle(n).transitionDuration)).toMatch(/^0s/);
  await expect(page.locator('.viewer-viewport')).toBeFocused();
  await page.keyboard.press('ArrowRight'); await expect(page).toHaveURL(/page=3/);
  await context.close();
});

// Pedro, 14 dic («1»): xusto despois de xirar, a páxina que chega aínda entra dende un lado; un dedo que pousaba ao seu
// carón caía en .viewer e o navegador cancelaba o xesto. Agora a capa da páxina que sae pásalle o toque ao visor.
for (const quiet of [false, true]) test(`un deslizamento xusto despois de xirar a páxina non se perde${quiet ? ' (quiet)' : ''}`, async ({browser}) => {
  const {context, page, centro: [cx, cy]} = await abrirVisor(browser);
  const cdp = await context.newCDPSession(page);
  const toque = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y], id) => ({x, y, id}))});
  const deslizar = async (x0, x1) => { await toque('touchStart', [[x0, cy]]); for (let i = 1; i <= 10; i++) { await toque('touchMove', [[x0 + (x1 - x0) * i / 10, cy]]); await page.waitForTimeout(16); } await toque('touchEnd', []); };
  if (quiet) { await page.touchscreen.tap(cx, cy); await expect(page).toHaveURL(/quiet=1/); await quieto(page); }
  await deslizar(cx + 150, cx - 150); await page.waitForURL(/page=3/);
  await deslizar(cx - 150, cx + 150); await expect(page).toHaveURL(/page=2/);
  if (quiet) await expect(page).toHaveURL(/quiet=1/);
  await context.close();
});

async function abrirInicio(browser, {theme = 'dark', android = false} = {}) {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true, ...(android ? {userAgent:'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36'} : {})});
  await simulate(context, []);
  await context.addInitScript(t => { localStorage.setItem('ui_theme', t); localStorage.setItem('gdp_fullscreen_offer', '0'); }, theme);
  const page = await context.newPage();
  await page.goto(site.url + '#screen=home');
  return {context, page};
}

// Pedro, 14 dic («Franja igual que las barras»): en Inicio, a pantalla completa del navegador, la franja «Instala a aplicación»
// leva a cor da franxa da cámara; sen pantalla completa conserva o seu ton.
for (const theme of ['dark', 'light']) test(`Inicio a pantalla completa (${theme}): a franja de instalar leva a cor da franxa da cámara`, async ({browser}) => {
  const {context, page} = await abrirInicio(browser, {theme});
  const banner = page.locator('.update-banner');
  await expect(banner).toBeVisible();
  const cor = () => page.evaluate(() => ({banda: getComputedStyle(document.querySelector('.update-banner')).backgroundColor, franxa: getComputedStyle(document.querySelector('.app'), '::after').backgroundColor}));
  const antes = await cor();
  await page.evaluate(() => document.documentElement.requestFullscreen());
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  const dentro = await cor();
  expect(dentro.banda).toBe(dentro.franxa);
  expect(antes.banda).not.toBe(dentro.banda);
  await page.evaluate(() => document.exitFullscreen());
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  expect((await cor()).banda).toBe(antes.banda);
  await context.close();
});

for (const theme of ['dark', 'light']) test(`Atrás e as pestanas conservan a pantalla completa (${theme}); a saída do sistema non navega`, async ({browser}) => {
  const {context,page}=await abrirInicio(browser,{theme});
  const full=()=>page.evaluate(()=>!!document.fullscreenElement);
  await page.getByRole('button',{name:'Pantalla completa',exact:true}).click();
  await expect.poll(full).toBe(true);
  await page.getByRole('button',{name:'Axustes'}).click();
  await expect(page).toHaveURL(/screen=about/); await expect.poll(full).toBe(true);
  await page.getByRole('button',{name:'Atrás'}).click();
  await expect(page).toHaveURL(/screen=home/); await expect.poll(full).toBe(true);
  await page.getByRole('navigation').getByRole('button',{name:'Explorar',exact:true}).click();
  await expect(page).toHaveURL(/screen=explore/); await expect.poll(full).toBe(true);
  await page.goBack(); await expect(page).toHaveURL(/screen=home/); await expect.poll(full).toBe(true);
  await page.getByRole('button',{name:'Axustes'}).click(); await expect(page).toHaveURL(/screen=about/);
  await page.evaluate(()=>document.exitFullscreen()); await expect.poll(full).toBe(false);
  await page.waitForTimeout(350); await expect(page).toHaveURL(/screen=about/);
  await page.getByRole('button',{name:'Atrás'}).click();
  await expect(page).toHaveURL(/screen=home/); await expect.poll(full).toBe(true);
  await page.getByRole('button',{name:'Saír da pantalla completa'}).click();
  await expect.poll(full).toBe(false);
  await page.getByRole('button',{name:'Axustes'}).click();
  await page.getByRole('button',{name:'Atrás'}).click();
  await expect(page).toHaveURL(/screen=home/); await expect.poll(full).toBe(false);
  await context.close();
});

// O Android virtual entrega touchend incluso tras pointercancel no primeiro xesto inmersivo.
// Esta reprodución dos eventos comproba o historial; o xesto real replícase no emulador.
async function edgeSwipe(page,{right=false,dx=125,dy=0,cancelled=false,multiple=false,pointerCancelled=true}={}){
 await page.evaluate(async ({right,dx,dy,cancelled,multiple,pointerCancelled})=>{
  const x=right?innerWidth-1:1,y=innerHeight/2,direction=right?-1:1,target=document.body;
  const point=(clientX,clientY,id=1)=>new Touch({identifier:id,target,clientX,clientY});
  const from=point(x,y),to=point(x+direction*dx,y+dy);
  target.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[from],changedTouches:[from]}));
  if(multiple){const second=point(x+40,y+40,2);target.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[from,second],changedTouches:[second]}))}
  if(pointerCancelled)target.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerType:'touch',pointerId:1}));
  target.dispatchEvent(new TouchEvent(cancelled?'touchcancel':'touchend',{bubbles:true,touches:[],changedTouches:[to]}));
  if(cancelled)await document.exitFullscreen();
 },{right,dx,dy,cancelled,multiple,pointerCancelled});
}

test('Android: un xesto lateral completo retrocede sen abandonar a pantalla completa', async ({browser})=>{
 const {context,page}=await abrirInicio(browser,{android:true});
 const full=()=>page.evaluate(()=>!!document.fullscreenElement);
 await page.getByRole('button',{name:'Pantalla completa',exact:true}).click();
 await page.getByRole('button',{name:'Axustes'}).click();
 await page.getByRole('button',{name:'Aviso legal e licenza'}).click();
 await expect(page).toHaveURL(/screen=legal/);
 for(const options of [{dx:10},{dx:25,dy:100},{multiple:true},{pointerCancelled:false}]){
  await edgeSwipe(page,options); await page.waitForTimeout(70); await expect(page).toHaveURL(/screen=legal/);
 }
 await edgeSwipe(page); await expect(page).toHaveURL(/screen=about/); await expect.poll(full).toBe(true);
 await edgeSwipe(page,{right:true}); await expect(page).toHaveURL(/screen=home/); await expect.poll(full).toBe(true);
 await edgeSwipe(page); await page.waitForTimeout(80); await expect(page).toHaveURL(/screen=home/);
 await page.getByRole('button',{name:'Saír da pantalla completa'}).click(); await expect.poll(full).toBe(false);
 await context.close();
});

test('Android: un segundo xesto que Chrome cancela sae e retrocede só un paso', async ({browser})=>{
 const {context,page}=await abrirInicio(browser,{android:true});
 await page.getByRole('button',{name:'Pantalla completa',exact:true}).click();
 await page.getByRole('button',{name:'Axustes'}).click();
 await page.getByRole('button',{name:'Aviso legal e licenza'}).click();
 await expect(page).toHaveURL(/screen=legal/);
 await edgeSwipe(page,{cancelled:true,dx:8});
 await expect(page).toHaveURL(/screen=about/); await page.waitForTimeout(150);
 await expect(page).toHaveURL(/screen=about/);
 await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(false);
 await page.getByRole('button',{name:'Atrás'}).click();
 await expect(page).toHaveURL(/screen=home/); await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
 await context.close();
});

test('Android: o xesto lateral pecha o menú antes de volver á pantalla anterior', async ({browser})=>{
 const {context,page}=await abrirInicio(browser,{android:true});
 await page.getByRole('button',{name:'Pantalla completa',exact:true}).click();
 await page.getByRole('navigation').getByRole('button',{name:'Gardados',exact:true}).click();
 await page.getByRole('button',{name:'Máis accións de Gardados'}).click();
 await expect(page.getByRole('menu')).toBeVisible();
 await edgeSwipe(page);
 await expect(page.getByRole('menu')).toHaveCount(0); await expect(page).toHaveURL(/screen=saved/);
 await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
 await edgeSwipe(page); await expect(page).toHaveURL(/screen=home/);
 await context.close();
});


test('Android: o visor reserva só o bordo para volver e conserva o xiro de páxinas interior', async ({browser})=>{
 const {context,page}=await abrirInicio(browser,{android:true});
 await page.getByRole('button',{name:'Pantalla completa',exact:true}).click();
 const query=page.getByRole('textbox',{name:'A túa busca'});
 await query.fill('mestre canteiro'); await query.press('Enter');
 await page.locator('.thumb-button').first().click();
 await expect(page.locator('.facsimile img.ready')).toBeVisible(); await expect(page).toHaveURL(/page=2/);
 const cdp=await context.newCDPSession(page);
 const box=await page.locator('.viewer-viewport').boundingBox(),y=box.y+box.height/2;
 const swipe=async(x0,x1)=>{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y,id:1}]});
  for(let n=1;n<=10;n++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*n/10,y,id:1}]});await page.waitForTimeout(20)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 // A swipe from inside the page turns it as before.
 await swipe(300,100); await expect(page).toHaveURL(/page=3/); await quieto(page);
 await swipe(411,275); await expect(page).toHaveURL(/screen=search/);
 await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
 await context.close();
});
