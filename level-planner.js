import { LEVEL_CAPS, levelPlan } from './level-cost.js';

const escapeHTML = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const title = (text) => String(text).replace(/\b\w/g, (letter) => letter.toUpperCase());
const formatNumber = (n) => n.toLocaleString();
const rarityOrder = { common: 0, uncommon: 1, exotic: 2 };
const sortedCosts = (cost) => Object.entries(cost).sort(([a], [b]) => {
  const [typeA, rarityA] = a.split('.'), [typeB, rarityB] = b.split('.');
  return rarityOrder[rarityA] - rarityOrder[rarityB] || typeA.localeCompare(typeB);
});

export function setupLevelPlanner(data, nameFor) {
  const root = document.querySelector('#level-planner');
  const entries = Object.entries(data.species).sort((a, b) => a[1].dexId.localeCompare(b[1].dexId));
  const options = entries.map(([id, mon]) => `<option value="${escapeHTML(id)}">${escapeHTML(mon.dexId)} · ${escapeHTML(nameFor(id))}</option>`).join('');
  root.innerHTML = `<div class="level-layout"><div class="level-input-card"><div class="level-card-heading"><span class="eyebrow">YOUR TRAINING PLAN</span><span class="level-card-icon" aria-hidden="true">✦</span></div><h3>Choose your Yakkamon</h3><p class="level-card-description">Choose its role and the levels you want to plan.</p><div class="level-fields"><label class="level-species-field">Yakkamon<select id="level-species">${options}</select></label><label>Role<select id="level-role"><option value="fighter">Fighter</option><option value="farmer">Farmer</option></select></label><label>Current level<input id="level-from" type="number" min="1" max="30" step="1" value="1" required></label><label>Target level<input id="level-to" type="number" min="1" max="30" step="1" value="10" required></label></div><p class="level-selection-info" id="level-selection-info"></p><p class="level-input-hint" id="level-input-hint"></p></div><div id="level-output" class="level-output" aria-live="polite"></div></div><div id="level-breakdown"></div>`;
  const speciesField = root.querySelector('#level-species');
  const roleField = root.querySelector('#level-role');
  const fromField = root.querySelector('#level-from');
  const toField = root.querySelector('#level-to');
  const output = root.querySelector('#level-output');
  const breakdown = root.querySelector('#level-breakdown');
  speciesField.value = 'spudling';

  function update() {
    const id = speciesField.value, mon = data.species[id], role = roleField.value;
    const cap = LEVEL_CAPS[role], from = Number(fromField.value), to = Number(toField.value);
    root.querySelector('#level-selection-info').textContent = `${title(mon.type)} type · ${title(mon.rarity)} species`;
    root.querySelector('#level-input-hint').textContent = `${title(role)} level cap in this client snapshot: ${cap}. Costs are based on the destination levels.`;
    if (!fromField.value || !toField.value || !fromField.validity.valid || !toField.validity.valid || to < from) {
      output.innerHTML = `<div class="level-error" role="status"><strong>Check your levels</strong><span>Enter whole levels from 1 to ${cap}. The target must be equal to or above the current level.</span></div>`;
      breakdown.innerHTML = '';
      return;
    }
    const plan = levelPlan(mon, role, from, to), amounts = sortedCosts(plan.total);
    const sum = amounts.reduce((total, [, count]) => total + count, 0);
    if (!amounts.length) {
      output.innerHTML = `<div class="level-output-heading"><div><span class="eyebrow">YOUR TOTAL</span><h3>No charms needed</h3></div><span class="level-total-number">0</span></div><p class="level-result-note">Your current level already matches your target.</p>`;
      breakdown.innerHTML = '';
      return;
    }
    const charms = amounts.map(([key, count]) => {
      const [type, rarity] = key.split('.');
      return `<li class="charm-item"><span class="charm-symbol type-${escapeHTML(type)}" aria-hidden="true">✦</span><span class="charm-label"><strong>${escapeHTML(title(type))}</strong><small>${escapeHTML(title(rarity))} charm</small></span><strong class="charm-amount">×${formatNumber(count)}</strong></li>`;
    }).join('');
    output.innerHTML = `<div class="level-output-heading"><div><span class="eyebrow">YOUR TOTAL</span><h3>Charms needed</h3><p>${escapeHTML(nameFor(id))} · Lv ${from} → ${to}</p></div><div class="level-total"><strong class="level-total-number">${formatNumber(sum)}</strong><span>TOTAL CHARMS</span></div></div><ul class="charm-list">${charms}</ul><p class="level-result-note">Totals include every level from ${from + 1} through ${to}; no inventory has been deducted.</p>`;
    const rows = plan.steps.map(({ level, cost }) => `<tr><th scope="row">Level ${level}</th><td>${sortedCosts(cost).map(([key, count]) => { const [type, rarity] = key.split('.'); return `<span class="level-step-charm"><i class="type-${escapeHTML(type)}" aria-hidden="true">✦</i>${escapeHTML(title(type))} ${escapeHTML(title(rarity))} ×${formatNumber(count)}</span>`; }).join('')}</td></tr>`).join('');
    breakdown.innerHTML = `<details class="level-breakdown"><summary><span>Level-by-level breakdown</span><small>${plan.steps.length} ${plan.steps.length === 1 ? 'level' : 'levels'}</small></summary><div class="table-scroll"><table class="level-breakdown-table"><thead><tr><th scope="col">Destination</th><th scope="col">Charms needed</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }
  speciesField.addEventListener('change', update);
  roleField.addEventListener('change', () => {
    const cap = LEVEL_CAPS[roleField.value];
    fromField.max = String(cap);
    toField.max = String(cap);
    if (Number(fromField.value) > cap) fromField.value = String(cap);
    if (Number(toField.value) > cap) toField.value = String(cap);
    update();
  });
  fromField.addEventListener('input', update);
  toField.addEventListener('input', update);
  update();
  return (id) => {
    if (!data.species[id]) return;
    speciesField.value = id;
    update();
  };
}
