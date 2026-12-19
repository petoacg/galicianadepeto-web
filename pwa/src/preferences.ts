import {tr} from './i18n';

/** The preferences as Android keeps them, and how they are read and fingerprinted. Storage needs this at every launch; the ZIP copy (backup.ts) loads with its screen. */
export type PreferenceType = 'STRING'|'BOOLEAN'|'INT'|'LONG'|'FLOAT'|'STRING_SET'
export interface Preference { type:PreferenceType; values:string[] }
export type Preferences = Record<string,Preference>
export const MAX_BYTES = 8*1024*1024
/** An error whose text is already for the reader (size limits, damaged copy). Any other failure while reading a file is technical. */
export class BackupMessage extends Error {}
/** One message for every file that cannot be read as a copy; the detail goes to the console, not to the reader. */
export function importFailure(e:unknown):Error{
  if(e instanceof BackupMessage)return e
  console.warn('Copia non lida:',e)
  return new BackupMessage(tr('Este ficheiro non é unha copia válida de Galiciana de Peto. Os teus datos actuais non cambiaron. Proba con outro ficheiro ou fai unha copia nova en Axustes.','Este archivo no es una copia válida de Galiciana de Peto. Tus datos actuales no han cambiado. Prueba con otro archivo o haz una copia nueva en Ajustes.'))
}
export const encoder = new TextEncoder()
export const object = (v:unknown):v is Record<string,any> => !!v && typeof v==='object' && !Array.isArray(v)
export function canonical(v:any):string {
  if(v===null) return 'null'
  if(typeof v==='string') return '"'+v.replace(/["\\\u0000-\u001f]/g,c=>c==='"'?'\\"':c==='\\'?'\\\\':c==='\n'?'\\n':c==='\r'?'\\r':c==='\t'?'\\t':'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))+'"'
  if(typeof v==='boolean'||typeof v==='bigint') return String(v)
  if(typeof v==='number' && Number.isFinite(v)) return String(v)
  if(Array.isArray(v)) return '['+v.map(canonical).join(',')+']'
  if(object(v)) return '{'+Object.keys(v).sort().map(k=>canonical(k)+':'+canonical(v[k])).join(',')+'}'
  throw new Error(tr('Valor de copia non compatible.','Valor de copia no compatible.'))
}
// The Android encoder substitutes isolated UTF-16 surrogates with '?'.
export const utf8 = (s:string)=>encoder.encode(s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,'?'))
export async function sha256(bytes:Uint8Array):Promise<string> {
  const buffer = new Uint8Array(bytes).buffer
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))).map(x=>x.toString(16).padStart(2,'0')).join('')
}
/** Strict JSON parsing: duplicate names, trailing input, unsafe integer truncation and deep nesting are rejected/preserved. */
export function strictJson(source:string):any {
  if(source.length>MAX_BYTES) throw new BackupMessage(tr('A copia supera o tamaño permitido.','La copia supera el tamaño permitido.'))
  let at=0
  const ws=()=>{while(/[ \t\r\n]/.test(source[at]??'!'))at++}
  const string=()=>{const start=at++;let escaped=false;while(at<source.length){const c=source[at++];if(c==='"'&&!escaped)return JSON.parse(source.slice(start,at));if(c.charCodeAt(0)<32)throw Error(tr('Cadea non válida.','Cadena inválida.'));if(c==='\\'&&!escaped)escaped=true;else escaped=false}throw Error(tr('Cadea incompleta.','Cadena incompleta.'))}
  const value=(depth:number):any=>{if(depth>32)throw Error(tr('Copia demasiado aniñada.','Copia demasiado anidada.'));ws();const c=source[at];if(c==='"')return string();if(c==='{'){at++;ws();const out=Object.create(null);if(source[at]==='}'){at++;return out}while(true){ws();if(source[at]!=='"')throw Error(tr('Campo non válido.','Campo inválido.'));const k=string();if(Object.hasOwn(out,k))throw Error(tr('Campo duplicado na copia.','Campo duplicado en la copia.'));ws();if(source[at++]!==':')throw Error(tr('Obxecto non válido.','Objeto inválido.'));out[k]=value(depth+1);ws();const end=source[at++];if(end==='}')return out;if(end!==',')throw Error(tr('Obxecto incompleto.','Objeto incompleto.'))}}if(c==='['){at++;ws();const out:any[]=[];if(source[at]===']'){at++;return out}while(true){out.push(value(depth+1));ws();const end=source[at++];if(end===']')return out;if(end!==',')throw Error(tr('Lista non válida.','Lista inválida.'))}}for(const [literal,v] of [['true',true],['false',false],['null',null]]as const){if(source.startsWith(literal,at)){at+=literal.length;return v}}const n=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(source.slice(at))?.[0];if(!n)throw Error(tr('Valor non válido na copia.','Valor inválido en la copia.'));at+=n.length;if(!/[.eE]/.test(n)){const big=BigInt(n);return big<=BigInt(Number.MAX_SAFE_INTEGER)&&big>=BigInt(Number.MIN_SAFE_INTEGER)?Number(big):big}const num=Number(n);if(!Number.isFinite(num))throw Error(tr('Número non válido.','Número inválido.'));return num}
  const result=value(0);ws();if(at!==source.length)throw Error(tr('Contido adicional na copia.','Contenido adicional en la copia.'));return result
}
export function validatePreferences(raw:any):Preferences {
  if(!object(raw)||Object.keys(raw).length>20000)throw Error(tr('Preferencias non válidas.','Preferencias inválidas.'))
  const out:Preferences=Object.create(null)
  for(const [key,item] of Object.entries(raw)){
    if(key.length>4096||!object(item)||Object.keys(item).sort().join(',')!=='type,values'||!Array.isArray(item.values)||item.values.some((x:any)=>typeof x!=='string'))throw Error(tr('Preferencia non válida.','Preferencia inválida.'))
    const {type,values}=item as Preference
    if(!['STRING','BOOLEAN','INT','LONG','FLOAT','STRING_SET'].includes(type)|| (type!=='STRING_SET'&&values.length!==1))throw Error(tr('Tipo de preferencia non válido.','Tipo de preferencia inválido.'))
    const v=values[0]
    if(type==='BOOLEAN'&&v!=='true'&&v!=='false')throw Error(tr('Valor lóxico non válido.','Valor lógico inválido.'))
    if(type==='INT'||type==='LONG'){if(!/^[+-]?\d+$/.test(v))throw Error(tr('Enteiro non válido.','Entero inválido.'));const n=BigInt(v);const lim=type==='INT'?31n:63n;if(n<-(1n<<lim)||n>(1n<<lim)-1n)throw Error(tr('Enteiro fóra de rango.','Entero fuera de rango.'))}
    if(type==='FLOAT'&&!['NaN','Infinity','-Infinity'].includes(v)&&!Number.isFinite(Number(v)))throw Error(tr('Decimal non válido.','Decimal inválido.'))
    if(type==='STRING_SET'&&new Set(values).size!==values.length)throw Error(tr('Conxunto con duplicados.','Conjunto con duplicados.'))
    out[key]={type,values:[...values]}
  }return out
}
export const prefJson = (prefs:Preferences,key:string,fallback:any):any => {
  const p=prefs[key];if(!p)return structuredClone(fallback);if(p.type!=='STRING'||p.values.length!==1)throw Error(tr('Non se pode ler unha parte dos datos. Consérvanse os datos orixinais.','No se puede leer una parte de los datos. Los datos originales se conservan.'))
  return strictJson(p.values[0])
}
export const jsonPref=(v:any):Preference=>({type:'STRING',values:[canonical(v)]})
export const fingerprint=(prefs:Preferences)=>sha256(utf8(canonical(prefs)))
