import {tr} from './i18n';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {useBackDismiss} from './components';
import {focusables,useExit,useLayer,keyboardInput} from './layers';

/** Dialogs and avisos that Inicio, Historial and every other screen share: they open with the app, the sheets of Gardar en load with their screen. */
export function AlertDialog({title,text,confirm,danger,onConfirm,onCancel,children,confirmDisabled,extra,stacked=false,dismiss}:{dismiss?:string;stacked?:boolean;title:string;text?:string;confirm:string;danger?:boolean;onConfirm:()=>void;onCancel:()=>void;children?:ReactNode;confirmDisabled?:boolean;extra?:ReactNode}){
 const box=useRef<HTMLElement>(null),scrim=useRef<HTMLDivElement>(null);
 const cancel=useRef(onCancel);cancel.current=onCancel;
 useExit(scrim,'dialog');
 useBackDismiss(()=>cancel.current());
 // Opened by touch, the dialog itself takes the focus, so no button looks pressed; from the keyboard, the first button (30 nov).
 // 17 dec (critique F5): a dialog with a field is there to write in it, so the field takes the focus and the keyboard comes up at once.
 useLayer(box,()=>cancel.current(),{first:el=>el.querySelector<HTMLElement>('input:not([type=checkbox]):not([type=radio]),textarea')??(keyboardInput()?focusables(el)[0]:el)});
 return <div className="m3-dialog-scrim" ref={scrim} onClick={e=>{if(e.target===e.currentTarget)onCancel()}}>
  <section ref={box} className="m3-dialog" role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1}>
   <h2>{title}</h2>{text&&<p>{text}</p>}{children}
   <div className={'m3-dialog-actions'+(stacked?' stacked':'')}><button type="button" className="m3-text-button" onClick={onCancel}>{dismiss??tr('Cancelar','Cancelar')}</button>{extra}<button type="button" className={'m3-text-button'+(danger?' danger':'')} disabled={confirmDisabled} onClick={onConfirm}>{confirm}</button></div>
  </section>
 </div>
}

/**
 * M3 Snackbar as the app shows it: inverse surface #E5EDF3, text #15222D 14 sp, action in
 * #12476D, 4 dp corners, 48 dp tall, 12 dp from the sides and from whatever it sits on.
 * Short lasts 4 s and Long 10 s, as SnackbarDuration.
 */
export type SnackExtra={label:string;icon?:ReactNode;name?:string;onClick:()=>void}
/** `extra`: actions that come before the main one and leave the aviso as it is (the caller decides what follows). */
export function Snackbar({message,mark,action,onAction,onDismiss,long=false,bottom=0,indefinite=false,extra}:{mark?:()=>void;message:string;action?:string;onAction?:()=>void;onDismiss:()=>void;long?:boolean;bottom?:number;indefinite?:boolean;extra?:SnackExtra[]}){
 const dismiss=useRef(onDismiss),bar=useRef<HTMLDivElement>(null),shown=useRef(message);dismiss.current=onDismiss;
 useExit(bar,'notice');
 // The first show enters from @starting-style. A later message keeps this node, and a
 // transition only replays if we snap to the start with the transition turned off.
 useLayoutEffect(()=>{
  const el=bar.current;if(!el||shown.current===message)return;
  shown.current=message;
  el.setAttribute('data-enter','');
  void el.offsetWidth;
  el.removeAttribute('data-enter');
 },[message]);
 // From the keyboard the action is the way out (14 dec audit): «Desfacer» takes the focus, and the clock waits while the focus is on the aviso.
 useEffect(()=>{if((action||extra?.length)&&keyboardInput())bar.current?.querySelector('button')?.focus()},[message,action]);
 // The clock only runs while the page is seen: a snackbar never runs out behind another app.
 useEffect(()=>{if(indefinite)return;let left=long?10000:4000,start=0,t=0;const el=bar.current;
  const run=()=>{if(document.hidden||el?.contains(document.activeElement))return;start=Date.now();t=window.setTimeout(()=>dismiss.current(),left)};
  const pause=()=>{if(!t)return;clearTimeout(t);t=0;left=Math.max(0,left-(Date.now()-start))};
  const onVis=()=>{if(document.hidden)pause();else if(!t)run()};
  const onIn=()=>pause(),onOut=()=>{if(!t&&!document.hidden)run()};
  run();document.addEventListener('visibilitychange',onVis);el?.addEventListener('focusin',onIn);el?.addEventListener('focusout',onOut);
  return()=>{clearTimeout(t);document.removeEventListener('visibilitychange',onVis);el?.removeEventListener('focusin',onIn);el?.removeEventListener('focusout',onOut)}},[message,long,indefinite]);
 return <div className="m3-snackbar" ref={bar} role="status" style={{bottom:bottom+12}}><span>{message}</span>{mark&&<button onClick={()=>{mark();dismiss.current()}}>{tr('Subliñador','Subrayador')}</button>}{extra?.map(x=><button key={x.label} type="button" className={x.icon?'snack-icon-action':undefined} aria-label={x.name} onClick={x.onClick}>{x.icon}{x.label}</button>)}{action&&<button type="button" onClick={()=>{onAction?.();dismiss.current()}}>{action}</button>}</div>
}

/** A notice a screen keeps in state: its text and, when it can be taken back, what «Desfacer» does. */
export type Notice={text:string;long:boolean;undo?:()=>void}
/** The snackbar of a screen's `notice`: «Desfacer» when it has an undo, and it clears itself on any answer. Gardados and Historial share it. */
export function NoticeSnackbar({notice,onClose}:{notice:Notice|null;onClose:()=>void}){
 const bottom=useSnackbarBottom();
 return notice?<Snackbar message={notice.text} long={notice.long} bottom={bottom} action={notice.undo?tr('Desfacer','Deshacer'):undefined} onAction={()=>{notice.undo?.();onClose()}} onDismiss={onClose}/>:null
}
/** Phone: sit 12 px above the bottom bar. Wide screen: that bar is a rail on the left, so the aviso stays at the bottom edge. */
export function useSnackbarBottom(){
 const [bottom,setBottom]=useState(0);
 useLayoutEffect(()=>{
  const measure=()=>{
   const nav=document.querySelector<HTMLElement>('.bottom-nav');
   if(!nav){setBottom(0);return}
   setBottom(nav.offsetHeight>nav.offsetWidth?0:nav.offsetHeight);
  };
  // The viewer takes the bar away and brings another one back while this screen is kept: whichever is there now is the one measured.
  let watched:HTMLElement|null=null;
  const size=new ResizeObserver(measure);
  const follow=()=>{const nav=document.querySelector<HTMLElement>('.bottom-nav');if(nav!==watched){size.disconnect();watched=nav;if(nav)size.observe(nav)}measure()};
  follow();
  const app=document.querySelector('.app'),bars=new MutationObserver(follow);
  if(app)bars.observe(app,{childList:true});
  window.addEventListener('resize',measure);
  return()=>{size.disconnect();bars.disconnect();window.removeEventListener('resize',measure)};
 },[]);
 return bottom;
}
