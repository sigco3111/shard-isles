// Title screen: generated key-art illustration + animated light (canvas) + new game / continue.
export function showTitle({ lang = 'ko', saveKey, lastMapKey, base = './', build = '', onContinue }) {
  const ko = lang === 'ko';
  let hasSave = false; try { const s = JSON.parse(localStorage.getItem(saveKey) || 'null'); hasSave = !!(s && (s.flags || s.lv)); } catch {}
  const root = document.createElement('div'); root.id = 'title';
  root.style.cssText = 'position:fixed;inset:0;z-index:100;background:#0b0e1c;overflow:hidden;font-family:Galmuri11,system-ui,sans-serif;color:#f3ead2;user-select:none;-webkit-user-select:none;touch-action:manipulation';
  const st = document.createElement('style'); st.textContent = '@keyframes tkb{0%{transform:scale(1.04) translate(0,0)}50%{transform:scale(1.12) translate(-1.5%,-1%)}100%{transform:scale(1.04) translate(0,0)}}@keyframes tbr{0%,100%{opacity:.85}50%{opacity:1}}#title button:active{transform:scale(.98)}';
  root.appendChild(st);
  const img = document.createElement('div'); img.style.cssText = `position:absolute;inset:-3%;background:#0b0e1c url(${base}assets/title/bg.jpg) center/cover no-repeat;animation:tkb 28s ease-in-out infinite;will-change:transform`; root.appendChild(img);
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:screen;pointer-events:none'; root.appendChild(cv);
  const shade = document.createElement('div'); shade.style.cssText = 'position:absolute;inset:0;background:linear-gradient(#050612cc 0%,#05061200 26%,#05061200 56%,#050612d9 100%);pointer-events:none'; root.appendChild(shade);
  const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(7vh,36px) 20px max(5vh,28px);box-sizing:border-box;pointer-events:none';
  ui.innerHTML = `<div style="text-align:center"><div style="font-size:12px;letter-spacing:.5em;color:#ffd98a;margin-bottom:10px;text-shadow:0 1px 6px #000">${ko ? '수선과 매듭의 바다' : 'A SEA OF THREAD & KNOT'}</div>
  <div style="font-size:clamp(46px,15.5vw,76px);font-weight:700;line-height:1.05;color:#fff0c4;text-shadow:0 0 16px #ffb44acc,0 0 44px #ff8a3a88,0 3px 0 #5a3a12,0 6px 18px #000;animation:tbr 4s ease-in-out infinite">${ko ? '샤드 아일즈' : 'SHARD ISLES'}</div>
  ${ko ? '<div style="font-size:clamp(16px,5.5vw,26px);letter-spacing:.42em;margin-top:8px;color:#cfeaff;text-shadow:0 0 12px #5ab4ffcc,0 2px 6px #000">SHARD ISLES</div>' : ''}
  <svg width="220" height="18" viewBox="0 0 220 18" style="margin-top:12px"><path d="M4 9 H216" stroke="#ffd98a" stroke-width="2" stroke-dasharray="10 6" fill="none"/><path d="M96 9 l7-7 7 7 -7 7z" fill="#ffe9b0"/></svg></div>
  <div id="tbtns" style="display:flex;flex-direction:column;gap:11px;width:min(78vw,300px);pointer-events:auto"></div>
  <div style="font-size:11px;opacity:.7;text-align:center;line-height:1.6;text-shadow:0 1px 4px #000">${ko ? '풀린 세계의 이음새를 다시 꿰매는 모험' : 'Mend the seams of an unraveling world'}<br>MIT · sigco3111 · v${build}</div>`;
  root.appendChild(ui); document.body.appendChild(root);
  const btns = ui.querySelector('#tbtns');
  const mk = (txt, primary, dis, fn) => { const b = document.createElement('button'); b.textContent = txt; b.disabled = dis;
    b.style.cssText = `padding:15px 10px;font:700 18px Galmuri11,sans-serif;letter-spacing:.2em;border-radius:3px;border:1px solid ${dis ? '#5a5240' : '#ffd98a'};background:${dis ? '#14151dbb' : primary ? 'linear-gradient(#6a4a14e6,#2c1e08e6)' : '#0a0b0fcc'};color:${dis ? '#7d7868' : '#fff0c4'};box-shadow:${dis ? 'none' : '0 0 16px #ffb44a55'};touch-action:manipulation;backdrop-filter:blur(2px)`;
    b.onclick = fn; btns.appendChild(b); return b; };
  const go = () => { try { sessionStorage.setItem('si-title', '1'); } catch {} };
  let raf = 0;
  const close = () => { go(); root.style.transition = 'opacity .6s'; root.style.opacity = '0'; setTimeout(() => root.remove(), 650); cancelAnimationFrame(raf); };
  mk(ko ? '이어하기' : 'CONTINUE', hasSave, !hasSave, () => { close(); onContinue?.(); });
  mk(ko ? '새 게임' : 'NEW GAME', !hasSave, false, () => { if (hasSave && !confirm(ko ? '저장된 진행을 지우고 처음부터 시작할까요?' : 'Erase your save and start over?')) return; try { localStorage.removeItem(saveKey); localStorage.removeItem(lastMapKey); } catch {} go(); location.href = location.pathname; });
  const lg = mk(ko ? 'English' : '한국어', false, false, () => { try { localStorage.setItem('shard-isles-lang', ko ? 'en' : 'ko'); } catch {} go(); location.href = location.pathname; }); lg.style.fontSize = '13px'; lg.style.padding = '9px'; lg.style.letterSpacing = '.1em'; lg.style.opacity = '.85';
  // ---- animated light layer (additive): god rays, bokeh glows, twinkling shards, drifting motes, thread shimmer
  const g = cv.getContext('2d'); let W = 0, H = 0; const R = Math.random;
  const motes = Array.from({ length: 46 }, () => ({ x: R(), y: R(), v: R() * .03 + .01, s: R() * 2.4 + .8, p: R() * 6, h: R() < .55 ? 42 : 190 }));
  const bokeh = Array.from({ length: 9 }, () => ({ x: R(), y: .25 + R() * .55, r: R() * 50 + 30, p: R() * 6, h: R() < .6 ? 36 : 28 }));
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; fit(); addEventListener('resize', fit);
  function frame(ts) { const t = ts / 1000; g.clearRect(0, 0, W, H);
    // sun glow + rays from the horizon
    const sx = W * .32, sy = H * .57; const rg = g.createRadialGradient(sx, sy, 0, sx, sy, H * .38); rg.addColorStop(0, `rgba(255,190,100,${.38 + .08 * Math.sin(t * .9)})`); rg.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(sx, sy); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .22 + Math.sin(t * .25 + i) * .05; g.rotate(0); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .035) * H, Math.sin(a - .035) * H); g.lineTo(Math.cos(a + .035) * H, Math.sin(a + .035) * H); g.closePath(); g.fillStyle = `rgba(255,205,130,${.05 + .035 * Math.sin(t * .8 + i * 1.7)})`; g.fill(); } g.restore();
    // bokeh
    for (const b of bokeh) { const a = .10 + .08 * Math.sin(t * .7 + b.p); const gr = g.createRadialGradient(b.x * W, b.y * H, 0, b.x * W, b.y * H, b.r); gr.addColorStop(0, `hsla(${b.h},95%,65%,${a})`); gr.addColorStop(1, `hsla(${b.h},95%,65%,0)`); g.fillStyle = gr; g.fillRect(b.x * W - b.r, b.y * H - b.r, b.r * 2, b.r * 2); }
    // golden thread shimmer (traveling highlights along the upper thread arc)
    for (let k = 0; k < 3; k++) { const u = ((t * .08 + k / 3) % 1); const x = u * W, y = H * (.30 + .06 * Math.sin(u * 3.1) - .05 * u); const gr = g.createRadialGradient(x, y, 0, x, y, 26); gr.addColorStop(0, 'rgba(255,240,180,.85)'); gr.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52); }
    // rising shards / motes
    for (const m of motes) { m.y -= m.v * .016; if (m.y < -.03) { m.y = 1.03; m.x = R(); } const x = m.x * W + Math.sin(t * .8 + m.p) * 12, y = m.y * H, tw = .35 + .65 * Math.abs(Math.sin(t * 2 + m.p)); g.save(); g.translate(x, y); g.rotate(t * .6 + m.p); g.fillStyle = `hsla(${m.h},95%,${m.h > 100 ? 72 : 78}%,${tw})`; g.shadowColor = `hsla(${m.h},100%,70%,1)`; g.shadowBlur = 10; g.beginPath(); g.moveTo(0, -m.s * 1.6); g.lineTo(m.s, 0); g.lineTo(0, m.s * 1.6); g.lineTo(-m.s, 0); g.fill(); g.restore(); }
    raf = requestAnimationFrame(frame); }
  raf = requestAnimationFrame(frame);
  window.__title = root; return root;
}
