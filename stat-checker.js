import { matchFighterRolls } from './stat-matcher.js';
import { LEVEL_CAPS } from './level-cost.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const title = (text) => String(text).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (letter) => letter.toUpperCase());

export function setupStatChecker(data, nameFor) {
  const root = document.querySelector('#stat-checker-tool');
  const options = Object.entries(data.species).sort((a, b) => a[1].dexId.localeCompare(b[1].dexId)).map(([id, mon]) => `<option value="${esc(id)}">${esc(mon.dexId)} · ${esc(nameFor(id))}</option>`).join('');
  root.innerHTML = `<div class="tool-split"><div class="tool-card"><span class="eyebrow">YOUR FIGHTER</span><h3>Enter visible stats</h3><p class="tool-muted">Leave unknown stats blank. Use the same level and archetype as your creature; enter maximum HP, not its current wounded HP.</p><div class="tool-fields"><label class="wide">Yakkamon<select id="check-species">${options}</select></label><label>Archetype<select id="check-archetype"></select></label><label>Fighter level<input id="check-level" type="number" min="1" max="${LEVEL_CAPS.fighter}" step="1" value="4" required></label><label>Growth grade<select id="check-grade"><option value="all">Any grade</option>${['S','A','B','C','D','E','F'].map((g)=>`<option value="${g}">${g} grade</option>`).join('')}</select></label><label>Maximum HP<input id="check-hp" type="number" min="1" step="1" placeholder="Optional"></label><label>ATK<input id="check-atk" type="number" min="0" step="1" placeholder="Optional"></label><label>DEF<input id="check-def" type="number" min="0" step="1" placeholder="Optional"></label><label>SPD<input id="check-spd" type="number" min="0" step="1" placeholder="Optional"></label></div><p class="tool-muted">Enter unbuffed fighter stats; this does not read your game account.</p></div><div class="tool-card" id="check-result" aria-live="polite"></div></div>`;
  const species = root.querySelector('#check-species'), archetype = root.querySelector('#check-archetype');
  const result = root.querySelector('#check-result');
  species.value = 'slolie';
  function setArchetypes() {
    archetype.innerHTML = data.species[species.value].archetypes.map(({ id }) => `<option value="${esc(id)}">${esc(title(id))}</option>`).join('');
  }
  function update() {
    const levelField = root.querySelector('#check-level'), level = Number(levelField.value), observed = {};
    let invalid = !levelField.value || !levelField.validity.valid;
    for (const stat of ['hp', 'atk', 'def', 'spd']) {
      const field = root.querySelector(`#check-${stat}`);
      if (field.value !== '') {
        const value = Number(field.value);
        if (!field.validity.valid || !Number.isSafeInteger(value)) invalid = true;
        else observed[stat] = value;
      }
    }
    const warning = `<p class="tool-note">These are candidates based on each stat’s separate gene bounds—not an exact rank, probability, or proof that all gene values can occur together. Variants, individual stat overrides, equipment, skills, buffs, and farmer rules are not modeled.</p>`;
    if (invalid) { result.innerHTML = `<span class="eyebrow">ROLL CHECK</span><h3>Check your inputs</h3><p class="tool-muted">Enter a fighter level from 1–${LEVEL_CAPS.fighter} and non-negative whole-number stats (HP must be at least 1).</p>${warning}`; return; }
    if (!Object.keys(observed).length) { result.innerHTML = `<span class="eyebrow">ROLL CHECK</span><h3>Ready when you are</h3><p class="tool-muted">Enter at least one stat to see which growth rolls remain possible under this model.</p>${warning}`; return; }
    const { candidates } = matchFighterRolls(data.species[species.value], data.archetypes[archetype.value], level, root.querySelector('#check-grade').value, observed);
    if (!candidates.length) { result.innerHTML = `<span class="eyebrow">ROLL CHECK</span><h3>No matching rolls</h3><p class="tool-muted">Recheck the values, grade, role and level. An omitted modifier, a variant, or changed game rules could also explain the mismatch.</p>${warning}`; return; }
    const grouped = Object.groupBy ? Object.groupBy(candidates, (x) => x.grade) : candidates.reduce((acc, item) => ((acc[item.grade] ??= []).push(item), acc), {});
    result.innerHTML = `<span class="eyebrow">ROLL CHECK</span><h3>${candidates.length} candidate ${candidates.length === 1 ? 'roll' : 'rolls'}</h3><p class="tool-muted">Matches ${Object.keys(observed).length} entered ${Object.keys(observed).length === 1 ? 'stat' : 'stats'} within the modeled per-stat bounds.</p><div class="candidate-groups">${Object.entries(grouped).reverse().map(([grade, entries]) => `<div><strong>${esc(grade)} grade</strong><span>${entries.map((item)=>`${item.percent}%`).join(' · ')}</span></div>`).join('')}</div>${warning}`;
  }
  species.addEventListener('change', () => { setArchetypes(); update(); });
  root.querySelectorAll('input, select').forEach((field) => { if (field !== species) field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', update); });
  setArchetypes(); update();
  return (id) => { if (!data.species[id]) return; species.value = id; setArchetypes(); update(); };
}
