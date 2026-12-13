import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFINITIONS, filterDefinitions } from '../definitions.js';

test('glossary entries have unique terms, categories, and catalog-backed examples', async () => {
  const catalog = JSON.parse(await readFile(new URL('../yakkamon-catalog.json', import.meta.url), 'utf8'));
  const names = new Set(Object.values(catalog.skills).map((skill) => skill.name));
  assert.equal(new Set(DEFINITIONS.map((entry) => entry.term.toLowerCase())).size, DEFINITIONS.length);
  for (const entry of DEFINITIONS) {
    assert.ok(entry.term && entry.category && entry.description, 'every definition needs a term, category, and description');
    for (const example of entry.examples ?? []) assert.ok(names.has(example), `${entry.term}: unknown skill ${example}`);
  }
});

test('definitions search covers names, aliases, descriptions, examples, and categories', () => {
  assert.ok(filterDefinitions('echo').some((entry) => entry.term === 'Echo'));
  assert.ok(filterDefinitions('burrow', 'Effects & conditions').some((entry) => entry.term === 'Dig (battle)'));
  assert.ok(filterDefinitions('dig', 'Work & farming').some((entry) => entry.term === 'Dig (farm job)'));
  assert.ok(filterDefinitions('  KNOCKED OUT ').some((entry) => entry.term === 'KO & sacrifice'));
  assert.ok(filterDefinitions('shredder').some((entry) => entry.term === 'Recharge & regrow'));
  assert.deepEqual(filterDefinitions('unlikely search phrase xyz'), []);
  assert.equal(filterDefinitions('', 'not a category').length, 0);
});

test('definitions page is registered with site navigation', async () => {
  const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /'definitions'/);
  assert.match(html, /id="definitions" data-page hidden/);
  assert.match(html, /id="definitions-tool"/);
});
