// Desde la raíz: node docs/herramientas/comprobar-paleta.mjs
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const notes = fileURLToPath(new URL('.', import.meta.url));
const app = resolve(process.argv[2] || join(notes, '../..'));
const {chromium} = createRequire(join(app, 'probas/package.json'))('@playwright/test');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addStyleTag({path: join(app, 'pwa/src/app.css')});
  const docs = ['../../DESIGN.md', '../design-completo.md'];
  const palettes = await Promise.all(docs.map(async file => {
    const text = await readFile(join(notes, file), 'utf8');
    const colors = text.split(/^---\s*$/m)[1]?.match(/^colors:\s*\n((?:[ \t]+[^\n]+\n)+)/m)?.[1];
    if (!colors) throw new Error(`Falta colors en ${file}`);
    return new Map([...colors.matchAll(/^  ([\w-]+):\s*"(#[\da-f]{6})"\s*$/gmi)].map(m => [m[1], m[2].toUpperCase()]));
  }));
  let errors = 0;
  for (const theme of ['dark', 'light']) {
    await page.emulateMedia({colorScheme: theme});
    for (const mode of ['system', theme]) {
      const actual = await page.evaluate(mode => {
        const root = document.documentElement;
        if (mode === 'system') root.removeAttribute('data-theme');
        else root.dataset.theme = mode;
        const css = getComputedStyle(root);
        return ['--md-background', '--md-surface'].map(key => css.getPropertyValue(key).trim().toUpperCase());
      }, mode);
      for (const [i, role] of ['canvas', 'surface'].entries()) {
        const key = role + (theme === 'light' ? '-light' : '');
        for (const [index, file] of docs.entries()) {
          if (palettes[index].get(key) === actual[i]) continue;
          console.error(`${file} · ${key} (${mode}/${theme}) · guía ${palettes[index].get(key) ?? 'ausente'}, CSS ${actual[i]}`);
          errors++;
        }
      }
    }
  }
  if (errors) process.exitCode = 1;
  else console.log('Las dos guías coinciden con los cuatro colores en tema explícito y de sistema.');
} finally {
  await browser.close();
}
