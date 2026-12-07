import * as THREE from 'three';
import { buildChunked, createSpriteActor, createOccluderMaterial } from 'diorama-engine';
import { makeIsland, topAt } from './sample/island.js';

const q = new URLSearchParams(location.search);
const mode = q.get('scene') || 'field';
const canvas = document.getElementById('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9c9d8); scene.fog = new THREE.FogExp2(0xa9c9d8, 0.012);
scene.add(new THREE.HemisphereLight(0xfff4dc, 0x445066, 1.5));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.4); sun.position.set(14, 22, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
scene.add(sun);
const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
// free orbit: drag = azimuth/elevation, wheel/pinch = zoom (limits follow od-defense: el 15-70 deg)
const orbit = { az: +(q.get('az') ?? 90), el: +(q.get('el') ?? 30), dist: +(q.get('dist') ?? 13), target: new THREE.Vector3(0, 3.6, 0) };
function placeCam() {
  const a = orbit.az * Math.PI / 180, e = orbit.el * Math.PI / 180;
  cam.position.set(orbit.target.x + Math.cos(a) * Math.cos(e) * orbit.dist, orbit.target.y + Math.sin(e) * orbit.dist, orbit.target.z + Math.sin(a) * Math.cos(e) * orbit.dist);
  cam.lookAt(orbit.target);
}
const setDist = (d) => { orbit.dist = Math.max(5, Math.min(24, d)); placeCam(); };
{ const pts = new Map(); let pd = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { orbit.az -= dx * 0.35; orbit.el = Math.max(+(q.get("elmin") ?? 25), Math.min(70, orbit.el + dy * 0.25)); placeCam(); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pd > 0) setDist(orbit.dist * pd / d); pd = d; } });
  const up = (e) => { pts.delete(e.pointerId); pd = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); setDist(orbit.dist * (e.deltaY > 0 ? 1.08 : 0.92)); }, { passive: false });
}
window.__orbit = orbit; window.__placeCam = placeCam;

const VS = 0.25, grid = makeIsland();
const occ = createOccluderMaterial();
const island = buildChunked(grid, { material: occ.material, vs: VS, origin: [-grid.X * VS / 2, 0, -grid.Z * VS / 2] });
scene.add(island.group);
const topY = 15 * VS + 0.0; // approximate ground height near the path

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const sprite = async (id, opts) => { const m = await (await fetch(`/data/sprites/${id}.json`)).json(); return createSpriteActor(m, await load(`/assets/sprites/${id}.png`), opts); };
const actors = [];
// world x,z -> ground y (voxel grid is centred on the origin)
const groundAt = (x = 0, z = 0) => (topAt(Math.round(x / VS + grid.X / 2), Math.round(z / VS + grid.Z / 2)) + 1) * VS;

async function field() {
  const hero = await sprite('lm_mw2', { bodyWorldH: 1.15 });
  hero.root.position.set(-2, groundAt(-2, 0.4), 0.4); hero.setAnim('run'); hero.setFacingWorld(1, 0); scene.add(hero.root);
  const wz = await sprite('lm_wz', { bodyWorldH: 1.15 }); wz.root.position.set(3.2, groundAt(3.2, 0.2), 0.2); wz.setFacingWorld(-1, 0); scene.add(wz.root);
  const hu = await sprite('lm_hu2', { bodyWorldH: 1.0 }); hu.root.position.set(-4.5, groundAt(-4.5, -0.5), -0.5); scene.add(hu.root);
  actors.push(hero, wz, hu);
  let t = 0, dir = 1;
  hero.tick = (dt) => { t += dt; hero.root.position.x += dir * dt * 1.4; hero.root.position.y = groundAt(hero.root.position.x, 0.4); if (hero.root.position.x > 2) { dir = -1; hero.setFacingWorld(-1, 0); } if (hero.root.position.x < -4) { dir = 1; hero.setFacingWorld(1, 0); } };
  placeCam();
}
async function battle() {
  const allies = [['lm_mw2', 1.2, 0.3], ['lm_hu2', 1.0, 2.4], ['lm_wz', 1.2, -2.0]];
  for (const [id, h, z] of allies) { const a = await sprite(id, { bodyWorldH: h }); a.root.position.set(-2.6 + Math.abs(z) * 0.0, groundAt(-2.6, z), z); scene.add(a.root); actors.push(a); if (id === 'lm_mw2') { a.setAnim('attack'); a.state.loopAtk = true; } }
  const foes = [['e_goblin', 1.0, 1.6], ['e_skeleton', 1.3, -1.0]];
  for (const [id, h, z] of foes) { const e = await sprite(id, { bodyWorldH: h, facing: -1 }); e.root.position.set(2.6, groundAt(2.6, z), z); scene.add(e.root); actors.push(e); }
  for (const a of actors) a.setFacingWorld(a.root.position.x < 0 ? 1 : -1, 0);
  placeCam();
  actors[0].tick = () => { if (actors[0].state.done) actors[0].setAnim('attack', { restart: true }); };
}
function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
(mode === 'battle' ? battle() : field()).then(() => {
  let last = performance.now(), frames = 0, acc = 0; const hud = document.getElementById('t');
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; frames++; acc += dt;
    for (const a of actors) { a.tick?.(dt); a.update(dt, cam); }
    occ.update(cam, actors.map((a) => a.root.position.clone().setY(a.root.position.y + 0.6)));
    renderer.render(scene, cam);
    if (acc > 1) { hud.textContent = `샤드 아일즈 · stage 1 sample (${mode}) · ${Math.round(frames / acc)}fps · draw ${renderer.info.render.calls} · tri ${renderer.info.render.triangles}`; frames = 0; acc = 0; }
  });
  window.__ready = true;
});
