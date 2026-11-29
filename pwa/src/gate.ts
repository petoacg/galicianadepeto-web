/**
 * While the app is unfinished it opens only for those who have its key (Pedro, 29 nov 2026): a link
 * with ?llave=… opens it once and the browser remembers it, installed app included. Anyone else sees
 * a quiet «en preparación» page. It keeps casual visitors out, not a determined one: the code is
 * public. Local development and the tests (localhost) never ask. To open the app to everyone, make
 * `unlocked` return true.
 */
const KEY_HASH='9a0c62939d872448258541108b26b0fb344d1fa6bac73abe651b2c810d84b33e',STORE='gdp_llave';
const local=()=>/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||location.hostname.endsWith('.localhost');
async function hash(value:string){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gdp:'+value));return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('')}
export async function unlocked():Promise<boolean>{
 if(local())return true;
 try{
  const url=new URL(location.href),given=url.searchParams.get('llave');
  if(given!==null){url.searchParams.delete('llave');history.replaceState(history.state,'',url.href)}
  if(given&&await hash(given.trim())===KEY_HASH){localStorage.setItem(STORE,KEY_HASH);return true}
  return localStorage.getItem(STORE)===KEY_HASH;
 }catch{return false}
}
export function showGate(){
 let es=false;try{es=localStorage.getItem('ui_language')==='es'}catch{}
 document.title='Galiciana de Peto';
 const root=document.getElementById('root')!;
 root.innerHTML=`<main class="gate" style="min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;font:16px/1.5 system-ui,sans-serif;color:var(--ink,#15222d);background:var(--surface,#f1f5f9)"><img src="./icon.svg" alt="" width="72" height="72"><h1 style="margin:8px 0 0;font-size:1.5rem">Galiciana de Peto</h1><p style="margin:0;max-width:22rem;color:var(--muted,#4a5b69)">${es?'Está en preparación. Vuelve pronto.':'Está en preparación. Volve pronto.'}</p></main>`;
 const splash=document.getElementById('gdp-splash');splash?.remove();
}
