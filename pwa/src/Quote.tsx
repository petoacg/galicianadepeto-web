import {useEffect,useState} from 'react'
import {api} from './api'
import {reference} from './citation'
import {BottomSheet} from './FolderSheet'
import {tr} from './i18n'
import type {Hit,Passage} from './types'

export function inside(z:Passage,x:number,y:number){
 return x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h
}
async function extract(h:Hit,z:Passage,signal:AbortSignal){
 const args=new URLSearchParams({path:h.path,position:String(h.position),imageId:h.imageId||'0',part:'transcription'})
 const {xml}=await api<{xml:string}>('page?'+args,undefined,signal)
 const page=new DOMParser().parseFromString(xml,'application/xml').getElementsByTagNameNS('*','Page')[0]
 if(!page)return ''
 const num=(e:Element,k:string)=>Number(e.getAttribute(k)??NaN)
 const w=num(page,'WIDTH'),height=num(page,'HEIGHT')
 if(!(w>0&&height>0))return ''
 const rows=new Map<Element,string[]>()
 for(const word of page.getElementsByTagNameNS('*','String')){
  const x=num(word,'HPOS'),y=num(word,'VPOS'),a=num(word,'WIDTH'),b=num(word,'HEIGHT')
  const text=word.getAttribute('CONTENT')
  if(!text||!(a>0&&b>0)||!inside(z,(x+a/2)/w,(y+b/2)/height))continue
  const row=word.parentElement!
  if(!rows.has(row))rows.set(row,[])
  rows.get(row)!.push(text)
 }
 return [...rows.values()].map(words=>words.join(' ')).join('\n')
}
export function Quote({page,zone,read,close,crop}:{page:Hit;zone:Passage;read?:(z:Passage)=>Promise<string>;close:()=>void;crop:()=>void}){
 const [value,setValue]=useState<string>(),[status,say]=useState(''),[available,setAvailable]=useState(false)
 useEffect(()=>{
  const controller=new AbortController()
  const finish=(s:string)=>{if(!controller.signal.aborted){setValue(s.trim());setAvailable(!!s.trim())}}
  void (read?read(zone):extract(page,zone,controller.signal)).then(finish,()=>finish(''))
  return ()=>controller.abort()
 },[])
 const citation='«'+value?.trim()+'»\n\n'+reference(page)
 async function copy(){
  try{await navigator.clipboard.writeText(citation);say('Cita copiada')}
  catch{say(tr('Selecciona a cita para copiala','Selecciona la cita para copiarla'))}
 }
 return <BottomSheet label="Copiar cita" onClose={close}>{dismiss=><div className="research-quote">
  <h2>{tr('Revisar cita','Revisar cita')}</h2>
  {value===undefined?<p role="status">{tr('Lendo o fragmento…','Leyendo el fragmento…')}</p>:available?<>
  <label>{tr('Comproba o texto co orixinal antes de copialo.','Comprueba el texto con el original antes de copiarlo.')}
  <textarea className="field" rows={5} value={value} onChange={e=>{setValue(e.target.value);say('')}}/></label>
  <p>{reference(page)}</p>
  <button className="text-button" disabled={!value.trim()} onClick={copy}>Copiar cita</button>
  {status&&<div role="status">{status}{status!=='Cita copiada'&&<textarea readOnly value={citation} onFocus={e=>e.target.select()}/>}</div>}
  </>:<p>{tr('Non se puido localizar texto nesta zona.','No se pudo localizar texto en esta zona.')}</p>}
  <button className="text-button" onClick={crop}>Recortar fragmento</button>
  <button className="text-button" onClick={dismiss}>{tr('Volver ao subliñador','Volver al subrayador')}</button>
 </div>}</BottomSheet>
}
