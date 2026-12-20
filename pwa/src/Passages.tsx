import {Quote,draftKey,type Reader} from './Quote'
import './Passages.css'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {tr} from './i18n'
import {MaterialIcon,useBackDismiss} from './components'
import {Snackbar} from './Dialogs'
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
/** The aviso sits 12 px above the Mesa (or the PDF controls), like every other aviso of the viewer. */
function above(){
 const bar=document.querySelector('.native-viewer .viewer-bottom,.pdf-reader-controls')
 return bar?Math.max(0,innerHeight-bar.getBoundingClientRect().top-4):0
}
const quoteIcon=<MaterialIcon name="format_quote" size={18}/>
const trashIcon=<MaterialIcon name="delete" size={18}/>

type Notice={kind:'saved'|'selected'|'removed';index:number;prev:Passage[]}
type Props={crop:(z:Passage)=>void;read?:Reader;page:Hit;area:HTMLElement;edit:boolean;hidden?:boolean;onNotice?:()=>void;onEdit:(v:boolean)=>void;onReady?:(ready:boolean)=>void}
/**
 * 20 dec (Pedro, variant A «Un xesto»): the Mesa never turns into another card. The Subliñador button
 * is a switch; while it is on, one drag on free paper draws a passage, saves it and switches the tool
 * off. A tap on a drawn passage selects it. What can be done with it (Citar, Quitar, Desfacer) is
 * offered in the aviso over the Mesa, which moves nothing. The page never moves or zooms by itself.
 */
export default function Passages({crop,read,page,area,edit,hidden,onNotice,onEdit,onReady}:Props){
 const lastQuote=useRef<string[]>([])
 const paper=area.querySelector<HTMLElement>('.facsimile,.pdf-paper')!
 const [items,setItems]=useState(page.passages??[])
 const [selected,setSelected]=useState<number|null>(null)
 const [draft,setDraft]=useState<Passage|null>(null)
 const [notice,setNotice]=useState<Notice|null>(null),[noticeId,setNoticeId]=useState(0)
 const [quote,setQuote]=useState<number|null>(null)
 const [error,setError]=useState('')
 // The button's loading line ends once this module is here, also when it was already here for the marks.
 useEffect(()=>{onReady?.(false)},[onReady,edit])
 const layer=useRef<HTMLDivElement>(null)
 const start=useRef<{x:number;y:number;id:number;hit:number;moved:boolean}|null>(null)
 useLayoutEffect(()=>{
  if(edit){layer.current?.focus({preventScroll:true});return}
  setSelected(null);setDraft(null);start.current=null
 },[edit])
 /** One aviso at a time: the viewer's own (Gardada, Organizar…) gives way to this one. */
 function show(n:Notice){onNotice?.();setNotice(n);setNoticeId(i=>i+1)}
 async function persist(next:Passage[]){
  setItems(next);setError('')
  try{await store.savePassages(page,next);return true}
  catch{setError(tr('Non se gardou o subliñado. Reinténtao.','No se guardó el subrayado. Inténtalo de nuevo.'));return false}
 }
 const point=(e:React.PointerEvent)=>{
  const r=paper.getBoundingClientRect()
  return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}
 }
 /** The passage under a point: its box, or a finger's width around a pin. */
 function hitAt(p:{x:number;y:number}){
  const sx=12/Math.max(1,paper.clientWidth),sy=12/Math.max(1,paper.clientHeight)
  for(let i=items.length-1;i>=0;i--){const z=items[i];if(p.x>=z.x-sx&&p.x<=z.x+z.w+sx&&p.y>=z.y-sy&&p.y<=z.y+z.h+sy)return i}
  return -1
 }
 const exit=()=>{setSelected(null);onEdit(false)}
 async function finishDraw(z:Passage){
  const prev=items,next=[...items,z]
  setDraft(null)
  if(await persist(next)){show({kind:'saved',index:next.length-1,prev});exit()}
 }
 async function remove(i:number){
  const prev=items
  if(await persist(items.filter((_,n)=>n!==i))){lastQuote.current.splice(i,1);show({kind:'removed',index:i,prev});exit()}
 }
 async function undo(prev:Passage[]){setSelected(null);await persist(prev)}
 const current=selected!==null?items[selected]:undefined
 const noticeZone=notice&&notice.kind!=='removed'?items[notice.index]:undefined
 const canQuote=(z?:Passage)=>!!z&&z.w>0
 const hint=error||(current?tr(`Subliñado ${selected!+1} de ${items.length}`,`Subrayado ${selected!+1} de ${items.length}`):tr('Arrastra no texto','Arrastra sobre el texto'))
 if(!edit&&!items.length&&!notice&&quote===null)return null
 return <>
 {createPortal(<div className={'passage-layer'+(edit?' editing':'')} data-hidden={!edit&&hidden||undefined} ref={layer} tabIndex={edit?0:undefined}
  role={edit?'group':undefined} aria-label={edit?tr('Subliñador. Arrastra para subliñar; frechas para mover, Maiús e frechas para axustar.','Subrayador. Arrastra para subrayar; flechas para mover, Mayús y flechas para ajustar.'):undefined}
  onKeyDown={e=>{
   if(!edit||!e.key.startsWith('Arrow'))return
   e.preventDefault();e.stopPropagation()
   const index=selected??items.length
   const p={...(items[index]??{x:.5,y:.5,w:0,h:0})},horizontal=/Right|Left/.test(e.key)
   const field=e.shiftKey?(horizontal?'w':'h'):(horizontal?'x':'y')
   const other=e.shiftKey?(horizontal?'x':'y'):(horizontal?'w':'h')
   p[field]=Math.min(1-p[other],clamp(p[field]+(/Up|Left/.test(e.key)?-.01:.01)))
   const next=[...items.slice(0,index),p,...items.slice(index+1)]
   setSelected(index);void persist(next)
  }}
  onDoubleClick={e=>e.stopPropagation()}
  onPointerDown={e=>{
   e.stopPropagation()
   if(!edit||!e.isPrimary||e.button!==0)return
   e.currentTarget.setPointerCapture(e.pointerId)
   const p=point(e);start.current={...p,id:e.pointerId,hit:hitAt(p),moved:false}
  }}
  onPointerMove={e=>{
   const a=start.current;if(!a||a.id!==e.pointerId)return
   e.stopPropagation()
   const p=point(e),w=Math.abs(p.x-a.x),h=Math.abs(p.y-a.y)
   if(!a.moved&&Math.hypot(w*paper.clientWidth,h*paper.clientHeight)<6)return
   a.moved=true
   const x=Math.min(p.x,a.x),y=Math.min(p.y,a.y)
   setDraft({x,y,w:Math.min(1-x,Math.max(.008,w)),h:Math.min(1-y,Math.max(.009,h))})
  }}
  onPointerCancel={e=>{e.stopPropagation();if(start.current?.id===e.pointerId){start.current=null;setDraft(null)}}}
  onPointerUp={e=>{
   e.stopPropagation()
   const a=start.current;if(a?.id!==e.pointerId)return
   start.current=null
   if(a.moved&&draft){void finishDraw(draft);return}
   if(a.hit>=0){setSelected(a.hit);show({kind:'selected',index:a.hit,prev:items})}
   else{setSelected(null);setNotice(null)}
  }}>
  {items.map((p,i)=><i key={i} className={(p.x<.05?'edge ':'')+(i===selected?'selected ':'')+(!p.w&&!p.h?'pin':'')} style={{left:p.x*100+'%',top:p.y*100+'%',width:p.w*100+'%',height:p.h*100+'%'}}/>)}
  {draft&&<i className={'selected '+(draft.x<.05?'edge':'')} style={{left:draft.x*100+'%',top:draft.y*100+'%',width:draft.w*100+'%',height:draft.h*100+'%'}}/>}
 </div>,paper)}
 {edit&&<>{quote===null&&<Dismiss cancel={exit}/>}<p className="sr-only" role="status">{hint}</p></>}
 {notice&&createPortal(<Snackbar key={noticeId} bottom={above()}
  message={notice.kind==='saved'?tr('Subliñado gardado','Subrayado guardado'):notice.kind==='removed'?tr('Subliñado quitado','Subrayado quitado'):tr(`Subliñado ${notice.index+1} de ${items.length}`,`Subrayado ${notice.index+1} de ${items.length}`)}
  extra={[
   ...(notice.kind!=='removed'&&canQuote(noticeZone)?[{label:tr('Citar','Citar'),icon:quoteIcon,name:tr('Copiar cita deste subliñado','Copiar cita de este subrayado'),onClick:()=>setQuote(notice.index)}]:[]),
   ...(notice.kind==='selected'?[{label:tr('Quitar','Quitar'),icon:trashIcon,name:tr('Quitar este subliñado','Quitar este subrayado'),onClick:()=>void remove(notice.index)}]:[]),
  ]}
  action={notice.kind==='selected'?undefined:tr('Desfacer','Deshacer')}
  onAction={()=>void undo(notice.prev)}
  onDismiss={()=>{setNotice(null);if(notice.kind==='selected')setSelected(null)}}/>,document.body)}
 {error&&!edit&&<p className="sr-only" role="alert">{error}</p>}
 {quote!==null&&items[quote]&&createPortal(<Quote paper={paper} previous={lastQuote.current[quote]} page={page} zone={items[quote]} read={read} close={()=>{lastQuote.current[quote]=draftKey(page,items[quote]);setQuote(null)}} crop={()=>{const z=items[quote];lastQuote.current[quote]=draftKey(page,z);setQuote(null);onEdit(false);crop(z)}}/>,document.body)}
 </>
}
