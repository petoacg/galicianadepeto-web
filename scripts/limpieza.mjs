#!/usr/bin/env node
// Pañito al código (14 dic 2026): ejecuta tres detectores sobre pwa/src y deja el informe en .limpieza/informe.md.
// SÓLO INFORMA: no borra ni cambia nada. Uso, desde la raíz del repo:  node scripts/limpieza.mjs
//   1) tsc con --noUnusedLocals y --noUnusedParameters: variables, imports y parámetros sin uso dentro de cada archivo.
//   2) knip: archivos que nadie importa, exportaciones sin uso y dependencias sobrantes.
//   3) jscpd: bloques copiados de un sitio a otro (rinde poco con las líneas larguísimas de Archive.tsx y backup.ts).
// Ojo con los falsos positivos de knip: experiments/, scripts/ y tests/viewer-gestures.mjs los usan el CI o la mano de Pedro, no están muertos;
// «default» de Archive e History se usa desde otro archivo. Se mira cada línea antes de borrar nada.
// Las herramientas 2 y 3 se bajan con npx la primera vez y no tocan package.json ni el lock del CI.
import {spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const pwa = raiz + 'pwa';
const salida = raiz + '.limpieza';
mkdirSync(salida, {recursive: true});

const pasos = [
  ['Variables, imports y parámetros sin uso (tsc)', 'node_modules/.bin/tsc', ['--noEmit', '-p', '.', '--noUnusedLocals', '--noUnusedParameters', '--pretty', 'false']],
  ['Archivos, exportaciones y dependencias sin uso (knip)', 'npx', ['--yes', 'knip', '--no-progress']],
  ['Bloques repetidos (jscpd)', 'npx', ['--yes', 'jscpd', 'src', '--min-tokens', '60', '--min-lines', '5', '--reporters', 'console', '--silent', '--ignore', '**/*.json,**/*.css']],
];

let informe = `# Informe de limpieza\n\n${new Date().toISOString().slice(0, 16).replace('T', ' ')} · sólo informa, no cambia nada.\n`;
for (const [titulo, orden, args] of pasos) {
  console.log('→ ' + titulo);
  const r = spawnSync(orden, args, {cwd: pwa, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  const texto = ((r.stdout || '') + (r.stderr || '')).replace(/\x1b\[[0-9;]*m/g, '').trim() || (r.error ? 'No se pudo ejecutar: ' + r.error.message : '(nada que señalar)');
  const lineas = texto.split('\n').length;
  informe += `\n## ${titulo}\n\n${lineas} líneas.\n\n\`\`\`\n${texto.slice(0, 60000)}\n\`\`\`\n`;
  console.log('  ' + lineas + ' líneas');
}
writeFileSync(salida + '/informe.md', informe);
console.log('Informe: ' + salida + '/informe.md (no se sube al repositorio)');
