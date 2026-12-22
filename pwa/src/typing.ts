/**
 * While the phone's keyboard is up the bottom bar steps aside, in every field of the app and not only in some: the
 * window shrinks with the keyboard and the bar would ride on top of it. `data-typing` on the page says so. It comes
 * back once the window has its height again, so it is never seen travelling with the keyboard, and also when the
 * keyboard is put away with Back while the field keeps the focus.
 */
const FIELDS='input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color],[type=button],[type=submit]),textarea,[contenteditable=true]';
/** Less than this is a browser bar coming or going, not a keyboard. */
const KEYBOARD=120;
export function trackTyping(){
 const root=document.documentElement,height=()=>window.visualViewport?.height??innerHeight;
 let tall=height(),low=tall,leaving=0;
 const up=()=>tall-low>KEYBOARD;
 const start=(e:Event)=>{if(!(e.target as Element|null)?.matches?.(FIELDS)||(e.target as HTMLInputElement).readOnly)return;clearTimeout(leaving);if(!('typing' in root.dataset))tall=low=height();root.dataset.typing=''};
 const end=()=>{clearTimeout(leaving);delete root.dataset.typing};
 document.addEventListener('focusin',start,true);
 document.addEventListener('click',start,true);
 // The keyboard is still on its way down: wait for the window, but never for long.
 document.addEventListener('focusout',()=>{clearTimeout(leaving);leaving=window.setTimeout(end,up()&&height()-low<KEYBOARD?400:0)},true);
 (window.visualViewport??window).addEventListener('resize',()=>{const now=height();if(!('typing' in root.dataset))return;if(up()&&now-low>KEYBOARD)end();else low=Math.min(low,now)});
}
