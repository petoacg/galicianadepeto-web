// Raises the patch Axustes shows. Called by Publicar before the build, not by the bot's own commit.
import {readFileSync, writeFileSync} from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const [major, minor, patch] = pkg.version.split('.').map(Number);
if (!Number.isInteger(patch)) throw new Error(`versión no numérica: ${pkg.version}`);
const next = `${major}.${minor}.${patch + 1}`;
pkg.version = next;
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');

let seen = 0;
const lock = readFileSync('package-lock.json', 'utf8').replace(/"version": "\d+\.\d+\.\d+"/g, match => {
  seen += 1;
  return seen <= 2 ? `"version": "${next}"` : match;
});
if (seen < 2) throw new Error('el lock no tiene las dos versiones del paquete');
writeFileSync('package-lock.json', lock);
writeFileSync('src/version.ts', `/** The number Axustes shows. Publicar raises the patch on every source push. */\nexport const APP_VERSION = '${next}';\n`);
console.log(next);
