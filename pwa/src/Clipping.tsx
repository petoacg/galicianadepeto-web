import {tr} from './i18n';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MaterialIcon,useBackDismiss} from './components';
import {springFrames} from './spring';
import {useLayer,useScrollLock,keyboardInput,useFadeOut} from './layers';

/**
 * Overdrive A (12 dec, Pedro): «Recorte de prensa». What was cut lifts off the page where it was
 * framed and settles in the middle as a newspaper clipping, its reference printed underneath, ready
 * to share or keep. It rises on a spring from the frame's own place and size (FLIP), so the eye
 * follows the piece of paper; nothing waits for it: the buttons work from the first frame.
 * Keyboard: it is simply there. Reduced motion: it fades in where it settles, no travel.
 */
export function Clipping({blob,name,from,cite,onClose,onSaved}:{blob:Blob;name:string;from:DOMRect|null;cite:string;onClose:()=>void;onSaved:(text:string)=>void}){
 const url=useMemo(()=>URL.createObjectURL(blob),[blob]);
 useEffect(()=>()=>URL.revokeObjectURL(url),[url]);
 const file=useMemo(()=>new File([blob],name,{type:'image/jpeg'}),[blob,name]);
 const canShare=typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});
 const box=useRef<HTMLDivElement>(null),card=useRef<HTMLElement>(null),scrim=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 const close=useRef(onClose);close.current=onClose;
 useLayer(box,()=>close.current());useBackDismiss(()=>close.current());useScrollLock();useFadeOut(scrim,120);
 // The lift: from the frame on the page to the clipping, a spring with a little give (damping .78),
 // the shadow deepening as the paper leaves the page and the slight tilt of a cutting laid on a desk.
 const lift=()=>{const el=card.current;if(!el)return;
  if(keyboardInput())return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.animate([{opacity:0},{opacity:1}],{duration:150,easing:'ease-out'});return}
  const to=el.getBoundingClientRect();
  if(!from||!to.width||!from.width){el.animate([{opacity:0,transform:'translateY(16px) rotate(var(--clip-tilt))'},{opacity:1,transform:'rotate(var(--clip-tilt))'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'});return}
  const s=from.width/to.width,dx=from.left-to.left,dy=from.top-to.top;
  const {values,duration}=springFrames(0,1,0,{damping:.78,response:.42});
  el.animate(values.map(p=>{const k=s+(1-s)*p;return {transform:`translate(${dx*(1-p)}px,${dy*(1-p)}px) scale(${k}) rotate(calc(var(--clip-tilt) * ${p}))`,boxShadow:`0 ${2+14*p}px ${4+36*p}px rgb(0 0 0 / ${.18+.27*Math.min(1,p)})`}}),{duration,easing:'linear'});
 };
 const img=useRef<HTMLImageElement>(null);
 useLayoutEffect(()=>{const el=img.current;if(!el)return;const go=()=>{setReady(true);requestAnimationFrame(lift)};if(el.complete&&el.naturalWidth)go();else el.addEventListener('load',go,{once:true})},[url]);
 const share=async()=>{try{await navigator.share({files:[file],title:cite,text:cite});close.current()}catch(e){if((e as DOMException)?.name!=='AbortError')download()}};
 const download=()=>{const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();onSaved(tr('Recorte gardado nas descargas do navegador','Recorte guardado en las descargas del navegador'));close.current()};
 return createPortal(<div className="clip-scrim" ref={scrim} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div className="clip-box" ref={box} role="dialog" aria-modal="true" aria-label={tr('Recorte de prensa','Recorte de prensa')} tabIndex={-1}>
   <figure className={'clip-card'+(ready?' ready':'')} ref={card}><img ref={img} src={url} alt={tr(`Recorte: ${cite}`,`Recorte: ${cite}`)}/></figure>
   <div className="clip-actions">
    <button type="button" className="m3-text-button" onClick={onClose}>{tr('Pechar','Cerrar')}</button>
    <button type="button" className={canShare?'m3-outlined-button':'m3-filled-button'} onClick={download}><MaterialIcon name="download" size={20}/>{tr('Descargar','Descargar')}</button>
    {canShare&&<button type="button" className="m3-filled-button" onClick={()=>void share()}><MaterialIcon name="share" size={20}/>{tr('Compartir','Compartir')}</button>}
   </div>
  </div>
 </div>,document.body);
}
