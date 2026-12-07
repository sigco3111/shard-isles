// GPU particle bursts: every particle's motion is computed in the vertex shader from its launch values and the
// age uniform, so there is no per-frame CPU work per particle. One draw call per burst.
import * as THREE from 'three';
export const QUALITY = ['high', 'low', 'off'];
export const QUALITY_NAME = { high: '높음', low: '낮음', off: '끔' };
export const MULT = { high: 1, low: 0.35, off: 0 };
const vs = `
attribute vec3 aVel; attribute float aSize; attribute float aDelay; attribute vec3 aCol; attribute vec2 aSwirl;
uniform float uT; uniform float uLife; uniform vec3 uGrav; uniform float uDrag; uniform float uScale;
varying float vA; varying vec3 vC;
void main(){
  float t = uT - aDelay; float k = t / uLife;
  if (t < 0.0 || k > 1.0) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 0.0; return; }
  float d = (1.0 - exp(-uDrag * t)) / max(uDrag, 0.001);
  vec3 p = position + aVel * d + 0.5 * uGrav * t * t;
  float sw = aSwirl.x * t * 6.2831; p.x += sin(sw) * aSwirl.y; p.z += cos(sw) * aSwirl.y;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float fade = smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.55, 1.0, k));
  vA = fade; vC = aCol * (0.7 + 0.5 * (1.0 - k));
  gl_PointSize = min(aSize * uScale * (1.0 - 0.6 * k) / max(-mv.z, 4.0), uScale * 0.22);
}`;
const fs = `
varying float vA; varying vec3 vC;
void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0; if (r > 1.0) discard; float g = pow(1.0 - r, 1.6); gl_FragColor = vec4(vC * g, g * vA); }`;
const rnd = (a, b) => a + Math.random() * (b - a);
const col = (h) => new THREE.Color(h);
// recipe: n, life, grav, drag, speed, size, colors, dir(fn(i)->[x,y,z] unit), spread of start pos, swirl, delay spread
const R = {
  fire: { n: 90, life: 0.9, grav: [0, 2.2, 0], drag: 2.2, speed: [0.6, 2.4], size: [34, 70], colors: [0xff8a2a, 0xffc24a, 0xff4a1a], dir: () => sph(0.6, 1.0), pos: 0.35 },
  spark: { n: 70, life: 0.55, grav: [0, -4, 0], drag: 3.5, speed: [3, 7], size: [22, 46], colors: [0x9fe6ff, 0xffffff, 0x6fb8ff], dir: () => sph(1, 1), pos: 0.1 },
  void: { n: 110, life: 1.3, grav: [0, 0.8, 0], drag: 1.2, speed: [0.5, 2.6], size: [30, 64], colors: [0xb36bff, 0x6a2cff, 0xe0b8ff], dir: () => sph(1, 0.8), pos: 0.3, swirl: 0.45 },
  holy: { n: 80, life: 1.4, grav: [0, 1.4, 0], drag: 1.6, speed: [0.3, 1.4], size: [26, 54], colors: [0xfff0a0, 0xffffff, 0xaaff9a], dir: () => sph(0.5, 1), pos: 0.45, swirl: 0.25 },
  crit: { n: 80, life: 0.7, grav: [0, -3, 0], drag: 3, speed: [3, 8], size: [30, 62], colors: [0xffd24a, 0xffffff, 0xff9a3a], dir: () => sph(1, 1), pos: 0.05 },
  slash: { n: 60, life: 0.6, grav: [0, -3, 0], drag: 3, speed: [2.5, 6], size: [20, 40], colors: [0xbfeaff, 0xffffff, 0xffe9a0], dir: () => sph(1, 0.7), pos: 0.2 },
};
function sph(xz, y) { const th = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u); return [Math.cos(th) * r * xz, u * y, Math.sin(th) * r * xz]; }
export function createGpuFx(parent, getQ) {
  const live = [];
  function burst(type, pos, { k = 1, delay = 0 } = {}) {
    const q = MULT[getQ()]; if (!q) return; const r = R[type]; const n = Math.max(6, Math.round(r.n * q * k));
    const g = new THREE.BufferGeometry(); const P = new Float32Array(n * 3), V = new Float32Array(n * 3), S = new Float32Array(n), D = new Float32Array(n), C = new Float32Array(n * 3), W = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const d = r.dir(), sp = rnd(...r.speed) * k; P.set([rnd(-r.pos, r.pos), rnd(-r.pos, r.pos) * 0.6, rnd(-r.pos, r.pos)], i * 3); V.set([d[0] * sp, d[1] * sp, d[2] * sp], i * 3); S[i] = rnd(...r.size) * (getQ() === 'low' ? 1.3 : 1); D[i] = Math.random() * r.life * 0.35; const c = col(r.colors[i % r.colors.length]); C.set([c.r, c.g, c.b], i * 3); W.set([r.swirl ? rnd(0.5, 1.2) : 0, r.swirl ? rnd(0.05, r.swirl) : 0], i * 2); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aVel', new THREE.BufferAttribute(V, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(S, 1)); g.setAttribute('aDelay', new THREE.BufferAttribute(D, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 3)); g.setAttribute('aSwirl', new THREE.BufferAttribute(W, 2));
    const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uLife: { value: r.life }, uGrav: { value: new THREE.Vector3(...r.grav) }, uDrag: { value: r.drag }, uScale: { value: 300 } } });
    const pts = new THREE.Points(g, m); pts.position.copy(pos); pts.frustumCulled = false; pts.renderOrder = 28; parent.add(pts);
    live.push({ pts, m, g, t: -delay / 1000, end: r.life * 1.4 });
  }
  function update(dt, viewH) { for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += dt; e.m.uniforms.uT.value = Math.max(0, e.t); e.m.uniforms.uScale.value = viewH * 0.55; e.pts.visible = e.t >= 0; if (e.t > e.end) { parent.remove(e.pts); e.g.dispose(); e.m.dispose(); live.splice(i, 1); } } }
  function dispose() { for (const e of live) { parent.remove(e.pts); e.g.dispose(); e.m.dispose(); } live.length = 0; }
  return { burst, update, dispose, get count() { return live.length; } };
}
