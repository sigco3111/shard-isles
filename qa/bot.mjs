// Shard Isles touch QA bot — touch-only inputs (390x844), observation hooks read-only.
import pw from '/tmp/node_modules/playwright/index.mjs'; const { chromium } = pw;
import fs from 'fs';

const VW = 390, VH = 844;
const out = (r, msg) => { const line = JSON.stringify({ t: new Date().toISOString(), ...msg }); fs.appendFileSync(`/tmp/touchbot/results/${r}.jsonl`, line + '\n'); console.log(msg.kind ?? 'log', msg.text ?? ''); };

export async function launch({ saveSeed = null, url }) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true, locale: 'ko-KR' });
  if (saveSeed) await ctx.addInitScript((s) => localStorage.setItem('shard-isles-save-v1', JSON.stringify(s)), saveSeed);
  const p = await ctx.newPage();
  p.on('pageerror', x => out(runName, { kind: 'pageerror', text: x.message }));
  await p.goto(url, { waitUntil: 'load' });
  return { b, p };
}
let runName = 'run';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function tapEl(p, sel, texts) {
  const box = await p.evaluate(([sel, texts]) => {
    const els = [...document.querySelectorAll(sel)].filter(e => e.offsetParent !== null || e.style.display === 'block' || e.style.display === 'flex');
    const el = texts ? els.find(e => texts.some(t => e.textContent.includes(t))) : els[0];
    if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, txt: el.textContent.slice(0, 40) };
  }, [sel, texts ?? null]);
  if (!box) return null;
  await p.touchscreen.tap(box.x, box.y);
  return box.txt;
}

export async function play({ name, url, saveSeed = null, goal, maxMin = 10, wander = true, afterLoad = null, noNav = false }) {
  runName = name;
  fs.writeFileSync(`/tmp/touchbot/results/${name}.jsonl`, '');
  const results = [];
  const fail = async (id, text) => {
    if (results.find(r => r.id === id && r.status === 'FAIL')) return;
    const shot = `/tmp/touchbot/results/${name}_${id}.png`;
    try { await p.screenshot({ path: shot }); } catch {}
    results.push({ id, status: 'FAIL', text, shot });
    out(name, { kind: 'FAIL', check: id, text, shot });
  };
  const pass = (id, text) => { if (!results.find(r => r.id === id)) { results.push({ id, status: 'PASS', text }); out(name, { kind: 'PASS', check: id, text }); } };

  const { b, p } = await launch({ saveSeed, url });
  await p.waitForFunction(() => window.__ready || document.querySelector('#title'), null, { timeout: 90000 }).catch(() => {});
  if (afterLoad) { await p.waitForFunction(() => window.__ready, null, { timeout: 90000 }).catch(() => {}); await afterLoad(p); }
  const t0 = Date.now();
  let lastSig = '', lastSigAt = Date.now(), lastBattleEndAt = 0, distSinceBattle = 99, lastPos = null, navCooldownUntil = Date.now() + 5000, lastDlgTxt = '', dlgRepeat = 0, walkAwayUntil = 0, prevDlg = false;
  let expectedReward = null, battles = 0, navChecks = 0, navWorking = false;

  const heroPos = () => p.evaluate(() => { const h = window.__hero?.root?.position; return h ? [h.x, h.z] : null; });
  const mapId = () => p.evaluate(() => window.__cur?.() ?? location.search);

  while (Date.now() - t0 < maxMin * 60000) {
    await sleep(500);
    try {
    // ---- undefined scan (bug 2) ----
    const undef = await p.evaluate(() => { const t = document.body.innerText; const i = t.indexOf('undefined'); return i >= 0 ? t.slice(Math.max(0, i - 40), i + 40) : null; });
    if (undef) await fail('hud-undefined', '화면에 undefined 표시: ...' + undef.replace(/\n/g, ' | ') + '...');

    // ---- title screen ----
    if (await p.$('#title')) {
      const tapped = await tapEl(p, '#title button', saveSeed ? ['이어하기'] : ['새 게임']);
      if (tapped) out(name, { kind: 'act', text: 'title: ' + tapped });
      await sleep(2500); continue;
    }
    const d = await p.evaluate(() => window.__dbg ? __dbg() : null).catch(() => null);
    if (!d) continue;

    // ---- exit confirm (bug 5) ----
    if (await p.$('#exitask')) {
      const before = await mapId();
      await tapEl(p, '#exitask button', ['예']);
      let moved = false;
      for (let i = 0; i < 16; i++) { await sleep(500); if ((await mapId()) !== before) { moved = true; break; } }
      if (moved) { pass('exit-traverse', '출구 확인 후 맵 이동 성공: ' + before + ' → ' + (await mapId())); }
      else { await fail('exit-blocked', '출구 "예" 후 8초 내 맵 이동 없음 (at ' + before + ')'); }
      continue;
    }

    // ---- battle ----
    const inBattle = await p.evaluate(() => !!window.__battleRun);
    if (inBattle) {
      if (!expectedReward) {
        expectedReward = await p.evaluate(() => { const u = window.__battleRun?.battle?.units ?? []; const f = u.filter(x => x.side === 'foe'); return { exp: f.reduce((s, x) => s + (x.exp ?? 0), 0), gil: f.reduce((s, x) => s + (x.gil ?? 0), 0), foes: f.map(x => x.id) }; });
        battles++;
        const sinceLast = lastBattleEndAt ? (Date.now() - lastBattleEndAt) / 1000 : 99;
        if (lastBattleEndAt && sinceLast < 8 && distSinceBattle < 3.0) await fail('chain-encounter', `전투 종료 ${sinceLast.toFixed(1)}초·${distSinceBattle.toFixed(2)}유닛 만에 재전투 (#${battles}) — 그레이스(12칸/8초) 위반`);
        else if (lastBattleEndAt) out(name, { kind: 'info', text: `재전투 간격 OK: ${sinceLast.toFixed(1)}초·${distSinceBattle.toFixed(2)}유닛 (#${battles})` });
        out(name, { kind: 'battle', text: `#${battles} foes=${expectedReward.foes.join(',')} expect exp=${expectedReward.exp} gil=${expectedReward.gil}` });
      }
      const auto = await p.evaluate(() => window.__auto?.on);
      if (auto === false) await tapEl(p, 'button', ['위임 끔']);
      const banner = await p.evaluate(() => { const el = [...document.querySelectorAll('div')].find(e => /승리!|전멸/.test(e.textContent) && e.textContent.length < 40); return el ? el.textContent : null; });
      if (banner) {
        const m = banner.match(/EXP (\d+)\s*골드 (\d+)/);
        if (banner.includes('승리') && m && expectedReward.exp > 0 && (+m[1] === 0 || +m[2] === 0)) {
          await fail('zero-reward', `배너 "${banner.trim()}" 지급 0 — 기대치 exp=${expectedReward.exp} gil=${expectedReward.gil} (foes=${expectedReward.foes})`);
        } else if (banner.includes('승리') && m && +m[1] === 0 && +m[2] === 0) {
          await fail('zero-reward', `승리 배너 "${banner.trim()}" EXP·골드 모두 0 (foes=${expectedReward.foes}) — 보상 없는 전투`);
        } else if (banner.includes('승리') && m) {
          pass('battle-reward', `배너 "${banner.trim().slice(0, 30)}" exp=${m[1]}/${expectedReward.exp} gil=${m[2]}/${expectedReward.gil}`);
        }
        if (banner.includes('전멸')) out(name, { kind: 'wipe', text: '전멸 발생' });
        await p.touchscreen.tap(VW / 2, VH / 2); await sleep(800);
        await p.touchscreen.tap(VW / 2, VH / 2);
        expectedReward = null; lastBattleEndAt = Date.now(); await p.evaluate(n => window.__botBattles = n, battles).catch(() => {}); distSinceBattle = 0; lastPos = await heroPos();
      }
      continue;
    }

    // ---- dialogue ----
    if (d.dlg) {
      const txt = await p.evaluate(() => (document.querySelector('.indlg') ? document.body.innerText : '').slice(0, 0) || [...document.querySelectorAll('div')].filter(e => e.style.position === 'fixed' && e.style.bottom === '10px').map(e => e.innerText.slice(0, 30)).join('|'));
      if (txt === lastDlgTxt) dlgRepeat++; else { dlgRepeat = 0; lastDlgTxt = txt; }
      const choice = await p.evaluate(() => { const box = [...document.querySelectorAll('div')].find(e => e.style.position === 'fixed' && e.style.bottom === '10px' && e.style.display === 'flex'); if (!box) return null; const btns = [...box.querySelectorAll('button')]; if (!btns.length) return null; const r = btns[0].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (choice) await p.touchscreen.tap(choice[0], choice[1]);
      else await p.touchscreen.tap(VW / 2, VH - 60);
      if (dlgRepeat > 6) { await fail('dlg-loop', '같은 대화가 닫히지 않고 반복됨: ' + txt); }
      continue;
    }
    // dialogue just closed → step away from the NPC so the next tap doesn't re-talk
    if (prevDlg && !d.dlg && Date.now() > walkAwayUntil) {
      dlgRepeat = 0; lastDlgTxt = ''; walkAwayUntil = Date.now() + 3000;
      for (let k = 0; k < 3; k++) { await p.touchscreen.tap(VW / 2, 170); await sleep(600); }
      prevDlg = false;
      continue;
    }
    prevDlg = !!d.dlg;
    // ---- cutscene ----
    if (d.cs) { await p.touchscreen.tap(VW / 2, VH - 60); await sleep(300); continue; }

    // ---- nav button automove (bug 1) ----
    const nav = await p.evaluate(() => ({ t: window.__navT?.(), btn: (() => { const b = document.getElementById('navbtn'); return b && b.style.display !== 'none'; })() }));
    if (!noNav && nav.t && nav.btn) {
      navWorking = true;
      if (navChecks < 3 && Date.now() > navCooldownUntil) {
        navChecks++;
        const p0 = await heroPos();
        await tapEl(p, '#navbtn');
        await sleep(2500);
        const p1 = await heroPos();
        const r = await p.evaluate(() => window.__route ? __route() : -1);
        const movedDist = p0 && p1 ? Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) : 0;
        const dTarget = p0 && nav.t ? Math.hypot(nav.t[0] - p0[0], nav.t[1] - p0[1]) : 99;
        if (movedDist < 0.05 && r === 0 && dTarget < 0.5) {
          out(name, { kind: 'act', text: '안내 타깃 도착 상태 — 소규모 배회로 전환' });
          for (let k = 0; k < 3; k++) { const pt = await p.evaluate(() => { const h = window.__hero?.root?.position; if (!h) return null; const a = Math.random() * Math.PI * 2; return __w2s(h.x + Math.cos(a) * 1.5, h.z + Math.sin(a) * 1.5); }); if (pt && pt[0] > 10 && pt[0] < VW - 10 && pt[1] > 90 && pt[1] < VH - 130) await p.touchscreen.tap(pt[0], pt[1]); await sleep(700); }
        }
        else if (movedDist < 0.05 && r === 0) {
          const hud = await p.evaluate(() => document.body.innerText);
          if (hud.includes('길을 찾지 못했어요')) { results.push({ id: 'nav-pathfail', status: 'PASS', text: `경로 탐색 실패 시 설계된 폴백(화살표+안내 문구) 동작 (target 거리 ${dTarget.toFixed(2)})` }); out(name, { kind: 'warn', text: 'nav-pathfail: 장거리 경로 탐색 실패, 폴백 문구 확인' }); }
          else await fail('nav-automove', `안내 버튼 탭 후 이동 없음 (target=${JSON.stringify((nav.t ?? []).slice(0, 2))}, 거리 ${dTarget.toFixed(2)})`);
        }
        else pass('nav-automove', `안내 버튼 자동이동 동작 (이동 ${movedDist.toFixed(2)}, route=${r})`);
      } else { await tapEl(p, '#navbtn'); }
      await sleep(1500);
    } else if (wander) {
      // wander: tap a random direction point on the canvas
      const pt = await p.evaluate(() => {
        const h = window.__hero?.root?.position; if (!h) return null;
        const a = Math.random() * Math.PI * 2, x = h.x + Math.cos(a) * 1.2, z = h.z + Math.sin(a) * 1.2;
        return window.__w2s ? __w2s(x, z) : null;
      });
      if (pt && pt[0] > 10 && pt[0] < VW - 10 && pt[1] > 90 && pt[1] < VH - 130) await p.touchscreen.tap(pt[0], pt[1]);
      await sleep(900);
    }

    // ---- distance tracking for chain check ----
    const hp = await heroPos();
    if (hp && lastPos) distSinceBattle += Math.hypot(hp[0] - lastPos[0], hp[1] - lastPos[1]);
    if (hp) lastPos = hp;

    if (((Date.now() - t0) / 10000 | 0) !== (((Date.now() - t0) / 10000 | 0)) ) {} // noop
    if (!play._lastLog || Date.now() - play._lastLog > 10000) { play._lastLog = Date.now(); out(name, { kind: 'state', text: `map=${await mapId()} cell=${d.cell} dlg=${d.dlg} cs=${d.csId} quest=${JSON.stringify(await p.evaluate(() => window.__game?.quest))}` }); }
    // ---- goal ----
    const g = await goal(p);
    if (g) { pass('goal', g); break; }

    // ---- watchdog ----
    const sig = JSON.stringify([await mapId(), d.cell, d.csId, lastDlgTxt, await p.evaluate(() => JSON.stringify([window.__game?.quest, window.__game?.gil, window.__game?.exp, Object.keys(window.__qs?.() ?? {}).length]))]);
    if (sig !== lastSig) { lastSig = sig; lastSigAt = Date.now(); }
    else if (Date.now() - lastSigAt > 45000) { await fail('stuck', '45초간 진행 없음 — 막힘'); break; }
    } catch (e) {
      if (/Execution context|navigation|Target closed/i.test(String(e))) {
        out(name, { kind: 'nav', text: '페이지 내비게이션 감지 — 재접속 대기' });
        await sleep(2500);
        await p.waitForFunction(() => window.__ready || document.querySelector('#title'), null, { timeout: 60000 }).catch(() => {});
        lastSig = ''; lastSigAt = Date.now(); expectedReward = null; navCooldownUntil = Date.now() + 8000;
        continue;
      }
      throw e;
    }
  }
  if (!results.find(r => r.id === 'goal')) await fail('goal', `${maxMin}분 내 목표 미달성`);
  await p.screenshot({ path: `/tmp/touchbot/results/${name}_final.png` }).catch(() => {});
  const summary = { name, pass: results.filter(r => r.status === 'PASS').length, fail: results.filter(r => r.status === 'FAIL').length, battles, results, secs: ((Date.now() - t0) / 1000) | 0 };
  fs.writeFileSync(`/tmp/touchbot/results/${name}.summary.json`, JSON.stringify(summary, null, 2));
  // combined report, same schema as the data-logic QA: {scenario, checks:[{id,level,where,msg,pass}], pass, screenshot}
  const lvl = { FAIL: 'error', PASS: 'info' };
  const line = { scenario: 'touch:' + name,
    checks: results.map(r => ({ id: r.id, level: lvl[r.status], where: 'runtime', msg: r.text, pass: r.status === 'PASS' })),
    pass: !results.some(r => r.status === 'FAIL'),
    screenshot: results.find(r => r.shot)?.shot ?? null };
  fs.appendFileSync('/tmp/touchbot/results/qa-report-touch.jsonl', JSON.stringify(line) + '\n');
  console.log('SUMMARY', JSON.stringify(summary));
  await b.close();
  return summary;
}
