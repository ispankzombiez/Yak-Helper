import { LEVEL_CAPS, levelPlan, analyzeInventory } from './level-cost.js';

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
  root.innerHTML = `<div class="level-layout"><div class="level-input-card"><div class="level-card-heading"><span class="eyebrow">YOUR TRAINING PLAN</span><span class="level-card-icon" aria-hidden="true">✦</span></div><h3>Choose your Yakkamon</h3><p class="level-card-description">Select its actual role and the levels you want to plan.</p><div class="level-fields"><label class="level-species-field">Yakkamon<select id="level-species">${options}</select></label><fieldset class="level-role-choices"><legend>Yakkamon role</legend><div class="level-role-options"><label class="level-role-option"><input type="radio" name="level-role" value="fighter" checked><span><strong>Fighter</strong><small>Cap: level ${LEVEL_CAPS.fighter}</small></span></label><label class="level-role-option"><input type="radio" name="level-role" value="farmer"><span><strong>Farmer</strong><small>Cap: level ${LEVEL_CAPS.farmer}</small></span></label></div></fieldset><label>Current level<input id="level-from" type="number" min="1" max="30" step="1" value="1" required></label><label>Target level<input id="level-to" type="number" min="1" max="30" step="1" value="10" required></label></div><p class="level-selection-info" id="level-selection-info"></p><p class="level-input-hint" id="level-input-hint"></p><div class="level-milestones" id="level-milestones"></div></div><div id="level-output" class="level-output" aria-live="polite"></div></div><div id="level-breakdown"></div><div id="inventory-panel"></div>`;
  const speciesField = root.querySelector('#level-species');
  const roleFields = [...root.querySelectorAll('input[name="level-role"]')];
  const fromField = root.querySelector('#level-from');
  const toField = root.querySelector('#level-to');
  const output = root.querySelector('#level-output');
  const breakdown = root.querySelector('#level-breakdown');
  const inventoryPanel = root.querySelector('#inventory-panel');
  const inventory = Object.create(null);
  speciesField.value = 'spudling';

  function inventorySummary() {
    const summary = inventoryPanel.querySelector('#inventory-summary');
    if (!summary) return;
    const fields = [...inventoryPanel.querySelectorAll('[data-charm]')];
    if (fields.some((field) => !field.value || !field.validity.valid || !Number.isSafeInteger(Number(field.value)))) {
      summary.textContent = 'Enter a non-negative whole number for each charm.';
      return;
    }
    const role = root.querySelector('input[name="level-role"]:checked').value;
    const analysis = analyzeInventory(data.species[speciesField.value], role, Number(fromField.value), Number(toField.value), inventory);
    const missing = sortedCosts(analysis.missing).map(([key, count]) => { const [type, rarity] = key.split('.'); return `${formatNumber(count)} ${title(type)} ${title(rarity)}`; });
    summary.textContent = `${missing.length ? `Still needed for target: ${missing.join(', ')}.` : 'You have enough charms for the target.'} With these charms you can reach level ${analysis.maxLevel} from level ${fromField.value}.`;
  }

  function renderInventory(mon, role, from, to) {
    const wasOpen = inventoryPanel.querySelector('details')?.open ?? false;
    const keys = sortedCosts(levelPlan(mon, role, from, LEVEL_CAPS[role]).total);
    inventoryPanel.innerHTML = `<details class="level-breakdown inventory-box" ${wasOpen ? 'open' : ''}><summary><span>Charm inventory planner</span><small>Optional · entered by you</small></summary><div class="inventory-content"><p>Enter the charms you have. The list includes types needed through the role cap, so we can also calculate your maximum affordable level. Values stay in this page only, aren’t sent to the game, and reset on reload.</p>${keys.length ? `<div class="inventory-grid">${keys.map(([key]) => { const [type, rarity] = key.split('.'); return `<label>${escapeHTML(title(type))} ${escapeHTML(title(rarity))}<input data-charm="${escapeHTML(key)}" type="number" min="0" max="9007199254740991" step="1" value="${Number.isSafeInteger(inventory[key]) ? inventory[key] : 0}" required></label>`; }).join('')}</div><p id="inventory-summary" class="inventory-summary" aria-live="polite"></p>` : '<p>This creature is already at the role’s current level cap.</p>'}</div></details>`;
    for (const [key] of keys) if (!Number.isSafeInteger(inventory[key])) inventory[key] = 0;
    inventorySummary();
  }

  function update() {
    const id = speciesField.value, mon = data.species[id], role = root.querySelector('input[name="level-role"]:checked').value;
    const cap = LEVEL_CAPS[role], from = Number(fromField.value), to = Number(toField.value);
    root.querySelector('#level-selection-info').textContent = `${title(mon.type)} type · ${title(mon.rarity)} species`;
    root.querySelector('#level-input-hint').textContent = `${title(role)} level cap in this client snapshot: ${cap}. Costs are based on the destination levels.`;
    const milestones = role === 'farmer' ? [2, 5, 8] : [2, 11, 21];
    root.querySelector('#level-milestones').innerHTML = `<strong>${title(role)} cost milestones</strong><div><span>Common tier <b>Lv ${milestones[0]}+</b></span><span>Uncommon tier <b>Lv ${milestones[1]}+</b></span><span>Exotic tier <b>Lv ${milestones[2]}+</b></span></div><small>These are cost tiers; the actual charm types can vary by species.</small>`;
    if (!fromField.value || !toField.value || !fromField.validity.valid || !toField.validity.valid || to < from) {
      output.innerHTML = `<div class="level-error" role="status"><strong>Check your levels</strong><span>Enter whole levels from 1 to ${cap}. The target must be equal to or above the current level.</span></div>`;
      breakdown.innerHTML = '';
      inventoryPanel.innerHTML = '';
      return;
    }
    const plan = levelPlan(mon, role, from, to), amounts = sortedCosts(plan.total);
    renderInventory(mon, role, from, to);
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
    output.innerHTML = `<div class="level-output-heading"><div><span class="eyebrow">YOUR TOTAL</span><h3>Charms needed</h3><p>${escapeHTML(nameFor(id))} · ${title(role)} · Lv ${from} → ${to}</p></div><div class="level-total"><strong class="level-total-number">${formatNumber(sum)}</strong><span>TOTAL CHARMS</span></div></div><ul class="charm-list">${charms}</ul><p class="level-result-note">Totals include every level from ${from + 1} through ${to}; no inventory has been deducted.</p>`;
    const rows = plan.steps.map(({ level, cost }) => `<tr><th scope="row">Level ${level}</th><td>${sortedCosts(cost).map(([key, count]) => { const [type, rarity] = key.split('.'); return `<span class="level-step-charm"><i class="type-${escapeHTML(type)}" aria-hidden="true">✦</i>${escapeHTML(title(type))} ${escapeHTML(title(rarity))} ×${formatNumber(count)}</span>`; }).join('')}</td></tr>`).join('');
    breakdown.innerHTML = `<details class="level-breakdown"><summary><span>Level-by-level breakdown</span><small>${plan.steps.length} ${plan.steps.length === 1 ? 'level' : 'levels'}</small></summary><div class="table-scroll"><table class="level-breakdown-table"><thead><tr><th scope="col">Destination</th><th scope="col">Charms needed</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }
  speciesField.addEventListener('change', update);
  inventoryPanel.addEventListener('input', (event) => {
    const field = event.target;
    if (!field.matches('[data-charm]')) return;
    const value = Number(field.value);
    if (field.value && field.validity.valid && Number.isSafeInteger(value)) inventory[field.dataset.charm] = value;
    inventorySummary();
  });
  roleFields.forEach((field) => field.addEventListener('change', () => {
    const cap = LEVEL_CAPS[field.value];
    fromField.max = String(cap);
    toField.max = String(cap);
    update();
  }));
  fromField.addEventListener('input', update);
  toField.addEventListener('input', update);
  update();
  return (id) => {
    if (!data.species[id]) return;
    speciesField.value = id;
    update();
  };
}
