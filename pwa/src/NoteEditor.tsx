import {reference} from './citation';
import {useEffect,useRef,useState} from 'react';
import {tr} from './i18n';
import type {Hit} from './types';
import {MaterialIcon,useBackDismiss} from './components';
import {pageName} from './works';
import {store,storageCause,hitKey,failureText} from './storage';
import {AlertDialog} from './FolderSheet';
import {keyboardInput,useLayer} from './layers';
import './NoteEditor.css';

const motionDuration=(token:string,fallback:number)=>{const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));return Number.isFinite(value)?value:fallback};
/** The Nota de referencia editor. Lives apart from Gardados so that Resultados and the viewer do not load the whole Archive screen for it. */
export function NoteEditor({hit,onClose,onSaved}:{hit:Hit;onClose:()=>void;onSaved?:(hit:Hit)=>void}){
 const ref=useRef<HTMLDialogElement>(null),[draft,setDraft]=useState(hit.note??''),[original,setOriginal]=useState(hit.note??''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false),[manualCopy,setManualCopy]=useState(false),[ready,setReady]=useState(false),[savedPage,setSavedPage]=useState(false),[confirmDrop,setConfirmDrop]=useState(false),[confirmDelete,setConfirmDelete]=useState(false)
 const excess=Math.max(0,draft.length-4000);
 const key='gdpeto-note-draft:'+hitKey(hit),dirty=draft!==original
 const finish=(done:()=>void)=>{const el=ref.current;
  let copy:HTMLDialogElement|undefined;
  try{if(el&&!keyboardInput()&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof el.animate==='function'){
   const r=el.getBoundingClientRect(),style=getComputedStyle(el),matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform);copy=el.cloneNode(true) as HTMLDialogElement;
   copy.setAttribute('aria-hidden','true');copy.setAttribute('inert','');copy.dataset.noteExit=key;
   copy.querySelectorAll('.m3-dialog-scrim').forEach(n=>n.remove());
   copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
   const sourceFields=el.querySelectorAll('textarea,input');copy.querySelectorAll('textarea,input').forEach((n,i)=>{const original=sourceFields[i] as HTMLInputElement|HTMLTextAreaElement|undefined;if(original)(n as HTMLInputElement|HTMLTextAreaElement).value=original.value});
   Object.assign(copy.style,{position:'fixed',left:`${r.left-matrix.m41}px`,top:`${r.top-matrix.m42}px`,right:'auto',bottom:'auto',width:`${r.width}px`,height:`${r.height}px`,margin:'0',maxWidth:'none',pointerEvents:'none',zIndex:'200',transition:'none',opacity:style.opacity,transform:style.transform});
   document.body.append(copy);const body=copy.querySelector('.note-editor-body'),originalBody=el.querySelector('.note-editor-body');if(body&&originalBody)body.scrollTop=originalBody.scrollTop;
   const ghost=copy;copy.animate([{transform:style.transform},{transform:'translateY(100%)'}],{duration:motionDuration('--motion-handoff',220),easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'}).finished.then(()=>ghost.remove(),()=>ghost.remove());
  }}catch{copy?.remove()}finally{try{if(el?.open)el.close()}finally{done()}}
 }
 useLayer(ref,()=>{},{native:true})
 // If the same note is reopened while its visual copy is leaving, carry its
 // current position into the new modal. The copy never takes input. Register the
 // layer first so it captures the opener before showModal changes focus.
 useEffect(()=>{const el=ref.current,ghosts=Array.from(document.querySelectorAll<HTMLElement>('[data-note-exit]'));
  const ghost=ghosts.find(g=>g.dataset.noteExit===key),top=ghost?.getBoundingClientRect().top;
  ghosts.forEach(g=>g.remove());if(!el)return;el.showModal();
  if(top!==undefined&&!keyboardInput()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   try{const style=getComputedStyle(el),matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform),base=el.getBoundingClientRect().top-matrix.m42;
    el.animate([{transform:`translateY(${top-base}px)`},{transform:'translateY(0)'}],{duration:motionDuration('--motion-note',240),easing:'cubic-bezier(.23,1,.32,1)'});
   }catch{/* Still open and usable if animation is unavailable. */}
  }
 },[key]);
 useEffect(()=>{let alive=true;void store.snapshot().then(data=>{if(!alive)return;setSavedPage(data.hits.some(h=>hitKey(h)===hitKey(hit)));const saved=Object.hasOwn(data.notes,hitKey(hit))?data.notes[hitKey(hit)]:hit.note??'';setOriginal(saved);let pending:string|null=null;try{pending=sessionStorage.getItem(key)}catch{/* storage unavailable */}setDraft(pending??saved);setReady(true)}).catch(e=>{setError(failureText(e));setReady(true)});return()=>{alive=false}},[hit.path,hit.position,hit.pdfPage])
 useEffect(()=>{if(!ready)return;try{if(dirty)sessionStorage.setItem(key,draft);else sessionStorage.removeItem(key)}catch{/* dirty close still protected */}const stop=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',stop);return()=>window.removeEventListener('beforeunload',stop)},[draft,original,ready,key,dirty])
 const drop=()=>{try{sessionStorage.removeItem(key)}catch{/* optional draft */}finish(onClose)}
 const close=()=>{if(dirty){setConfirmDrop(true);return}drop()}
 // Back on the editor behaves like its ✕: unsaved text asks first (NoteRelevance.closeEditor).
 const closeRef=useRef(close);closeRef.current=close;
 useBackDismiss(()=>closeRef.current());
 // F18 (0.6.70): a new note opens with the cursor in it; an existing one is read first.
 useEffect(()=>{if(ready&&!original)document.getElementById('reference-note')?.focus()},[ready]);
 const save=async(text=draft)=>{setBusy(true);setError('');try{await store.saveNote(hit,text);try{sessionStorage.removeItem(key)}catch{/* optional draft */}setOriginal(text);finish(()=>{if(onSaved)onSaved({...hit,note:text});else onClose()})}catch(e){const why=e instanceof Error&&e.message&&!/^[A-Z][a-zA-Z]+Error\b/.test(e.message)?' '+e.message:' '+storageCause();setError((text?tr('Non se puido gardar a nota. Conservamos o texto para que poidas tentalo de novo.','No se pudo guardar la nota. Conservamos el texto para que puedas reintentarlo.'):tr('Non se puido eliminar a nota. Téntao de novo.','No se pudo eliminar la nota. Vuelve a intentarlo.'))+why)}finally{setBusy(false)}}
 return<dialog ref={ref} className="panel note-editor" aria-labelledby="note-editor-title" onCancel={e=>{e.preventDefault();close()}}><header className="toolbar"><button className="icon-button" onClick={close} disabled={busy} aria-label={tr('Pechar nota de referencia','Cerrar nota de referencia')}><MaterialIcon name="close"/></button><h1 id="note-editor-title">{tr('Nota de referencia','Nota de referencia')}</h1><button className="text-button note-save" disabled={busy||!ready||!dirty||excess>0} onClick={()=>void save()}>{tr('Gardar','Guardar')}</button></header><div className="note-editor-body"><div className="panel note-reference"><h2>{hit.title}</h2><p>{pageName(hit)}</p>{hit.savedQuery&&<p className="muted">{tr('Busca','Búsqueda')}: {hit.savedQuery}</p>}<button className="text-button" onClick={()=>void Promise.resolve().then(()=>navigator.clipboard.writeText(reference(hit))).then(()=>setCopied(true)).catch(()=>{setManualCopy(true);setError(tr('Non se puido copiar. Selecciona a referencia para copiala.','No se pudo copiar. Selecciona la referencia para copiarla.'))})}><MaterialIcon name="content_copy" size={18}/>{copied?tr('Referencia copiada','Referencia copiada'):tr('Copiar referencia','Copiar referencia')}</button>{manualCopy&&<label>{tr('Referencia para copiar','Referencia para copiar')}<textarea className="field" readOnly value={reference(hit)} onFocus={e=>e.currentTarget.select()} rows={4}/></label>}</div>{!savedPage&&<p className="small muted">{tr('Ao gardar a nota, esta páxina engadirase a Gardados.','Al guardar la nota, esta página se añadirá a Guardados.')}</p>}<label htmlFor="reference-note" className={'note-label'+(excess?' error':'')}>{tr('A túa nota de referencia','Tu nota de referencia')}</label><textarea id="reference-note" className="field note-field" placeholder={tr('Describe o achado, relaciona nomes ou deixa unha pista para continuar a investigación…','Describe el hallazgo, relaciona nombres o deja una pista para continuar la investigación…')} rows={8} value={draft} disabled={!ready||busy} aria-invalid={excess>0} aria-describedby="note-counter" onChange={e=>setDraft(e.target.value)}/><span role="status" className="sr-only">{excess>0?tr('Superouse o límite de 4000 caracteres.','Se ha superado el límite de 4000 caracteres.'):''}</span><p id="note-counter" className={'small note-counter'+(excess?' error':' muted')}>{excess?tr(`Para gardar, acurta a nota en ${excess} ${excess===1?'carácter':'caracteres'}.`,`Para guardar, acorta la nota en ${excess} ${excess===1?'carácter':'caracteres'}.`):`${draft.length} / 4000`}</p><p className="small muted">{tr('Gárdase neste dispositivo, vinculada á páxina orixinal.','Se guarda en este dispositivo, vinculada a la página original.')}</p>{error&&<p role="alert" className="danger">{error}</p>}{original.trim()&&<button className="text-button danger note-delete" disabled={busy} onClick={()=>setConfirmDelete(true)}><MaterialIcon name="delete_outline" size={20}/>Eliminar nota de referencia</button>}</div>{/* 17 dec (critique F15, Pedro: «Sí, F15»): with unsaved changes, «Gardar» also at thumb height; the keyboard resizes the page, so it sits right above it. The header one stays. */dirty&&ready&&<div className="note-editor-actions"><button type="button" className="button" disabled={busy||excess>0} onClick={()=>void save()}>{tr('Gardar','Guardar')}</button></div>}{confirmDrop&&<AlertDialog title={tr('Descartar os cambios?','¿Descartar los cambios?')} text={original.trim()?tr('A nota de referencia gardada conservarase. Os cambios sen gardar perderanse.','La nota de referencia guardada se conservará. Los cambios sin guardar se perderán.'):tr('Esta nota aínda non se gardou. Perderase o que escribiches.','Esta nota todavía no se ha guardado. Se perderá lo que has escrito.')} confirm={tr('Descartar cambios','Descartar cambios')} dismiss={tr('Seguir editando','Seguir editando')} danger onConfirm={()=>{setConfirmDrop(false);drop()}} onCancel={()=>setConfirmDrop(false)}/>}{confirmDelete&&<AlertDialog title={tr('Eliminar a nota de referencia?','¿Eliminar la nota de referencia?')} text={tr('A páxina seguirá en Gardados.','La página seguirá en Guardados.')} confirm="Eliminar" danger dismiss="Conservar nota" onConfirm={()=>{setConfirmDelete(false);void save('')}} onCancel={()=>setConfirmDelete(false)}/>}</dialog>
}
