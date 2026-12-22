import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

const [directory, ...selected] = process.argv.slice(2);
if (!directory) throw Error('Indica el directorio de trabajo donde deben quedar las skills.');
const cwd = resolve(directory);
const {installer, skills} = JSON.parse(await readFile(new URL('./skills-codex.json', import.meta.url), 'utf8'));
const wanted = selected.length ? skills.filter(skill => selected.includes(skill.name)) : skills;
if (selected.some(name => !wanted.some(skill => skill.name === name))) throw Error('Hay una skill que no está en el manifiesto.');
const sources = new Map();
for (const {source, commit, name} of wanted) {
  const url = `https://github.com/${source}/tree/${commit}`;
  const names = sources.get(url) ?? [];
  names.push(name);
  sources.set(url, names);
}
const failed = [];
for (const [url, names] of sources) {
  const result = spawnSync('npx', ['--yes', `skills@${installer}`, 'add', url, '--project', '--agent', 'codex', '--copy', '--yes', '--no-telemetry', '--skill', ...names], {cwd, stdio: 'inherit'});
  if (result.status !== 0) failed.push(...names);
}
if (failed.length) {
  console.error('Skills que faltan:', failed.join(', '));
  process.exitCode = 1;
}
