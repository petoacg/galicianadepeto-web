import {APP_VERSION} from './version';
import {store} from './storage';
import {backupStatus,type BackupStatus} from './backupReminder';
import {tr} from './i18n';
import {useEffect,useState} from 'react';
import {MaterialIcon, Modal, PageTitle} from './components';
import {Reveal} from './Moves';
import {AdminKeyForm, AdminSection, useAdminTaps} from './Recomendacions';
import {chooseTheme,theme,type Theme} from './theme';
import {historyOn,setHistoryOn} from './readingHistory';
import legalEs from './legal.json';
import legalGl from './legal_gl.json';
import {chooseLang,lang} from './i18n';
import {openInstall,installOfferSupported,installOfferOn,setInstallOfferOn} from './installState';
import {checkForUpdate,subscribeUpdate,updateState} from './updates';
import {fullscreenSupported,fullscreenOfferOn,setFullscreenOffer,installedApp,enterFullscreen,exitFullscreen} from './Fullscreen';

function Source({title,url}:{title:string;url:string}) {
  return <a className="native-source" href={url} target="_blank" rel="noopener noreferrer"><span>{title}</span><MaterialIcon name="open_in_new" size={18}/></a>;
}
/** A way to look for a new version by hand; the app also looks by itself on coming back to it. */
function UpdateRow({onVersion}:{onVersion:()=>void}) {
  const [state,setState]=useState(updateState);
  useEffect(()=>subscribeUpdate(()=>setState(updateState())),[]);
  const status={
    idle:tr(`Actualízase soa cando pode facelo sen interromperte.`,`Se actualiza sola cuando puede hacerlo sin interrumpirte.`),
    checking:'Buscando…',
    latest:tr('Xa tes a última versión.','Ya tienes la última versión.'),
    ready:tr('Actualizarase automaticamente cando sexa seguro.','Se actualizará automáticamente cuando sea seguro.'),
    error:tr('Non se puido comprobar. Mira a conexión e téntao de novo.','No se pudo comprobar. Mira la conexión y vuelve a intentarlo.'),
  }[state];
  return <div className="about-row about-update"><span><strong>{tr('Actualizacións','Actualizaciones')}</strong><button className="about-version" onClick={onVersion}>Versión web instalable {APP_VERSION}</button><small role="status">{status}</small></span>
    <button className="m3-outlined-button" aria-busy={state==='checking'} onClick={()=>void checkForUpdate(true)}>Comprobar</button></div>;
}
/** «Última copia» and, discreetly, whether saved items are missing from every copy. Read from the stored data; nothing is written. */
function useBackupStatus():BackupStatus{
  const [status,setStatus]=useState<BackupStatus>({last:null,pending:null});
  useEffect(()=>{let live=true;const read=()=>{void store.preferences().then(p=>{if(live)setStatus(backupStatus(p))}).catch(()=>{/* without the data, no reminder */})};read();const off=store.subscribe(read);return()=>{live=false;off()}},[]);
  return status;
}
/** Copies a short report (version, browser, recent errors) that someone can paste into a message. */
function ErrorReportRow() {
  const [status,setStatus]=useState('');
  const copy=async()=>{
    const {copyText,errorReport}=await import('./errorReport');
    const report=errorReport({lang:lang(),theme:theme(),installed:installedApp(),history:historyOn(),fontSize:getComputedStyle(document.documentElement).fontSize});
    setStatus(await copyText(report)?tr('Informe copiado. Pégao nunha mensaxe.','Informe copiado. Pégalo en un mensaje.'):tr('Non se puido copiar. Téntao de novo.','No se pudo copiar. Vuelve a intentarlo.'));
  };
  return <div className="about-row about-update"><span><strong>{tr('Informe de erro','Informe de error')}</strong><small role="status">{status||tr('Versión, navegador e últimos erros. Non leva os teus gardados nin as túas buscas.','Versión, navegador y últimos errores. No lleva tus guardados ni tus búsquedas.')}</small></span>
    <button className="m3-outlined-button" onClick={()=>void copy()}>{tr('Copiar informe de erro','Copiar informe de error')}</button></div>;
}
export function About({onBack,onLegal,onHistory,onBackup,onSearchHelp}:{onBack:()=>void;onLegal:()=>void;onHistory:()=>void;onBackup:()=>void;onSearchHelp:()=>void}) {
  const [isFull,setIsFull]=useState(()=>!!document.fullscreenElement);
  const admin=useAdminTaps();
  useEffect(()=>{const on=()=>setIsFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',on);return()=>document.removeEventListener('fullscreenchange',on)},[]);
  const [other,setOther]=useState(false),[fullscreenError,setFullscreenError]=useState(''),[offerOn,setOfferOn]=useState(fullscreenOfferOn),[installOn,setInstallOn]=useState(installOfferOn),[current,setCurrent]=useState<Theme>(theme),[keepHistory,setKeepHistory]=useState(historyOn);
  const backup=useBackupStatus();
  const blocked=()=>setFullscreenError(tr('O navegador non permitiu activala.','El navegador no permitió activarla.'));
  return <><PageTitle title={tr('Axustes','Ajustes')} onBack={onBack}/><div className="native-about">
    <section className="about-group"><h2>Preferencias</h2>
    <details className="about-preference folds"><summary>Idioma <small>{lang()==='gl'?'Galego':'Español'}</small></summary><div className="about-disclosure fold"><div className="about-disclosure-inner"><div className="about-language-chips" role="group" aria-label={tr('Idioma da aplicación','Idioma de la aplicación')}>
      {([['gl','Galego'],['es','Español']] as const).map(([code,label])=><button key={code} type="button" aria-pressed={lang()===code} className={'select-chip'+(lang()===code?' selected':'')} onClick={()=>chooseLang(code)}>{lang()===code&&<MaterialIcon name="check" size={18}/>}{label}</button>)}
    </div></div></div></details>
    <details className="about-preference folds"><summary>Tema <small>{current==='system'?tr('Como o teléfono','Como el teléfono'):current==='light'?'Claro':tr('Escuro','Oscuro')}</small></summary><div className="about-disclosure fold"><div className="about-disclosure-inner"><div className="about-language-chips" role="group" aria-label={'Tema'}>
      {([['system',tr('Como o teléfono','Como el teléfono')],['light','Claro'],['dark',tr('Escuro','Oscuro')]] as const).map(([code,label])=><button key={code} type="button" aria-pressed={current===code} className={'select-chip'+(current===code?' selected':'')} onClick={()=>{chooseTheme(code);setCurrent(code)}}>{current===code&&<MaterialIcon name="check" size={18}/>}{label}</button>)}
    </div><p className="about-note">{tr('Os controis do visor seguen o tema. O papel conserva a súa cor.','Los controles del visor siguen el tema. El papel conserva su color.')}</p></div></div></details></section>
    <section className="about-group"><h2>{tr('Os teus datos','Tus datos')}</h2>
      <label className="m3-switch-row about-row"><span><strong>{tr('Anotar as obras que abro','Anotar las obras que abro')}</strong><small>{tr('Xunto ás túas buscas, só neste navegador. Non entra na copia dos teus datos.','Junto a tus búsquedas, solo en este navegador. No entra en la copia de tus datos.')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={keepHistory} onChange={e=>{setHistoryOn(e.target.checked);setKeepHistory(e.target.checked)}}/></label>
      <button className="about-row about-link" onClick={onHistory}><span><strong>{tr('Ver o historial','Ver el historial')}</strong></span><MaterialIcon name="chevron_right"/></button>
      <button className="about-row about-link" onClick={onBackup}><span><strong>{tr('Copia dos teus datos','Copia de tus datos')}</strong><small>{tr('Garda un ZIP coas túas páxinas, cartafoles e notas, ou restáurao. Os datos só viven neste navegador.','Guarda un ZIP con tus páginas, carpetas y notas, o restáuralo. Los datos solo viven en este navegador.')}</small>{backup.last&&<small className="about-backup-last">{backup.last}</small>}{backup.pending&&<small className="about-backup-pending">{backup.pending}</small>}</span><MaterialIcon name="chevron_right"/></button>
    </section>
    <section className="about-group"><h2>Aplicación</h2>
    <details className="about-preference folds"><summary><span>{tr('Axuda e navegación','Ayuda y navegación')}<small>{tr('Buscar, explorar, ler e gardar','Buscar, explorar, leer y guardar')}</small></span></summary><div className="about-disclosure fold"><div className="about-disclosure-inner">
      <p className="about-note">{tr('Busca texto recoñecido; en Explorar percorres publicacións; Gardados reúne as túas páxinas, notas e cartafoles. No visor, a Mesa de traballo actúa sobre a páxina aberta.','Busca texto reconocido; en Explorar recorres publicaciones; Guardados reúne tus páginas, notas y carpetas. En el visor, la Mesa de trabajo actúa sobre la página abierta.')}</p>
      <p className="about-note">{tr('Co teclado: Alt+1 Buscar · Alt+2 Explorar · Alt+3 Gardados.','Con teclado: Alt+1 Buscar · Alt+2 Explorar · Alt+3 Guardados.')}</p>
      <button type="button" className="text-button" onClick={onSearchHelp}>{tr('Como funciona a busca','Cómo funciona la búsqueda')}</button>
    </div></div></details>
    <UpdateRow onVersion={admin.tap}/>
    <details className="about-shortcuts folds"><summary>{tr('Atallos de teclado','Atajos de teclado')}</summary><div className="fold"><div><small className="about-shortcuts-note">{tr('No visor. Pasar de páxina só co zoom no mínimo.','En el visor. Pasar de página solo con el zoom al mínimo.')}</small>
      <div className="about-row"><span><strong>{tr('Pasar de páxina','Pasar de página')}</strong></span><span className="about-keys"><kbd>←</kbd><kbd>→</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Ampliar e reducir','Ampliar y reducir')}</strong></span><span className="about-keys"><kbd>+</kbd><kbd>−</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Buscar no documento','Buscar en el documento')}</strong></span><span className="about-keys"><kbd>/</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Agochar ou amosar as barras','Ocultar o mostrar las barras')}</strong></span><span className="about-keys"><kbd>Intro</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Pechar o que está aberto','Cerrar lo que está abierto')}</strong></span><span className="about-keys"><kbd>Esc</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Coincidencia seguinte / anterior','Coincidencia siguiente / anterior')}</strong></span><span className="about-keys"><kbd>n</kbd><kbd>p</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Gardar ou quitar de Gardados','Guardar o quitar de Guardados')}</strong></span><span className="about-keys"><kbd>s</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Abrir texto OCR','Abrir texto OCR')}</strong></span><span className="about-keys"><kbd>t</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Pantalla completa','Pantalla completa')}</strong></span><span className="about-keys"><kbd>f</kbd></span></div>
      <div className="about-row"><button type="button" className="text-button" onClick={()=>window.dispatchEvent(new Event('gdpeto-open-shortcuts'))}>{tr('Ver todos os atallos','Ver todos los atajos')}</button><span className="about-keys"><kbd>?</kbd></span></div>
    </div></div></details>
      {!installedApp()&&<div className="about-row"><span><strong>{'Instalar GdPeto'}</strong><small>{tr('Como unha app, coa súa icona.','Como una app, con su icono.')}</small></span><button className="m3-outlined-button" onClick={openInstall}>{'Instalar'}</button></div>}
      {installOfferSupported()&&<label className="m3-switch-row about-row"><span><strong>{tr('Lembrarme instalala','Recordarme instalarla')}</strong><small>{tr('Unha franxa arriba e un aviso ao abrir a aplicación.','Una franja arriba y un aviso al abrir la aplicación.')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={installOn} onChange={e=>{setInstallOfferOn(e.target.checked);setInstallOn(e.target.checked)}}/></label>}
      {fullscreenSupported()&&!installedApp()&&<div className="about-row"><span><strong>{'Pantalla completa'}</strong><small>{fullscreenError||(isFull?tr('Agora as barras do navegador están agochadas.','Ahora las barras del navegador están ocultas.'):tr('Agocha as barras do navegador.','Oculta las barras del navegador.'))}</small></span><button className="m3-outlined-button" onClick={()=>{setFullscreenError('');if(isFull){void exitFullscreen();return}void enterFullscreen().then(ok=>{if(!ok)blocked()}).catch(blocked)}}>{isFull?tr('Saír','Salir'):'Activar'}</button></div>}
      {fullscreenSupported()&&<label className="m3-switch-row about-row"><span><strong>{tr('Ofrecer pantalla completa ao abrir','Ofrecer pantalla completa al abrir')}</strong><small>{tr('Os botóns da app conservan a pantalla completa. Un xesto do sistema pode pechala.','Los botones de la app mantienen la pantalla completa. Un gesto del sistema puede cerrarla.')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={offerOn} onChange={e=>{setFullscreenOffer(e.target.checked);setOfferOn(e.target.checked)}}/></label>}
    <AdminSection/>
    {admin.asking&&<Modal title="Modo admin" onClose={admin.close}><AdminKeyForm onDone={admin.close}/></Modal>}
    <details className="folds"><summary>Acerca de</summary><div className="fold"><div>
    <section className="about-identity"><p className="about-name">Galiciana de Peto</p><p className="about-tagline">{tr('Galiciana, de peto.','Galiciana, de bolsillo.')}</p>
    <p>{tr('Unha aplicación independente para consultar documentos e organizar os teus achados. Non é unha aplicación oficial da Xunta de Galicia.','Una aplicación independiente para consultar documentos y organizar tus hallazgos. No es una aplicación oficial de la Xunta de Galicia.')}</p></section>
    <button className="about-row about-link" onClick={onLegal}><strong>{tr('Aviso legal e licenza','Aviso legal y licencia')}</strong><MaterialIcon name="chevron_right"/></button>
    <ErrorReportRow/>
    <section className="about-group"><h2>{tr('Fontes dos documentos e datos','Fuentes de los documentos y datos')}</h2>
    <Source title="Biblioteca Dixital de Galicia" url="https://biblioteca.galiciana.gal"/>
    <Source title="Galiciana Patrimonio Dixital" url="https://www.galiciana.gal/arpadhub/es/inicio/inicio.do"/>
    <Source title={tr('Datos abertos de Galiciana','Datos abiertos de Galiciana')} url="https://datos-abertos.galiciana.gal/arpad-bibdix-lod/"/>
    <p className="about-source-note">{tr('Estas ligazóns ábrense no teu navegador.','Estos enlaces se abren en tu navegador.')}</p>
    <button className="text-button" onClick={()=>setOther(!other)}>{other?tr('Ocultar outros recursos','Ocultar otros recursos'):tr('Outros recursos de investigación','Otros recursos de investigación')}</button>
    <Reveal open={other}>
      <Source title="Galiciana Arquivo Dixital" url="https://arquivo.galiciana.gal/arpadweb/es/inicio/inicio.do"/>
      <Source title="Memoria e Concordia" url="https://memoriaeconcordia.galiciana.gal/es"/>
      <Source title="Prensa histórica galega" url="https://prensahistorica.galiciana.gal/es"/>
      <Source title="Hispana" url="https://hispana.mcu.es"/>
      <Source title="Europeana" url="https://www.europeana.eu"/>
      <Source title="Digital Public Library of America" url="https://dp.la"/>
    </Reveal></section></div></div></details></section>
  </div></>;
}
export function Legal({onBack}:{onBack:()=>void}) {
  return <div className="native-legal-screen"><PageTitle title={'Aviso legal'} onBack={onBack}/><article className="native-legal">
    {(lang()==='gl'?legalGl:legalEs).map((paragraph,index)=>{
      const heading=index<2||/^[1-4]\. .+/.test(paragraph);
      return index===0?null:index===1?<h2 key={index} className="legal-title">{paragraph}</h2>:heading?<h2 key={index}>{paragraph}</h2>:<p key={index}>{paragraph}</p>;
    })}
    <Source title={tr('Consultar a licenza GPL-3.0','Consultar la licencia GPL-3.0')} url="https://www.gnu.org/licenses/gpl-3.0.html"/>
    <Source title={'Aviso legal de Galiciana'} url="https://biblioteca.galiciana.gal/es/contenido/avisolegal.do"/>
  </article></div>;
}
