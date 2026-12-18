import {tr,lang,chooseLang} from './i18n';
import {useEffect,useState} from 'react';
import {ShellIcon,MaterialIcon} from './components';
import {BottomSheet} from './FolderSheet';
import {closeInstall,installGateClosed,installListeners,installPrompt,takeInstallPrompt} from './installState';

type Platform='android-chrome'|'android-samsung'|'android-firefox'|'ios-safari'|'ios-chrome'|'ios-firefox'|'desktop-safari'|'desktop-chromium'|'desktop-other';
function platform():Platform{
 const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(ios)return /CriOS|EdgiOS/.test(ua)?'ios-chrome':/FxiOS/.test(ua)?'ios-firefox':'ios-safari';
 if(/Android/.test(ua))return /Firefox/.test(ua)?'android-firefox':/SamsungBrowser/.test(ua)?'android-samsung':'android-chrome';
 if(/Firefox/.test(ua))return 'desktop-other';
 if(/Chrome|Edg\//.test(ua))return 'desktop-chromium';
 return /Safari/.test(ua)?'desktop-safari':'desktop-other';
}
/** Menu names as the phone's browser writes them: Spanish phones in Spanish, Galician ones in Galician. */
const galicianPhone=()=>/^gl/i.test(navigator.language||'');
const m=(es:string,gl:string)=>galicianPhone()?gl:es;

interface Step{icon:string;text:React.ReactNode}
function guide(p:Platform):{steps:Step[];note?:string}{
 const b=(s:string)=><strong>{s}</strong>;
 switch(p){
  case 'ios-safari':return{steps:[
   {icon:'more_horiz',text:<>{tr('Toca','Toca')} {b('···')} {tr('abaixo á dereita, xunto ao enderezo.','abajo a la derecha, junto a la dirección.')}</>},
   {icon:'ios_share',text:<>{tr('Toca','Toca')} {b(m('Compartir','Compartir'))}.</>},
   {icon:'add_box',text:<>{tr('Baixa e toca','Baja y toca')} {b(m('Añadir a pantalla de inicio','Engadir á pantalla de inicio'))}.</>},
   {icon:'check',text:<>{tr('Deixa activado','Deja activado')} {b(m('Abrir como app web','Abrir como app web'))} {tr('e toca','y toca')} {b(m('Añadir','Engadir'))}.</>}],
   note:tr('Se ves o botón Compartir directamente, tócao e segue no paso 3.','Si ves el botón Compartir directamente, tócalo y sigue en el paso 3.')};
  case 'ios-chrome':return{steps:[
   {icon:'ios_share',text:<>{tr('Toca','Toca')} {b(m('Compartir','Compartir'))} {tr('á dereita da barra do enderezo.','a la derecha de la barra de direcciones.')}</>},
   {icon:'add_box',text:<>{tr('Toca','Toca')} {b(m('Añadir a pantalla de inicio','Engadir á pantalla de inicio'))}.</>},
   {icon:'check',text:<>{tr('Toca','Toca')} {b(m('Añadir','Engadir'))}.</>}]};
  case 'ios-firefox':return{steps:[
   {icon:'menu',text:<>{tr('Toca o menú','Toca el menú')} {b('☰')} {tr('abaixo á dereita.','abajo a la derecha.')}</>},
   {icon:'ios_share',text:<>{tr('Toca','Toca')} {b(m('Compartir','Compartir'))}.</>},
   {icon:'add_box',text:<>{tr('Toca','Toca')} {b(m('Añadir a pantalla de inicio','Engadir á pantalla de inicio'))}.</>},
   {icon:'check',text:<>{tr('Toca','Toca')} {b(m('Añadir','Engadir'))}.</>}]};
  case 'android-firefox':return{steps:[
   {icon:'more_vert',text:<>{tr('Toca o menú','Toca el menú')} {b('⋮')}. {tr('Está abaixo á dereita ou arriba, segundo onde teñas a barra do enderezo.','Está abajo a la derecha o arriba, según dónde tengas la barra de direcciones.')}</>},
   {icon:'add_box',text:<>{tr('Toca','Toca')} {b(m('Añadir a pantalla de inicio','Engadir á pantalla de inicio'))}. {tr('Nalgunhas versións chámase','En algunas versiones se llama')} {b(m('Instalar','Instalar'))}.</>},
   {icon:'check',text:<>{tr('Toca','Toca')} {b(m('Añadir','Engadir'))}.</>}]};
  case 'android-samsung':return{steps:[
   {icon:'menu',text:<>{tr('Toca o menú','Toca el menú')} {b('☰')} {tr('abaixo á dereita.','abajo a la derecha.')}</>},
   {icon:'add_box',text:<>{tr('Toca','Toca')} {b(m('Añadir página a','Engadir páxina a'))} {tr('e despois','y después')} {b(m('Pantalla de inicio','Pantalla de inicio'))}.</>},
   {icon:'check',text:<>{tr('Toca','Toca')} {b(m('Añadir','Engadir'))}.</>}]};
  case 'android-chrome':return{steps:[
   {icon:'more_vert',text:<>{tr('Toca o menú','Toca el menú')} {b('⋮')} {tr('arriba á dereita.','arriba a la derecha.')}</>},
   {icon:'install_mobile',text:<>{tr('Toca','Toca')} {b(m('Instalar aplicación','Instalar aplicación'))}. {tr('Tamén pode chamarse','También puede llamarse')} {b(m('Añadir a pantalla de inicio','Engadir á pantalla de inicio'))}.</>},
   {icon:'check',text:<>{tr('Toca','Toca')} {b(m('Instalar','Instalar'))}.</>}]};
  case 'desktop-safari':return{steps:[
   {icon:'menu',text:<>{tr('No menú','En el menú')} {b(m('Archivo','Ficheiro'))}, {tr('elixe','elige')} {b(m('Añadir al Dock','Engadir ao Dock'))}.</>}]};
  case 'desktop-chromium':return{steps:[
   {icon:'install_mobile',text:<>{tr('Toca a icona de instalar, á dereita da barra do enderezo, ou abre o menú e elixe','Pulsa el icono de instalar, a la derecha de la barra de direcciones, o abre el menú y elige')} {b(m('Instalar Galiciana de Peto','Instalar Galiciana de Peto'))}.</>}]};
  default:return{steps:[],note:tr('Este navegador non permite instalala. Ábrea en Chrome ou Edge para instalala, ou segue no navegador.','Este navegador no permite instalarla. Ábrela en Chrome o Edge para instalarla, o sigue en el navegador.')};
 }
}

export default function InstallGate({onContinue}:{onContinue:()=>void}){
 const [, setTick]=useState(0),[guideOpen,setGuideOpen]=useState(false),[requested,setRequested]=useState(false),[installed,setInstalled]=useState(false),[waited,setWaited]=useState(false);
 const p=platform();
 useEffect(()=>{const l=()=>setTick(t=>t+1);installListeners.add(l);
  // Chrome needs a moment to decide the app can be installed; until then the button waits.
  const t=setTimeout(()=>setWaited(true),1500);
  const accepted=()=>setRequested(true);window.addEventListener('appinstalled',accepted);
  return()=>{installListeners.delete(l);clearTimeout(t);window.removeEventListener('appinstalled',accepted)}},[]);
 useEffect(()=>{
  const browser=navigator as Navigator&{getInstalledRelatedApps?:()=>Promise<{platform:string}[]>};
  if(installed||!browser.getInstalledRelatedApps)return;
  let live=true;
  const check=()=>void browser.getInstalledRelatedApps?.().then(list=>{
   if(live&&list.some(app=>app.platform==='webapp'))setInstalled(true);
  }).catch(()=>{});
  const visible=()=>{if(!document.hidden)check()};
  check();document.addEventListener('visibilitychange',visible);
  // On Android the confirmation event precedes creation of the WebAPK.
  const checks=requested?[2000,5500,12000].map(delay=>window.setTimeout(check,delay)):[];
  return()=>{live=false;checks.forEach(clearTimeout);document.removeEventListener('visibilitychange',visible)};
 },[requested,installed]);
 const proceed=()=>{closeInstall();onContinue()};
 useEffect(()=>{const back=()=>{if(installGateClosed())onContinue()};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)},[onContinue]);
 async function install(){
  const event=takeInstallPrompt();
  if(!event){setGuideOpen(true);return}
  setTick(t=>t+1);
  try{await event.prompt();if((await event.userChoice).outcome==='accepted')setRequested(true);}
  catch{setGuideOpen(true)}
 }
 const g=guide(p),canPrompt=!!installPrompt(),unsupported=!g.steps.length&&!canPrompt;
 const primary=installed?null:canPrompt||!requested&&(p==='android-chrome'||p==='desktop-chromium')&&!waited?{label:tr('Instalar a app','Instalar la app'),busy:!canPrompt&&!waited}:unsupported?null:{label:tr('Como instalala','Cómo instalarla'),busy:false};
 return <div className="install-gate" role="main" aria-labelledby="install-gate-title">
  {/* The language comes first, so everyone can follow the steps that follow. */}
  <div className="install-gate-language" role="group" aria-label={tr('Idioma','Idioma')}>
   {([['gl','Galego'],['es','Español']] as const).map(([code,label])=><button key={code} type="button" aria-pressed={lang()===code} className={'select-chip'+(lang()===code?' selected':'')} onClick={()=>chooseLang(code)}>{lang()===code&&<MaterialIcon name="check" size={18}/>}{label}</button>)}
  </div>
  <div className="install-gate-body">
   <div className="install-gate-mark"><ShellIcon size={96}/></div>
   <h1 id="install-gate-title">Galiciana de Peto</h1>
   <p className="install-gate-tagline">{tr('Galiciana, de peto.','Galiciana, de bolsillo.')}</p>
   <p className="install-gate-lead">{tr('Busca, le e garda páxinas da hemeroteca de Galiciana.','Busca, lee y guarda páginas de la hemeroteca de Galiciana.')}</p>
   <ul className="install-gate-points">
    <li><MaterialIcon name="phone_android" size={22}/>{tr('Ábrese coma unha app, sen barras do navegador','Se abre como una app, sin barras del navegador')}</li>
    <li><MaterialIcon name="add_box" size={22}/>{tr('Icona GdPeto na pantalla de inicio','Icono GdPeto en la pantalla de inicio')}</li>
    <li><MaterialIcon name="bookmarks" size={22}/>{tr('Os teus gardados quedan no teu teléfono','Tus guardados se quedan en tu teléfono')}</li>
   </ul>
  </div>
  <div className="install-gate-actions">
   {installed?<p className="install-gate-done" role="status"><MaterialIcon name="download_done" size={22}/>{tr('Xa a tes instalada. Ábrea desde a icona GdPeto da pantalla de inicio.','Ya la tienes instalada. Ábrela desde el icono GdPeto de la pantalla de inicio.')}</p>:requested?<p className="install-gate-note" role="status">{tr('Pediches instalar a app. Cando apareza a icona GdPeto na pantalla de inicio, ábrea desde alí.','Has solicitado la instalación. Cuando aparezca el icono GdPeto en la pantalla de inicio, ábrela desde allí.')}</p>:unsupported?<p className="install-gate-note">{g.note}</p>:null}
   {primary&&/* F22 (12 dec): never a grey, dead button while Chrome decides; a tap before its offer opens the guide. */<button type="button" className="m3-filled-button install-gate-primary" aria-busy={primary.busy||undefined} onClick={()=>void install()}>{primary.label}</button>}
   <button type="button" className="install-gate-continue" onClick={proceed}>{tr('Seguir no navegador','Seguir en el navegador')}</button>
  </div>
  {guideOpen&&<BottomSheet label={tr('Como instalala','Cómo instalarla')} onClose={()=>setGuideOpen(false)}>{close=><div className="install-guide">
   <h2>{tr('Como instalala','Cómo instalarla')}</h2>
   <ol>{g.steps.map((s,i)=><li key={i}><span className="install-guide-number">{i+1}</span><span className="install-guide-icon"><MaterialIcon name={s.icon} size={24}/></span><span className="install-guide-text">{s.text}</span></li>)}</ol>
   {g.note&&g.steps.length>0&&<p className="install-guide-note">{g.note}</p>}
   <button type="button" className="m3-filled-button" onClick={close}>Entendido</button>
  </div>}</BottomSheet>}
 </div>;
}
