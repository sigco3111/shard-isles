// Sprite-sheet effects (rendered from pixelfx-ko, MIT) played as billboards in the three scene.
import * as THREE from 'three';
const cache = new Map();
const loader = new THREE.TextureLoader();
const lowEnd = typeof matchMedia !== 'undefined' && (matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4);
export const FX_SETTINGS = { effects: true, shake: true, quality: lowEnd ? 'low' : 'high' };
try { const q = localStorage.getItem('shard-isles-fxq'); if (q === 'high' || q === 'low' || q === 'off') FX_SETTINGS.quality = q; } catch {}
FX_SETTINGS.effects = FX_SETTINGS.shake = FX_SETTINGS.quality !== 'off';
// px->world scale and ground pivot (fraction of frame height where the ground line sits; null = centre)
const DEF = {
  'hit-spark': { s: 0.016 }, 'crit-hit': { s: 0.02 }, 'bullet-impact': { s: 0.016 },
  'sword-slash': { s: 0.02 }, 'spin-slash': { s: 0.026, ground: 0.2 },
  'lightning-strike': { s: 0.014, ground: 0.12 }, 'fireball': { s: 0.02 },
  'small-explosion': { s: 0.02, ground: 0.2, max: 60 }, 'dark-explosion': { s: 0.018, ground: 0.2, max: 90 },
  'feather-burst': { s: 0.014 }, 'mana-burst': { s: 0.018 },
};
export function loadFx(name) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const [json, tex] = await Promise.all([fetch(`./assets/fx/${name}.json`).then((r) => r.json()), loader.loadAsync(`./assets/fx/${name}.png`)]);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false;
    return { json, tex, w: tex.image.width, h: tex.image.height };
  })());
  return cache.get(name);
}
export function createFxPlayer(scene) {
  const live = [];
  async function play(name, pos, opt = {}) {
    if (!FX_SETTINGS.effects) return;
    const d = { ...DEF[name], ...opt }; const a = await loadFx(name);
    const frames = a.json.frames.slice(0, d.max ?? 9999);
    const tex = a.tex.clone(); tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, blending: opt.additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const sp = new THREE.Sprite(mat); const f0 = frames[0].frame;
    sp.scale.set(f0.w * d.s * (opt.k ?? 1) * (opt.flip ? -1 : 1), f0.h * d.s * (opt.k ?? 1), 1);
    sp.center.set(0.5, d.ground ?? 0.5); sp.position.copy(pos); sp.renderOrder = 30; scene.add(sp);
    const e = { sp, mat, tex, frames, a, t: -(opt.delay ?? 0) / 1000, fps: opt.fps ?? 30 }; live.push(e); apply(e, 0);
    sp.visible = false; return e;
  }
  function apply(e, i) { const fr = e.frames[i].frame; e.tex.repeat.set(fr.w / e.a.w, fr.h / e.a.h); e.tex.offset.set(fr.x / e.a.w, 1 - (fr.y + fr.h) / e.a.h); }
  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += dt; if (e.t < 0) continue; const k = Math.floor(e.t * e.fps);
      if (k >= e.frames.length) { e.sp.parent?.remove(e.sp); e.mat.dispose(); e.tex.dispose(); live.splice(i, 1); continue; }
      e.sp.visible = true; apply(e, k); }
  }
  function dispose() { for (const e of live) { e.sp.parent?.remove(e.sp); e.mat.dispose(); e.tex.dispose(); } live.length = 0; }
  return { play, update, dispose, get count() { return live.length; } };
}
