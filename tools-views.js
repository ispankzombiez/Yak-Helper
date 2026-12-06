const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const title = (text) => String(text ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const speciesOptions = (data, nameFor, first) => `<option value="">${esc(first)}</option>` + Object.entries(data.species).sort((a,b)=>a[1].dexId.localeCompare(b[1].dexId)).map(([id, mon])=>`<option value="${esc(id)}">${esc(mon.dexId)} · ${esc(nameFor(id))}</option>`).join('');

export function matchupSummary(chart, selected) {
  if (!chart || !Object.hasOwn(chart, selected)) throw new RangeError('Choose a supported type.');
  const types = Object.keys(chart).sort();
  return {
    effectiveAgainst: types.filter((type) => chart[selected][type] === 'SUPER'),
    weakAgainst: types.filter((type) => chart[type][selected] === 'SUPER')
  };
}

export function setupMatchups(game) {
  const root = document.querySelector('#matchup-tool'), types = Object.keys(game.matchups).sort();
  const options = types.map((type)=>`<option value="${esc(type)}">${esc(title(type))}</option>`).join('');
  root.innerHTML = `<div class="tool-card matchup-selector"><div class="tool-fields"><label>Yakkamon or attack type<select id="matchup-type">${options}</select></label></div><p class="tool-muted">Select one type to see its outgoing strengths and incoming weaknesses.</p></div><div id="matchup-result" class="matchup-summary-grid" aria-live="polite"></div>`;
  const typeField = root.querySelector('#matchup-type');
  typeField.value = 'fire';
  const renderTypes = (items) => items.length ? `<ul class="matchup-type-list">${items.map((type)=>`<li><span class="type-pill type-${esc(type)}"><i></i>${esc(title(type))}</span></li>`).join('')}</ul>` : '<p class="tool-muted">None listed.</p>';
  function update() {
    const selected = typeField.value;
    const { effectiveAgainst, weakAgainst } = matchupSummary(game.matchups, selected);
    root.querySelector('#matchup-result').innerHTML = `<article class="tool-card matchup-summary-card"><span class="eyebrow">WHEN ATTACKING</span><h3>Effective against</h3><p class="tool-muted">${esc(title(selected))}-type attacks are strong against these defenders.</p>${renderTypes(effectiveAgainst)}</article><article class="tool-card matchup-summary-card"><span class="eyebrow">WHEN DEFENDING</span><h3>Weak against</h3><p class="tool-muted">These attack types are strong against a ${esc(title(selected))}-type defender.</p>${renderTypes(weakAgainst)}</article>`;
  }
  typeField.addEventListener('change', update);
  update();
}

export function setupFarmGuide(data, game, nameFor) {
  const root = document.querySelector('#farm-tool');
  const types = Object.keys(game.jobs).sort();
  root.innerHTML = `<div class="tool-controls"><label>Yakkamon<select id="farm-species">${speciesOptions(data,nameFor,'All species')}</select></label><label>Type<select id="farm-type"><option value="">All types</option>${types.map((type)=>`<option value="${esc(type)}">${esc(title(type))}</option>`).join('')}</select></label></div><p class="tool-note">Special jobs are type-based unlocks in the client. A creature must be a farmer, and plots, nodes, buildings, and progression may be required. Skills and other conditions can add or modify work; this is not a productivity ranking.</p><div id="farm-list" class="tool-grid"></div>`;
  const species = root.querySelector('#farm-species'), type = root.querySelector('#farm-type'), list = root.querySelector('#farm-list');
  const descriptions = { regen:'Regrow a bare tree or bush.', dig:'Refill a mined-out clay pit.', cook:'Cook requested feeder food.', haul:'Carry ingredients to a cook.', irrigate:'Water another farmer’s plot to speed growth.' };
  function update() {
    const selected = species.value ? data.species[species.value].type : type.value;
    list.innerHTML = types.filter((item)=>!selected || selected === item).map((item)=>{
      const jobs = [...(game.irrigateTypes.includes(item) ? [{job:'irrigate',level:1}] : []),...game.jobs[item]];
      const nodeNames = Object.values(game.nodes).filter((node)=>!node.requiresType || node.requiresType === item).map((node)=>node.name);
      return `<article class="tool-card farm-card"><div class="tool-card-header"><span class="type-pill type-${esc(item)}"><i></i>${esc(title(item))}</span><span class="tool-muted">Farmer</span></div><h3>Special jobs</h3>${jobs.length ? `<ul class="tool-list">${jobs.map((job)=>`<li><strong>${esc(job.job === 'irrigate' ? 'Irrigate' : game.jobNames[job.job]?.name ?? title(job.job))} <small>Lv ${job.level}</small></strong><span>${esc(descriptions[job.job] ?? '')}</span></li>`).join('')}</ul>` : '<p class="tool-muted">No type-specific job listed in this snapshot.</p>'}<p class="tool-note"><strong>Gathering node rules:</strong> ${nodeNames.map(esc).join(', ')}. Access and assignments still depend on progression.</p></article>`;
    }).join('');
    if (species.value) {
      const mon = data.species[species.value];
      const work = mon.skills.map((id)=>data.skills[id]).filter((skill)=>skill?.usage === 'work' && skill.name).sort((a,b)=>a.name.localeCompare(b.name));
      list.innerHTML += `<article class="tool-card farm-skill-card"><h3>Candidate work skills for ${esc(nameFor(species.value))}</h3><p class="tool-muted">These are possible skills from the species, type, and generic pools—not guaranteed skills or exact unlock levels.</p><details class="tool-details"><summary>Show ${work.length} candidate work skills</summary><ul class="tool-list">${work.map((skill)=>`<li><strong>${esc(skill.name)} <small>${esc(title(skill.rarity))}${skill.levelBand ? ` · catalog Lv ${skill.levelBand.join('–')}` : ''}</small></strong><span>${esc(skill.description || '')}</span></li>`).join('') || '<li>No candidate work skills found.</li>'}</ul></details></article>`;
    }
  }
  species.addEventListener('change',()=>{ if (species.value) type.value = data.species[species.value].type; update(); });
  type.addEventListener('change',()=>{ species.value=''; update(); });
  update();
  return (id)=>{ if (!data.species[id]) return; species.value=id; type.value=data.species[id].type; update(); };
}

export function setupSkills(data, nameFor) {
  const root = document.querySelector('#skills-tool');
  const skills = Object.entries(data.skills).map(([id, skill])=>({id,...skill})).filter((skill)=>skill.name);
  const types = [...new Set(skills.map((s)=>s.type).filter(Boolean))].sort(), rarities = [...new Set(skills.map((s)=>s.rarity).filter(Boolean))].sort();
  const eligible = Object.fromEntries(skills.map((skill)=>[skill.id,Object.keys(data.species).filter((id)=>data.species[id].skills.includes(skill.id))]));
  root.innerHTML = `<div class="tool-controls skill-explorer-controls"><label>Search skills<input id="explore-search" type="search" placeholder="Name, effect, or type…"></label><label>Usage<select id="explore-usage"><option value="">All uses</option><option value="battle">Battle</option><option value="work">Work</option></select></label><label>Rarity<select id="explore-rarity"><option value="">All rarities</option>${rarities.map((r)=>`<option value="${esc(r)}">${esc(title(r))}</option>`).join('')}</select></label><label>Type<select id="explore-type"><option value="">All types</option>${types.map((t)=>`<option value="${esc(t)}">${esc(title(t))}</option>`).join('')}</select></label><label>Possible on<select id="explore-species">${speciesOptions(data,nameFor,'All species')}</select></label></div><p class="tool-note">Candidate pools are not guaranteed movesets. Rarity and catalog level bands are not roll odds or guaranteed unlock levels. Pending catalog entries are labeled.</p><p id="explore-count" class="tool-muted" aria-live="polite"></p><div id="explore-list" class="tool-grid skill-explorer-list"></div><button id="explore-more" class="tool-more" type="button">Show more</button>`;
  const list=root.querySelector('#explore-list'), more=root.querySelector('#explore-more'); let limit=24;
  function render() {
    const query=root.querySelector('#explore-search').value.trim().toLowerCase(), usage=root.querySelector('#explore-usage').value, rarity=root.querySelector('#explore-rarity').value, type=root.querySelector('#explore-type').value, species=root.querySelector('#explore-species').value;
    const filtered=skills.filter((skill)=>(!usage||skill.usage===usage)&&(!rarity||skill.rarity===rarity)&&(!type||skill.type===type)&&(!species||eligible[skill.id].includes(species))&&`${skill.name} ${skill.description ?? ''} ${skill.type ?? ''} ${skill.id}`.toLowerCase().includes(query)).sort((a,b)=>a.name.localeCompare(b.name));
    root.querySelector('#explore-count').textContent=`${filtered.length} ${filtered.length===1?'skill':'skills'} found · showing ${Math.min(limit,filtered.length)}`;
    list.innerHTML=filtered.slice(0,limit).map((skill)=>`<article class="tool-card skill-explorer-card"><div class="tool-card-header"><span class="type-pill type-${esc(skill.type)}"><i></i>${esc(title(skill.type))}</span><span class="tool-muted">${esc(title(skill.rarity))} · ${esc(title(skill.usage))}</span></div><h3>${esc(skill.name)}${skill.pending?' <small>Pending</small>':''}</h3><p class="tool-muted">${esc(skill.description || 'No description provided.')}</p><p class="tool-meta">${esc(title(skill.pool))} pool${skill.levelBand?` · catalog Lv ${skill.levelBand.join('–')}`:''}${skill.power?` · power ${esc(skill.power)}`:''}</p><details class="tool-details"><summary>Possible on ${eligible[skill.id].length} ${eligible[skill.id].length===1?'species entry':'species entries'}</summary><p>${eligible[skill.id].map((id)=>esc(nameFor(id))).join(', ') || 'No species candidate pool found.'}</p></details></article>`).join('') || '<p class="tool-muted">No matching skills.</p>';
    more.hidden=limit>=filtered.length;
  }
  root.querySelectorAll('input, select').forEach((field)=>field.addEventListener(field.tagName==='INPUT'?'input':'change',()=>{limit=24;render();}));
  more.addEventListener('click',()=>{limit+=24;render();}); render();
  return (id)=>{if(!data.species[id])return;root.querySelector('#explore-species').value=id;limit=24;render();};
}

export function setupHunting(data, game, nameFor) {
  const root=document.querySelector('#hunting-tool');
  const zones={clover:'Clover Meadow',bramble:'Bramble Fields',mistmere:'Mistmere Marsh'};
  root.innerHTML=`<div class="tool-controls"><label>Native zone<select id="hunt-zone"><option value="">All native zones</option>${Object.entries(zones).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label><label>Search Yakkamon<input id="hunt-search" type="search" placeholder="Search by name or type…"></label></div><p class="tool-note">These are named native-pool entries from the December 6 client, not complete encounter lists. Scattered encounters, scripted finds, progression, time, special schedules, and server rules can change availability. Pool weights are not overall spawn odds.</p><div id="hunt-list" class="tool-grid"></div>`;
  const list=root.querySelector('#hunt-list');
  function update(){const zone=root.querySelector('#hunt-zone').value,query=root.querySelector('#hunt-search').value.toLowerCase().trim();let count=0;list.innerHTML=Object.entries(game.nativePools).filter(([id])=>!zone||id===zone).map(([id,items])=>{const matches=items.filter((entry)=>{const mon=data.species[entry.species];return mon&&`${nameFor(entry.species)} ${entry.species} ${mon.type}`.toLowerCase().includes(query)});if(!matches.length)return '';count+=matches.length;return `<article class="tool-card"><div class="tool-card-header"><h3>${esc(zones[id]??title(id))}</h3><span class="tool-muted">${matches.length} native entries</span></div><div class="hunt-entries">${matches.map((entry)=>{const mon=data.species[entry.species];return `<div><span><strong>${esc(nameFor(entry.species))}</strong><small>${esc(title(mon.type))} · ${esc(title(mon.rarity))} species</small></span><span class="hunt-time">${entry.time==='any'?'Any time':esc(title(entry.time))}${entry.schedule?' · special schedule':''}</span></div>`;}).join('')}</div></article>`;}).join('');if(!count)list.innerHTML='<p class="tool-muted">No matching native entries.</p>';}
  root.querySelector('#hunt-zone').addEventListener('change',update);root.querySelector('#hunt-search').addEventListener('input',update);update();
}
