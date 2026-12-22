import {useEffect,useState} from 'react';
import {tr} from './i18n';
/** How a failure ends: the connection is named only when there is none; with network, the fault is not the reader's to check. */
export const tryAgain=()=>navigator.onLine===false?tr('Comproba a conexión e téntao de novo.','Comprueba la conexión y vuelve a intentarlo.'):tr('Téntao de novo.','Vuelve a intentarlo.');
/** Background work (indexing works, warming pages) waits when there is no network or the phone asks to save data. */
export const holdBackground=()=>!navigator.onLine||!!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData

/** Whether the browser says there is a network, kept current (17 dec, critique F13). */
export function useOnline(){const [online,setOnline]=useState(()=>navigator.onLine);useEffect(()=>{const update=()=>setOnline(navigator.onLine);addEventListener('online',update);addEventListener('offline',update);return()=>{removeEventListener('online',update);removeEventListener('offline',update)}},[]);return online}
