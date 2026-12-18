import test from 'node:test';
import assert from 'node:assert/strict';
import {reference} from '../src/citation';
import type {Hit} from '../src/types';

const page:Hit={title:'Documento de proba',path:'987654321',position:2,snippets:[]};

test('a referencia indica a orixe da numeración só cando hai folio de Galiciana',()=>{
 const labelled=reference({...page,label:'1'});
 assert.match(labelled,/Pá(?:xina|gina) 1 · ima(?:xe|gen) 2/);
 assert.match(labelled,/Numeración proporcionada por Galiciana/);
 assert.doesNotMatch(reference(page),/Numeración proporcionada por Galiciana/);
 assert.doesNotMatch(reference({...page,label:'1',pdfPage:2}),/Numeración proporcionada por Galiciana/);
});
