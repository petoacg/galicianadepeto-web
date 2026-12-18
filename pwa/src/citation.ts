import {original} from './api'
import {tr} from './i18n'
import type {Hit} from './types'
import {pageName} from './works'

export function reference(h:Hit){
 return [h.title||'Documento',pageName(h),'Galiciana · Biblioteca Dixital de Galicia',original(h)].join('\n')
}

export async function copyReference(h:Hit,notify:(message:string)=>void,fallback:(value:string)=>void){
 const value=reference(h)
 try{await navigator.clipboard.writeText(value);notify(tr('Referencia copiada','Referencia copiada'))}
 catch{fallback(value)}
}
