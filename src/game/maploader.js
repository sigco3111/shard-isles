// Builds a voxel grid + zone lookup from a data/maps/<id>.json definition (MAP-FORMAT.md v2/v3).
// Same island shape/height rule as sample/island.js so the existing walker and groundAt() keep working.
import { createGrid, setVox } from 'diorama-engine/src/render/voxel/mesher.js';
import { topAt } from '../sample/island.js';

const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const mix = (a, b, t) => { const f = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255]; const A = f(a), B = f(b); return A.map((v, i) => Math.round(v + (B[i] - v) * t)).reduce((p, v) => (p << 8) | v, 0); };
const PAL = {
  grass: { top: [0x6fa14e, 0x5d8f42], path: [0xb89a6a, 0xa88a5c], mid: [0x7a5a3a, 0x6a4c30], deep: [0x6d6a72, 0x57545e], wall: [0x5a5560, 0x4a4650] },
  stone: { top: [0x8a8680, 0x7a766f], path: [0xa89c88, 0x988c7a], mid: [0x6a5e50, 0x5a4e42], deep: [0x55535a, 0x46444c], wall: [0x6a666e, 0x5a565e] },
  void: { top: [0x3b3350, 0x332c46], path: [0x5a4a78, 0x4e406a], mid: [0x2c2640, 0x241f36], deep: [0x1c1830, 0x15122a], wall: [0x2a2442, 0x221c38] },
  sky: { top: [0xc9d6e3, 0xb9c9d9], path: [0xe8dcc0, 0xd8ccb0], mid: [0x8fa3b8, 0x7f93a8], deep: [0x6c7f96, 0x5c6f86], wall: [0x9aa9bb, 0x8a99ab] },
  glass: { top: [0x8fd6d0, 0x7cc6c0], path: [0xcfe9e6, 0xbfd9d6], mid: [0x5fa7b0, 0x4f97a0], deep: [0x3f7f8c, 0x2f6f7c], wall: [0x6fb7c0, 0x5fa7b0] },
  deep: { top: [0x2f5d73, 0x285068], path: [0x4f8196, 0x437488], mid: [0x1f4256, 0x18384a], deep: [0x142c3c, 0x0f2432], wall: [0x23485c, 0x1c3c50] },
  loom: { top: [0x7a6a8c, 0x6a5a7c], path: [0xb8a888, 0xa89878], mid: [0x5a4a6c, 0x4a3a5c], deep: [0x3a2e4c, 0x2e243e], wall: [0x6a5a7c, 0x5a4a6c] },
  dusk: { top: [0xa4876e, 0x947760], path: [0xd0b690, 0xc0a680], mid: [0x74583f, 0x644a33], deep: [0x4a3828, 0x3c2c20], wall: [0x846a52, 0x745a44] },
  seam: { top: [0x4a3a66, 0x3c2e58], path: [0xe0c070, 0xd0b060], mid: [0x2e2244, 0x241a38], deep: [0x160f26, 0x100a1e], wall: [0x3a2c58, 0x2e2248] },
  dungeon: { top: [0x6a6475, 0x5a5466], path: [0x8a7a66, 0x7a6a58], mid: [0x5a4a3c, 0x4a3c30], deep: [0x4a4852, 0x3a3842], wall: [0x4a4452, 0x3a3644] },
};
export const inRect = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];

export function buildMapGrid(map) {
  const { X, Y, Z } = map.grid, gen = map.generator ?? {}, pal = PAL[gen.palette] ?? PAL.grass, r = rng(gen.seed ?? 7);
  const g = createGrid(X, Y, Z), cx = X / 2, cz = Z / 2, edge = gen.edge ?? 0.96;
  const walls = gen.rockWalls ?? [], wh = gen.wallHeight ?? 3;
  const pathZ = new Set(['path', 'safe']);
  for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
    const d = Math.hypot((x - cx) / (X / 2), (z - cz) / (Z / 2)) + (Math.sin(x * 0.7) + Math.cos(z * 0.9)) * 0.03;
    if (d > edge) continue;
    const top = topAt(x, z), depth = Math.round((1 - d) * 10) + 2;
    const onPath = map.zones.some((zn) => pathZ.has(zn.type) && !zn.decor && inRect(zn.rect, x, z) && zn.type === 'path');
    for (let y = top; y > top - depth && y >= 0; y--) {
      const n = r();
      const c = y === top ? mix(...(onPath ? pal.path : pal.top), n) : y > top - 3 ? mix(...pal.mid, n) : mix(...pal.deep, n);
      setVox(g, x, y, z, c);
    }
    if (walls.some((w) => inRect(w, x, z))) for (let k = 1; k <= wh; k++) setVox(g, x, top + k, z, mix(...pal.wall, r()));
  }
  return g;
}
/** cell -> zone (first match) or null: walkable test is "some zone contains it" and no rockWall does. */
export function zoneAt(map, x, z) {
  if ((map.generator?.rockWalls ?? []).some((w) => inRect(w, x, z))) return null;
  return map.zones.find((zn) => inRect(zn.rect, x, z)) ?? null;
}
/** Convert a map cell to world x,z as the grid is centred on the origin. */
export const cellToWorld = (map, [cx, cz]) => [(cx - map.grid.X / 2) * map.grid.vs, (cz - map.grid.Z / 2) * map.grid.vs];
export const worldToCell = (map, x, z) => [Math.round(x / map.grid.vs + map.grid.X / 2), Math.round(z / map.grid.vs + map.grid.Z / 2)];
