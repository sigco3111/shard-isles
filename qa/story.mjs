// Shard Isles full-story runner — drives the main quest chain ch1..ch30 + epilogue.
// Movement is hook-assisted (direct map load + hero teleport); quests, battles,
// dialogues, flags and rewards all run through the real game code paths.
import pw from '/tmp/node_modules/playwright/index.mjs'; const { chromium } = pw;
import fs from 'fs';

const VW = 390, VH = 844;
const DATA = '/home/sandbox/dio/shard-isles/data';
const RESULTS = '/tmp/touchbot/results';
const PROG = `${RESULTS}/story-progress.json`;
const out = (msg) => { const line = JSON.stringify({ t: new Date().toISOString(), ...msg }); fs.appendFileSync(`${RESULTS}/story.jsonl`, line + '\n'); console.log(msg.kind ?? 'log', (msg.text ?? '').slice(0, 160)); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// ---- static data indexes ----
const mapIds = fs.readdirSync(`${DATA}/maps`).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
const MAPS = Object.fromEntries(mapIds.map(id => [id, J(`${DATA}/maps/${id}.json`)]));
const QUESTS = Object.fromEntries(fs.readdirSync(`${DATA}/story/quests`).filter(f => f.endsWith('.json')).map(f => { const q = J(`${DATA}/story/quests/${f}`); return [q.id, q]; }));
const CUTS = Object.fromEntries(fs.readdirSync(`${DATA}/cutscenes`).filter(f => f.endsWith('.json')).map(f => { const c = J(`${DATA}/cutscenes/${f}`); return [c.id, c]; }));
const QMAP = { ch1: 'refuge', ch2: 'mine', ch3: 'fort', ch4: 'seal', ch5: 'atelier', ch6: 'gap', ch7: 'routes', ch8: 'glassbloom', ch9: 'sunken', ch10: 'spire', ch11: 'refuge', ch12: 'loomdeep', ch13: 'star_reef', ch14: 'atlas_gate', ch15: 'drowned_spire', ch16: 'glass_abyss', ch17: 'thread_pillar', ch18: 'dawn_loom', ch19: 'starfell_cliff', ch20: 'tangle_reeds', ch21: 'hush_bazaar', ch22: 'warp_wastes', ch23: 'cloth_canyon', ch24: 'tangle_heart', ch25: 'fray_shore', ch26: 'mirror_quay', ch27: 'fray_marsh', ch28: 'twin_atelier', ch29: 'seam_arcade', ch30: 'double_seam' };
const QMAPQ = { ep_harbor_supplies: 'harbor', ep_fort_inspection: 'fort', ep_mine_leftovers: 'mine' };

// flag -> {map, anchor} of the enter-event whose cutscene grants it via start_battle winFlag, or {map, prop}
// composite flags derived in host code (main.js setFlag) rather than any single event
const COMPOSITE = { spire_trials_done: ['spire_trial_1_won', 'spire_trial_2_won', 'spire_trial_3_won'] };
const flagSrc = {};
for (const [mid, m] of Object.entries(MAPS)) {
  for (const ev of m.events ?? []) {
    const src = { map: mid, ev: ev.id, anchor: ev.anchor ?? ev.trigger?.anchor ?? null, trig: ev.trigger?.type, flag: ev.trigger?.flag ?? null, target: ev.trigger?.target ?? null, req: ev.trigger?.requires_flags ?? [] };
    for (const f of ev.setFlags ?? []) flagSrc[f] = flagSrc[f] ?? src;
    const cs = CUTS[ev.script]; if (!cs) continue;
    for (const st of cs.steps ?? []) {
      if (st.type === 'emit' && ['start_battle', 'start_boss'].includes(st.name) && st.data?.winFlag) flagSrc[st.data.winFlag] = flagSrc[st.data.winFlag] ?? src;
      for (const f of st.data?.setFlags ?? []) flagSrc[f] = flagSrc[f] ?? src;
      if (st.type === 'set' && st.flag) flagSrc[st.flag] = flagSrc[st.flag] ?? src;
    }
  }
  for (const pr of m.props ?? []) if (pr.flag) flagSrc[pr.flag] = flagSrc[pr.flag] ?? { map: mid, prop: pr.id, pos: pr.pos };
}
// fetch item -> [{map,pos}]
const itemSrc = {};
for (const [mid, m] of Object.entries(MAPS)) for (const pr of m.props ?? []) {
  const item = pr.loot?.item ?? pr.item ?? (pr.type === 'thread' ? pr.id : null);
  if (item) (itemSrc[item] = itemSrc[item] ?? []).push({ map: mid, pos: pr.pos, flag: pr.flag ?? null });
}

// npc id -> {map,pos}
const npcSrc = {};
for (const [mid, m] of Object.entries(MAPS)) for (const n of m.npcs ?? []) npcSrc[n.id] = npcSrc[n.id] ?? { map: mid, pos: n.pos };

const c2w = (cx, cz) => [(cx - 24) * 0.25, (cz - 16) * 0.25];

// ---- browser helpers ----
let p, b;
async function launch(url, saveSeed) {
  b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true, locale: 'ko-KR' });
  if (saveSeed) await ctx.addInitScript((s) => { if (!localStorage.getItem('shard-isles-save-v1')) localStorage.setItem('shard-isles-save-v1', JSON.stringify(s)); }, saveSeed);
  p = await ctx.newPage();
  p.on('pageerror', x => out({ kind: 'pageerror', text: x.message }));
  await p.goto(url, { waitUntil: 'load' });
}
async function nav(map, spawn) {
  await p.evaluate(() => window.__save?.()).catch(() => {});
  const u = `http://localhost:4173/?map=${map}${spawn ? `&spawn=${spawn}` : ''}&wait=0`;
  await p.goto(u, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await sleep(800);
  // wait for any map-entry cutscene to actually start, then ride it out (settle alone can win the race and return early)
  for (let i = 0; i < 12 && !(await p.evaluate(() => !!__dbg()?.cs || !!window.__dialogue?.open || !!window.__battleRun).catch(() => false)); i++) await sleep(400);
  await settle(40);
  out({ kind: 'nav', text: `map=${map}` });
}
async function tp(cx, cz, ms = 900) {
  for (let i = 0; i < 10; i++) {
    const cur = await p.evaluate(() => __dbg().cell);
    if (Math.abs(cur[0] - cx) <= 0.6 && Math.abs(cur[1] - cz) <= 0.6) break;
    const dx = (cx - cur[0]) * 0.25, dz = (cz - cur[1]) * 0.25;
    await p.evaluate(([dx, dz]) => { __hero.root.position.x += dx; __hero.root.position.z += dz; }, [dx, dz]);
    await sleep(250);
  }
  await sleep(ms);
}
async function tpZone(map, zoneId, ms = 1200) { const z = MAPS[map].zones.find(z => z.id === zoneId); if (!z) throw new Error('no zone ' + zoneId); await tp((z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2, ms); }
async function pumpDialogue(max = 80) {
  let closed = 0;
  for (let i = 0; i < max; i++) {
    const endOv = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '닫기' && (x.parentElement?.style?.zIndex === '30' || getComputedStyle(x.parentElement).zIndex === '30')); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }).catch(() => null);
    if (endOv) { out({ kind: 'note', text: '엔딩 오버레이 닫기' }); await p.touchscreen.tap(endOv[0], endOv[1]); await sleep(600); }
    const open = await p.evaluate(() => window.__dialogue?.open ?? false).catch(() => false);
    if (!open) { if (++closed >= 2) return true; await sleep(400); continue; }
    closed = 0;
    const t = await p.evaluate(() => {
      const box = window.__dialogue.box;
      const el = box.querySelector('button') ?? box;
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }).catch(() => null);
    if (t) await p.touchscreen.tap(t[0], t[1]);
    await sleep(650);
  }
  return false;
}
async function pumpBattle(maxSec = 900) {
  const t0 = Date.now(); let lastBanner = 0;
  let result = null;
  while (Date.now() - t0 < maxSec * 1000) {
    if (await p.evaluate(() => window.__dialogue?.open ?? false).catch(() => false)) await pumpDialogue(8);
    const inB = await p.evaluate(() => !!window.__battleRun);
    if (!inB) return result ?? 'win';
    const auto = await p.evaluate(() => window.__auto?.on);
    if (auto === false) { const t = await tapBtn(['위임 끔']); }
    const banner = await p.evaluate(() => {
      const els = [...document.querySelectorAll('div')].filter(e => /승리!|전멸/.test(e.textContent) && e.textContent.length < 60);
      const el = els.find(e => ![...e.querySelectorAll('div')].some(c => /승리!|전멸/.test(c.textContent)));
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { text: el.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    if (banner) {
      result = banner.text.includes('전멸') ? 'wipe' : 'win';
      out({ kind: 'battle', text: banner.text.trim().slice(0, 40) });
      if (banner.text.includes('전멸')) { const d = await p.evaluate(() => ({ party: JSON.stringify(window.__game?.party), gear: JSON.stringify(window.__game?.gear?.equipped), lv: window.__game?.lv, foes: (window.__battleRun?.units ?? window.__battleRun?.b?.units ?? []).map?.(u => u.id + ':' + u.hp + '/' + u.maxHp + ' a' + u.stats?.atk + ' d' + u.stats?.def).join(' ') })).catch(e => ({ err: e.message })); out({ kind: 'wipe-diag', text: JSON.stringify(d).slice(0, 900) }); }
      for (let i = 0; i < 12; i++) {
        await p.touchscreen.tap(banner.x, banner.y); await sleep(900);
        if (!(await p.evaluate(() => !!window.__battleRun).catch(() => false))) break;
      }
    }
    if (banner) lastBanner = Date.now();
    if (lastBanner && Date.now() - lastBanner > 30000) {
      const dg = await p.evaluate(() => ({ br: !!window.__battleRun, over: window.__battleRun?.battle?.over ?? window.__battleRun?.b?.over, btns: [...document.querySelectorAll('button')].filter(e => e.offsetParent !== null).map(e => e.textContent.trim().slice(0, 12)).slice(0, 8).join('|'), txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) })).catch(e => ({ err: e.message }));
      out({ kind: 'warn', text: 'pumpBattle 배너 후 30초 정체 diag=' + JSON.stringify(dg) });
      return result ?? 'win';
    }
    beat();
    await sleep(600);
  }
  out({ kind: 'warn', text: 'pumpBattle 타임아웃' });
  return 'timeout';
}
async function settle(max = 30) {
  let quiet = 0;
  for (let i = 0; i < max; i++) {
    const st = await p.evaluate(() => ({ cs: !!__dbg()?.cs, dlg: !!window.__dialogue?.open, b: !!window.__battleRun })).catch(() => null);
    if (!st) { await sleep(800); continue; }
    if (st.b) await pumpBattle();
    else if (st.dlg) await pumpDialogue(15);
    else if (st.cs) await sleep(1000);
    else { if (++quiet >= 2) return true; await sleep(400); }
  }
  return false;
}
async function tapBtn(texts) {
  const box = await p.evaluate((texts) => { const el = [...document.querySelectorAll('button')].filter(e => e.offsetParent !== null).find(e => texts.some(t => e.textContent.includes(t))); if (!el) return null; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, texts);
  if (box) await p.touchscreen.tap(box[0], box[1]);
  return !!box;
}
const qs = (qid) => p.evaluate((q) => window.__qs()[q] ?? null, qid);
const flags = () => p.evaluate(() => window.__flags());
const curMap = () => p.evaluate(() => new URLSearchParams(location.search).get('map')); // null on the bare launch URL -> forces a real nav
let lastBeat = Date.now();
const beat = () => { lastBeat = Date.now(); };
setInterval(async () => {
  if (Date.now() - lastBeat < 15000) return;
  try {
    const st = await p.evaluate(() => ({ b: !!window.__battleRun, auto: window.__auto?.on, dlg: window.__dialogue?.open, cs: !!__dbg()?.cs, ov: [...document.querySelectorAll('body>div')].some(e => e.style.zIndex === '30'), dt: window.__dialogue?.open ? (window.__dialogue.box?.textContent ?? '').slice(0, 50) : null, pos: [__hero.root.position.x.toFixed(1), __hero.root.position.z.toFixed(1)], exp: window.__game?.exp, lv: window.__game?.lv }));
    out({ kind: 'beat', text: JSON.stringify(st) });
  } catch (e) { out({ kind: 'beat', text: 'eval-fail ' + e.message.slice(0, 60) }); }
  lastBeat = Date.now();
}, 8000);

async function ensureFlag(flag, depth = 0) {
  if (depth > 6) { out({ kind: 'FAIL', check: 'flag', text: `플래그 ${flag} 재귀 한도` }); return false; }
  if (await p.evaluate((f) => !!window.__flags()[f], flag)) return true;
  const src = flagSrc[flag];
  if (!src) {
    const comp = COMPOSITE[flag];
    if (!comp) { out({ kind: 'FAIL', check: 'flag', text: `플래그 ${flag} 소스 없음` }); return false; }
    for (const cf of comp) if (!(await ensureFlag(cf, depth + 1))) return false;
    await sleep(1200); await settle(15);
    const cok = await p.evaluate((f) => !!window.__flags()[f], flag);
    out({ kind: cok ? 'flag' : 'FAIL', check: 'flag', text: `플래그 ${flag} ${cok ? '설정됨' : '최종 미설정'} (composite ${comp.join('+')})` });
    return cok;
  }
  for (const rf of src.req ?? []) if (!(await ensureFlag(rf, depth + 1))) return false;
  if (src.map !== (await curMap())) await nav(src.map);
  if (src.trig === 'talk' && src.target) { await p.evaluate((t) => window.__talk(t), src.target); await sleep(700); await pumpDialogue(); }
  else if (src.trig === 'flag' && src.flag) { await ensureFlag(src.flag, depth + 1); for (let i = 0; i < 10 && !(await p.evaluate(() => !!__dbg()?.cs || !!window.__dialogue?.open || !!window.__battleRun).catch(() => false)); i++) await sleep(400); await settle(50); const r = await pumpBattle(60); await settle(20); }
  else if (src.anchor) {
    const dbg0 = await p.evaluate(() => ({ cell: __dbg().cell, cs: __dbg().cs, csId: __dbg().csId, dlg: __dbg().dlg, ready: !!window.__ready })).catch((e) => ({ err: e.message.slice(0, 60) }));
    out({ kind: 'warn', text: `ensureFlag ${flag} 앵커 시도 depth=${depth} ${JSON.stringify(dbg0)} req=${JSON.stringify(src.req)}` });
    await tp(src.anchor[0] - 4, src.anchor[1], 600); await sleep(500); // 'enter' 트리거 재무장: 앵커 밖에서 다시 진입
    await tp(src.anchor[0], src.anchor[1], 600);
    // give eventTick a window to start the cutscene, then ride it to full quiescence
    for (let i = 0; i < 10 && !(await p.evaluate(() => !!__dbg()?.cs || !!window.__dialogue?.open || !!window.__battleRun).catch(() => false)); i++) await sleep(400);
    await settle(50);
    const r = await pumpBattle(15);
    await settle(20);
    if (r === 'wipe') { out({ kind: 'wipe', check: 'flag', text: `플래그 ${flag} 전투 전멸 (ev ${src.ev})` }); return false; }
  }
  else if (src.pos) { await tp(src.pos[0], src.pos[1], 1200); }
  await sleep(1500);
  let ok = await p.evaluate((f) => !!window.__flags()[f], flag);
  if (!ok && depth < 3) { await pumpDialogue(); await sleep(800); ok = await ensureFlag(flag, depth + 1); }
  if (ok) out({ kind: 'flag', check: 'flag', text: `플래그 ${flag} 설정됨 (ev ${src.ev ?? src.prop})` });
  else out({ kind: 'FAIL', check: 'flag', text: `플래그 ${flag} 최종 미설정 (ev ${src.ev ?? src.prop})` });
  return ok;
}

async function runQuest(qid) {
  const q = QUESTS[qid]; if (!q) throw new Error('no quest ' + qid);
  const st0 = await qs(qid);
  if (st0?.state === 'claimed') { out({ kind: 'skip', text: `${qid} 이미 claimed` }); return true; }
  const map = QMAP[q.chapter] ?? QMAPQ[qid];
  if (map && map !== (await curMap())) await nav(map);
  // accept
  await settle(10);
  await gotoNpc(q);
  await p.evaluate((g) => window.__giver(g), q.giver); await sleep(600); await settle(15);
  let st = await qs(qid);
  if (st?.state === 'none') { await gotoNpc(q); await p.evaluate((g) => window.__giver(g), q.giver); await sleep(600); await settle(15); st = await qs(qid); }
  if (!st || st.state === 'none') { out({ kind: 'FAIL', check: qid, text: `${qid} 수락 실패 (giver ${q.giver})` }); return false; }
  out({ kind: 'quest', text: `${qid} 수락 (${q.title.ko})` });
  // steps
  for (let i = 0; i < q.steps.length; i++) {
    const s = q.steps[i];
    for (let guard = 0; guard < 40; guard++) {
      beat();
  await settle(10);
      st = await qs(qid);
      const invN = s.type === 'fetch' ? await p.evaluate((t) => window.__game.inv[t] ?? 0, s.target) : 0;
      const prog = Math.max(st?.prog?.[i] ?? 0, invN);
      if (prog >= (s.need ?? 1)) break;
      if (s.type === 'kill') {
        const m = map ?? (await curMap());
        const zone = (MAPS[m].zones ?? []).find(z => z.type === 'combat' && (MAPS[m].encounters?.[z.encounterGroup]?.groups ?? []).some(g => g.some(f => f.startsWith(s.target))));
        if (zone && guard % 2 === 0) await tpZone(m, zone.id, 500);
        await settle(8);
        if (await p.evaluate(() => !!window.__battleRun)) { await pumpBattle(); }
        else await p.evaluate((t) => { if (!window.__battleRun && !__dbg()?.cs && !window.__dialogue?.open) __encounter({ foes: [t, t, t] }); return true; }, s.target);
        const r = await pumpBattle();
        if (r === 'wipe') { out({ kind: 'wipe', check: qid, text: `${qid} kill ${s.target} 전멸 (prog ${prog}/${s.need})` }); return false; }
      } else if (s.type === 'fetch') {
        const have = await p.evaluate((t) => window.__game.inv[t] ?? 0, s.target);
        if (true) {
          const flN = await flags();
          const spots = (itemSrc[s.target] ?? []).filter(x => !x.flag || !flN[x.flag]);
          let got = spots.length > 0 || have >= (s.need ?? 1);
          if (have >= (s.need ?? 1)) { out({ kind: 'note', text: `${qid} fetch ${s.target}: 이미 ${have}개 보유 (수집 생략)` }); await p.evaluate((q2) => {}, qid); }
          for (const sp of spots) {
            const before = await p.evaluate((t) => window.__game.inv[t] ?? 0, s.target);
            if (sp.map !== (await curMap())) await nav(sp.map);
            await tp(sp.pos[0], sp.pos[1], 1000); await sleep(500);
            if ((await p.evaluate((t) => window.__game.inv[t] ?? 0, s.target)) > before) break;
          }
          if (!got) { out({ kind: 'FAIL', check: qid, text: `${qid} fetch ${s.target} 소스 없음` }); return false; }
        } else await p.evaluate((q2) => { /* progress via claim-time deduction */ }, qid);
        // fetch progress is noted on pickup (qNote fetch); if we already hold items from before, re-check prog by picking one more
        if (Math.max(st?.prog?.[i] ?? 0, await p.evaluate((t) => window.__game.inv[t] ?? 0, s.target)) >= (s.need ?? 1)) break;
        if (guard > 8) {
          const diag = await p.evaluate((t) => ({ inv: window.__game.inv[t], cell: __dbg().cell, dlg: !!window.__dialogue?.open, cs: !!__dbg()?.cs, b: !!window.__battleRun, qs: __qs() && JSON.stringify(Object.fromEntries(Object.entries(__qs()).filter(([k, v]) => v.state === 'active').map(([k, v]) => [k, v.prog]))) }), s.target).catch((e) => ({ err: e.message.slice(0, 50) }));
          out({ kind: 'FAIL', check: qid, text: `${qid} fetch ${s.target} 진행 정체 (${prog}/${s.need}) diag=${JSON.stringify(diag)}` }); return false;
        }
      } else if (s.type === 'reach') {
        const m = map ?? (await curMap());
        const z = MAPS[m].zones.find(z => z.id === s.target);
        if (!z) { out({ kind: 'FAIL', check: qid, text: `${qid} reach 존 없음: ${s.target} @ ${m}` }); return false; }
        await tpZone(m, z.id, 1300);
      } else if (s.type === 'talk') {
        await p.evaluate((t) => window.__talk(t), s.target); await sleep(600); await pumpDialogue();
      }
      await sleep(400);
    }
    st = await qs(qid);
    const invF = s.type === 'fetch' ? await p.evaluate((t) => window.__game.inv[t] ?? 0, s.target) : 0;
    if (Math.max(st?.prog?.[i] ?? 0, invF) < (s.need ?? 1)) { out({ kind: 'FAIL', check: qid, text: `${qid} step${i} ${s.type}:${s.target} 미달 (${st?.prog?.[i] ?? 0}/${s.need})` }); return false; }
    out({ kind: 'step', text: `${qid} step${i} ${s.type}:${s.target} 완료` });
  }
  if (q.ready_when_flag) { if (!(await ensureFlag(q.ready_when_flag))) { out({ kind: 'FAIL', check: qid, text: `${qid} ready 플래그 ${q.ready_when_flag} 실패` }); return false; } await sleep(1000); }
  // claim
  st = await qs(qid);
  if (st?.state === 'claimed') { out({ kind: 'PASS', check: qid, text: `${qid} claim 완료 (${q.title.ko}) — step 대화 중 자동 claim` }); return true; }
  if (st?.state !== 'ready') { await p.evaluate(() => window.__qs && Object.values(window.__qs())); await sleep(1500); st = await qs(qid); }
  if (st?.state === 'claimed') { out({ kind: 'PASS', check: qid, text: `${qid} claim 완료 (${q.title.ko}) — step 대화 중 자동 claim` }); return true; }
  if (st?.state !== 'ready') { out({ kind: 'FAIL', check: qid, text: `${qid} ready 아님 (${st?.state}) — claim 불가` }); return false; }
  await settle(10);
  await gotoNpc(q);
  await p.evaluate((g) => window.__giver(g), q.giver); await sleep(600); await settle(15);
  if ((await qs(qid))?.state === 'ready') { await gotoNpc(q); await p.evaluate((g) => window.__giver(g), q.giver); await sleep(600); await settle(15); }
  st = await qs(qid);
  const ok = st?.state === 'claimed';
  out({ kind: ok ? 'PASS' : 'FAIL', check: qid, text: `${qid} claim ${ok ? '완료' : '실패'} (${q.title.ko})` });
  return ok;
}

async function gotoNpc(q) {
  // givers are reachable on the quest's chapter map (game auto-places missing giver NPCs on the entry road)
  const dest = QMAP[q.chapter] ?? QMAPQ[q.id] ?? npcSrc[q.giver]?.map;
  if (!dest) return false;
  if ((await curMap()) !== dest) await nav(dest);
  await settle(8);
  const st = (MAPS[dest]?.npcs ?? []).find(n => n.id === q.giver);
  if (st) { await tp(st.pos[0] + 1, st.pos[1], 900); await settle(6); }
  return true;
}

// ---- player-like shopping: buy affordable unlocked gear, equip best per slot (the real game gives gear only via shops) ----
const GEARSRC = fs.readFileSync('/home/sandbox/dio/shard-isles/src/game/gear.js', 'utf8');
const GEAR_T = eval('(' + GEARSRC.match(/export const GEAR = (\{[\s\S]*?\n\});/)[1] + ')');
const SHOP_UNLOCK_T = eval('(' + GEARSRC.match(/export const SHOP_UNLOCK = (\{[\s\S]*?\});/)[1] + ')');
async function shopAndEquip() {
  const r = await p.evaluate(([G, U]) => {
    const g = window.__game, fl = window.__flags();
    const log = [];
    const score = (id, who) => { const b = G[id].bonus; return who === 'wanderer' ? (b.mag ?? 0) * 2 + (b.mdef ?? 0) + (b.hp ?? 0) / 4 + (b.mp ?? 0) / 4 : who === 'apprentice' ? (b.atk ?? 0) + (b.mag ?? 0) + (b.def ?? 0) * 1.5 + (b.hp ?? 0) / 3 : (b.atk ?? 0) * 1.5 + (b.def ?? 0) * 1.2 + (b.hp ?? 0) / 4 + (b.spd ?? 0); };
    const avail = (id) => G[id].price && (!U[id] || fl[U[id]]);
    for (const who of ['apprentice', 'gunner', 'wanderer']) {
      g.gear.equipped[who] = g.gear.equipped[who] ?? {};
      for (const slot of ['armor', 'weapon', 'charm']) {
        const cur = g.gear.equipped[who][slot]; const curS = cur ? score(cur, who) : 0;
        const usedN = (id) => Object.values(g.gear.equipped).filter((e) => e?.[slot] === id).length;
        // own spare first, then buy
        let best = null;
        for (const [id, def] of Object.entries(G)) { if (def.slot !== slot) continue; const sc = score(id, who); if (sc <= curS) continue; const spare = (g.gear.owned[id] ?? 0) - usedN(id) > 0; const canBuy = avail(id) && g.gil >= def.price; if (!spare && !canBuy) continue; if (!best || sc > best.sc) best = { id, sc, spare }; }
        if (best) { if (!best.spare) { g.gil -= G[best.id].price; g.gear.owned[best.id] = (g.gear.owned[best.id] ?? 0) + 1; } g.gear.equipped[who][slot] = best.id; log.push(`${who}.${slot}=${best.id}${best.spare ? '' : '(구매 ' + G[best.id].price + ')'}`); }
      }
    }
    window.__save?.();
    return log.join(' ');
  }, [GEAR_T, SHOP_UNLOCK_T]).catch((e) => 'err ' + e.message.slice(0, 80));
  if (r) out({ kind: 'shop', text: r });
}

// ---- chapter plan ----
const MAINLINE = [
  { ch: 'ch2', quests: ['ch2_lode_heart'] },
  { ch: 'ch3', quests: ['ch3_shadow_within'] },
  { ch: 'ch4', quests: ['ch4_stolen_thread'] },
  { ch: 'ch5', quests: ['ch5_great_needle'] },
  { ch: 'ch7', quests: ['ch7_chart_routes', 'ch7_gull_cull', 'ch7_sky_cache'] },
  { ch: 'ch8', quests: ['ch8_crystal_thread', 'ch8_glass_petals', 'ch8_husk_cull'] },
  { ch: 'ch9', quests: ['ch9_drowned_cull', 'ch9_memory_fragments', 'ch9_salvage'] },
  { ch: 'ch10', quests: ['ch10_three_trials', 'ch10_old_bobbins', 'ch10_warden_cull'] },
  { ch: 'ch11', quests: ['ch11_mend_unraveler', 'ch11_shard_cleanup'] },
  { ch: 'ch12', quests: ['ch12_first_seam', 'ch12_first_thread', 'ch12_spawn_cull'] },
  { ch: 'ch13', quests: ['ch13_star_knots'] },
  { ch: 'ch14', quests: ['ch14_lighthouse'] },
  { ch: 'ch15', quests: ['ch15_drowned_spire'] },
  { ch: 'ch16', quests: ['ch16_glass_abyss'] },
  { ch: 'ch17', quests: ['ch17_thread_pillar'] },
  { ch: 'ch18', quests: ['ch18_dawn_loom'] },
  { ch: 'ch19', quests: ['ch19_starfell'] },
  { ch: 'ch20', quests: ['ch20_tangle_reeds'] },
  { ch: 'ch21', quests: ['ch21_hush_bazaar'] },
  { ch: 'ch22', quests: ['ch22_warp_wastes'] },
  { ch: 'ch23', quests: ['ch23_cloth_canyon'] },
  { ch: 'ch24', quests: ['ch24_tangle_heart'] },
  { ch: 'ch25', quests: ['ch25_fray_shore'] },
  { ch: 'ch26', quests: ['ch26_mirror_quay'] },
  { ch: 'ch27', quests: ['ch27_fray_marsh'] },
  { ch: 'ch28', quests: ['ch28_twin_atelier'] },
  { ch: 'ch29', quests: ['ch29_seam_arcade'] },
  { ch: 'ch30', quests: ['ch30_double_seam'] },
  { ch: 'ep', quests: ['ep_fort_inspection', 'ep_harbor_supplies', 'ep_mine_leftovers'] },
];

const args = process.argv.slice(2);
const from = args[0] ?? 'ch2', until = args[1] ?? from;
const DEV_SEED = args.includes('--seed');

const SEED_LV = Math.round(8 + Math.max(0, parseInt(from.replace('ch', ''), 10) - 11) * 0.67); // natural curve measured this session: lv8@ch11 -> lv14@ch20
const SEED = DEV_SEED ? { gil: 500, exp: 0, lv: SEED_LV, party: Object.fromEntries(['apprentice', 'gunner', 'wanderer', 'miner', 'knight', 'thief'].map(id => [id, { lv: SEED_LV, hp: 999, mp: 99 }])), inv: { potion: 20, tonic_c10: 12, ether: 10, phoenix: 6 }, quest: { id: 'goblin', state: 'claimed', have: 4, need: 4 }, flags: { mine_cleared: 1, mine_boss_defeated: 1, seal_route_open: 1, atelier_route_open: 1, ch5_quest_claimed: 1, great_needle_forged: 1, gap_boss_defeated: 1, world_mended: 1 }, qs: {}, gear: { owned: { skyway_sword: 3, skyway_staff: 3, severed_plate: 6, needle_charm: 6, great_needle: 1, inferno_shard: 3, chorus_mend_shard: 3, needle_rain_shard: 3 }, equipped: { apprentice: { weapon: 'skyway_staff', armor: 'severed_plate', charm: 'needle_charm', shard1: 'chorus_mend_shard', shard2: 'inferno_shard' }, gunner: { weapon: 'skyway_sword', armor: 'severed_plate', charm: 'needle_charm', shard1: 'needle_rain_shard', shard2: 'inferno_shard' }, wanderer: { weapon: 'skyway_sword', armor: 'severed_plate', charm: 'needle_charm', shard1: 'needle_rain_shard', shard2: 'chorus_mend_shard' } } }, active: ['apprentice', 'gunner', 'wanderer'] } : null;

let prog = fs.existsSync(PROG) ? J(PROG) : { done: [] };
const saveProg = () => fs.writeFileSync(PROG, JSON.stringify(prog, null, 1));

const RESUME = args.includes('--resume') && fs.existsSync('/tmp/touchbot/results/nat-save.json');
await launch('http://localhost:4173/', RESUME ? JSON.parse(fs.readFileSync('/tmp/touchbot/results/nat-save.json', 'utf8')) : SEED);
await p.waitForFunction(() => window.__ready || document.querySelector('#title'), null, { timeout: 60000 }).catch(() => {});
if (await p.$('#title')) { await tapBtn(['이어하기', '새 게임']); await sleep(3000); }
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });

const i0 = MAINLINE.findIndex(c => c.ch === from), i1 = MAINLINE.findIndex(c => c.ch === until);
for (const { ch, quests } of MAINLINE.slice(i0, i1 + 1)) {
  out({ kind: 'chapter', text: `=== ${ch} 시작 ===` });
  if (!DEV_SEED) await shopAndEquip();
  for (const qid of quests) {
    if (prog.done.includes(qid)) { out({ kind: 'skip', text: `${qid} 진행 파일상 완료` }); continue; }
    const ok = await runQuest(qid);
    if (ok) { prog.done.push(qid); saveProg(); }
    else { out({ kind: 'FAIL', check: ch, text: `${ch} 중단: ${qid}` }); await b.close(); process.exit(1); }
  }
  const fl = await flags();
  try { await p.evaluate(() => window.__save?.()); const sv = await p.evaluate(() => localStorage.getItem('shard-isles-save-v1')); if (sv && !DEV_SEED) fs.writeFileSync('/tmp/touchbot/results/nat-save.json', sv); } catch {}
  out({ kind: 'chapter', text: `=== ${ch} 완료 (lv=${await p.evaluate(() => window.__game.lv)}, exp=${await p.evaluate(() => window.__game.exp)}, gil=${await p.evaluate(() => window.__game.gil)}) ===` });
}
out({ kind: 'done', text: `범위 ${from}..${until} 완료` });
await b.close();
