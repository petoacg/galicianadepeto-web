import {tr} from './i18n';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MaterialIcon,useBackDismiss} from './components';
import {springFrames} from './spring';
import {EASE,reducedMotion} from './motion';
import {useLayer,useScrollLock,keyboardInput,useExit} from './layers';

/**
 * Overdrive A (12 dec): «Recorte de prensa». What was cut lifts off the page where it was
 * framed and settles in the middle as a newspaper clipping, its reference printed underneath, ready
 * to share or keep. It rises on a spring from the frame's own place and size (FLIP), so the eye
 * follows the piece of paper; nothing waits for it: the buttons work from the first frame.
 * Keyboard: it is simply there. Reduced motion: it fades in where it settles, no travel.
 *
 * Also supports 9:16 Instagram Story framing (either toggled from a clipping or opened directly
 * for a full page from Estoxo › Historia).
 */
export function Clipping({blob,storyBlob,makeStory,initialMode='clip',name,storyFileName,from,cite,shareUrl,onClose,onSaved}:{
 blob:Blob;
 storyBlob?:Blob;
 makeStory?:()=>Promise<Blob>;
 initialMode?:'clip'|'story';
 name:string;
 storyFileName?:string;
 from:DOMRect|null;
 cite:string;
 shareUrl?:string;
 onClose:()=>void;
 onSaved:(text:string)=>void;
}){
 const [mode,setMode]=useState<'clip'|'story'>(initialMode);
 const [story,setStory]=useState<Blob|null>(storyBlob??null);
 const [buildingStory,setBuildingStory]=useState(false);
 const [storyError,setStoryError]=useState('');
 const activeBlob=mode==='story'?(story??blob):blob;
 const activeName=mode==='story'?(storyFileName??name.replace(/\.jpg$/,'-historia.jpg')):name;
 const url=useMemo(()=>URL.createObjectURL(activeBlob),[activeBlob]);
 useEffect(()=>()=>URL.revokeObjectURL(url),[url]);
 const file=useMemo(()=>new File([activeBlob],activeName,{type:'image/jpeg'}),[activeBlob,activeName]);
 const canShare=typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});
 const box=useRef<HTMLDivElement>(null),card=useRef<HTMLElement>(null),scrim=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 const lifted=useRef(false);
 const close=useRef(onClose);close.current=onClose;
 useLayer(box,()=>close.current());useBackDismiss(()=>close.current());useScrollLock();useExit(scrim,'clip');
 // The lift: from the frame on the page to the clipping, a spring with a little give (damping .78),
 // the shadow deepening as the paper leaves the page and the slight tilt of a cutting laid on a desk.
 const lift=()=>{
  if(lifted.current)return;
  lifted.current=true;
  const el=card.current;if(!el)return;
  if(keyboardInput())return;
  if(reducedMotion()||mode==='story'){el.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:180,easing:EASE.out});return}
  const to=el.getBoundingClientRect();
  if(!from||!to.width||!from.width){el.animate([{opacity:0,transform:'translateY(16px) rotate(var(--clip-tilt))'},{opacity:1,transform:'rotate(var(--clip-tilt))'}],{duration:220,easing:EASE.out});return}
  const s=from.width/to.width,dx=from.left-to.left,dy=from.top-to.top;
  const {values,duration}=springFrames(0,1,0,{damping:.78,response:.42});
  el.animate(values.map(p=>{const k=s+(1-s)*p;return {transform:`translate(${dx*(1-p)}px,${dy*(1-p)}px) scale(${k}) rotate(calc(var(--clip-tilt) * ${p}))`}}),{duration,easing:'linear'});
 };
 const img=useRef<HTMLImageElement>(null);
 useLayoutEffect(()=>{const el=img.current;if(!el)return;const go=()=>{setReady(true);requestAnimationFrame(lift)};if(el.complete&&el.naturalWidth)go();else el.addEventListener('load',go,{once:true})},[url]);

 const switchMode=async(next:'clip'|'story')=>{
  setStoryError('');
  if(next==='clip'){setMode('clip');return}
  if(story){setMode('story');return}
  if(!makeStory)return;
  setBuildingStory(true);
  try{
   const built=await makeStory();
   setStory(built);
   setMode('story');
  }catch{
   setStoryError(tr('Non se puido preparar o formato historia.','No se pudo preparar el formato historia.'));
  }finally{setBuildingStory(false)}
 };

 const copyStoryLink=()=>{
  if(mode==='story'&&shareUrl){
   // Copy while the document still has focus (before opening the OS share sheet / Instagram).
   void navigator.clipboard?.writeText(shareUrl).catch(()=>{});
  }
 };

 const share=async()=>{
  copyStoryLink();
  try{
   // Instagram Stories on Android filters out mixed image+text shares; send only the JPEG file in story mode.
   await navigator.share(mode==='story'?{files:[file]}:{files:[file],title:cite,text:cite});
   if(mode==='story'&&shareUrl)onSaved(tr('Ligazón copiada para o sticker de Instagram','Enlace copiado para el sticker de Instagram'));
   close.current();
  }catch(e){
   if((e as DOMException)?.name!=='AbortError')download();
  }
 };
 const download=()=>{
  copyStoryLink();
  const a=document.createElement('a');a.href=url;a.download=activeName;document.body.append(a);a.click();a.remove();
  onSaved(mode==='story'?tr('Historia gardada e ligazón copiada','Historia guardada y enlace copiado'):tr('Recorte gardado nas descargas do navegador','Recorte guardado en las descargas del navegador'));
  close.current();
 };
 const showToggle=initialMode==='clip'&&!!makeStory;
 return createPortal(<div className="clip-scrim" ref={scrim} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div className="clip-box" ref={box} role="dialog" aria-modal="true" aria-label={mode==='story'?tr('Imaxe para historia (9:16)','Imagen para historia (9:16)'):tr('Recorte de prensa','Recorte de prensa')} tabIndex={-1}>
   {showToggle&&<div className="clip-modes" role="group" aria-label={tr('Formato da imaxe','Formato de la imagen')}>
    <button type="button" className={'clip-mode'+(mode==='clip'?' active':'')} aria-pressed={mode==='clip'} onClick={()=>void switchMode('clip')}>{tr('Recorte','Recorte')}</button>
    <button type="button" className={'clip-mode'+(mode==='story'?' active':'')} aria-pressed={mode==='story'} disabled={buildingStory} onClick={()=>void switchMode('story')}>{buildingStory?tr('Preparando…','Preparando…'):tr('Historia 9:16','Historia 9:16')}</button>
   </div>}
   <figure className={'clip-card'+(ready?' ready':'')+(mode==='story'?' story':'')} ref={card}><img ref={img} src={url} alt={mode==='story'?tr(`Historia 9:16: ${cite}`,`Historia 9:16: ${cite}`):tr(`Recorte: ${cite}`,`Recorte: ${cite}`)}/></figure>
   {storyError&&<p className="clip-error" role="alert">{storyError}</p>}
   <div className="clip-actions">
    <button type="button" className="m3-text-button" onClick={onClose}>{tr('Pechar','Cerrar')}</button>
    <button type="button" className={canShare?'m3-outlined-button':'m3-filled-button'} disabled={buildingStory} onClick={download}><MaterialIcon name="download" size={18}/>{tr('Descargar','Descargar')}</button>
    {canShare&&<button type="button" className="m3-filled-button" disabled={buildingStory} onClick={()=>void share()}><MaterialIcon name="share" size={18}/>{tr('Compartir','Compartir')}</button>}
   </div>
  </div>
 </div>,document.body);
}
