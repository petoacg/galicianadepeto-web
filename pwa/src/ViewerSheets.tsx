import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {original} from './api';
import {reference} from './citation';
import {MaterialIcon,Status} from './components';
import {BottomSheet} from './FolderSheet';
import {enterFullscreen,exitFullscreen,fullscreenSupported} from './Fullscreen';
import {tr} from './i18n';
import {tryAgain} from './network';
import {adminKey,type Reco} from './recoData';
import type {Hit} from './types';
import {appLink,pdfUrl} from './viewerHelpers';
import {pageName,pageNumber,printedLabel,type WorkPage} from './works';

export function Miniature({raster,width,className}:{raster:HTMLCanvasElement;width?:number;className?:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useLayoutEffect(()=>{ref.current?.getContext('2d')?.drawImage(raster,0,0)},[raster]);
 return <canvas aria-hidden="true" ref={ref} width={raster.width} height={raster.height} style={{width}} className={className}/>;
}

export interface EstoxoSheetProps {
 kitName:string;
 penName:string;
 hit:Hit;
 fullHit:Hit;
 sourceHit:Hit;
 pdfOnly:boolean;
 canInk:boolean;
 hasInk:boolean;
 marksHidden:boolean;
 savedNote:boolean;
 inFolders:boolean;
 busy:boolean;
 actionIcon:(name:string,filled?:boolean)=>ReactNode;
 printedOf:(position:number)=>string|undefined;
 kitHandoff:(el:HTMLElement)=>void;
 highlight:()=>void;
 copySource:()=>void;
 copyText:(text:string)=>Promise<unknown>;
 notify:(msg:string)=>void;
 startCrop:()=>void;
 runDownload:(kind:'JPEG'|'PDF')=>Promise<void>;
 onClose:()=>void;
 onOpenNote:()=>void;
 onOpenFolders:()=>void;
 onOpenText:()=>void;
 onOpenDownload:()=>void;
 onOpenStory:()=>void;
 onFit:()=>void;
 onToggleMarksHidden:()=>void;
}

export function ViewerEstoxoSheet(p:EstoxoSheetProps){
 const {actionIcon}=p;
 return <BottomSheet label={p.kitName} onClose={p.onClose}>{close=><div className="estoxo">
  <div className="estoxo-head"><h2>{p.kitName}</h2><button className="icon-button" aria-label={tr('Pechar','Cerrar')} onClick={close}>{actionIcon('close')}</button></div>
  <p className="estoxo-group-label" id="estoxo-page">{tr('Na páxina','En la página')}</p>
  <div className="estoxo-grid" role="group" aria-labelledby="estoxo-page">
   <button className={'viewer-action-tile'+(p.hasInk?' ink':'')} disabled={!p.canInk} onClick={p.highlight}>{actionIcon('edit',false)}<span>{p.penName}</span></button>
   <button type="button" className={'viewer-action-tile'+(p.savedNote?' on':'')} onClick={e=>{p.kitHandoff(e.currentTarget);p.onClose();p.onOpenNote()}} aria-label={'Nota de referencia'}>{/* 13 dec F13: the same Nota icon as in the results. */actionIcon('notes',false)}<span>{'Nota'}</span></button>
   <button type="button" className={'viewer-action-tile'+(p.inFolders?' on':'')} onClick={e=>{p.kitHandoff(e.currentTarget);p.onClose();p.onOpenFolders()}} aria-label={p.inFolders?tr('Cartafol: organizar (xa está nun cartafol)','Carpeta: organizar (ya está en una carpeta)'):tr('Cartafol: organizar en cartafoles','Carpeta: organizar en carpetas')}>{actionIcon('folder',p.inFolders)/* 9 dec: the state is the filled folder too, not only the tile colour */}<span>{tr('Cartafol','Carpeta')}</span></button>
   <button className="viewer-action-tile" aria-label="Recortar fragmento" disabled={!p.canInk} onClick={()=>{p.onClose();p.startCrop()}}>{actionIcon('crop')}<span>Recortar</span></button>
   <button className="viewer-action-tile" disabled={!p.canInk} onClick={()=>{p.onClose();p.onFit()}}>{actionIcon('crop_free',false)}<span>{tr('Axustar','Ajustar')}</span></button>
   {p.hasInk?<button type="button" className={'viewer-action-tile'+(p.marksHidden?'':' on')} aria-pressed={!p.marksHidden} onClick={()=>{p.onClose();p.onToggleMarksHidden()}} aria-label={tr('Amosar os meus subliñados','Mostrar mis subrayados')}>{actionIcon('visibility',!p.marksHidden)}<span>{p.marksHidden?tr('Subliñados ocultos','Subrayados ocultos'):tr('Subliñados á vista','Subrayados a la vista')}</span></button>:null}
  </div>
  <p className="estoxo-group-label" id="estoxo-out">{tr('Texto e saída','Texto y salida')}</p>
  <div className="estoxo-grid" role="group" aria-labelledby="estoxo-out">
   <button className="viewer-action-tile" onClick={e=>{p.kitHandoff(e.currentTarget);p.onClose();p.onOpenText()}}>{actionIcon('text_snippet')}<span>{tr('Ler texto','Leer texto')}</span></button>
   <button className="viewer-action-tile" onClick={p.copySource}>{actionIcon('content_copy')}<span>Copiar referencia</span></button>
   <button className="viewer-action-tile" disabled={p.busy||!p.canInk} aria-label={tr('Descargar páxina','Descargar página')} onClick={()=>{p.onClose();if(p.pdfOnly)void p.runDownload('PDF');else p.onOpenDownload()}}>{actionIcon('download')}<span>Descargar</span></button>
   <button type="button" className="viewer-action-tile" onClick={()=>{p.onClose();if(!navigator.share){void p.copyText(appLink());return}void navigator.share({title:`${p.hit.title}, ${pageName({...p.fullHit,label:p.pdfOnly?p.fullHit.label:p.printedOf(p.hit.position)??printedLabel(p.hit.label)})}`,text:reference(p.sourceHit),url:appLink()}).catch(error=>{if(error?.name==='AbortError')return;void Promise.resolve().then(()=>navigator.clipboard.writeText(`${reference(p.sourceHit)}\n${appLink()}`)).then(()=>p.notify(tr('Non se puido compartir. Ligazón e referencia copiadas.','No se pudo compartir. Enlace y referencia copiados.'))).catch(()=>p.notify(tr('Non se puido compartir. Podes copiar a referencia desde a nota.','No se pudo compartir. Puedes copiar la referencia desde la nota.')))})}} aria-label={tr('Compartir páxina','Compartir página')} aria-description={typeof navigator.share!=='function'?tr('Copia a ligazón','Copia el enlace'):undefined}>{actionIcon('share')}<span>{'Compartir'}</span></button>
   <button type="button" className="viewer-action-tile" disabled={p.busy||!p.canInk} onClick={()=>{p.onClose();p.onOpenStory()}} aria-label={tr('Compartir como historia (9:16)','Compartir como historia (9:16)')}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M9.5 6.5h5M9.5 17.5h5"/></svg><span>{tr('Historia','Historia')}</span></button>
  </div>
  {!p.canInk&&<p role="status">{tr('As ferramentas de imaxe precisan que cargue a páxina.','Las herramientas de imagen necesitan que cargue la página.')}</p>}
 </div>}</BottomSheet>;
}

export interface ActionsSheetProps {
 hit:Hit;
 fullHit:Hit;
 sourceHit:Hit;
 pages:WorkPage[];
 pdfOnly:boolean;
 saveError:string;
 zoom:number;
 count:number;
 marks:boolean;
 recoHere:boolean;
 reco?:Reco;
 zoneIndex:number;
 guideOpen:boolean;
 info:boolean;
 help:boolean;
 fineMouse:boolean;
 actionIcon:(name:string,filled?:boolean)=>ReactNode;
 zoomFromMenu:(target:number)=>void;
 startMarking:()=>void;
 copySource:()=>void;
 change:(position:number)=>void;
 onQuiet:(quiet:boolean)=>void;
 onToggleMarks:(checked:boolean)=>void;
 onToggleGuide:()=>void;
 onToggleInfo:()=>void;
 onToggleHelp:()=>void;
 onClose:()=>void;
}

export function ViewerActionsSheet(p:ActionsSheetProps){
 const {actionIcon}=p;
 const currentLabel=p.pages.find(pg=>pg.position===p.hit.position)?.label;
 const extraLabel=currentLabel&&!printedLabel(currentLabel)&&!/^P[áa][gx]\.?\s*\d+$/.test(currentLabel.trim())?` · ${currentLabel.trim().replace(/^\[(.*)\]$/,'$1')}`:'';
 return <BottomSheet label={tr('Lectura e fonte','Lectura y fuente')} onClose={p.onClose}>{close=><div className="viewer-actions">
  <div className="estoxo-head"><h2 className="viewer-actions-title">{tr('Lectura e fonte','Lectura y fuente')}</h2><button type="button" className="icon-button" aria-label={tr('Pechar','Cerrar')} onClick={close}>{actionIcon('close')}</button></div>
  <Status error={p.saveError}/>
  {!p.pdfOnly&&<div className="viewer-quick-zoom" role="group" aria-label={tr('Ampliación','Ampliación')}><button className="icon-button" onClick={()=>p.zoomFromMenu(p.zoom/1.3)} disabled={p.zoom<=1} aria-label={tr('Afastar','Alejar')}>{actionIcon('zoom_out')}</button><button className="text-button" onClick={()=>p.zoomFromMenu(1)}>{tr('Axustar','Ajustar')}</button><button className="icon-button" onClick={()=>p.zoomFromMenu(p.zoom*1.3)} disabled={p.zoom>=8} aria-label={tr('Achegar','Acercar')}>{actionIcon('zoom_in')}</button><span>{Math.round(p.zoom*100)} %</span></div>}
  {p.pdfOnly&&<a className="viewer-action-tile" href={pdfUrl(p.pages[0]?.imageId||p.hit.imageId||undefined,p.hit.path)+(p.hit.pdfPage&&p.hit.pdfPage>1?`#page=${p.hit.pdfPage}`:'')} target="_blank" rel="noopener noreferrer" aria-label={tr('Abrir o PDF en Galiciana','Abrir el PDF en Galiciana')}>{actionIcon('open_in_new')}<span>{tr('Abrir PDF orixinal','Abrir PDF original')}</span></a>}
  {(fullscreenSupported()||document.fullscreenElement)&&<button className="destination" onClick={()=>{p.onClose();void(document.fullscreenElement?exitFullscreen():enterFullscreen())}}><span className="viewer-action-icon">{actionIcon(document.fullscreenElement?'fullscreen_exit':'fullscreen')}</span><span><strong>{document.fullscreenElement?tr('Saír de pantalla completa','Salir de pantalla completa'):'Pantalla completa'}</strong></span></button>}
  {adminKey()&&!p.pdfOnly&&<button className="destination" onClick={p.startMarking}><span className="viewer-action-icon">{actionIcon('crop_free',false)}</span><span><strong>{tr('Sinalar para Recomendacións','Señalar para Recomendaciones')}</strong><small>{tr('Marca zonas e comentarios. Só no modo admin.','Marca zonas y comentarios. Solo en modo admin.')}</small></span></button>}
  {p.count>0&&<label className="destination viewer-switch-row"><span className="viewer-action-icon">{actionIcon('visibility')}</span><span><strong>{tr('Amosar coincidencias','Mostrar coincidencias')}</strong><small>{tr('Apágao para ler o orixinal limpo; a busca segue aí','Apágalo para leer el original limpio; la búsqueda sigue ahí')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={p.marks} onChange={e=>p.onToggleMarks(e.target.checked)}/></label>}
  {p.recoHere&&!!p.reco?.zones[p.zoneIndex]?.text&&<button className="destination" onClick={()=>{p.onToggleGuide();p.onClose()}}><span className="viewer-action-icon">{actionIcon('notes')}</span><span><strong>{p.guideOpen?tr('Ocultar comentario','Ocultar comentario'):tr('Mostrar comentario','Mostrar comentario')}</strong></span></button>}
  <button className="destination" onClick={p.onToggleInfo} aria-expanded={p.info}><span className="viewer-action-icon">{actionIcon('info')}</span><span><strong>{tr('Datos da publicación','Datos de la publicación')}</strong><small>{p.info?'Ocultar información':tr('Título, páxina e fonte','Título, página y fuente')}</small></span></button>
  <div className={'viewer-bibliography-wrap'+(p.info?' open':'')}><div><div className="viewer-bibliography"><p>{p.hit.title||tr('Título non dispoñible','Título no disponible')}</p><p>{tr('Numeración segundo Galiciana','Numeración según Galiciana')}: {pageName(p.sourceHit)}{extraLabel}</p><p>{tr('Fonte: Galiciana · Biblioteca Dixital de Galicia','Fuente: Galiciana · Biblioteca Dixital de Galicia')}</p><button className="text-button" onClick={p.copySource}>Copiar referencia</button></div></div></div>
  {!p.pdfOnly&&<a className="destination" href={original(p.fullHit)} target="_blank" rel="noopener noreferrer"><span className="viewer-action-icon">{actionIcon('open_in_new')}</span><span><strong>{tr('Abrir orixinal en Galiciana','Abrir original en Galiciana')}</strong><small>{tr('Ábrese no navegador','Se abre en el navegador')}</small></span></a>}
  {/* 20 dec: the gestures left Axustes and live here, where the page is read; the loupe goes first, the one a reader would not guess. */}
  {!p.pdfOnly&&<><button className="destination viewer-help-toggle" onClick={p.onToggleHelp} aria-expanded={p.help} aria-controls="viewer-help"><span className="viewer-action-icon">{actionIcon('help_outline',false)}</span><span><strong>{tr('Axuda','Ayuda')}</strong><small>{p.fineMouse?tr('Achegar e pasar de páxina','Acercar y pasar de página'):tr('Lupa de lectura, achegar e pasar de páxina','Lupa de lectura, acercar y pasar de página')}</small></span></button><div className={'viewer-bibliography-wrap'+(p.help?' open':'')} id="viewer-help"><div><dl className="viewer-help">{!p.fineMouse&&<><dt>{'Lupa de lectura'}</dt><dd>{tr('Mantén o dedo quedo sobre a páxina: unha lupa amplía o que tes debaixo e vai co dedo. Ao levantalo, desaparece.','Mantén el dedo quieto sobre la página: una lupa amplía lo que tienes debajo y sigue al dedo. Al levantarlo, desaparece.')}</dd></>}<dt>{tr('Achegar','Acercar')}</dt><dd>{p.fineMouse?tr('Ctrl e a roda do rato, ou as teclas + e −.','Ctrl y la rueda del ratón, o las teclas + y −.'):tr('Belisca ou toca dúas veces a páxina.','Pellizca o toca dos veces la página.')}</dd><dt>{tr('Pasar de páxina','Pasar de página')}</dt><dd>{p.fineMouse?tr('Frechas ← e →, co zoom no mínimo.','Flechas ← y →, con el zoom al mínimo.'):tr('Desliza o dedo cara aos lados, co zoom no mínimo.','Desliza el dedo hacia los lados, con el zoom al mínimo.')}</dd></dl></div></div></>}
  {!p.pdfOnly&&<details className="viewer-browser-controls folds"><summary>{tr('Outros controis de lectura','Otros controles de lectura')}<MaterialIcon name="expand_more"/></summary><div className="fold"><div><button className="text-button" onClick={()=>{p.onClose();p.onQuiet(true)}}>{tr('Lectura sen controis','Lectura sin controles')}</button><label>{tr('Ir á páxina','Ir a página')}<select value={p.hit.position} onChange={e=>{p.change(+e.target.value);p.onClose()}}>{p.pages.length?p.pages.map(pg=><option key={pg.position} value={pg.position}>{pg.position} / {p.pages.length}</option>):<option>{p.hit.position}</option>}</select></label></div></div></details>}
 </div>}</BottomSheet>;
}

export interface TextSheetProps {
 hit:Hit;
 pdfOnly:boolean;
 textNow?:{text?:string;failed?:boolean};
 copyState:'idle'|'done'|'failed';
 onCopy:()=>Promise<void>;
 onRetry:()=>void;
 onClose:()=>void;
}

export function ViewerTextSheet({hit,pdfOnly,textNow,copyState,onCopy,onRetry,onClose}:TextSheetProps){
 return <BottomSheet label={tr(`Texto da páxina ${pageNumber(hit)}`,`Texto de la página ${pageNumber(hit)}`)} onClose={onClose} tall>{close=><div className="viewer-text-sheet">
  <div className="viewer-text-head"><div><h2>{tr(`Texto da páxina ${pageNumber(hit)}`,`Texto de la página ${pageNumber(hit)}`)}</h2><p>{hit.title||'Documento'}</p></div><button type="button" className="icon-button" aria-label={tr('Pechar texto','Cerrar texto')} onClick={close}><MaterialIcon name="close"/></button></div>
  {!!textNow?.text&&<div className="viewer-text-copy"><button type="button" className="text-button" onClick={()=>void onCopy()}><MaterialIcon name="content_copy" size={18}/>{'Copiar texto'}</button><span className="small muted" role="status">{copyState==='done'?'Texto copiado':copyState==='failed'?tr('Non se puido copiar. Podes seleccionar o texto.','No se pudo copiar. Puedes seleccionar el texto.'):' '}</span></div>}
  <hr/>
  {!textNow?<><div className="m3-linear-progress"/><p className="viewer-text-status">{tr('Cargando o texto…','Cargando texto…')}</p></>
   :textNow.failed?<><p className="viewer-text-status" role="alert">{tr('Non se puido cargar o texto desta páxina.','No se pudo cargar el texto de esta página.')+' '+tryAgain()}</p><button type="button" className="m3-text-button" onClick={onRetry}>Reintentar</button></>
   :<>{!!textNow.text&&!pdfOnly&&<p className="small muted ocr-note">{tr('Texto recoñecido automaticamente: pode ter erros. Compara co orixinal antes de citalo.','Texto reconocido automáticamente: puede tener errores. Compáralo con el original antes de citarlo.')}</p>}<p className="ocr-text" lang={textNow.text?'':undefined}>{textNow.text||(pdfOnly?tr('Esta páxina do PDF non contén texto seleccionable.','Esta página del PDF no contiene texto seleccionable.'):tr('Esta páxina non ten texto recoñecido dispoñible.','Esta página no tiene texto reconocido disponible.'))}</p></>}
 </div>}</BottomSheet>;
}
