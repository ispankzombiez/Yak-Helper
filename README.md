# Yak-Helper

An independent, static Yakkamon field guide. Search and filter species, inspect base stats and archetype weights, browse possible skills, and view habitat entries and baseline growth tiers.

## Run locally

Serve this directory over HTTP (opening `index.html` directly will not load the catalog). For example, with Python:

```sh
python -m http.server 8000
```

Visit `http://localhost:8000`. No login or account data is used by this site. Creature sprites are loaded from yakkamon.com and require an internet connection.

Use the header tabs to switch between Overview, Creatures, Stat Lab, Stat Checker, Level Calculator, Matchups, Farming, Skills, Definitions, Hunting, and About. Each section has its own link (for example `#level-calculator`) and supports browser back/forward navigation. Navigation arrows appear when the tabs do not fit.

On phones and tablets, **Browse** opens a touch-friendly menu containing every section; the tab row can still be swiped or navigated with its arrows. Forms, comparison tables, and detail sheets adapt to smaller screens.

The interface takes inspiration from the game's meadow colors, chunky buttons, and playful panels. Ocean is the default for new visitors. Use the theme chooser in the header to pick Forest, Meadow, Ocean, Twilight, or Sand; your choice is saved in your browser when local storage is available. Existing dark/light preferences remain supported. The overview backdrop, like the creature sprites, is loaded from yakkamon.com and requires an internet connection.

## GitHub Pages

Changes pushed to `main` run the test suite and deploy the static website through the GitHub Actions workflow in `.github/workflows/pages.yml`. The Pages artifact contains only the files needed to run the site. The build stamps local asset URLs with the commit ID to avoid mixing cached files from different deployments; this is a cache key, not an application version. Configure the repository's Pages source as **GitHub Actions**. The intended URL is `https://ispankzombiez.github.io/Yak-Helper/`.

## Fighter stat lab

Compare two species with independently selected archetypes, fighter levels, and growth rolls. `analytics.js` converts the entered growth rank using the species, rarity, and archetype, then reproduces the December 6 client fighter calculation with neutral genes and no per-stat overrides; it is a controlled projection, not a prediction of a particular individual's actual stats. Farmer rules, equipment, skills, upgrades, and any later game changes are not modeled. Nine generated-rank test fixtures were captured from the game client across common, rare, and legendary species; run them with `npm test`. The earlier version incorrectly used the raw growth roll as the multiplier for common, uncommon, and exotic species; this has been corrected.

The roll ranges model the client's weighted gene generation at the selected fighter level, either across the whole selected growth grade or at the exact entered growth roll. Each stat is bounded independently; extremes across stats need not be jointly attainable, and the bars do not show probability distributions. Pre-level inputs are intermediate values in the stat formula, not the fixed species base values or displayed game stats. The model was checked against client-derived bounds for common and legendary species and the captured level-4 Slowth's individual genes.

Stat Checker accepts an individual's unbuffed fighter stats, including maximum HP. It filters integer growth rolls using each stat's independent modeled gene bounds. Its candidates are not probabilities, exact hidden values, or proof that all underlying genes can occur together. Variants, individual stat overrides, equipment, skills, buffs, farmers, and changed rules are excluded. Both fighter tools limit inputs to the snapshot's playable level 30 cap.

## Level calculator

Choose a species, its actual role, a current level, and a target level to see the total and per-level charm requirements. The role selector shows both fighter and farmer costs; farmer cost tiers begin at levels 2, 5, and 8. `level-cost.js` models type substitutions, multi-type allocations, rarity multipliers, and the level costs found in `main-DqZS2oMd.js`, with the current role caps from `nodes-CuT-JccK.js` (fighter 30, farmer 10). Cost tiers do not necessarily correspond to the final charm rarity after substitutions. These are snapshot rules and can change. It does not read the user's inventory, assume both roles are available to every individual, or perform any in-game action. Thirteen client-derived cost fixtures cover role thresholds, substitutions, multiple charm types, and legendary costs.

The optional inventory planner lets users enter their own charm counts, reports shortages, and calculates the highest sequentially affordable level. Counts are held only in the current page and are not sent to the game or saved after reload.

## Reference tools

`game-tools-data.json` is a December 6, 2026 snapshot of the client matchup classifications, farmer job unlocks, gathering nodes, and native hunting pools. The Matchups chart shows every type’s attacking strengths and resistances alongside its defensive weaknesses and resistances, using single-type attack-versus-defender outcomes from `specials-BoKePKuK.js`. Farming lists type-based jobs and candidate work skills, not guaranteed assignments or productivity rankings. The Skill Explorer searches all catalog entries and candidate species pools; catalog bands and rarity are not individual roll odds.

Definitions is a searchable glossary of battle effects, positioning, stats, and work terminology. It interprets the public battle client `main-bET3Kpww.js` and skill definitions `catalog-2G4Btqas.js` alongside the December 6 catalog; example buttons open a search in Skill Explorer. The battle code and catalog are different snapshots, and mechanics, special cases, and server-side behavior may change. The glossary explains shared concepts rather than duplicating every individual skill.

The Hunting guide shows the client’s named native-zone pools, not an exhaustive spawn list or spawn probabilities. Scattered encounters, scripted finds, progression, time, special schedules, and server-side behavior may change availability. The older configured habitat pools remain separately labeled in the creature details.

## Data and limitations

`yakkamon-catalog.json` is a snapshot extracted on December 6, 2026 from the client modules `config-D7Ok-rt6.js` and `catalog-DkZhC6sf.js` served by https://yakkamon.com/play. It includes the client species records, candidate skill pools, skill catalog, habitat pools, and baseline growth tiers. `species-info.js` contains display names and flavor text from `main-DqZS2oMd.js`. `game-tools-data.json` includes reference data from the same client snapshot. The game uses internal species IDs that often differ from their displayed names; some IDs containing `placeholder` have proper display names. All 60 species are shown by default. The 21 entries without a distinct display name in the client are labeled by their dex number and can be filtered out.

- Species base stats are not individual final stats.
- Skill lists are candidate pools, not guaranteed individual movesets; skill rarity and catalog level bands are not roll odds or guaranteed unlock levels. The separate species-guaranteed list comes from the client configuration. The expandable method note documents input weights of the standard pool-filling routine, not individual skill probabilities; fixed slots, eligibility, retries and other paths affect the result.
- Habitat entries are from one configuration table; other or newer Safari systems may use different rules. These entries are not confirmed current spawn locations. Habitat weights are relative pool inputs, not overall spawn percentages. Species rarity and habitat pool rarity are separate client fields. A missing entry does not imply a species is unobtainable.
- Growth tier chances are baseline client configuration and may be changed by other rules. Server-side mechanics may be unavailable to the browser. The snapshot can become outdated as the game changes.

This is an unofficial fan project and is not affiliated with Yakkamon. Game names, data, and artwork belong to their respective owners; review their terms before publishing or redistributing them.
