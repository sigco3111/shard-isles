import * as THREE from 'three';
import { buildChunked, createSpriteActor, createOccluderMaterial, createWalker, createDialogue, createCutscene } from 'diorama-engine';
import { loadData } from './game/data.js';
import { startBattle } from './game/battle.js';
import { GEAR, SLOT_NAME, SLOTS, slotType, describe, initGear, setSlot, autoEquip, used, SHOP_UNLOCK } from './game/gear.js';
import { enableEnglish } from './game/i18n.js';
import { showTitle } from './game/title.js';
import { makeIsland, makeIsle, topAt } from './sample/island.js';
import { buildMapGrid, zoneAt, cellToWorld, worldToCell } from './game/maploader.js';

const TEST_KEYS = ['map', 'spawn', 'wait', 'seed', 'debug', 'scene', 'legacy', 'az', 'el', 'dist', 'stick', 'lang'];
if (location.search && ![...new URLSearchParams(location.search).keys()].some((k) => TEST_KEYS.includes(k))) { location.replace(location.pathname); } // unknown/tracking params (fbclid, fresh, utm_*) -> clean URL with the title
const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';
(async () => { try { const v = await (await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); if (v.build && v.build !== BUILD && BUILD !== 'dev' && sessionStorage.getItem('si-bv') !== v.build) { sessionStorage.setItem('si-bv', v.build); try { await fetch(location.pathname, { cache: 'reload' }); } catch {} location.reload(); } } catch {} })();
const q = new URLSearchParams(location.search);
const mode = q.get('scene') || 'field';
const canvas = document.getElementById('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const FLAT = q.get('flat') === '1'; // test-only (?flat=1): no shadows, unlit flat materials (textures/vertex colors kept) to speed up software-rendered test runs
renderer.shadowMap.enabled = !FLAT; renderer.shadowMap.type = THREE.PCFShadowMap;
const flatMats = new WeakMap();
const flatten = () => scene.traverse((o) => { const m = o.material; if (!m || Array.isArray(m) || !m.isMeshStandardMaterial) return; let f = flatMats.get(m); if (!f) { f = new THREE.MeshBasicMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, alphaTest: m.alphaTest, side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite }); flatMats.set(m, f); } o.material = f; o.castShadow = false; o.receiveShadow = false; });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9c9d8); scene.fog = new THREE.FogExp2(0xa9c9d8, 0.012);
scene.add(new THREE.HemisphereLight(0xfff4dc, 0x445066, 1.5));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.4); sun.position.set(14, 22, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
scene.add(sun);
const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
// free orbit: drag = azimuth/elevation, wheel/pinch = zoom (limits follow od-defense: el 15-70 deg)
const orbit = { az: +(q.get('az') ?? 90), el: +(q.get('el') ?? (mode === 'battle' ? 24 : 30)), dist: +(q.get('dist') ?? (mode === 'battle' ? 10.5 : (innerHeight > innerWidth ? 17 : 13))), target: new THREE.Vector3(0, 3.6, 0) };
function placeCam() {
  const a = orbit.az * Math.PI / 180, e = orbit.el * Math.PI / 180;
  cam.position.set(orbit.target.x + Math.cos(a) * Math.cos(e) * orbit.dist, orbit.target.y + Math.sin(e) * orbit.dist, orbit.target.z + Math.sin(a) * Math.cos(e) * orbit.dist);
  cam.lookAt(orbit.target);
}
const setDist = (d) => { orbit.dist = Math.max(5, Math.min(24, d)); placeCam(); };
let onTap = null;
{ const pts = new Map(); let pd = 0, tapInfo = null;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); if (pts.size === 1) tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), ok: true }; else if (tapInfo) tapInfo.ok = false; });
  canvas.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (tapInfo && Math.hypot(e.clientX - tapInfo.x, e.clientY - tapInfo.y) > 8) tapInfo.ok = false;
    if (pts.size === 1) { orbit.az -= dx * 0.35; orbit.el = Math.max(+(q.get("elmin") ?? 25), Math.min(70, orbit.el + dy * 0.25)); placeCam(); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pd > 0) setDist(orbit.dist * pd / d); pd = d; } });
  const up = (e) => { const was = pts.size; pts.delete(e.pointerId); pd = 0; if (e.type === 'pointerup' && was === 1 && tapInfo?.ok && performance.now() - tapInfo.t < 500) onTap?.(e.clientX, e.clientY); if (!pts.size) tapInfo = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); setDist(orbit.dist * (e.deltaY > 0 ? 1.08 : 0.92)); }, { passive: false });
}
window.__orbit = orbit; window.__setTap = (f) => { onTap = f; }; window.__placeCam = placeCam;

const DAILY_SPK = { merchant: [{ ko: '항구 상인', en: 'Harbor Merchant' }, 'knight'], miner: [{ ko: '광부 방패수', en: 'Miner Shieldbearer' }, 'miner'], commander: [{ ko: '요새 지휘관', en: 'Bastion Commander' }, 'knight'], thief: [{ ko: '도적', en: 'Thief' }, 'thief'], keeper: [{ ko: '공방지기', en: 'Keeper' }, 'miner'], wanderer: [{ ko: '떠돌이 마법사', en: 'Wandering Mage' }, 'wanderer'], weaver: [{ ko: '방직공', en: 'The Weaver' }, 'miner'] };
const LASTMAP_KEY = 'shard-isles-lastmap';
const MAP_ID = q.get('map') ?? (q.has('legacy') ? null : (q.has('fresh') ? 'harbor' : (() => { try { return localStorage.getItem(LASTMAP_KEY) || 'harbor'; } catch { return 'harbor'; } })()));
const MAP = MAP_ID ? await (await fetch(`${import.meta.env.BASE_URL}data/maps/${MAP_ID}.json`)).json() : null;
if (MAP && !q.has('legacy')) { try { localStorage.setItem(LASTMAP_KEY, MAP.id); } catch {} }
const VS = 0.25, grid = MAP ? buildMapGrid(MAP) : makeIsland();
const mapPos = (cell, dflt) => { if (!MAP || !cell) return dflt; const [x, z] = cellToWorld(MAP, cell); return [x, z]; };
const mapNpc = (id) => MAP?.npcs?.find((n) => n.id === id)?.pos;
const occ = createOccluderMaterial();
const island = buildChunked(grid, { material: occ.material, vs: VS, origin: [-grid.X * VS / 2, 0, -grid.Z * VS / 2] });
if (mode !== 'world') scene.add(island.group);
const topY = 15 * VS + 0.0; // approximate ground height near the path

// ---- input: WASD/arrows + on-screen stick (bottom-left) ----
const LANG = (q.get('lang') ?? (() => { try { return localStorage.getItem('shard-isles-lang'); } catch { return null; } })() ?? (navigator.language || 'ko').slice(0, 2)) === 'ko' ? 'ko' : 'en';
if (LANG === 'en') enableEnglish();
if (!location.search && !(() => { try { return sessionStorage.getItem('si-title'); } catch { return 1; } })()) showTitle({ lang: LANG, saveKey: 'shard-isles-save-v1', lastMapKey: LASTMAP_KEY, base: import.meta.env.BASE_URL, build: BUILD });
const dialogue = (() => {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:10px;display:none;gap:12px;align-items:flex-end;background:#0a0b0fe6;color:#f3ead2;border:1px solid #c8a24a;border-radius:2px;padding:10px 14px;font:16px/1.5 Galmuri11,sans-serif;z-index:5;touch-action:manipulation';
  const img = document.createElement('img'); img.style.cssText = 'width:112px;height:112px;border-radius:2px;object-fit:cover;flex:none;image-rendering:auto';
  const col = document.createElement('div'); col.style.cssText = 'flex:1;min-width:0';
  const nm = document.createElement('div'); nm.style.cssText = 'font-weight:700;color:#ffd98a;margin-bottom:2px';
  const tx = document.createElement('div'); const ch = document.createElement('div'); ch.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-top:8px';
  const hint = document.createElement('div'); hint.style.cssText = 'opacity:.55;font-size:12px;text-align:right'; hint.textContent = '▼';
  col.append(nm, tx, ch, hint); box.append(img, col); document.body.append(box);
  const api = { open: false, run: null, data: null };
  const L = (o) => o?.[LANG] ?? o?.ko ?? '';
  function render() {
    const n = api.run.node; if (!n) return api.close(); api.onNode?.(n.id, api.data.id);
    img.src = `${import.meta.env.BASE_URL}assets/portraits/${api.data.portrait}_${n.expr ?? 'neutral'}.png`;
    nm.textContent = L(api.data.speaker); tx.textContent = L(n.text); ch.textContent = ''; hint.style.display = n.choices?.length ? 'none' : 'block';
    (n.choices ?? []).forEach((c, i) => { const b = document.createElement('button'); b.textContent = L(c.text); b.style.cssText = 'text-align:left;padding:8px 10px;border-radius:2px;border:1px solid #c8a24a;background:#1c1810;color:inherit;font:inherit'; b.onclick = (e) => { e.stopPropagation(); api.run.advance(i); render(); }; ch.appendChild(b); });
  }
  api.close = () => { api.open = false; document.body.classList.remove('indlg'); box.style.display = 'none'; const nb = document.getElementById('ngbtn'); if (nb) nb.style.display = ''; const lb = document.getElementById('lgbtn'); if (lb) lb.style.display = ''; const eq2 = document.getElementById('eqbtn'); if (eq2) eq2.style.display = ''; };
  box.addEventListener('click', () => { if (api.run.node?.choices?.length) return; api.run.advance(); render(); });
  api.start = async (npc, lines) => { const d = await (await fetch(`${import.meta.env.BASE_URL}data/dialogue/${npc.id}.json`)).json(); if (npc.as && DAILY_SPK[npc.as]) { d.speaker = DAILY_SPK[npc.as][0]; d.portrait = DAILY_SPK[npc.as][1]; } if (lines?.length) { d.start = 'q0'; d.nodes = lines.map((t, i) => ({ id: 'q' + i, expr: 'neutral', text: { ko: t[0], en: t[1] ?? t[0] }, ...(i < lines.length - 1 ? { next: 'q' + (i + 1) } : {}) })); } api.data = d; api.run = createDialogue(d); api.open = true; document.body.classList.add('indlg'); box.style.display = 'flex'; const nb = document.getElementById('ngbtn'); if (nb) nb.style.display = 'none'; const lb = document.getElementById('lgbtn'); if (lb) lb.style.display = 'none'; const eq = document.getElementById('eqbtn'); if (eq) eq.style.display = 'none'; render(); };
  api.showRun = (data, run) => { api.data = data; api.run = run; api.open = true; box.style.display = 'flex'; const nb = document.getElementById('ngbtn'); if (nb) nb.style.display = 'none'; const lb = document.getElementById('lgbtn'); if (lb) lb.style.display = 'none'; const eq = document.getElementById('eqbtn'); if (eq) eq.style.display = 'none'; render(); };
  api.box = box; window.__dialogue = api; return api;
})();
const keys = new Set(); addEventListener('keydown', (e) => keys.add(e.key.toLowerCase())); addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
const stick = { x: 0, y: 0 };
{ const base = document.createElement('div'), knob = document.createElement('div');
  base.style.cssText = 'position:fixed;left:24px;bottom:28px;width:120px;height:120px;border-radius:50%;background:#ffffff22;border:1px solid #c8a24a;touch-action:none;display:' + (mode === 'field' && q.get('stick') ? 'block' : 'none');
  knob.style.cssText = 'position:absolute;left:40px;top:40px;width:40px;height:40px;border-radius:50%;background:#ffffffaa';
  base.appendChild(knob); document.body.appendChild(base); let id = null;
  const set = (e) => { const r = base.getBoundingClientRect(); let dx = (e.clientX - (r.left + 60)) / 60, dy = (e.clientY - (r.top + 60)) / 60; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } stick.x = dx; stick.y = dy; knob.style.left = 40 + dx * 40 + 'px'; knob.style.top = 40 + dy * 40 + 'px'; };
  base.addEventListener('pointerdown', (e) => { id = e.pointerId; base.setPointerCapture(id); set(e); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; knob.style.left = knob.style.top = '40px'; };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end); }
function inputVec() {
  let x = stick.x, y = stick.y;
  if (keys.has('arrowleft') || keys.has('a')) x -= 1; if (keys.has('arrowright') || keys.has('d')) x += 1;
  if (keys.has('arrowup') || keys.has('w')) y -= 1; if (keys.has('arrowdown') || keys.has('s')) y += 1;
  return window.__inject ?? [x, y];
}
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const sprite = async (id, opts) => { const m = await (await fetch(`${import.meta.env.BASE_URL}data/sprites/${id}.json`)).json(); return createSpriteActor(m, await load(`${import.meta.env.BASE_URL}assets/sprites/${id}.png`), opts); };
const actors = [];
// world x,z -> ground y (voxel grid is centred on the origin)
const groundAt = (x = 0, z = 0) => (topAt(Math.round(x / VS + grid.X / 2), Math.round(z / VS + grid.Z / 2)) + 1) * VS;

async function field() {
  const hero = await sprite('lm_mw2', { bodyWorldH: 1.15 });
  const walker = createWalker(grid, { vs: VS, origin: [-grid.X * VS / 2, 0, -grid.Z * VS / 2] });
  const spawnCell = MAP ? (MAP.spawns.find((x) => x.id === q.get('spawn')) ?? MAP.spawns[0]).pos : null; const [hx, hz] = mapPos(spawnCell, [-2, 0.4]); hero.root.position.set(hx, groundAt(hx, hz), hz); hero.setAnim('idle'); hero.setFacingWorld(1, 0); scene.add(hero.root);
  const wz = await sprite('lm_wz', { bodyWorldH: 1.15 }); { const [x, z] = mapPos(mapNpc('wanderer'), [3.2, 0.2]); wz.root.position.set(x, groundAt(x, z), z); } wz.setFacingWorld(-1, 0); scene.add(wz.root);
  const hu = await sprite('lm_hu2', { bodyWorldH: 1.0 }); { const [x, z] = mapPos(mapNpc('huntress'), [-4.5, -0.5]); hu.root.position.set(x, groundAt(x, z), z); } scene.add(hu.root);
  const mc = await sprite('lm_hk2', { bodyWorldH: 1.1 }); { const [x, z] = mapPos(mapNpc('merchant'), [-1.0, 2.2]); mc.root.position.set(x, groundAt(x, z), z); } mc.setFacingWorld(1, -0.3); scene.add(mc.root);
  actors.push(hero, wz, hu, mc);
  window.__loadp?.(55, '데이터 불러오는 중'); const fdata = await loadData(); window.__loadp?.(75, '섬 만드는 중'); let inBattle = false, foe = null;
  const game = window.__game = { gil: 0, exp: 0, lv: 1, party: {}, inv: null };
  game.inv = Object.fromEntries(Object.entries(fdata.items).map(([k, v]) => [k, v.count ?? 0]));
  game.gear ??= initGear(); game.flags ??= {}; game.qs ??= {}; game.active ??= ['apprentice', 'gunner', 'wanderer'];
  game.quest ??= { id: 'goblin', state: 'none', have: 0, need: 4 }; // none -> active -> ready -> claimed (kills drive progress, no errands)
  const SAVE = 'shard-isles-save-v1';
  try { const sv = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (sv && !q.has('fresh')) { Object.assign(game, { gil: sv.gil, exp: sv.exp, lv: sv.lv, party: sv.party }); if (sv.quest) game.quest = sv.quest; if (sv.gear) game.gear = sv.gear; if (sv.flags) game.flags = sv.flags; if (sv.qs) game.qs = sv.qs; if (sv.active) game.active = sv.active; for (const [k, n] of Object.entries(sv.inv ?? {})) game.inv[k] = n; } } catch {}
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ gil: game.gil, exp: game.exp, lv: game.lv, party: game.party, inv: game.inv, quest: game.quest, gear: game.gear, flags: game.flags, qs: game.qs, active: game.active })); } catch {} };
  window.__save = save;
  const need = (lv) => 40 * lv * (lv + 1) / 2; // cumulative exp for next level
  const levelUp = () => { let up = 0; while (game.exp >= need(game.lv)) { game.lv++; up++; } if (up) for (const u of Object.values(game.party)) { const k0 = 1 + 0.12 * (u.lv - 1), k1 = 1 + 0.12 * (game.lv - 1); u.maxHp = Math.round(u.maxHp / k0 * k1); u.maxMp = Math.round(u.maxMp / k0 * k1); u.hp = u.maxHp; u.mp = u.maxMp; u.lv = game.lv; } return up; };
  const hudG = document.createElement('div'); hudG.style.cssText = 'position:fixed;right:10px;top:8px;color:#fff;font:700 14px Galmuri11,sans-serif;text-shadow:0 1px 4px #000;pointer-events:none;text-align:right;white-space:pre-line;max-width:calc(100vw - 20px)'; document.body.appendChild(hudG);
  let qHud = () => ''; let navHint = () => ''; let recNote = null;
  const showHud = (extra = '') => { save(); const p = Object.entries(game.party).map(([id, u]) => ({ name: u.name ?? fdata.characters[id]?.name ?? id, hp: u.hp ?? u.maxHp ?? 0 })); hudG.textContent = `Lv ${game.lv}  골드 ${game.gil}  EXP ${game.exp}/${need(game.lv)}` + (p.length ? '\n' + p.map((u) => `${u.name} ${u.hp}`).join(' / ') : '') + (game.quest.state === 'active' || game.quest.state === 'ready' ? `\n퀘스트 고블린 처치 ${Math.min(game.quest.have, game.quest.need)}/${game.quest.need}${game.quest.state === 'ready' ? ' (사냥꾼 소녀에게 보고)' : ''}` : '') + qHud() + navHint() + (recNote && recNote.until > Date.now() ? '\n' + recNote.text : '') + (extra ? '\n' + extra : ''); }; showHud();
  window.__showHud = () => showHud(); { const vb = document.createElement('div'); vb.id = 'verbadge'; vb.textContent = 'v' + BUILD; vb.style.cssText = 'position:fixed;left:6px;bottom:2px;font:10px Galmuri11,sans-serif;opacity:.45;color:#e8dcc0;z-index:4;pointer-events:none'; document.body.appendChild(vb); }
  const rst = document.createElement('button'); rst.id = 'ngbtn'; rst.textContent = '새 게임'; rst.style.cssText = 'position:fixed;right:10px;bottom:10px;padding:6px 10px;background:#0a0b0fe6;color:#e8dcc0;border:1px solid #c8a24a;border-radius:2px;font:inherit;font-size:12px;opacity:.8;z-index:5'; rst.onclick = () => { if (confirm('저장된 진행을 지우고 처음부터 시작할까요?')) { try { localStorage.removeItem(SAVE); } catch {} location.href = location.pathname; } }; document.body.appendChild(rst); const lgb = document.createElement('button'); lgb.id = 'lgbtn'; lgb.textContent = LANG === 'ko' ? 'EN' : '한국어'; lgb.style.cssText = rst.style.cssText.replace(/bottom:\s*10px/, 'bottom: 48px'); lgb.onclick = () => { try { localStorage.setItem('shard-isles-lang', LANG === 'ko' ? 'en' : 'ko'); } catch {} location.href = location.pathname; }; document.body.appendChild(lgb);
  const healAll = () => { for (const u of Object.values(game.party)) { u.hp = u.maxHp; u.mp = u.maxMp; } showHud('파티 전원 회복'); setTimeout(() => showHud(), 2500); };
  function questTalk() { const Q = game.quest;
    if (Q.state === 'none') { Q.state = 'active'; showHud(); return [['고블린이 길목을 막고 있어. 네 마리만 처치해 줘.', 'Goblins are blocking the road. Take down four.'], ['돌아오면 보상을 줄게.', 'Come back and I will reward you.']]; }
    if (Q.state === 'active') return [[`아직이야. 고블린 ${Q.have}/${Q.need}마리 처치했어.`, `Not yet. Goblins ${Q.have}/${Q.need}.`]];
    if (Q.state === 'ready') { Q.state = 'claimed'; game.gil += 150; game.exp += 60; levelUp(); showHud('퀘스트 완료! 골드 150, EXP 60'); setTimeout(() => showHud(), 3500); return [['정말 해냈네! 약속한 보상이야. 골드 150, EXP 60.', 'You did it! Here is the reward: 150 gold, 60 EXP.']]; }
    return null; }
  window.__quest = () => game.quest; window.__questTalk = questTalk;
  const foeSpot = () => { if (!MAP) return [1.0, -1.6]; const z = MAP.zones.find((a) => a.type === 'combat'); return z ? cellToWorld(MAP, [(z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2]) : null; };
  async function spawnFoe() { const sp = foeSpot(); if (!sp) return; foe = await sprite('e_goblin', { bodyWorldH: 1.0 }); foe.root.position.set(sp[0], groundAt(sp[0], sp[1]), sp[1]); foe.setFacingWorld(-1, 0); scene.add(foe.root); actors.push(foe); foe.home = foe.root.position.clone(); foe.t = 0; }
  if (!MAP) await spawnFoe();
  // Recommended level per boss (arrival level + 3, measured on the natural main-only curve). Shown during the fight and after a defeat.
  const REC_LV = { the_unraveling: 17, knot_guardian: 19, reef_warden: 20, choir_eel: 21, abyss_prism: 22, pillar_guard: 24, loom_echo: 26, tangle_mote: 28, reed_snare: 29, warp_devil: 33, knotter_heart: 37, cloth_horror: 35, fray_lump: 39, spool_golem: 40, seam_keeper: 42, fray_avatar: 45 };
  async function encounter(opts = {}) {
    const recLv = Math.max(0, ...(opts.foes ?? []).map((f) => REC_LV[f] ?? 0)); let recBadge = null;
    if (recLv) { recBadge = document.createElement('div'); recBadge.id = 'reclv'; recBadge.textContent = `보스 권장 Lv ${recLv}`; recBadge.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);transform:translateX(-50%);font:700 12px Galmuri11,sans-serif;color:#ffe9b0;text-shadow:0 1px 3px #000;opacity:.8;z-index:6;pointer-events:none'; document.body.appendChild(recBadge); }
    inBattle = true; route = []; pendingNpc = null; marker.visible = false;
    const saved = { x: orbit.target.x, y: orbit.target.y, z: orbit.target.z, el: orbit.el, dist: orbit.dist };
    orbit.target.set(0, 3.6, 0); orbit.el = 24; orbit.dist = 10.5 * Math.max(1, Math.min(3, 1.6 / (innerWidth / innerHeight))); placeCam();
    const hide = [...new Set([hero, wz, hu, mc, foe, ...actors])].filter((a) => a?.root); hide.forEach((a) => { a.root.visible = false; }); rst.style.display = 'none'; lgb.style.display = 'none'; hudG.style.display = 'none'; { const eb = document.getElementById('encbar'); if (eb) eb.style.display = 'none'; } eqb.style.display = 'none'; { const pb = document.getElementById('partybtn'); if (pb) pb.style.display = 'none'; }
    battleRun = await startBattle({ scene, cam, canvas, sprite, groundAt, actors, data: fdata }, { party: game.active, foes: opts.foes ?? ['goblin', 'skeleton', 'goblin'], seed: +(q.get('seed') ?? 0) || undefined, wait: q.get('wait') !== '0', state: game.party, inv: game.inv, equipped: game.gear.equipped });
    window.__battleRun = battleRun;
    const res = await battleRun.done; for (const [k, v] of Object.entries(battleRun.items)) game.inv[k] = v.count ?? 0;
    for (const u of res.party) { const c = fdata.characters[u.id]; const old = game.party[u.id] ?? { name: c.name, maxHp: c.stats.hp, maxMp: c.stats.mp ?? 0 }; game.party[u.id] = { lv: game.lv, ...old, hp: res.result === 'defeat' ? old.maxHp : Math.max(1, u.hp), mp: res.result === 'defeat' ? old.maxMp : u.mp }; }
    if (res.result === 'victory') { for (const f of opts.foes ?? []) qNote('kill', f); if (opts.winFlag) setFlag(opts.winFlag); if (game.quest.state === 'active') { game.quest.have += (opts.foes ?? ['goblin', 'skeleton', 'goblin']).filter((f) => /^goblin/.test(f)).length; if (game.quest.have >= game.quest.need) game.quest.state = 'ready'; } game.gil += res.rewards.gil; game.exp += res.rewards.exp; for (const u of Object.values(game.party)) u.lv ??= game.lv; levelUp() && showHud('레벨 업!'); } else if (res.result === 'defeat') game.gil = Math.floor(game.gil / 2); recBadge?.remove(); const recMsg = res.result === 'defeat' && recLv ? `권장 Lv ${recLv} (현재 Lv ${game.lv}). 레벨을 올린 뒤 다시 도전해 보세요` : '';
    if (recMsg) recNote = { text: recMsg, until: Date.now() + 15000 }; showHud(); battleRun.dispose(); battleRun = null; window.__battleRun = null;
    hide.forEach((a) => { a.root.visible = true; }); rst.style.display = ''; { const pb = document.getElementById('partybtn'); if (pb) pb.style.display = ''; } lgb.style.display = ''; hudG.style.display = ''; eqb.style.display = '';
    Object.assign(orbit, { el: saved.el, dist: saved.dist }); orbit.target.set(saved.x, saved.y, saved.z);
    if (foe) { scene.remove(foe.root); actors.splice(actors.indexOf(foe), 1); foe = null; } inBattle = false; encCd = 12; encCdUntil = performance.now() + 8000; // post-battle grace: next 12 cells or 8s
    setTimeout(spawnFoe, 20000);
  }
  window.__encounter = encounter;
  const partyUnits = () => ['apprentice', 'gunner', 'wanderer'].map((id) => ({ id, ...fdata.characters[id].stats, skills: fdata.characters[id].skills, name: fdata.characters[id].name }));
  const refreshParty = () => { for (const [id, u] of Object.entries(game.party)) { const c = fdata.characters[id]; if (!c) continue; const b = { hp: 0, mp: 0 }; for (const gid of Object.values(game.gear.equipped[id] ?? {})) { const g = GEAR[gid]; if (g) { b.hp += g.bonus.hp ?? 0; b.mp += g.bonus.mp ?? 0; } } const k = 1 + 0.12 * ((u.lv ?? game.lv) - 1); u.maxHp = Math.round((c.stats.hp + b.hp) * k); u.maxMp = Math.round(((c.stats.mp ?? 0) + b.mp) * k); u.hp = Math.min(u.hp, u.maxHp); u.mp = Math.min(u.mp, u.maxMp); } showHud(); };
  let eqEl = null, eqGoal = 'balanced';
  function openEquip() {
    if (eqEl) { eqEl.remove(); eqEl = null; return; }
    eqEl = document.createElement('div');
    eqEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#0a0b0fee;border:1px solid #c8a24a;border-radius:2px;padding:12px;color:#fff;font:700 14px Galmuri11,sans-serif;width:min(92vw,420px);max-height:88vh;overflow:auto;z-index:20';
    const draw = () => { eqEl.textContent = ''; const t = document.createElement('div'); t.textContent = '장비'; t.style.marginBottom = '6px'; eqEl.appendChild(t);
      const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap';
      const sel = document.createElement('select'); sel.style.cssText = 'background:#1c1810;color:#fff;border:1px solid #c8a24a;font:inherit;padding:6px'; for (const [k, n] of [['balanced', '균형'], ['attack', '공격 중심'], ['defense', '방어 중심']]) { const o = document.createElement('option'); o.value = k; o.textContent = n; o.selected = k === eqGoal; sel.appendChild(o); } sel.onchange = () => { eqGoal = sel.value; };
      const opt = document.createElement('button'); opt.textContent = '추천 장비로 한 번에'; opt.style.cssText = 'flex:1;padding:8px;border:1px solid #ffd77a;background:#2a2210;color:#fff;font:inherit;border-radius:2px'; opt.onclick = () => { autoEquip(game.gear, partyUnits(), eqGoal); refreshParty(); draw(); };
      row.append(sel, opt); eqEl.appendChild(row);
      for (const u of partyUnits()) { const box = document.createElement('div'); box.style.cssText = 'border:1px solid #c8a24a55;padding:6px;margin:6px 0'; const nm = document.createElement('div'); nm.textContent = u.name; box.appendChild(nm);
        for (const slot of SLOTS) { const r = document.createElement('div'); r.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px;font-size:13px'; const lb = document.createElement('span'); lb.textContent = SLOT_NAME[slot]; const s = document.createElement('select'); s.style.cssText = 'background:#1c1810;color:#fff;border:1px solid #fff4;font:inherit;font-size:13px;padding:5px;max-width:65%';
          const cur = game.gear.equipped[u.id]?.[slot] ?? ''; const u2 = used(game.gear, u.id); const none = document.createElement('option'); none.value = ''; none.textContent = '없음'; s.appendChild(none);
          for (const [gid, g] of Object.entries(GEAR)) { if (g.slot !== slotType(slot)) continue; if ((game.gear.owned[gid] ?? 0) - (u2[gid] ?? 0) <= 0 && gid !== cur) continue; const o = document.createElement('option'); o.value = gid; o.textContent = `${g.name} ${describe(g)}`; o.selected = gid === cur; s.appendChild(o); }
          s.onchange = () => { setSlot(game.gear, u.id, slot, s.value); refreshParty(); draw(); }; r.append(lb, s); box.appendChild(r); }
        eqEl.appendChild(box); }
      const c = document.createElement('button'); c.textContent = '닫기'; c.style.cssText = 'display:block;width:100%;margin-top:6px;padding:10px;border-radius:2px;border:0;background:#555;color:#fff;font:inherit'; c.onclick = () => { eqEl.remove(); eqEl = null; }; eqEl.appendChild(c); };
    draw(); document.body.appendChild(eqEl);
  }
  window.__equip = { open: openEquip, auto: (g) => { autoEquip(game.gear, partyUnits(), g); refreshParty(); }, state: () => game.gear };
  const eqb = document.createElement('button'); eqb.id = 'eqbtn'; eqb.textContent = '장비'; eqb.style.cssText = rst.style.cssText.replace(/bottom:\s*10px/, 'bottom: 86px'); eqb.onclick = openEquip; document.body.appendChild(eqb);
  let shopEl = null;
  function openShop() {
    if (shopEl) return; shopEl = document.createElement('div');
    shopEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#0a0b0fe6;border:1px solid #c8a24a;border-radius:2px;padding:14px;color:#fff;font:700 15px Galmuri11,sans-serif;min-width:260px;max-width:92vw;max-height:88vh;overflow:auto;z-index:20';
    const closeShop = () => { shopEl?.remove(); shopEl = null; document.getElementById('shopbd')?.remove(); }; { const bd = document.createElement('div'); bd.id = 'shopbd'; bd.style.cssText = 'position:fixed;inset:0;z-index:19;background:#0006'; bd.onclick = closeShop; document.body.appendChild(bd); }
    const draw = () => { shopEl.textContent = ''; const t = document.createElement('div'); t.textContent = `행상인 · 골드 ${game.gil}`; t.style.cssText = 'margin-bottom:8px;position:sticky;top:-14px;background:#0a0b0f;padding:6px 0;z-index:1;display:flex;justify-content:space-between;align-items:center'; const xb = document.createElement('button'); xb.textContent = '✕ 닫기'; xb.style.cssText = 'padding:8px 12px;border:1px solid #c8a24a;background:#2a2210;color:#fff;font:inherit;border-radius:2px'; xb.onclick = closeShop; t.appendChild(xb); shopEl.appendChild(t);
      for (const [id, it] of Object.entries(fdata.items)) { if (!it.price || (SHOP_UNLOCK[id] && !game.flags[SHOP_UNLOCK[id]])) continue; const b = document.createElement('button'); b.textContent = `${it.name}  ${it.price}G  (보유 ${game.inv[id] ?? 0})`; b.style.cssText = 'display:block;width:100%;margin:4px 0;padding:10px;border-radius:2px;border:1px solid #fff4;background:#1c1810;color:#fff;font:inherit'; b.disabled = game.gil < it.price; if (b.disabled) b.style.opacity = .5; b.onclick = () => { game.gil -= it.price; game.inv[id] = (game.inv[id] ?? 0) + 1; showHud(); draw(); }; shopEl.appendChild(b); }
      const gt = document.createElement('div'); gt.textContent = '장비'; gt.style.cssText = 'margin:10px 0 2px;opacity:.8;font-size:13px'; shopEl.appendChild(gt);
      for (const [id, g] of Object.entries(GEAR)) { if (!g.price || (SHOP_UNLOCK[id] && !game.flags[SHOP_UNLOCK[id]])) continue; const b = document.createElement('button'); b.textContent = `${g.name} ${describe(g)}  ${g.price}G  (보유 ${game.gear.owned[id] ?? 0})`; b.style.cssText = 'display:block;width:100%;margin:4px 0;padding:8px;border-radius:2px;border:1px solid #fff4;background:#1c1810;color:#fff;font:inherit;font-size:13px'; b.disabled = game.gil < g.price; if (b.disabled) b.style.opacity = .5; b.onclick = () => { game.gil -= g.price; game.gear.owned[id] = (game.gear.owned[id] ?? 0) + 1; showHud(); draw(); }; shopEl.appendChild(b); }
      const c = document.createElement('button'); c.textContent = '닫기'; c.style.cssText = 'display:block;width:100%;margin-top:6px;padding:10px;border-radius:2px;border:0;background:#555;color:#fff;font:inherit'; c.onclick = closeShop; shopEl.appendChild(c); };
    draw(); document.body.appendChild(shopEl);
  }
  window.__shopOpen = () => !!shopEl;
  const SPEED = 2.4; let npcs = [wz, hu, mc]; mc.shop = true;
  const QMAP = { ch2: 'mine', ch3: 'fort', ch4: 'seal', ch5: 'atelier', ch6: 'gap', ch7: 'routes', ch8: 'glassbloom', ch9: 'sunken', ch10: 'spire', ch11: 'refuge', ch12: 'loomdeep', ch13: 'star_reef', ch14: 'atlas_gate', ch15: 'drowned_spire', ch16: 'glass_abyss', ch17: 'thread_pillar', ch18: 'dawn_loom', ch19: 'starfell_cliff', ch20: 'tangle_reeds', ch21: 'hush_bazaar', ch22: 'warp_wastes', ch23: 'cloth_canyon', ch24: 'tangle_heart', ch25: 'fray_shore', ch26: 'mirror_quay', ch27: 'fray_marsh', ch28: 'twin_atelier', ch29: 'seam_arcade', ch30: 'double_seam' };
  if (MAP) { // quest givers without a map NPC are placed on the entry road so every chapter quest is reachable on foot
    try { const qids = (await (await fetch(`${import.meta.env.BASE_URL}data/manifest.json`)).json()).quests ?? []; const qds = await Promise.all(qids.filter((id) => !id.startsWith('ch1_')).map((id) => fetch(`${import.meta.env.BASE_URL}data/story/quests/${id}.json`).then((r) => r.json()).catch(() => null))); for (const qd of qds) { if (!qd) continue; if (QMAP[qd.chapter] === MAP.id && qd.giver && !MAP.npcs.some((n) => n.id === qd.giver)) { const slot = [[11, 15], [13, 15], [10, 17], [12, 17], [14, 17], [10, 15]][MAP.npcs.filter((n) => n.role === 'quest_giver' && n.auto).length % 6]; MAP.npcs.push({ id: qd.giver, sprite: null, pos: slot, role: 'quest_giver', auto: true }); } } } catch {}
  }
  if (MAP) { // only the NPCs this map defines; extras (e.g. the miner) are created from map data
    const have = new Set(MAP.npcs.map((n) => n.id)); const drop = (a, id) => { if (have.has(id)) return true; scene.remove(a.root); actors.splice(actors.indexOf(a), 1); return false; };
    npcs = [drop(wz, 'wanderer') && wz, drop(hu, 'huntress') && hu, drop(mc, 'merchant') && mc].filter(Boolean);
    for (const n of MAP.npcs) if (!['wanderer', 'huntress', 'merchant'].includes(n.id)) {
      const a = await sprite(n.sprite ?? ({ miner: 'lm_mw', commander: 'lm_mw2', knight: 'lm_hk2', keeper: 'lm_mw', weaver: 'lm_wz', unraveler: 'lm_mw2' }[n.id] ?? 'lm_mw'), { bodyWorldH: 1.1 }); const [x, z] = cellToWorld(MAP, n.pos); a.root.position.set(x, groundAt(x, z), z); a.setFacingWorld(1, 0); scene.add(a.root); actors.push(a);
      a.mapId = n.id; a.npc = { id: n.dialogue ?? n.id, name: n.id, portrait: n.dialogue ?? n.id }; npcs.push(a); }
  }
  wz.mapId = 'wanderer'; hu.mapId = 'huntress'; mc.mapId = 'merchant';
  wz.npc = { id: 'wanderer', name: '떠돌이 마법사', portrait: 'wanderer' }; hu.npc = { id: 'gunner', name: '사냥꾼 소녀', portrait: 'gunner' };

  // ---- map events and cutscenes (data/cutscenes, map.events) ----
  let mapReady = false;
  const evWin = {}; // winFlag -> cutscene ids whose ev_ done-flag waits on that battle victory, so a defeat leaves the event retryable
  const setFlag = (f) => { if (game.flags[f]) return; game.flags[f] = 1; for (const id of evWin[f] ?? []) game.flags['ev_' + id] = 1; delete evWin[f]; if (!game.flags.spire_trials_done && ['spire_trial_1_won', 'spire_trial_2_won', 'spire_trial_3_won'].every((x) => game.flags[x])) game.flags.spire_trials_done = 1; save(); queueMicrotask(() => { if (mapReady) { flagEvents(); qAll(); } }); };
  const flagOn = (f) => !!game.flags[f];
  let csRun = null, csQueue = [];
  const skipBtn = document.createElement('button'); skipBtn.textContent = '건너뛰기'; skipBtn.style.cssText = 'position:fixed;left:10px;top:8px;padding:6px 10px;background:#0a0b0fe6;color:#fff;border:1px solid #c8a24a;font:13px Galmuri11,sans-serif;display:none'; document.body.appendChild(skipBtn); skipBtn.onclick = () => csRun?.cs.skip();
  const nodeCell = () => worldToCell(MAP, hero.root.position.x, hero.root.position.z);
  async function runCutscene(id, after) {
    if (csRun || inBattle) { csQueue.push([id, after]); return; }
    const script = await (await fetch(`${import.meta.env.BASE_URL}data/cutscenes/${id}.json`)).json();
    const refs = new Set(); const walk = (st) => st.forEach((x) => { if (x.ref) refs.add(x.ref); if (x.steps) walk(x.steps); }); walk(script.steps);
    const dialogues = {}; for (const r of refs) dialogues[r] = await (await fetch(`${import.meta.env.BASE_URL}data/dialogue/${r}.json`)).json();
    route = []; pendingNpc = null; marker.visible = false;
    const emits = [];
    const cs = createCutscene(script, { dialogues, camera: { target: nodeCell() } });
    csRun = { cs, id, dialogues, lastStep: null, emits, after };
    cs.on((e) => {
      if (e.type === 'set') setFlag(e.flag);
      else if (e.type === 'emit') emits.push(e);
      else if (e.type === 'choice' && e.node === 'ask' && e.index === 0 && game.quest.state === 'none') { game.quest = { id: 'goblin', state: 'active', have: 0, need: 4 }; showHud('퀘스트 수락: 고블린 처치'); }
      else if (e.type === 'end') { for (const f of e.flags ?? []) setFlag(f); queueMicrotask(finishCutscene); }
    });
    skipBtn.style.display = script.skippable === false ? 'none' : '';
    for (const f of cs.done ? [] : []) void f;
  }
  function csTick(dt) {
    const r = csRun; if (!r) return; r.cs.tick(dt);
    const t = r.cs.camera.target; if (t && MAP) { const [x, z] = cellToWorld(MAP, t); orbit.target.x += (x - orbit.target.x) * Math.min(1, dt * 8); orbit.target.z += (z - orbit.target.z) * Math.min(1, dt * 8); orbit.target.y = groundAt(x, z) + 0.5; }
    const st = r.cs.step;
    if (r.cs.node) { if (r.lastStep !== st) { r.lastStep = st; const proxy = { get node() { return r.cs.node; }, advance: (i) => { r.cs.advance(i); } }; dialogue.showRun(st.dialogue ?? r.dialogues[st.ref], proxy); } }
    else if (dialogue.open && r.lastStep) { r.lastStep = null; dialogue.close(); }
  }
  function finishCutscene() {
    const r = csRun; if (!r) return; csRun = null; skipBtn.style.display = 'none'; if (dialogue.open) dialogue.close();
    const wf = r.emits.map((e) => ['start_battle', 'start_boss', 'trial_puzzle'].includes(e.name) ? (e.data?.winFlag ?? (e.name === 'start_boss' ? 'mine_boss_defeated' : null)) : null).filter(Boolean);
    if (wf.length) for (const f of wf) (evWin[f] ??= []).push(r.id); else game.flags['ev_' + r.id] = 1; save();
    for (const e of r.emits) {
      const d = e.data ?? {};
      if (e.name === 'give_item') { if (d.item === 'true_needle') { game.gear.owned.great_needle = 0; for (const eq of Object.values(game.gear.equipped)) for (const k of Object.keys(eq)) if (eq[k] === 'great_needle') delete eq[k]; game.inv.crystal_thread = Math.max(0, (game.inv.crystal_thread ?? 0) - 1); game.gear.owned.true_needle = (game.gear.owned.true_needle ?? 0) + 1; } else if (d.item === 'great_needle') { game.gear.owned.great_needle = (game.gear.owned.great_needle ?? 0) + 1; for (const k of ['seamstone', 'seal_thread']) game.inv[k] = Math.max(0, (game.inv[k] ?? 0) - 1); } else game.inv[d.item] = (game.inv[d.item] ?? 0) + (d.count ?? 1); qNote('fetch', d.item); }
      else if (e.name === 'recruit') { game.flags['recruited_' + d.character] = 1; if (!game.active.includes(d.character) && game.active.length < 3) game.active.push(d.character); }
      else if (e.name === 'start_boss') encounter({ foes: d.enemies ?? BOSS[d.map] ?? ['lode_warden', 'skeleton'], winFlag: d.winFlag ?? 'mine_boss_defeated', boss: true });
      else if (e.name === 'start_battle') encounter({ foes: d.enemies ?? ['goblin'], winFlag: d.winFlag });
      else if (e.name === 'trial_puzzle') encounter({ foes: MAP?.encounters?.trial2?.fixed?.[0] ?? ['loom_warden'], winFlag: d.winFlag });
      else if (e.name === 'ending') showEnding(d.chapter);
    }
    showHud(); const nx = csQueue.shift(); if (nx) runCutscene(...nx); else queueMicrotask(flagEvents);
  }
  const reqOk = (ev) => (ev.trigger.requires_flags ?? []).every(flagOn);
  const evDone = (ev) => !!game.flags['ev_' + (ev.script ?? ev.id)];
  function flagEvents() { if (!MAP || csRun || inBattle) return; for (const ev of MAP.events ?? []) if (ev.trigger.type === 'flag' && flagOn(ev.trigger.flag) && !evDone(ev) && reqOk(ev)) { if (!ev.script) { game.flags['ev_' + ev.id] = 1; for (const f of ev.setFlags ?? []) setFlag(f); save(); continue; } runCutscene(ev.script); return; } }
  let builtMaps = null; fetch(`${import.meta.env.BASE_URL}data/manifest.json`).then((r) => r.json()).then((m) => { builtMaps = m.maps ?? []; });
  let exitMsgAt = 0; window.__endCs = () => { csQueue.length = 0; finishCutscene(); }; window.__dbg = () => ({ builtMaps, cell: nodeCell(), cs: !!csRun, csId: csRun?.id, dlg: dialogue.open, exits: (MAP.exits || []).map((e) => e.pos) });
  let exitArmed = false, autoExitUntil = 0, exitAsking = false;
  const exitAsk = (ex) => { exitAsking = true; route = []; marker.visible = false; const bd = document.createElement('div'); bd.id = 'exitask'; bd.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0007;display:flex;align-items:center;justify-content:center;touch-action:manipulation'; const bx = document.createElement('div'); bx.style.cssText = 'background:#2a1d08;color:#ffe9b0;border:2px solid #ffd98a;padding:18px 20px;font:700 18px Galmuri11,sans-serif;text-align:center;min-width:240px;line-height:1.5'; bx.innerHTML = '<div>→ ' + mapName(ex.toMap) + '<br>이동할까요?</div>'; const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:12px;margin-top:14px'; const mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'flex:1;padding:14px 0;font:700 17px Galmuri11,sans-serif;background:#4a3510;color:#ffe9b0;border:1px solid #ffd98a;touch-action:manipulation'; b.onclick = (e) => { e.stopPropagation(); bd.remove(); exitAsking = false; f(); }; return b; }; row.append(mk('예', () => { autoExitUntil = performance.now() + 5000; exitArmed = true; }), mk('아니오', () => { exitArmed = false; })); bx.appendChild(row); bd.appendChild(bx); bd.addEventListener('pointerup', (e) => e.stopPropagation()); document.body.appendChild(bd); };
  function exitTick(cx, cz) {
    if (!(MAP.exits ?? []).some((ex) => Math.hypot(cx - ex.pos[0], cz - ex.pos[1]) <= (ex.radius ?? 1.5) + 0.5)) { exitArmed = true; return; }
    if (!exitArmed || exitAsking) return;
    for (const ex of MAP.exits ?? []) { if (Math.hypot(cx - ex.pos[0], cz - ex.pos[1]) > (ex.radius ?? 1.5) + 0.5) continue;
      if (!builtMaps?.includes(ex.toMap)) { if (performance.now() - exitMsgAt > 4000) { exitMsgAt = performance.now(); showHud('이 길은 아직 열리지 않았다'); setTimeout(() => showHud(), 2500); } return; }
      if (ex.requiresHint?.flag && !flagOn(ex.requiresHint.flag)) { if (performance.now() - exitMsgAt > 4000) { exitMsgAt = performance.now(); showHud(ex.lockedHint?.[LANG] ?? '아직 길이 이어지지 않았다.'); setTimeout(() => showHud(), 2500); } return; }
      if (performance.now() > autoExitUntil) { exitAsk(ex); return; }
      save(); const u = new URL(location.href); u.searchParams.delete('fresh'); u.searchParams.set('map', ex.toMap); u.searchParams.set('spawn', ex.toSpawn); inBattle = true; location.href = u.toString(); return; } }
  const evArm = new Set((MAP.events ?? []).filter((e) => e.trigger.type === 'enter').map((e) => e.id)); // enter events fire on entering the radius, not while standing in it (defeat retry must not instantly retrigger)
  function eventTick() { if (!mapReady || csRun || inBattle || dialogue.open) return; const [cx, cz] = nodeCell(); exitTick(cx, cz); propTick(cx, cz); zoneTick(cx, cz);
    for (const ev of MAP.events ?? []) { if (ev.trigger.type !== 'enter') continue; if (Math.hypot(cx - ev.anchor[0], cz - ev.anchor[1]) > 2.5) { evArm.add(ev.id); continue; } if (!evArm.has(ev.id) || evDone(ev) || !reqOk(ev)) continue; evArm.delete(ev.id); runCutscene(ev.script); return; } }
  function talkEvent(n) { const ev = (MAP.events ?? []).find((e) => e.trigger.type === 'talk' && e.trigger.target === n.mapId && !evDone(e) && reqOk(e)); if (!ev || (ev.trigger.target === 'huntress' && game.quest.state !== 'none')) return false; qNote('talk', n.mapId); runCutscene(ev.script); return true; }
  window.__flags = () => game.flags; window.__runCutscene = runCutscene; window.__setFlag = setFlag;
  let route = [], pendingNpc = null;
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.24, 24), new THREE.MeshBasicMaterial({ color: 0xfff2a0, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false }));
  marker.rotation.x = -Math.PI / 2; marker.visible = false; marker.renderOrder = 20; scene.add(marker);
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  window.__exitW = (id) => { const ex = (MAP?.exits ?? []).find((e) => e.id === id); if (!ex) return null; const [x, z] = cellToWorld(MAP, ex.pos); return [x, z]; };
  window.__navT = () => navTarget; window.__findPath = (x, z) => { try { return walker.findPath({ x: hero.root.position.x, y: hero.root.position.y, z: hero.root.position.z }, { x, y: groundAt(x, z), z }) ?? []; } catch { return []; } };
  const plan = (to) => { const p = hero.root.position; route = walker.findPath({ x: p.x, y: p.y, z: p.z }, to); };
  onTap = (cx, cy) => {
    if (dialogue.open || shopEl || csRun || exitAsking) return;
    autoExitUntil = 0;
    const r = canvas.getBoundingClientRect(); nd.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, cam);
    const nHit = ray.intersectObjects(npcs.map((n) => n.body), false)[0];
    const gHit0 = ray.intersectObjects(island.group.children, false)[0]; if (nHit && gHit0 && Math.hypot(gHit0.point.x - nHit.object.getWorldPosition(new THREE.Vector3()).x, gHit0.point.z - nHit.object.getWorldPosition(new THREE.Vector3()).z) > 2.4) { /* ground tap in front of NPC wins */ } else if (nHit) { const n = npcs.find((a) => a.body === nHit.object); pendingNpc = n; plan(n.root.position); marker.visible = false; if (!route.length) arrive(); return; }
    pendingNpc = null;
    const gHit = ray.intersectObjects(island.group.children, false)[0]; if (!gHit) return;
    const pt = gHit.point.clone().addScaledVector(gHit.face.normal.clone().transformDirection(gHit.object.matrixWorld), 0.02);
    plan(pt); marker.position.set(pt.x, pt.y + 0.03, pt.z); marker.visible = route.length > 0;
  };

  // ---- generic quests, map props, zone encounters, party, ending ----
  const BOSS = { mine: ['lode_warden', 'skeleton'], gap: ['unraveler'], glassbloom: ['crystal_warden'], loomdeep: ['the_unraveling'] };
  const QDEFS = {};
  if (MAP) await Promise.all(((await (await fetch(`${import.meta.env.BASE_URL}data/manifest.json`)).json()).quests ?? []).filter((id) => !id.startsWith('ch1_')).map(async (id) => { try { QDEFS[id] = await (await fetch(`${import.meta.env.BASE_URL}data/story/quests/${id}.json`)).json(); } catch {} }));
  const DAILY_NODE = {};
  if (MAP) { try { const rp = await (await fetch(`${import.meta.env.BASE_URL}data/story/repeatables.json`)).json(); const dt = new Date(); const ds = `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`; let sd = +ds; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; const pool = [...rp.templates]; for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    let wn = new Map(); try { wn = new Map((await (await fetch(`${import.meta.env.BASE_URL}data/world/main.json`)).json()).nodes.map((n) => [n.id, n])); } catch {} const open_ = (t) => { const n = wn.get(t.node); return !n?.unlock?.flags || n.unlock.flags.every((f) => game.flags[f]); };
    for (const t of pool.filter(open_).slice(0, rp.selection?.per_day ?? 3)) { const id = `daily_${ds}_${t.id}`; QDEFS[id] = { id, chapter: 'daily', title: { ko: `오늘의 풀림: ${t.title?.ko ?? t.id}`, en: `Today's Loosening: ${t.title?.en ?? t.id}` }, giver: t.giver, steps: t.steps.map((s) => ({ ...s, target: s.target === 'seam_depths' ? 'rift_depths' : s.target })), reward: t.reward, dialogue: rp.dialogue }; DAILY_NODE[id] = t.node; } } catch {} }
  const qOf = (id) => (game.qs[id] ??= { state: 'none', prog: [] });
  const qTitle = (d) => d.title?.[LANG] ?? d.title?.ko ?? d.id;
  const qDone = (d) => d.steps.filter((st, i) => st.type === 'fetch' ? (game.inv[st.target] ?? 0) >= (st.need ?? 1) : (qOf(d.id).prog[i] ?? 0) >= (st.need ?? 1)).length;
  function qCheck(d) { const s = qOf(d.id); if (s.state !== 'active') return; if (qDone(d) === d.steps.length && (!d.ready_when_flag || flagOn(d.ready_when_flag))) { s.state = 'ready'; showHud(`퀘스트 완료: ${qTitle(d)}`); setTimeout(() => showHud(), 3000); } }
  function qAll() { for (const d of Object.values(QDEFS)) qCheck(d); }
  function qNote(type, target, n = 1) { for (const d of Object.values(QDEFS)) { const s = qOf(d.id); if (s.state !== 'active') continue; d.steps.forEach((st, i) => { if (st.type === type && (st.target === target || (type === 'kill' && target.startsWith(st.target)))) s.prog[i] = (s.prog[i] ?? 0) + n; }); qCheck(d); } }
  // ---- navigation hint: where to go for the current objective (HUD line + glowing exit beam)
  let WG = null; try { WG = Object.fromEntries((await (await fetch(`${import.meta.env.BASE_URL}data/world/main.json`)).json()).nodes.map((n) => [n.id, { name: n.name, links: n.links.map((l) => (typeof l === 'string' ? l : l.to)) }])); } catch {}
  const mapName = (id) => WG?.[id]?.name?.[LANG] ?? WG?.[id]?.name?.ko ?? id;
  const beams = new Map(); if (MAP) for (const ex of MAP.exits ?? []) { const [x, z] = cellToWorld(MAP, ex.pos); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, groundAt(x, z) + 2.5, z); m.visible = true; scene.add(m); { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 72; const g2 = cv.getContext('2d'); g2.fillStyle = '#1c1405e6'; g2.fillRect(0, 0, 320, 72); g2.strokeStyle = '#ffd98a'; g2.lineWidth = 4; g2.strokeRect(2, 2, 316, 68); g2.fillStyle = '#ffe9b0'; g2.font = '700 30px Galmuri11,sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('→ ' + mapName(ex.toMap), 160, 38); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true })); sp.scale.set(3.4, 0.76, 1); sp.position.set(x, groundAt(x, z) + 3.6, z); sp.renderOrder = 12; scene.add(sp); m.userData.label = sp; } beams.set(ex.toMap, [...(beams.get(ex.toMap) ?? []), { m, ex }]); }
  const objective = () => { // [destMapId, label] of the first open main objective
    const Qg = game.quest; if (Qg.state === 'none' && !game.flags.mine_gate_seen) return ['harbor', '사냥꾼 소녀에게 말 걸기', 'gunner']; if (Qg.state === 'active') return ['mine', '고블린 처치']; if (Qg.state === 'ready') return ['harbor', '사냥꾼 소녀에게 보고', 'gunner'];
    const list = Object.values(QDEFS).filter((d) => ['active', 'ready'].includes(qOf(d.id).state) && !d._side); list.sort((a, b) => (/_side_|daily_/.test(a.id) ? 1 : 0) - (/_side_|daily_/.test(b.id) ? 1 : 0));
    let d = list[0], accept = false;
    if (!d) { d = Object.values(QDEFS).filter((x) => qOf(x.id).state === 'none' && !/_side_|daily_/.test(x.id) && (x.chapter !== 'epilogue' || game.flags.world_mended) && (game.flags.world_mended || !(parseInt(x.chapter.slice(2), 10) >= 7)) && (QMAPQ[x.id] ?? QMAP[x.chapter])).sort((a, b) => a.chapter.localeCompare(b.chapter, undefined, { numeric: true }))[0]; accept = !!d; }
    if (!d && !game.flags.world_mended && game.flags.great_needle_forged) return ['gap', game.flags.gap_boss_defeated ? '균열의 봉인 마무리하기' : '해체자를 쫓아 균열 섬으로'];
    if (!d) return null; const dest = DAILY_NODE[d.id] ?? QMAPQ[d.id] ?? QMAP[d.chapter]; return dest ? [dest, qTitle(d) + (accept ? ' 받기' : ''), accept || qOf(d.id).state === 'ready' ? d.giver : null, d] : null; };
  const zc = (z) => cellToWorld(MAP, [(z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2]);
  const localTarget = (d) => { if (!MAP || !d) return null; const sts = qOf(d.id).prog ?? []; const st = d.steps.find((x, i) => (sts[i] ?? 0) < (x.need ?? 1));
    const zs = MAP.zones ?? []; const bossZ = zs.find((z) => z.type === 'boss'); const npcOf = (id) => npcs.find((n) => n.mapId === id || n.npc?.id === id || n.npc?.portrait === id);
    if (st) { if (st.type === 'reach') { const z = zs.find((a) => a.id === st.target); if (z) return zc(z); const pr = (MAP.props ?? []).find((a) => a.id === st.target); if (pr) return cellToWorld(MAP, pr.pos); }
      if (st.type === 'kill') { const z = zs.find((a) => a.type === 'combat' && a.encounterGroup && (MAP.encounters?.[a.encounterGroup]?.groups ?? MAP.encounters?.[a.encounterGroup]?.fixed ?? []).some((g) => g.some((f) => f.startsWith(st.target)))) ?? zs.find((a) => a.type === 'combat'); if (z) return zc(z); }
      if (st.type === 'fetch') { const m = propMeshes.find((m) => m.visible && (m.userData.p.item === st.target || m.userData.p.loot?.item === st.target)); if (m) return cellToWorld(MAP, m.userData.p.pos); }
      if (st.type === 'talk') { const n = npcOf(st.target); if (n) return [n.root.position.x, n.root.position.z, n]; } }
    if (!flagOn(d.ready_when_flag ?? '__x')) { const fz = bossZ ?? zs.find((a) => a.type === 'combat'); if (fz) return zc(fz); }
    const g = npcOf(d.giver); if (g) return [g.root.position.x, g.root.position.z, g];
    const z = zs.find((a) => a.type === 'combat') ?? bossZ; return z ? zc(z) : null; };
  const nextHop = (from, to) => { if (!WG || from === to) return null; const prev = { [from]: null }; const qd = [from]; while (qd.length) { const c = qd.shift(); if (c === to) break; for (const n of WG[c]?.links ?? []) if (!(n in prev)) { prev[n] = c; qd.push(n); } } if (!(to in prev)) return null; let c = to; while (prev[c] !== from && prev[c] != null) c = prev[c]; return c; };
  const dirName = (dx, dz) => (Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? '동쪽' : '서쪽') : (dz > 0 ? '남쪽' : '북쪽'));
  let navTarget = null; const navBtn = document.createElement('button'); navBtn.id = 'navbtn'; navBtn.style.cssText = 'position:fixed;left:max(10px,env(safe-area-inset-left));top:calc(env(safe-area-inset-top,0px) + 48px);max-width:68vw;text-align:left;padding:10px 12px;background:#3a2a0af0;color:#ffe9b0;border:1px solid #ffd98a;border-radius:2px;font:700 15px Galmuri11,sans-serif;line-height:1.35;z-index:5;display:none;white-space:pre-line;touch-action:manipulation;box-shadow:0 0 14px #ffb44aaa;animation:navp 1.4s ease-in-out infinite'; navBtn.onclick = () => { if (!navTarget || dialogue.open || csRun || inBattle) return; const [x, z, gnpc] = navTarget; autoExitUntil = performance.now() + 90000; pendingNpc = gnpc ?? null; plan({ x, y: groundAt(x, z), z }); marker.position.set(x, groundAt(x, z) + 0.03, z); marker.visible = route.length > 0; if (gnpc && !route.length) arrive(); if (!route.length && !gnpc) { showHud("길을 찾지 못했어요. 지도 위 화살표 방향으로 직접 이동해 주세요"); setTimeout(() => showHud(), 3000); } }; document.body.appendChild(navBtn);
  { const st = document.createElement('style'); st.textContent = '@keyframes navp{0%,100%{box-shadow:0 0 8px #ffb44a88}50%{box-shadow:0 0 22px #ffd98a}}'; document.head.appendChild(st); }
  const navArrow = document.createElement('div'); navArrow.id = 'navarrow'; navArrow.textContent = '▲'; navArrow.style.cssText = 'position:fixed;z-index:5;display:none;font:700 34px sans-serif;color:#ffd98a;text-shadow:0 0 10px #ff9a2a,0 0 3px #000;pointer-events:none;width:40px;height:40px;text-align:center;line-height:40px'; document.body.appendChild(navArrow);
  setInterval(() => { if (!navTarget || inBattle || csRun || dialogue.open || !navBtn.style.display || navBtn.style.display === 'none') { navArrow.style.display = 'none'; return; } const v = new THREE.Vector3(navTarget[0], groundAt(navTarget[0], navTarget[1]) + 1, navTarget[1]).project(cam); const W = innerWidth, H = innerHeight; let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; const inb = v.z < 1 && x > 20 && x < W - 20 && y > 90 && y < H - 120; navArrow.style.display = 'block'; if (inb) { navArrow.textContent = '▼'; navArrow.style.transform = 'none'; navArrow.style.left = x - 20 + 'px'; navArrow.style.top = y - 54 + Math.sin(performance.now() / 200) * 6 + 'px'; return; } navArrow.textContent = '▲'; const cx = W / 2, cy = H / 2; let dx = x - cx, dy = y - cy; if (v.z > 1) { dx = -dx; dy = -dy; } const a = Math.atan2(dy, dx); const k = Math.min((W / 2 - 40) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 130) / Math.abs(Math.sin(a) || 1e-6)); navArrow.style.left = cx + Math.cos(a) * k - 20 + 'px'; navArrow.style.top = cy + Math.sin(a) * k - 20 + 'px'; navArrow.style.transform = `rotate(${a + Math.PI / 2}rad)`; }, 80);
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0xffd44a, depthTest: false, transparent: true, opacity: 0.95 })); pin.rotation.x = Math.PI; pin.renderOrder = 9; pin.visible = false; scene.add(pin);
  setInterval(() => { if (!navTarget || inBattle || csRun || dialogue.open) { pin.visible = false; return; } pin.visible = true; pin.position.set(navTarget[0], groundAt(navTarget[0], navTarget[1]) + 2.4 + Math.sin(performance.now() / 250) * 0.18, navTarget[1]); pin.rotation.y += 0.08; }, 40);
  const pathMeshes = []; const pathMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, depthTest: false }); let pathKey = '';
  const pathGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10);
  setInterval(() => { for (const m of pathMeshes) m.visible = false; if (!navTarget || inBattle || csRun || dialogue.open || !hero) return; const hp = hero.root.position; const key = navTarget[0].toFixed(1) + navTarget[1].toFixed(1) + hp.x.toFixed(0) + hp.z.toFixed(0); if (key === pathKey && pathMeshes[0]?.userData.on) { for (const m of pathMeshes) if (m.userData.on) m.visible = true; return; } pathKey = key; let pts = []; try { pts = walker.findPath({ x: hp.x, y: hp.y, z: hp.z }, { x: navTarget[0], y: groundAt(navTarget[0], navTarget[1]), z: navTarget[1] }) ?? []; } catch {} const picks = pts.filter((_, i) => i % 2 === 0).slice(0, 70); picks.forEach((pt, i) => { let m = pathMeshes[i]; if (!m) { m = new THREE.Mesh(pathGeo, pathMat); m.renderOrder = 5; scene.add(m); pathMeshes[i] = m; } m.position.set(pt.x, groundAt(pt.x, pt.z) + 0.06, pt.z); m.userData.on = true; m.visible = true; }); for (let i = picks.length; i < pathMeshes.length; i++) pathMeshes[i].userData.on = false; }, 400);
  const navShow = (txt, tgt) => { navTarget = tgt; navBtn.textContent = txt ? txt + (tgt ? '\n▶ 눌러서 자동 이동' : '') : ''; navBtn.style.display = txt && !dialogue.open ? 'block' : 'none'; };
  navHint = () => { const o = objective(); for (const arr of beams.values()) for (const b of arr) b.m.userData.hot = false; if (!o || !MAP) { navShow('', null); return ''; } const [dest] = o; if (dest === MAP.id) { const gn = o[2] && npcs.find((n) => n.mapId === o[2] || n.npc?.id === o[2] || n.npc?.portrait === o[2]); const fs = !gn && game.quest.state === 'active' && MAP.zones.some((z) => z.type === 'combat') ? foeSpot() : (!gn ? localTarget(o[3]) : null); const gapFs = !gn && !fs && !o[3] && MAP.id === 'gap' && !game.flags.world_mended ? zc(MAP.zones.find((z) => z.type === 'boss') ?? MAP.zones[MAP.zones.length - 1]) : null; navShow(`→ 이 섬에서 진행: ${o[1]}`, gn ? [gn.root.position.x, gn.root.position.z, gn] : fs ? [fs[0], fs[1], fs[2]] : gapFs); return ''; } const hop = nextHop(MAP.id, dest); if (!hop) { navShow('', null); return ''; } const b = beams.get(hop)?.[0]; if (!b) { navShow('', null); return ''; } if (b.ex.requiresHint?.flag && !flagOn(b.ex.requiresHint.flag)) { navShow(`→ ${mapName(dest)}: 아직 길이 이어지지 않았다`, null); return ''; } b.m.userData.hot = true; const c = worldToCell(MAP, hero.root.position.x, hero.root.position.z); navShow(`→ ${mapName(dest)}: ${o[1]} (${dirName(b.ex.pos[0] - c[0], b.ex.pos[1] - c[1])} 출구${hop !== dest ? ' 경유 ' + mapName(hop) : ''})`, cellToWorld(MAP, b.ex.pos)); return ''; };
  setInterval(() => { for (const arr of beams.values()) for (const b of arr) b.m.material.opacity = b.m.userData.hot ? 0.4 + 0.3 * Math.sin(performance.now() / 300) : 0.22; }, 100); setInterval(() => document.body.classList.toggle('indlg', !!(dialogue.open || csRun)), 120); setInterval(() => { if (!inBattle && !csRun) showHud(); const nb = document.getElementById('navbtn'); if (nb && (inBattle || csRun || dialogue.open)) nb.style.display = 'none'; }, 700);
  qHud = () => Object.values(QDEFS).filter((d) => ['active', 'ready'].includes(qOf(d.id).state)).map((d) => `\n퀘스트 ${qTitle(d)} ${qOf(d.id).state === 'ready' ? '(보고)' : qDone(d) + '/' + d.steps.length}`).join('');
  let pendingQuest = null;
  dialogue.onNode = (nid) => { const d = pendingQuest; if (nid === 'accept' && d && qOf(d.id).state === 'none') { qOf(d.id).state = 'active'; showHud(`퀘스트 수락: ${qTitle(d)}`); setTimeout(() => showHud(), 3000); qAll(); } };
  function giverTalk(n) { return talkGiver(n.mapId); }
  const QMAPQ = { ep_harbor_supplies: 'harbor', ep_fort_inspection: 'fort', ep_mine_leftovers: 'mine' };
  function questsFor(gid) { return Object.values(QDEFS).filter((x) => x.giver === gid && (DAILY_NODE[x.id] ?? QMAPQ[x.id] ?? QMAP[x.chapter]) === MAP?.id && (!['epilogue', 'daily'].includes(x.chapter) || game.flags.world_mended)); }
  function talkGiver(gid) {
    const pr = (x) => ({ ready: 0, active: 1, none: 2, claimed: 3 })[qOf(x.id).state] + (/_side_/.test(x.id) && qOf(x.id).state !== 'ready' ? 10 : 0); const d = questsFor(gid).sort((a, b) => pr(a) - pr(b))[0]; if (!d) return false; let st = qOf(d.id).state; pendingQuest = d; if (st === 'active') { qNote('talk', gid); st = qOf(d.id).state; }
    if (st === 'ready') { qOf(d.id).state = 'claimed'; const r = d.reward ?? {}; game.gil += r.gil ?? 0; game.exp += r.exp ?? 0; for (const it of r.items ?? []) game.inv[it] = (game.inv[it] ?? 0) + 1; for (const stp of d.steps) if (stp.type === 'fetch') game.inv[stp.target] = Math.max(0, (game.inv[stp.target] ?? 0) - (stp.need ?? 1)); levelUp(); setFlag(`${d.id}_claimed`); if (d.id === 'ch5_great_needle') setFlag('ch5_quest_claimed'); if (['ch7_chart_routes', 'ch10_three_trials', 'ch11_mend_unraveler', 'ch13_star_knots', 'ch14_lighthouse', 'ch15_drowned_spire', 'ch16_glass_abyss', 'ch17_thread_pillar', 'ch18_dawn_loom', 'ch19_starfell', 'ch20_tangle_reeds', 'ch21_hush_bazaar', 'ch22_warp_wastes', 'ch23_cloth_canyon', 'ch24_tangle_heart', 'ch25_fray_shore', 'ch26_mirror_quay', 'ch27_fray_marsh', 'ch28_twin_atelier', 'ch29_seam_arcade', 'ch30_double_seam'].includes(d.id)) setFlag(`${d.chapter}_quest_claimed`); showHud(`퀘스트 완료! 골드 ${r.gil ?? 0}, EXP ${r.exp ?? 0}`); setTimeout(() => showHud(), 3500); }
    const did = d.dialogue?.[st === 'ready' ? 'ready' : st]; if (!did) return false; dialogue.start({ id: did, as: d.chapter === 'daily' ? d.giver : null }, null); healAll();
    if (st === 'none') fetch(`${import.meta.env.BASE_URL}data/dialogue/${did}.json`).then((r) => r.json()).then((dj) => { if (!(dj.nodes ?? []).some((x) => x.id === 'accept') && qOf(d.id).state === 'none') { qOf(d.id).state = 'active'; showHud(`퀘스트 수락: ${qTitle(d)}`); setTimeout(() => showHud(), 3000); qAll(); } }).catch(() => {});
    return true; }
  // props: chests and threads are picked up by walking near them
  const propMeshes = [];
  if (MAP) for (const p of MAP.props ?? []) { if (!['chest', 'thread', 'pickup', 'fragment', 'loot'].includes(p.type)) continue; if (p.flag && game.flags[p.flag]) continue; const [x, z] = cellToWorld(MAP, p.pos);
    const m = new THREE.Mesh(p.type === 'chest' ? new THREE.BoxGeometry(0.3, 0.22, 0.22) : new THREE.OctahedronGeometry(0.14), new THREE.MeshLambertMaterial({ color: p.type === 'chest' ? 0xb98a3c : p.type === 'fragment' ? 0xffe9a8 : 0x7fe3ff, emissive: p.type === 'chest' ? 0x2a1c05 : p.type === 'fragment' ? 0x6a5a20 : 0x2a8aa8 }));
    m.position.set(x, groundAt(x, z) + 0.2, z); scene.add(m); m.userData.p = p; propMeshes.push(m); }
  function propTick(cx, cz) { for (const m of propMeshes) { const p = m.userData.p; if (!m.visible) continue; m.rotation.y += 0.03; if (Math.hypot(cx - p.pos[0], cz - p.pos[1]) > 1.3) continue; m.visible = false; scene.remove(m);
    const item = p.loot?.item ?? p.item ?? (p.type === 'thread' ? p.id : null), cnt = p.loot?.count ?? p.count ?? 1; if (item) { game.inv[item] = (game.inv[item] ?? 0) + cnt; qNote('fetch', item); }
    if (p.flag) setFlag(p.flag); showHud(`${fdata.items[item]?.name ?? item} 획득`); setTimeout(() => showHud(), 2500); } }
  // zone encounters
  let curGroup = null, curZone = null, stepN = 0, stepNeed = 0, lastCellKey = '';
  // visible goblins for the active ch1 quest (so the target is on screen) + guaranteed early encounter in quest mode
  const fieldFoes = []; const fgEnc = () => Object.values(MAP?.encounters ?? {}).find((e) => e.groups?.some((g) => g.includes('goblin')));
  if (MAP && game.quest.state === 'active' && MAP.zones.some((z) => z.type === 'combat') && fgEnc()) { const sp = foeSpot(); if (sp) for (const [ox, oz] of [[0, 0], [0.9, 0.5], [-0.7, 0.8]]) { try { const f = await sprite('e_goblin', { bodyWorldH: 1.0 }); f.root.position.set(sp[0] + ox, groundAt(sp[0] + ox, sp[1] + oz), sp[1] + oz); f.setFacingWorld(-1, 0); scene.add(f.root); fieldFoes.push(f); } catch {} } }
  const clearFieldFoes = () => { for (const f of fieldFoes.splice(0)) scene.remove(f.root); };
  let encCd = 0, encCdUntil = 0; // post-battle grace: counted down per cell moved, and expires after 8s so idling at the foe spot can't deadlock
  function zoneTick0(cx, cz) { if (fieldFoes.length && !inBattle && !csRun && (encCd <= 0 || performance.now() > encCdUntil)) { const f0 = fieldFoes[0].root.position; if (Math.hypot(cx - f0.x, cz - f0.z) < 1.7) { clearFieldFoes(); const g0 = fgEnc(); encounter({ foes: g0.groups.find((g) => g.includes('goblin')) ?? g0.groups[0] }); return; } } const z = zoneAt(MAP, cx, cz); if ((z?.id ?? null) !== curZone) { curZone = z?.id ?? null; { const ng = z?.encounterGroup ?? null; if (ng && ng !== curGroup) { stepN = 0; stepNeed = 0; } if (ng) curGroup = ng; } if (curZone) qNote('reach', curZone); }
    const g = z?.encounterGroup && MAP.encounters?.[z.encounterGroup]; if (!g || !g.groups?.length) return; const key = Math.floor(cx) + ',' + Math.floor(cz); if (key === lastCellKey) return; lastCellKey = key;
    if (encCd > 0 && performance.now() <= encCdUntil) encCd--; else encCd = 0;
    const wantK = z.type === 'combat' ? Object.values(QDEFS).flatMap((d) => qOf(d.id).state === 'active' ? d.steps.filter((st, i) => st.type === 'kill' && (qOf(d.id).prog?.[i] ?? 0) < (st.need ?? 1)).map((st) => st.target) : []).find((t) => g.groups.some((gr) => gr.some((f) => f.startsWith(t)))) : null; const qm = (game.quest.state === 'active' && z.type === 'combat') || !!wantK; if (!stepNeed) stepNeed = qm ? 3 + Math.floor(Math.random() * 3) : Math.max(3, Math.round((g.steps[0] + Math.floor(Math.random() * (g.steps[1] - g.steps[0] + 1))) / (g.rate > 0 ? g.rate : 1) * 0.8)); if (++stepN < stepNeed) return; stepN = 0; stepNeed = 0; if (qm || g.rate > 0) { clearFieldFoes(); { const pool = wantK ? g.groups.filter((gr) => gr.some((f) => f.startsWith(wantK))) : g.groups; encounter({ foes: pool[Math.floor(Math.random() * pool.length)] }); } } }
  // Encounter gauge: steps walked in a combat zone fill the bar, and a full bar always starts a fight (no random roll).
  const encBar = document.createElement('div'); encBar.id = 'encbar'; encBar.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);width:132px;pointer-events:none;z-index:4;display:none;font:700 10px Galmuri11,sans-serif;color:#e8dcc0;text-align:center;text-shadow:0 1px 3px #000'; encBar.innerHTML = '<div id="encbar-l" style="margin-bottom:2px;opacity:.85">조우 게이지</div><div style="height:6px;border:1px solid #fff6;background:#0007;border-radius:2px;overflow:hidden"><div id="encbar-f" style="height:100%;width:0%;background:#ffd98a"></div></div>'; document.body.appendChild(encBar);
  let encBarT = 0; function zoneTick(cx, cz) { zoneTick0(cx, cz); const z = MAP && zoneAt(MAP, cx, cz); const g = z?.encounterGroup && MAP.encounters?.[z.encounterGroup]; const on = !!(g && g.groups?.length && g.rate > 0 && !inBattle && !csRun && !dialogue.open); const nowT = performance.now(); if (on) encBarT = nowT; const keep = !on && stepN > 0 && !inBattle && !csRun && !dialogue.open && nowT - encBarT < 2500; encBar.style.display = (on || keep) ? 'block' : 'none'; if (on || keep) { const f = stepNeed ? Math.min(1, stepN / stepNeed) : 0; encBar.querySelector('#encbar-f').style.width = Math.round(f * 100) + '%'; } }
  window.__zoneTick = zoneTick; window.__props = MAP?.props; window.__talk = (id) => { pendingNpc = npcs.find((n) => n.mapId === id); arrive(); }; window.__qs = () => game.qs; window.__giver = (id) => talkGiver(id); window.__allq = () => Object.keys(QDEFS); mapReady = true; window.__loadp?.(100); window.__propTick = propTick; window.__pm = () => propMeshes.map((m) => [m.userData.p.id, m.visible]);
  // party
  const roster = () => ['apprentice', 'gunner', 'wanderer', 'miner', 'knight', 'thief'].filter((id) => ['apprentice', 'gunner', 'wanderer'].includes(id) || game.flags['recruited_' + id]);
  function openParty() {
    if (document.getElementById('partyui')) return; const el = document.createElement('div'); el.id = 'partyui'; el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#0a0b0fee;border:1px solid #c8a24a;border-radius:2px;padding:14px;color:#fff;font:700 15px Galmuri11,sans-serif;min-width:260px;max-width:92vw;max-height:88vh;overflow:auto;z-index:21';
    const draw = () => { el.textContent = ''; const t = document.createElement('div'); t.textContent = `파티 편성 (${game.active.length}/3)`; t.style.marginBottom = '8px'; el.appendChild(t);
      for (const id of roster()) { const on = game.active.includes(id); const b = document.createElement('button'); b.textContent = `${on ? '● ' : '○ '}${fdata.characters[id].name}`; b.style.cssText = 'display:block;margin:4px 0;padding:10px;background:' + (on ? '#3a2e12' : '#1c1810') + ';color:#fff;border:1px solid #c8a24a;font:inherit;text-align:left'; b.onclick = () => { if (on) { if (game.active.length > 1) game.active = game.active.filter((x) => x !== id); } else if (game.active.length < 3) game.active.push(id); else game.active = [...game.active.slice(1), id]; save(); draw(); }; const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;align-items:stretch'; b.style.flex = '1'; row.appendChild(b);
        if (MAP && questsFor(id).length) { const t = document.createElement('button'); const st = questsFor(id).map((x) => qOf(x.id).state); t.textContent = st.includes('ready') ? '대화 !' : st.includes('none') ? '대화 ·' : '대화'; t.style.cssText = 'margin:4px 0;padding:10px;background:#1c1810;color:#ffd98a;border:1px solid #c8a24a;font:inherit'; t.onclick = () => { el.remove(); talkGiver(id); }; row.appendChild(t); }
        el.appendChild(row); }
      const c = document.createElement('button'); c.textContent = '닫기'; c.style.cssText = 'display:block;width:100%;margin-top:8px;padding:10px;background:#1c1810;color:#fff;border:1px solid #c8a24a;font:inherit'; c.onclick = () => el.remove(); el.appendChild(c); };
    draw(); document.body.appendChild(el); }
  window.__openParty = openParty;
  if (MAP) { const pb = document.createElement('button'); pb.id = 'partybtn'; pb.textContent = '파티'; pb.style.cssText = 'position:fixed;left:10px;bottom:56px;padding:6px 10px;background:#0a0b0fe6;color:#e8dcc0;border:1px solid #c8a24a;border-radius:2px;font:inherit;font-size:12px;opacity:.85;z-index:5'; pb.onclick = openParty; document.body.appendChild(pb); }
  function showEnding(ch) { game.flags['ending_' + ch] = 1; save(); const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;background:#05060af0;color:#f3ead2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:700 20px/1.6 Galmuri11,sans-serif;text-align:center;padding:24px;z-index:30'; el.innerHTML = ch === 'ch30' ? '<div>두 솔기가 하나로 이어졌다.</div><div style="font-size:15px;opacity:.8">샤드 아일즈 5부 끝<br>긴 여정을 함께해 주셔서 고맙습니다.</div>' : ch === 'ch24' ? '<div>얽힌 바다가 다시 숨을 쉰다.</div><div style="font-size:15px;opacity:.8">샤드 아일즈 4부 끝<br>이야기는 아직 끝나지 않았다.</div>' : ch === 'ch18' ? '<div>새벽의 직조틀이 다시 돌아간다.</div><div style="font-size:15px;opacity:.8">샤드 아일즈 3부 끝<br>끝까지 함께해 주셔서 고맙습니다.</div>' : ch === 'ch12' ? '<div>첫 올이 다시 이어졌다.</div><div style="font-size:15px;opacity:.8">샤드 아일즈 2부 끝<br>플레이해 주셔서 고맙습니다.</div>' : '<div>이음이 다시 이어졌다.</div><div style="font-size:15px;opacity:.8">샤드 아일즈 1부 끝<br>이야기는 아직 이어진다.</div>'; const b = document.createElement('button'); b.textContent = '닫기'; b.style.cssText = 'padding:8px 18px;background:#1c1810;color:#fff;border:1px solid #c8a24a;font:inherit'; b.onclick = () => el.remove(); el.appendChild(b); document.body.appendChild(el); }
  function arrive() { if (pendingNpc) { const n = pendingNpc; pendingNpc = null; const p = hero.root.position; hero.setFacingWorld(n.root.position.x - p.x, n.root.position.z - p.z); n.setFacingWorld(p.x - n.root.position.x, p.z - n.root.position.z); if (n.shop && !(MAP && questsFor(n.mapId).some((x) => ['ready', 'none'].includes(qOf(x.id).state)) && giverTalk(n))) openShop(); else if (MAP && talkEvent(n)) { /* cutscene runs */ } else if (MAP && giverTalk(n)) { /* quest dialogue */ } else { if (MAP) qNote('talk', n.mapId); const ql = n.npc.id === 'gunner' ? questTalk() : null; dialogue.start(n.npc, ql); healAll(); } } }
  hero.tick = (dt) => {
    if (inBattle) return;
    if (csRun) { csTick(dt); hero.setAnim('idle'); placeCam(); return; }
    if (MAP) eventTick();
    if (foe) { foe.t += dt; const fx = foe.home.x + Math.sin(foe.t * 0.6) * 0.8; foe.root.position.x = fx; foe.root.position.y = groundAt(fx, foe.home.z); foe.setFacingWorld(Math.cos(foe.t * 0.6), 0); if (!inBattle && !csRun && !dialogue.open && (encCd <= 0 || performance.now() > encCdUntil) && Math.hypot(foe.root.position.x - hero.root.position.x, foe.root.position.z - hero.root.position.z) < 0.9) encounter(); }
    const [sx, sy] = inputVec(); const len = Math.hypot(sx, sy); const p = hero.root.position; let moving = false;
    if (len > 0.1 && !dialogue.open) { // optional WASD / stick: cancels tap route
      route = []; pendingNpc = null; marker.visible = false;
      const az = orbit.az * Math.PI / 180, fx = -Math.cos(az), fz = -Math.sin(az);
      const wx = (-fz) * sx + fx * (-sy), wz2 = fx * sx + fz * (-sy), k = SPEED * Math.min(1, len) * dt / len;
      const r = walker.move({ x: p.x, y: p.y, z: p.z }, wx * k, wz2 * k);
      if (r.moved) { p.x = r.x; p.z = r.z; p.y += (r.y - p.y) * Math.min(1, dt * 14); moving = true; }
      hero.setFacingWorld(wx, wz2);
    } else if (route.length) {
      let step = SPEED * dt;
      while (step > 0 && route.length) {
        const t = route[0], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
        const last = route.length === 1, stopAt = last && pendingNpc ? 0.75 : 0;
        const npcD = pendingNpc ? Math.hypot(pendingNpc.root.position.x - p.x, pendingNpc.root.position.z - p.z) : 99;
        if (npcD <= 0.8) { route = []; break; }
        if (d <= step) { p.x = t.x; p.z = t.z; p.y = t.y; step -= d; route.shift(); }
        else { p.x += dx / d * step; p.z += dz / d * step; p.y += (t.y - p.y) * Math.min(1, dt * 14); step = 0; hero.setFacingWorld(dx, dz); }
        moving = true; void stopAt;
      }
      if (!route.length) { marker.visible = false; arrive(); }
    }
    hero.setAnim(moving ? 'run' : 'idle');
    orbit.target.x += (p.x - orbit.target.x) * Math.min(1, dt * 6); orbit.target.z += (p.z - orbit.target.z) * Math.min(1, dt * 6); orbit.target.y += (p.y + 0.5 - orbit.target.y) * Math.min(1, dt * 6);
    placeCam();
  };
  window.__hero = hero; window.__w2s = (x, z) => { const v = new THREE.Vector3(x, groundAt(x, z), z).project(cam); const r = canvas.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; }; window.__npcScreen = (i) => { const v = npcs[i].root.position.clone(); v.y += 0.5; v.project(cam); const r = canvas.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; }; window.__route = () => route.length; window.__plan = (x, z) => { plan({ x, y: groundAt(x, z), z }); return route.map((r) => [+r.x.toFixed(2), +r.z.toFixed(2)]); };
  placeCam();
}
let battleRun = null;
async function battle() {
  const data = await loadData();
  const ctx = { scene, cam, canvas, sprite, groundAt, actors, data };
  const begin = async () => {
    battleRun = await startBattle(ctx, { party: ['apprentice', 'gunner', 'wanderer'], foes: ['goblin', 'skeleton', 'goblin'], seed: +(q.get('seed') ?? 0) || undefined, wait: q.get('wait') !== '0' });
    battleRun.done.then(() => { battleRun.dispose(); battleRun = null; begin(); }); window.__battleRun = battleRun;
  };
  await begin(); placeCam();
}
async function world() {
  const data = await (await fetch(`${import.meta.env.BASE_URL}data/world/main.json`)).json();
  const SC = 1.5, byId = Object.fromEntries(data.nodes.map((n) => [n.id, n]));
  const picks = [], hud = document.getElementById('t');
  scene.background = new THREE.Color(0x8fb4d0); scene.fog = new THREE.FogExp2(0x8fb4d0, 0.008);
  // sea plane
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3f7fa8, roughness: 0.6 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2; sea.receiveShadow = true; scene.add(sea);
  data.nodes.forEach((n, i) => {
    const g = makeIsle(n.kind === 'town' ? 8 : 7, i + 1, n.kind), vs = 0.25;
    const m = buildChunked(g, { material: occ.material, vs, origin: [-g.X * vs / 2, 0, -g.Z * vs / 2] }).group;
    m.position.set(n.pos[0] * SC, n.pos[1] * 0.5, n.pos[2] * SC); scene.add(m);
    n.world = new THREE.Vector3(n.pos[0] * SC, n.pos[1] * 0.5 + 11 * vs, n.pos[2] * SC);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(n.world); hit.userData.id = n.id; scene.add(hit); picks.push(hit);
  });
  // "이음" links: floating glowing blocks
  const seen = new Set(), bmat = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x4fc8ff, emissiveIntensity: 1.2 });
  for (const n of data.nodes) for (const l of n.links) { const k = [n.id, l].sort().join('>'); if (seen.has(k)) continue; seen.add(k);
    const a = n.world, b = byId[l].world, cnt = 9;
    for (let i = 1; i < cnt; i++) { const t = i / cnt, c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), bmat); c.position.lerpVectors(a, b, t); c.position.y += Math.sin(t * Math.PI) * 0.4; c.userData.t = i; scene.add(c); (world.cubes ??= []).push(c); } }
  const hero = await sprite('lm_mw2', { bodyWorldH: 1.0 }); scene.add(hero.root); actors.push(hero);
  let cur = 'harbor', path = null, T = 0; hero.root.position.copy(byId[cur].world); hero.setAnim('idle');
  const label = () => { const n = byId[cur]; hud.textContent = `${n.name.ko} (${n.name.en}) · 이동 가능: ${n.links.map((l) => byId[l].name.ko).join(', ')}`; };
  const goTo = (id) => { if (path || !byId[cur].links.includes(id)) return; path = { a: byId[cur].world.clone(), b: byId[id].world.clone(), id }; T = 0; hero.setAnim('run'); hero.setFacingWorld(path.b.x - path.a.x, path.b.z - path.a.z); };
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return; const r = canvas.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, cam); const h = ray.intersectObjects(picks)[0]; if (h) goTo(h.object.userData.id); });
  window.__goTo = goTo; window.__cur = () => cur;
  hero.tick = (dt) => { if (path) { T += dt / (path.a.distanceTo(path.b) / 3); const t = Math.min(1, T); hero.root.position.lerpVectors(path.a, path.b, t); hero.root.position.y += Math.sin(t * Math.PI) * 0.4; if (t >= 1) { cur = path.id; path = null; hero.setAnim('idle'); label(); } }
    const f = hero.root.position; orbit.target.lerp(new THREE.Vector3(f.x, f.y, f.z), Math.min(1, dt * 3)); placeCam(); for (const c of world.cubes ?? []) c.position.y += Math.sin(performance.now() / 500 + c.userData.t) * 0.0012; };
  orbit.dist = +(q.get('dist') ?? 17); orbit.el = +(q.get('el') ?? 38); label(); placeCam();
}
function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
(mode === 'battle' ? battle() : mode === 'world' ? world() : field()).then(() => {
  let last = performance.now(), frames = 0, acc = 0; const hud = document.getElementById('t');
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; frames++; acc += dt;
    battleRun?.update(dt); for (const a of actors) { a.tick?.(dt); a.update(dt, cam); }
    occ.update(cam, actors.map((a) => a.root.position.clone().setY(a.root.position.y + 0.6)));
    if (FLAT) flatten();
    renderer.render(scene, cam);
    if (acc > 1) { hud.textContent = `샤드 아일즈 · stage 1 sample (${mode}) · ${Math.round(frames / acc)}fps · draw ${renderer.info.render.calls} · tri ${renderer.info.render.triangles}`; frames = 0; acc = 0; }
  });
  window.__ready = true;
});
