import test from 'node:test';
import assert from 'node:assert/strict';
import {STORY_WIDTH, STORY_HEIGHT, storyCardLayout, storyName, currentStoryTheme} from '../src/storyCard.ts';

test('storyCardLayout mantén a proporción e as zonas seguras de 9:16 en calquera formato', () => {
 for (const [w, h] of [[1200, 1800], [1800, 600], [1000, 1000], [2400, 400]]) {
  const layout = storyCardLayout(w, h, 240);
  assert.ok(layout.headerY >= 200, 'marxe superior segura para a barra de Instagram');
  assert.ok(layout.image.x >= 70 && layout.image.x + layout.image.width <= STORY_WIDTH - 70, 'marxes laterais');
  assert.ok(layout.image.y > layout.headerY, 'imaxe debaixo da cabeceira');
  assert.ok(layout.footerY + 240 <= STORY_HEIGHT - 200, 'marxe inferior segura para a barra de resposta');
  const expectedRatio = w / h;
  const actualRatio = layout.image.width / layout.image.height;
  assert.ok(Math.abs(actualRatio - expectedRatio) / expectedRatio < 0.02, `proporción conservada (${w}x${h})`);
 }
});

test('storyName e currentStoryTheme devolven valores válidos fóra do navegador', () => {
 assert.equal(storyName({path: '1424858', position: 11, title: 'Proba', snippets: []}), 'galiciana-1424858-11-historia.jpg');
 assert.equal(currentStoryTheme(), 'dark');
});
