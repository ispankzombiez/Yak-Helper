// Level-up charm rules from main-DqZS2oMd.js and nodes-CuT-JccK.js,
// captured December 6, 2026. Totals exclude already-owned charms.
export const LEVEL_CAPS = Object.freeze({ fighter: 30, farmer: 10 });
const RARITIES = ['common', 'uncommon', 'exotic'];
const RARITY_MULTIPLIER = { common: 1, uncommon: 1, exotic: 1, rare: 2, legendary: 2 };

const usual = (type) => Object.fromEntries(RARITIES.map((rarity) => [rarity, [`${type}.${rarity}`]]));
const CHARM_POOLS = {
  normal: usual('normal'), grass: usual('grass'), fire: usual('fire'), rock: usual('rock'),
  bug: usual('bug'), water: usual('water'),
  electric: { ...usual('electric'), uncommon: ['normal.uncommon'] },
  wind: { ...usual('wind'), uncommon: ['bug.uncommon'] },
  ice: { ...usual('ice'), uncommon: ['rock.uncommon'] },
  dark: { common: ['ice.common'], uncommon: ['ice.common', 'electric.common'], exotic: ['dark.exotic'] },
  psychic: { common: ['psychic.common'], uncommon: ['fire.uncommon'], exotic: ['water.exotic'] },
  spirit: { common: ['wind.common'], uncommon: ['wind.common', 'water.common'], exotic: ['spirit.exotic'] },
  dragon: { common: ['fire.common', 'water.common', 'grass.common'], uncommon: ['fire.uncommon', 'grass.uncommon', 'rock.uncommon'], exotic: ['electric.exotic', 'ice.exotic', 'wind.exotic'] }
};
const CHARM_SUBSTITUTIONS = {
  'wind.common': 'water.common', 'electric.common': 'water.common', 'ice.common': 'water.common',
  'ice.exotic': 'water.exotic', 'fire.exotic': 'fire.uncommon'
};
const THRESHOLDS = {
  fighter: { common: { from: 2, origin: 0, step: 4, scale: 1 }, uncommon: { from: 11, origin: 10, step: 3, scale: 0 }, exotic: { from: 21, origin: 20, step: 4, scale: 0 } },
  farmer: { common: { from: 2, origin: 0, step: 3, scale: 1 }, uncommon: { from: 5, origin: 4, step: 2.5, scale: 0 }, exotic: { from: 8, origin: 7, step: 2, scale: 0 } }
};

export function levelCharmCost(mon, role, level) {
  if (!mon || !CHARM_POOLS[mon.type] || !Object.hasOwn(RARITY_MULTIPLIER, mon.rarity) || !Object.hasOwn(LEVEL_CAPS, role) || !Number.isInteger(level) || level < 2 || level > LEVEL_CAPS[role]) {
    throw new RangeError('Choose a supported species, role, and destination level within the current cap.');
  }
  const cost = {};
  for (const rarity of RARITIES) {
    const rule = THRESHOLDS[role][rarity];
    if (level < rule.from) continue;
    const count = Math.max(1, Math.ceil(rule.scale * (level - rule.origin) / rule.step - 1e-9)) * RARITY_MULTIPLIER[mon.rarity];
    const pool = CHARM_POOLS[mon.type][rarity].map((key) => CHARM_SUBSTITUTIONS[key] ?? key);
    const base = Math.floor(count / pool.length), remainder = count % pool.length;
    pool.forEach((key, index) => {
      const position = (index + pool.length - level % pool.length) % pool.length;
      const amount = base + (position < remainder ? 1 : 0);
      if (amount > 0) cost[key] = (cost[key] ?? 0) + amount;
    });
  }
  return cost;
}

export function levelPlan(mon, role, from, to) {
  if (!mon || !Object.hasOwn(CHARM_POOLS, mon.type) || !Object.hasOwn(RARITY_MULTIPLIER, mon.rarity) || !Object.hasOwn(LEVEL_CAPS, role) || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || from > LEVEL_CAPS[role] || to < from || to > LEVEL_CAPS[role]) {
    throw new RangeError('Choose a current and target level within the selected role’s cap; the target cannot be lower.');
  }
  const total = {}, steps = [];
  for (let level = from + 1; level <= to; level++) {
    const cost = levelCharmCost(mon, role, level);
    steps.push({ level, cost });
    for (const [key, amount] of Object.entries(cost)) total[key] = (total[key] ?? 0) + amount;
  }
  return { total, steps };
}

export function analyzeInventory(mon, role, from, to, owned) {
  const { total: required } = levelPlan(mon, role, from, to);
  if (!owned || typeof owned !== 'object' || Object.values(owned).some((value) => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Charm quantities must be non-negative whole numbers.');
  }
  const missing = {};
  for (const [key, count] of Object.entries(required)) {
    const shortfall = count - (owned[key] ?? 0);
    if (shortfall > 0) missing[key] = shortfall;
  }
  const remaining = { ...owned };
  let maxLevel = from;
  while (maxLevel < LEVEL_CAPS[role]) {
    const cost = levelCharmCost(mon, role, maxLevel + 1);
    if (Object.entries(cost).some(([key, count]) => (remaining[key] ?? 0) < count)) break;
    for (const [key, count] of Object.entries(cost)) remaining[key] -= count;
    maxLevel++;
  }
  return { required, missing, maxLevel };
}
