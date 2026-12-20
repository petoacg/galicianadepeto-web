import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dossierMarkdown,extractYear} from '../src/dossier.ts'
import {dossierBibTeX,dossierRIS,dossierCSV,dossierPrintHtml} from '../src/dossierFormats.ts'

test('Dossier retains Android fields and rights reminder without document content',()=>{
 const out=dossierMarkdown([{title:'Diario\nficticio',path:'123',position:2,snippets:['No se exporta en Markdown'],savedQuery:'"Galicia"',note:'Nota sintética'}],{'123|2':['Historia','Prensa']})
 assert.equal(out,'# Galiciana de Peto · Dossier de investigación\n\nReferencias y Notas de referencia exportadas. Los documentos se consultan en Galiciana; este archivo no incluye imágenes.\n\n## 1. Diario ficticio\n\nPágina 2\n\nFuente: https://biblioteca.galiciana.gal/es/catalogo_imagenes/grupo.do?path=123&presentacion=pagina&posicion=2\n\nCarpetas: Historia, Prensa\n\nConsulta: "Galicia"\n\n### Nota de referencia\n\nNota sintética\n\n---\n\nAntes de reutilizar imágenes o documentos, consulta las condiciones de derechos indicadas en cada ficha original.\n')
 assert.throws(()=>dossierMarkdown([{title:'X',path:'../x',position:1,snippets:[]}],{}),/válida/)
})

test('extractYear extracts historical years from titles',()=>{
 assert.equal(extractYear('El Ideal Gallego - 1959 maio 13'),1959)
 assert.equal(extractYear('Sin fecha visible'),null)
})

test('BibTeX, RIS, CSV and printable HTML exports work and validate hits',()=>{
 const sample=[{title:'El pueblo gallego: 1960 maio 13',path:'456',position:5,snippets:[],savedQuery:'Vigo',note:'Nota & {llaves}'}]
 const folders={'456|5':['Prensa','Vigo']}

 const bib=dossierBibTeX(sample,folders)
 assert.match(bib,/@misc\{gdp_456_p5_1,/)
 assert.match(bib,/year = \{1960\}/)
 assert.match(bib,/\\& \\\{llaves\\\}/)

 const ris=dossierRIS(sample,folders)
 assert.match(ris,/TY  - NEWS/)
 assert.match(ris,/PY  - 1960/)
 assert.match(ris,/KW  - Prensa/)
 assert.match(ris,/ER  - /)

 const csv=dossierCSV(sample,folders)
 assert.ok(csv.startsWith('\uFEFF'))
 assert.match(csv,/1960/)
 assert.match(csv,/Prensa \| Vigo/)

 const html=dossierPrintHtml(sample,folders)
 assert.match(html,/<!doctype html>/)
 assert.match(html,/&amp; \{llaves\}/)
 assert.match(html,/page-break-inside:avoid/)
 assert.match(html,/@page\{margin:14mm\}/)
 assert.throws(()=>dossierBibTeX([{title:'X',path:'bad',position:1,snippets:[]}],{}),/válida/)
})
