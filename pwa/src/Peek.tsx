import {tr} from './i18n';
import {useLayoutEffect,useRef,type PointerEvent as ReactPointerEvent} from 'react';
import {MaterialIcon,useBackDismiss} from './components';
import {keyboardInput,useLayer} from './layers';
import {springFrames} from './spring';

/**
 * A page looked at without opening it, as a long press on an iPhone: the screen goes dark behind,
 * the page's picture lifts out of its row and grows, and under it a short menu (Abrir, Gardar,
 * Compartir). One movement: the picture is the lead and travels on the spring; the menu comes in
 * just behind it, smaller; the dark comes with the picture. It all goes at once, quickly.
 * No blur behind it: blur over a whole screen is costly on a phone, and a plain dark reads as well.
 */
export interface PeekTarget{src:string;from:DOMRect;title:string;page:string;saved:boolean}
export function Peek({target,onOpen,onSave,onShare,onClose}:{target:PeekTarget;onOpen:()=>void;onSave:()=>void;onShare:()=>void;onClose:()=>void}){
 const scrim=useRef<HTMLDivElement>(null),card=useRef<HTMLDivElement>(null),menu=useRef<HTMLDivElement>(null),closing=useRef(false);
 const close=(then?:()=>void)=>{
  if(closing.current)return;closing.current=true;
  const parts=[scrim.current,card.current,menu.current].filter((el):el is HTMLDivElement=>!!el);
  if(keyboardInput()||matchMedia('(prefers-reduced-motion: reduce)').matches||!parts.length){onClose();then?.();return}
  parts.forEach(el=>el.animate([{opacity:1},{opacity:0}],{duration:140,easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'}));
  setTimeout(()=>{onClose();then?.()},140);
 };
 useBackDismiss(()=>close());
 useLayer(menu,()=>close(),{first:el=>el.querySelector<HTMLElement>('button')});
 useLayoutEffect(()=>{
  const c=card.current,m=menu.current,s=scrim.current;if(!c||!m||!s||typeof c.animate!=='function'||keyboardInput())return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){[s,c,m].forEach(el=>el.animate([{opacity:0},{opacity:1}],{duration:150,easing:'linear'}));return}
  const to=c.getBoundingClientRect(),from=target.from;
  const {values,duration}=springFrames(1000,0,0,{damping:.86,response:.34}),q=values.map(v=>v/1000);
  c.animate(q.map(p=>({transform:`translate(${(from.left-to.left)*p}px,${(from.top-to.top)*p}px) scale(${1+(from.width/to.width-1)*p},${1+(from.height/to.height-1)*p})`})),{duration,easing:'linear'});
  s.animate([{opacity:0},{opacity:1}],{duration:200,easing:'cubic-bezier(.23,1,.32,1)'});
  m.animate([{opacity:0,transform:'translateY(-6px) scale(.96)'},{opacity:1,transform:'none'}],{duration:220,delay:60,easing:'cubic-bezier(.23,1,.32,1)',fill:'backwards'});
 },[]);
 return <div className="peek-scrim" ref={scrim} onClick={e=>{if(e.target===e.currentTarget)close()}} onContextMenu={e=>e.preventDefault()}>
  <div className="peek-stack" data-zoom-source="" onClick={e=>{if(e.target===e.currentTarget)close()}}>
   <div className="peek-card" ref={card} aria-hidden="true" onClick={()=>close(onOpen)}><img className="thumbnail" src={target.src} alt=""/></div>
   <div className="peek-menu" ref={menu} role="menu" aria-label={`${target.title}, ${target.page}`}>
    <p className="peek-caption"><strong>{target.title}</strong><span>{target.page}</span></p>
    <button type="button" role="menuitem" onClick={()=>close(onOpen)}><span>{tr('Abrir','Abrir')}</span><MaterialIcon name="arrow_forward"/></button>
    <button type="button" role="menuitem" onClick={()=>close(onSave)}><span>{target.saved?tr('Quitar de Gardados','Quitar de Guardados'):tr('Gardar','Guardar')}</span><MaterialIcon name={target.saved?'bookmark_remove':'bookmark_add'}/></button>
    <button type="button" role="menuitem" onClick={()=>close(onShare)}><span>{tr('Compartir','Compartir')}</span><MaterialIcon name="ios_share"/></button>
   </div>
  </div>
 </div>;
}

/**
 * The long press itself: 450 ms of a still finger on a row, touch only. Moving the finger more than
 * 10 px is a scroll and cancels it. When it fires the phone ticks once (where it can) and the tap and
 * the browser's own menu that would follow are swallowed.
 */
export function useLongPress(onPress:(el:HTMLElement)=>void){
 const timer=useRef(0),start=useRef<{x:number;y:number}|null>(null);
 const cancel=()=>{clearTimeout(timer.current);start.current=null};
 return {
  onPointerDown:(e:ReactPointerEvent<HTMLElement>)=>{
   if(e.pointerType!=='touch'||!e.isPrimary)return;
   const el=e.currentTarget;start.current={x:e.clientX,y:e.clientY};clearTimeout(timer.current);
   timer.current=window.setTimeout(()=>{
    if(!start.current)return;start.current=null;
    try{navigator.vibrate?.(10)}catch{}
    const swallow=(ev:Event)=>{ev.stopPropagation();ev.preventDefault()};
    addEventListener('click',swallow,{capture:true,once:true});setTimeout(()=>removeEventListener('click',swallow,true),600);
    getSelection()?.removeAllRanges();onPress(el);
   },450);
  },
  onPointerMove:(e:ReactPointerEvent<HTMLElement>)=>{const s=start.current;if(s&&Math.hypot(e.clientX-s.x,e.clientY-s.y)>10)cancel()},
  onPointerUp:cancel,onPointerCancel:cancel,
  onContextMenu:(e:{preventDefault:()=>void;nativeEvent:Event})=>{if((e.nativeEvent as PointerEvent).pointerType!=='mouse')e.preventDefault()},
 };
}
