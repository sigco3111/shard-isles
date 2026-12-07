# Map data format v1 (data/maps/<id>.json)
Coordinates are voxel grid cells [x,z] (grid 48x32, vs 0.25, centred on origin like makeIsland). World pos = (x - X/2)*vs, groundAt(x,z).
- generator: isle params (same rule as sample/island.js), integrator/world engine builds voxels; palette grass|dungeon; rockWalls = raised non-walkable rects.
- zones[]: type safe (no encounters) | path | explore (optional loot) | combat (encounterGroup) | boss. rect=[x0,z0,x1,z1] inclusive. Walkable = union of zones + connectors.
- spawns, npcs (sprite, dialogue id, role), exits (toNode/toMap/toSpawn, requiresHint{flag} (hint only; world is the lock source)), props (chest/node/save_point, flag), events (anchor, trigger enter|talk|flag, script id), encounters (rate, steps, enemy id groups).
- *_todo ids are placeholders for scenario owner. Reuses only existing enemies/sprites/dialogues.
Check: node scripts/check-maps.mjs <dataDir> [--ascii]
- v2: schema 2, no *_todo ids, events have no sets (use cutscene set step), exits use requiresHint, zone decor:true = not an exit, talk-event anchor must equal npc pos. check-maps.mjs --strict makes missing cutscene/dialogue/world-lock warnings errors.
- v3: harbor events harbor_edge (enter, requires_flags harbor_intro_done) and harbor_edge_mend (flag seam_edge_battle_won) at [13,23]. Checker also verifies cutscene dialogue refs, camera points on isle, requires_flags set by some cutscene.
