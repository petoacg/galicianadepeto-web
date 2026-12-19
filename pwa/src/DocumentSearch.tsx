import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {MaterialIcon,useBackDismiss} from './components'
import {tr} from './i18n'
import {hintedPages} from './pageHints'
import {countInText} from './pageData'

type Leaf={position:number;imageId?:string}
type Props={path:string;pages:Leaf[];current:number;initial:string;open:boolean;noText:boolean;labelOf:(n:number)=>string|undefined;choose:(n:number,q:string)=>void}
type Result=number|null|'failed'
const fresh=(query:string)=>({query,results:new Map<number,Result>()})

export function SearchBack({close}:{close:()=>void}){
 useBackDismiss(close)
 return null
}

// Keep this mounted across turns. A catalogue hit is immediately usable even
// when the corresponding OCR is missing. Only an explicit submit requests OCR.
export function DocumentSearch({path,pages,current,initial,open,noText,labelOf,choose}:Props){
 const [draft,edit]=useState<string>()
 const input=useRef<HTMLInputElement>(null),strip=useRef<HTMLDivElement>(null)
 const text=draft??initial,q=text.trim()
 const [scan,setScan]=useState(()=>fresh(''))
 const [running,run]=useState(false)
 const [,refresh]=useState(0)
 const results=scan.query===q?scan.results:undefined
 const known=useMemo(()=>hintedPages(path,q,pages),[path,q,pages])
 const scroll=useRef(0)
 useLayoutEffect(()=>{
  if(!open)return
  const el=strip.current
  if(!el)return
  el.scrollLeft=scroll.current
  const here=el.querySelector<HTMLElement>('[aria-current]')
  if(here&&!scroll.current)el.scrollLeft=here.offsetLeft-(el.clientWidth-here.offsetWidth)/2
  return ()=>{scroll.current=el.scrollLeft}
 },[open,q,known.length])
 useEffect(()=>{
  if(!open||!running||!results||noText){run(false);return}
  const controller=new AbortController(),{signal}=controller
  const work=pages.filter(p=>!results.has(p.position)||results.get(p.position)==='failed')
    .sort((a,b)=>Math.abs(a.position-current)-Math.abs(b.position-current))
  let next=0,timer:number|undefined
  const worker=async()=>{
   while(!signal.aborted&&next<work.length){
    const {position,imageId}=work[next++]
    let value:Result
    try{value=await countInText(path,position,imageId,q,signal)}catch{value='failed'}
    if(signal.aborted)return
    results.set(position,value)
    if(!timer)timer=window.setTimeout(()=>{timer=undefined;refresh(n=>n+1)},300)
   }
  }
  void Promise.all([worker(),worker()]).then(()=>{if(!signal.aborted)run(false)})
  return ()=>{controller.abort();clearTimeout(timer)}
 },[running,open,path,pages,current,results,noText,q])
 if(!open)return null
 const found=new Set(known)
 let failed=0,missing=0
 results?.forEach((value,k)=>{
  if(value==='failed')failed++
  else if(value===null)missing++
  else if(value>0)found.add(k)
 })
 const checked=(results?.size??0)-failed
 const done=checked===pages.length&&!!results
 const label=tr('Buscar no documento','Buscar en el documento')
 function change(value:string){run(false);edit(value);scroll.current=0}
 return <div className="viewer-search doc-search" role="search" aria-label={label}>
  <div className="doc-heading"><strong>{label}</strong>{!!pages.length&&<span>{pages.length} {pages.length===1?tr('páxina','página'):tr('páxinas','páginas')}</span>}</div>
  <form className="viewer-query-form" onSubmit={e=>{
   e.preventDefault()
   if(running){run(false);return}
   if(!q||!pages.length||noText||done)return
   input.current?.blur()
   if(!results){
    const next=fresh(q)
    // An exact hit already answers the question for this image.
    const indexed=new Set(pages.map(p=>p.position))
    for(const n of known)if(indexed.has(n))next.results.set(n,1)
    setScan(next)
   }
   run(true)
  }}>
   <div className="viewer-query-field">
    <input autoFocus ref={input} className="field" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label={label} placeholder={label} value={text} onChange={e=>change(e.target.value)}/>
    {text&&<button type="button" className="icon-button" aria-label={tr('Borrar consulta do documento','Borrar consulta del documento')} onClick={()=>{change('');input.current?.focus()}}><MaterialIcon name="close"/></button>}
   </div>
   <button className="button tonal" type="submit" disabled={!q||!pages.length||noText||done}>{running?'Pausar':!results?'Buscar':failed&&checked+failed===pages.length?'Reintentar':done?'Buscar':'Continuar'}</button>
  </form>
  <div className="doc-results">
  <div ref={strip} className="doc-pages" role="group" aria-label={tr('Páxinas con coincidencias','Páginas con coincidencias')}>
   {!!found.size&&<span className="doc-pages-label" aria-hidden="true">{tr('Páxinas:','Páginas:')}</span>}
   {[...found].sort((a,b)=>a-b).map(n=>{
    const folio=labelOf(n)
    const name=folio&&folio!==String(n)?tr(`Páxina ${folio} (imaxe ${n})`,`Página ${folio} (imagen ${n})`):tr(`Páxina ${n}`,`Página ${n}`)
    return <button key={n} className="match-page-chip" aria-current={n===current?'page':undefined} aria-label={name} disabled={!pages.length} onClick={()=>choose(n,q)}>{folio??n}</button>
   })}
  </div>
  <div role="status">{noText?tr('Documento sen texto recoñecido','Documento sin texto reconocido'):results?
   <>{checked} de {pages.length} revisadas{!!missing&&tr(` · ${missing} sen texto`,` · ${missing} sin texto`)}{!!failed&&tr(` · ${failed} sen revisar`,` · ${failed} sin revisar`)}{done&&!found.size&&tr(' · Sen coincidencias no texto dispoñible',' · Sin coincidencias en el texto disponible')}</>:
   !!known.length&&'Resultados previos'}</div>
  </div>
 </div>
}
