import { fileURLToPath } from 'node:url';
// The engine is linked from a sibling checkout; make it use this game's single copy of three.
export default {
  base: './',
  resolve: { alias: { three: fileURLToPath(new URL('./node_modules/three', import.meta.url)) } },
  build: { outDir: 'dist', target: 'es2022' },
};
