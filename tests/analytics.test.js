import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { projectFighter, growthGrade, fighterGeneBounds, fighterGradeBounds } from '../analytics.js';

const data = JSON.parse(await readFile(new URL('../yakkamon-catalog.json', import.meta.url), 'utf8'));
// Captured from the client with role=fighter, a generated tierRank and the
// corresponding client-computed tierPercent, no genes or stat override.
const cases = [
  ['spudling', 'tank', 0.70, 1, { hp: 129, atk: 2, def: 5, spd: 0 }],
  ['spudling', 'tank', 0.70, 10, { hp: 176, atk: 19, def: 53, spd: 7 }],
  ['waddla', 'swift', 0.90, 30, { hp: 227, atk: 169, def: 48, spd: 65 }],
  ['sassoon', 'bruiser', 0.70, 20, { hp: 382, atk: 166, def: 62, spd: 26 }],
  ['placeholder50', 'swift', 0.97, 60, { hp: 1382, atk: 317, def: 178, spd: 389 }],
  ['blazhos', 'balanced', 0.55, 60, { hp: 748, atk: 71, def: 78, spd: 24 }],
  ['placeholder30', 'swift', 0.85, 9, { hp: 176, atk: 131, def: 34, spd: 52 }],
  ['waddla', 'balanced', 0.35, 1, { hp: 78, atk: 3, def: 2, spd: 1 }],
  ['slolie', 'glassCannon', 0.65, 4, { hp: 64, atk: 41, def: 11, spd: 5 }]
];
for (const [id, archetype, tier, level, expected] of cases) {
  test(`client fixture ${id} ${archetype} level ${level} tier ${tier}`, () => {
    assert.deepEqual(projectFighter(data.species[id], data.archetypes[archetype], level, tier), expected);
  });
}
test('growth grades and invalid inputs', () => {
  assert.equal(growthGrade(0.7), 'C');
  assert.equal(growthGrade(0.95), 'S');
  assert.throws(() => projectFighter(data.species.waddla, data.archetypes.balanced, 61, 0.7), RangeError);
  assert.throws(() => projectFighter(data.species.waddla, data.archetypes.balanced, 1, 0.34), RangeError);
});
test('captured Slowth genes reproduce the client stat calculation', () => {
  const genes = { hp: 0.536, atk: 0.474, def: 0.512, spd: 0.525 };
  assert.deepEqual(projectFighter(data.species.slolie, data.archetypes.glassCannon, 4, 0.65, genes), { hp: 66, atk: 41, def: 11, spd: 6 });
});
const boundsCases = [
  ['slolie', 'glassCannon', 0.65, 4, { hp: [60, 69], atk: [39, 43], def: [10, 12], spd: [5, 6] }],
  ['spudling', 'tank', 0.70, 20, { hp: [235, 254], atk: [28, 32], def: [78, 90], spd: [10, 12] }],
  ['placeholder50', 'swift', 0.97, 60, { hp: [1297, 1474], atk: [295, 341], def: [163, 192], spd: [364, 415] }]
];
for (const [id, archetype, tier, level, expected] of boundsCases) {
  test(`client gene bounds ${id} level ${level}`, () => {
    const bounds = fighterGeneBounds(data.species[id], data.archetypes[archetype], level, tier);
    for (const [stat, range] of Object.entries(expected)) {
      assert.deepEqual([bounds[stat].min, bounds[stat].max], range);
      assert.ok(bounds[stat].min <= bounds[stat].neutral && bounds[stat].neutral <= bounds[stat].max);
    }
  });
}
test('whole C-grade Slowth bounds include the captured individual', () => {
  const bounds = fighterGradeBounds(data.species.slolie, data.archetypes.glassCannon, 4, 0.70);
  const expected = { hp: [60, 75], atk: [39, 47], def: [10, 13], spd: [5, 7] };
  const captured = { hp: 66, atk: 41, def: 11, spd: 6 };
  for (const [stat, range] of Object.entries(expected)) {
    assert.deepEqual([bounds[stat].min, bounds[stat].max], range);
    assert.ok(bounds[stat].min <= captured[stat] && captured[stat] <= bounds[stat].max);
  }
});
