import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {api} from './api'
import {reference} from './citation'
import {BottomSheet} from './FolderSheet'
import {tr} from './i18n'
import {tryAgain} from './network'
import type {Hit,Passage} from './types'

export type Reading={text:string;approximate?:boolean;missing?:boolean}
export type Reader=(z:Passage)=>Promise<Reading>
type Draft={value:string;approximate:boolean}
// Local to this tab. Never put transcriptions in bookmarks, URLs or backups.
const drafts=new Map<string,Draft>()
export const draftKey=(h:Hit,z:Passage)=>JSON.stringify([h.path,h.position,h.pdfPage,h.imageId,z.x,z.y,z.w,z.h])
function remember(key:string,draft:Draft){
 drafts.delete(key)
 drafts.set(key,draft)
 if(drafts.size>40)drafts.delete(drafts.keys().next().value!)
}

async function extract(h:Hit,z:Passage,signal:AbortSignal):Promise<Reading>{
 const args=new URLSearchParams({path:h.path,position:String(h.position),imageId:h.imageId||'0',part:'transcription'})
 const {xml}=await api<{xml:string}>('page?'+args,undefined,signal)
 const page=new DOMParser().parseFromString(xml,'application/xml').getElementsByTagNameNS('*','Page')[0]
 const missing={text:'',missing:true}
 if(!page)return missing
 const num=(e:Element,k:string)=>Number(e.getAttribute(k)??NaN)
 const w=num(page,'WIDTH'),height=num(page,'HEIGHT')
 if(!(w>0&&height>0))return missing
 const rows=new Map<Element,string[]>()
 let positioned=false
 for(const word of page.getElementsByTagNameNS('*','String')){
  const x=num(word,'HPOS'),y=num(word,'VPOS'),a=num(word,'WIDTH'),b=num(word,'HEIGHT')
  const text=word.getAttribute('CONTENT')
  if(!text||!(a>0&&b>0&&x>=0&&y>=0))continue
  positioned=true
  const mx=(x+a/2)/w,my=(y+b/2)/height
  if(mx<z.x||mx>z.x+z.w||my<z.y||my>z.y+z.h)continue
  const row=word.parentElement!
  if(!rows.has(row))rows.set(row,[])
  rows.get(row)!.push(text)
 }
 return {text:[...rows.values()].map(words=>words.join(' ')).join('\n'),missing:!positioned}
}

function Original({paper,zone}:{paper:HTMLElement;zone:Passage}){
 const ref=useRef<HTMLCanvasElement>(null)
 const [large,zoom]=useState(false)
 useLayoutEffect(()=>{
  const src=paper.querySelector<HTMLCanvasElement|HTMLImageElement>('canvas,img.ready')
  const canvas=ref.current
  if(!src||!canvas)return
  const width=src instanceof HTMLImageElement?src.naturalWidth:src.width
  const height=src instanceof HTMLImageElement?src.naturalHeight:src.height
  const w=width*zone.w,h=height*zone.h,scale=Math.min(1,2048/Math.max(w,h))
  if(!(w>0&&h>0))return
  canvas.width=Math.max(1,Math.round(w*scale))
  canvas.height=Math.max(1,Math.round(h*scale))
  canvas.getContext('2d')?.drawImage(src,width*zone.x,height*zone.y,w,h,0,0,canvas.width,canvas.height)
 },[paper,zone])
 return <div className="quote-original">
  <button type="button" className="text-button" aria-expanded={large} onMouseDown={e=>e.preventDefault()} onClick={()=>zoom(!large)}>{large?tr('Reducir orixinal','Reducir original'):tr('Ampliar orixinal','Ampliar original')}</button>
  <div tabIndex={0} role="region" aria-label={tr('Fragmento orixinal','Fragmento original')}><canvas ref={ref} aria-hidden="true"/></div>
 </div>
}

export function Quote({page,zone,paper,previous,read,close,crop}:{page:Hit;zone:Passage;paper:HTMLElement;previous?:string;read?:Reader;close:()=>void;crop:()=>void}){
 const key=draftKey(page,zone)
 const [old,offer]=useState(previous&&previous!==key&&!drafts.has(key)?drafts.get(previous):undefined)
 const [result,setResult]=useState<Reading>(),[failed,fail]=useState(false),[attempt,retry]=useState(0)
 const [checked,confirm]=useState(false),[status,say]=useState(''),[manual,fallback]=useState('')
 const manualRef=useRef<HTMLTextAreaElement>(null)
 const [restored,restore]=useState(false)
 useEffect(()=>{
  const draft=drafts.get(key)
  if(draft){restore(true);setResult({text:draft.value,approximate:draft.approximate});return}
  const controller=new AbortController()
  fail(false);setResult(undefined)
  void (read?read(zone):extract(page,zone,controller.signal)).then(r=>{
   if(!controller.signal.aborted)setResult({...r,text:r.text.trim()})
  },()=>{if(!controller.signal.aborted)fail(true)})
  return ()=>controller.abort()
 },[attempt,key])
 useEffect(()=>{if(manual){manualRef.current?.focus();manualRef.current?.select()}},[manual])
 const value=result?.text??''
 function update(text:string,approximate=!!result?.approximate){
  remember(key,{value:text,approximate})
  setResult({text,approximate});say('');fallback('');offer(undefined);confirm(false)
 }
 async function copy(){
  const citation='«'+value.trim()+'»\n\n'+reference(page)
  try{await navigator.clipboard.writeText(citation);fallback('');say('Cita copiada')}
  catch{say(tr('Selecciona a cita para copiala','Selecciona la cita para copiarla'));fallback(citation)}
 }
 return <BottomSheet label="Copiar cita" onClose={close}>{dismiss=><div className="research-quote">
  <h2>{tr('Revisar cita','Revisar cita')}</h2>
  <Original paper={paper} zone={zone}/>
  {old&&<div>{tr('Cambiou a zona do borrador.','Ha cambiado la zona del borrador.')}
   <button className="text-button" onClick={()=>{update(old.value,true);retry(n=>n+1)}}>{tr('Recuperar borrador','Recuperar borrador')}</button>
   <button className="text-button" onClick={()=>{if(previous)drafts.delete(previous);offer(undefined)}}>Descartar</button></div>}
  {failed?<><p role="alert">{tr('Non se puido ler a páxina.','No se pudo leer la página.')} {tryAgain()}</p>
   <button className="text-button" onClick={()=>retry(n=>n+1)}>Reintentar</button></>
  :!result?<p role="status">{tr('Lendo o fragmento…','Leyendo el fragmento…')}</p>
  :value||drafts.has(key)?<>
   {restored&&<div role="status">{tr('Borrador recuperado','Borrador recuperado')} <button className="text-button" onClick={()=>{drafts.delete(key);restore(false);confirm(false);fallback('');say('');retry(n=>n+1)}}>Descartar</button></div>}
   <label>{tr('Comproba o texto co orixinal antes de copialo.','Comprueba el texto con el original antes de copiarlo.')}
   <textarea className="field" rows={3} value={value} onChange={e=>update(e.target.value)}/></label>
   {result.approximate&&<label className="quote-check"><input type="checkbox" checked={checked} onChange={e=>confirm(e.target.checked)}/>{tr('Selección aproximada. Revisei a cita co orixinal.','Selección aproximada. He revisado la cita con el original.')}</label>}
   <button className="text-button" disabled={!value.trim()||!!result.approximate&&!checked} onClick={copy}>Copiar cita</button>
   {status&&<div role="status">{status}</div>}
   {manual&&<textarea ref={manualRef} aria-label="Cita completa para copiar" readOnly value={manual} onFocus={e=>e.target.select()}/>}
  </>:<p role="status">{result.missing?tr('Esta páxina non ten texto con posición dispoñible.','Esta página no tiene texto con posición disponible.'):tr('Non se puido localizar texto nesta zona.','No se pudo localizar texto en esta zona.')}</p>}
  <button className="text-button" onClick={crop}>Recortar fragmento</button>
  <button className="text-button" onClick={dismiss}>{tr('Volver ao subliñador','Volver al subrayador')}</button>
  <p>{reference(page)}</p>
 </div>}</BottomSheet>
}
