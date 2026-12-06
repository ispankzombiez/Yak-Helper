// Fighter projection based on config-D7Ok-rt6.js and nodes-CuT-JccK.js.
// Models a generated fighter's growth rank and genes, without per-stat overrides.
const STATS = ['hp', 'atk', 'def', 'spd'];
const TIERS = [
  { grade: 'F', min: 0.35, max: 0.44 },
  { grade: 'E', min: 0.45, max: 0.54 },
  { grade: 'D', min: 0.55, max: 0.64 },
  { grade: 'C', min: 0.65, max: 0.74 },
  { grade: 'B', min: 0.75, max: 0.84 },
  { grade: 'A', min: 0.85, max: 0.94 },
  { grade: 'S', min: 0.95, max: 1 }
];
const RARITY_RANK = { common: 0, uncommon: 1, exotic: 2, rare: 3, legendary: 4 };

export function growthGrade(percent) {
  const rounded = Math.round(percent * 100) / 100;
  return TIERS.find((tier) => rounded <= tier.max)?.grade ?? 'S';
}

function growthMultiplier(mon, archetype, tierRank) {
  const rounded = Math.round(tierRank * 100) / 100;
  let index = TIERS.findIndex((tier) => rounded <= tier.max);
  if (index < 0) index = TIERS.length - 1;
  const tier = TIERS[index];
  const fraction = (Math.min(tier.max, Math.max(tier.min, rounded)) - tier.min) / (tier.max - tier.min + 0.01);
  const score = 2 * RARITY_RANK[mon.rarity] + index + fraction;
  const budget = 278.7 * 1.1 ** score;
  const weightedTotal = STATS.reduce((sum, stat) => sum + mon[`base${stat[0].toUpperCase()}${stat.slice(1)}`] * archetype[stat], 0);
  return Math.round(budget / weightedTotal * 1000) / 1000;
}

function statInputs(mon, archetype, tierRank, genes) {
  const multiplier = growthMultiplier(mon, archetype, tierRank);
  return Object.fromEntries(STATS.map((stat) => {
    const gene = genes?.[stat] ?? 0.5;
    return [stat, mon[`base${stat[0].toUpperCase()}${stat.slice(1)}`] * archetype[stat] * multiplier * 1.1 ** (3 * (2 * gene - 1))];
  }));
}

export function projectFighter(mon, archetype, level, tierRank, genes) {
  if (!mon || !archetype || !Number.isInteger(level) || level < 1 || level > 60 || !Number.isFinite(tierRank) || tierRank < 0.35 || tierRank > 1) {
    throw new RangeError('Choose a fighter level from 1–60 and a growth value from 35–100%.');
  }
  const effectiveLevel = 1 + 98 * (level - 1) / 59;
  const scaled = statInputs(mon, archetype, tierRank, genes);
  const hpCurve = 0.5 + 0.35 * (effectiveLevel - 1) / 98;
  const hp = Math.max(1, Math.round(scaled.hp * (4 / 7) * (hpCurve / (1 - hpCurve))));
  const otherStat = (value, offset) => Math.floor(value * (0.05 + 0.95 * Math.log((effectiveLevel + offset) / (1 + offset)) / Math.log((99 + offset) / (1 + offset))));
  const levelBonus = 1 + (level >= 10 ? 0.1 : 0) + (level >= 20 ? 0.1 : 0);
  return {
    hp: Math.round(hp * levelBonus),
    atk: Math.round(otherStat(scaled.atk, 8) * levelBonus),
    def: Math.round(otherStat(scaled.def, 6) * levelBonus),
    spd: Math.round(otherStat(scaled.spd, 7) * levelBonus)
  };
}

// Bounds of the client's weighted, rounded gene construction for each stat.
// The extrema are evaluated separately: one creature cannot generally attain
// every maximum or minimum at once. These are bounds, not roll probabilities.
export function fighterGeneBounds(mon, archetype, level, tierRank) {
  const neutral = projectFighter(mon, archetype, level, tierRank);
  const weights = Object.fromEntries(STATS.map((stat) => [stat, mon[`base${stat[0].toUpperCase()}${stat.slice(1)}`] * archetype[stat]]));
  const sum = STATS.reduce((total, stat) => total + weights[stat], 0);
  for (const stat of STATS) weights[stat] /= sum;
  const genesFor = (target, high) => {
    const rolls = Object.fromEntries(STATS.map((stat) => [stat, (stat === target) === high ? 1 - 1e-12 : 0]));
    const average = STATS.reduce((total, stat) => total + weights[stat] * rolls[stat], 0);
    return Object.fromEntries(STATS.map((stat) => [stat, Math.round((0.5 + (rolls[stat] - average) * (0.666 - 0.5)) * 1000) / 1000]));
  };
  return Object.fromEntries(STATS.map((stat) => {
    const lowGenes = genesFor(stat, false), highGenes = genesFor(stat, true);
    return [stat, {
      min: projectFighter(mon, archetype, level, tierRank, lowGenes)[stat],
      max: projectFighter(mon, archetype, level, tierRank, highGenes)[stat],
      neutral: neutral[stat],
      preLevelMin: statInputs(mon, archetype, tierRank, lowGenes)[stat],
      preLevelMax: statInputs(mon, archetype, tierRank, highGenes)[stat]
    }];
  }));
}

export function fighterGradeBounds(mon, archetype, level, tierRank) {
  const tier = TIERS.find((item) => item.grade === growthGrade(tierRank));
  const current = fighterGeneBounds(mon, archetype, level, tierRank);
  const low = fighterGeneBounds(mon, archetype, level, tier.min);
  const high = fighterGeneBounds(mon, archetype, level, tier.max);
  return Object.fromEntries(STATS.map((stat) => [stat, {
    min: low[stat].min,
    max: high[stat].max,
    neutral: current[stat].neutral,
    preLevelMin: low[stat].preLevelMin,
    preLevelMax: high[stat].preLevelMax
  }]));
}
