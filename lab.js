import { projectFighter, growthGrade, fighterGeneBounds, fighterGradeBounds } from './analytics.js';
import { LEVEL_CAPS } from './level-cost.js';

const escapeHTML = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const title = (text) => String(text).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (letter) => letter.toUpperCase());

export function setupLab(data, nameFor) {
  const grid = document.querySelector('#lab-grid');
  const results = document.querySelector('#lab-results');
  let rollScope = 'grade';
  const species = Object.entries(data.species).sort((a, b) => a[1].dexId.localeCompare(b[1].dexId));
  const options = species.map(([id, mon]) => `<option value="${escapeHTML(id)}">${escapeHTML(mon.dexId)} · ${escapeHTML(nameFor(id))}</option>`).join('');
  grid.innerHTML = ['A', 'B'].map((side) => `<div class="lab-card" data-side="${side}"><div class="lab-card-top"><span class="eyebrow">COMPARISON ${side}</span><span class="lab-letter">${side}</span></div><label>Species<select class="lab-species" aria-label="Species ${side}">${options}</select></label><div class="lab-fields"><label>Archetype<select class="lab-archetype" aria-label="Archetype ${side}"></select></label><label>Fighter level<input class="lab-level" type="number" min="1" max="${LEVEL_CAPS.fighter}" step="1" value="20" required aria-label="Fighter level ${side}"></label><label>Growth roll (%)<input class="lab-growth" type="number" min="35" max="100" step="1" value="70" required aria-label="Growth roll ${side}"></label></div><p class="lab-card-note"></p></div>`).join('');
  const cards = [...grid.querySelectorAll('.lab-card')];
  cards[0].querySelector('.lab-species').value = 'spudling';
  cards[1].querySelector('.lab-species').value = 'slolie';

  function updateArchetypes(card) {
    const mon = data.species[card.querySelector('.lab-species').value];
    card.querySelector('.lab-archetype').innerHTML = mon.archetypes.map((item) => `<option value="${escapeHTML(item.id)}">${escapeHTML(title(item.id))} · ${(item.weight * 100).toFixed(0)}% weight</option>`).join('');
  }
  function update() {
    const comparisons = cards.map((card) => {
      const id = card.querySelector('.lab-species').value;
      const mon = data.species[id];
      const archetype = data.archetypes[card.querySelector('.lab-archetype').value];
      const levelField = card.querySelector('.lab-level');
      const growthField = card.querySelector('.lab-growth');
      const level = Number(levelField.value);
      const growth = Number(growthField.value);
      if (!levelField.value || !growthField.value || !levelField.validity.valid || !growthField.validity.valid) {
        card.querySelector('.lab-card-note').textContent = `Enter a whole level from 1–${LEVEL_CAPS.fighter} and a whole growth value from 35–100%.`;
        return null;
      }
      card.querySelector('.lab-card-note').textContent = `${title(mon.type)} · ${title(mon.rarity)} species · ${growthGrade(growth / 100)} growth band`;
      const grade = growthGrade(growth / 100);
      const ranges = rollScope === 'grade' ? fighterGradeBounds(mon, archetype, level, growth / 100) : fighterGeneBounds(mon, archetype, level, growth / 100);
      return { id, level, growth, grade, stats: projectFighter(mon, archetype, level, growth / 100), ranges };
    });
    if (comparisons.some((value) => !value)) {
      results.innerHTML = '<p class="lab-error">Fix the highlighted inputs to see a comparison.</p>';
      return;
    }
    const [left, right] = comparisons;
    results.innerHTML = `<div class="lab-result-heading"><div><span class="eyebrow">SIDE BY SIDE</span><h3>Projected fighter stats</h3></div><span class="lab-result-caption">Difference = A minus B</span></div><div class="table-scroll"><table class="comparison-table"><thead><tr><th scope="col">Stat</th><th scope="col">A · ${escapeHTML(nameFor(left.id))}</th><th scope="col">B · ${escapeHTML(nameFor(right.id))}</th><th scope="col">Difference</th></tr></thead><tbody>${[['hp', 'HP'], ['atk', 'ATK'], ['def', 'DEF'], ['spd', 'SPD']].map(([key, label]) => {
      const a = left.stats[key], b = right.stats[key], difference = a - b;
      return `<tr><th scope="row">${label}</th><td class="${a > b ? 'leading-stat' : ''}">${a}</td><td class="${b > a ? 'leading-stat' : ''}">${b}</td><td>${difference > 0 ? '+' : ''}${difference}</td></tr>`;
    }).join('')}</tbody></table></div>
      <section class="roll-section" aria-labelledby="roll-section-title"><div class="lab-result-heading"><div><span class="eyebrow">INDIVIDUAL VARIATION</span><h3 id="roll-section-title">Possible stat rolls</h3></div><label class="roll-scope-label">Range scope <select id="roll-scope" aria-label="Stat roll range scope"><option value="grade" ${rollScope === 'grade' ? 'selected' : ''}>Whole growth grade</option><option value="exact" ${rollScope === 'exact' ? 'selected' : ''}>Exact growth roll</option></select></label></div><p class="roll-intro">${rollScope === 'grade' ? 'Modeled bounds across the selected letter grade and gene rolls, useful when the exact roll is unknown.' : 'Modeled gene bounds at the entered exact growth roll.'} Set the level to the capture level to explore starting stats. These are bounds, not probabilities. Bars for the same stat share a scale; the dot is neutral genes at the entered roll.</p><div class="roll-grid">${comparisons.map((item, index) => `<div class="roll-card"><div class="roll-card-heading"><strong>${index === 0 ? 'A' : 'B'} · ${escapeHTML(nameFor(item.id))}</strong><span>Lv ${item.level} · ${rollScope === 'grade' ? `${item.grade} grade` : `${item.growth}% roll`}</span></div>${[['hp', 'HP'], ['atk', 'ATK'], ['def', 'DEF'], ['spd', 'SPD']].map(([key, label]) => {
        const range = item.ranges[key], scale = Math.max(left.ranges[key].max, right.ranges[key].max, 1);
        const start = range.min / scale * 100, end = range.max / scale * 100, dot = range.neutral / scale * 100;
        return `<div class="roll-row"><div class="roll-row-top"><strong>${label}</strong><span>${range.min}–${range.max}</span></div><div class="roll-track" aria-hidden="true"><span class="roll-fill" style="left:${start}%;width:${Math.max(1, end - start)}%"></span><span class="roll-marker" style="left:${dot}%"></span></div><div class="roll-detail">Neutral ${range.neutral} <span>·</span> pre-level input ≈ ${range.preLevelMin.toFixed(1)}–${range.preLevelMax.toFixed(1)}</div></div>`;
      }).join('')}</div>`).join('')}</div><p class="roll-footnote">Ranges use the client’s normal gene model, holding species, archetype, and fighter level fixed${rollScope === 'exact' ? ', and the growth roll fixed' : ' while varying the growth roll within the grade'}. Each stat’s extremes are considered separately and may not occur together. Pre-level inputs are intermediate formula values—not the species base values or displayed in-game stats. Variants, individual stat overrides, and other modifiers are excluded.</p></section>`;
  }
  results.addEventListener('change', (event) => {
    if (event.target.id !== 'roll-scope') return;
    rollScope = event.target.value;
    update();
    results.querySelector('#roll-scope')?.focus();
  });
  cards.forEach((card) => {
    updateArchetypes(card);
    card.querySelector('.lab-species').addEventListener('change', () => { updateArchetypes(card); update(); });
    card.querySelector('.lab-archetype').addEventListener('change', update);
    card.querySelector('.lab-level').addEventListener('input', update);
    card.querySelector('.lab-growth').addEventListener('input', update);
  });
  update();
  return (id) => {
    if (!data.species[id]) return;
    cards[0].querySelector('.lab-species').value = id;
    updateArchetypes(cards[0]);
    update();
  };
}
