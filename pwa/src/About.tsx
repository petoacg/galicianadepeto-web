import {APP_VERSION} from './version';
import {tr} from './i18n';
import {useEffect,useState} from 'react';
import {MaterialIcon, Modal, PageTitle} from './components';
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
  return <a className="native-source" href={url} target="_blank" rel="noopener noreferrer"><span>{title}</span><MaterialIcon name="open_in_new" size={20}/></a>;
}
/** A way to look for a new version by hand; the app also looks by itself on coming back to it. */
function UpdateRow() {
  const [state,setState]=useState(updateState);
  useEffect(()=>subscribeUpdate(()=>setState(updateState())),[]);
  const status={
    idle:tr(`A app tamén mira soa cando volves a ela.`,`La app también mira sola cuando vuelves a ella.`),
    checking:tr('Buscando…','Buscando…'),
    latest:tr('Xa tes a última versión.','Ya tienes la última versión.'),
    ready:tr('Hai unha versión nova lista.','Hay una versión nueva lista.'),
    error:tr('Non se puido comprobar. Mira a conexión e téntao de novo.','No se pudo comprobar. Mira la conexión y vuelve a intentarlo.'),
  }[state];
  const ready=state==='ready';
  // The button keeps the width of its longest label, so the row never shifts when it changes.
  return <section className="about-group"><h2>{tr('Actualizacións','Actualizaciones')}</h2>
    <div className="about-row about-update"><span><strong>{tr('Comprobar se hai versión nova','Comprobar si hay versión nueva')}</strong><small role="status">{status}</small></span>
      <button className={ready?'m3-filled-button':'m3-outlined-button'} aria-busy={state==='checking'} onClick={()=>{if(ready)window.dispatchEvent(new Event('gdpeto-ask-update'));else void checkForUpdate(true)}}>
        <span className="stack-label">{/* 13 dec F18: «Buscar» is the app's search; here it checks. */}<span aria-hidden="true">{tr('Actualizar','Actualizar')}</span><span aria-hidden="true">{tr('Comprobar','Comprobar')}</span><span>{ready?tr('Actualizar','Actualizar'):tr('Comprobar','Comprobar')}</span></span>
      </button></div>
  </section>;
}
export function About({onBack,onLegal,onHistory,onBackup}:{onBack:()=>void;onLegal:()=>void;onHistory:()=>void;onBackup:()=>void}) {
  const [isFull,setIsFull]=useState(()=>!!document.fullscreenElement);
  const admin=useAdminTaps();
  useEffect(()=>{const on=()=>setIsFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',on);return()=>document.removeEventListener('fullscreenchange',on)},[]);
  const [other,setOther]=useState(false),[fullscreenError,setFullscreenError]=useState(''),[offerOn,setOfferOn]=useState(fullscreenOfferOn),[installOn,setInstallOn]=useState(installOfferOn),[current,setCurrent]=useState<Theme>(theme),[keepHistory,setKeepHistory]=useState(historyOn);
  const blocked=()=>setFullscreenError(tr('O navegador non permitiu activala.','El navegador no permitió activarla.'));
  return <><PageTitle title={tr('Axustes','Ajustes')} onBack={onBack}/><div className="native-about">
    {/* Two parts: the settings themselves, then what the app is and where its documents come from. */}
    <section className="about-group"><h2>{tr('Idioma','Idioma')}</h2><div className="about-language-chips" role="group" aria-label={tr('Idioma da aplicación','Idioma de la aplicación')}>
      {([['gl','Galego'],['es','Español']] as const).map(([code,label])=><button key={code} type="button" aria-pressed={lang()===code} className={'select-chip'+(lang()===code?' selected':'')} onClick={()=>chooseLang(code)}>{lang()===code&&<MaterialIcon name="check" size={18}/>}{label}</button>)}
    </div></section>
    <section className="about-group"><h2>{tr('Tema','Tema')}</h2><div className="about-language-chips" role="group" aria-label={tr('Tema','Tema')}>
      {([['system',tr('Como o teléfono','Como el teléfono')],['light',tr('Claro','Claro')],['dark',tr('Escuro','Oscuro')]] as const).map(([code,label])=><button key={code} type="button" aria-pressed={current===code} className={'select-chip'+(current===code?' selected':'')} onClick={()=>{chooseTheme(code);setCurrent(code)}}>{current===code&&<MaterialIcon name="check" size={18}/>}{label}</button>)}
    </div><p className="about-note">{tr('O visor segue sempre en escuro, para que a páxina dixitalizada sexa o máis luminoso.','El visor sigue siempre en oscuro, para que la página digitalizada sea lo más luminoso.')}</p></section>
    <section className="about-group"><h2>{tr('Historial','Historial')}</h2>
      <label className="m3-switch-row about-row"><span><strong>{tr('Anotar as obras que abro','Anotar las obras que abro')}</strong><small>{tr('Xunto ás túas buscas, só neste navegador. Non entra na copia dos teus datos.','Junto a tus búsquedas, solo en este navegador. No entra en la copia de tus datos.')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={keepHistory} onChange={e=>{setHistoryOn(e.target.checked);setKeepHistory(e.target.checked)}}/></label>
      <button className="about-row about-link" onClick={onHistory}><span><strong>{tr('Ver o historial','Ver el historial')}</strong><small>{tr('As túas buscas e as obras que abriches.','Tus búsquedas y las obras que has abierto.')}</small></span><MaterialIcon name="chevron_right"/></button>
    </section>
    {/* 14 dec UX audit: the copy of the data was only in Gardados › ⋮, and the data lives on this device alone */}
    <section className="about-group"><h2>{tr('Os teus datos','Tus datos')}</h2>
      <button className="about-row about-link" onClick={onBackup}><span><strong>{tr('Copia dos teus datos','Copia de tus datos')}</strong><small>{tr('Garda un ZIP coas túas páxinas, cartafoles e notas, ou restáurao. Os datos só viven neste navegador.','Guarda un ZIP con tus páginas, carpetas y notas, o restáuralo. Los datos solo viven en este navegador.')}</small></span><MaterialIcon name="chevron_right"/></button>
    </section>
    {/* 14 dec: the viewer's keyboard shortcuts, only where a mouse or keyboard is the main input */}
    <section className="about-group about-shortcuts"><h2>{tr('Atallos de teclado','Atajos de teclado')}</h2><small className="about-shortcuts-note">{tr('No visor. Pasar de páxina só co zoom no mínimo.','En el visor. Pasar de página solo con el zoom al mínimo.')}</small>
      <div className="about-row"><span><strong>{tr('Pasar de páxina','Pasar de página')}</strong></span><span className="about-keys"><kbd>←</kbd><kbd>→</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Ampliar e reducir','Ampliar y reducir')}</strong></span><span className="about-keys"><kbd>+</kbd><kbd>−</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Buscar no texto da páxina','Buscar en el texto de la página')}</strong></span><span className="about-keys"><kbd>/</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Agochar ou amosar as barras','Ocultar o mostrar las barras')}</strong></span><span className="about-keys"><kbd>Intro</kbd></span></div>
      <div className="about-row"><span><strong>{tr('Pechar o que está aberto','Cerrar lo que está abierto')}</strong></span><span className="about-keys"><kbd>Esc</kbd></span></div>
    </section>
    {/* 14 dec UX audit R3: the reading loupe had no hint anywhere; the gestures of the viewer, only where the finger is the main input */}
    <section className="about-group about-gestures"><h2>{tr('Xestos no visor','Gestos en el visor')}</h2>
      <div className="about-row"><span><strong>{tr('Achegar','Acercar')}</strong><small>{tr('Belisca ou toca dúas veces a páxina.','Pellizca o toca dos veces la página.')}</small></span></div>
      <div className="about-row"><span><strong>{tr('Lupa de lectura','Lupa de lectura')}</strong><small>{tr('Mantén o dedo quedo sobre a páxina: unha lupa amplía o que tes debaixo e vai co dedo.','Mantén el dedo quieto sobre la página: una lupa amplía lo que tienes debajo y sigue al dedo.')}</small></span></div>
      <div className="about-row"><span><strong>{tr('Pasar de páxina','Pasar de página')}</strong><small>{tr('Desliza o dedo cara aos lados, co zoom no mínimo.','Desliza el dedo hacia los lados, con el zoom al mínimo.')}</small></span></div>
    </section>
    {(!installedApp()||installOfferSupported()||fullscreenSupported())&&<section className="about-group"><h2>{tr('Esta app no teléfono','Esta app en el teléfono')}</h2>
      {!installedApp()&&<div className="about-row"><span><strong>{tr('Instalar GdPeto','Instalar GdPeto')}</strong><small>{tr('Como unha app, coa súa icona.','Como una app, con su icono.')}</small></span><button className="m3-outlined-button" onClick={openInstall}>{tr('Instalar','Instalar')}</button></div>}
      {installOfferSupported()&&<label className="m3-switch-row about-row"><span><strong>{tr('Lembrarme instalala','Recordarme instalarla')}</strong><small>{tr('Unha franxa arriba e un aviso ao abrir a aplicación.','Una franja arriba y un aviso al abrir la aplicación.')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={installOn} onChange={e=>{setInstallOfferOn(e.target.checked);setInstallOn(e.target.checked)}}/></label>}
      {fullscreenSupported()&&!installedApp()&&<div className="about-row"><span><strong>{tr('Pantalla completa','Pantalla completa')}</strong><small>{fullscreenError||(isFull?tr('Agora as barras do navegador están agochadas.','Ahora las barras del navegador están ocultas.'):tr('Agocha as barras do navegador.','Oculta las barras del navegador.'))}</small></span><button className="m3-outlined-button" onClick={()=>{setFullscreenError('');if(isFull){void exitFullscreen();return}void enterFullscreen().then(ok=>{if(!ok)blocked()}).catch(blocked)}}>{isFull?tr('Saír','Salir'):tr('Activar','Activar')}</button></div>}
      {fullscreenSupported()&&<label className="m3-switch-row about-row"><span><strong>{tr('Ofrecer pantalla completa ao abrir','Ofrecer pantalla completa al abrir')}</strong><small>{tr('Android sae dela ao cambiar de app; o aviso permite recuperala cun toque.','Android sale de ella al cambiar de app; el aviso permite recuperarla con un toque.')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={offerOn} onChange={e=>{setFullscreenOffer(e.target.checked);setOfferOn(e.target.checked)}}/></label>}
    </section>}
    <UpdateRow/>
    <AdminSection/>
    <h2 className="about-part">{tr('Acerca de','Acerca de')}</h2>
    <section className="about-identity"><p className="about-name">Galiciana de Peto</p><p className="about-tagline">{tr('Galiciana, de peto.','Galiciana, de bolsillo.')}</p><p className="about-version" onClick={admin.tap}>{tr(`Versión web instalable ${APP_VERSION}`,`Versión web instalable ${APP_VERSION}`)}</p>{admin.asking&&<Modal title={tr('Modo admin','Modo admin')} onClose={admin.close}><AdminKeyForm onDone={admin.close}/></Modal>}
    <p>{tr('Unha aplicación independente para consultar documentos e organizar os teus achados. Non é unha aplicación oficial da Xunta de Galicia.','Una aplicación independiente para consultar documentos y organizar tus hallazgos. No es una aplicación oficial de la Xunta de Galicia.')}</p></section>
    <button className="about-row about-link" onClick={onLegal}><strong>{tr('Aviso legal e licenza','Aviso legal y licencia')}</strong><MaterialIcon name="chevron_right"/></button>
    <section className="about-group"><h2>{tr('Fontes dos documentos e datos','Fuentes de los documentos y datos')}</h2>
    <Source title="Biblioteca Dixital de Galicia" url="https://biblioteca.galiciana.gal"/>
    <Source title="Galiciana Patrimonio Dixital" url="https://www.galiciana.gal/arpadhub/es/inicio/inicio.do"/>
    <Source title={tr('Datos abertos de Galiciana','Datos abiertos de Galiciana')} url="https://datos-abertos.galiciana.gal/arpad-bibdix-lod/"/>
    <p className="about-source-note">{tr('Estas ligazóns ábrense no teu navegador.','Estos enlaces se abren en tu navegador.')}</p>
    <button className="text-button" onClick={()=>setOther(!other)}>{other?tr('Ocultar outros recursos','Ocultar otros recursos'):tr('Outros recursos de investigación','Otros recursos de investigación')}</button>
    {other&&<>
      <Source title="Galiciana Arquivo Dixital" url="https://arquivo.galiciana.gal/arpadweb/es/inicio/inicio.do"/>
      <Source title="Memoria e Concordia" url="https://memoriaeconcordia.galiciana.gal/es"/>
      <Source title="Prensa histórica galega" url="https://prensahistorica.galiciana.gal/es"/>
      <Source title="Hispana" url="https://hispana.mcu.es"/>
      <Source title="Europeana" url="https://www.europeana.eu"/>
      <Source title="Digital Public Library of America" url="https://dp.la"/>
    </>}</section>
  </div></>;
}
export function Legal({onBack}:{onBack:()=>void}) {
  return <div className="native-legal-screen"><PageTitle title={tr('Aviso legal','Aviso legal')} onBack={onBack}/><article className="native-legal">
    {(lang()==='gl'?legalGl:legalEs).map((paragraph,index)=>{
      const heading=index<2||/^[1-4]\. .+/.test(paragraph);
      return index===0?null:index===1?<h2 key={index} className="legal-title">{paragraph}</h2>:heading?<h2 key={index}>{paragraph}</h2>:<p key={index}>{paragraph}</p>;
    })}
    <Source title={tr('Consultar a licenza GPL-3.0','Consultar la licencia GPL-3.0')} url="https://www.gnu.org/licenses/gpl-3.0.html"/>
    <Source title={tr('Aviso legal de Galiciana','Aviso legal de Galiciana')} url="https://biblioteca.galiciana.gal/es/contenido/avisolegal.do"/>
  </article></div>;
}
