// 15 dic: ao baixar o teclado, o campo «Buscar nesta páxina» quedaba aberto, tapaba o alto da páxina e
// agochaba a cápsula, e nada o pechaba. Agora a busca vive mentres se escribe: péchase ao irse o teclado, e o teclado
// só tapa a páxina, que nin mingua nin salta.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';
import {atras} from './telefono.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));
const alto = 860, teclado = 340;

async function abrir(browser) {
  const context = await browser.newContext({viewport: {width: 412, height: alto}, isMobile: true, hasTouch: true});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await expect(page.locator('.viewer-footer')).toBeVisible();
  return {context, page};
}
const caixa = page => page.locator('.facsimile').evaluate(n => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; });

test('a capa OCR conserva só un fundido breve con movemento reducido',async({browser})=>{
  const {context,page}=await abrir(browser);
  try{
    await page.emulateMedia({reducedMotion:'reduce'});
    const overlay=page.locator('.ocr-overlay');
    await expect(overlay).toBeAttached();
    expect(await overlay.evaluate(el=>getComputedStyle(el).animationDuration)).toBe('0.15s');
  }finally{await context.close()}
});

test('a capa OCR aparece inmediatamente cando a navegación é por teclado',async({browser})=>{
  const {context,page}=await abrir(browser);
  try{
    await page.keyboard.press('Tab');
    await expect(page.locator('html')).toHaveAttribute('data-input','keyboard');
    expect(await page.locator('.ocr-overlay').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  }finally{await context.close()}
});

for (const motion of ['no-preference','reduce']) for(const width of [320,412]) test(`busca local: carga e cero coincidencias na barra (${motion}, ${width})`,async({browser})=>{
  const {context,page}=await abrir(browser);
  try{
    await page.setViewportSize({width,height:alto});
    await page.emulateMedia({reducedMotion:motion});
    await page.evaluate(()=>{
      const original=window.fetch;
      // A app pode ler o texto dúas veces: ábrense todas as lecturas, as que agardan e as que cheguen despois.
      const gate=new Promise(resolve=>{window.openLocalSearch=resolve});
      window.fetch=async (input,options)=>{
        const params=new URL(String(input),location.href).searchParams;
        if(params.get('part')==='alto'&&params.get('query')==='fallotexto')return Response.json({ocrText:'',alto:{pageSize:[1000,1400],matches:[],status:'UNAVAILABLE'},matchCount:0});
        if(params.get('part')!=='alto'||params.get('query')!=='palabraausente')return original(input,options);
        window.releaseLocalSearch=window.openLocalSearch;await gate;
        return Response.json({ocrText:'outro texto',alto:{pageSize:[1000,1400],matches:[],status:'AVAILABLE'},matchCount:0});
      };
    });
    await page.locator('.match-query').click();
    await page.locator('.local-search input').fill('palabraausente');
    await page.locator('.local-search button[type=submit]').click();
    const counter=page.locator('.match-query small');
    await expect(counter.locator('.match-loading')).toBeVisible();
    const height=await page.locator('.viewer-bottom').evaluate(el=>el.getBoundingClientRect().height);
    await expect(counter).toContainText('Buscando nesta páxina');
    expect(await counter.locator('.match-loading').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe(motion==='reduce'?'none':'m3-linear');
    await page.waitForFunction(()=>typeof window.releaseLocalSearch==='function');
    await page.evaluate(()=>window.releaseLocalSearch());
    await expect(counter).toContainText('0/0');
    await expect(counter).toContainText('Sen coincidencias nesta páxina');
    expect(await page.locator('.viewer-bottom').evaluate(el=>el.getBoundingClientRect().height)).toBe(height);
    await expect(page.locator('.viewer-search-status')).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Seguinte coincidencia'})).toBeDisabled();
    await page.locator('.match-query').click();
    await page.locator('.local-search input').fill('fallotexto');
    await page.locator('.local-search button[type=submit]').click();
    await expect(page.locator('.match-info')).toBeVisible();
    await expect(page.locator('.match-query small')).not.toContainText('0/0');
    expect(await page.locator('.viewer-bottom').evaluate(el=>el.getBoundingClientRect().height)).toBe(height);
    await page.locator('.match-query').click();
    const details=page.getByRole('alertdialog');
    await expect(details).toContainText('Non se puideron consultar');
    await expect(details.getByRole('button',{name:'Reintentar'})).toBeVisible();
    await expect(details.getByRole('button',{name:'Editar busca'})).toBeVisible();
  }finally{await context.close()}
});

test('ao baixar o teclado a busca péchase e volve a cápsula', async ({browser}) => {
  const {context, page} = await abrir(browser);
  try {
    await page.locator('.match-query').click();
    await expect(page.locator('.viewer-search input')).toBeFocused();
    await expect(page.locator('.viewer-footer')).toHaveCount(0);
    await page.setViewportSize({width: 412, height: alto - teclado}); await page.waitForTimeout(150);
    await expect(page.locator('.viewer-search')).toBeVisible();
    await page.setViewportSize({width: 412, height: alto});
    await expect(page.locator('.viewer-search')).toHaveCount(0);
    await expect(page.locator('.viewer-footer')).toBeVisible();
    await expect(page.locator('.match-query')).toContainText('mestre canteiro');
  } finally { await context.close(); }
});

test('co × e o teclado abaixo, o visor queda limpo e coa cápsula', async ({browser}) => {
  const {context, page} = await abrir(browser);
  try {
    await page.locator('.match-query').click();
    await page.setViewportSize({width: 412, height: alto - teclado}); await page.waitForTimeout(150);
    await page.getByRole('button', {name: 'Quitar a busca e as coincidencias'}).click();
    await expect(page.locator('.viewer-search input')).toHaveValue('');
    await page.setViewportSize({width: 412, height: alto});
    await expect(page.locator('.viewer-search')).toHaveCount(0);
    await expect(page.locator('.match-query')).toHaveCount(0);
    await expect(page.locator('.viewer-footer')).toBeVisible();
  } finally { await context.close(); }
});

test('o teclado só tapa a páxina: nin mingua nin se move', async ({browser}) => {
  const {context, page} = await abrir(browser);
  try {
    await page.getByRole('button', {name: 'Buscar no documento'}).click();
    await expect(page.locator('.viewer-search input')).toBeFocused();
    const antes = await caixa(page);
    await page.setViewportSize({width: 412, height: alto - teclado}); await page.waitForTimeout(200);
    expect(await caixa(page)).toEqual(antes);
    await page.setViewportSize({width: 412, height: alto}); await page.waitForTimeout(200);
    expect(await caixa(page)).toEqual(antes);
  } finally { await context.close(); }
});

test('sen teclado (escritorio), a busca segue aberta ata Buscar ou Esc', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 1280, height: 860}});
  await simulate(context, []); const page = await context.newPage();
  try {
    await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
    await page.locator('.match-query').click();
    await page.locator('.viewer-search input').blur(); await page.waitForTimeout(300);
    await expect(page.locator('.viewer-search')).toBeVisible();
    await page.locator('.viewer-search input').focus(); await page.keyboard.press('Escape');
    await expect(page.locator('.viewer-search')).toHaveCount(0);
  } finally { await context.close(); }
});

test('a consulta do documento sobrevive ao teclado e ao borrado da busca local',async({browser})=>{
  const {context,page}=await abrir(browser);
  try{
    await page.locator('.doc-lens').click();
    await expect(page.locator('.doc-pages button')).toHaveText(['2','5']);
    await page.setViewportSize({width:412,height:alto-teclado});
    await page.waitForTimeout(200);
    await page.setViewportSize({width:412,height:alto});
    await expect(page.locator('.doc-pages')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('.match-query').click();
    await page.locator('.local-search .viewer-query-field button').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.page-find')).toBeVisible();
    await page.locator('.doc-lens').click();
    await expect(page.locator('.doc-search input')).toHaveValue('mestre canteiro');
    await expect(page.locator('.doc-pages button')).toHaveText(['2','5']);
    await atras(page);
    await expect(page.locator('.page-find')).toBeVisible();
  }finally{await context.close()}
});

test('a lupa revisa máis de 120 imaxes e reintenta só os fallos',async({page,context})=>{
  await simulate(context,[]);
  await page.addInitScript(()=>localStorage.setItem('gdp-works',JSON.stringify({900001:{title:'Boletín',hasText:true,printed:true,
    pages:Array.from({length:125},(_,i)=>({position:i+1,imageId:String(7001+i)}))}})));
  await page.goto(site.url+'?captura#screen=viewer&path=900001&page=2&imageId=7002&title=Boletin');
  await page.locator('.facsimile img.ready').first().waitFor();
  await page.evaluate(()=>{
    const orig=window.fetch;
    window.calls=[];
    window.fetch=async (input,...args)=>{
      const params=new URL(String(input),location.href).searchParams;
      if(params.get('part')!=='ocr')return orig(input,...args);
      const n=Number(params.get('position'));
      window.calls.push(n);
      if(n===8&&window.calls.filter(i=>i===8).length===1)throw Error('offline');
      return Response.json({ocrText:n===10?'':'texto',matchCount:n===125?1:0});
    };
  });
  await page.locator('.doc-lens').click();
  await page.locator('.doc-search input').fill('texto');
  const submit=page.locator('.doc-search [type=submit]');
  await submit.click();
  await expect(submit).toHaveText('Reintentar');
  await expect(page.locator('.doc-search [role=status]')).toContainText('124 de 125 revisadas');
  await expect(page.locator('.doc-pages button')).toHaveText('125');
  await submit.click();
  await expect(page.locator('.doc-search [role=status]')).toContainText('125 de 125 revisadas · 1 sen texto');
  expect(await page.evaluate(()=>[window.calls.length,window.calls.at(-1)])).toEqual([126,8]);
});

test('a revisión pausa ao pechar e conserva as páxinas da busca xeral',async({browser})=>{
  const {context,page}=await abrir(browser);
  try{
    await page.evaluate(()=>{
      const orig=window.fetch;
      window.checked=[];
      window.fetch=async (input,opts)=>{
        const params=new URL(String(input),location.href).searchParams;
        if(params.get('part')!=='ocr')return orig(input,opts);
        const n=Number(params.get('position'));
        window.checked.push(n);
        if(n!==1&&!window.resume){
          return new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason),{once:true}));
        }
        return Response.json({ocrText:'texto',matchCount:0});
      };
    });
    const lens=page.locator('.doc-lens'),submit=page.locator('.doc-search [type=submit]');
    await lens.click();
    await expect(page.locator('.doc-pages button')).toHaveText(['2','5']);
    expect(await page.evaluate(()=>window.checked)).toEqual([]);
    await submit.click();
    await expect(page.locator('.doc-search [role=status]')).toContainText('3 de 6 revisadas');
    await lens.click();
    await page.evaluate(()=>window.resume=true);
    await lens.click();
    await expect(submit).toHaveText('Continuar');
    await submit.click();
    await expect(page.locator('.doc-search [role=status]')).toContainText('6 de 6 revisadas');
    const checked=await page.evaluate(()=>window.checked);
    expect(checked.filter(n=>n===1)).toHaveLength(1);
    expect(checked).not.toContain(2);
    expect(checked).not.toContain(5);
  }finally{await context.close()}
});
