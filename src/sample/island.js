import { createGrid, setVox } from 'diorama-engine/src/render/voxel/mesher.js';
// Small deterministic voxel island: grass top, dirt/rock underside tapering down, a path, a few trees.
function rng(s) { return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
export function makeIsland(X = 48, Z = 32, Y = 24, seed = 7) {
  const g = createGrid(X, Y, Z), r = rng(seed), cx = X / 2, cz = Z / 2;
  const mix = (a, b, t) => { const f = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255]; const A = f(a), B = f(b); return (A.map((v, i) => Math.round(v + (B[i] - v) * t)) .reduce((p, v) => (p << 8) | v, 0)); };
  for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
    const d = Math.hypot((x - cx) / (X / 2), (z - cz) / (Z / 2)) + (Math.sin(x * 0.7) + Math.cos(z * 0.9)) * 0.03;
    if (d > 0.96) continue;
    const top = topAt(x, z);
    const depth = Math.round((1 - d) * 10) + 2;
    for (let y = top; y > top - depth && y >= 0; y--) {
      const n = r();
      let c;
      if (y === top) c = (Math.abs(z - cz) < 2) ? mix(0xb89a6a, 0xa88a5c, n) : mix(0x6fa14e, 0x5d8f42, n);
      else if (y > top - 3) c = mix(0x7a5a3a, 0x6a4c30, n);
      else c = mix(0x6d6a72, 0x57545e, n);
      setVox(g, x, y, z, c);
    }
    if (y0(g, x, z, top) && r() < 0.03 && z < cz - 5 && d < 0.8) tree(g, x, top + 1, z, r);
  }
  return g;
}
const y0 = () => true;
export const topAt = (x, z) => 14 + Math.round(Math.sin(x * 0.25) * 1.2 + Math.cos(z * 0.3) * 1.2);
function tree(g, x, y, z, r) {
  const h = 4 + Math.floor(r() * 3);
  for (let i = 0; i < h; i++) setVox(g, x, y + i, z, 0x5a3d26);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy < 3; dy++) {
    if (Math.abs(dx) + Math.abs(dz) + dy > 3) continue;
    setVox(g, x + dx, y + h - 1 + dy, z + dz, r() < 0.5 ? 0x3f7d3a : 0x4b8c42);
  }
}

// Small floating isle for the world map: round, grass top, rock cone below. kind tints it.
export function makeIsle(R = 8, seed = 1, kind = 'town') {
  const g = createGrid(R * 2 + 2, 14, R * 2 + 2), r = rng(seed * 977 + 13), c = R + 1;
  const grass = kind === 'dungeon' ? [0x7a6a8a, 0x6a5a7a] : [0x6fa14e, 0x5d8f42];
  const mix = (a, b, t) => { const f = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255]; const A = f(a), B = f(b); return A.map((v, i) => Math.round(v + (B[i] - v) * t)).reduce((p, v) => (p << 8) | v, 0); };
  for (let z = 0; z < g.Z; z++) for (let x = 0; x < g.X; x++) {
    const d = Math.hypot(x - c, z - c) / R + (r() - 0.5) * 0.08; if (d > 1) continue;
    const depth = Math.round((1 - d) * 7) + 2;
    for (let y = 10; y > 10 - depth; y--) setVox(g, x, y, z, y === 10 ? mix(grass[0], grass[1], r()) : y > 8 ? mix(0x7a5a3a, 0x6a4c30, r()) : mix(0x6d6a72, 0x57545e, r()));
  }
  if (kind === 'town') for (const [dx, dz] of [[-2, -1], [2, 1], [0, 3]]) { // little houses
    for (let y = 11; y < 14; y++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) setVox(g, c + dx + a, y, c + dz + b, y === 13 ? 0xb5523a : 0xe3d3b0);
  } else { for (let y = 11; y < 14; y++) setVox(g, c, y, c, 0x4a4458); setVox(g, c, 14 > g.Y - 1 ? 13 : 13, c, 0xff7a3a); }
  return g;
}
