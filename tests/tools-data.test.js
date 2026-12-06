import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchupSummary } from '../tools-views.js';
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
test('farmer jobs and native pools reference known game records', () => {
  assert.deepEqual(game.jobs.grass, [{ job: 'regen', level: 3 }]);
  assert.ok(game.irrigateTypes.includes('water'));
  assert.ok(game.nativePools.mistmere.some((entry) => entry.species === 'slolie'));
  for (const entries of Object.values(game.nativePools)) for (const entry of entries) assert.ok(catalog.species[entry.species]);
});
