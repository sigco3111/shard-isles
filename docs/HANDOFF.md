# Shard Isles handoff (parallel work packages)

Rules for everyone: no commit/push/deploy/token. No .github/workflows. New assets must be own-made or CC0. Do not copy private game-dev-skills text. Deliver a list of changed/new files. Do not edit main.js, game/battle.js, game/i18n.js, save state (the integrator does). Send proposed changes to those as text.

## Established setting (from current data and dialogue; no chapter plan exists yet)
- World: floating shard islands ("대지") held together by "이음" (seams). "공백" (the Void) seeps through loosening seams; monsters come from it.
- Protagonist: a repairer ("수선", needle weapon). Allies now: apprentice, gunner (huntress), wanderer (mage). Target: 6 playable.
- World map nodes now (data/world/main.json): 이음 항구 (town) -> 광맥 섬 (dungeon), 요새 섬 (town) -> 공백의 틈 (dungeon, final area of 1차).
- Chapter scope (corrected by user request): 5-6 chapters, first chapter implemented first, later expanded; 3-chapter draft is withdrawn.

## Data contracts (match existing JSON; ko+en text objects {ko,en} as in data/world and data/dialogue)
- character: id, name, accent, sprite, stats{hp,mp,atk,mag,spd,def}, skills[], limit{name,power,kind,target}
- skill: id, name, kind(phys|magic|heal|status), power, mp, target(one|all|ally), elem?
- enemy: id, name, sprite, stats{hp,atk,spd,def}, exp, gil
- item: id, name, hp?/mp?, target, count, price
- dialogue: id, portrait, speaker{ko,en}, start, nodes[{id,expr,text{ko,en},next?|choices?}]
- world node: id, name{ko,en}, kind(town|dungeon), pos[x,y,z], links[]
- NEW contracts (to be created by their packages, integrator wires):
  - quest: id, title{ko,en}, giver, steps[{type:'kill'|'talk'|'reach'|'fetch', target, need}], reward{gil,exp,items?}, dialogue ids per state(none/active/ready/claimed)
  - event script: id, trigger{type:'enter'|'talk'|'flag', ...}, steps[{type:'say'|'camera'|'move'|'wait'|'setFlag'|'battle'|'giveItem', ...}]
  - map: grid size, voxel layers or generator params, spawn points, npc list, exits to world nodes

## Packages
1. Battle engine (diorama-engine): summon first. src/battle/summon.js + test. Limit break already exists in atb.js (do not redo). Then elements/status polish.
2. World engine (diorama-engine): worldmap.js (graph, unlocks), cutscene.js (event script runner, pure logic + test), later dungeon generator.
3. Content data (shard-isles/data): 3 more characters (+limit skills), skills, enemies, items, existing sprites only.
4. Scenario/scripts (text only): chapter outline, character profiles, event scripts and dialogue per the contract, ko+en. Needs the confirmed chapter scope.
5. Map content (data only): per-island map definitions per contract; the voxel builder lives in main.js, so maps are data files the integrator loads.
6. Tools (diorama-tools repo): validators for the contracts above (JSON schema checks, missing en text, broken links), a map/dialogue preview. Separate repo, no game files edited.
7. Read-only QA: mobile 390x844 / 360x640 touch, overflow, scenarios. Bug list with repro steps and screenshots only.

Integrator only: main.js wiring, i18n, save state, build, commit, push, deploy, token.
Bottlenecks: main.js (one file), i18n dictionary, save schema, headless battle tests 40-55 s.
