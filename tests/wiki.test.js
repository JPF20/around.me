import test from 'node:test';
import assert from 'node:assert/strict';
import { bestArticle, trimExtract, commonsThumb } from '../src/wiki.js';

const cands = [
  { title: 'Jardim da Estrela', dist: 40 },
  { title: 'Basílica da Estrela', dist: 20 },
  { title: 'Estrela (Lisboa)', dist: 10 },
];

test('picks the article whose title matches the place name, not just the nearest', () => {
  assert.equal(bestArticle('Basílica da Estrela, compreendendo os túmulos de D. Maria I', cands).title, 'Basílica da Estrela');
  assert.equal(bestArticle('Jardim Guerra Junqueiro - Jardim da Estrela', cands).title, 'Jardim da Estrela');
});
test('returns null when no title is close enough', () => {
  assert.equal(bestArticle('Edifício de Habitação na Rua do Quelhas, 14', cands), null);
});
test('accents and case do not matter', () => {
  assert.equal(bestArticle('basilica da estrela', cands).title, 'Basílica da Estrela');
});
test('extracts are cut at a sentence end, about three sentences or 360 characters', () => {
  const long = 'Uma frase curta. Outra frase aqui. A terceira frase fica. A quarta já não entra.';
  assert.equal(trimExtract(long), 'Uma frase curta. Outra frase aqui. A terceira frase fica.');
  const one = 'x'.repeat(500) + '.';
  assert.ok(trimExtract(one).length <= 361 && trimExtract(one).endsWith('…'));
});
test('a Commons file name becomes a small thumbnail url', () => {
  assert.equal(commonsThumb('Castelo de Beja (1).jpg', 480),
    'https://commons.wikimedia.org/wiki/Special:FilePath/Castelo%20de%20Beja%20(1).jpg?width=480');
});
