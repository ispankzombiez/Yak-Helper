import { fighterGeneBounds, growthGrade } from './analytics.js';
import { LEVEL_CAPS } from './level-cost.js';

// Marginal interval filtering only: accepted rolls are candidates, not proof
// that all four gene values are jointly attainable or equally likely.
export function matchFighterRolls(mon, archetype, level, grade, observed) {
  if (!mon || !archetype || !Number.isInteger(level) || level < 1 || level > LEVEL_CAPS.fighter || !observed || typeof observed !== 'object') throw new RangeError('Choose a valid fighter and level.');
  const grades = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
  if (grade !== 'all' && !grades.includes(grade)) throw new RangeError('Choose a valid growth grade.');
  const stats = ['hp', 'atk', 'def', 'spd'];
  const known = stats.filter((key) => observed[key] !== undefined && observed[key] !== null);
  if (!known.length || known.some((key) => !Number.isSafeInteger(observed[key]) || observed[key] < (key === 'hp' ? 1 : 0))) throw new RangeError('Enter at least one valid whole-number stat.');
  const candidates = [];
  for (let percent = 35; percent <= 100; percent++) {
    const rank = percent / 100, band = growthGrade(rank);
    if (grade !== 'all' && band !== grade) continue;
    const bounds = fighterGeneBounds(mon, archetype, level, rank);
    if (known.every((key) => observed[key] >= bounds[key].min && observed[key] <= bounds[key].max)) candidates.push({ percent, grade: band });
  }
  return { candidates, known };
}
