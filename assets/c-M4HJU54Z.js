import{g as c}from"./c-D7L5A6SX.js";import{c as t,g as a,p as s}from"./c-KI5SMFRW.js";function p(r,o){let n=`# Galiciana de Peto · Dossier de investigación

`+a("Referencias e Notas de referencia exportadas. Os documentos consúltanse en Galiciana; este ficheiro non inclúe imaxes.","Referencias y Notas de referencia exportadas. Los documentos se consultan en Galiciana; este archivo no incluye imágenes.")+`

`;return r.forEach((e,d)=>{if(!/^\d+$/.test(e.path)||!Number.isInteger(e.position)||e.position<1)throw Error(a("Referencia de páxina non válida","Referencia de página no válida"));n+=`## ${d+1}. ${e.title.replaceAll(`
`," ")}

${c(e)}

${a("Fonte","Fuente")}: ${s(e)}

`;let i=o[t(e)]??[];i.length&&(n+=`${a("Cartafoles","Carpetas")}: ${i.join(", ")}

`),e.savedQuery?.trim()&&(n+=`Consulta: ${e.savedQuery}

`),e.note?.trim()&&(n+=`### Nota de referencia

${e.note}

`)}),n+a(`---

Antes de reutilizar imaxes ou documentos, consulta as condicións de dereitos indicadas en cada ficha orixinal.
`,`---

Antes de reutilizar imágenes o documentos, consulta las condiciones de derechos indicadas en cada ficha original.
`)}function g(r){if(!r)return null;let o=r.match(/\b(1[5-9]\d{2}|20\d{2})\b/);if(!o)return null;let n=Number(o[1]),e=new Date().getFullYear()+1;return n>=1500&&n<=e?n:null}export{p as a,g as b};
