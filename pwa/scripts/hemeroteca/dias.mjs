// «Un día na hemeroteca»: de cada número de cada publicación da Hemeroteca de Galiciana (o que
// deixou recorrer.mjs, un ficheiro por publicación), un ficheiro por ano en public/dias/AAAA.json
// e a lista das publicacións en public/dias/publicacions.json. A app só le o ano que precisa.
// Uso (desde pwa/): node scripts/hemeroteca/dias.mjs .hemeroteca
import {readdir, readFile, writeFile, mkdir, rm} from 'node:fs/promises';
const source = new URL('../../' + (process.argv[2] || '.hemeroteca') + '/', import.meta.url);
const out = new URL('../../public/dias/', import.meta.url);
const files = (await readdir(source)).filter(name => /^\d+\.json$/.test(name));
const pubs = [];
for (const name of files) pubs.push(JSON.parse(await readFile(new URL(name, source), 'utf8')));
const DAY = 864e5, time = day => Date.parse(day + 'T12:00:00Z');
const valid = day => /^\d{4}-\d{2}-\d{2}$/.test(day || '') && !Number.isNaN(time(day)) && new Date(time(day)).toISOString().startsWith(day);
// Each publication's rhythm, from the median gap between its dated numbers: how many days a number
// is still «the one in circulation». A daily, up to three days before (no paper on Mondays); a weekly, 7; and so on.
const windowOf = days => {
  const gaps = []; for (let i = 1; i < days.length; i++) gaps.push((time(days[i]) - time(days[i - 1])) / DAY);
  const g = gaps.sort((a, b) => a - b)[gaps.length >> 1] ?? 0;
  return !g ? 1 : g <= 2 ? 4 : g <= 8 ? 7 : g <= 16 ? 15 : g <= 35 ? 31 : g <= 100 ? 92 : 1;
};
// The day of each number. Galiciana's own year is trusted when it falls within the publication's
// life; otherwise (a typo such as 1097 for 1897) the year of the page it was listed on wins.
// Magazines often give only the month: they count from the 1st, marked so the app says the month.
const pad = n => String(n).padStart(2, '0');
const dayOf = (issue, p) => {
  const a = (p.first || '').slice(0, 4), b = (p.last || '').slice(0, 4);
  if (valid(issue.day) && (!a || issue.day.slice(0, 4) >= a) && (!b || issue.day.slice(0, 4) <= b)) return {day: issue.day};
  if (valid(issue.day) && issue.year) { const day = issue.year + issue.day.slice(4); if (valid(day)) return {day}; }
  if (issue.year && issue.month >= 1 && issue.month <= 12) return {day: `${issue.year}-${pad(issue.month)}-01`, monthOnly: true};
  return null;
};
const list = pubs.map(p => {
  const dated = p.issues.map(i => ({...i, ...dayOf(i, p)})).filter(i => valid(i.day));
  const days = [...new Set(dated.map(i => i.day))].sort();
  return {...p, days, window: windowOf(days), dated};
}).filter(p => p.dated.length).sort((a, b) => b.dated.length - a.dated.length);
const years = new Map();
let total = 0, undated = 0;
list.forEach((p, index) => {
  undated += p.issues.length - p.dated.length;
  for (const issue of p.dated) {
    const [y, md] = [issue.day.slice(0, 4), issue.day.slice(5)];
    if (!years.has(y)) years.set(y, {});
    const year = years.get(y);
    const entry = [index, issue.path, (issue.number.match(/\d+[A-Za-z0-9./-]*/) || [''])[0]];
    if (issue.monthOnly) entry.push(1);
    (year[md] ||= []).push(entry);
    total++;
  }
});
await rm(out, {recursive: true, force: true}); await mkdir(out, {recursive: true});
let bytes = 0;
for (const [y, data] of years) { const text = JSON.stringify(data); bytes += text.length; await writeFile(new URL(y + '.json', out), text); }
const all = list.flatMap(p => p.days);
const range = {from: all.reduce((a, b) => a < b ? a : b), to: all.reduce((a, b) => a > b ? a : b), publications: list.length, issues: total};
await writeFile(new URL('publicacions.json', out), JSON.stringify(list.map(p => [p.id, p.title, p.window])));
await writeFile(new URL('../../src/hemeroteca-rango.json', import.meta.url), JSON.stringify(range));
await writeFile(new URL('../../src/hemeroteca-anos.json', import.meta.url), JSON.stringify([...years.keys()].map(Number).sort((a,b)=>a-b))+'\n');
console.log(range, 'anos', years.size, 'sen data', undated, 'MB', (bytes / 1048576).toFixed(1));
