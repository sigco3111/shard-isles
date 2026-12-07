// Lists data/<folder>/*.json ids so the browser can load them without directory listing.
import { readdirSync, writeFileSync } from 'node:fs';
const out = {};
for (const d of ['characters', 'enemies', 'skills', 'items', 'dialogue', 'world', 'sprites', 'cutscenes', 'maps']) out[d] = readdirSync(`data/${d}`).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
out.quests = readdirSync('data/story/quests').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
writeFileSync('data/manifest.json', JSON.stringify(out, null, 1) + '\n');
console.log('manifest:', Object.entries(out).map(([k, v]) => `${k}=${v.length}`).join(' '));
