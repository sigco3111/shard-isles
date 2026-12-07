// node check-maps.mjs [dataDir] [--ascii]  -- validates map data files (no engine needed)
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'data';
const ascii = process.argv.includes('--ascii'), strict = process.argv.includes('--strict');
const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const world = rd(path.join(dir, 'world/main.json')), ids = new Set(world.nodes.map((n) => n.id));
const exists = (sub, id) => fs.existsSync(path.join(dir, sub, id + '.json'));
const maps = fs.readdirSync(path.join(dir, 'maps')).filter((f) => f.endsWith('.json')).map((f) => rd(path.join(dir, 'maps', f)));
const worldFlags = new Set(); for (const n of world.nodes) { for (const l of n.links ?? []) if (l.flag) worldFlags.add(l.flag); for (const f of n.unlock?.flags ?? []) worldFlags.add(f); }
const cdir = path.join(dir, 'cutscenes'); if (fs.existsSync(cdir)) for (const f of fs.readdirSync(cdir)) { const walk = (st) => { for (const x of st ?? []) { if (x.type === 'set' && x.flag) worldFlags.add('cutscene:' + x.flag); walk(x.steps); } }; walk(rd(path.join(cdir, f)).steps); }
const hostFlags = new Set(fs.existsSync(path.join(dir, 'host-flags.json')) ? rd(path.join(dir, 'host-flags.json')).flags : []);
const pend = fs.existsSync(path.join(dir, 'pending-content.json')) ? rd(path.join(dir, 'pending-content.json')) : { enemies: [], items: [] };
const mapIds = new Set(maps.map((m) => m.id)); let errs = 0, warns = 0;
const once = new Set(); const SW = (m, s) => { const k = m.id + s; if (once.has(k)) return; once.add(k); (strict ? E : W)(m, s); };
const E = (m, s) => { errs++; console.log(`ERROR ${m.id}: ${s}`); }, W = (m, s) => { warns++; console.log(`WARN  ${m.id}: ${s}`); };
for (const m of maps) {
  const { X, Z } = m.grid, cx = X / 2, cz = Z / 2;
  const inIsle = (x, z) => Math.hypot((x - cx) / (X / 2), (z - cz) / (Z / 2)) <= m.generator.edge;
  const inB = (x, z) => x >= 0 && z >= 0 && x < X && z < Z;
  if (!ids.has(m.node)) E(m, `node ${m.node} not in world/main.json`);
  const walk = Array.from({ length: Z }, () => Array(X).fill('.')), zoneOf = {};
  const paint = (r, ch, id) => { for (let z = r[1]; z <= r[3]; z++) for (let x = r[0]; x <= r[2]; x++) if (inB(x, z)) { walk[z][x] = ch; } };
  const ch = { safe: 's', path: 'p', explore: 'e', combat: 'c', boss: 'B' };
  for (const z of m.zones) { if (z.rect[0] > z.rect[2] || z.rect[1] > z.rect[3]) E(m, `zone ${z.id} bad rect`); paint(z.rect, ch[z.type] ?? '?', z.id); zoneOf[z.id] = z;
    for (const [x, y] of [[z.rect[0], z.rect[1]], [z.rect[2], z.rect[3]]]) if (!inB(x, y) || !inIsle(x, y)) E(m, `zone ${z.id} corner (${x},${y}) off the isle`);
    if (z.encounterGroup && !m.encounters?.[z.encounterGroup]) E(m, `zone ${z.id} unknown encounterGroup ${z.encounterGroup}`); }
  for (const c of m.connectors ?? []) { if (!zoneOf[c.from] || !zoneOf[c.to]) E(m, `connector ${c.from}->${c.to} unknown zone`); paint(c.rect, 'p'); }
  for (const [nm, r] of [...m.zones.map((z) => [z.id, z.rect]), ...(m.connectors ?? []).map((c) => [c.from + '>' + c.to, c.rect])]) { let bad = 0; for (let z = r[1]; z <= r[3]; z++) for (let x = r[0]; x <= r[2]; x++) if (!inB(x, z) || !inIsle(x, z)) bad++; if (bad) E(m, `${nm} has ${bad} cells off the isle`); if (Math.min(r[2] - r[0] + 1, r[3] - r[1] + 1) < 3 && !m.zones.find((z) => z.id === nm)?.decor) W(m, `${nm} is narrower than 3 cells (hard to walk on a phone)`); }
  const walkable = (x, z) => inB(x, z) && walk[z][x] !== '.';
  const pts = [];
  for (const s of m.spawns) pts.push(['spawn ' + s.id, s.pos]);
  for (const n of m.npcs ?? []) pts.push(['npc ' + n.id, n.pos]);
  for (const e of m.exits ?? []) pts.push(['exit ' + e.id, e.pos]);
  for (const p of m.props ?? []) pts.push(['prop ' + p.id, p.pos]);
  for (const ev of m.events ?? []) pts.push(['event ' + ev.id, ev.anchor]);
  for (const [n, [x, z]] of pts) { if (!inB(x, z) || !inIsle(x, z)) E(m, `${n} off the isle`); else if (!walkable(x, z)) W(m, `${n} (${x},${z}) not inside any zone`); }
  for (const n of m.npcs ?? []) if (n.dialogue && !exists('dialogue', n.dialogue)) SW(m, `npc ${n.id} dialogue ${n.dialogue} file missing (data/dialogue)`);
  for (const ev of m.events ?? []) { if (!(ev.setFlags && !ev.script) && !exists('cutscenes', ev.script)) SW(m, `event ${ev.id} cutscene ${ev.script} missing (data/cutscenes)`); if (ev.sets) W(m, `event ${ev.id} has sets; use a cutscene set step`);
    const [ax, az] = ev.anchor, t = ev.trigger.target && (m.npcs ?? []).find((n) => n.id === ev.trigger.target);
    if (ev.trigger.type === 'talk') { if (!t) E(m, `event ${ev.id} talk target missing`); else if (t.pos[0] !== ax || t.pos[1] !== az) E(m, `event ${ev.id} anchor differs from npc ${t.id} position`); } }
  for (const e of m.exits ?? []) if (e.requires) W(m, `exit ${e.id}: use requiresHint (world is the lock source)`);
  for (const e of m.exits ?? []) { const f = e.requiresHint?.flag; if (f && !worldFlags.has(f)) SW(m, `exit ${e.id} hint flag ${f} has no lock in world/main.json (link flag or node.unlock.flags)`); }
  for (const ev of m.events ?? []) { const cp = path.join(dir, 'cutscenes', ev.script + '.json'); if (!fs.existsSync(cp)) continue; const walkS = (st) => { for (const x of st ?? []) { if (x.type === 'dialogue' && x.ref && !exists('dialogue', x.ref)) E(m, `cutscene ${ev.script} dialogue ref ${x.ref} missing`); const t = x.to?.target ?? x.args?.to; if (Array.isArray(t) && t.length === 2 && (!inB(t[0], t[1]) || !inIsle(t[0], t[1]))) E(m, `cutscene ${ev.script} point (${t}) off the isle`); if (x.type === 'actor' && x.actor !== 'hero' && !(m.npcs ?? []).some((n) => n.id === x.actor)) W(m, `cutscene ${ev.script} actor ${x.actor} not a map npc`); walkS(x.steps); } }; walkS(rd(cp).steps);
    for (const f of ev.trigger.requires_flags ?? []) if (!worldFlags.has('cutscene:' + f) && !hostFlags.has(f)) W(m, `event ${ev.id} requires flag ${f} that no cutscene sets`); if (ev.trigger.flag && !hostFlags.has(ev.trigger.flag) && !worldFlags.has('cutscene:' + ev.trigger.flag)) W(m, `event ${ev.id} flag ${ev.trigger.flag} not set by any cutscene`); }
  for (const sp of m.spawns) for (const e of m.exits) if (Math.hypot(sp.pos[0] - e.pos[0], sp.pos[1] - e.pos[1]) <= e.radius + 1) E(m, `spawn ${sp.id} too close to exit ${e.id} (re-trigger risk)`);
  for (const e of m.exits) { const t = maps.find((q) => q.id === e.toMap); const back = t?.exits.find((b) => b.toMap === m.id); if (t && !back) W(m, `exit ${e.id}: ${t.id} has no exit back to ${m.id}`); }
  if (!m.exits.length) E(m, 'no exits');
  for (const e of m.exits ?? []) { if (!mapIds.has(e.toMap)) W(m, `exit ${e.id} -> map ${e.toMap} not built yet`); else { const t = maps.find((q) => q.id === e.toMap); if (!t.spawns.some((s) => s.id === e.toSpawn)) E(m, `exit ${e.id} spawn ${e.toSpawn} missing in ${e.toMap}`); } if (!ids.has(e.toNode)) E(m, `exit ${e.id} toNode ${e.toNode} not in world`); }
  for (const g of Object.values(m.encounters ?? {})) for (const grp of g.groups ?? g.fixed ?? []) for (const en of grp) if (!exists('enemies', en)) (pend.enemies.includes(en) ? SW : E)(m, `enemy ${en} missing (${pend.enemies.includes(en) ? 'pending content' : 'unknown id'})`);
  // reachability from first spawn
  const [sx, sz] = m.spawns[0].pos, seen = new Set([sx + ',' + sz]), q = [[sx, sz]];
  while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = z + dz, k = a + ',' + b; if (!seen.has(k) && walkable(a, b) && inIsle(a, b)) { seen.add(k); q.push([a, b]); } } }
  for (const [n, [x, z]] of pts) if (walkable(x, z) && !seen.has(x + ',' + z)) E(m, `${n} unreachable from spawn`);
  if (ascii) { console.log(`--- ${m.id}`); const g = walk.map((r) => r.slice()); for (const [n, [x, z]] of pts) if (inB(x, z)) g[z][x] = n[0] === 's' ? 'S' : n[0] === 'n' ? 'N' : n[0] === 'x' ? 'X' : n[0] === 'e' ? '!' : '*'; for (let z = 0; z < Z; z++) console.log(g[z].map((c, x) => (c === '.' && inIsle(x, z) ? ',' : c)).join('')); }
}
const targets = new Set(), itemHave = {}, enemiesIn = new Set(); for (const m of maps) { for (const z of m.zones) targets.add(z.id); for (const p of m.props ?? []) { targets.add(p.id); if (p.item) itemHave[p.item] = (itemHave[p.item] ?? 0) + (p.count ?? 1); } for (const n of m.npcs ?? []) targets.add(n.id); for (const g of Object.values(m.encounters ?? {})) for (const grp of g.groups ?? g.fixed ?? []) for (const en of grp) enemiesIn.add(en); }
const qd = path.join(dir, 'story/quests'); if (fs.existsSync(qd)) for (const f of fs.readdirSync(qd)) { const q = rd(path.join(qd, f)); const QE = (s) => { errs++; console.log(`ERROR quest ${q.id}: ${s}`); };
  for (const st of q.steps) { if (['reach', 'talk'].includes(st.type) && !targets.has(st.target)) QE(`step target ${st.target} is not a zone/prop/npc id in any map`);
    if (st.type === 'fetch' && !targets.has(st.target) && (itemHave[st.target] ?? 0) < st.need) QE(`fetch ${st.target} need ${st.need}, maps hold ${itemHave[st.target] ?? 0}`);
    if (st.type === 'kill' && !enemiesIn.has(st.target)) QE(`kill target ${st.target} appears in no map encounter`); }
  for (const id of Object.values(q.dialogue ?? {})) if (!exists('dialogue', id)) QE(`dialogue ${id} missing`); }
console.log(`${maps.length} maps, ${errs} errors, ${warns} warnings`); process.exit(errs ? 1 : 0);
