// Delegation ("위임") state + options panel. Policy logic lives in diorama-engine (battle/auto.js).
import { DEFAULT_POLICY, PRESETS, mergePolicy } from 'diorama-engine';
const KEY = 'shard-isles-auto-v1';
export const AUTO = { on: false, policy: mergePolicy(PRESETS.balanced) };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { AUTO.on = !!s.on; AUTO.policy = mergePolicy(s.policy); } } catch {}
export const saveAuto = () => { try { localStorage.setItem(KEY, JSON.stringify({ on: AUTO.on, policy: AUTO.policy })); } catch {} };
const OPT = {
  mp: ['MP 사용', [['conserve', '아껴 쓰기'], ['normal', '보통'], ['free', '마음껏']]],
  items: ['아이템', [['never', '쓰지 않기'], ['emergency', '위급할 때만'], ['free', '마음껏']]],
  target: ['대상', [['weakest', 'HP 낮은 적'], ['weakness', '약점 우선'], ['strongest', 'HP 높은 적'], ['random', '무작위']]],
  limit: ['한계돌파', [['ready', '찰 때마다'], ['smart', '필요할 때'], ['emergency', '위기일 때만'], ['never', '쓰지 않기']]],
  flee: ['도망', [['never', '안 함'], ['losing', '밀릴 때']]],
};
const PRESET_NAMES = { balanced: '균형', frugal: '절약', allout: '총력', safe: '안전' };
const st = (el, s) => { el.style.cssText = s; return el; };
export function openAutoPanel(parent, party, onChange) {
  const wrap = st(document.createElement('div'), 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#0a0b0fee;border:1px solid #c8a24a;border-radius:2px;padding:12px 14px;color:#f3ead2;font:13px Galmuri11,sans-serif;min-width:300px;max-height:90%;overflow:auto;pointer-events:auto;z-index:40');
  const draw = () => {
    wrap.textContent = '';
    const h = st(document.createElement('div'), 'font-weight:700;margin-bottom:8px'); h.textContent = '전투 위임 설정'; wrap.appendChild(h);
    const pr = st(document.createElement('div'), 'display:flex;gap:6px;margin-bottom:8px');
    for (const [id, nm] of Object.entries(PRESET_NAMES)) { const b = st(document.createElement('button'), 'flex:1;padding:6px;background:#1c1810;color:#f3ead2;border:1px solid #c8a24a;border-radius:2px;font:inherit'); b.textContent = nm; b.onclick = () => { AUTO.policy = mergePolicy(PRESETS[id], { overrides: AUTO.policy.overrides }); saveAuto(); draw(); onChange?.(); }; pr.appendChild(b); }
    wrap.appendChild(pr);
    const row = (label, ctl) => { const r = st(document.createElement('label'), 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin:5px 0'); const t = document.createElement('span'); t.textContent = label; r.append(t, ctl); wrap.appendChild(r); };
    const sel = (opts, val, set) => { const s = st(document.createElement('select'), 'background:#1c1810;color:#f3ead2;border:1px solid #c8a24a;border-radius:2px;font:inherit;padding:3px'); for (const [v, n] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = n; if (v === val) o.selected = true; s.appendChild(o); } s.onchange = () => { set(s.value); saveAuto(); onChange?.(); }; return s; };
    for (const [k, [label, opts]] of Object.entries(OPT)) row(label, sel(opts, AUTO.policy[k], (v) => { AUTO.policy[k] = v; }));
    const hp = st(document.createElement('input'), 'width:110px'); hp.type = 'range'; hp.min = 10; hp.max = 90; hp.step = 5; hp.value = Math.round(AUTO.policy.healBelow * 100); const hv = document.createElement('span'); hv.textContent = hp.value + '%'; hp.oninput = () => { AUTO.policy.healBelow = hp.value / 100; hv.textContent = hp.value + '%'; saveAuto(); onChange?.(); };
    const hw = st(document.createElement('span'), 'display:flex;gap:6px;align-items:center'); hw.append(hp, hv); row('회복 기준 HP', hw);
    const sub = st(document.createElement('div'), 'margin-top:8px;font-weight:700'); sub.textContent = '캐릭터별 (직접 조작)'; wrap.appendChild(sub);
    for (const u of party) { const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!AUTO.policy.overrides[u.id]?.manual; c.onchange = () => { AUTO.policy.overrides[u.id] = { ...(AUTO.policy.overrides[u.id] ?? {}), manual: c.checked }; saveAuto(); onChange?.(); }; row(u.name, c); }
    const x = st(document.createElement('button'), 'display:block;width:100%;margin-top:10px;padding:8px;background:#1c1810;color:#f3ead2;border:1px solid #c8a24a;border-radius:2px;font:inherit'); x.textContent = '닫기'; x.onclick = () => wrap.remove(); wrap.appendChild(x);
  };
  draw(); parent.appendChild(wrap); return wrap;
}
export { DEFAULT_POLICY };
