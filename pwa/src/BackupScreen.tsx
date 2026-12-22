import {useEffect,useRef,useState} from 'react'
import {parsePageKey,rowKey} from './keys'
import {pageName} from './works'
import {tr,lang} from './i18n'
import {MaterialIcon} from './components'
import {store,failureText,hitKey,type ArchiveSnapshot} from './storage'
import {AlertDialog,NoticeSnackbar,type Notice} from './Dialogs'
import {downloadBytes} from './downloads'
import {recordBackup,lastBackup} from './backupReminder'
import {cache,empty} from './archiveCache'
import {importFailure,exportBackup,readBackup,previewBackup,mergePreferences,conflictsOf,counts,prefJson,type Counts,type BackupPreview,type Resolution,type Conflict,type Preferences} from './backup'

/** «Copia dos teus datos»: export the ZIP, preview one and combine or replace. Apart from Gardados, which it only shares the stored data with. */
function plainConflict(c:Conflict){try{const v=JSON.parse(c.incomingValue);if(v&&typeof v==='object')return v.title||v.query||c.kind}catch{/* literal note */}return c.kind}
function publicationFor(c:Conflict,data:ArchiveSnapshot,local:Preferences,incoming?:Preferences){
 const key=parsePageKey(c.key);
 if(!key)return plainConflict(c)
 const hit=[...data.hits,...data.annotated].find(h=>hitKey(h)===c.key)
 let title=hit?.title, label=hit?.label, pdfPage=key.pdfPage??hit?.pdfPage
 for(const prefs of [local,incoming]){
  if(!prefs)continue
  try{
   const rows=prefJson(prefs,'fav_json',[]),stash=prefJson(prefs,'fav_stash',{})
   const row=(Array.isArray(rows)?rows.find(r=>r&&rowKey(r)===c.key):null)??stash?.[c.key]
   title ||= row?.title||prefs[`work_${key.path}`]?.values[0]
   label ||= row?.label
   pdfPage ??=row?.pdfPage
  }catch{/* An older record may have only its page key. */}
 }
 const page=pageName({path:key.path,position:key.pos,label,pdfPage})
 return `${title||`Publicación ${key.path}`} · ${page}`
}
function readable(raw:string,c:Conflict){
 if(!raw)return tr('Sen contido nesta versión.','Sin contenido en esta versión.')
 if(c.kind==='Nota de referencia')return raw
 try{
  const v=JSON.parse(raw)
  if(v&&typeof v==='object'&&!Array.isArray(v)){
   const page=v.path&&v.pos?pageName({path:v.path,position:v.pos,label:v.label,pdfPage:v.pdfPage}):''
   const summary=[v.title,v.query&&`${tr('Consulta','Consulta')}: ${v.query}`,page,v.note,v.author,v.yearFrom,v.yearTo].filter(Boolean).join('\n')
   return summary|| (Array.isArray(v.values)?v.values.join(' · '):raw)
  }
 }catch{/* Literal text is already readable. */}
 return raw
}
function countLabel(n:number,one:string,many:string){return `${n} ${n===1?one:many}`}
function backupCounts(c:Counts){
 return [
  countLabel(c.favorites,tr('páxina gardada','página guardada'),tr('páxinas gardadas','páginas guardadas')),
  countLabel(c.notes,'Nota de referencia','Notas de referencia'),
  countLabel(c.folders,tr('cartafol','carpeta'),tr('cartafoles','carpetas')),
  countLabel(c.searches,tr('busca','búsqueda'),tr('buscas','búsquedas'))
 ]
}
export default function BackupScreen({onBack,onHome}:{onBack:()=>void;onHome?:()=>void}){
 const [data,setData]=useState(()=>cache.snapshot??empty),[preferences,setPreferences]=useState<Preferences>(()=>cache.prefs??{}),[prefsReady,setPrefsReady]=useState(()=>!!cache.prefs),[error,setError]=useState(''),[notice,setNotice]=useState<Notice|null>(null),[preview,setPreview]=useState<BackupPreview|null>(null),[resolutions,setResolutions]=useState<Record<string,Resolution>>({}),[busy,setBusy]=useState(false),[confirmReplace,setConfirmReplace]=useState(false),[replaceMode,setReplaceMode]=useState(false),[showDifferences,setShowDifferences]=useState(false),[report,setReport]=useState<{replaced:boolean;counts:ReturnType<typeof counts>;conflicts:number}|null>(null),file=useRef<HTMLInputElement>(null),keep=useRef<HTMLElement|null>(null),previewTitle=useRef<HTMLHeadingElement>(null),reportTitle=useRef<HTMLHeadingElement>(null)
 const refresh=()=>Promise.all([store.snapshot(),store.preferences()]).then(([snapshot,prefs])=>{cache.snapshot=snapshot;cache.prefs=prefs;cache.browse=null;/* a copy brought back may carry another order */setData(snapshot);setPreferences(prefs);setPrefsReady(true)}).catch(e=>setError(failureText(e)))
 useEffect(()=>{void refresh();return store.subscribe(()=>{void refresh()})},[])
 // The buttons are off while it works (14 dec audit): the focus would fall to the page, so it is kept and given back.
 const hold=()=>{keep.current=document.activeElement instanceof HTMLElement&&document.activeElement!==document.body?document.activeElement:null}
 const giveBack=()=>requestAnimationFrame(()=>{const el=keep.current;if(el?.isConnected&&el.hasAttribute('disabled'))return;/* still off on screen: the effect below gives it back */keep.current=null;if(el?.isConnected&&!el.hasAttribute('disabled')&&(document.activeElement===document.body||!document.activeElement))el.focus()})
 useEffect(()=>{if(!busy&&keep.current)giveBack()},[busy])
 // What appears after a choice is announced and reached: the focus goes to its title.
 useEffect(()=>{if(preview&&!report)previewTitle.current?.focus()},[preview])
 useEffect(()=>{if(report)reportTitle.current?.focus()},[report])
 const act=async(fn:()=>Promise<unknown>)=>{setError('');try{await fn()}catch(e){setError(failureText(e))}}
 const canShareZip=typeof navigator!=='undefined'&&typeof navigator.share==='function'&&typeof navigator.canShare==='function';
 const preparedZip=useRef<{at:number;bytes:Uint8Array;name:string;file:File;prefs:Preferences}|null>(null)
 useEffect(()=>{if(!canShareZip||!prefsReady)return;let live=true;preparedZip.current=null;const at=Date.now(),name=`galiciana-de-peto-${new Date(at).toISOString().slice(0,10)}.zip`;void exportBackup(preferences,at).then(bytes=>{if(!live)return;preparedZip.current={at,bytes,name,file:new File([new Uint8Array(bytes)],name,{type:'application/zip'}),prefs:preferences}}).catch(()=>{});return()=>{live=false}},[canShareZip,prefsReady,preferences])
 const exporting=async()=>{hold();setBusy(true);await act(async()=>{const prefs=await store.preferences(),at=Date.now();downloadBytes(await exportBackup(prefs,at),`galiciana-de-peto-${new Date(at).toISOString().slice(0,10)}.zip`,'application/zip');recordBackup(prefs,at);{const c=counts(prefs);setNotice({text:tr('Copia gardada: ','Copia guardada: ')+backupCounts(c).join(' · '),long:true})}});setBusy(false);giveBack()}
 const sharing=async()=>{hold();setError('');const ready=preparedZip.current;if(ready&&navigator.canShare?.({files:[ready.file]})){try{await navigator.share({files:[ready.file],title:'Galiciana de Peto · Copia ZIP'});recordBackup(ready.prefs,ready.at);setNotice({text:tr('Copia compartida: ','Copia compartida: ')+backupCounts(counts(ready.prefs)).join(' · '),long:true});giveBack();return}catch(e){const name=(e as DOMException)?.name;if(name==='AbortError'){giveBack();return}try{await navigator.share({files:[ready.file]});recordBackup(ready.prefs,ready.at);setNotice({text:tr('Copia compartida: ','Copia compartida: ')+backupCounts(counts(ready.prefs)).join(' · '),long:true});giveBack();return}catch(e2){if((e2 as DOMException)?.name==='AbortError'){giveBack();return}}}}setBusy(true);await act(async()=>{const prefs=await store.preferences(),at=Date.now(),bytes=await exportBackup(prefs,at),name=`galiciana-de-peto-${new Date(at).toISOString().slice(0,10)}.zip`,zipFile=new File([new Uint8Array(bytes)],name,{type:'application/zip'});if(navigator.canShare?.({files:[zipFile]})){try{await navigator.share({files:[zipFile]});recordBackup(prefs,at);setNotice({text:tr('Copia compartida: ','Copia compartida: ')+backupCounts(counts(prefs)).join(' · '),long:true});return}catch(e){if((e as DOMException)?.name==='AbortError')return}}downloadBytes(bytes,name,'application/zip');recordBackup(prefs,at);setNotice({text:tr('Non se puido compartir; copia descargada.','No se pudo compartir; copia descargada.'),long:true})});setBusy(false);giveBack()}
 const importing=async(input:File)=>{hold();setReport(null);setBusy(true);setPreview(null);setReplaceMode(false);setShowDifferences(false);setResolutions({});await act(async()=>{if(input.size>20*1024*1024)throw Error(tr('O ficheiro é demasiado grande para unha copia de datos.','El archivo es demasiado grande para una copia de datos.'));const current=await store.preferences();try{setPreview(await previewBackup(await readBackup(new Uint8Array(await input.arrayBuffer())),current))}catch(e){throw importFailure(e)}});setBusy(false);giveBack()}
 const apply=async(replace=false)=>{if(!preview)return;hold();setBusy(true);await act(async()=>{const current=await store.preferences();const next=replace?preview.payload.preferences:(await mergePreferences(current,preview.payload.preferences,preview.payload.createdAt,resolutions)).preferences;await store.replacePreferences(next,preview.fingerprint);if(replace)recordBackup(next,Math.max(Number(preview.payload.createdAt),lastBackup()?.at??0));setReport({replaced:replace,counts:counts(next),conflicts:conflictsOf(next).length});setPreview(null);setNotice(null);await refresh()});setBusy(false);giveBack()}
 return <section className="archive content"><header className="toolbar archive-section-bar"><button className="icon-button" onClick={report?(onHome??onBack):onBack} disabled={busy} aria-label={tr('Volver','Volver')}><MaterialIcon name="arrow_back"/></button><h1>{tr('Copia dos teus datos','Copia de tus datos')}</h1></header>{error&&<p role="alert" className="danger">{error}</p>}
 <div className="backup-screen"><p>{tr('O ZIP leva as páxinas gardadas, os cartafoles, as notas de referencia, as buscas e as preferencias. Podes abrilo neste ou noutro dispositivo.','El ZIP lleva las páginas guardadas, las carpetas, las notas de referencia, las búsquedas y las preferencias. Puedes abrirlo en este u otro dispositivo.')}</p><p className="backup-small">{tr('Non fai falta conta. O ZIP non leva as imaxes nin os PDF: os documentos ábrense en liña. O que xa descargaches queda no teléfono.','No hace falta cuenta. El ZIP no lleva las imágenes ni los PDF: los documentos se abren en línea. Lo que ya descargaste queda en el teléfono.')}</p>
 {busy&&<><div className="m3-linear-progress"/><p>{tr('Preparando os teus datos…','Preparando tus datos…')}</p></>}
 {report?<div className="backup-report"><h3 ref={reportTitle} tabIndex={-1}>{report.replaced?'Copia restaurada':'Datos combinados'}</h3><p className="backup-counts">{backupCounts(report.counts).join('\n')}</p><p>{report.conflicts?tr(`${report.conflicts===1?'Conservouse 1 diferenza':'Conserváronse '+report.conflicts+' diferenzas'} para que poidas revisar ambas as versións.`,`${report.conflicts===1?'Se conservó 1 diferencia':'Se conservaron '+report.conflicts+' diferencias'} para que puedas revisar ambas versiones.`):tr('A operación completouse.','La operación se ha completado.')}</p><button className="m3-filled-button" onClick={onHome??onBack}>{tr('Volver ao inicio','Volver al inicio')}</button></div>
 :!preview&&<div className="backup-actions"><button className="m3-filled-button" disabled={busy} onClick={()=>void exporting()}>{tr('Gardar o ZIP','Guardar el ZIP')}</button>{canShareZip&&<button className="m3-outlined-button backup-wide" disabled={busy} onClick={()=>void sharing()}>{tr('Compartir o ZIP','Compartir el ZIP')}</button>}<button className="m3-outlined-button backup-wide" disabled={busy} onClick={()=>file.current?.click()}>{tr('Abrir unha copia para importar','Abrir una copia para importar')}</button><input hidden ref={file} type="file" accept=".zip,application/zip" onChange={e=>{const f=e.target.files?.[0];if(f)void importing(f);e.target.value=''}}/></div>}
 {preview&&!report&&<div className="backup-preview"><hr/><h3 ref={previewTitle} tabIndex={-1}>{tr('Vista previa da copia','Vista previa de la copia')}</h3><p className="backup-small">{new Date(Number(preview.payload.createdAt)).toLocaleString(lang()==='gl'?'gl-ES':'es-ES',{dateStyle:'medium',timeStyle:'short'})}</p><p className="backup-counts">{backupCounts(preview.counts).join('\n')}</p><p className="backup-small">{tr('Neste navegador','En este navegador')+' · '+backupCounts(preview.currentCounts).join(' · ')}</p><label className="backup-replace"><input type="checkbox" className="m3-checkbox" checked={replaceMode} disabled={busy} onChange={e=>setReplaceMode(e.target.checked)}/>{tr('Substituír os datos deste navegador','Reemplazar los datos de este navegador')}</label><p className="backup-small">{replaceMode?tr('Restaurarase o contido da copia en lugar dos datos actuais.','Se restaurará el contenido de la copia en lugar de los datos actuales.'):tr('Engadiranse os datos que falten. Se hai diferenzas, consérvanse ambas as versións agás que elixas outra opción.','Se añadirán los datos que falten. Si hay diferencias, se conservan ambas versiones salvo que elijas otra opción.')}</p>{preview.conflicts.length>0&&<button className="text-button" aria-expanded={showDifferences} onClick={()=>setShowDifferences(!showDifferences)}>{tr(`${showDifferences?'Ocultar':'Revisar'} ${countLabel(preview.conflicts.length,'diferenza','diferenzas')}`,`${showDifferences?'Ocultar':'Revisar'} ${countLabel(preview.conflicts.length,'diferencia','diferencias')}`)}</button>}
 {showDifferences&&preview.conflicts.map(c=><div key={c.id} className="backup-conflict"><ConflictComparison c={c} title={publicationFor(c,data,preferences,preview.payload.preferences)}/>{!replaceMode&&(['KEEP_BOTH','KEEP_LOCAL','TAKE_INCOMING'] as Resolution[]).map((resolution,index)=><label className="backup-radio" key={resolution}><input type="radio" name={c.id} checked={(resolutions[c.id]??'KEEP_BOTH')===resolution} onChange={()=>setResolutions(r=>({...r,[c.id]:resolution}))}/>{['Conservar ambas',tr('Conservar a actual','Conservar la actual'),tr('Usar a da copia','Usar la de la copia')][index]}</label>)}<hr/></div>)}
 <button className="m3-filled-button" disabled={busy} onClick={()=>replaceMode?setConfirmReplace(true):void apply(false)}>{replaceMode?'Restaurar esta copia':tr('Combinar cos meus datos','Combinar con mis datos')}</button><button className="text-button" disabled={busy} onClick={()=>{setPreview(null);requestAnimationFrame(()=>file.current?.previousElementSibling instanceof HTMLElement&&file.current.previousElementSibling.focus())}}>{tr('Cancelar a importación','Cancelar importación')}</button></div>}
 <SavedDifferences version={data} preferences={preferences}/>
 {confirmReplace&&<AlertDialog title={tr('Substituír os teus datos actuais','Reemplazar tus datos actuales')} text={tr('Esta opción substitúe os datos deste navegador polos da copia. Se queres conservar os dous conxuntos, utiliza Combinar. Garda antes unha copia dos datos actuais se queres recuperalos despois.','Esta opción sustituye los datos de este navegador por los de la copia. Si quieres conservar ambos conjuntos, usa Combinar. Guarda antes una copia de los datos actuales si quieres recuperarlos después.')} confirm={tr('Substituír pola copia','Reemplazar con la copia')} onConfirm={()=>{setConfirmReplace(false);void apply(true)}} onCancel={()=>setConfirmReplace(false)}/>}
 </div>
 <NoticeSnackbar notice={notice} onClose={()=>setNotice(null)}/>
 </section>
}
function SavedDifferences({version,preferences}:{version:ArchiveSnapshot;preferences:Preferences}){const[items,setItems]=useState<Conflict[]>([]);useEffect(()=>{void store.preferences().then(p=>setItems(conflictsOf(p)))},[version]);return items.length?<section className="backup-kept"><hr/><h3>{tr('Diferenzas conservadas','Diferencias conservadas')}</h3><p className="backup-small">{tr('Podes copiar o contido de versións que non substituíron os teus datos actuais.','Puedes copiar el contenido de versiones que no sustituyeron a tus datos actuales.')}</p>{items.map(c=><div key={c.id}><ConflictComparison c={c} title={publicationFor(c,version,preferences)} incomingOnly/><CopyVersion text={c.incomingValue}/></div>)}</section>:null}
/** BackupScreen.ConflictComparison: title, both versions in five lines, full content on demand. */
function ConflictComparison({c,title,incomingOnly=false}:{c:Conflict;title:string;incomingOnly?:boolean}){const[expanded,setExpanded]=useState(false);return <div className="backup-comparison"><h4>{title}</h4>{!incomingOnly&&<><p className="backup-label">{tr('Neste navegador','En este navegador')}</p><p className={'backup-version'+(expanded?' open':'')}>{readable(c.localValue,c)}</p></>}<p className="backup-label">{incomingOnly?tr('Versión conservada da copia','Versión conservada de la copia'):tr('Na copia','En la copia')}</p><p className={'backup-version'+(expanded?' open':'')}>{readable(c.incomingValue,c)}</p><button className="text-button" onClick={()=>setExpanded(!expanded)}>{expanded?tr('Ocultar contido completo','Ocultar contenido completo'):tr('Contido completo e detalles','Contenido completo y detalles')}</button>{expanded&&<><p className="backup-small">{tr(`Identificador orixinal: ${c.key}`,`Identificador original: ${c.key}`)}</p>{!incomingOnly&&<pre className="backup-small">{tr('Neste navegador:','En este navegador:')}{'\n'}{c.localValue}</pre>}<pre className="backup-small">{tr('Na copia:','En la copia:')}{'\n'}{c.incomingValue}</pre></>}</div>}

function CopyVersion({text}:{text:string}){
 const [state,setState]=useState<'ready'|'copied'|'manual'>('ready')
 const manual=useRef<HTMLTextAreaElement>(null)
 useEffect(()=>{if(state==='manual'){manual.current?.focus();manual.current?.select()}},[state])
 async function copy(){
  try{await navigator.clipboard.writeText(text);setState('copied')}
  catch{setState('manual');manual.current?.select()}
 }
 return <><button type="button" className="text-button" onClick={()=>void copy()}><span aria-live="polite">{state==='copied'?'Versión copiada':'Copiar versión conservada'}</span></button>
  {state==='manual'&&<label className="backup-manual">{tr('Copia o texto seleccionado','Copia el texto seleccionado')}<textarea className="field" rows={4} ref={manual} value={text} readOnly/></label>}</>
}
