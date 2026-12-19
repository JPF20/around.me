import test from 'node:test';
import assert from 'node:assert/strict';
import { cardModel, renderCard } from '../src/card.js';
import { t } from '../src/i18n.js';

const garden = {
  id: 'jardim-estrela', type: 'garden', lat: 38.712, lon: -9.159, year: 1852,
  name: { en: 'Jardim da Estrela' },
  fields: {
    area: { value: '4.6 ha', source: { label: 'CML', url: 'https://dados.cm-lisboa.pt' } },
    designer: { value: 'Unknown designer' },
  },
  species: ['Celtis australis'],
  blurb: { en: 'A romantic garden.', pt: 'Um jardim romântico.' },
};
const building = {
  id: 'basilica', type: 'building', lat: 38.713, lon: -9.160, year: '1779–1790',
  name: { en: 'Basílica da Estrela', pt: 'Basílica da Estrela' },
  fields: {
    author: { value: 'Mateus Vicente de Oliveira', source: { label: 'SIPA', url: 'https://monumentos.gov.pt' } },
    style: { value: 'Late Baroque', source: { label: 'SIPA', url: 'https://monumentos.gov.pt' } },
  },
};

test('garden tag is GARDEN · 1852', () => {
  assert.equal(cardModel(garden, 'en').tag, 'GARDEN · 1852');
});

test('PT tag uses the PT type label', () => {
  assert.equal(cardModel(garden, 'pt').tag, 'JARDIM · 1852');
});

test('building lines include author and style', () => {
  const m = cardModel(building, 'en');
  assert.ok(m.lines.some((l) => l.includes('Mateus Vicente de Oliveira')));
  assert.ok(m.lines.some((l) => l.includes('Late Baroque')));
});

test('PT request with name.pt missing falls back to name.en', () => {
  assert.equal(cardModel(garden, 'pt').title, 'Jardim da Estrela');
});

test('PT blurb is used when present', () => {
  assert.equal(cardModel(garden, 'pt').blurb, 'Um jardim romântico.');
});

test('field with no source is listed in unverified', () => {
  assert.deepEqual(cardModel(garden, 'en').unverified, ['designer']);
});

test('sources are collected without duplicates', () => {
  assert.equal(cardModel(building, 'en').sources.length, 1);
});

test('renderCard escapes < in text', () => {
  const html = renderCard(cardModel({ ...building, name: { en: '<script>x' } }, 'en'));
  assert.ok(!html.includes('<script>x'));
  assert.ok(html.includes('&lt;script&gt;x'));
});

test('t falls back to EN and never returns undefined', () => {
  assert.equal(t('only.en.key', 'pt'), 'only.en.key');
  assert.equal(t('type.tree', 'pt'), 'ÁRVORE NOTÁVEL');
});

test('EN request with only a PT blurb shows it, marked as PT', () => {
  const m = cardModel({ ...building, blurb: { pt: 'Texto da CML.' } }, 'en');
  assert.equal(m.blurb, 'Texto da CML.');
  assert.equal(m.blurbLang, 'pt');
});

test('new field labels are translated', () => {
  assert.equal(t('f.address', 'en'), 'Address');
  assert.equal(t('f.award', 'pt'), 'Prémio');
});

test('EN request with only name.pt falls back to the PT name', () => {
  assert.equal(cardModel({ ...building, name: { pt: 'Jardim da Burra' } }, 'en').title, 'Jardim da Burra');
});
