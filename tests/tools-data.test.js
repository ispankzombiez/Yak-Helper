import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchupRows, matchupSummary, renderMatchupChart } from '../tools-views.js';
const game = JSON.parse(await readFile(new URL('../game-tools-data.json', import.meta.url), 'utf8'));
const catalog = JSON.parse(await readFile(new URL('../yakkamon-catalog.json', import.meta.url), 'utf8'));

test('type chart covers all types with valid client outcomes', () => {
  const types = Object.keys(game.matchups);
  assert.equal(types.length, 13);
  for (const attack of types) for (const defense of types) assert.ok(['SUPER', 'RESIST', 'NEUTRAL'].includes(game.matchups[attack][defense]));
  assert.equal(game.matchups.fire.grass, 'SUPER');
  assert.equal(game.matchups.grass.fire, 'RESIST');
});
test('matchup summary separates outgoing strengths from incoming weaknesses', () => {
  assert.deepEqual(matchupSummary(game.matchups, 'fire'), {
    effectiveAgainst: ['grass', 'ice', 'rock'],
    weakAgainst: ['dragon', 'rock', 'water']
  });
  assert.deepEqual(matchupSummary(game.matchups, 'grass'), {
    effectiveAgainst: ['dragon', 'rock', 'spirit', 'water'],
    weakAgainst: ['bug', 'fire', 'spirit']
  });
  assert.throws(() => matchupSummary(game.matchups, 'unknown'), RangeError);
});
test('all matchup rows distinguish offensive and defensive outcomes', () => {
  const rows = matchupRows(game.matchups);
  const types = Object.keys(game.matchups).sort();
  assert.deepEqual(rows.map((row) => row.type), types);
  for (const row of rows) {
    assert.deepEqual(row.effectiveAgainst, types.filter((defender) => game.matchups[row.type][defender] === 'SUPER'));
    assert.deepEqual(row.resistedBy, types.filter((defender) => game.matchups[row.type][defender] === 'RESIST'));
    assert.deepEqual(row.weakAgainst, types.filter((attacker) => game.matchups[attacker][row.type] === 'SUPER'));
    assert.deepEqual(row.resists, types.filter((attacker) => game.matchups[attacker][row.type] === 'RESIST'));
  }
  const fire = rows.find((row) => row.type === 'fire');
  assert.deepEqual(fire.resistedBy, ['dragon', 'psychic', 'water']);
  assert.deepEqual(fire.resists, ['grass', 'spirit', 'wind']);
  assert.ok(fire.effectiveAgainst.includes('grass') && fire.resists.includes('grass'), 'the chart must not assume matchups are reciprocal');
});
test('matchup chart renders every type and clearly labeled directions', () => {
  const html = renderMatchupChart(game.matchups);
  assert.equal((html.match(/<th scope="row">/g) || []).length, Object.keys(game.matchups).length);
  assert.match(html, /<table class="matchup-chart">/);
  for (const label of ['Strong against', 'Resisted by', 'Weak to', 'Resists']) assert.ok(html.includes(label));
  assert.doesNotMatch(html, /<select/);
  assert.match(renderMatchupChart({ normal: { normal: 'NEUTRAL' } }), /class="matchup-none">None/);
});
test('farmer jobs and native pools reference known game records', () => {
  assert.deepEqual(game.jobs.grass, [{ job: 'regen', level: 3 }]);
  assert.ok(game.irrigateTypes.includes('water'));
  assert.ok(game.nativePools.mistmere.some((entry) => entry.species === 'slolie'));
  for (const entries of Object.values(game.nativePools)) for (const entry of entries) assert.ok(catalog.species[entry.species]);
});
