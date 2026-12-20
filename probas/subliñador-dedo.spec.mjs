import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';

// 20 dec (Pedro's video): the pen stays on until the person turns it off; a trembling tap draws nothing;
// the passages stay visible under the pen; a tap takes the smallest box under it; a stroke is never lost.
const root=fileURLToPath(new URL(process.env.GDP_SITE??'../',import.meta.url));
let site;
test.beforeAll(async()=>{site=await serve(root)});
test.afterAll(async()=>{await site.close()});
const route=`#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(obra.title)}`;

async function open(page,context){
 await simulate(context,[]);await page.goto(site.url+route);
 await page.locator('.facsimile img.ready').first().waitFor();
 const pen=page.locator('.research-tools .pen');
 await pen.click();await page.locator('.passage-layer.editing').waitFor();
 const b=await page.locator('.facsimile').boundingBox();
 return {pen,X:f=>b.x+b.width*f,Y:f=>b.y+b.height*f,cdp:await context.newCDPSession(page)};
}
async function finger(page,cdp,points){
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:points[0][0],y:points[0][1]}]});
 for(const [x,y] of points.slice(1)){await page.waitForTimeout(16);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]})}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
const marks=page=>page.locator('.passage-layer i');
const snack=page=>page.locator('.m3-snackbar:not([aria-hidden])');

test('o lapis segue aceso tras gardar, quitar e desfacer, e o seguinte toque non sae ao visor',async({page,context})=>{
 const {pen,X,Y,cdp}=await open(page,context);
 await finger(page,cdp,[[X(.2),Y(.3)],[X(.4),Y(.32)],[X(.7),Y(.35)]]);
 await expect(marks(page)).toHaveCount(1);await expect(snack(page)).toContainText('Subliñado gardado');
 await expect(pen).toHaveAttribute('aria-pressed','true');
 // A tap on empty paper keeps the bars (it used to turn on full screen) and the pen.
 await finger(page,cdp,[[X(.5),Y(.8)]]);await page.waitForTimeout(400);
 await expect(page.locator('.viewer-header')).toBeVisible();await expect(pen).toHaveAttribute('aria-pressed','true');
 // A second stroke straight away is a second passage, not a page turn.
 await finger(page,cdp,[[X(.2),Y(.6)],[X(.5),Y(.62)],[X(.8),Y(.65)]]);
 await expect(marks(page)).toHaveCount(2);expect(await page.evaluate(()=>location.hash)).toContain('page=2');
 await finger(page,cdp,[[X(.5),Y(.33)]]);
 await expect(snack(page)).toContainText('Subliñado 1 de 2');
 await snack(page).getByRole('button',{name:'Quitar este subliñado'}).click();
 await expect(marks(page)).toHaveCount(1);await expect(pen).toHaveAttribute('aria-pressed','true');
 await snack(page).getByRole('button',{name:'Desfacer'}).click();
 await expect(marks(page)).toHaveCount(2);await expect(pen).toHaveAttribute('aria-pressed','true');
 await pen.click();await expect(page.locator('.passage-layer.editing')).toHaveCount(0);
});

test('un toque que treme non deixa un subliñado diminuto',async({page,context})=>{
 const {pen,X,Y,cdp}=await open(page,context);
 await finger(page,cdp,[[X(.5),Y(.3)],[X(.5)+4,Y(.3)+3],[X(.5)+8,Y(.3)+5]]);
 await page.waitForTimeout(300);
 await expect(marks(page)).toHaveCount(0);await expect(snack(page)).toHaveCount(0);
 await expect(pen).toHaveAttribute('aria-pressed','true');
});

test('baixo o lapis vense os subliñados e un toque colle o máis pequeno; a conta vai de arriba abaixo',async({page,context})=>{
 const {X,Y}=await open(page,context);
 const drag=async(x1,y1,x2,y2)=>{await page.mouse.move(X(x1),Y(y1));await page.mouse.down();await page.mouse.move(X(x2),Y(y2),{steps:6});await page.mouse.up()};
 await drag(.1,.5,.9,.8);await drag(.4,.6,.6,.65);await drag(.2,.1,.8,.2);
 // Three strokes in a row with a mouse: none is lost to a text selection.
 await expect(marks(page)).toHaveCount(3);
 for(const mark of await marks(page).all())await expect(mark).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await page.mouse.click(X(.5),Y(.62));
 await expect(snack(page)).toContainText('Subliñado 3 de 3');
 const selected=await page.locator('.passage-layer i.selected').boundingBox(),paper=await page.locator('.facsimile').boundingBox();
 expect(selected.width).toBeLessThan(paper.width*.3);
 await page.mouse.click(X(.5),Y(.15));
 await expect(snack(page)).toContainText('Subliñado 1 de 3');
 await page.mouse.click(X(.2),Y(.75));
 await expect(snack(page)).toContainText('Subliñado 2 de 3');
});

test('o trazo remata onde se levanta o dedo',async({page,context})=>{
 const {X,Y}=await open(page,context);
 await page.evaluate(([x1,y1,x2,y2])=>{
  const layer=document.querySelector('.passage-layer.editing'),fire=(type,x,y)=>layer.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:9,isPrimary:true,button:0,pointerType:'touch'}));
  layer.setPointerCapture=()=>{};fire('pointerdown',x1,y1);fire('pointermove',x1+30,y1+20);fire('pointerup',x2,y2);
 },[X(.1),Y(.4),X(.8),Y(.5)]);
 await expect(marks(page)).toHaveCount(1);
 const mark=await marks(page).first().boundingBox(),paper=await page.locator('.facsimile').boundingBox();
 expect(mark.width).toBeGreaterThan(paper.width*.65);
});
