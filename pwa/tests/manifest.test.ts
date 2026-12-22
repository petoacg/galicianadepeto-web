import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// DESIGN.md › Como una app instalada: siempre standalone, nunca user_preferences.
const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));

test('the installed app opens standalone, never fullscreen', () => {
  assert.equal(manifest.display, 'standalone');
  for (const mode of manifest.display_override ?? []) assert.notEqual(mode, 'fullscreen');
});

test('the manifest has no user_preferences (Chrome ignores it and paints the light colour in dark)', () => {
  assert.equal('user_preferences' in manifest, false);
});

test('the installed window starts with the dark surface colour', () => {
  assert.equal(manifest.theme_color, '#212425');
});

// Mac, 22 dec: Chrome warned that share_target had no enctype. With GET it is the form encoding.
test('sharing into the app declares its encoding', () => {
  assert.equal(manifest.share_target.method, 'GET');
  assert.equal(manifest.share_target.enctype, 'application/x-www-form-urlencoded');
});
