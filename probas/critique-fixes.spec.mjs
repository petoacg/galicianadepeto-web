import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => {site = await serve(root);});
test.afterAll(async () => {await site?.close();});
const results = '<html><body><div class="navegacion_resultados">1 al 1 de 1</div><div class="nav_registros"><div class="nav_registro"><span class="titulo">El Pueblo Gallego</span><div class="unidad_textual"><a href="grupo.do?path=900001&amp;posicion=2&amp;idImagen=7002">Páxina 2</a><ul class="texto_ocurrencias"><li>O primeiro canteiro</li><li>Outro canteiro na páxina</li></ul></div></div></div></body></html>';
const route = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'canteiro'}));

test('Inicio deixa retomar antes dos gardados recentes e mantén descubribles a axuda e os atallos', async ({page,context}) => {
  await simulate(context, [], undefined, {recos:{items:[{path:'900002',position:1,imageId:'8002',title:'El Pueblo Gallego',parentTitle:'El Pueblo Gallego 1975 maio 13',note:'Unha proba.',zones:[]}],publicado:Date.now()}});
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(site.url + '?captura#screen=home');
  await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('galiciana-de-peto', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const tx = request.result.transaction('state', 'readwrite');
      tx.objectStore('state').put({last_reading: {type: 'STRING', values: [JSON.stringify({path: '900001', title: 'El Pueblo Gallego', parentTitle: 'El Pueblo Gallego 1975 outubro 22', imageId: '7002', pos: 2})]}}, 'preferences');
      tx.oncomplete = () => {request.result.close(); resolve(true)};
      tx.onerror = () => reject(tx.error);
    };
  }));
  await page.reload();
  await expect(page.getByRole('heading', {name: 'Continuar lendo'})).toBeVisible();
  const readingOrder = await page.evaluate(() => ({
    reading: document.querySelector('.native-reading')?.getBoundingClientRect().top,
    recommendations: document.querySelector('.house-recs')?.getBoundingClientRect().top,
    today: document.querySelector('.on-this-day')?.getBoundingClientRect().top,
    saved: document.querySelector('.native-saved')?.getBoundingClientRect().top,
    savedPreviousIsReading: document.querySelector('.native-saved')?.previousElementSibling?.classList.contains('native-reading'),
    savedLast: !document.querySelector('.native-saved')?.nextElementSibling,
  }));
  expect(readingOrder.reading).toBeDefined();
  expect(readingOrder.recommendations).toBeDefined();
  expect(readingOrder.today).toBeDefined();
  expect(readingOrder.saved).toBeDefined();
  expect(readingOrder.reading).toBeGreaterThan(readingOrder.recommendations);
  expect(readingOrder.reading).toBeGreaterThan(readingOrder.today);
  expect(readingOrder.saved).toBeGreaterThan(readingOrder.reading);
  expect(readingOrder.savedPreviousIsReading).toBe(true);
  expect(readingOrder.savedLast).toBe(true);
  for (const width of [320,412]) {
    await page.setViewportSize({width,height:844});
    const hierarchy = await page.evaluate(() => ({
      gaps: ['.house-recs','.on-this-day','.native-reading','.native-saved'].map(selector => parseFloat(getComputedStyle(document.querySelector(selector)).marginTop)),
      readingTitleWeight: getComputedStyle(document.querySelector('.native-continue strong')).fontWeight,
    }));
    expect(hierarchy.gaps).toEqual([24,24,24,24]);
    expect(hierarchy.readingTitleWeight).toBe('600');
  }
  await page.keyboard.press('Alt+2');
  await expect(page.getByRole('navigation', {name: 'Navegación principal'}).getByRole('button', {name: 'Explorar', exact: true})).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Alt+3');
  await expect(page.getByRole('navigation', {name: 'Navegación principal'}).getByRole('button', {name: 'Gardados', exact: true})).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Alt+1');
  await expect(page.getByRole('navigation', {name: 'Navegación principal'}).getByRole('button', {name: 'Buscar', exact: true})).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.native-home-search input')).toBeFocused();
  await page.getByRole('button', {name: 'Axustes'}).click();
  await page.locator('.about-preference summary').filter({hasText:/Axuda e navegación|Ayuda y navegación/}).click();
  await expect(page.getByText(/Busca texto reconocido|Busca texto recoñecido/, {exact: false})).toBeVisible();
  // 22 dec: os atallos só se contan onde hai rato e teclado; no móbil non ocupan sitio.
  const conRato = await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches);
  await expect(page.getByText(/Alt\+1 Buscar · Alt\+2 Explorar · Alt\+3 Gardados/)).toBeVisible({visible: conRato});
  await page.getByRole('button', {name: /Como funciona a busca|Cómo funciona la búsqueda/}).click();
  await expect(page.getByRole('heading', {name: /Como buscar|Cómo buscar/})).toBeVisible();
});

for (const fraction of [.3,.7]) test(`Organizar abre a Nota opaca durante a transición (${fraction})`, async ({page,context}) => {
  await simulate(context, []);
  await page.goto(site.url + route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.getByRole('button',{name:'Gardar páxina'}).click();
  await page.getByRole('button',{name:'Organizar',exact:true}).click();
  await page.locator('.shelf-note').click();
  const note=page.locator('dialog.note-editor:not([data-note-exit])');
  await expect(note).toBeVisible();
  const state=await note.evaluate((el,f)=>{
    const motion=el.getAnimations().find(a=>a.effect?.getKeyframes().some(k=>'transform' in k));
    if(motion)motion.currentTime=200*f;
    return {opacity:getComputedStyle(el).opacity,background:getComputedStyle(el).backgroundColor};
  },fraction);
  expect(Number(state.opacity)).toBe(1);
  expect(state.background).not.toBe('rgba(0, 0, 0, 0)');
  await page.keyboard.press('Escape');
  await expect(page.locator('.shelf-note')).toBeVisible();
});

for (const reducedMotion of ['no-preference','reduce']) test(`Nota: cerrar durante la entrada libera la Mesa y permite volver a abrir (${reducedMotion})`, async ({page,context}) => {
  await page.emulateMedia({reducedMotion});
  await simulate(context, []);
  await page.goto(site.url + route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  const kit=page.getByRole('button',{name:'Estoxo'});
  await kit.click();
  const handoff=await page.getByRole('button',{name:'Nota de referencia'}).evaluate(el=>{
    el.click();const copy=document.querySelector('[data-kit-handoff]');
    return copy?{hidden:copy.getAttribute('aria-hidden'),inert:copy.hasAttribute('inert'),pointer:getComputedStyle(copy).pointerEvents}:null;
  });
  if(reducedMotion==='reduce')expect(handoff).toBeNull();
  else expect(handoff).toEqual({hidden:'true',inert:true,pointer:'none'});
  const note=page.locator('dialog.note-editor:not([data-note-exit])');
  await expect(note).toBeVisible();
  if(reducedMotion==='no-preference'){
    const positions=await note.evaluate(el=>{
      el.style.transition='none';el.style.transform='translateY(12px)';
      const before=el.getBoundingClientRect().top;
      el.querySelector('button').click();
      const ghost=document.querySelector('[data-note-exit]');
      return {before,after:ghost?.getBoundingClientRect().top};
    });
    expect(positions.after).toBeDefined();
    expect(Math.abs(positions.after-positions.before)).toBeLessThan(1);
  }else await note.getByRole('button',{name:'Pechar nota de referencia'}).click();
  await expect(note).toHaveCount(0);
  await expect(page.locator('dialog:modal')).toHaveCount(0);
  await kit.click({timeout:1000});
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await expect(note).toBeVisible();
  await expect(page.locator('[data-note-exit]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(note).toHaveCount(0);
});

for (const fraction of [.3,.7]) test(`Nota reabre desde a posición de saída (${fraction})`, async ({page,context}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await simulate(context, []);
  await page.goto(site.url + route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.getByRole('button',{name:'Gardar páxina'}).click();
  await page.getByRole('button',{name:'Organizar',exact:true}).click();
  const opener=page.locator('.shelf-note');await opener.click();
  const note=page.locator('dialog.note-editor:not([data-note-exit])');await expect(note).toBeVisible();
  await note.getByRole('button',{name:'Pechar nota de referencia'}).evaluate(el=>el.click());
  const expected=await page.locator('[data-note-exit]').evaluate((el,f)=>{
    const animation=el.getAnimations()[0];animation.pause();animation.currentTime=200*f;
    return el.getBoundingClientRect().top;
  },fraction);
  // Capture the first frame synchronously; normal Playwright waits would let it advance.
  await page.evaluate(()=>{const original=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){const animation=original.call(this,frames,options);
      if(this.matches('dialog.note-editor:not([data-note-exit])')){animation.pause();animation.currentTime=0;window.__noteResume=this.getBoundingClientRect().top}
      return animation};
  });
  await opener.evaluate(el=>el.click());await expect(note).toBeVisible();
  const actual=await page.evaluate(()=>window.__noteResume);
  expect(actual).toBeDefined();expect(Math.abs(actual-expected)).toBeLessThan(2);
  await expect(page.locator('[data-note-exit]')).toHaveCount(0);
  await expect(note.locator('textarea#reference-note')).toBeEnabled();
  const returned=await note.evaluate(el=>{
    const animation=el.getAnimations().find(a=>a.playState==='paused');animation.currentTime=60;
    const before=el.getBoundingClientRect().top;
    el.querySelector('.toolbar button').click();
    return {before,after:document.querySelector('[data-note-exit]')?.getBoundingClientRect().top};
  });
  expect(returned.after).toBeDefined();expect(Math.abs(returned.before-returned.after)).toBeLessThan(2);
  await expect(note).toHaveCount(0);
});

test('Nota: descartar e un fallo da animación non bloquean a saída', async ({page,context}) => {
  await simulate(context, []);
  await page.goto(site.url + route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  const kit=page.getByRole('button',{name:'Estoxo'});
  await kit.click();
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await page.locator('#reference-note').fill('Texto provisional');
  await page.getByRole('button',{name:'Pechar nota de referencia'}).click();
  await page.getByRole('button',{name:'Descartar cambios'}).click();
  await expect(page.locator('[data-note-exit] .m3-dialog-scrim')).toHaveCount(0);
  await expect(page.locator('dialog:modal')).toHaveCount(0);
  await kit.click();
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await page.evaluate(()=>{
    const original=Element.prototype.animate;
    Element.prototype.animate=function(...args){if(this.hasAttribute('data-note-exit')) throw new Error('test animation failure');return original.apply(this,args)};
  });
  await page.getByRole('button',{name:'Pechar nota de referencia'}).click();
  await expect(page.locator('dialog:modal')).toHaveCount(0);
  await expect(page.locator('[data-note-exit]')).toHaveCount(0);
  await expect(kit).toBeVisible();
  await kit.click();
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await page.locator('#reference-note').fill('Nota gardada malia fallar a animación');
  await page.locator('.note-editor>.toolbar').getByRole('button',{name:'Gardar',exact:true}).click();
  await expect(page.locator('dialog:modal')).toHaveCount(0);
  await kit.click();
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await expect(page.locator('#reference-note')).toHaveValue('Nota gardada malia fallar a animación');
});

for (const name of [/^Cartafol/,/^Ler e copiar texto/]) test(`Estoxo entrega ${name} á nova folla sen bloquear o destino`, async ({page,context}) => {
  await simulate(context, []);
  await page.goto(site.url + route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.getByRole('button',{name:'Estoxo'}).click();
  const ghost=await page.getByRole('button',{name}).evaluate(el=>{
    el.click();const copy=document.querySelector('[data-kit-handoff]');
    return copy?{hidden:copy.getAttribute('aria-hidden'),inert:copy.hasAttribute('inert'),z:getComputedStyle(copy).zIndex}:null;
  });
  expect(ghost).toEqual({hidden:'true',inert:true,z:'79'});
  const destination=page.getByRole('dialog');
  await expect(destination).toBeVisible();
  await expect(destination.locator('button').first()).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(destination).toHaveCount(0);
});

test('Estoxo abre a Nota aínda que falle o relevo visual', async ({page,context}) => {
  await simulate(context, []);
  await page.goto(site.url + route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.getByRole('button',{name:'Estoxo'}).click();
  await page.evaluate(()=>{const original=Element.prototype.animate;Element.prototype.animate=function(...args){if(this.hasAttribute('data-kit-handoff'))throw new Error('test animation failure');return original.apply(this,args)}});
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await expect(page.locator('dialog.note-editor')).toBeVisible();
  await expect(page.locator('[data-kit-handoff]')).toHaveCount(0);
});

test('Resultados amosa un extracto por defecto e conserva o resto despregable', async ({page, context}) => {
  await simulate(context, [], () => 0, {resultados: () => results});
  await page.goto(site.url + route);
  const snippets = page.locator('.hit').first().locator('.snippet');
  await expect(snippets).toHaveCount(1);
  await page.locator('.hit').first().getByRole('button', {name: /Ver 1 máis/}).click();
  await expect(snippets).toHaveCount(2);
});

test('Filtros explica a busca en curso e recolle os temas sen perder opcións', async ({page, context}) => {
  await simulate(context, [], () => 9000, {resultados: () => results});
  await page.goto(site.url + route);
  await page.getByRole('button', {name: 'Filtros'}).click();
  await expect(page.getByRole('button', {name: 'Buscar de novo'})).toBeEnabled();
  await expect(page.locator('.search-form-footer [role="status"]')).toContainText('A busca anterior segue en marcha');
  const toggle = page.getByRole('button', {name: 'Tema orientativo'});
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.search-theme-chips button')).toHaveCount(8);
});

test('a mesma busca pendente volve a resultados sen facer outra petición', async ({page, context}) => {
  const log=[];
  await simulate(context, log, () => 1800, {resultados: () => results});
  await page.goto(site.url + route);
  await page.getByRole('button', {name:'Filtros'}).click();
  await page.getByRole('button', {name:'Buscar de novo'}).click();
  await expect(page.getByRole('heading', {name:'Resultados'})).toBeVisible();
  await expect(page.locator('.hit')).toHaveCount(1);
  expect(log.filter(item=>item==='buscarReferencia:canteiro')).toHaveLength(1);
});

test('o carrusel indica e anuncia a posición tras un desprazamento', async ({page, context}) => {
  const items = [2,3,4].map(position => ({path:'900001', position, imageId:String(7000+position), title:'El Pueblo Gallego', note:`Páxina ${position}`, zones:[]}));
  await simulate(context, [], () => 0, {recos:{items,publicado:1}});
  await page.goto(site.url);
  const row = page.locator('.house-recs-row'), position = page.locator('.house-recs-position');
  await expect(row.locator('.house-rec')).toHaveCount(3);
  await expect(position).toHaveText('1/3');
  await expect(row.locator('.house-rec').last()).toHaveAccessibleName(/Recomendación 3 de 3/);
  await row.evaluate(el => {el.scrollLeft = el.scrollWidth - el.clientWidth;});
  await expect(position).toHaveText('3/3');
  for (const width of [380,381]) {
    await page.setViewportSize({width,height:844});
    const image=row.locator('.house-rec-image').first();
    await expect(image).toHaveCSS('aspect-ratio','2.25 / 1');
    await expect.poll(()=>image.evaluate(el=>el.getBoundingClientRect().height)).toBeCloseTo(133.33,1);
  }
  await page.setViewportSize({width:800,height:844});
  await row.evaluate(el => {el.scrollLeft = el.scrollWidth;});
  await expect(position).toHaveText('2–3 de 3');
});

test('o carrusel de oito recomendacións non despraza a páxina nin impide instalala', async ({page, context}) => {
  await page.setViewportSize({width:390,height:844});
  const items = Array.from({length:8}, (_, i) => ({path:String(900001+i),position:1,imageId:String(7001+i),title:'El Pueblo Gallego',note:`Páxina ${i+1}`,zones:[]}));
  await simulate(context, [], () => 0, {recos:{items,publicado:1}});
  await page.goto(site.url);
  const row=page.locator('.house-recs-row');
  await expect(row.locator('.house-rec')).toHaveCount(8);
  const dimensions=()=>page.evaluate(()=>({window:innerWidth,screen:visualViewport.width,document:document.documentElement.scrollWidth,x:scrollX}));
  const expected={window:390,screen:390,document:390,x:0};
  await expect.poll(dimensions).toEqual(expected);
  await row.evaluate(el=>{el.scrollLeft=el.scrollWidth-el.clientWidth});
  await expect(page.locator('.house-recs-position')).toHaveText('8/8');
  await page.evaluate(()=>window.scrollTo(9999,0));
  expect(await dimensions()).toEqual(expected);
  const nav=page.locator('.bottom-nav');
  for(const name of ['Buscar','Explorar','Gardados']) await expect(nav.getByRole('button',{name,exact:true})).toBeInViewport();
  await page.locator('.update-banner').getByRole('button',{name:'Instalar'}).click();
  const dialog=page.getByRole('alertdialog');
  await expect(dialog).toBeInViewport({ratio:1});
  await dialog.getByRole('button',{name:'Instalar'}).click();
  await expect(page.locator('.install-gate')).toBeVisible();
  await page.evaluate(()=>{
    const event=new Event('beforeinstallprompt',{cancelable:true});
    event.prompt=async()=>{window.gdpInstallPromptCalled=true};
    event.userChoice=Promise.resolve({outcome:'accepted'});
    window.dispatchEvent(event);
  });
  await page.getByRole('button',{name:'Instalar a app',exact:true}).click();
  await expect(page.locator('.install-gate-actions').getByRole('status')).toContainText('Pediches instalar a app');
  expect(await page.evaluate(()=>window.gdpInstallPromptCalled)).toBe(true);
});

test('ao abrir o período vense os dous anos sen abrir o teclado',async({page,context})=>{
  await simulate(context,[]);
  await page.setViewportSize({width:320,height:640});
  await page.goto(site.url+'?captura');
  await page.addStyleTag({content:'html{font-size:115%!important}'});
  await page.getByRole('button',{name:'Buscar con filtros'}).tap();
  await page.getByRole('button',{name:'Período de publicación'}).tap();
  await expect.poll(()=>page.evaluate(()=>{
    const fields=document.querySelector('.search-form-years');
    if(!fields)return false;
    const rect=fields.getBoundingClientRect();
    return !fields.contains(document.activeElement)&&rect.top>=0&&rect.bottom<=document.querySelector('.search-form-footer').getBoundingClientRect().top;
  })).toBe(true);
});

test('gardar no visor mantén o encadre e retira a axuda ao volver',async({page,context})=>{
  await simulate(context,[]);
  await page.setViewportSize({width:320,height:640});
  await page.goto(site.url+'?captura'+route);
  await page.addStyleTag({content:'html{font-size:115%!important}'});
  await expect(page.locator('.actions-tip')).toBeVisible();
  await page.locator('.hit').first().click();
  await expect(page.locator('.facsimile img.ready').first()).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const height=()=>page.locator('.viewer-header').evaluate(el=>el.offsetHeight);
  const before=await height();
  await page.locator('.viewer-header').getByRole('button',{name:'Gardar páxina'}).click();
  await expect(page.locator('.viewer-header .viewer-saved-state')).toBeAttached();
  expect(await height()).toBe(before);
  await page.locator('.viewer-header').getByRole('button',{name:'Volver'}).click();
  await expect(page.locator('.hit').first()).toBeVisible();
  await expect(page.locator('.actions-tip')).toHaveCount(0);
});

test('a primeira vieira ten texto e queda por riba da navegación a 320 px',async({page,context})=>{
  await simulate(context,[]);
  await page.setViewportSize({width:320,height:640});
  await page.goto(site.url+'?captura'+route);
  await page.addStyleTag({content:'html{font-size:115%!important}'});
  const label=page.locator('.hit .save-label').first();
  await expect(label).toHaveText('Gardar');
  await expect(label).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  await expect.poll(()=>label.evaluate(el=>{
    const rect=el.closest('button').getBoundingClientRect();
    return rect.top>=0&&rect.bottom<=document.querySelector('.bottom-nav').getBoundingClientRect().top;
  })).toBe(true);
  await label.click();
  await expect(page.locator('.actions-tip')).toHaveCount(0);
  await expect(page.locator('.hit').first().locator('[aria-pressed=true]')).toBeVisible();
});

for(const width of [320,390])test('os filtros quedan no seu sitio ao rematar a busca a '+width+' px',async({page,context})=>{
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await simulate(context,[]);
  await page.route(url => url.hostname === 'script.google.com' || url.hostname.endsWith('.run.app'), async route=>{
    if(route.request().postData()?.includes('buscarReferencia'))await gate;
    await route.fallback();
  });
  await page.setViewportSize({width,height:width===320?640:844});
  try{
    await page.goto(site.url+'?captura'+route,{waitUntil:'domcontentloaded'});
    if(width===320)await page.addStyleTag({content:'html{font-size:115%!important}'});
    await expect(page.locator('.result-placeholder')).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    const top=()=>page.getByRole('button',{name:'Filtros',exact:true}).evaluate(el=>el.getBoundingClientRect().top);
    const before=await top();
    release();
    await expect(page.locator('.hit').first()).toBeVisible();
    expect(Math.abs(await top()-before)).toBeLessThan(2);
  }finally{release()}
});

test('Portadas inclúe a cabeceira inicial e deixa os boletíns para o final', async ({page,context}) => {
  await simulate(context, [], () => 0);
  await page.route('**/dias/publicacions.json', r => r.fulfill({json:[
    ['1','Boletín Oficial de proba',7],['2','O Segundo',7],['3','Revista mensual',31]
  ]}));
  await page.route('**/dias/1931.json', r => r.fulfill({json:{
    '04-14':[[0,'901','1'],[1,'902','2'],[2,'903','3',1]],
    '04-13':[[2,'904','4']]
  }}));
  await page.goto(site.url + '#screen=day&date=1931-04-14&edition=covers');
  const covers = page.locator('.day-page-issue');
  await expect(covers).toHaveCount(2);
  await expect(covers.first()).toContainText('Segundo');
  await expect(page.locator('#day-before')).toHaveCount(0);
});

test('O Subliñador garda cada trazo ao soltar, sen mover a páxina, e permite quitar e desfacer',async({page,context})=>{
  await simulate(context,[]);
  await page.setViewportSize({width:320,height:640});
  await page.goto(site.url+'?captura'+route);
  await page.addStyleTag({content:'html{font-size:115%!important}'});
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.locator('.viewer-header').getByRole('button',{name:'Gardar páxina'}).click();
  // 20 dec: the aviso of the vieira keeps «Organizar» only.
  await expect(page.locator('.m3-snackbar').getByRole('button',{name:'Organizar'})).toBeVisible();
  await expect(page.locator('.m3-snackbar').getByRole('button',{name:'Subliñador'})).toHaveCount(0);
  const card=page.locator('.viewer-bottom'),paper=page.locator('.facsimile');
  const where=async()=>({paper:await paper.boundingBox(),card:await card.boundingBox()});
  const before=await where();
  const pen=page.locator('.research-tools .pen');
  await pen.click();
  await expect(pen).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.desk-name')).toHaveText('Arrastra no texto');
  expect(await where()).toEqual(before);
  const layer=page.locator('.passage-layer');
  const box=await layer.boundingBox();
  await page.mouse.move(box.x+155,box.y+55);
  await page.mouse.down();
  await page.mouse.move(box.x+215,box.y+245,{steps:5});
  await page.mouse.up();
  await expect(layer.locator('i')).toHaveCount(1);
  // 20 dec: saving keeps the pen on; only the person turns it off.
  await expect(page.locator('.passage-layer.editing')).toHaveCount(1);
  await expect(pen).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.m3-snackbar:not([aria-hidden])')).toContainText('Subliñado gardado');
  expect(await where()).toEqual(before);
  await pen.click();
  await expect(pen).toHaveAttribute('aria-pressed','false');
  const fragment=layer.locator('i:not(.pin)');
  await expect(fragment).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(fragment).toHaveCSS('border-left-width','0px');
  await expect(fragment).toHaveCSS('outline-style','none');
  await expect(page.locator('.ocr-overlay .match.active').first()).toBeVisible();
  // Hiding the marks lives in Estoxo now; the page does not move.
  const bounds=await layer.boundingBox();
  await page.getByRole('button',{name:'Estoxo'}).click();
  await page.getByRole('button',{name:'Amosar os meus subliñados'}).click();
  await expect(layer).toHaveCSS('opacity','0');
  expect(await layer.boundingBox()).toEqual(bounds);
  await page.getByRole('button',{name:'Estoxo'}).click();
  await expect(page.getByRole('button',{name:'Amosar os meus subliñados'})).toHaveAttribute('aria-pressed','false');
  await page.getByRole('button',{name:'Amosar os meus subliñados'}).click();
  await expect(layer).toHaveCSS('opacity','1');
  await page.waitForFunction(()=>!history.state?.gdpOverlay);
  await page.locator('.viewer-header').getByRole('button',{name:'Volver'}).click();
  await page.locator('.bottom-nav').getByRole('button',{name:'Gardados'}).click();
  await page.locator('.archive-shelf-lead').click();
  await expect(page.locator('.passage-flag')).toHaveCount(1);
  await page.locator('.archive-preview').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await expect(layer.locator('i')).toHaveCount(1);
  // 20 dec: no zoom by itself when a page with passages opens.
  await page.waitForTimeout(700);
  await expect(page.locator('.facsimile-stage.zoomed')).toHaveCount(0);
  expect(await paper.evaluate(e=>e.offsetWidth)).toBeLessThanOrEqual(320);
  await pen.click();
  const mark=await layer.locator('i').boundingBox();
  await page.mouse.click(mark.x+mark.width/2,mark.y+mark.height/2);
  const snack=page.locator('.m3-snackbar:not([aria-hidden])');
  await expect(snack).toContainText('Subliñado 1 de 1');
  await snack.getByRole('button',{name:'Quitar este subliñado'}).click();
  await expect(layer.locator('i')).toHaveCount(0);
  await expect(snack).toContainText('Subliñado quitado');
  await snack.getByRole('button',{name:'Desfacer'}).click();
  await expect(layer.locator('i')).toHaveCount(1);
});

test('Localizar conserva as comiñas da busca exacta sen duplicalas na cápsula',async({page,context})=>{
  await simulate(context,[]);
  const query='"canteiro"';
  await page.goto(site.url+'?captura#screen=search&preset='+encodeURIComponent(JSON.stringify({query})));
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.locator('.viewer-header').getByRole('button',{name:'Gardar páxina'}).click();
  await expect(page.locator('.m3-snackbar').getByRole('button',{name:'Organizar'})).toBeVisible();
  await page.locator('.viewer-header').getByRole('button',{name:'Volver'}).click();
  await page.locator('.bottom-nav').getByRole('button',{name:'Gardados'}).click();
  await page.locator('.archive-shelf-lead').click();
  await page.locator('.archive-preview').first().click();
  await expect(page.locator('.match-scope-note')).toHaveText(query);
  await page.getByRole('button',{name:'Localizar',exact:true}).click();
  await expect(page.getByRole("button",{name:/^"canteiro".*Editar busca/})).toBeVisible();
  await expect(page.locator(".ocr-overlay .match.active").first()).toBeVisible();
  await expect(page.locator('.passage-layer.editing')).toHaveCount(0);
  await page.getByRole("button",{name:"Accións desta páxina"}).click();

  await expect(page.getByText("Amosar coincidencias",{exact:true})).toBeVisible();
});

test('Estoxo conserva o encadre e permite revisar unha cita antes de gardar',async({page,context})=>{
  await simulate(context,[]);
  await page.setViewportSize({width:320,height:680});
  await page.goto(site.url+'?captura'+route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  const nav=page.locator('.desk-nav');
  // Since 0.7.47 the screen arrives with a slight scale (.988 → 1): measure once it has landed, not mid-way.
  await page.waitForFunction(()=>document.getElementById('main')?.getAnimations().length===0);
  const [previous,number,next]=await nav.locator('button').all();
  const [beforeBox,numberBox,afterBox]=await Promise.all([previous.boundingBox(),number.boundingBox(),next.boundingBox()]);
  expect(beforeBox.width).toBeGreaterThanOrEqual(43.99);
  expect(afterBox.width).toBeGreaterThanOrEqual(43.99);
  expect(beforeBox.x+beforeBox.width).toBeLessThanOrEqual(numberBox.x+.1);
  expect(numberBox.x+numberBox.width).toBeLessThanOrEqual(afterBox.x+.1);
  await page.locator('.facsimile').click({trial:true});
  const box=await page.locator('.facsimile').boundingBox();
  const open=page.getByRole('button',{name:'Estoxo'});
  await open.click();
  const grid=page.locator('.estoxo-grid');
  await expect(grid.getByRole('button')).toHaveCount(9);
  await page.keyboard.press('Escape');
  await expect(grid).toHaveCount(0);
  expect(await page.locator('.facsimile').boundingBox()).toEqual(box);
  const pen=page.locator('.research-tools .pen');
  await pen.click();
  await expect(pen).toHaveAttribute('aria-pressed','true');
  await page.locator('.passage-layer.editing').waitFor();
  await page.keyboard.press('Escape');
  await expect(pen).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:'Gardar páxina'})).toBeVisible();
  await pen.click();
  const b=await page.locator('.passage-layer').boundingBox();
  await page.mouse.move(b.x+b.width*.1,b.y+b.height*.14);
  await page.mouse.down();
  await page.mouse.move(b.x+b.width*.6,b.y+b.height*.32,{steps:5});
  await page.mouse.up();
  await page.evaluate(()=>{
    const orig=window.fetch;
    let first=true;
    window.fetch=async (input,...args)=>{
      if(first&&String(input).includes('transcription')){first=false;throw new TypeError('Failed to fetch')}
      return orig(input,...args);
    };
  });
  const cite=page.locator('.m3-snackbar:not([aria-hidden])').getByRole('button',{name:'Copiar cita deste subliñado'});
  await cite.click();
  await page.getByRole('button',{name:'Reintentar'}).click();
  const text=page.locator('.research-quote textarea');
  await expect(text).toHaveValue('mestre canteiro');
  await text.fill('CORRECCIÓN');
  await page.keyboard.press('Escape');
  await expect(text).toBeHidden();
  // Back to the passage: the pen is still on; a tap on it and «Citar» again keep the draft.
  await expect(pen).toHaveAttribute('aria-pressed','true');
  const mark=await page.locator('.passage-layer i').boundingBox();
  await page.mouse.click(mark.x+mark.width/2,mark.y+mark.height/2);
  await cite.click();
  await expect(text).toHaveValue('CORRECCIÓN');
  await page.locator('.research-quote').getByText('Descartar').click();
  await expect(page.locator('.research-quote textarea')).toHaveValue('mestre canteiro');
  await page.getByText('Volver ao subliñador').click();
  await expect(page.locator('.research-quote')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Quitar de Gardados'})).toBeVisible();
});

test('Estuche copia la referencia sin la búsqueda y ofrece recorte sin OCR',async({page,context})=>{
  await simulate(context,[]);
  await page.addInitScript(()=>{
    localStorage.setItem('ui_language','es');
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}});
  });
  await page.goto(site.url+'?captura'+route);
  await page.locator('.hit').first().click();
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.getByRole('button',{name:'Estuche'}).click();
  await page.getByRole('button',{name:'Copiar referencia'}).click();
  const copied=await page.evaluate(()=>window.copied);
  expect(copied).toContain('biblioteca.galiciana.gal');
  expect(copied).not.toContain('canteiro');
  await page.getByRole('button',{name:'Subrayador',exact:true}).click();
  const layer=page.locator('.passage-layer');
  await layer.waitFor();
  const b=await layer.boundingBox();
  await page.mouse.move(b.x+5,b.y+b.height*.55);
  await page.mouse.down();
  await page.mouse.move(b.x+b.width*.75,b.y+b.height*.75,{steps:4});
  await page.mouse.up();
  await page.getByRole('button',{name:'Copiar cita'}).click();
  await expect(page.getByText('No se pudo localizar texto en esta zona.')).toBeVisible();
  await page.getByText('Recortar fragmento').click();
  await expect(page.locator('.crop-frame')).toBeVisible();
});
