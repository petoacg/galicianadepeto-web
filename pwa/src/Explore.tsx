import {tr,dateText} from './i18n';
import {Suspense,lazy,useEffect,useRef,useState} from 'react';
import type {Route} from './types';
import {api,localized,thumb} from './api';
import {MaterialIcon,TabRootBar,Thumbnail} from './components';
import {loadPage} from './pageImages';
import {useOnline} from './network';
import bundled from './hoxe-mes.json';
import range from './hemeroteca-rango.json';

/**
 * Explorar as a shelf (frontend-design, 6 dec 2026): the archive's own material is the decoration.
 * A day picked at random from the bundled month shows its paper's masthead; Hemeroteca says what it
 * holds; Coleccións shows its real sections; the catalogue indexes are three doors.
 */
interface Issue {path:string;label:string;day:string;paper:string;imageId:string|null;year:number}
interface Section {title:string;imageId:string;code:string;children?:Section[]}

/** Overdrive B: the timeline and its year table come in their own small file, after Explorar has drawn. */
const Timeline=lazy(()=>import('./Timeline').then(m=>({default:m.Timeline})));
const today=new Date().toISOString().slice(0,10);
/** Every issue of the bundled month that has a cover, except today's (Inicio already shows today). */
const pool:Issue[]=Object.entries((bundled as {days:Record<string,Issue[]>}).days).filter(([asked])=>asked!==today).flatMap(([,list])=>list).filter(i=>i.imageId);
const pick=(not?:Issue)=>{const from=pool.filter(i=>i!==not);return from[Math.floor(Math.random()*from.length)]};
/** The day stays until midnight or «Outro día» (optimize, 6 dec 2026): coming back to Explorar asks for nothing,
 * and reopening the app finds the plate in the browser's cache. A plate is ~2.3 MB; the strip shows only its top. */
const KEPT='gdpeto-explorar-dia';
const kept=():Issue|undefined=>{try{const [on,path]=(localStorage.getItem(KEPT)||'').split('|');return on===today?pool.find(i=>i.path===path):undefined}catch{return undefined}};
const keep=(i:Issue)=>{try{localStorage.setItem(KEPT,today+'|'+i.path)}catch{/* only the memory is lost */}};
/** On a fast connection that does not save data, the next «Outro día» is fetched once the current one is seen. */
/** The day read ahead, kept across visits to Explorar so leaving and coming back does not waste it. */
let ahead:Issue|undefined;
const roomy=()=>{const c=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;return !!c&&!c.saveData&&c.effectiveType==='4g'};
const numberOf=(label:string)=>/N[uú]m(?:ero|\.)\s*([0-9][^·]*)/i.exec(label)?.[1]?.trim();
/** 390.899: the dot every 3 digits, as Galician and Spanish write it (no locale needed). */
const fmt=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');

function OneDay({navigate}:{navigate:(r:Route)=>void}){
 const [issue,setIssue]=useState<Issue|undefined>(()=>{const i=kept()??pick();if(i)keep(i);return i});
 const [src,setSrc]=useState<string>(),[loaded,setLoaded]=useState(false),[dateFallback,setDateFallback]=useState(false),failures=useRef(0),field=useRef<HTMLInputElement>(null);
 const online=useOnline();
 // The same plate the viewer reads (direct, or through the gateway), so opening that number finds it ready.
 // A cover that does not come gives way to another day, twice at most: offline it does not keep asking.
 useEffect(()=>{if(!issue?.imageId)return;let live=true;setSrc(undefined);setLoaded(false);void loadPage(issue.path,1,issue.imageId).then(p=>{if(live)setSrc(p.url)}).catch(()=>{if(live&&++failures.current<=2)change(pick(issue))});return()=>{live=false}},[issue]);
 // Read ahead one day, after this one is on screen and the browser is idle; a failure only loses the head start.
 useEffect(()=>{if(!loaded||!roomy())return;const n=ahead&&ahead!==issue?ahead:(ahead=pick(issue));const idle=window.requestIdleCallback??((f:()=>void)=>setTimeout(f,1500));const id=idle(()=>{if(n?.imageId)void loadPage(n.path,1,n.imageId).catch(()=>{})});return()=>{(window.cancelIdleCallback??clearTimeout)(id as number)}},[loaded,issue]);
 const change=(i:Issue|undefined)=>{if(i)keep(i);setIssue(i)};
 const another=()=>{const n=ahead&&ahead!==issue?ahead:pick(issue);ahead=undefined;change(n)};
 // Where the picker cannot open, Tal día has a visible date field: never focus the hidden one.
 const choose=()=>{if(!field.current?.showPicker){setDateFallback(true);return}try{field.current.showPicker()}catch{setDateFallback(true)}};
 const go=(date:string)=>{if(date>=range.from&&date<=range.to)navigate({screen:'day',date})};
 if(!issue)return null;
 const when=dateText(new Date(issue.day+'T12:00:00Z'),{year:true,utc:true}),num=numberOf(issue.label);
 return <section className="explore-day" aria-labelledby="explore-day-title">
  <button type="button" className={'explore-masthead'+(loaded?' loaded':'')+(loaded?'':' waiting')} disabled={!online} onClick={()=>go(issue.day)} aria-label={tr(`Ver o que saíu o ${when}`,`Ver lo que salió el ${when}`)}>
   {src&&<img src={src} alt="" draggable={false} decoding="async" onLoad={()=>setLoaded(true)}/>}
  </button>
  <div className="explore-day-head"><h2 id="explore-day-title" className="explore-day-date">{when}</h2><button type="button" className="icon-button" onClick={choose} aria-label={tr('Escoller outra data','Elegir otra fecha')} title={tr('Escoller outra data','Elegir otra fecha')}><MaterialIcon name="calendar_month"/></button><input ref={field} className={dateFallback?"explore-day-field visible":"explore-day-field"} type="date" min={range.from} max={range.to} tabIndex={dateFallback?0:-1} aria-label={tr("Escoller outra data","Elegir otra fecha")} aria-hidden={dateFallback?undefined:true} onChange={e=>{if(e.target.value){go(e.target.value);setDateFallback(false)}}}/>{dateFallback&&<button type="button" className="text-button" onClick={()=>setDateFallback(false)}>{tr("Cancelar","Cancelar")}</button>}</div>
  <p className="explore-day-paper">{num?tr(`${issue.paper}, número ${num}`,`${issue.paper}, número ${num}`):issue.paper}</p>
  <p className="explore-day-note">{/* 13 dec F16: the block said a date without saying why that one. 17 dec (critique F13): offline, why the day cannot open. */online?tr('Un número ao chou da Hemeroteca.','Un número al azar de la Hemeroteca.'):tr('Sen conexión: este día ábrese cando volva a rede.','Sin conexión: este día se abre cuando vuelva la red.')}</p>
  <div className="explore-day-actions">
   <button type="button" className="m3-filled-button inline" disabled={!online} onClick={()=>go(issue.day)}>{tr('Ver ese día','Ver ese día')}</button>
   <button type="button" className="text-button" onClick={another}><MaterialIcon name="refresh" size={20}/>{tr('Outro día','Otro día')}</button>
  </div>
 </section>;
}


/** A part's row: the heading holds the button, whose ::after covers the row; the line under it describes it. */
function PartHead({id,title,note,onOpen}:{id:string;title:string;note:string;onOpen:()=>void}){
 return <div className="explore-part-head"><span><h2 id={id}><button type="button" className="explore-part-link" onClick={onOpen} aria-describedby={id+'-note'}>{title}</button></h2><small id={id+'-note'}>{note}</small></span><MaterialIcon name="chevron_right"/></div>;
}

function Collections({navigate}:{navigate:(r:Route)=>void}){
 const [sections,setSections]=useState<Section[]|null>(null);
 useEffect(()=>{const abort=new AbortController();void api<Section[]|{sections:Section[]}>('collections/sections',undefined,abort.signal).then(d=>setSections(Array.isArray(d)?d:d?.sections??[])).catch(()=>{if(!abort.signal.aborted)setSections([])});return()=>abort.abort()},[]);
 const open=(s:Section)=>navigate(s.children?.length?{screen:'collections',parentCode:s.code,title:localized(s.title)}:{screen:'collections',code:s.code,title:localized(s.title)});
 return <section className="explore-part" aria-labelledby="explore-collections">
  <PartHead id="explore-collections" title={tr('Coleccións','Colecciones')} note={tr('Libros, mapas, fotos, gravacións e música.','Libros, mapas, fotos, grabaciones y música.')} onOpen={()=>navigate({screen:'collections'})}/>
  {sections!==null&&!sections.length?null:<ul className="explore-shelf" role="list">{(sections??Array.from({length:4},()=>null)).map((s,i)=>s?<li key={s.code}><button type="button" className="explore-shelf-item" onClick={()=>open(s)} aria-label={localized(s.title)}><Thumbnail src={thumb({imageId:s.imageId})}/><span>{localized(s.title)}</span></button></li>:<li key={i} aria-hidden="true"><span className="explore-shelf-item waiting"><span className="thumb"/></span></li>)}</ul>}
 </section>;
}

export function Explore({navigate}:{navigate:(r:Route)=>void}){
 return <><TabRootBar title={tr('Explorar','Explorar')}/><div className="content explore explore-shelf-page">
  <OneDay navigate={navigate}/>
  <section className="explore-part" aria-labelledby="explore-hemeroteca">
   <PartHead id="explore-hemeroteca" title={tr('Hemeroteca','Hemeroteca')} onOpen={()=>navigate({screen:'hemeroteca'})} note={tr(`${fmt(range.publications)} xornais e revistas, ${fmt(range.issues)} números, de ${range.from.slice(0,4)} a ${range.to.slice(0,4)}.`,`${fmt(range.publications)} periódicos y revistas, ${fmt(range.issues)} números, de ${range.from.slice(0,4)} a ${range.to.slice(0,4)}.`)}/>
  <Suspense fallback={<div className="timeline timeline-wait" aria-hidden="true"/>}><Timeline navigate={navigate}/></Suspense>
  </section>
  <Collections navigate={navigate}/>
  <section className="explore-part" aria-labelledby="explore-indices">
   <PartHead id="explore-indices" title={tr('Índices do catálogo','Índices del catálogo')} note={tr('As obras polo que tratan, quen as fixo e onde.','Las obras por lo que tratan, quién las hizo y dónde.')} onOpen={()=>navigate({screen:'data'})}/>
   <div className="explore-doors">{([['materias',tr('Materias','Materias')],['personas',tr('Persoas','Personas')],['lugares',tr('Lugares','Lugares')]] as const).map(([category,label])=><button type="button" key={category} className="select-chip" onClick={()=>navigate({screen:'data',mode:'indices',category})}>{label}</button>)}</div>
  </section>
 </div></>;
}
