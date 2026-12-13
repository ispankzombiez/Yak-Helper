import { names, descriptions } from './species-info.js';
import { setupLab } from './lab.js';
import { setupLevelPlanner } from './level-planner.js';
import { setupStatChecker } from './stat-checker.js';
import { setupMatchups, setupFarmGuide, setupSkills, setupHunting } from './tools-views.js';
import { THEMES, getTheme } from './themes.js';
import { setupDefinitions } from './definitions.js';

const $ = (selector) => document.querySelector(selector);
const grid = $('#creature-grid');
const dialog = $('#detail-dialog');
const formulaDialog = $('#formula-dialog');
let data;
let selectLabSpecies = () => {};
let selectLevelSpecies = () => {};
let selectCheckSpecies = () => {};

const pages = ['overview', 'creatures', 'stat-lab', 'stat-checker', 'level-calculator', 'matchups', 'farming', 'skills', 'definitions', 'hunting', 'about'];
function keepActiveTabVisible() {
  const nav = document.querySelector('.page-tabs');
  const activeLink = nav.querySelector('[aria-current="page"]');
  if (!activeLink) return;
  const bounds = nav.getBoundingClientRect(), selected = activeLink.getBoundingClientRect();
  if (selected.right > bounds.right) nav.scrollLeft += selected.right - bounds.right + 12;
  else if (selected.left < bounds.left) nav.scrollLeft -= bounds.left - selected.left + 12;
}
function showPage() {
  const hash = location.hash.slice(1);
  const current = hash === 'top' ? 'overview' : pages.includes(hash) ? hash : 'creatures';
  document.querySelectorAll('[data-page]').forEach((section) => { section.hidden = section.id !== current; });
  document.querySelectorAll('[data-page-link]').forEach((link) => {
    const active = link.dataset.pageLink === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const mobileMenu = document.querySelector('#mobile-menu');
  if (mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus({ preventScroll: true });
  }
  const themeMenu = document.querySelector('#theme-menu');
  if (themeMenu?.open) themeMenu.open = false;
  keepActiveTabVisible();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function navigateToPage(page) {
  if (!pages.includes(page)) return;
  if (location.hash !== `#${page}`) location.hash = page;
  showPage();
  document.querySelector(`.page-tabs [data-page-link="${page}"]`)?.focus({ preventScroll: true });
}
window.addEventListener('hashchange', showPage);
showPage();
const tabNav = document.querySelector('.page-tabs'), tabPrev = $('#tabs-prev'), tabNext = $('#tabs-next');
function updateTabArrows() {
  const overflow = tabNav.scrollWidth > tabNav.clientWidth + 1;
  tabPrev.hidden = tabNext.hidden = !overflow;
  tabPrev.disabled = tabNav.scrollLeft <= 1;
  tabNext.disabled = tabNav.scrollLeft + tabNav.clientWidth >= tabNav.scrollWidth - 1;
}
const tabScrollBehavior = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
tabPrev.addEventListener('click', () => tabNav.scrollBy({ left: -220, behavior: tabScrollBehavior() }));
tabNext.addEventListener('click', () => tabNav.scrollBy({ left: 220, behavior: tabScrollBehavior() }));
tabNav.addEventListener('scroll', updateTabArrows, { passive: true });
window.addEventListener('resize', () => {
  updateTabArrows();
  keepActiveTabVisible();
  const menu = document.querySelector('#mobile-menu');
  if (menu.open && window.matchMedia('(min-width: 901px)').matches) menu.open = false;
});
updateTabArrows();
keepActiveTabVisible();
document.fonts?.ready.then(() => { updateTabArrows(); keepActiveTabVisible(); });
const mobileMenu = $('#mobile-menu');
mobileMenu.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-page-link]');
  if (link && location.hash === link.hash) {
    event.preventDefault();
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
});
document.addEventListener('click', (event) => { if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false; });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus({ preventScroll: true });
  }
});

const themeMenu = $('#theme-menu'), themeOptions = $('#theme-options'), themeSummary = themeMenu.querySelector('summary');
themeOptions.innerHTML = `<legend>Choose a color theme</legend>${THEMES.map((theme) => `<label class="theme-option"><input type="radio" name="site-theme" value="${theme.id}"><span class="theme-swatch swatch-${theme.id}" aria-hidden="true"></span><span class="theme-option-copy"><strong>${theme.name}</strong><small>${theme.mode === 'dark' ? 'Dark' : 'Light'}</small></span></label>`).join('')}`;
function applyTheme(id, persist = false) {
  const theme = getTheme(id), root = document.documentElement;
  root.dataset.palette = theme.id;
  root.dataset.theme = theme.mode;
  if (theme.id === 'dark' || theme.id === 'light') delete root.dataset.customTheme;
  else root.dataset.customTheme = theme.id;
  themeMenu.querySelector('.theme-current').textContent = theme.name;
  themeSummary.setAttribute('aria-label', `Choose color theme, current theme: ${theme.name}`);
  themeOptions.querySelector(`input[value="${theme.id}"]`).checked = true;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', theme.chrome);
  if (persist) {
    try { localStorage.setItem('yakhelper-theme', theme.id); } catch { /* The choice still works for this visit. */ }
  }
}
applyTheme(document.documentElement.dataset.palette);
let themeChosenByPointer = false;
themeOptions.addEventListener('pointerdown', () => { themeChosenByPointer = true; });
themeOptions.addEventListener('keydown', () => { themeChosenByPointer = false; });
themeOptions.addEventListener('change', (event) => {
  if (!event.target.matches('input[name="site-theme"]')) return;
  applyTheme(event.target.value, true);
  if (themeChosenByPointer) {
    themeMenu.open = false;
    themeSummary.focus({ preventScroll: true });
  }
});
window.addEventListener('storage', (event) => { if (event.key === 'yakhelper-theme') applyTheme(event.newValue); });
document.addEventListener('click', (event) => { if (themeMenu.open && !themeMenu.contains(event.target)) themeMenu.open = false; });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && themeMenu.open) { themeMenu.open = false; themeSummary.focus({ preventScroll: true }); }
});
$('#formula-button').addEventListener('click', () => formulaDialog.showModal());
$('#formula-close').addEventListener('click', () => formulaDialog.close());
formulaDialog.addEventListener('click', (event) => { if (event.target === formulaDialog) formulaDialog.close(); });

const title = (text) => String(text).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const escapeHTML = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const spriteURL = (id) => `https://yakkamon.com/images/monsters/static/${encodeURIComponent(id)}_1.webp`;
const sprite = (id, extra = '') => names[id] ? `<span class="sprite ${extra}" style="background-image:url('${spriteURL(id)}')" aria-hidden="true"></span>` : `<span class="unknown-sprite ${extra}" aria-hidden="true">?</span>`;
const habitatsFor = (id) => Object.entries(data.habitats).flatMap(([habitat, entries]) => entries.filter((entry) => entry.species === id).map((entry) => ({ habitat, ...entry })));
const nameFor = (id) => names[id] || `Placeholder ${Number(data.species[id].dexId.replace('#', ''))}`;
const percent = (value) => `${Number((value * 100).toFixed(1))}%`;

function addOptions(selector, values) {
  const select = $(selector);
  values.sort((a, b) => a.localeCompare(b)).forEach((value) => select.add(new Option(title(value), value)));
}

function renderCards() {
  const query = $('#search').value.trim().toLowerCase();
  const type = $('#type-filter').value;
  const rarity = $('#rarity-filter').value;
  const habitat = $('#habitat-filter').value;
  const namedOnly = $('#named-only').checked;
  const entries = Object.entries(data.species).filter(([id, mon]) => {
    if (namedOnly && !names[id]) return false;
    if (type && mon.type !== type || rarity && mon.rarity !== rarity) return false;
    if (habitat && !habitatsFor(id).some((entry) => entry.habitat === habitat)) return false;
    const searchable = [id, nameFor(id), mon.type, mon.rarity, ...mon.skills.map((skill) => data.skills[skill]?.name || skill)].join(' ').toLowerCase();
    return searchable.includes(query);
  }).sort((a, b) => a[1].dexId.localeCompare(b[1].dexId));
  $('#results-count').innerHTML = `<strong>${entries.length}</strong> ${entries.length === 1 ? 'creature' : 'creatures'} found`;
  $('#empty-state').hidden = entries.length !== 0;
  grid.innerHTML = entries.map(([id, mon]) => `<button class="creature-card" data-id="${escapeHTML(id)}" aria-label="View ${escapeHTML(nameFor(id))} details"><div class="card-art type-bg-${escapeHTML(mon.type)}"><span class="dex-number">${escapeHTML(mon.dexId)}</span><span class="card-arrow">↗</span>${sprite(id, 'card-sprite')}<span class="art-decoration">✳</span></div><div class="card-body"><div class="card-title"><h3>${escapeHTML(nameFor(id))}</h3><span>→</span></div><div class="card-tags"><span class="type-pill type-${escapeHTML(mon.type)}"><i></i>${escapeHTML(title(mon.type))}</span><span class="rarity">${names[id] ? escapeHTML(title(mon.rarity)) : 'Unnamed in client'}</span></div></div></button>`).join('');
}

function renderDetail(id) {
  const mon = data.species[id];
  if (!mon) return;
  const habitats = habitatsFor(id);
  const skills = mon.skills.map((skillId) => ({ id: skillId, ...data.skills[skillId] })).filter((skill) => skill.name);
  const guaranteed = mon.guaranteed.map((skill) => data.skills[skill]?.name || title(skill));
  $('#detail-content').innerHTML = `<button class="close-button" aria-label="Close details">×</button><div class="detail-top type-bg-${escapeHTML(mon.type)}"><div class="detail-portrait">${sprite(id, 'detail-sprite')}</div><div class="detail-heading"><span class="eyebrow">FIELD GUIDE &nbsp; / &nbsp; ${escapeHTML(mon.dexId)}</span><h2 id="detail-title">${escapeHTML(nameFor(id))}</h2><div class="card-tags"><span class="type-pill type-${escapeHTML(mon.type)}"><i></i>${escapeHTML(title(mon.type))}</span><span class="rarity">${escapeHTML(title(mon.rarity))} species</span></div><p>${mon.activityPattern ? `${escapeHTML(title(mon.activityPattern))} activity pattern` : 'Activity pattern not listed'}${!names[id] ? ' · No display name in the client' : ''}</p>${descriptions[id] ? `<p class="flavor-text">${escapeHTML(descriptions[id])}</p>` : ''}<p class="internal-id">Client species ID: ${escapeHTML(id)}</p></div></div>
    <div class="detail-main"><section><div class="detail-section-title"><div><span class="eyebrow">THE BASICS</span><h3>Base stats</h3></div><span class="tiny-note">Species values, not individual stats</span></div><div class="stats-grid">${[['HP',mon.baseHp,820],['ATK',mon.baseAtk,500],['DEF',mon.baseDef,390],['SPD',mon.baseSpd,270]].map(([label,value,max])=>`<div class="stat"><div><span>${label}</span><strong>${value}</strong></div><div class="stat-track"><span style="width:${Math.min(100, value/max*100)}%"></span></div></div>`).join('')}</div></section>
    <section><div class="detail-section-title"><div><span class="eyebrow">BUILT DIFFERENT</span><h3>Archetypes</h3></div></div><p class="section-note">Weights listed in the species configuration.</p><div class="archetype-list">${mon.archetypes.map((a)=>`<div><span>${escapeHTML(title(a.id))}</span><strong>${percent(a.weight)}</strong></div>`).join('')}</div></section>
    <section><div class="detail-section-title"><div><span class="eyebrow">CONFIGURATION SNAPSHOT</span><h3>Habitat pool entries</h3></div></div><p class="section-note">These are entries in one client configuration table, not a confirmed guide to current Safari spawns. Other game systems and newer rules may differ.</p>${habitats.length ? `<div class="habitat-list">${habitats.map((h)=>`<div class="habitat-row"><div><strong>${escapeHTML(title(h.habitat))}</strong><span>${escapeHTML(title(h.time))} · ${escapeHTML(title(h.disposition))} · configured threshold ${h.eligibleFrom}</span></div><div class="habitat-weight"><strong>${h.weight}</strong><span>pool weight</span></div></div>`).join('')}</div><p class="section-note">Pool category: ${habitats.map((h)=>escapeHTML(title(h.rarity))).join(', ')}. Relative weights are not overall spawn percentages; eligibility and other rules apply.</p>` : '<p class="section-note">No entry found in this configuration table. This does not mean the creature cannot be obtained elsewhere.</p>'}</section>
    <section><div class="detail-section-title"><div><span class="eyebrow">A FEW TRICKS UP THEIR SLEEVE</span><h3>Possible skills <span class="skill-count">${skills.length}</span></h3></div></div><p class="section-note">The species, type, and generic candidate pools—not the moves on every individual. ${guaranteed.length ? `Species-guaranteed pool: ${escapeHTML(guaranteed.join(', '))}.` : ''} Level bands and rarity are catalog values, not roll probabilities or guaranteed unlock levels.</p><details class="skill-method"><summary>How the client fills skill pools</summary><p>The standard fill routine targets 8 battle and 3 work skills. Its pool-selection weights are generic <strong>10</strong>, type <strong>40</strong>, and species <strong>15</strong>; rarity-selection weights are common <strong>50</strong>, uncommon <strong>30</strong>, rare <strong>15</strong>, and legendary <strong>5</strong>.</p><p>These are inputs to one selection process—not the chance of any specific skill. Starting and fixed slots, eligibility, already-selected skills, retries, and other generation paths change the result. The game may also transform catalog level bands or use species-specific unlock slots.</p></details><div class="skill-controls"><label class="skill-search"><span class="sr-only">Search possible skills</span><input type="search" id="skill-search" placeholder="Search these skills..."></label><select id="skill-kind" aria-label="Filter skills by usage"><option value="">All skills</option><option value="battle">Battle</option><option value="work">Work</option></select><select id="skill-rarity" aria-label="Filter skills by rarity"><option value="">All rarities</option>${[...new Set(skills.map((s)=>s.rarity).filter(Boolean))].sort().map((r)=>`<option value="${escapeHTML(r)}">${escapeHTML(title(r))}</option>`).join('')}</select><select id="skill-pool" aria-label="Filter skills by pool"><option value="">All pools</option>${[...new Set(skills.map((s)=>s.pool).filter(Boolean))].sort().map((p)=>`<option value="${escapeHTML(p)}">${escapeHTML(title(p))}</option>`).join('')}</select></div><p id="skill-results-count" class="skill-results-count" aria-live="polite"></p><div id="skill-list" class="skill-list"></div></section>
    <section class="tier-callout"><div><span class="eyebrow">GROWTH POTENTIAL</span><h3>Baseline growth tiers</h3><p>Published baseline chances before any modifiers or special rules; not necessarily the odds for a particular encounter.</p></div><div class="tier-list">${Object.entries(data.tiers).map(([key,tier])=>`<div><strong>${key}</strong><span>${tier.chance}%</span><small>${Math.round(tier.min*100)}–${Math.round(tier.max*100)}%</small></div>`).join('')}</div></section></div>`;
  const list = $('#skill-list');
  const renderSkills = () => {
    const query = $('#skill-search').value.toLowerCase().trim();
    const kind = $('#skill-kind').value;
    const rarity = $('#skill-rarity').value;
    const pool = $('#skill-pool').value;
    const filtered = skills.filter((skill) => (!kind || skill.usage === kind) && (!rarity || skill.rarity === rarity) && (!pool || skill.pool === pool) && `${skill.name} ${skill.description} ${skill.type}`.toLowerCase().includes(query));
    $('#skill-results-count').textContent = `${filtered.length} of ${skills.length} candidate skills`;
    list.innerHTML = filtered.length ? filtered.map((skill)=>`<article class="skill-row"><div><strong>${escapeHTML(skill.name)}${mon.guaranteed.includes(skill.id) ? ' <span class="guaranteed-badge">Species-guaranteed</span>' : ''}</strong><span>${escapeHTML(skill.description)}${skill.pending ? ' (Pending)' : ''}</span></div><div class="skill-meta"><span>${escapeHTML(title(skill.usage))} · ${escapeHTML(title(skill.rarity))}</span><small>${escapeHTML(title(skill.pool))} pool${skill.levelBand ? ` · Catalog Lv ${skill.levelBand.join('–')}` : ''}</small></div></article>`).join('') : '<p class="section-note">No matching skills.</p>';
  };
  $('#skill-search').addEventListener('input', renderSkills);
  $('#skill-kind').addEventListener('change', renderSkills);
  $('#skill-rarity').addEventListener('change', renderSkills);
  $('#skill-pool').addEventListener('change', renderSkills);
  $('.close-button').addEventListener('click', () => dialog.close());
  const compareButton = document.createElement('button');
  const actions = document.createElement('div');
  actions.className = 'detail-actions';
  compareButton.className = 'detail-lab-button';
  compareButton.type = 'button';
  compareButton.textContent = 'Compare in stat lab ↗';
  compareButton.addEventListener('click', () => { selectLabSpecies(id); dialog.close(); navigateToPage('stat-lab'); });
  actions.append(compareButton);
  const levelButton = document.createElement('button');
  levelButton.className = 'detail-lab-button';
  levelButton.type = 'button';
  levelButton.textContent = 'Calculate level costs ↗';
  levelButton.addEventListener('click', () => { selectLevelSpecies(id); dialog.close(); navigateToPage('level-calculator'); });
  actions.append(levelButton);
  const checkButton = document.createElement('button');
  checkButton.className = 'detail-lab-button';
  checkButton.type = 'button';
  checkButton.textContent = 'Check individual stats ↗';
  checkButton.addEventListener('click', () => { selectCheckSpecies(id); dialog.close(); navigateToPage('stat-checker'); });
  actions.append(checkButton);
  $('.detail-top').append(actions);
  renderSkills();
  if (!dialog.open) dialog.showModal();
}

async function init() {
  try {
    const response = await fetch('./yakkamon-catalog.json');
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
    data = await response.json();
    $('#total-count').textContent = Object.keys(data.species).length;
    addOptions('#type-filter', [...new Set(Object.values(data.species).map((mon) => mon.type))]);
    addOptions('#rarity-filter', [...new Set(Object.values(data.species).map((mon) => mon.rarity))]);
    addOptions('#habitat-filter', Object.keys(data.habitats));
    selectLabSpecies = setupLab(data, nameFor);
    selectLevelSpecies = setupLevelPlanner(data, nameFor);
    selectCheckSpecies = setupStatChecker(data, nameFor);
    setupSkills(data, nameFor);
    setupDefinitions((name) => {
      const root = $('#skills-tool');
      root.querySelectorAll('select').forEach((field) => { field.value = ''; });
      const search = root.querySelector('#explore-search');
      search.value = name;
      search.dispatchEvent(new Event('input'));
      navigateToPage('skills');
    });
    try {
      const toolsResponse = await fetch('./game-tools-data.json');
      if (!toolsResponse.ok) throw new Error(`Reference data request failed (${toolsResponse.status})`);
      const toolsData = await toolsResponse.json();
      setupMatchups(toolsData);
      setupFarmGuide(data, toolsData, nameFor);
      setupHunting(data, toolsData, nameFor);
    } catch (error) {
      ['#matchup-tool', '#farm-tool', '#hunting-tool'].forEach((selector) => { $(selector).textContent = 'Reference data could not be loaded. Please try reloading.'; });
      console.error(error);
    }
    document.querySelectorAll('[data-sprite]').forEach((element) => { element.style.backgroundImage = `url('${spriteURL(element.dataset.sprite)}')`; });
    renderCards();
  } catch (error) {
    $('#results-count').textContent = 'Could not load the catalog. Run the site using a local web server.';
    console.error(error);
  }
}
['#search', '#type-filter', '#rarity-filter', '#habitat-filter', '#named-only'].forEach((selector) => $(selector).addEventListener(selector === '#search' ? 'input' : 'change', renderCards));
grid.addEventListener('click', (event) => { const card = event.target.closest('[data-id]'); if (card) renderDetail(card.dataset.id); });
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
document.addEventListener('keydown', (event) => { if (event.key === '/' && !document.querySelector('dialog[open]') && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) { event.preventDefault(); navigateToPage('creatures'); $('#search').focus(); } });
init();
