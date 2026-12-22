import {tr} from './i18n';
import type {ReactNode} from 'react';
import {MaterialIcon, PageTitle} from './components';

/**
 * «Como buscar»: how Galiciana's search reads what you type, checked against the live service
 * (28 nov 2026): every unquoted word must be on the page, in any order; quotes keep words together
 * and in order; capitals and accents do not matter; ? is one letter and * an ending; there is no
 * OR and no minus. The examples run a search when touched. Names in them are made up.
 */
function Example({query,children,onSearch}:{query:string;children:ReactNode;onSearch:(query:string)=>void}){
 return <div className="search-help-example">
  <button type="button" className="search-help-query" onClick={()=>onSearch(query)} aria-label={tr(`Buscar ${query}`,`Buscar ${query}`)}><MaterialIcon name="search" size={18}/><span>{query}</span></button>
  <p>{children}</p>
 </div>;
}

function Section({title,open=false,children}:{title:string;open?:boolean;children:ReactNode}){
 return <details className="search-help-section folds" open={open}>
  <summary><span>{title}</span><MaterialIcon name="expand_more" size={24}/></summary>
  <div className="search-help-body fold"><div>{children}</div></div>
 </details>;
}

export function SearchHelp({onBack,onSearch}:{onBack:()=>void;onSearch:(query:string)=>void}){
 return <><PageTitle title={tr('Como buscar','Cómo buscar')} onBack={onBack}/><article className="content search-help">
  <p className="search-help-intro">{tr('Galiciana le cada páxina á máquina (é o OCR) e busca nese texto. Con estas regras atopas máis e mellor, tamén o que quedou mal lido. Toca un exemplo para probalo.','Galiciana lee cada página a máquina (es el OCR) y busca en ese texto. Con estas reglas encuentras más y mejor, también lo que quedó mal leído. Toca un ejemplo para probarlo.')}</p>

  <Section open title={tr('Sen comiñas: todas as palabras','Sin comillas: todas las palabras')}>
   <p>{tr('Atopa as páxinas onde están todas as palabras que escribes, xuntas ou separadas e en calquera orde.','Encuentra las páginas donde están todas las palabras que escribes, juntas o separadas y en cualquier orden.')}</p>
   <Example query="Ponte Caldelas feira" onSearch={onSearch}>{tr('Páxinas con «Ponte», «Caldelas» e «feira», estean onde estean.','Páginas con «Ponte», «Caldelas» y «feira», estén donde estén.')}</Example>
  </Section>

  <Section title={tr('Con comiñas: unha expresión seguida','Con comillas: una expresión seguida')}>
   <p>{tr('As palabras entre comiñas teñen que ir seguidas e nesa orde. Úsaas para nomes e lugares de varias palabras.','Las palabras entre comillas tienen que ir seguidas y en ese orden. Úsalas para nombres y lugares de varias palabras.')}</p>
   <Example query={'"Ponte Caldelas"'} onSearch={onSearch}>{tr('Só onde pon «Ponte Caldelas» así, xunto.','Solo donde pone «Ponte Caldelas» así, junto.')}</Example>
   <p>{tr('Unha soa palabra entre comiñas busca a palabra enteira. Perdóase un erro de letra do OCR nunha palabra longa e as palabras partidas cun guión ao final da liña.','Una sola palabra entre comillas busca la palabra entera. Se perdona un error de letra del OCR en una palabra larga y las palabras partidas con un guion al final de la línea.')}</p>
  </Section>

  <Section title={tr('Mesturar comiñas e palabras soltas','Mezclar comillas y palabras sueltas')}>
   <p>{tr('Pon entre comiñas só o que debe ir xunto, e o resto solto.','Pon entre comillas solo lo que debe ir junto, y el resto suelto.')}</p>
   <Example query={'"Ramón Outeiro" Rosal'} onSearch={onSearch}>{tr('O nome seguido, e «Rosal» en calquera parte da páxina.','El nombre seguido, y «Rosal» en cualquier parte de la página.')}</Example>
   <p>{tr('Ollo cos artigos: sen comiñas, O Rosal busca «O» e «Rosal» por separado, e «O» está en case todas as páxinas. Escribe "O Rosal" entre comiñas, ou só Rosal.','Ojo con los artículos: sin comillas, O Rosal busca «O» y «Rosal» por separado, y «O» está en casi todas las páginas. Escribe "O Rosal" entre comillas, o solo Rosal.')}</p>
  </Section>

  <Section title={tr('Letras dubidosas: ? e *','Letras dudosas: ? y *')}>
   <p>{tr('? vale por unha letra calquera e * por calquera final de palabra.','? vale por una letra cualquiera y * por cualquier final de palabra.')}</p>
   <Example query="Porri?o" onSearch={onSearch}>{tr('Porriño e tamén Porrino, como adoita lelo o OCR.','Porriño y también Porrino, como suele leerlo el OCR.')}</Example>
   <Example query="mestr*" onSearch={onSearch}>{tr('mestre, mestra, mestres…','mestre, mestra, mestres…')}</Example>
  </Section>

  <Section title={tr('O que non fai falta','Lo que no hace falta')}>
   <ul>
    <li>{tr('Maiúsculas e acentos dan igual: Porriño, porriño e PORRIÑO atopan o mesmo.','Mayúsculas y acentos dan igual: Porriño, porriño y PORRIÑO encuentran lo mismo.')}</li>
    <li>{tr('Non hai operadores. «O», «OR» ou un guión diante dunha palabra non buscan unha cousa ou outra nin quitan nada: búscanse coma palabras. Para dúas alternativas, fai dúas buscas.','No hay operadores. «O», «OR» o un guion delante de una palabra no buscan una cosa u otra ni quitan nada: se buscan como palabras. Para dos alternativas, haz dos búsquedas.')}</li>
   </ul>
  </Section>

  <Section title={tr('Nomes de persoas','Nombres de personas')}>
   <ul>
    <li>{tr('Moita xente aparece cun segundo nome ou cos dous apelidos, que quizais non coñezas. "Ramón Outeiro" entre comiñas non atopa «Ramón José Outeiro Lis». Empeza sen comiñas.','Mucha gente aparece con un segundo nombre o con los dos apellidos, que quizá no conozcas. "Ramón Outeiro" entre comillas no encuentra «Ramón José Outeiro Lis». Empieza sin comillas.')}</li>
    <li>{tr('Busca de varias maneiras: nome e primeiro apelido, os dous apelidos, o apelido co lugar, ou a inicial (R. Outeiro).','Busca de varias maneras: nombre y primer apellido, los dos apellidos, el apellido con el lugar, o la inicial (R. Outeiro).')}</li>
    <li>{tr('Nas listas (matrículas, censos, actas) o apelido adoita ir primeiro: «Outeiro Lis, Ramón». Sen comiñas atópase igual.','En las listas (matrículas, censos, actas) el apellido suele ir primero: «Outeiro Lis, Ramón». Sin comillas se encuentra igual.')}</li>
    <li>{tr('Os nomes saen como se escribían entón, moitas veces en castelán: Juan por Xoán, José por Xosé. Proba as dúas formas.','Los nombres salen como se escribían entonces, muchas veces en castellano: Juan por Xoán, José por Xosé. Prueba las dos formas.')}</li>
    <li>{tr('As mulleres casadas aparecen ás veces co apelido do home («señora de Outeiro», «viuda de Outeiro»).','Las mujeres casadas aparecen a veces con el apellido del marido («señora de Outeiro», «viuda de Outeiro»).')}</li>
    <li>{tr('Para afinar, engade o lugar, a parroquia ou o oficio (maestro, médico, cura).','Para afinar, añade el lugar, la parroquia o el oficio (maestro, médico, cura).')}</li>
   </ul>
  </Section>

  <Section title={tr('Lugares e grafías antigas','Lugares y grafías antiguas')}>
   <p>{tr('Moitos lugares cambiaron de nome, e a prensa antiga adoita usar a forma castelá: Orense e Ourense, La Coruña e A Coruña, Puente Caldelas e Ponte Caldelas, Sangenjo e Sanxenxo. Busca as dúas.','Muchos lugares cambiaron de nombre, y la prensa antigua suele usar la forma castellana: Orense y Ourense, La Coruña y A Coruña, Puente Caldelas y Ponte Caldelas, Sangenjo y Sanxenxo. Busca las dos.')}</p>
   <Example query="Orense" onSearch={onSearch}>{tr('Dá páxinas moi distintas ca Ourense.','Da páginas muy distintas que Ourense.')}</Example>
   <p>{tr('Tamén cambiou a ortografía: Bayona e Baiona, Jinzo e Xinzo.','También cambió la ortografía: Bayona y Baiona, Jinzo y Xinzo.')}</p>
  </Section>

  <Section title={tr('Cando non aparece o que debería','Cuando no aparece lo que debería')}>
   <p>{tr('O OCR le papel vello: troca letras (rn por m, c por e), parte palabras ao final da liña e ás veces mestura columnas.','El OCR lee papel viejo: cambia letras (rn por m, c por e), parte palabras al final de la línea y a veces mezcla columnas.')}</p>
   <ul>
    <li>{tr('Usa menos palabras e quita as máis comúns.','Usa menos palabras y quita las más comunes.')}</li>
    <li>{tr('Pon ? ou * nas letras dubidosas.','Pon ? o * en las letras dudosas.')}</li>
    <li>{tr('Abre «Opcións» xunto ao reconto de resultados e toca «Buscar tamén páxinas sen todas as palabras». Se non hai resultados, a acción aparece directamente.','Abre «Opciones» junto al recuento de resultados y toca «Buscar también páginas sin todas las palabras». Si no hay resultados, la acción aparece directamente.')}</li>
    <li>{tr('Abre a páxina e mira a imaxe: ás veces está o que buscas e o OCR non o leu.','Abre la página y mira la imagen: a veces está lo que buscas y el OCR no lo leyó.')}</li>
   </ul>
  </Section>

  <Section title={tr('Afinar paso a paso','Afinar paso a paso')}>
   <ul>
    <li>{tr('Empeza amplo e vai engadindo: primeiro o apelido e o lugar, despois o nome.','Empieza amplio y ve añadiendo: primero el apellido y el lugar, después el nombre.')}</li>
    <li>{tr('Con «Buscar con filtros» limitas por anos, publicación ou lugar de edición.','Con «Buscar con filtros» limitas por años, publicación o lugar de edición.')}</li>
    <li>{tr('Garda coa vieira as páxinas boas. En «Historial» repites calquera busca.','Guarda con la vieira las páginas buenas. En «Historial» repites cualquier búsqueda.')}</li>
   </ul>
  </Section>
 </article></>;
}
