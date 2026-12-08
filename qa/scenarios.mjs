import { play } from './bot.mjs';
const BASE = process.argv[3] ?? 'http://127.0.0.1:4173';

const GAP_SAVE = { gil: 918, exp: 912, lv: 7,
  party: Object.fromEntries(['apprentice','gunner','wanderer','miner','knight','thief'].map(id => [id, { lv: 12, hp: 999, mp: 99 }])),
  inv: { potion: 2 }, quest: { id: 'goblin', state: 'claimed', have: 4, need: 4 },
  flags: { mine_cleared: 1, mine_boss_defeated: 1, seal_route_open: 1, atelier_route_open: 1, great_needle_forged: 1, ch5_quest_claimed: 1, recruited_miner: 1, recruited_knight: 1, recruited_thief: 1, gap_enter_seen: 1, ev_gap_enter: 1 },
  qs: {}, active: ['apprentice','gunner','knight'] };

const seedGap = async (p) => { await p.evaluate(() => { for (const id of __allq()) if (/^ch[2-5]_/.test(id)) __qs()[id] = { state: 'claimed', prog: [] }; __showHud(); }); await new Promise(r => setTimeout(r, 1200)); };

const scenarios = {
  // 새 게임(타이틀부터) → 고블린 퀘스트 완료(claim)
  'mine-new': () => play({
    name: 'mine-new', url: BASE + '/', maxMin: 12,
    goal: async (p) => { const q = await p.evaluate(() => window.__game?.quest); return q?.id === 'goblin' && q?.state === 'claimed' ? '고블린 퀘스트 claim 완료' : null; },
  }),
  // 구 세이브 → 틈섬 안내 버튼 자동이동 → 보스 컷신 도달
  'gap-nav': () => play({
    name: 'gap-nav', url: BASE + '/?map=gap&spawn=from_atelier&wait=0', saveSeed: GAP_SAVE, maxMin: 8,
    goal: async (p) => { const d = await p.evaluate(() => __dbg()); return d.csId && /unravel/i.test(d.csId) ? 'gap_unraveler 컷신 도달: ' + d.csId : null; },
    afterLoad: seedGap,
  }),
  // 구 세이브 → 틈섬 동굴 배회 → 전투 1회 완료(보상 검사는 내장)
  'void-reward': () => play({
    name: 'void-reward', url: BASE + '/?map=gap&spawn=from_atelier&wait=0', saveSeed: GAP_SAVE, maxMin: 6,
    goal: async (p) => { const n = await p.evaluate(() => window.__botBattles ?? 0); return n >= 1 ? '전투 1회 완료, 보상 검사 완료' : null; }, noNav: true,
    afterLoad: async (p) => { await seedGap(p); await p.evaluate(() => { __hero.root.position.x = -1; __hero.root.position.z = 0; }); },
  }),
  // 강제 순수 공백정령 2마리 전투 → zero-reward 검출기 대조 전용
  'void-forced': () => play({
    name: 'void-forced', url: BASE + '/?map=gap&spawn=from_atelier&wait=0', saveSeed: GAP_SAVE, maxMin: 4, wander: false, noNav: true,
    goal: async (p) => { const n = await p.evaluate(() => window.__botBattles ?? 0); return n >= 1 ? '강제 전투 1회 완료, 보상 검사 완료' : null; },
    afterLoad: async (p) => { await seedGap(p); await p.evaluate(() => { __encounter({ foes: ['void_sprite', 'void_sprite'] }); }); },
  }),
};

const which = process.argv[2];
if (!scenarios[which]) { console.error('unknown scenario', which, Object.keys(scenarios)); process.exit(1); }
await scenarios[which]();
