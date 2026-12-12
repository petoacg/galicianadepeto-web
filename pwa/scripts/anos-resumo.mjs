// Overdrive B (12 dec): the timeline of Explorar. From public/dias/<year>.json (issues by day) it
// writes src/anos.json: per year, how many issues Galiciana holds and the day with the most of them,
// so the strip can draw its bars and open a full day. Run again whenever dias/ changes.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
const dir=new URL('../public/dias/',import.meta.url),out={};
for(const file of readdirSync(dir).filter(f=>/^\d{4}\.json$/.test(f)).sort()){
 const year=file.slice(0,4),days=JSON.parse(readFileSync(new URL(file,dir),'utf8'));
 let count=0,best='',most=0;
 for(const [day,list] of Object.entries(days)){count+=list.length;if(list.length>most&&/^\d\d-\d\d$/.test(day)){most=list.length;best=day}}
 if(count)out[year]=[count,best];
}
writeFileSync(new URL('../src/anos.json',import.meta.url),JSON.stringify(out)+'\n');
console.log(Object.keys(out).length,'anos');
