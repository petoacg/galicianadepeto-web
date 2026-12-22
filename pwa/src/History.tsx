import {searchKey as criteria} from './searchIdentity';
import {pageName,printedLabel,knownLabel} from './works';
import {tr,dateText} from './i18n';
import {useEffect,useRef,useState} from 'react';
import {MaterialIcon,PageTitle,Thumbnail,useStepState} from './components';
import {Glide} from './Moves';
import {AlertDialog,NoticeSnackbar,type Notice} from './Dialogs';
import type {Hit,SearchPreset} from './types';
import {thumb} from './api';
import {publicationIdentity} from './publication';
import {store,storageCause,type ArchiveSnapshot,type SavedSearch} from './storage';
import {cache} from './archiveCache';
import {savedPlace} from './place';
import {historyOn,readingHistory,clearReadingHistory,removeVisit,type ReadingVisit} from './readingHistory';

/**
 * Historial (29 nov): one place for what you did, newest first and grouped by day: the
 * searches you ran (always kept, the last 40, they travel in the backup) and, when it is on in
 * Axustes, the works you opened. Saved searches head the list as «Gardadas» (6 dec: they left Gardados, which keeps documents).
 */
type Entry={kind:'search';at:number;search:SavedSearch}|{kind:'reading';at:number;visit:ReadingVisit};
type Filter='all'|'searches'|'readings';
const searchSubject=(s:SearchPreset)=>s.query||s.title||s.author||s.place;
const label=(s:SearchPreset)=>searchSubject(s)||(s.yearFrom||s.yearTo?tr(`Busca de ${s.yearFrom||'…'} a ${s.yearTo||'…'}`,`Búsqueda de ${s.yearFrom||'…'} a ${s.yearTo||'…'}`):tr('Consulta sen palabras','Consulta sin palabras'));
const HISTORY_BATCH=50;
const placeOf=(e:Entry)=>e.kind==='search'?`s${e.search.id}|${e.at}`:`r${e.visit.path}|${e.at}`;
const summary=(s:SearchPreset)=>[
 searchSubject(s)&&(s.yearFrom||s.yearTo)&&`${s.yearFrom||'…'}–${s.yearTo||'…'}`,
 s.fullText===false?'Catálogo':'Texto completo',
 s.advanced&&s.title&&`${'Título'}: ${s.title}`,s.advanced&&s.author&&`${'Autor'}: ${s.author}`,s.place&&`${'Lugar'}: ${s.place}`,s.section&&`${'Tema'}: ${s.section}`].filter(Boolean).join('\u00a0· ');
const clock=(at:number)=>{const d=new Date(at);return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
function dayOf(at:number){
 const d=new Date(at),start=(x:Date)=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),today=start(new Date()),day=start(d);
 return day===today?tr('Hoxe','Hoy'):day===today-864e5?tr('Onte','Ayer'):dateText(d,{short:true});
}

function History({onBack,onOpen,onSearch,onSettings}:{onBack:()=>void;onOpen:(hit:Hit)=>void;onSearch:(preset:SearchPreset)=>void;onSettings:()=>void}){
 // 15 dec (layout-shift test): the readings (localStorage) drew first and the searches (IndexedDB) arrived a moment later above them,
 // pushing the whole list 109 px down. Both are drawn together, from the last snapshot in memory when there is one.
 const [data,setData]=useState<ArchiveSnapshot|null>(()=>cache.snapshot),[read,setRead]=useState(()=>!!cache.snapshot),[visits,setVisits]=useState(readingHistory),[ask,setAsk]=useState(false),[editing,setEditing]=useState(false),[notice,setNotice]=useState<Notice|null>(null);
 const [filter,setFilter]=useStepState<Filter>('historyFilter','all');
 useEffect(()=>{const load=()=>void store.snapshot().then(v=>{cache.snapshot=v;setData(v);setRead(true)}).catch(()=>{setData(null);setRead(true);setNotice({text:tr('Non se puido ler o historial gardado no teléfono.','No se pudo leer el historial guardado en el teléfono.'),long:true})});load();return store.subscribe(load)},[]);
 const recent=data?.recent??[],saved=new Set((data?.searches??[]).map(criteria));
 // 15 dec (worst-case test): 500 readings were painted at once (86,000 px at 320). Like «Todo o gardado», 50 at first and 50 more as the end comes near; no button.
 const [shown,setShown]=useState(HISTORY_BATCH),more=useRef<HTMLDivElement>(null);
 useEffect(()=>setShown(HISTORY_BATCH),[filter]);
 const entries:Entry[]=!read?[]:[...(filter!=='readings'?recent.map(search=>({kind:'search' as const,at:search.createdAt??0,search})):[]),...(filter!=='searches'?visits.map(visit=>({kind:'reading' as const,at:visit.at,visit})):[])].sort((a,b)=>b.at-a.at);
 // Opened again, a work goes up to the first place: its key carries the time, so the rows around it keep the place.
 const [kept]=useState(()=>new Set(savedPlace().map(([key])=>key))),limit=Math.max(shown,entries.reduce((last,e,i)=>kept.has(placeOf(e))?i:last,-1)+1+HISTORY_BATCH);
 const days=entries.slice(0,limit).reduce((m,e)=>{const k=dayOf(e.at);(m.get(k)??m.set(k,[]).get(k)!).push(e);return m},new Map<string,Entry[]>());
 useEffect(()=>{const node=more.current;if(!node||typeof IntersectionObserver==='undefined')return;const watcher=new IntersectionObserver(list=>{if(list.some(e=>e.isIntersecting))setShown(limit+HISTORY_BATCH)},{rootMargin:'1200px 0px'});watcher.observe(node);return()=>watcher.disconnect()},[limit,entries.length]);
 const any=read&&recent.length+visits.length>0;
 // F19 (12 dec): with the reading log off and nothing read, there is no «Lecturas» to filter, and the offer to switch it on lives only in the empty view.
 const readingsChip=historyOn()||visits.length>0;
 useEffect(()=>{if(!readingsChip&&filter==='readings')setFilter('all')},[readingsChip,filter]);
 // 22 dec: one row can go without the whole Historial going. «Editar» changes the button each row already has, so no row grows a second one nor moves.
 const removeRow=(e:Entry)=>{
  if(e.kind==='reading'){const undo=removeVisit(e.visit.path);setVisits(readingHistory());setNotice({text:tr('Obra quitada do historial.','Obra quitada del historial.'),long:true,undo:()=>{undo();setVisits(readingHistory())}});return}
  const at=recent.indexOf(e.search);void store.removeSearch(e.search.id,true).then(()=>setNotice({text:tr('Busca quitada do historial.','Búsqueda quitada del historial.'),long:true,undo:()=>void store.restoreSearch(e.search,at,true)}),()=>setNotice({text:tr('Non se puido quitar a busca.','No se pudo quitar la búsqueda.'),long:true}));
 };
 const removeButton=(e:Entry,name:string)=><button type="button" className="icon-button" aria-label={tr(`Quitar do historial: ${name}`,`Quitar del historial: ${name}`)} onClick={()=>removeRow(e)}><MaterialIcon name="delete_outline"/></button>;
 useEffect(()=>{if(!any)setEditing(false)},[any]);
 return <><PageTitle title={'Historial'} onBack={onBack}>{any&&<button type="button" className="text-button" onClick={()=>setEditing(!editing)}>{editing&&<MaterialIcon name="check" size={18}/>}{editing?tr('Feito','Hecho'):'Editar'}</button>}</PageTitle><div className="content history-screen">
  {/* F16 (0.6.70): with only Todo and Buscas there is nothing to choose */}{readingsChip&&<div className="history-filters" role="group" aria-label={tr('Que mostrar','Qué mostrar')}>{([['all','Todo'],['searches',tr('Buscas','Búsquedas')],['readings','Lecturas']] as const).filter(([code])=>code!=='readings'||readingsChip).map(([code,name])=><button key={code} type="button" className={'select-chip'+(filter===code?' selected':'')} aria-pressed={filter===code} onClick={()=>{setFilter(code);window.scrollTo(0,0)}}>{filter===code&&<MaterialIcon name="check" size={18}/>}{name}</button>)}</div>}
  {/* Empty: one block, as in Gardados (6 dec 2026). With the reading history off, it says so and leads to Axustes. */}
  {data&&!entries.length&&!(filter!=='readings'&&data.searches.length)&&(()=>{const off=!historyOn()&&filter!=='searches';return <div className="archive-first history-first"><MaterialIcon name="history" size={48}/>
   <h2>{filter==='searches'?tr('Aínda non buscaches nada','Todavía no has buscado nada'):filter==='readings'?tr('Aínda non abriches ningunha obra','Todavía no has abierto ninguna obra'):tr('O historial está baleiro','El historial está vacío')}</h2>
   <p>{filter==='searches'?tr('Aquí aparecerán as túas últimas 40 buscas.','Aquí aparecerán tus últimas 40 búsquedas.'):off?(filter==='readings'?tr('O historial de lectura está apagado: as obras que abres non se anotan.','El historial de lectura está apagado: las obras que abres no se anotan.'):tr('Aquí aparecerán as túas buscas. As obras que abres non se anotan: o historial de lectura está apagado.','Aquí aparecerán tus búsquedas. Las obras que abres no se anotan: el historial de lectura está apagado.')):filter==='readings'?tr('Aquí aparecerán as obras que abras.','Aquí aparecerán las obras que abras.'):tr('Aquí aparecerán as túas buscas e as obras que abras.','Aquí aparecerán tus búsquedas y las obras que abras.')}</p>
   {off&&<button type="button" className="m3-filled-button inline" onClick={onSettings}>{tr('Acendelo en Axustes','Activarlo en Ajustes')}</button>}</div>})()}
  <Glide order={[...(data?.searches??[]).map(s=>`g${s.id}`),...entries.slice(0,limit).map(placeOf)].join(' ')} scope={filter} rows=".history-row,.history-day>h2,.history-clear">{filter!=='readings'&&!!data?.searches.length&&<section className="history-day history-kept"><h2>{tr('Gardadas','Guardadas')}</h2><ol className="history-list">{data.searches.map(s=><li key={'g'+s.id} data-glide={'g'+s.id} className="history-row"><button type="button" className="history-open" onClick={()=>onSearch(s)}><span className="history-icon"><MaterialIcon name="bookmarks"/></span><span className="history-text"><strong title={[label(s),summary(s)].filter(Boolean).join(' · ')}>{label(s)}</strong>{summary(s)&&<small>{summary(s)}</small>}</span></button><button type="button" className="icon-button" aria-label={tr(`Quitar a busca gardada ${label(s)} · ${summary(s)}`,`Quitar la búsqueda guardada ${label(s)} · ${summary(s)}`)} onClick={()=>void store.removeSearch(s.id,false).then(()=>{const at=data.searches.indexOf(s);setNotice({text:tr('Busca gardada quitada.','Búsqueda guardada quitada.'),long:true,undo:()=>void store.restoreSearch(s,at)})},()=>setNotice({text:tr('Non se puido quitar a busca.','No se pudo quitar la búsqueda.'),long:true}))}><MaterialIcon name="delete_outline"/></button></li>)}</ol></section>}
  {[...days].map(([day,list])=><section key={day} className="history-day"><h2>{day}</h2><ol className="history-list">{list.map(e=>e.kind==='search'?
   <li key={'s'+e.search.id} data-place={placeOf(e)} className="history-row"><button type="button" className="history-open" onClick={()=>onSearch(e.search)}><span className="history-icon"><MaterialIcon name="search"/></span><span className="history-text"><strong>{label(e.search)}</strong><small>{[summary(e.search),clock(e.at)].filter(Boolean).join('\u00a0· ')}</small></span></button>
    {editing?removeButton(e,label(e.search)):saved.has(criteria(e.search))?<span className="history-saved" aria-label={tr('Busca gardada','Búsqueda guardada')}><MaterialIcon name="bookmarks" size={24}/></span>:<button type="button" className="icon-button" aria-label={tr(`Gardar a busca ${label(e.search)} · ${summary(e.search)}`,`Guardar la búsqueda ${label(e.search)} · ${summary(e.search)}`)} onClick={()=>void store.saveSearch(e.search).then(()=>setNotice({text:tr('Busca gardada: está arriba, en Gardadas.','Búsqueda guardada: está arriba, en Guardadas.'),long:false}),()=>setNotice({text:tr('Non se puido gardar a busca.','No se pudo guardar la búsqueda.')+' '+storageCause(),long:true}))}><MaterialIcon name="bookmark_add"/></button>}</li>
   :(()=>{const v=e.visit,id=publicationIdentity(v.title,v.parentTitle);return <li key={'r'+v.path} data-place={placeOf(e)} data-cover={`lido:${v.path}`} className="history-row"><button type="button" className="history-open" onClick={()=>onOpen({path:v.path,position:v.position,pdfPage:v.pdfPage,label:v.label,imageId:v.imageId,title:v.title,parentTitle:v.parentTitle,snippets:[]})}><Thumbnail src={thumb({imageId:v.imageId})}/><span className="history-text"><strong>{id.shortTitle||v.title}</strong><small>{[id.dateLabel,v.pdfPage||printedLabel(v.label)||knownLabel(v.path,v.position)?pageName(v):tr(`Imaxe ${v.position}`,`Imagen ${v.position}`),clock(e.at)].filter(Boolean).join('\u00a0· ')}</small></span></button>{editing&&removeButton(e,id.shortTitle||v.title)}</li>})())}</ol></section>)}
  {entries.length>limit&&<div ref={more} className="archive-more" aria-hidden="true"/>}
  {any&&<button type="button" className="text-button history-clear" onClick={()=>setAsk(true)}>{tr('Borrar o historial','Borrar el historial')}</button>}</Glide>
  {ask&&<AlertDialog title={tr('Borrar o historial?','¿Borrar el historial?')} text={tr('Quítanse as buscas recentes e as obras abertas. As buscas gardadas, os gardados e as notas non se tocan.','Se quitan las búsquedas recientes y las obras abiertas. Las búsquedas guardadas, los guardados y las notas no se tocan.')} confirm={'Borrar'} onConfirm={()=>{setAsk(false);clearReadingHistory();setVisits([]);void store.clearRecent().catch(()=>setNotice({text:tr('Non se puideron borrar as buscas recentes.','No se pudieron borrar las búsquedas recientes.'),long:true}))}} onCancel={()=>setAsk(false)}/>}
  <NoticeSnackbar notice={notice} onClose={()=>setNotice(null)}/>
 </div></>;
}
export default History;
