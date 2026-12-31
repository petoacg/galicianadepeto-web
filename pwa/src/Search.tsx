import {publicationIdentity} from './publication';
import {workKind} from './covers';
import {holdBackground} from './network';
import {tr} from './i18n';
import {rememberPages} from './pageHints';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import type {Hit,SearchPreset} from './types';
import {api,emptyPreset,errorText,hitAliases,keyOf,thumb,type SearchHit,type SearchResult,type Group,type CatalogueRecord} from './api';
import {Chevron,Glide,Reveal} from './Moves';
import {EASE,motionDuration,stillMotion} from './motion';
import {PageTitle,Status,NearbyThumbnail,Mark,ShellIcon,MaterialIcon,ClearableField,SortMenu,sortItems,sortLabel,visitedPages,markVisited,ListSkeleton,actionsHintSeen,actionsHintDone,BackToTop,PickBar,useContentArrival} from './components';
import {store,hitKey} from './storage';
import {searchKey} from './searchIdentity';
import {savedPlace} from './place';
import {firstResults,keptSearch,previousView,keepView,searchGeneration} from './searches';
import {NoteEditor} from './NoteEditor';
import {FolderSheet,Snackbar,AlertDialog,useSnackbarBottom,savedIn,pageSavedText} from './FolderSheet';
import {readAhead,primeOpen} from './Viewer';
/** (14 dec): what was saved, filed and noted the last time, so coming back to Resultados never shows a saved page
 * as «Gardar» for a moment (a quick tap then took it out of Gardados). The store refreshes it right after. */
let lastMarks:{saved:Set<string>;filed:Set<string>;noted:Set<string>}={saved:new Set(),filed:new Set(),noted:new Set()};
import {cachedWork,knownPosition,pageName,workForSearch} from './works';

function merge(hits:SearchHit[]):SearchHit[]{const result:SearchHit[]=[],aliases=new Map<string,number>();for(const hit of hits){const previous=hitAliases(hit).map(key=>aliases.get(key)).find(index=>index!==undefined),index=previous??result.length,old=result[index];result[index]=old?{...hit,...old,position:old.position??hit.position,imageId:old.imageId||hit.imageId,snippets:[...new Set([...old.snippets,...hit.snippets])]}:hit;for(const key of [...hitAliases(hit),...hitAliases(result[index])])aliases.set(key,index)}return result}
const resolved=(hit:SearchHit):hit is Hit=>hit.position!==null;
const moreRecords=(old:SearchResult|undefined,next:SearchResult)=>[...new Map([...(old?.records??[]),...(next.records??[])].map(r=>[r.recordUrl,r])).values()];
// The first-use explanation has its own space before the first result, so it remains reachable and never covers a document.
function ActionsTip({onDone}:{onDone:()=>void}){
 return <div className="actions-tip" role="note"><p><span className="tip-long">{tr('A vieira garda a páxina; «Nota» abre a súa Nota de referencia.','La vieira guarda la página; «Nota» abre su Nota de referencia.')}</span><span className="tip-short">{tr('Nota abre a ficha de referencia.','Nota abre la ficha de referencia.')}</span></p><button type="button" className="text-button" onClick={onDone}>Entendido</button></div>;
}
export default function Search({active=true,onShowFolder,onRecord,onGuide,preset,onBack,onOpen:openHit,onSubmit,initialForm=false,onHistory,onFilters,pickingStep=false,onPickingStep}:{active?:boolean;onShowFolder?:(folder:string)=>void;pickingStep?:boolean;onPickingStep?:(on:boolean)=>void;onHistory?:()=>void;initialForm?:boolean;preset:SearchPreset;onBack:()=>void;onOpen:(hit:Hit)=>void;onSubmit:(preset:SearchPreset,fromForm:boolean)=>void;onFilters?:()=>void;onGuide?:()=>void;onRecord?:(record:CatalogueRecord)=>void}){
const [allRecords,setAllRecords]=useState(false);
 const yearFromRef=useRef<HTMLInputElement>(null),yearToRef=useRef<HTMLInputElement>(null);
 // Opening a page also hands the viewer the other pages of that document that these exact
 // results already found, so it can list them without downloading the document.
 const returnKey=useRef<string>('');
 useLayoutEffect(()=>{
  if(!active||!returnKey.current)return;
  const key=returnKey.current;returnKey.current='';
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const row=document.querySelector(`.search-screen .snippets[data-hit-key="${CSS.escape(key)}"]`)?.closest('.hit');
  row?.animate?.([{backgroundColor:'color-mix(in srgb,var(--primary) 16%,transparent)',offset:0.25},{backgroundColor:'transparent'}],{duration:1100,easing:'ease-out'});
 },[active]);
 const onOpen=(h:SearchHit)=>void withPosition(h,hit=>{lastScroll.current=window.scrollY;leaving.current=true;markVisited(hit.path,hit.position);if(h.provisional&&h.imageId)markVisited(h.path,'image:'+h.imageId);rememberPages(hit.path,preset.query,[hit,...(data?.hits||[]).filter(resolved).filter(x=>x.path===hit.path)].map(x=>x.provisional?{...x,position:knownPosition(x.path,x.imageId)??x.position}:x));returnKey.current=keyOf(h);primeOpen(hit,preset.query);openHit(hit)});

 const criteria=searchKey(preset),previous=previousView(criteria),cached=previous?.view;
 const [viewBirth]=useState(()=>({generation:searchGeneration(),at:previous?.at??Date.now()}));
 const currentCriteria=useRef(criteria),mounted=useRef(true);currentCriteria.current=criteria;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 const [draft,setDraft]=useState(preset),[form,setForm]=useState(initialForm),[data,setData]=useState<SearchResult|undefined>(cached?.data),[sort,setSort]=useState(cached?.sort||'Relevancia'),[asc,setAsc]=useState(cached?.asc||false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[details,setDetails]=useState(false),[themesOpen,setThemesOpen]=useState(false),[variants,setVariants]=useState<SearchResult|undefined>(cached?.variants),[recovery,setRecovery]=useState<SearchResult|undefined>(cached?.recovery),[note,setNote]=useState<Hit>(),[saved,setSaved]=useState<Set<string>>(()=>lastMarks.saved),[message,setMessage]=useState(''),[publicationFilters,setPublicationFilters]=useState(!!(preset.title||preset.author||preset.place)),[periodFilters,setPeriodFilters]=useState(!!(preset.yearFrom||preset.yearTo)),[expanded,setExpanded]=useState<Set<string>>(new Set()),[organize,setOrganize]=useState<Hit>(),[filed,setFiled]=useState<Set<string>>(()=>lastMarks.filed),[noted,setNoted]=useState<Set<string>>(()=>lastMarks.noted);
 useContentArrival(!!data&&!form,'.kept-search:not(.away) .search-screen :is(.actions-tip,.work-heading,.hit,.record-results .catalogue-list-row,.result-empty)');
 const [clipped,setClipped]=useState<Set<string>>(new Set());
 // (6 dec): works where no page has recognised text go last, folded, so the ones with text lead.
 const [silentOpen,setSilentOpen]=useState(false);useEffect(()=>setSilentOpen(false),[preset.query]);
 const seen=visitedPages();
 const [hintSeen,setHintSeen]=useState(actionsHintSeen);
 // A viewer can teach the action while the results remain mounted behind it.
 const anchor=useRef<{node:Element;top:number}|null>(null);
 useLayoutEffect(()=>{
  if(!active)return;
  if(!hintSeen&&actionsHintSeen()){
   const tip=document.querySelector('.kept-search:not(.away) .actions-tip');
   const node=tip?.nextElementSibling;
   if(node&&tip&&history.state?.gdpetoScroll>tip.getBoundingClientRect().top+scrollY){
    anchor.current={node,top:node.getBoundingClientRect().top+scrollY};
   }
   setHintSeen(true);
  }else if(anchor.current){
   const {node,top}=anchor.current;
   anchor.current=null;
   if(node.isConnected)window.scrollBy(0,node.getBoundingClientRect().top+scrollY-top);
  }
 },[active,hintSeen]);
 const hintDone=()=>{actionsHintDone();setHintSeen(true)};
 const [variantLoading,setVariantLoading]=useState(false),[variantFailed,setVariantFailed]=useState(false),[recoveryLoading,setRecoveryLoading]=useState(false),[recoverySearched,setRecoverySearched]=useState(!!cached?.recovery);
 // The list position is followed while reading it, so returning from a page puts the user back on the same result.
 const lastScroll=useRef(cached?.scroll||0),leaving=useRef(false);useEffect(()=>{leaving.current=false;const track=()=>{if(!leaving.current)lastScroll.current=window.scrollY};addEventListener('scroll',track,{passive:true});return()=>removeEventListener('scroll',track)},[]);
 useEffect(()=>{setForm(initialForm)},[initialForm]);
 // Filters are always available, as in Android: the form has no switch.
 useEffect(()=>{if(!draft.advanced)setDraft(d=>({...d,advanced:true}))},[draft.advanced]);
 // Saving several results at once: a selection mode that Back ends first.
 const [picking,setPicking]=useState(false),[picked,setPicked]=useState<Map<string,Hit>>(()=>new Map()),[bulkNotice,setBulkNotice]=useState('');
 const togglePick=(hit:SearchHit)=>void withPosition(hit,page=>setPicked(old=>{const next=new Map(old),row=keyOf(hit);next.has(row)?next.delete(row):next.set(row,page);return next}),true);
 const endPicking=()=>{setPicking(false);setPicked(new Map())};
 const savingSelection=useRef(false);
 const [savingPicked,setSavingPicked]=useState(false);
 async function savePicked(){
  if(savingSelection.current||!picked.size)return;
  savingSelection.current=true;
  setSavingPicked(true);
  try{
   const added=await store.savePages(Array.from(picked.values(),hit=>({...hit,savedQuery:preset.query})));
   const already=picked.size-added;
   setBulkNotice((added===1?tr('1 páxina gardada en Gardados','1 página guardada en Guardados'):tr(`${added} páxinas gardadas en Gardados`,`${added} páginas guardadas en Guardados`))+(already>0?tr(` · ${already} xa estaban`,` · ${already} ya estaban`):''));
   endPicking()
  }catch(e){setError(errorText(e))}
  finally{savingSelection.current=false;setSavingPicked(false)}
 }
// The selection is a step of the history: Back from the browser ends it too.
 useEffect(()=>{if(!onPickingStep)return;if(picking&&!pickingStep)onPickingStep(true);else if(!picking&&pickingStep)onPickingStep(false)},[picking]);
 useEffect(()=>{if(!pickingStep&&picking){setPicking(false);setPicked(new Map())}},[pickingStep]);
 useEffect(()=>{if(!picking)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape')endPicking()};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[picking]);
 useEffect(()=>{const measure=()=>setClipped(old=>{const next=new Set(old);document.querySelectorAll<HTMLElement>('.search-screen .snippets[data-hit-key]').forEach(node=>{const key=node.dataset.hitKey!;if(expanded.has(key))return;next.delete(key);if([...node.querySelectorAll<HTMLElement>('.snippet')].some(s=>s.scrollHeight>s.clientHeight+1))next.add(key)});return [...next].sort().join('|')===[...old].sort().join('|')?old:next});/* Optimize (13 dec): the observer reports every row once when it starts watching, before that frame is painted; measuring here as well read the whole list twice for each index that arrived. */const observer=new ResizeObserver(measure);document.querySelectorAll('.search-screen .snippets[data-hit-key]').forEach(n=>observer.observe(n));return()=>observer.disconnect()},[data,variants,recovery,expanded]);
 const abort=useRef<AbortController|null>(null);
 const indexes=useRef(new Map<string,Promise<Map<string,number>>>());
 const indexFailed=useRef(new Set<string>()),attempted=useRef(new Set<string>()),warmed=useRef(new Set<string>()),queue=useRef<string[]>([]),pumping=useRef(false);
 // A work's index arriving changes the numbers rows show (read from the cache): this only asks for a new render.
 const [,setIndexed]=useState(0);
 function indexFor(path:string){
  let request=indexes.current.get(path);
  if(!request){
   request=workForSearch(path).then(work=>{
    if(!Array.isArray(work.pages))throw new Error('Índice de páginas no válido.');
    void store.settleWork(path,work.pages).catch(()=>{});setIndexed(n=>n+1);
    return new Map(work.pages.filter(p=>p.imageId&&Number.isInteger(p.position)&&p.position>0).map(p=>[p.imageId!,p.position]));
   }).catch(error=>{indexes.current.delete(path);indexFailed.current.add(path);setIndexed(n=>n+1);throw error});
   indexes.current.set(path,request);
  }
  return request;
 }
 function applyIndex(result:SearchResult|undefined,path:string,index:Map<string,number>):SearchResult|undefined{
  if(!result)return result;
  let changed=false;
  const update=(hit:SearchHit):SearchHit=>{const position=hit.imageId?index.get(hit.imageId):undefined;if(hit.path===path&&hit.position===null&&position){changed=true;return {...hit,position}}return hit};
  const hits=result.hits.map(update),groups=result.groups.map(group=>({...group,pages:group.pages.map(update)})),unverifiedQuoted=result.unverifiedQuoted?.map(update);
  return changed?{...result,hits,groups,unverifiedQuoted}:result;
 }
 /** `exact`: saving, filing and picking need the image, so a result still on its printed number waits for its work's index (usually already here). */
 async function withPosition(hit:SearchHit,action:(hit:Hit)=>void,exact=false){
  if(resolved(hit)&&!(exact&&hit.provisional)){action(hit);return}
  const known=hit.provisional?knownPosition(hit.path,hit.imageId):undefined;
  if(known){const {provisional:_,...page}=hit;action({...page,position:known});return}
  try{
   const index=await indexFor(hit.path),position=hit.imageId?index.get(hit.imageId):undefined;
   if(!mounted.current||currentCriteria.current!==criteria)return;
   if(!position)throw new Error(tr('Non se atopou esta páxina no índice.','No se encontró esta página en el índice.'));
   setData(old=>applyIndex(old,hit.path,index));setVariants(old=>applyIndex(old,hit.path,index));setRecovery(old=>applyIndex(old,hit.path,index));
   const {provisional:_,...page}=hit;action({...page,position});
  }catch(e){if(mounted.current&&currentCriteria.current===criteria)setError(errorText(e))}
 }
 useEffect(()=>{
  const hits=[...(data?.hits||[]),...(variants?.hits||[]),...(recovery?.hits||[])];
  for(const path of new Set(hits.filter(h=>h.position===null&&h.imageId).map(h=>h.path))){
   if(attempted.current.has(path)&&!indexes.current.has(path))continue;
   attempted.current.add(path);
   void indexFor(path).then(index=>{
    setData(old=>applyIndex(old,path,index));setVariants(old=>applyIndex(old,path,index));setRecovery(old=>applyIndex(old,path,index));
   }).catch(error=>{console.warn('No se pudo resolver el índice de páginas',error);setMessage(tr('Non se puido consultar o índice dalgunhas páxinas. Toca unha páxina para tentalo de novo.','No se pudo consultar el índice de algunas páginas. Toca una página para volver a intentarlo.'))});
  }
 },[data,variants,recovery]);
 // Results on a printed number: their works' indexes are asked one at a time, in list order, so the image is usually
 // known before the vieira is touched. Only for the rows on screen and the next ones (22 dec): a search asked for all
 // of them, 46 calls, and the device keeps the last 12. A row that leaves before its turn is dropped. Nothing waits
 // for them, a failure stays quiet, and nothing is asked on saved data.
 function pump(){if(pumping.current||!mounted.current)return;const path=queue.current.shift();if(!path)return;pumping.current=true;warmed.current.add(path);void indexFor(path).catch(()=>{}).finally(()=>{pumping.current=false;pump()})}
 useEffect(()=>{
  queue.current=[];
  if(holdBackground())return;
  const paths=new Map([...(data?.hits||[]),...(variants?.hits||[]),...(recovery?.hits||[])].filter(h=>h.provisional&&h.imageId).map(h=>[keyOf(h),h.path]));
  if(!paths.size)return;
  const near=new Map<Element,string>();
  const observer=new IntersectionObserver(entries=>{
   for(const e of entries){const path=paths.get((e.target as HTMLElement).dataset.hitKey!);if(!path)continue;if(e.isIntersecting)near.set(e.target,path);else near.delete(e.target)}
   const wanted=[...near].sort(([a],[b])=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1).map(([,path])=>path);
   queue.current=[...new Set(wanted)].filter(path=>!warmed.current.has(path)&&!cachedWork(path));
   pump();
  },{rootMargin:'0px 0px 100% 0px'});
  document.querySelectorAll('.search-screen .snippets[data-hit-key]').forEach(n=>observer.observe(n));
  return()=>observer.disconnect();
 },[data,variants,recovery,form]);
 // Variants and the broader search outlive a change of order, but not this screen.
 const sharedSearch=useRef(false);
 const extra=useRef<AbortController|null>(null);const [slow,setSlow]=useState(false),[verySlow,setVerySlow]=useState(false);
 useEffect(()=>{setSlow(false);setVerySlow(false);if(!loading)return;const t1=setTimeout(()=>setSlow(true),6000),t2=setTimeout(()=>setVerySlow(true),20000);return()=>{clearTimeout(t1);clearTimeout(t2)}},[loading]);
 const latest=useRef({data,sort,asc,variants,recovery});latest.current={data,sort,asc,variants,recovery};
 useEffect(()=>{const update=()=>{store.snapshot().then(s=>{const image=new Map(s.hits.filter(h=>h.imageId&&(!h.pdfPage||h.pdfPage===1)).map(h=>[hitKey(h),`${h.path}|image:${h.imageId}`])),aliased=(keys:string[])=>new Set(keys.flatMap(k=>image.has(k)?[k,image.get(k)!]:[k]));lastMarks={saved:aliased(s.hits.map(keyOf)),filed:aliased(Object.entries(s.folderMap).filter(([,v])=>v.length).map(([k])=>k)),noted:aliased(Object.entries(s.notes).filter(([,v])=>String(v).trim()).map(([k])=>k))};setSaved(lastMarks.saved);setFiled(lastMarks.filed);setNoted(lastMarks.noted)}).catch(e=>setError(errorText(e)))};update();return store.subscribe(update)},[]);
 useEffect(()=>{setDraft(preset);setPublicationFilters(!!(preset.title||preset.author||preset.place));setPeriodFilters(!!(preset.yearFrom||preset.yearTo));setExpanded(new Set());setForm(initialForm);setDetails(false);if(initialForm)return;if(cached){setData(cached.data);setSort(cached.sort);setAsc(cached.asc);const target=cached.scroll;/* Audit 13 dic: un dedo que xa move a lista manda; a posición gardada non lla quita. */let moved=false;const mine=()=>{moved=true};for(const k of ['touchstart','wheel','keydown'])addEventListener(k,mine,{passive:true,once:true});requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const k of ['touchstart','wheel','keydown'])removeEventListener(k,mine);if(!moved&&!savedPlace().length)window.scrollTo(0,target)}));if(!cached.variants)findVariants(cached.data.hits)}else void run();return()=>{abort.current?.abort();extra.current?.abort();const current=latest.current;if(current.data)keepView(criteria,{...current,data:current.data,scroll:lastScroll.current},viewBirth.generation,viewBirth.at)}},[criteria]);
 const failedAction=useRef<()=>void>(()=>{});
 const [waitingPath,setWaitingPath]=useState<string|null>(null);
 useLayoutEffect(()=>{if(!data?.hits.length)return;const list=(data.groups?.length?data.groups.flatMap(g=>g.pages):data.hits).filter(resolved);const ahead=readAhead(list);if(!ahead){setWaitingPath(null);return}const path=list[0].path;setWaitingPath(path);let live=true;const done=()=>{if(live)setWaitingPath(p=>p===path?null:p)};const timer=setTimeout(done,4000);void ahead.finally(done);return()=>{live=false;clearTimeout(timer)}},[data]);
 /** The page number a result shows and says: the work's own index once known, the search's guess otherwise; undefined while the first work's index is on its way. */
 /** What a result shows and says: the printed number Galiciana gives, then the image once the work's index knows it
  *  («Páxina 9 · imaxe 11»); undefined while the first work's index is on its way and the result has no number at all. */
 const pageOf=(hit:SearchHit):{text:string;short:string}|null|undefined=>{
  const image=knownPosition(hit.path,hit.imageId)??(hit.provisional?null:hit.position);
  // 17 dec (critique F7): a result still waiting for its work's index says «Páxina …», not «sen número» that then turns into a number.
  if(!hit.label&&!image)return waitingPath===hit.path||((hit.provisional||hit.position===null)&&!!hit.imageId&&!indexFailed.current.has(hit.path)&&!holdBackground())?undefined:null;
  return {text:pageName({path:hit.path,position:image,label:hit.label}),short:String(hit.label??image)};
 };
 async function run(options:{more?:boolean;newSort?:string;newAsc?:boolean}={}){const started=searchGeneration();failedAction.current=()=>void run(options);abort.current?.abort();const controller=new AbortController();abort.current=controller;setLoading(true);setError('');const first=!options.more&&!options.newSort;sharedSearch.current=first&&sort==='Relevancia';let kept:SearchResult|undefined;try{const nextSort=options.newSort||sort,nextAsc=options.newAsc??asc;let result:SearchResult;if(options.newSort==='Relevancia'&&data){const rank=await api<{groups:Group[]}>('rank',{hits:data.hits,query:preset.query},controller.signal);result={...data,...rank,globalSortAvailable:false};}else if(first&&nextSort==='Relevancia'){if(!data){kept=await keptSearch(preset);if(controller.signal.aborted)return;if(kept){setData(kept);setSort(nextSort);setAsc(nextAsc)}}result=await firstResults(preset,controller.signal);}else{result=await api<SearchResult>('search',{preset,sort:nextSort,asc:nextAsc,cursors:options.more?data?.nextUrls:undefined,session:options.more?undefined:data?.nextUrls[0]},controller.signal);if(options.more&&data){const hits=merge([...data.hits,...result.hits]);if(nextSort==='Relevancia'){const rank=await api<{groups:Group[]}>('rank',{hits,query:preset.query},controller.signal);result={...result,...rank,hits,records:moreRecords(data,result)};}else{const byWork=new Map<string,Group>();for(const h of hits){const key=h.path;const group=byWork.get(key)||{title:h.title,parentTitle:h.parentTitle||undefined,pages:[]};group.pages.push(h);byWork.set(key,group)}result={...result,hits,groups:[...byWork.values()],records:moreRecords(data,result)};}}}if(controller.signal.aborted)return;setData(result);setSort(nextSort);setAsc(nextAsc);if(first){setVariants(undefined);setRecovery(undefined);findVariants(result.hits)}if(first&&started===searchGeneration())await store.rememberSearch(preset);}catch(e){if(!controller.signal.aborted&&!kept)setError(options.more?tr(`Non se puideron cargar máis resultados. ${errorText(e)}`,`No se pudieron cargar más resultados. ${errorText(e)}`):tr(`Non se puido completar a busca. ${errorText(e)}`,`No se pudo completar la búsqueda. ${errorText(e)}`))}finally{if(!controller.signal.aborted)setLoading(false)}}
 function findVariants(hits:SearchHit[]){if(!/^\s*["“«].+["”»]\s*$/.test(preset.query))return;extra.current?.abort();const controller=new AbortController();extra.current=controller;setVariantLoading(true);setVariantFailed(false);void api<SearchResult>('search/variants',{preset,exclude:hits},controller.signal).then(r=>{if(!controller.signal.aborted)setVariants(r)}).catch(()=>{if(!controller.signal.aborted)setVariantFailed(true)}).finally(()=>{if(!controller.signal.aborted)setVariantLoading(false)})}
 async function broaden(){failedAction.current=()=>void broaden();const controller=new AbortController();if(!extra.current||extra.current.signal.aborted)extra.current=controller;const signal=extra.current.signal;setRecoveryLoading(true);setError('');try{setRecovery(await api<SearchResult>('search/recovery',{preset,exclude:[...(data?.hits||[]),...(variants?.hits||[])],unverifiedQuoted:data?.unverifiedQuoted,limit:100},signal));setRecoverySearched(true);requestAnimationFrame(()=>document.querySelector('.search-screen .recovery-heading')?.scrollIntoView())}catch(e){if(!signal.aborted)setError(tr(`Non se puido completar a busca ampliada. ${errorText(e)}`,`No se pudo completar la búsqueda ampliada. ${errorText(e)}`))}finally{setRecoveryLoading(false)}}
 // SearchViewModel.canSearch and yearError.
 const yearError=draft.yearFrom&&draft.yearTo&&+draft.yearFrom>+draft.yearTo?tr('O ano final debe ser igual ou posterior ao inicial.','El año final debe ser igual o posterior al inicial.'):'';
 const themes=['Sucesos','Sociedad','Política','Local','Deportes','Cultura','Esquelas','Anuncios'];
 const activeFilters=[draft.title&&`${'Título'}: ${draft.title}`,draft.author&&`${'Autor'}: ${draft.author}`,draft.place&&`${'Lugar'}: ${draft.place}`,(draft.yearFrom||draft.yearTo)&&`${draft.yearFrom||'…'}–${draft.yearTo||'…'}`,draft.section&&`${'Tema'}: ${draft.section}`].filter(Boolean).join(' · ');
 const periodLabel=preset.yearFrom&&preset.yearTo?`${preset.yearFrom}–${preset.yearTo}`
  :preset.yearFrom?`Desde ${preset.yearFrom}`:preset.yearTo?tr(`Ata ${preset.yearTo}`,`Hasta ${preset.yearTo}`):'';
 const appliedFilters=[preset.title&&`${'Título'}: ${preset.title}`,preset.author&&`${'Autor'}: ${preset.author}`,preset.place&&`${'Lugar'}: ${preset.place}`,periodLabel,preset.section&&`${'Tema'}: ${preset.section}`].filter(Boolean).join(' · ');
 const clearFilters=()=>{const next={...draft,title:'',author:'',place:'',yearFrom:'',yearTo:'',section:'',advanced:false};setDraft(next);void store.saveDraft(next).catch(e=>setError(errorText(e)))};
 const revealPeriod=useRef(false);
 useLayoutEffect(()=>{
  if(!revealPeriod.current||!periodFilters||!form||!active)return;
  revealPeriod.current=false;
  const years=yearFromRef.current?.closest('.search-form-years');
  const footer=years?.closest('form')?.querySelector('.search-form-footer');
  if(!years||!footer)return;
  // The page goes along with what unfolds, frame by frame, so both read as one movement.
  const fold=years.closest('.reveal')??years,until=performance.now()+(stillMotion()?0:motionDuration('--motion-reveal',320)+60);
  let frame=requestAnimationFrame(function follow(){
   const bottom=Math.min(footer.getBoundingClientRect().top,document.querySelector('.bottom-nav')?.getBoundingClientRect().top??innerHeight,innerHeight);
   const box=fold.getBoundingClientRect(),delta=box.bottom+8-bottom;
   if(delta>0&&box.top<innerHeight)window.scrollBy(0,delta);
   if(performance.now()<until)frame=requestAnimationFrame(follow);
  });
  return()=>cancelAnimationFrame(frame);
 },[periodFilters,form,active]);
 const correctPeriod=()=>{setPeriodFilters(true);requestAnimationFrame(()=>yearToRef.current?.focus())};
 const focusSearchProblem=(form:HTMLFormElement)=>{if(yearError){correctPeriod();return}form.querySelector<HTMLInputElement>('input')?.focus();setMessage(tr('Engade palabras, unha publicación, autor, lugar ou anos para buscar.','Añade palabras, una publicación, autor, lugar o años para buscar.'))};
 const canSearch=!yearError&&!!(draft.query.trim()||draft.title?.trim()||draft.author?.trim()||draft.place?.trim()||draft.yearFrom?.trim()||draft.yearTo?.trim());
 // The form opened with nothing in it brings back the last draft with its filters, as Android does.
 useEffect(()=>{if(!initialForm)return;const empty=!preset.query&&!preset.title&&!preset.author&&!preset.place&&!preset.yearFrom&&!preset.yearTo&&!preset.section;if(!empty)return;void store.snapshot().then(snap=>{const d=snap.draft;if(!d)return;setDraft({...emptyPreset,...d,advanced:true});setPublicationFilters(!!(d.title||d.author||d.place));setPeriodFilters(!!(d.yearFrom||d.yearTo))}).catch(()=>{})},[]);
 function update<K extends keyof SearchPreset>(k:K,value:SearchPreset[K]){setSaveResult(null);const next={...draft,[k]:value};setDraft(next);void store.saveDraft(next).catch(e=>setError(errorText(e)))}
 const submit=(e:React.FormEvent)=>{e.preventDefault();// Empty: «Buscar» is never dead (DESIGN); it takes you to the field and its keyboard.
if(!canSearch&&!yearError){focusSearchProblem(e.currentTarget as HTMLFormElement);return}if(yearError){focusSearchProblem(e.currentTarget as HTMLFormElement);return;}// Filters travel only when one is filled in: an empty filter set is a plain search, and
// the Apps Script transport rejects empty filter fields.
 const filtered=[draft.title,draft.author,draft.place,draft.yearFrom,draft.yearTo,draft.section].some(v=>typeof v==='string'&&v.trim());
 const next={...draft,advanced:filtered};
 onSubmit(next,form)};
 const [saveResult,setSaveResult]=useState<{key:string;error?:string}|null>(null);
 const savedHere=saveResult?.key===JSON.stringify(draft)?saveResult:null;
 const presetSaved=!!savedHere&&!savedHere.error;
 async function savePreset(value:SearchPreset){
  const key=JSON.stringify(value);
  try{await store.saveSearch(value);setSaveResult({key})}
  catch(e){setSaveResult({key,error:errorText(e)})}
 }

 const [snack,setSnack]=useState<{text:string;action?:string;run?:()=>void;key:number}|null>(null),[askRemove,setAskRemove]=useState<{page:Hit;note:string}|null>(null),snackBottom=useSnackbarBottom();
 function undoRemoval(page:Hit){setError('');void store.restoreSaved([page]).catch(e=>{setError(errorText(e));setSnack({text:tr('Non se puido desfacer.','No se pudo deshacer.'),action:tr('Reintentar','Reintentar'),run:()=>undoRemoval(page),key:Date.now()})})}
 function toggle(hit:SearchHit){// Saving is one act; the folder icon that appears beside the vieira files it (ResultHitRow).
  // 6 dec: a page with a note asks before going (the note goes with it, «Desfacer» brings both back);
  // a fresh save always says «Páxina gardada · Organizar», as the viewer does (14 dec: «Engadir a [cartafol]» came from a
  // rule nobody could see; the cartafol in use is now the first row of the sheet), and taking a page away offers «Desfacer».
  hintDone();// 9 dec: the vieira used is the tip learnt.
  // The tap means what the button said when it was tapped: «Gardar» never takes a page out, even if the marks were still loading.
  const wanted=!saved.has(keyOf(hit));
  void withPosition(hit,page=>{void (async()=>{const snap=await store.snapshot(),key=hitKey(page),note=snap.notes[key]??'',inStore=snap.hits.some(h=>hitKey(h)===key);
   if(wanted&&inStore){setSnack({text:pageSavedText(),action:'Organizar',run:()=>setOrganize({...page,savedQuery:preset.query}),key:Date.now()});return}
   if(!wanted&&!inStore)return;
   if(inStore&&note.trim()){setAskRemove({page,note});return}
   const added=await store.toggleSaved({...page,savedQuery:preset.query});
   if(added)setSnack({text:pageSavedText(),action:'Organizar',run:()=>setOrganize({...page,savedQuery:preset.query}),key:Date.now()})
   else setSnack({text:tr('Páxina quitada','Página quitada'),action:tr('Desfacer','Deshacer'),run:()=>undoRemoval({...page,savedQuery:preset.query}),key:Date.now()})
  })().catch(e=>setError(errorText(e)))},true)}
 function removeWithNote(){if(!askRemove)return;const {page,note}=askRemove;setAskRemove(null);void store.removeSaved([hitKey(page)],true).then(()=>setSnack({text:tr('Páxina e nota quitadas','Página y nota quitadas'),action:tr('Desfacer','Deshacer'),run:()=>undoRemoval({...page,note,savedQuery:preset.query}),key:Date.now()})).catch(e=>setError(errorText(e)))}
 const extract=(hit:SearchHit,snippet:string,whole:boolean,key?:number)=><button lang="" className={'snippet '+(whole?'expanded':'')} key={key} data-ripple-parent="" onClick={()=>onOpen({...hit,savedQuery:preset.query})}>“<Mark text={snippet} query={preset.query}/>”</button>;
 /** The rest of the extracts unfold (Reveal); the first, cut at four lines, opens to its full height in the same time. */
 function unfold(key:string,control:HTMLElement){
  const first=control.closest('.snippets')?.querySelector<HTMLElement>('.snippet'),from=first?.getBoundingClientRect().height,open=!expanded.has(key);
  flushSync(()=>setExpanded(old=>{const next=new Set(old);next.has(key)?next.delete(key):next.add(key);return next}));
  if(!first||!from||stillMotion())return;
  first.getAnimations().forEach(a=>a.cancel());
  const to=first.getBoundingClientRect().height;
  // As a block the text is whole while it grows or closes; the four-line cut comes back at the end.
  if(Math.abs(to-from)>1)first.animate([{height:`${from}px`,display:'block'},{height:`${to}px`,display:'block'}],{duration:motionDuration(open?'--motion-reveal':'--motion-reveal-exit',open?320:240),easing:EASE.move});
 }
 function groups(items:Group[]|undefined,level:'h2'|'h3'='h2',lead=false){const Heading=level;return items?.map((group,i)=>{const first=group.pages[0],extracts=group.pages.reduce((n,h)=>n+h.snippets.length,0);/* 9 dec: the work's title stays in ink once read; «Xa aberta» on the page says it */const full=group.title||group.parentTitle||tr('Título descoñecido','Título desconocido'),id=publicationIdentity(full,group.parentTitle),fromParent=!!group.parentTitle&&/^\s*(?:N[uú]mero|N[uú]m\.?|N[º°])/i.test(full),periodical=!!(id.date||id.issue||fromParent),when=[id.dateLabel,id.issue].filter(Boolean).join('\u00a0· ');/* break-ui 9 dec: «Número s.n. - s.f.» en «A Nosa Terra» is named by its paper, like a dated issue *//* 9 dec: the same «paper · date · number» as Gardados; the catalogue string stays for the screen reader and the tooltip */return <article className="work" data-glide={`obra:${first?.path}`} key={`${first?.path}-${i}`}>{lead&&i===0&&!hintSeen&&!picking&&<ActionsTip onDone={hintDone}/>}<Heading className="work-heading"><button className="work-title" data-cover={first&&`hit:${keyOf(first)}`} onClick={()=>first&&onOpen({...first,savedQuery:preset.query})} aria-label={periodical?full:undefined} title={periodical?full:undefined}>{periodical?<>{id.shortTitle}{when&&<span className="work-when">{when}</span>}</>:full}</button></Heading>{group.parentTitle&&!fromParent&&group.parentTitle.trim().toLowerCase()!==group.title.trim().toLowerCase()&&<p className="small muted work-parent">{group.parentTitle}</p>}{group.pages.length>1&&(level!=='h2'||data?.groups.length!==1||extracts>0)&&<p className="small muted work-count">{level==='h2'&&data?.groups.length===1?`${extracts} ${extracts===1?'extracto':'extractos'}`:`${group.pages.length} ${tr('páxinas','páginas')}${extracts>0?` · ${extracts} ${extracts===1?'extracto':'extractos'}`:''}`}</p>}{group.pages.map((hit,j)=>{const key=keyOf(hit),isSaved=saved.has(key),visited=seen.has(key),n=pageOf(hit),no=n?.short??"–";return <div className={'hit'+(picking&&picked.has(key)?' picked':'')} key={key} data-place={key} data-cover={`hit:${key}`} data-ripple="" onClick={picking?undefined:e=>{if((e.target as Element).closest('button,input,a,label'))return;onOpen({...hit,savedQuery:preset.query})}} onClickCapture={picking?e=>{if(!(e.target instanceof HTMLInputElement&&e.target.type==='checkbox'))e.preventDefault();e.stopPropagation();togglePick(hit)}:undefined}><div className="hit-content"><button className="thumb-button" data-ripple-parent="" onClick={()=>onOpen({...hit,savedQuery:preset.query})} aria-label={tr(`Abrir a páxina ${no}`,`Abrir la página ${no}`)}><NearbyThumbnail src={thumb(hit)} eager={lead&&i===0&&j===0}/></button><div className="snippets" data-hit-key={key}>{hit.snippets.length>0&&extract(hit,hit.snippets[0],expanded.has(key))}{hit.snippets.length>1&&<Reveal open={expanded.has(key)}>{()=>hit.snippets.slice(1).map((snippet,j)=>extract(hit,snippet,true,j))}</Reveal>}{group.pages.length===1&&hit.snippets.length>0&&<small className="excerpt-count">{hit.snippets.length} {hit.snippets.length===1?'extracto':'extractos'}</small>}{(hit.snippets.length>1||clipped.has(key)||expanded.has(key))&&<button className="text-button excerpt-toggle" onClick={e=>unfold(key,e.currentTarget)}>{expanded.has(key)?'Mostrar menos':hit.snippets.length>1?tr(`Ver ${hit.snippets.length-1} máis`,`Ver ${hit.snippets.length-1} más`):tr('Ler extracto completo','Leer extracto completo')}</button>}{!hit.snippets.length&&<p className="muted">{tr('Sen extracto de texto dispoñible','Sin extracto de texto disponible')}</p>}</div></div><div className="row"><span className={'hit-page'+(visited?' visited':'')}>{n?n.text:<>{tr('Páxina','Página')} {n===undefined?<span className="hit-page-wait" aria-hidden="true">00</span>:tr('sen número','sin número')}</>}{visited?tr(' · Xa aberta',' · Ya abierta'):''}</span>{picking?<span className="row">{/* 13 dec night F2: while selecting, a saved page keeps its filled vieira (not a button) */isSaved&&<span className="hit-saved-mark"><ShellIcon size={22} selected/></span>}<input type="checkbox" className="m3-checkbox" aria-label={isSaved?tr(`Seleccionar a páxina ${no}, xa gardada`,`Seleccionar la página ${no}, ya guardada`):tr(`Seleccionar a páxina ${no}`,`Seleccionar la página ${no}`)} checked={picked.has(key)} readOnly/></span>:<span className="row">{isSaved&&<button className="icon-button folder-action" aria-label={tr(`Organizar páxina ${no} en cartafoles`,`Organizar página ${no} en carpetas`)} onClick={()=>void withPosition(hit,page=>setOrganize({...page,savedQuery:preset.query}),true)}><MaterialIcon name="folder" size={24} filled={filed.has(key)}/></button>}<button className="icon-button" aria-pressed={isSaved} title={/* F8: the vieira names itself on hover */isSaved?tr('Gardada · tocar para quitar','Guardada · tocar para quitar'):tr('Gardar páxina','Guardar página')} aria-label={isSaved?tr(`Quitar de Gardados a páxina ${no}`,`Quitar de Guardados la página ${no}`):tr(`Gardar páxina ${no}`,`Guardar página ${no}`)} onClick={()=>{toggle(hit);if(!hintSeen)hintDone()}}><ShellIcon size={22} selected={isSaved} still={!active}/>{lead&&i===0&&j===0&&!hintSeen&&!isSaved&&<span className="save-label">{tr('Gardar','Guardar')}</span>}</button><button className="text-button hit-note" aria-label={noted.has(key)?tr(`Ver a nota de referencia da páxina ${no}`,`Ver la nota de referencia de la página ${no}`):tr(`Engadir nota de referencia á páxina ${no}`,`Añadir nota de referencia a la página ${no}`)} onClick={()=>void withPosition(hit,page=>setNote({...page,savedQuery:preset.query}))}><MaterialIcon name="notes" size={18}/><span aria-hidden="true">{'Nota'}</span></button></span>}</div></div>})}</article>})}
 // (0.6.70): a wait that goes past 4 s says what Galiciana is doing, as the viewer does.

 return <><PageTitle title={form?'Buscar con filtros':'Resultados'} onBack={()=>{if(picking){endPicking();return}onBack()}}/><div className="content search-screen">{form?<form onSubmit={submit} className="search-form">
 <div className="row search-form-links"><button className="text-button" type="button" onClick={onHistory}>{presetSaved?'Ver en Historial':'Historial'}</button>
 <button className="text-button" type="button" onClick={e=>{if(!canSearch){focusSearchProblem(e.currentTarget.closest('form')!);return}void savePreset(draft)}}><MaterialIcon name="bookmark_add" size={18}/><span aria-live="polite">{presetSaved?tr('Busca gardada','Búsqueda guardada'):tr('Gardar busca','Guardar búsqueda')}</span></button></div>
 {savedHere?.error&&<p className="search-form-small error-text" role="alert">{savedHere.error}</p>}
 <ClearableField value={draft.query} onChange={v=>update('query',v)} label={tr('A túa busca','Tu búsqueda')} placeholder={tr('Palabras, persoas ou lugares','Palabras, personas o lugares')} onSearch={()=>{if(canSearch)(document.querySelector('.search-form') as HTMLFormElement|null)?.requestSubmit()}}/>
 <p className="search-form-label">{'Buscar en'}</p>
 <div className="search-scope-chips"><button type="button" className={'select-chip'+(draft.fullText!==false?' selected':'')} aria-pressed={draft.fullText!==false} onClick={()=>update('fullText',true)}>{draft.fullText!==false&&<MaterialIcon name="check" size={18}/>}{tr('Texto das páxinas','Texto de las páginas')}</button><button type="button" className={'select-chip'+(draft.fullText===false?' selected':'')} aria-pressed={draft.fullText===false} onClick={()=>update('fullText',false)}>{draft.fullText===false&&<MaterialIcon name="check" size={18}/>}{'Catálogo'}</button></div>
 <p className="search-form-body">{draft.fullText!==false?tr('Persoas, lugares e noticias dentro dos documentos dixitalizados.','Personas, lugares y noticias dentro de los documentos digitalizados.'):tr('Títulos, autores e datos das fichas; móstranse documentos con páxinas dixitalizadas.','Títulos, autores y datos de las fichas; se muestran documentos con páginas digitalizadas.')}</p>
 {onGuide&&<button className="text-button" type="button" onClick={onGuide}>{tr('Como buscar mellor','Cómo buscar mejor')}</button>}
 <button type="button" className="text-button search-form-toggle" aria-expanded={publicationFilters} onClick={()=>setPublicationFilters(!publicationFilters)}><Chevron open={publicationFilters}/>{publicationFilters?tr('Ocultar publicación, autor e lugar','Ocultar publicación, autor y lugar'):tr('Publicación, autor e lugar','Publicación, autor y lugar')}</button>
 <Reveal open={publicationFilters}><div className="search-form-fields">{(['title','author','place'] as const).map((field,i)=><ClearableField key={field} value={draft[field]||''} onChange={v=>update(field,v)} label={['Título','Autor',tr('Lugar de edición/impresión','Lugar edición/impresión')][i]}/>)}</div></Reveal>
 <button type="button" className="text-button search-form-toggle" aria-expanded={periodFilters} aria-describedby={yearError&&!periodFilters?'year-range-error':undefined} onClick={()=>{
  if(!periodFilters&&yearError){correctPeriod();return}
  revealPeriod.current=!periodFilters;
  setPeriodFilters(!periodFilters);
 }}><Chevron open={periodFilters}/>{periodFilters?tr('Ocultar período','Ocultar periodo'):tr('Período de publicación','Periodo de publicación')}</button>
 <Reveal open={periodFilters}><div className="search-form-years">{(['yearFrom','yearTo'] as const).map((field,i)=><ClearableField key={field} inputRef={i?yearToRef:yearFromRef} errorId={i&&yearError?'year-range-error':undefined} value={draft[field]||''} onChange={v=>update(field,v.replace(/\D/g,'').slice(0,4))} inputMode="numeric" maxLength={4} label={i?tr('Ano ata','Año hasta'):tr('Ano desde','Año desde')}/>)}</div></Reveal>
 {yearError&&<p id="year-range-error" role="status" className="search-form-small error-text">{yearError}</p>}
 {yearError&&!periodFilters&&<button type="button" className="text-button correct-period" onClick={correctPeriod}>{tr('Corrixir período','Corregir periodo')}</button>}
 <button type="button" className="text-button search-themes-toggle" aria-controls="search-theme-options" aria-expanded={themesOpen} onClick={()=>setThemesOpen(!themesOpen)}><Chevron open={themesOpen}/>{draft.section?tr(`Tema: ${draft.section}`,`Tema: ${draft.section}`):tr('Tema orientativo','Tema orientativo')}</button>
 <Reveal open={themesOpen} id="search-theme-options"><p className="search-form-small">{tr('Engade á consulta estas palabras, en castelán porque así se escribían os xornais. Non distingue as seccións do xornal.','Añade a la consulta estas palabras, en castellano porque así se escribían los periódicos. No distingue las secciones del periódico.')}</p>
 <div className="search-theme-chips">{themes.map(section=><button type="button" className="native-chip" aria-pressed={draft.section===section} key={section} onClick={()=>update('section',draft.section===section?'':section)}>{section}</button>)}</div></Reveal>
 <div className={'search-form-footer'+(yearError?' invalid-period':'')}>
  {activeFilters&&<div className="search-active-filters"><p className="search-form-small">{'Filtros activos: '}{activeFilters}</p><button className="text-button" type="button" onClick={clearFilters}>{'Quitar filtros'}</button></div>}
  {draft.section&&!canSearch&&!yearError&&<p className="search-form-small">{tr('Para buscar por tema engade palabras ou outro criterio.','Para buscar por tema añade palabras u otro criterio.')}</p>}
  {message&&<p role="status" className="search-form-small">{message}</p>}

  <Status error={error} remote/>
  {loading&&<p className="search-form-small" role="status">{tr('A busca anterior segue en marcha. Podes cambiar os criterios e buscar de novo.','La búsqueda anterior sigue en marcha. Puedes cambiar los criterios y buscar de nuevo.')}</p>}
  <button className="m3-filled-button search-submit" type="submit" disabled={!!yearError}>{loading?tr('Buscar de novo','Buscar de nuevo'):'Buscar'}</button>
 </div>
</form>:<>{(()=>{const hits=data?.hits||[],more=!!data?.nextUrls.length,failed=!!error,emptyAnswer=!loading&&!error&&!!data&&!hits.length&&!data.records?.length&&!variants?.hits.length&&!recovery?.hits.length;
 const waitMessage=verySlow
  ? tr('Galiciana está tardando máis do habitual. Podes agardar, cambiar de pantalla ou acoutar con filtros.','Galiciana está tardando más de lo habitual. Puedes esperar, cambiar de pantalla o acotar con filtros.')
  : sharedSearch.current
   ? tr('A busca segue se cambias de pantalla. Volve coa mesma consulta.','La búsqueda sigue si cambias de pantalla. Vuelve con la misma consulta.')
   : tr('Galiciana está preparando os resultados…','Galiciana está preparando los resultados…');
 const status=emptyAnswer?null:!hits.length&&(loading||(!data&&!error))?'Buscando en Galiciana…':!hits.length&&failed?null:data?`${!hits.length&&data.records?.length?`${data.records.length} ${data.records.length===1?'ficha':'fichas'} ${tr('do catálogo','del catálogo')}`:`${data.groups.length}\u00a0${data.groups.length===1?'obra':'obras'}`} · ${hits.length}\u00a0${hits.length===1?tr('páxina','página'):tr('páxinas','páginas')}${more?'\u00a0cargadas':''}`:null;
 const tiers=!!hits.length&&(!!variants?.hits.length||!!recovery?.hits.length);
 return <><div className="row query-row"><ClearableField value={draft.query} onChange={v=>setDraft({...draft,query:v})} placeholder={tr('Modificar busca','Modificar búsqueda')} onSearch={()=>onSubmit({...draft},false)} onHelp={onGuide} go/></div>
 {status&&(data&&hits.length?<div className="result-status-row"><p className="result-status" aria-live="polite">{status}</p><button type="button" className="text-button result-status-toggle" aria-expanded={details} onClick={()=>setDetails(!details)}>{tr('Opcións','Opciones')}<Chevron open={details}/></button></div>:<p className={loading&&!hits.length?"result-status waiting":"result-status"} aria-live="polite">{status}</p>)}
 <Reveal open={details}><div className="result-details">{/* F14: right under the count */}<p className="result-note">{(data?.groups||[]).reduce((n,g)=>n+g.pages.reduce((m,h)=>m+h.snippets.length,0),0)} extractos{data?.totalWorks?` · ${data.totalWorks} ${data.totalWorks===1?'obra':'obras'} en total en Galiciana`:''}</p>
  {more&&<p className="result-note">{data?.globalSortAvailable?tr('Orde aplicada ao total de Galiciana; móstranse as primeiras páxinas.','Orden aplicado al total de Galiciana; se muestran las primeras páginas.'):tr('A orde aplícase só ás páxinas que ves.','El orden se aplica solo a las páginas que ves.')}</p>}
  {sort==='Relevancia'&&<p className="result-note">{tr('A relevancia mira só as páxinas que ves; se cargas máis, a orde pode cambiar.','La relevancia mira solo las páginas que ves; si cargas más, el orden puede cambiar.')}</p>}
  <p className="result-note">{tr('As páxinas onde a máquina leu mal a palabra, e as que só se parecen á busca, van en grupos aparte.','Las páginas donde la máquina leyó mal la palabra, y las que solo se parecen a la búsqueda, van en grupos aparte.')}</p></div></Reveal>
 {!!preset.query&&draft.query!==preset.query&&<p className="result-note">{'Consulta aplicada'}: {preset.query}</p>}
 {appliedFilters&&<div className="result-applied-filters" role="status"><span>{'Filtros aplicados'}: {appliedFilters}</span><button type="button" className="text-button" onClick={()=>onSubmit({...draft,title:'',author:'',place:'',yearFrom:'',yearTo:'',section:'',advanced:false},false)}>{'Quitar filtros'}</button></div>}
 <div className="result-controls"><span className="result-controls-group"><button className={'text-button'+(appliedFilters?' filters-active':'')} onClick={()=>{setDraft({...draft,advanced:true});onFilters?onFilters():setForm(true)}}><MaterialIcon name="tune" size={18}/>{'Filtros'}</button>
 {!emptyAnswer&&!(failed&&!hits.length)&&<SortMenu label={tr(`Orde: ${sortLabel(sort,asc)}`,`Orden: ${sortLabel(sort,asc)}`)} items={sortItems(sort,asc,(k,a)=>{void run({newSort:k,newAsc:a});window.scrollTo(0,0)}).filter(item=>preset.fullText===false||!item.label.startsWith('Autor'))/* F18 (12 dec): a newspaper page has no author to sort by */}/>}</span>
 <span className="result-controls-group">{!!hits.length&&<button className="text-button result-pick" onClick={()=>{setBulkNotice('');picking?endPicking():setPicking(true)}} aria-pressed={picking}>{picking?'Cancelar':'Seleccionar'}</button>}</span></div>
 {/* fix-layout-shift 13 dec: the bar's 4 px stay when it goes, so the list does not rise as the search ends. */loading?<div className="m3-linear-progress" role="progressbar" aria-label={'Buscando'}/>:<div className="progress-room" aria-hidden="true"/>}

 {loading&&!hits.length&&<div className="result-placeholder">
  {/* The word of patience unfolds, or takes the room already kept for the hint: the skeleton never drops at once. */hintSeen?<Reveal open={slow}><p className="result-delay" role="status">{waitMessage}</p></Reveal>:slow?<p className="result-delay in-tip" role="status">{waitMessage}</p>:<div className="result-tip-space" aria-hidden="true"/>}
  <span className="skeleton-line work-placeholder" aria-hidden="true"/>
  <ListSkeleton rows={3} thumbs bar={false}/>
 </div>}
 <Status error={error} retry={loading?undefined:()=>failedAction.current()} remote/>
 {!!hits.length&&sort==='Fecha'&&more&&!data?.globalSortAvailable&&<p className="result-note">{tr('Orde por data só entre as páxinas mostradas; carga máis resultados para completala.','Orden por fecha solo entre las páginas mostradas; carga más resultados para completarlo.')}</p>}
 {!!preset.section&&<p className="result-note">{'Tema orientativo'}: {preset.section}</p>}
 
 {emptyAnswer&&!variantLoading&&<div className="result-empty"><strong>{preset.fullText===false
   ?tr('Non se atoparon fichas do catálogo con estes criterios.','No se encontraron fichas del catálogo con estos criterios.')
   :preset.query?.trim()?tr(`Nada con «${preset.query}» nas páxinas de Galiciana.`,`Nada con «${preset.query}» en las páginas de Galiciana.`)
   :tr('Non se atoparon páxinas con estes criterios.','No se encontraron páginas con estos criterios.')}</strong>
  {appliedFilters&&<p>{appliedFilters}</p>}
  {preset.query?.trim()&&<p>{preset.fullText===false?tr('Proba outro título ou autor.','Prueba otro título o autor.'):tr('O texto das páxinas antigas lese por máquina e trabuca letras: proba outra grafía ou menos palabras.','El texto de las páginas antiguas se lee por máquina y confunde letras: prueba otra grafía o menos palabras.')}</p>}
  {appliedFilters&&<button type="button" className="text-button" onClick={()=>{if(onFilters)onFilters();else setForm(true)}}>{preset.yearFrom||preset.yearTo?tr('Ampliar o período','Ampliar el período'):tr('Editar os filtros','Editar los filtros')}</button>}
  {onGuide&&<button type="button" className="text-button result-empty-guide" onClick={onGuide}>{tr('Como buscar mellor','Cómo buscar mejor')}</button>}</div>}
 {/* 17 dec (critique F9): with one word there are no other words to leave out */!!preset.query&&preset.query.trim().split(/\s+/).length>1&&!loading&&!variantLoading&&!error&&!!data&&(details||!hits.length)&&<button className="text-button result-broaden" disabled={recoveryLoading} onClick={()=>void broaden()}>{/* 13 dec F15: the button says what it adds. */recoveryLoading?tr('Buscando páxinas…','Buscando páginas…'):tr('Buscar tamén páxinas sen todas as palabras','Buscar también páginas sin todas las palabras')}</button>}
 {variantLoading&&<p className="result-note">{tr('Comprobando outras grafías no OCR…','Comprobando otras grafías en el OCR…')}</p>}
  {/* Data stays honest: if the other spellings could not be checked, the list may be short, and it says so. */}
  {variantFailed&&!variantLoading&&<p className="result-note" role="status">{tr('Non se puideron comprobar outras grafías no OCR: poden faltar resultados.','No se pudieron comprobar otras grafías en el OCR: pueden faltar resultados.')} <button type="button" className="text-button" onClick={()=>findVariants(data?.hits||[])}>{'Reintentar'}</button></p>}
 {tiers&&<><h2 className="tier-heading">{'Coincidencias exactas'}</h2><p className="result-note">{tr('Páxinas onde o OCR recoñece a túa busca tal como a escribiches.','Páginas donde el OCR reconoce tu búsqueda tal como la escribiste.')}</p></>}
 {(()=>{const all=data?.groups||[],quiet=(g:Group)=>g.pages.every(h=>!h.snippets.length),textual=all.filter(g=>!quiet(g)),silent=all.filter(quiet),fold=textual.length>0&&silent.length>0,level=tiers?'h3':'h2';
  return <><Glide order={(fold?textual:all).map(g=>g.pages.map(h=>h.path+'|'+h.position).join(' ')||g.title).join('|')} scope={criteria+sort+asc} rows=".work,[data-place]">{groups(fold?textual:all,level,true)}</Glide>{fold&&<section className="silent-works"><button type="button" className="text-button silent-toggle" aria-expanded={silentOpen} onClick={()=>setSilentOpen(o=>!o)}><Chevron open={silentOpen}/>{silentOpen?tr('Ocultar as obras sen texto recoñecido','Ocultar las obras sin texto reconocido'):silent.length===1?tr('1 obra máis sen texto recoñecido','1 obra más sin texto reconocido'):tr(`${silent.length} obras máis sen texto recoñecido`,`${silent.length} obras más sin texto reconocido`)}</button><Reveal open={silentOpen}>{()=>groups(silent,level)}</Reveal></section>}</>})()}
 {!!data?.records?.length&&<section className="record-results" aria-labelledby="record-results-title"><h2 id="record-results-title" className="tier-heading">{data.records.some(r=>r.kind)?tr(`Fichas do catálogo · ${data.records.length}`,`Fichas del catálogo · ${data.records.length}`):tr(`Só con ficha no catálogo · ${data.records.length}`,`Solo con ficha en el catálogo · ${data.records.length}`)}</h2><p className="result-note">{data.records.some(r=>r.kind)?tr('Obras sen páxinas en liña: ábrese a ficha. Os discos e os vídeos escóitanse e vense nela.','Obras sin páginas en línea: se abre la ficha. Los discos y los vídeos se escuchan y se ven en ella.'):tr('Galiciana ten estas obras, pero non as súas páxinas en liña: ábrese a ficha.','Galiciana tiene estas obras, pero no sus páginas en línea: se abre la ficha.')}</p><Glide order={String(allRecords)} rows=".catalogue-list-row">{(allRecords?data.records:data.records.slice(0,5)).map(r=><button key={r.recordUrl} className="catalogue-list-row" onClick={()=>onRecord?.(r)}><span><strong>{r.title}</strong>{(r.kind||r.detail)&&<small>{[r.kind&&workKind(r.kind)[1],r.detail].filter(Boolean).join(' · ')}</small>}</span><MaterialIcon name="chevron_right" filled/></button>)}</Glide>{!allRecords&&data.records.length>5&&<button className="text-button" onClick={()=>setAllRecords(true)}>{tr(`Ver as ${data.records.length} fichas`,`Ver las ${data.records.length} fichas`)}</button>}</section>}
 {more&&<button className="load-more" disabled={loading} onClick={()=>void run({more:true})}>{tr('Cargar máis resultados','Cargar más resultados')}</button>}
 {!!variants?.hits.length&&<section><h2 className="tier-heading">{tr(`Mesma frase con erros de OCR · ${variants.hits.length} páxinas`,`Misma frase con errores de OCR · ${variants.hits.length} páginas`)}</h2><p className="result-note">{tr('A frase aparece completa, pero o OCR leu mal algunha letra. Comproba a palabra na imaxe.','La frase aparece completa, pero el OCR leyó mal alguna letra. Comprueba la palabra en la imagen.')}</p>{groups(variants.groups,'h3')}{variants.incomplete&&<p className="result-note">{tr('Comprobáronse os primeiros candidatos de Galiciana; pode haber máis variantes OCR.','Se han comprobado los primeros candidatos de Galiciana; puede haber más variantes OCR.')}</p>}</section>}
 {!!recovery?.hits.length&&<section><h2 className="tier-heading recovery-heading">{tr(`Coincidencias máis amplas · ${recovery.hits.length} páxinas (máximo 100)`,`Coincidencias más amplias · ${recovery.hits.length} páginas (máximo 100)`)}</h2><p className="result-note">{tr('Candidatos máis flexibles: poden faltar palabras da túa consulta. Comproba o texto de cada páxina. Conservan os filtros de título, autor, lugar e anos; non limitan as palabras de sección.','Candidatos más flexibles: pueden faltar palabras de tu consulta. Comprueba el texto de cada página. Conservan los filtros de título, autor, lugar y años; no limitan las palabras de sección.')}</p>{groups(recovery.groups,'h3')}{recovery.incomplete&&<p className="result-note">{tr('Hai máis candidatos en Galiciana; a busca ampliada detívose no límite indicado.','Hay más candidatos en Galiciana; la búsqueda ampliada se ha detenido en el límite indicado.')}</p>}</section>}
 {recoverySearched&&!recovery?.hits.length&&!recoveryLoading&&<p className="result-note recovery-heading">{tr('Non se atoparon candidatos adicionais na busca ampliada.','No se encontraron candidatos adicionales en la búsqueda ampliada.')}</p>}
 {message&&<p role="status" className="result-note">{message}</p>}{/* 13 dec night F3: while a notice shows, the list gets its height again at the end, so the row under it can always be scrolled clear (nothing above moves). */snack&&<div className="snack-room" aria-hidden="true"/>}{hits.length>0&&<BackToTop hidden={!!snack||picking}/>}{snack&&<Snackbar key={snack.key} message={snack.text} long={!!snack.action} action={snack.action} onAction={()=>{snack.run?.();setSnack(null)}} bottom={snackBottom} onDismiss={()=>setSnack(null)}/>}{askRemove&&<AlertDialog title={tr('Quitar a páxina e a súa nota?','¿Quitar la página y su nota?')} text={tr('A nota é parte da páxina: bórrase con ela.','La nota es parte de la página: se borra con ella.')} confirm={tr('Quitar as dúas','Quitar las dos')} danger onConfirm={removeWithNote} onCancel={()=>setAskRemove(null)}/>}
 {(picking||bulkNotice)&&<PickBar label={tr('Gardar varias páxinas','Guardar varias páginas')}><span aria-live="polite">{bulkNotice||(picked.size?tr(`${picked.size} ${picked.size===1?'páxina seleccionada':'páxinas seleccionadas'}`,`${picked.size} ${picked.size===1?'página seleccionada':'páginas seleccionadas'}`):tr('Toca as páxinas que queres gardar','Toca las páginas que quieres guardar'))}</span>{bulkNotice?<button className="text-button" onClick={()=>setBulkNotice('')}>Entendido</button>:<button className="m3-filled-button pick-save" disabled={!picked.size||savingPicked} onClick={()=>void savePicked()}>{tr('Gardar','Guardar')}</button>}</PickBar>}
 </>})()}</> }</div>{organize&&<FolderSheet hit={organize} onClose={()=>setOrganize(undefined)} onConfirmed={f=>setSnack({text:savedIn(f),...(f.length===1&&onShowFolder?{action:'Ver',run:()=>onShowFolder(f[0])}:{}),key:Date.now()})}/>} {note&&<NoteEditor hit={note} onClose={()=>setNote(undefined)} onSaved={h=>{setNote(undefined);setSnack({text:h.note?tr('Nota gardada','Nota guardada'):'Nota eliminada',action:'Organizar',run:()=>setOrganize(h),key:Date.now()})}}/>}</>;
}


/** «Arriba» (13 dic: volver ao principio dunha lista longa non pode obrigar a percorrela enteira). Aparece só cando,
 * despois de baixar máis de dúas pantallas, a persoa empeza a subir; un toque leva ao principio de golpe (sen animar
 * miles de píxeles) e o foco pasa ao título. Non tapa o aviso de abaixo nin a barra de selección. */
