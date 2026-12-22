import fs from 'node:fs';for(const f of process.argv.slice(2)){const r=JSON.parse(fs.readFileSync(f));console.log('=====',f.split('/').pop(),r.nodos.length,'saltados',r.saltados.length);
const N=r.nodos,inp=N.map(n=>n.inp).filter(x=>x!=null).sort((a,b)=>a-b);console.log('INP med',inp[inp.length>>1],'p95',inp[Math.floor(inp.length*.95)],'max',inp.at(-1));
console.log('-- lentos');for(const n of N)if(n.inp>=104||n.maxFrame>50||n.loaf?.length)console.log(n.ruta.join(' › ').slice(0,110),'inp',n.inp,'espera',n.espera,'proc',n.proc,'maxFrame',n.maxFrame,'loaf',n.loaf.map(l=>l.d+(l.s[0]?'('+l.s[0].src+')':'')).join());
console.log('-- cls');for(const n of N)if(n.cls>0.005)console.log(n.ruta.join(' › ').slice(0,110),n.cls,JSON.stringify(n.shifts.slice(0,2)));
console.log('-- consola');for(const n of N)if(n.consola?.length)console.log(n.ruta.join(' › ').slice(0,90),n.consola.map(c=>c.nivel+':'+c.texto.slice(0,120)).join(' | '));
console.log('-- error visible');for(const n of N)if(n.erroVisible)console.log(n.ruta.join(' › ').slice(0,100),n.pantalla);
const t={};for(const n of N)for(const x of n.tactil?.menos44??[]){(t[x.sel+' '+x.w+'x'+x.h+(x.ext?' (+zona)':'')]??=new Set()).add(n.ruta[0])}console.log('-- <44',Object.entries(t).map(([k,v])=>k+' ['+[...v].join()+']').join('\n   '));
const m={};for(const n of N)for(const x of n.tactil?.menos24??[])m[x.sel+' '+x.w+'x'+x.h]=1;console.log('-- <24',Object.keys(m).join('; '));
console.log('-- campos<16',[...new Set(N.flatMap(n=>(n.tactil?.campos16??[]).map(x=>x.sel+' '+x.fs)))].join('; '),'desborde',N.filter(n=>n.tactil?.desborde).map(n=>n.ruta.join('›').slice(0,60)));
console.log('-- lentas rede',[...new Set(N.flatMap(n=>(n.lentas||[]).map(l=>n.ruta.at(-1).slice(0,30)+' '+l.u+' '+(l.call||'')+' '+l.ms+'ms '+Math.round((l.bytes||0)/1024)+'KB')))].slice(0,25).join('\n   '));
console.log('-- fóra',[...new Set(N.flatMap(n=>n.fora||[]))].join());console.log('-- saltados',r.saltados.slice(0,40).map(s=>s.slice(0,110)).join('\n   '))}
