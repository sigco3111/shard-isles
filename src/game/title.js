// Title screen overlay: shown on a plain page load (no URL params) once per session.
export function showTitle({ lang = 'ko', saveKey, lastMapKey, onContinue }) {
  const ko = lang === 'ko';
  let hasSave = false; try { const s = JSON.parse(localStorage.getItem(saveKey) || 'null'); hasSave = !!(s && (s.flags || s.lv)); } catch {}
  const root = document.createElement('div'); root.id = 'title';
  root.style.cssText = 'position:fixed;inset:0;z-index:100;background:#0b0e1c;overflow:hidden;font-family:Galmuri11,system-ui,sans-serif;color:#f3ead2;user-select:none;-webkit-user-select:none;touch-action:manipulation';
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; root.appendChild(cv);
  const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(8vh,40px) 20px max(7vh,36px);box-sizing:border-box;pointer-events:none';
  ui.innerHTML = `<div style="text-align:center;margin-top:2vh"><div style="font-size:12px;letter-spacing:.5em;color:#c8a24a;opacity:.9;margin-bottom:10px">${ko ? '수선과 매듭의 바다' : 'A SEA OF THREAD & KNOT'}</div>
  <div id="tl1" style="font-size:clamp(44px,15vw,72px);font-weight:700;line-height:1.05;color:#ffe9b0;text-shadow:0 0 18px #ffb44acc,0 0 42px #ff8a3a66,0 3px 0 #5a3a12">${ko ? '샤드 아일즈' : 'SHARD'}</div>
  <div style="font-size:clamp(18px,6vw,28px);letter-spacing:.42em;margin-top:8px;color:#bfe3ff;text-shadow:0 0 12px #5ab4ffaa">${ko ? 'SHARD ISLES' : 'ISLES'}</div>
  <svg width="220" height="18" viewBox="0 0 220 18" style="margin-top:14px"><path d="M4 9 H216" stroke="#c8a24a" stroke-width="2" stroke-dasharray="10 6" fill="none"/><path d="M96 9 l7-7 7 7 -7 7z" fill="#ffd98a"/></svg></div>
  <div id="tbtns" style="display:flex;flex-direction:column;gap:12px;width:min(78vw,300px);pointer-events:auto"></div>
  <div style="font-size:11px;opacity:.55;text-align:center;line-height:1.6">${ko ? '풀린 세계의 이음새를 다시 꿰매는 모험' : 'Mend the seams of an unraveling world'}<br>MIT · sigco3111</div>`;
  root.appendChild(ui); document.body.appendChild(root);
  const btns = ui.querySelector('#tbtns');
  const mk = (txt, primary, dis, fn) => { const b = document.createElement('button'); b.textContent = txt; b.disabled = dis;
    b.style.cssText = `padding:15px 10px;font:700 18px Galmuri11,sans-serif;letter-spacing:.2em;border-radius:3px;border:1px solid ${dis ? '#5a5240' : '#c8a24a'};background:${dis ? '#14151d99' : primary ? 'linear-gradient(#5a3f12,#2c1e08)' : '#0a0b0fcc'};color:${dis ? '#6d6858' : '#ffe9b0'};box-shadow:${dis ? 'none' : '0 0 14px #c8a24a44'};touch-action:manipulation`;
    b.onclick = fn; btns.appendChild(b); return b; };
  const go = () => { try { sessionStorage.setItem('si-title', '1'); } catch {} };
  const close = () => { go(); root.style.transition = 'opacity .5s'; root.style.opacity = '0'; setTimeout(() => root.remove(), 520); cancelAnimationFrame(raf); };
  mk(ko ? '이어하기' : 'CONTINUE', hasSave, !hasSave, () => { close(); onContinue?.(); });
  mk(ko ? '새 게임' : 'NEW GAME', !hasSave, false, () => { if (hasSave && !confirm(ko ? '저장된 진행을 지우고 처음부터 시작할까요?' : 'Erase your save and start over?')) return; try { localStorage.removeItem(saveKey); localStorage.removeItem(lastMapKey); } catch {} go(); location.href = location.pathname; });
  const lg = mk(ko ? 'English' : '한국어', false, false, () => { try { localStorage.setItem('shard-isles-lang', ko ? 'en' : 'ko'); } catch {} go(); location.href = location.pathname; }); lg.style.fontSize = '13px'; lg.style.padding = '9px'; lg.style.letterSpacing = '.1em'; lg.style.opacity = '.8';
  // ---- background: dusk sky, stars, floating voxel isles, glowing threads, drifting shards
  const g = cv.getContext('2d'); let W = 0, H = 0, raf = 0; const R = Math.random;
  const stars = Array.from({ length: 90 }, () => ({ x: R(), y: R() * .6, s: R() * 1.6 + .4, p: R() * 6 }));
  const isles = [[.22, .48, 70, 0], [.78, .38, 54, 1.7], [.5, .66, 96, 3.1], [.12, .78, 44, 4.4], [.9, .74, 50, 5.5]].map(([x, y, w, p]) => ({ x, y, w, p }));
  const shards = Array.from({ length: 28 }, () => ({ x: R(), y: R(), v: R() * .04 + .015, s: R() * 4 + 2, p: R() * 6, h: R() < .5 ? 200 : 40 }));
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; fit(); addEventListener('resize', fit);
  function isle(cx, cy, w, t) { const u = Math.max(6, w / 7); const rows = 5;
    for (let r = 0; r < rows; r++) { const rw = w - r * u * 1.2; if (rw <= 0) break; const y = cy + r * u;
      g.fillStyle = r === 0 ? '#4f8a4a' : r === 1 ? '#6b4a2c' : '#4a3422'; g.fillRect(cx - rw / 2, y, rw, u);
      g.fillStyle = '#00000033'; g.fillRect(cx - rw / 2, y + u * .7, rw, u * .3); }
    g.fillStyle = '#7fc46a'; g.fillRect(cx - w / 2, cy - 3, w, 4);
    g.fillStyle = '#ffd98a'; g.fillRect(cx - u * .6, cy - u * 2.2, u * 1.2, u * 2.2); g.fillStyle = '#ffb44a'; g.fillRect(cx - u * .3, cy - u * 2.8, u * .6, u * .6); // lantern post
    g.fillStyle = `rgba(255,190,90,${.18 + .08 * Math.sin(t * 2 + cx)})`; g.beginPath(); g.arc(cx, cy - u * 2.5, u * 2.2, 0, 7); g.fill(); }
  function frame(ts) { const t = ts / 1000; const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b0e24'); sky.addColorStop(.5, '#3a2a5a'); sky.addColorStop(.8, '#b4584a'); sky.addColorStop(1, '#f0a45a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (const s of stars) { g.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * .8 + s.p)); g.fillStyle = '#fff'; g.fillRect(s.x * W, s.y * H, s.s, s.s); } g.globalAlpha = 1;
    g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(W * .8, H * .31, 26, 0, 7); g.fill(); g.fillStyle = '#ffe9b022'; g.beginPath(); g.arc(W * .8, H * .31, 60, 0, 7); g.fill();
    // sea with stitched wave lines
    const sy = H * .86; g.fillStyle = '#1b2a4a'; g.fillRect(0, sy, W, H - sy);
    g.strokeStyle = '#c8a24a55'; g.lineWidth = 1.5; g.setLineDash([8, 7]); for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = 0; x <= W; x += 10) { const y = sy + 10 + i * 14 + Math.sin(x * .03 + t * 1.2 + i) * 3; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.setLineDash([]);
    // threads linking the isles
    g.strokeStyle = '#ffd98a88'; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.lineDashOffset = -t * 12; g.beginPath();
    const pts = isles.map((i) => [i.x * W, i.y * H + Math.sin(t * .7 + i.p) * 8]); pts.slice().sort((a, b) => a[1] - b[1]).forEach((p, i) => { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]);
    for (const i of isles) isle(i.x * W, i.y * H + Math.sin(t * .7 + i.p) * 8, i.w, t);
    for (const s of shards) { s.y -= s.v * .016; if (s.y < -.05) { s.y = 1.05; s.x = R(); } const x = s.x * W + Math.sin(t + s.p) * 10, y = s.y * H; g.save(); g.translate(x, y); g.rotate(t + s.p); g.globalAlpha = .5 + .4 * Math.sin(t * 2 + s.p); g.fillStyle = `hsl(${s.h},90%,70%)`; g.beginPath(); g.moveTo(0, -s.s); g.lineTo(s.s * .6, 0); g.lineTo(0, s.s); g.lineTo(-s.s * .6, 0); g.fill(); g.restore(); } g.globalAlpha = 1;
    const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .8); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000a'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    raf = requestAnimationFrame(frame); }
  raf = requestAnimationFrame(frame);
  window.__title = root; return root;
}
