import { SUMMONS, summonsOf } from './summons.js';
import * as THREE from 'three';
import { createBattle, mulberry32, autoStep, withGear, grantedSkills, createSummons } from 'diorama-engine';
import { GEAR } from './gear.js';
import { AUTO, saveAuto, openAutoPanel } from './autoui.js';
import { createFxPlayer, FX_SETTINGS, loadFx } from './fx.js';
import { sfx, SFX, setSfx } from './sfx.js';
import { createGpuFx, QUALITY, QUALITY_NAME } from './fxgpu.js';

const L = (o) => (typeof o === 'string' ? o : o?.ko ?? '');
const css = (el, s) => { el.style.cssText = s; return el; };
const div = (s, txt = '') => { const e = css(document.createElement('div'), s); if (txt) e.textContent = txt; return e; };
const btn = (txt, on, s = '') => { const b = css(document.createElement('button'), 'padding:9px 12px;border-radius:2px;border:1px solid #c8a24a;background:#1c1810;color:#f3ead2;font:15px Galmuri11,sans-serif;min-width:64px;' + s); b.textContent = txt; b.onclick = (e) => { e.stopPropagation(); on(); }; return b; };

/**
 * Sets up a battle in the current three scene. ctx: { scene, cam, canvas, sprite(id,opts), groundAt(x,z), actors:[], data, seed? }
 * Returns { battle, ui, done: Promise<result>, dispose() }
 */
export async function startBattle(ctx, { party, foes, seed = (Math.random() * 1e9) | 0, wait = true, state = null, inv = null, equipped = null }) {
  const { data, scene, cam } = ctx;
  const units = [];
  party.forEach((id) => { const c = data.characters[id]; units.push({ id, side: 'ally', name: c.name, stats: withGear(c.stats, equipped?.[id], GEAR), summons: summonsOf(equipped?.[id], GEAR), skills: [...(c.skills ?? []), ...grantedSkills(equipped?.[id], GEAR, c.skills ?? [])], limitSkill: c.limit && { id: 'limit', name: c.limit.name, kind: c.limit.kind, power: c.limit.power, target: c.limit.target, mp: 0 }, sprite: c.sprite, accent: c.accent }); });
  foes.forEach((id, i) => { const e = data.enemies[id]; units.push({ id: `${id}${i}`, side: 'foe', name: e.name, stats: { ...e.stats }, elem: e.elem, skills: e.skills, exp: e.exp, gil: e.gil, sprite: e.sprite ?? 'e_skeleton' }); });
  if (state) for (const u of units) { const st = state[u.id]; if (st && u.side === 'ally' && st.lv > 1) { const k = 1 + 0.12 * (st.lv - 1); for (const key of ['hp', 'mp', 'atk', 'def', 'mag', 'mdef']) if (u.stats[key]) u.stats[key] = Math.round(u.stats[key] * k); } }
  const items = JSON.parse(JSON.stringify(data.items));
  if (inv) for (const [k, n] of Object.entries(inv)) if (items[k]) items[k].count = n;
  const sm = createSummons({ summons: SUMMONS });
  const b = createBattle({ units, skills: data.skills, items, rng: mulberry32(seed), wait, handlers: sm.handlers }); sm.attach(b);
  if (state) for (const u of b.units) { const st = state[u.id]; if (st && u.side === 'ally') { u.hp = Math.max(1, Math.min(u.maxHp, st.hp)); u.mp = Math.min(u.maxMp, st.mp); u.lv = st.lv; } }
  const vis = new Map(); const timers = []; const floaters = []; const root = new THREE.Group(); scene.add(root);
  // ---- actors ----
  const allyZ = [0.3, 2.3, -1.9], foeZ = [1.9, -0.4, -2.3, 0.7];
  let ai = 0, fi = 0;
  for (const u of b.units) {
    const ally = u.side === 'ally', z = ally ? allyZ[ai++] ?? 0 : foeZ[fi++] ?? 0, x = ally ? -2.6 : 2.6;
    const a = await ctx.sprite(u.sprite, { bodyWorldH: ally ? (u.sprite === 'lm_hu2' ? 1.0 : 1.2) : (u.sprite === 'e_skeleton' ? 1.3 : 1.0), facing: ally ? 1 : -1 });
    a.root.position.set(x, ctx.groundAt(x, z), z); a.home = a.root.position.clone(); a.setFacingWorld(ally ? 1 : -1, 0); root.add(a.root); ctx.actors.push(a); vis.set(u.id, a);
  }
  const play = (id, anim, dur, then = 'idle') => { const a = vis.get(id); if (!a || b.byId.get(id).hp <= 0 && anim !== 'death') return; a.setAnim(anim, { restart: true }); a.lock = performance.now() + dur * 1000; a.after = then; };
  const later = (ms, fn) => timers.push({ at: performance.now() + ms, fn });
  const lunge = (id, tgtId) => { const a = vis.get(id), t = vis.get(tgtId); if (!a || !t) return; const dx = t.home.x - a.home.x; a.lunge = { t0: performance.now(), dir: Math.sign(dx) || 1, amt: Math.min(1.6, Math.abs(dx) - 0.8) }; };
  // ---- UI ----
  const ui = css(document.createElement('div'), 'position:fixed;inset:0;pointer-events:none;font:15px/1.4 Galmuri11,sans-serif;color:#f3ead2;z-index:4'); document.body.appendChild(ui);
  const bars = css(document.createElement('div'), 'position:absolute;left:8px;bottom:8px;display:flex;flex-direction:column;gap:5px;pointer-events:none;width:min(56vw,360px);box-sizing:border-box');
  const menu = css(document.createElement('div'), 'position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:6px;pointer-events:auto;align-items:stretch;max-height:60vh;overflow:auto');
  if (innerWidth < 520) { menu.style.maxWidth = `${Math.max(120, innerWidth - 238)}px`; if (!document.getElementById('sh-menu-css')) { const st = document.createElement('style'); st.id = 'sh-menu-css'; st.textContent = '.sh-menu button{white-space:normal!important;font-size:13px!important;line-height:1.2!important;padding:8px 6px!important}'; document.head.appendChild(st); } menu.classList.add('sh-menu'); }
  const banner = css(document.createElement('div'), 'position:absolute;left:0;right:0;top:30%;text-align:center;font-size:30px;font-weight:700;text-shadow:0 2px 6px #000;display:none;pointer-events:auto');
  const fl = css(document.createElement('div'), 'position:absolute;inset:0;overflow:hidden;pointer-events:none');
  const tg = btn('', () => { FX_SETTINGS.quality = QUALITY[(QUALITY.indexOf(FX_SETTINGS.quality) + 1) % 3]; FX_SETTINGS.effects = FX_SETTINGS.shake = FX_SETTINGS.quality !== 'off'; tg.textContent = '효과 ' + QUALITY_NAME[FX_SETTINGS.quality]; try { localStorage.setItem('shard-isles-fxq', FX_SETTINGS.quality); } catch {} }, 'position:absolute;right:8px;top:30px;padding:4px 8px;font-size:12px;pointer-events:auto;opacity:.85');
  tg.textContent = '효과 ' + QUALITY_NAME[FX_SETTINGS.quality];
  const ab = btn('', () => { AUTO.on = !AUTO.on; saveAuto(); ab.textContent = AUTO.on ? '위임 켬' : '위임 끔'; ab.style.borderColor = AUTO.on ? '#ffd77a' : '#c8a24a'; if (!AUTO.on) { shownFor = null; menu.textContent = ''; } }, 'position:absolute;right:8px;top:58px;padding:4px 8px;font-size:12px;pointer-events:auto;opacity:.95');
  const ob = btn('위임 설정', () => openAutoPanel(ui, units.filter((u) => u.side === 'ally'), () => { shownFor = null; }), 'position:absolute;right:8px;top:86px;padding:4px 8px;font-size:12px;pointer-events:auto;opacity:.85');
  ab.textContent = AUTO.on ? '위임 켬' : '위임 끔'; if (AUTO.on) ab.style.borderColor = '#ffd77a'; window.__auto = AUTO;
  const sb = btn('', () => { setSfx(!SFX.on); sb.textContent = SFX.on ? '소리 켬' : '소리 끔'; sfx('click'); }, 'position:absolute;right:8px;top:114px;padding:4px 8px;font-size:12px;pointer-events:auto;opacity:.85'); sb.textContent = SFX.on ? '소리 켬' : '소리 끔'; window.__sfx = SFX;
  let autoAcc = 0;
  ui.append(fl, bars, menu, banner, tg, ab, ob, sb);
  const rowOf = new Map();
  for (const u of b.units.filter((x) => x.side === 'ally')) {
    const mk = (c) => { const o = div('height:6px;background:#00000088;border-radius:2px;overflow:hidden'), i = div(`height:100%;width:100%;background:${c}`); o.appendChild(i); return [o, i]; };
    const r = div('background:#0a0b0fe6;border:1px solid #c8a24a;border-radius:2px;padding:4px 8px;box-sizing:border-box;min-width:0;overflow:hidden;font-size:13px');
    const nm = div('font-weight:700;font-size:12px;white-space:nowrap;color:' + (u.accent ?? '#fff'), u.name.length > 6 ? u.name.slice(0, 6) : u.name); const info = div('font-size:11px;opacity:.9;white-space:nowrap;min-width:0'); const head = div('display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 8px;min-width:0'); head.append(nm, info);
    const [hpO, hpI] = mk('#58c870'), [mpO, mpI] = mk('#58a0e8'), [atO, atI] = mk('#f0c040'), [liO, liI] = mk('#e060d0');
    const stack = div('display:flex;flex-direction:column;gap:2px'); stack.append(hpO, mpO, atO, liO);
    r.append(head, stack); bars.appendChild(r); rowOf.set(u.id, { r, info, hpI, mpI, atI, liI });
  }
  const refresh = () => {
    for (const [id, o] of rowOf) { const u = b.byId.get(id); o.info.textContent = `HP ${u.hp}/${u.maxHp}  MP ${u.mp}/${u.maxMp}${u.limit >= 100 ? '  LIMIT!' : ''}`; o.hpI.style.width = (u.hp / u.maxHp * 100) + '%'; o.mpI.style.width = (u.maxMp ? u.mp / u.maxMp * 100 : 0) + '%'; o.atI.style.width = (u.atb) + '%'; o.atI.style.background = u.ready ? '#fff3a0' : '#f0c040'; o.liI.style.width = u.limit + '%'; o.r.style.opacity = u.alive ? 1 : 0.45; o.r.style.borderColor = b.active?.id === id ? '#ffe070' : '#ffffff33'; }
  };
  let mode = 'root', pendingAct = null, shownFor = null;
  const targetsFor = (t) => (t === 'one' ? b.units.filter((u) => u.side === 'foe' && u.alive) : t === 'ally' ? b.units.filter((u) => u.side === 'ally' && u.alive) : null);
  const chooseTarget = (act, kind) => { // kind: 'one' (foes) | 'ally'
    const list = targetsFor(kind); menu.textContent = '';
    for (const t of list) { const hint = kind === 'one' ? '' : ` (${t.hp}/${t.maxHp})`; menu.appendChild(btn(t.name + hint, () => { b.command({ ...act, target: t.id }); mode = 'root'; })); }
    menu.appendChild(btn('뒤로', () => { mode = 'root'; shownFor = null; }, 'background:#3a2a2a'));
  };
  const cmdRoot = (u) => {
    menu.textContent = '';
    const head = div('background:#0a0b0fe6;border:1px solid #ffd77a;border-radius:2px;padding:4px 10px;text-align:center;font-weight:700', u.name); menu.appendChild(head);
    menu.appendChild(btn('공격', () => { mode = 'target'; chooseTarget({ type: 'attack' }, 'one'); }));
    menu.appendChild(btn('기술', () => { mode = 'skills'; menu.textContent = ''; for (const id of u.skills ?? []) { const s = data.skills[id]; const ok = (s.mp ?? 0) <= u.mp; const bt = btn(`${s.name}  MP${s.mp}`, () => { if (!ok) return; const t = s.target; if (t === 'one' || t === 'ally') { mode = 'target'; chooseTarget({ type: 'skill', skill: id }, t); } else { b.command({ type: 'skill', skill: id }); mode = 'root'; } }, ok ? '' : 'opacity:.4'); menu.appendChild(bt); } menu.appendChild(btn('뒤로', () => { mode = 'root'; shownFor = null; }, 'background:#3a2a2a')); }));
    if ((u.summons ?? []).length) menu.appendChild(btn('소환', () => { mode = 'summons'; menu.textContent = ''; for (const id of u.summons) { const s = SUMMONS[id]; const why = sm.why(u, id); const left = sm.usesLeft(id); const bt = btn(`${s.name}  MP${s.mp}  (${left}회)`, () => { if (why) return; b.command({ type: 'summon', summon: id }); mode = 'root'; }, why ? 'opacity:.4' : 'background:#4a3a1a;border-color:#ffd77a'); menu.appendChild(bt); } menu.appendChild(btn('뒤로', () => { mode = 'root'; shownFor = null; }, 'background:#3a2a2a')); }));
    menu.appendChild(btn('아이템', () => { mode = 'items'; menu.textContent = ''; for (const [id, it] of Object.entries(items)) { if ((it.count ?? 1) <= 0 || it.key) continue; menu.appendChild(btn(`${it.name} x${it.count}`, () => { mode = 'target'; chooseTarget({ type: 'item', item: id }, 'ally'); })); } menu.appendChild(btn('뒤로', () => { mode = 'root'; shownFor = null; }, 'background:#3a2a2a')); }));
    menu.appendChild(btn('방어', () => { b.command({ type: 'defend' }); }));
    if (u.limit >= 100) menu.appendChild(btn(`한계돌파: ${u.limitSkill?.name ?? ''}`, () => b.command({ type: 'limit' }), 'background:#6a2a6a;border-color:#ffb0f0'));
    menu.appendChild(btn('도망', () => { b.command({ type: 'flee' }); }, 'background:#3a2a2a'));
  };
  const fxp = createFxPlayer(root); window.__fxp = fxp; window.__fxset = FX_SETTINGS;
  for (const n of ['hit-spark', 'crit-hit', 'sword-slash', 'spin-slash', 'bullet-impact', 'lightning-strike', 'fireball', 'small-explosion', 'dark-explosion', 'feather-burst', 'mana-burst']) loadFx(n);
  const gpu = createGpuFx(root, () => FX_SETTINGS.quality); window.__gpu = gpu;
  const lastAct = {}; let shake = 0; const skOff = new THREE.Vector3();
  const at = (id, dy = 0.7) => { const a = vis.get(id); return a ? a.root.position.clone().setY(a.root.position.y + dy) : new THREE.Vector3(); };
  const faceFlip = (id) => (b.byId.get(id)?.side === 'foe');
  // which effect plays on each target for an action
  function hitFx(src, tgt, crit) {
    const act = lastAct[src] ?? {}, p = at(tgt), sk = act.skill, foe = b.byId.get(src)?.side === 'foe';
    if (act.type === 'limit') {
      if (src === 'apprentice') { gpu.burst('slash', p, { k: 1.4 }); fxp.play('spin-slash', at(tgt, 0), { k: 1.1 }); fxp.play('crit-hit', p); shake = 0.5; }
      else if (src === 'gunner') { gpu.burst('crit', p, { k: 1.8 }); fxp.play('crit-hit', p, { k: 1.8 }); fxp.play('bullet-impact', p, { k: 1.4 }); shake = 0.6; }
      else { gpu.burst('void', at(tgt, 0.4), { k: 1.3 }); fxp.play('dark-explosion', at(tgt, 0), { k: 0.5 }); shake = 0.7; }
    } else if (sk === 'spark') { gpu.burst('spark', p, { k: 1.2, delay: 450 }); fxp.play('lightning-strike', at(tgt, 0)); fxp.play('hit-spark', p, { k: 1.4, delay: 450 }); shake = 0.25; }
    else if (sk === 'ember') { gpu.burst('fire', at(tgt, 0.3), { k: 1.2 }); fxp.play('small-explosion', at(tgt, 0), { k: 0.7 }); }
    else if (sk === 'stitch_slash') { fxp.play('sword-slash', p, { k: 1.1 }); fxp.play('hit-spark', p, { delay: 120 }); }
    else if (sk === 'aimed_shot' || sk === 'volley') { fxp.play('bullet-impact', p, { k: 1 }); fxp.play('hit-spark', p, { k: 0.9, delay: 60 }); }
    else if (foe) { fxp.play('hit-spark', p, { k: 1.1 }); }
    else { fxp.play(src === 'gunner' ? 'bullet-impact' : 'sword-slash', p, { k: 0.9 }); fxp.play('hit-spark', p, { delay: 80 }); }
    if (crit) { gpu.burst('crit', p); fxp.play('crit-hit', p, { k: 0.9 }); shake = Math.max(shake, 0.35); }
  }
  // ---- hit sparks (own implementation; effect ideas from pixelfx/elements demos) ----
  const sparks = [];
  const burst = (id, color, n = 16, crit = false) => { const a = vis.get(id); if (!a || !FX_SETTINGS.effects) return; const pos = new Float32Array(n * 3), vel = []; const g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { pos.set([a.root.position.x, a.root.position.y + 0.6, a.root.position.z], i * 3); const th = Math.random() * Math.PI * 2, sp = (crit ? 3.2 : 2.2) * (0.5 + Math.random()); vel.push([Math.cos(th) * sp, 1.2 + Math.random() * 2.2, Math.sin(th) * sp]); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.PointsMaterial({ color, size: crit ? 0.2 : 0.14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const pts = new THREE.Points(g, m); pts.frustumCulled = false; root.add(pts); sparks.push({ pts, vel, t: 0 }); };
  const tickSparks = (dt) => { for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; const p = s.pts.geometry.attributes.position; for (let j = 0; j < s.vel.length; j++) { s.vel[j][1] -= 9 * dt; p.setXYZ(j, p.getX(j) + s.vel[j][0] * dt, p.getY(j) + s.vel[j][1] * dt, p.getZ(j) + s.vel[j][2] * dt); } p.needsUpdate = true; s.pts.material.opacity = Math.max(0, 1 - s.t / 0.7); if (s.t > 0.7) { root.remove(s.pts); s.pts.geometry.dispose(); s.pts.material.dispose(); sparks.splice(i, 1); } } };
  // ---- float text ----
  const float = (id, text, color) => { const a = vis.get(id); if (!a) return; floaters.push({ id, el: fl.appendChild(div(`position:absolute;font-weight:800;font-size:22px;color:${color};text-shadow:0 2px 4px #000;white-space:nowrap`, text)), t0: performance.now() }); };
  let resolveDone; const done = new Promise((r) => { resolveDone = r; });
  b.on((e) => {
    if (e.t === 'act') { const a = b.byId.get(e.src); const tgt = e.action.target; if (e.action.type === 'attack' || e.action.type === 'skill' || e.action.type === 'limit') { lunge(e.src, tgt ?? [...vis.keys()].find((k) => b.byId.get(k).side !== a.side)); play(e.src, 'attack', 0.55); } }
    if (e.t === 'act') lastAct[e.src] = e.action;
    if (e.t === 'summon') { float(e.src, `소환! ${e.name}`, '#ffd77a'); sfx('magic'); for (const k of vis.keys()) if (b.byId.get(k).side === 'foe') later(250, () => { gpu.burst('fire', at(k, 0.4)); }); }
    if (e.t === 'heal' && e.src) later(150, () => { gpu.burst('holy', at(e.tgt, 0.3)); fxp.play('feather-burst', at(e.tgt, 0.5), { k: 0.8 }); });
    if (e.t === 'status' && e.on) later(150, () => fxp.play('mana-burst', at(e.tgt, 0.5), { k: 0.8 }));
    if (e.t === 'dmg' && e.src) later(200, () => hitFx(e.src, e.tgt, e.crit));
    if (e.t === 'dmg') later(210, () => sfx(e.crit ? 'crit' : (lastAct[e.src]?.type === 'skill' || lastAct[e.src]?.type === 'limit') ? 'magic' : 'hit'));
    if (e.t === 'heal') later(150, () => sfx('heal'));
    if (e.t === 'ko') later(260, () => sfx('ko'));
    if (e.t === 'dmg') later(220, () => { burst(e.tgt, e.crit ? 0xffd24a : (b.byId.get(e.tgt).side === 'ally' ? 0xff6a5a : 0xffe9b0), e.crit ? 26 : 14, !!e.crit); float(e.tgt, (e.crit ? '! ' : '') + e.amount, e.crit ? '#ffd24a' : '#ffffff'); if (b.byId.get(e.tgt).hp > 0) play(e.tgt, 'hit', 0.3); });
    if (e.t === 'heal') later(150, () => float(e.tgt, '+' + e.amount, '#7dff9b'));
    if (e.t === 'miss') later(100, () => float(e.src, e.reason === 'flee' ? '도망 실패' : '실패', '#aaa'));
    if (e.t === 'status') later(150, () => float(e.tgt, (e.on ? '' : '해제:') + ({ slow: '둔화', haste: '가속', poison: '독' }[e.status] ?? e.status), '#c0a0ff'));
    if (e.t === 'ko') later(260, () => { const a = vis.get(e.tgt); if (a) { a.setAnim('death', { restart: true }); a.lock = Infinity; a.after = 'death'; } });
    if (e.t === 'limit') later(0, () => { const a = vis.get(e.src); if (a) float(e.src, 'LIMIT BREAK', '#ff9af0'); });
    if (e.t === 'end') later(900, () => finish(e.result));
  });
  function finish(result) {
    sfx(result === 'victory' ? 'win' : result === 'defeat' ? 'lose' : 'click');
    menu.textContent = ''; banner.style.display = 'block';
    const r = b.rewards();
    banner.textContent = result === 'victory' ? `승리!  EXP ${r.exp}  골드 ${r.gil}` : result === 'fled' ? '도망쳤다' : '전멸...';
    const sub = div('font-size:16px;font-weight:400;margin-top:8px;opacity:.8', '탭하여 계속'); banner.appendChild(sub);
    const doneFn = () => { banner.onclick = null; ctx.canvas.removeEventListener('pointerup', doneFn); document.removeEventListener('pointerup', doneFn); resolveDone({ result, rewards: r, party: b.units.filter((u) => u.side === 'ally').map((u) => ({ id: u.id, hp: u.hp, mp: u.mp })) }); }; banner.onclick = doneFn; setTimeout(() => document.addEventListener('pointerup', doneFn), 400);
  }
  // ---- per-frame ----
  const v = new THREE.Vector3();
  function update(dt) {
    if (AUTO.on && !b.over) { autoAcc += dt; if (autoAcc > 0.45) { autoAcc = 0; autoStep(b, AUTO.policy, { skills: data.skills, items }); } }
    tickSparks(dt); fxp.update(dt); gpu.update(dt, ctx.canvas.clientHeight || 540);
    cam.position.sub(skOff); if (FX_SETTINGS.shake && shake > 0) { skOff.set((Math.random() - 0.5) * shake * 0.5, (Math.random() - 0.5) * shake * 0.35, 0); shake = Math.max(0, shake - dt * 2.2); } else { skOff.set(0, 0, 0); shake = 0; } cam.position.add(skOff);
    const now = performance.now(); b.tick(dt);
    for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i].at) { const t = timers.splice(i, 1)[0]; t.fn(); }
    for (const [id, a] of vis) {
      if (a.lock && now >= a.lock && a.lock !== Infinity) { a.setAnim(a.after ?? 'idle', { restart: true }); a.lock = 0; }
      if (a.lunge) { const k = (now - a.lunge.t0) / 520; if (k >= 1) { a.lunge = null; a.root.position.x = a.home.x; } else a.root.position.x = a.home.x + a.lunge.dir * a.lunge.amt * Math.sin(Math.min(1, k) * Math.PI); }
    }
    const act = b.over ? null : b.active;
    if (act && AUTO.on && !AUTO.policy.overrides[act.id]?.manual) { if (menu.firstChild) menu.textContent = ''; shownFor = null; } else if (act && (mode === 'root') && shownFor !== act.id) { cmdRoot(act); shownFor = act.id; }
    if (!act && !b.over) { if (mode !== 'root') mode = 'root'; if (shownFor) { menu.textContent = ''; shownFor = null; } }
    if (act && !(AUTO.on && !AUTO.policy.overrides[act.id]?.manual) && mode === 'root' && shownFor === act.id && !menu.firstChild) { cmdRoot(act); }
    refresh();
    const cv = ctx.canvas.getBoundingClientRect();
    for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i], k = (now - f.t0) / 1100; if (k >= 1) { f.el.remove(); floaters.splice(i, 1); continue; } const a = vis.get(f.id); v.copy(a.root.position); v.y += 1.2 + k * 0.5; v.project(cam); f.el.style.left = ((v.x + 1) / 2 * cv.width) + 'px'; f.el.style.top = ((1 - v.y) / 2 * cv.height) + 'px'; f.el.style.transform = 'translate(-50%,-50%)'; f.el.style.opacity = 1 - Math.max(0, k - 0.6) * 2.5; }
  }
  const api = { items, battle: b, ui, done, update, vis, dispose() { cam.position.sub(skOff); fxp.dispose(); gpu.dispose(); ui.remove(); for (const a of vis.values()) { scene.remove(a.root); a.dispose(); const i = ctx.actors.indexOf(a); if (i >= 0) ctx.actors.splice(i, 1); } scene.remove(root); } };
  return api;
}
