import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {todayLine,todayLineVisible} from '../src/OnThisDay.tsx';

test('an exact day names the issue, with its year, and how long ago',()=>{
 assert.equal(todayLine({asked:'2026-12-01',issue:'1926-12-01',years:100,exact:true}),'1 de diciembre de 1926 · hace 100 años');
 assert.equal(todayLine({asked:'2026-12-01',issue:'1946-12-01',years:80,exact:true}),'1 de diciembre de 1946 · hace 80 años');
 assert.equal(todayLine({asked:'2026-12-01',issue:'1966-12-01',years:60,exact:true}),'1 de diciembre de 1966 · hace 60 años');
});

test('a day the paper did not come out names both days, without the year or the paper',()=>{
 assert.equal(todayLine({asked:'2026-12-01',issue:'1926-11-30',years:100,exact:false}),'El 1 de diciembre no salió; este es el del 30 de noviembre.');
 assert.equal(todayLine({asked:'2026-12-02',issue:'1946-12-01',years:80,exact:false}),'El 2 de diciembre no salió; este es el del 1 de diciembre.');
});

test('the morning line is only a wait the eye can see',()=>{
 const seen={door:true,ready:false,elapsed:120,told:false,failed:false};
 assert.equal(todayLineVisible(seen),true);
 assert.equal(todayLineVisible({...seen,elapsed:119}),false);
 assert.equal(todayLineVisible({...seen,ready:true}),false);
 assert.equal(todayLineVisible({...seen,told:true}),false);
 assert.equal(todayLineVisible({...seen,failed:true}),false);
 assert.equal(todayLineVisible({...seen,door:false}),false);
});

test('the same lines in Galician',()=>{
 const script=`
  globalThis.localStorage={getItem:()=>'gl',setItem(){},removeItem(){},clear(){},key:()=>null,get length(){return 0}};
  const {todayLine}=await import(${JSON.stringify(new URL('../src/OnThisDay.tsx',import.meta.url).href)});
  const exact=todayLine({asked:'2026-12-01',issue:'1926-12-01',years:100,exact:true});
  const missed=todayLine({asked:'2026-12-01',issue:'1926-11-30',years:100,exact:false});
  if(exact!=='1 de decembro de 1926 · hai 100 anos') throw new Error('exact: '+exact);
  if(missed!=='O 1 de decembro non saíu; este é o do 30 de novembro.') throw new Error('missed: '+missed);
 `;
 const run=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',script],{cwd:fileURLToPath(new URL('..',import.meta.url)),encoding:'utf8'});
 assert.equal(run.status,0,run.stderr||run.stdout);
});
