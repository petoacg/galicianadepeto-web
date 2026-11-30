// «Recomendacións da casa»: what the admin picks from a folder of their own Gardados, with the
// Nota de referencia as the why and, on the page, zones with a comment each. The folder lives on
// the admin's phone only: «Publicar» sends the list to the gateway (Apps Script), and every
// visitor reads it from there. Everything here is also what the gateway re-checks.
import {api} from './api';
import type {Hit} from './types';

/** A zone of the page, as fractions of the page image (0–1), with the point its line reaches. */
export interface Zone {x:number;y:number;w:number;h:number;ax:number;ay:number;text:string}
export interface Reco {path:string;position:number;imageId?:string;title:string;parentTitle?:string;note:string;whole?:boolean;zones:Zone[];crop?:string}
export interface Published {items:Reco[];publicado:number}

export const MAX_RECOS=8,MAX_ZONES=6,MAX_COMMENT=600,MAX_CROP=30000;
/** The folder in Gardados, in either language of the app. */
export const RECO_FOLDERS=['Recomendacións da casa','Recomendaciones de la casa'];
export const isRecoFolder=(name:string)=>RECO_FOLDERS.some(f=>f.toLowerCase()===name.trim().toLowerCase());
export const recoKey=(r:Pick<Reco,'path'|'position'>)=>`${r.path}|${r.position}`;

const unit=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?Math.min(1,Math.max(0,v)):0;
const str=(v:unknown,max:number)=>typeof v==='string'?v.slice(0,max):'';
export function cleanZone(z:any):Zone|null{
 if(!z||typeof z!=='object')return null;
 const x=unit(z.x),y=unit(z.y),w=Math.min(unit(z.w),1-x),h=Math.min(unit(z.h),1-y);
 if(w<.01||h<.005)return null;
 // The point stays inside its zone: the line always ends on what is pointed at.
 const ax=Math.min(x+w,Math.max(x,typeof z.ax==='number'?unit(z.ax):x+w/2)),ay=Math.min(y+h,Math.max(y,typeof z.ay==='number'?unit(z.ay):y+h/2));
 return {x,y,w,h,ax,ay,text:str(z.text,MAX_COMMENT).trim()};
}
/** The same rules as the gateway (Code.gs, limpiarRecomendaciones_). */
export function cleanRecos(list:unknown):Reco[]{
 if(!Array.isArray(list))return [];
 const out:Reco[]=[],seen=new Set<string>();
 for(const r of list as any[]){
  if(out.length>=MAX_RECOS)break;
  if(!r||typeof r!=='object'||!/^\d{1,12}$/.test(String(r.path??'')))continue;
  const position=Math.trunc(Number(r.position));if(!(position>=1&&position<=100000))continue;
  const item:Reco={path:String(r.path),position,title:str(r.title,300).trim()||'Documento',note:str(r.note,4000).trim(),zones:[]};
  if(seen.has(recoKey(item)))continue;seen.add(recoKey(item));
  if(/^\d{1,12}$/.test(String(r.imageId??'')))item.imageId=String(r.imageId);
  const parent=str(r.parentTitle,300).trim();if(parent)item.parentTitle=parent;
  if(r.whole===true)item.whole=true;
  if(!item.whole&&Array.isArray(r.zones))item.zones=r.zones.map(cleanZone).filter((z:Zone|null):z is Zone=>!!z).slice(0,MAX_ZONES);
  if(typeof r.crop==='string'&&r.crop.length<=MAX_CROP&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.crop))item.crop=r.crop;
  out.push(item);
 }
 return out;
}

/** The hit the viewer opens: a whole publication starts on its first page. */
export const recoHit=(r:Reco):Hit=>({title:r.title,parentTitle:r.parentTitle,path:r.path,position:r.whole?1:r.position,imageId:r.whole?undefined:r.imageId,snippets:[]});

// The last published list is kept on the phone: Inicio shows it at once, then checks for a newer one.
const CACHE='gdp-recomendacions';
export function cachedRecos():Published|null{try{const v=JSON.parse(localStorage.getItem(CACHE)||'null');return v&&Array.isArray(v.items)?{items:cleanRecos(v.items),publicado:Number(v.publicado)||0}:null}catch{return null}}
function keep(p:Published){try{localStorage.setItem(CACHE,JSON.stringify(p))}catch{/* Inicio asks again next time */}}
export async function loadRecos(signal?:AbortSignal):Promise<Published>{
 const value=await api<Published>('recomendacions',undefined,signal);
 const published={items:cleanRecos(value?.items),publicado:Number(value?.publicado)||0};
 keep(published);return published;
}
export async function publishRecos(key:string,items:Reco[]):Promise<Published>{
 const value=await api<{publicado:number}>('recomendacions',{clave:key,items:cleanRecos(items)});
 const published={items:cleanRecos(items),publicado:Number(value?.publicado)||Date.now()};
 keep(published);window.dispatchEvent(new Event('gdpeto-recos'));return published;
}

// Admin mode: only on the admin's phone. The key is theirs (set in the script's properties); it is
// kept in this browser only, never in Gardados nor in the backup copy.
const ADMIN='gdp-admin-key';
export const adminKey=()=>{try{return localStorage.getItem(ADMIN)||''}catch{return ''}};
export function setAdminKey(key:string){try{if(key)localStorage.setItem(ADMIN,key);else localStorage.removeItem(ADMIN)}catch{/* stays off */}window.dispatchEvent(new Event('gdpeto-admin'))}

// What the admin marks on each page, before publishing: zones, a crop of the first one for the
// card in Inicio, and whether the whole publication is meant. In this browser only, like the key.
// The order Pedro gives them with the arrows in Axustes: keys of Gardados. A page added to the folder
// later, and so not in this list yet, comes first, as it always did (the newest saved first).
const ORDER='gdp-reco-order';
export function recoOrder():string[]{try{const v=JSON.parse(localStorage.getItem(ORDER)||'[]');return Array.isArray(v)?v.filter((k):k is string=>typeof k==='string'):[]}catch{return []}}
export function setRecoOrder(keys:string[]){try{localStorage.setItem(ORDER,JSON.stringify(keys))}catch{/* the old order stays */}window.dispatchEvent(new Event('gdpeto-recos'))}
export function inRecoOrder<T>(items:T[],key:(item:T)=>string):T[]{const pos=new Map(recoOrder().map((k,i)=>[k,i]));const known=items.filter(i=>pos.has(key(i))).sort((a,b)=>pos.get(key(a))!-pos.get(key(b))!);return [...items.filter(i=>!pos.has(key(i))),...known]}
const DRAFT='gdp-reco-draft';
export interface Draft {zones:Zone[];crop?:string;whole?:boolean}
function drafts():Record<string,Draft>{try{const v=JSON.parse(localStorage.getItem(DRAFT)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}}
export function draftFor(key:string):Draft|undefined{const d=drafts()[key];if(d)return d;const p=cachedRecos()?.items.find(r=>recoKey(r)===key);return p?{zones:p.zones,crop:p.crop,whole:p.whole}:undefined}
export function saveDraft(key:string,draft:Draft){const all=drafts();all[key]={zones:draft.zones.map(cleanZone).filter((z):z is Zone=>!!z).slice(0,MAX_ZONES),crop:draft.crop,whole:draft.whole||undefined};try{localStorage.setItem(DRAFT,JSON.stringify(all))}catch{throw Error('quota')}window.dispatchEvent(new Event('gdpeto-recos'))}

/**
 * The card's picture: the first zone cut from the page, widened to 4:3 around it so the curiosity
 * keeps some context, at most 480 px wide. The page on screen comes straight from Galiciana and the
 * browser will not let it be read; then the same image is asked through the gateway, as thumbnails are.
 */
export async function cropZone(img:HTMLImageElement,z:Zone):Promise<string|undefined>{
 const fromImage=(source:CanvasImageSource,W:number,H:number)=>{
  if(!W||!H)return;
  let w=z.w*W*1.25,h=z.h*H*1.25;if(w/h>4/3)h=w*3/4;else w=h*4/3;
  w=Math.min(w,W);h=Math.min(h,H);
  const cx=(z.x+z.w/2)*W,cy=(z.y+z.h/2)*H,left=Math.max(0,Math.min(W-w,cx-w/2)),top=Math.max(0,Math.min(H-h,cy-h/2));
  const out=document.createElement('canvas'),scale=Math.min(1,480/w);out.width=Math.round(w*scale);out.height=Math.round(h*scale);
  const ctx=out.getContext('2d');if(!ctx)return;
  ctx.fillStyle='#E8E2D4';ctx.fillRect(0,0,out.width,out.height);
  ctx.drawImage(source,left,top,w,h,0,0,out.width,out.height);
  for(const q of [.72,.6,.48]){const url=out.toDataURL('image/jpeg',q);if(url.length<=MAX_CROP)return url}
 };
 try{return fromImage(img,img.naturalWidth,img.naturalHeight)}catch{/* read from Galiciana directly: go through the gateway */}
 const src=img.currentSrc||img.src;if(!/^https:\/\//.test(src))return;
 // Straight to the gateway's image route: on the published web `proxy` hands the address back as it is.
 const response=await fetch('/api/media?url='+encodeURIComponent(src));if(!response.ok)return;
 const bitmap=await createImageBitmap(await response.blob());
 try{return fromImage(bitmap,bitmap.width,bitmap.height)}finally{bitmap.close()}
}
