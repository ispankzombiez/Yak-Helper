import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchFighterRolls } from '../stat-matcher.js';
const data = JSON.parse(await readFile(new URL('../yakkamon-catalog.json', import.meta.url), 'utf8'));

test('captured Slowth has its actual rank among the marginal candidates', () => {
  const found = matchFighterRolls(data.species.slolie, data.archetypes.glassCannon, 4, 'C', { hp: 66, atk: 41, def: 11, spd: 6 });
  assert.ok(found.candidates.some((item) => item.percent === 65));
  assert.ok(found.candidates.every((item) => item.grade === 'C'));
});
test('stat checker handles impossible and partial data without treating zero as missing', () => {
  assert.equal(matchFighterRolls(data.species.slolie, data.archetypes.glassCannon, 4, 'C', { hp: 9999 }).candidates.length, 0);
  const partial = matchFighterRolls(data.species.spudling, data.archetypes.tank, 1, 'F', { spd: 0 });
  assert.deepEqual(partial.known, ['spd']);
  assert.ok(partial.candidates.length > 0);
  assert.throws(() => matchFighterRolls(data.species.slolie, data.archetypes.glassCannon, 31, 'C', { hp: 1 }), RangeError);
  assert.throws(() => matchFighterRolls(data.species.slolie, data.archetypes.glassCannon, 4, 'C', {}), RangeError);
});
