import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLayout, VIDEO_LAYOUT } from '../site/video/layout.js';
import { estimateWords, wordsFromAlignment, groupWords } from '../site/video/captions.js';

test('layout do Reels mantém título, cena, legenda e CTA separados', () => {
  assert.deepEqual(checkLayout(VIDEO_LAYOUT), []);
  assert.match(checkLayout({ ...VIDEO_LAYOUT, cta: { x: 90, y: 1480, w: 800, h: 170 } }).join(','), /zona segura/);
  assert.match(checkLayout({ ...VIDEO_LAYOUT, cta: VIDEO_LAYOUT.caption }).join(','), /sobreposição/);
  assert.match(checkLayout({ ...VIDEO_LAYOUT, cta: { x: 820, y: 1320, w: 150, h: 80 } }).join(','), /direita/);
});

test('timestamps do ElevenLabs mantêm início e fim por palavra', () => {
  const words = wordsFromAlignment({ characters: ['O', 'i', ' ', 'L', 'é', 'o'], character_start_times_seconds: [0, .1, .2, .4, .5, .6], character_end_times_seconds: [.1, .2, .3, .5, .6, .7] });
  assert.deepEqual(words, [{ text: 'Oi', start: 0, end: .2 }, { text: 'Léo', start: .4, end: .7 }]);
  assert.equal(groupWords(words)[0].words.length, 2);
  assert.deepEqual(groupWords(Array.from({ length: 4 }, (_, i) => ({ text: String(i), start: i, end: i + 1 }))).map(c => c.words.length), [2, 2]);
});

test('fallback desconta silêncio interno e distribui por letras', () => {
  const words = estimateWords(['UM MONSTRO VOLTOU'], [[0, 2]], [{ start: .8, end: 1.2 }]);
  assert.equal(words.length, 3);
  assert.equal(words[0].start, 0);
  assert(Math.abs(words.at(-1).end - 2) < 1e-9);
  assert(words[1].start < .8);
  assert(words[1].end > 1.2);
});
