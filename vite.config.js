import { fileURLToPath } from 'node:url';
import { cpSync } from 'node:fs';
// Static game data and art are served from the repo root in dev; copy them into dist for the build.
const copyStatic = { name: 'copy-static', closeBundle() { for (const f of ['data/manifest.json']) cpSync(f, `dist/${f}`); for (const d of ['data/sprites', 'data/world', 'data/dialogue', 'data/characters', 'data/enemies', 'data/skills', 'data/items', 'data/maps', 'data/cutscenes', 'data/story', 'assets/sprites', 'assets/portraits', 'assets/fonts', 'assets/fx']) cpSync(d, `dist/${d}`, { recursive: true }); } };
// The engine is linked from a sibling checkout; make it use this game's single copy of three.
export default {
  plugins: [copyStatic],
  base: './',
  resolve: { alias: { three: fileURLToPath(new URL('./node_modules/three', import.meta.url)) } },
  build: { outDir: 'dist', target: 'es2022' },
};
