import {Quote,draftKey,type Reader} from './Quote'
import './Passages.css'
import {NoteEditor} from './NoteEditor'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {tr} from './i18n'
import {MaterialIcon,useBackDismiss} from './components'
import {keyboardInput} from './layers'
import {store} from './storage'
import type {Hit,Passage} from './types'

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function Dismiss({cancel}:{cancel:()=>void}){
 useBackDismiss(cancel)
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('.crop-layer,.clip-box'))cancel()}
  window.addEventListener('keydown',key)
  return()=>window.removeEventListener('keydown',key)
 },[cancel])
 return null
}

type Props={crop:(z:Passage)=>void;read?:Reader;page:Hit; area:HTMLElement; edit:boolean; auto:boolean; onEdit:(v:boolean)=>void; onReady?:(ready:boolean)=>void; focus:(z?:Passage)=>void}
export default function Passages({crop,read,page,area,edit,auto,onEdit,onReady,focus}:Props){
 const lastQuote=useRef<string[]>([])
 const [quote,setQuote]=useState(false),[note,setNote]=useState(false)
 const paper=area.querySelector<HTMLElement>('.facsimile,.pdf-paper')!
 const [items,setItems]=useState(page.passages??[]),[index,select]=useState(0)
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const [visible,setVisible]=useState(true)
 useEffect(()=>{onReady?.(false)},[onReady])
 const toggleLabel=visible?tr('Ocultar os meus subliñados','Ocultar mis subrayados'):tr('Mostrar os meus subliñados','Mostrar mis subrayados')
 const layer=useRef<HTMLDivElement>(null)
 const start=useRef<{x:number;y:number;id:number;prev:Passage[]}|null>(null)
 const launch=useRef(auto&&!edit),latest=useRef(focus);latest.current=focus
 useLayoutEffect(()=>{
  if(!edit)return
  layer.current?.focus({preventScroll:true})
 },[edit])
 useEffect(()=>{
  if(!launch.current||!items.length)return
  const stop=()=>{launch.current=false;clearTimeout(timer);paper.getAnimations({subtree:true}).forEach(a=>{if(a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transformOrigin))a.cancel()})}
  const timer=setTimeout(()=>{if(launch.current){launch.current=false;latest.current(items[0])}},keyboardInput()||matchMedia('(prefers-reduced-motion: reduce)').matches?0:360)
  const events=['pointerdown','wheel','keydown']
  events.forEach(e=>document.addEventListener(e,stop,true))
  return()=>{clearTimeout(timer);events.forEach(e=>document.removeEventListener(e,stop,true))}
 },[])
 const cancel=()=>{if(!busy){setItems(page.passages??[]);select(0);setError('');onEdit(false)}}
 async function save(){
  setBusy(true);setError('')
  try{await store.savePassages(page,items);setVisible(true);if(!items[index])select(0);onEdit(false)}
  catch{setError(tr('Non se gardaron os subliñados. Reinténtao.','No se guardaron los subrayados. Inténtalo de nuevo.'))}
  finally{setBusy(false)}
 }
 const point=(e:React.PointerEvent)=>{
  const r=paper.getBoundingClientRect()
  return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}
 }
 const replace=(p:Passage)=>setItems(list=>[...list.slice(0,index),p,...list.slice(index+1)])
 const go=(i:number)=>{select(i);if(!edit)focus(items[i])}
 const current=items[index]
 const label=(index+1)+' / '+items.length
 const step=items.length>1||index>0
 if(!edit&&!items.length)return null
 return <>
 {createPortal(<div className={'passage-layer'+(edit?' editing':'')} data-hidden={!edit&&!visible||undefined} ref={layer} tabIndex={edit?0:undefined}
  role={edit?'group':undefined} aria-label={edit?tr('Frechas para mover. Maiús e frechas para axustar.','Flechas para mover. Mayús y flechas para ajustar.'):undefined}
  onKeyDown={e=>{
   if(!edit||busy||!e.key.startsWith('Arrow'))return
   e.preventDefault();e.stopPropagation()
   const p={...(current??{x:.5,y:.5,w:0,h:0})},horizontal=/Right|Left/.test(e.key)
   const field=e.shiftKey?(horizontal?'w':'h'):(horizontal?'x':'y')
   const other=e.shiftKey?(horizontal?'x':'y'):(horizontal?'w':'h')
   p[field]=Math.min(1-p[other],clamp(p[field]+(/Up|Left/.test(e.key)?-.01:.01)))
   replace(p)
  }}
  onDoubleClick={e=>e.stopPropagation()}
  onPointerDown={e=>{
   e.stopPropagation()
   if(!edit||busy||!e.isPrimary||e.button!==0)return
   e.currentTarget.setPointerCapture(e.pointerId)
   const p=point(e);start.current={...p,id:e.pointerId,prev:items};replace({...p,w:0,h:0})
  }}
  onPointerMove={e=>{
   const a=start.current;if(!a||a.id!==e.pointerId)return
   e.stopPropagation()
   const p=point(e),w=Math.abs(p.x-a.x),h=Math.abs(p.y-a.y)
   if(Math.hypot(w*paper.clientWidth,h*paper.clientHeight)<6)return
   const x=Math.min(p.x,a.x),y=Math.min(p.y,a.y)
   replace({x,y,w:Math.min(1-x,Math.max(.008,w)),h:Math.min(1-y,Math.max(.009,h))})
  }}
  onPointerCancel={e=>{e.stopPropagation();if(start.current?.id===e.pointerId){setItems(start.current.prev);start.current=null}}}
  onPointerUp={e=>{e.stopPropagation();if(start.current?.id===e.pointerId)start.current=null}}>
  {items.map((p,i)=><i key={i} className={(p.x<.05?'edge ':'')+(i===index?'selected ':'')+(!p.w&&!p.h?'pin':'')} style={{left:p.x*100+'%',top:p.y*100+'%',width:p.w*100+'%',height:p.h*100+'%'}}/>)}
 </div>,paper)}
 <div className={'passages'+(edit?' editing':'')}>
 {edit&&<>{!quote&&!note&&<Dismiss cancel={cancel}/>}<p role="status">{error||(current?tr('Toca ou arrastra para axustalo.','Toca o arrastra para ajustarlo.'):tr('Toca ou arrastra para subliñar.','Toca o arrastra para subrayar.'))}</p></>}
 <div className={step?'multiple':undefined} role="group" aria-label={tr('Subliñados','Subrayados')}>
 {step&&<button aria-label={tr('Subliñado anterior','Subrayado anterior')} disabled={busy||!index} onClick={()=>go(index-1)}>‹</button>}
 {edit?<span aria-live="polite">{current?label:tr('Novo subliñado','Nuevo subrayado')}</span>:<button className={step?'passage-count':undefined} aria-label={step?`${tr("Subliñado","Subrayado")} ${index+1} de ${items.length}`:undefined} onClick={()=>focus(current)}>{step?<><MaterialIcon name="edit" size={14}/>{label}</>:tr('Ver subliñado','Ver subrayado')}</button>}
 {step&&<button aria-label={tr('Subliñado seguinte','Subrayado siguiente')} disabled={busy||index>=items.length-1} onClick={()=>go(index+1)}>›</button>}
 {edit?<><button className="passage-add" disabled={busy||!current} onClick={()=>select(items.length)} aria-label={tr('Engadir subliñado','Añadir subrayado')}>{tr('Novo','Nuevo')}</button>
 <button disabled={busy||!current} aria-label={tr('Quitar este subliñado','Quitar este subrayado')} onClick={()=>{lastQuote.current.splice(index,1);setItems(items.filter((_,i)=>i!==index));select(Math.max(0,index-1))}}>{tr('Quitar','Quitar')}</button></>:
 <>
  <button onClick={()=>focus()}>{tr('Enteira','Entera')}</button>
  <button className={visible?"passage-eye visible":"passage-eye"} title={toggleLabel} aria-label={toggleLabel} onClick={()=>setVisible(v=>!v)}>
   <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {visible?<><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></>:<path d="M3 3L21 21M9 5Q16 3 22 12L19 16M6 6Q4 8 2 12Q9 23 17 18M10 10A3 3 0 0 0 14 14"/>}
   </svg>
  </button>
  <button aria-label={tr('Editar subliñados','Editar subrayados')} title={tr('Editar subliñados','Editar subrayados')} onClick={()=>onEdit(true)}><MaterialIcon name="edit" size={21}/></button>
 </>}
 </div>
 {edit&&current&&<div className="research-context">
 {current.w>0&&<button disabled={busy} onClick={()=>setQuote(true)}>Copiar cita</button>}
 <button disabled={busy} onClick={()=>setNote(true)}>{page.note?'Nota de referencia':tr('Engadir nota','Añadir nota')}</button>
 </div>}
 {quote&&current&&createPortal(<Quote paper={paper} previous={lastQuote.current[index]} page={page} zone={current} read={read} close={()=>{lastQuote.current[index]=draftKey(page,current);setQuote(false)}} crop={()=>{lastQuote.current[index]=draftKey(page,current);setQuote(false);crop(current)}}/>,document.body)}
 {note&&<NoteEditor hit={page} onClose={()=>setNote(false)} onSaved={()=>setNote(false)}/>}
 {edit&&<div><button disabled={busy} onClick={cancel}>Cancelar</button><button disabled={busy} onClick={()=>focus()}>{tr('Enteira','Entera')}</button><button className="passage-save"  disabled={busy||(!items.length&&!page.passages?.length)} onClick={save}>{tr('Gardar','Guardar')}</button></div>}
 </div>
 </>
}
