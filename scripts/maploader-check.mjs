import { buildMapGrid, zoneAt, cellToWorld, worldToCell } from '../src/game/maploader.js';
import fs from 'fs';
for (const id of ['harbor','mine']) { const m = JSON.parse(fs.readFileSync(`../data/maps/${id}.json`)); const g = buildMapGrid(m);
  const sp = m.spawns[0]; console.log(id, g.X, g.Z, zoneAt(m, ...sp.pos)?.id, worldToCell(m, ...cellToWorld(m, sp.pos)), Object.keys(g).slice(0,5)); }
