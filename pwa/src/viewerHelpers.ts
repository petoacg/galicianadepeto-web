import {BASE} from './api';
import {tr} from './i18n';
import {holdBackground} from './network';
import {loadMarks} from './pageData';
import {preloadPage} from './pageImages';
import type {Hit} from './types';
import {cachedWork,workForSearch} from './works';

/** The address of this page in the app itself: whoever receives it opens GdPeto on the same page. */
export function appLink(){const route=new URLSearchParams(location.hash.slice(1));route.delete('quiet');return location.origin+location.pathname+'#'+route}

/** Short, pure URL for Instagram's Link sticker (no title/query noise, always accepted as a link). */
export function storyLink(hit:Pick<Hit,'path'|'position'|'imageId'|'pdfPage'>){
 const p=new URLSearchParams({screen:'viewer',path:hit.path,page:String(hit.position)});
 if(hit.pdfPage)p.set('pdfPage',String(hit.pdfPage));
 if(hit.imageId)p.set('imageId',hit.imageId);
 return location.origin+location.pathname+'#'+p;
}

/** Audit 9 dec: the screen reader hears where the hit is, not only «1 de 4»: thirds of the page, as a reader would point. */
export function whereOnPage(b?:{left:number;top:number;width:number;height:number},size?:[number,number]){
 if(!b||!size||!size[0]||!size[1])return '';
 const cy=(b.top+b.height/2)/size[1],cx=(b.left+b.width/2)/size[0];
 const v=cy<1/3?['arriba','arriba']:cy<2/3?['no medio','en el medio']:['abaixo','abajo'],h=cx<1/3?['á esquerda','a la izquierda']:cx<2/3?['no centro','en el centro']:['á dereita','a la derecha'];
 return tr(`${v[0]}, ${h[0]}`,`${v[1]}, ${h[1]}`);
}

/**
 * While the results are on screen, only the first document's page index is asked for.
 * A plate, or the marks of a page nobody has opened, takes the line from the miniatures
 * and from the page that is actually opened. That page starts in the tap, once.
 */
/** Starts the first document's page index; returns it while it is still on its way, so Results can hold that number's place. */
export function readAhead(hits:Hit[]):Promise<unknown>|undefined{
 if(holdBackground()||!hits[0])return;
 if(cachedWork(hits[0].path)?.pages?.length)return;
 return workForSearch(hits[0].path).catch(()=>{});
}

/** The result under the finger: its page, its index and its marks, started in the tap and shared with the viewer. */
export function primeOpen(hit:Hit,query:string){
 if(holdBackground())return;
 void workForSearch(hit.path).catch(()=>{});
 if(query.trim())loadMarks(hit.path,hit.position,hit.imageId||undefined,query).catch(()=>{});
 if(hit.imageId)preloadPage(hit.path,hit.position,hit.imageId).catch(()=>{});
}

export const pdfUrl=(imageId:string|undefined,path:string)=>imageId?`${BASE}/es/catalogo_imagenes/imagen_id.do?idImagen=${imageId}`:`${BASE}/es/catalogo_imagenes/grupo.do?path=${path}`;
