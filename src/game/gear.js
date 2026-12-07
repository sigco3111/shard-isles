import { optimize, SLOTS, slotType } from 'diorama-engine';
export const GEAR = {
  great_needle: { name: '대바늘', slot: 'weapon', bonus: { atk: 6, mag: 4, spd: 1 }, key: true },
  sewing_needle: { name: '수선 바늘', slot: 'weapon', bonus: { atk: 3 }, price: 80 },
  brass_staff: { name: '황동 지팡이', slot: 'weapon', bonus: { mag: 3 }, price: 80 },
  patch_vest: { name: '덧댄 조끼', slot: 'armor', bonus: { def: 2, hp: 6 }, price: 70 },
  mist_cloak: { name: '안개 망토', slot: 'armor', bonus: { mdef: 2, hp: 4 }, price: 90 },
  wind_charm: { name: '바람 부적', slot: 'charm', bonus: { spd: 2 }, price: 60 },
  shard_charm: { name: '샤드 부적', slot: 'charm', bonus: { mp: 6, mag: 1 }, price: 100 },
  flame_shard: { name: '불꽃 샤드', slot: 'shard', bonus: {}, grants: ['ember'], price: 150 },
  bolt_shard: { name: '번개 샤드', slot: 'shard', bonus: {}, grants: ['spark'], price: 150 },
  mend_shard: { name: '치유 샤드', slot: 'shard', bonus: {}, grants: ['mend'], price: 150 },
  ifrit_shard: { name: '이프리트 샤드', slot: 'shard', bonus: {}, summon: 'ifrit', price: 400 },
  weaver_shard: { name: '직조자 샤드', slot: 'shard', bonus: {}, summon: 'seamweaver', price: 300 },
  gale_dagger: { name: '해풍 단검', slot: 'weapon', bonus: { atk: 9, spd: 1 }, price: 520 },
  sailcloth_vest: { name: '돛천 조끼', slot: 'armor', bonus: { def: 6, hp: 18 }, price: 480 },
  compass_charm: { name: '나침 부적', slot: 'charm', bonus: { spd: 4, mp: 6 }, price: 420 },
  chain_bolt_shard: { name: '연쇄 번개 샤드', slot: 'shard', bonus: {}, grants: ['chain_spark'], price: 600 },
  gale_staff: { name: '해풍 지팡이', slot: 'weapon', bonus: { mag: 9 }, price: 520 },
  archive_blade: { name: '서고 장검', slot: 'weapon', bonus: { atk: 13 }, price: 800 },
  ink_robe: { name: '잉크 로브', slot: 'armor', bonus: { mdef: 8, hp: 24, mp: 6 }, price: 760 },
  wax_seal_charm: { name: '봉랍 부적', slot: 'charm', bonus: { def: 4, mdef: 4 }, price: 700 },
  inferno_shard: { name: '업화 샤드', slot: 'shard', bonus: {}, grants: ['inferno'], price: 950 },
  archive_staff: { name: '서고 지팡이', slot: 'weapon', bonus: { mag: 13 }, price: 800 },
  rift_axe: { name: '균열 도끼', slot: 'weapon', bonus: { atk: 17, spd: -1 }, price: 1150 },
  rift_mail: { name: '균열 갑옷', slot: 'armor', bonus: { def: 10, hp: 34 }, price: 1100 },
  hollow_charm: { name: '공허 부적', slot: 'charm', bonus: { mp: 12, mag: 3 }, price: 1000 },
  chorus_mend_shard: { name: '합창 수선 샤드', slot: 'shard', bonus: {}, grants: ['mass_mend'], price: 1300 },
  rift_staff: { name: '균열 지팡이', slot: 'weapon', bonus: { mag: 17 }, price: 1150 },
  skyway_sword: { name: '하늘길 검', slot: 'weapon', bonus: { atk: 22, spd: 1 }, price: 1600 },
  severed_plate: { name: '절단 방패복', slot: 'armor', bonus: { def: 14, mdef: 8, hp: 44 }, price: 1550 },
  needle_charm: { name: '바늘 부적', slot: 'charm', bonus: { atk: 3, mag: 3, spd: 3 }, price: 1450 },
  needle_rain_shard: { name: '바늘비 샤드', slot: 'shard', bonus: {}, grants: ['needle_rain'], price: 1700 },
  skyway_staff: { name: '하늘길 지팡이', slot: 'weapon', bonus: { mag: 22 }, price: 1600 },
  true_needle: { name: '참바늘', slot: 'weapon', bonus: { atk: 12, mag: 8, spd: 2 }, key: true },
  mist_shard: { name: '안개 샤드', slot: 'shard', bonus: {}, grants: ['mist_slow'], price: 120 },
};
export const SLOT_NAME = { weapon: '무기', armor: '방어구', charm: '부적', shard1: '샤드 1', shard2: '샤드 2' };
export const SKILL_NAME = { ember: '불씨', spark: '스파크', mend: '수선(회복)', mist_slow: '안개늪' };
export const BONUS_NAME = { atk: '공격', mag: '마력', def: '방어', mdef: '마방', hp: 'HP', mp: 'MP', spd: '속도' };
export const describe = (g) => [...Object.entries(g.bonus).map(([k, v]) => `${BONUS_NAME[k]}+${v}`), ...(g.grants ?? []).map((s) => `기술:${SKILL_NAME[s] ?? s}`), ...(g.summon ? [`소환:${g.summon === 'ifrit' ? '이프리트' : '이음의 직조자'}`] : [])].join(' ');
export const initGear = () => ({ owned: {}, equipped: {} });
/** Equip rules: an owned copy can be worn by one character at a time. */
export function used(gs, exceptUnit) { const u = {}; for (const [uid, eq] of Object.entries(gs.equipped)) if (uid !== exceptUnit) for (const id of Object.values(eq)) if (id) u[id] = (u[id] ?? 0) + 1; return u; }
export function setSlot(gs, uid, slot, id) { if (id) { const free = (gs.owned[id] ?? 0) - (used(gs, uid)[id] ?? 0); if (free <= 0 || GEAR[id].slot !== slotType(slot)) return false; } gs.equipped[uid] = { ...(gs.equipped[uid] ?? {}), [slot]: id || null }; return true; }
export function autoEquip(gs, units, goal = 'balanced', locked = {}) { const r = optimize(units, gs.owned, GEAR, { goal, locked }); for (const [uid, eq] of Object.entries(r)) gs.equipped[uid] = eq; return r; }
export { SLOTS, slotType };

/** Shop stock that opens with a part-2 chapter: item id -> flag that unlocks it. */
export const SHOP_UNLOCK = {"gale_dagger": "world_mended", "sailcloth_vest": "world_mended", "compass_charm": "world_mended", "chain_bolt_shard": "world_mended", "gale_staff": "world_mended", "tonic_c7": "world_mended", "mist_c7": "world_mended", "archive_blade": "routes_charted", "ink_robe": "routes_charted", "wax_seal_charm": "routes_charted", "inferno_shard": "routes_charted", "archive_staff": "routes_charted", "tonic_c8": "routes_charted", "mist_c8": "routes_charted", "rift_axe": "glass_thread_taken", "rift_mail": "glass_thread_taken", "hollow_charm": "glass_thread_taken", "chorus_mend_shard": "glass_thread_taken", "rift_staff": "glass_thread_taken", "tonic_c9": "glass_thread_taken", "mist_c9": "glass_thread_taken", "skyway_sword": "memory_recovered", "severed_plate": "memory_recovered", "needle_charm": "memory_recovered", "needle_rain_shard": "memory_recovered", "skyway_staff": "memory_recovered", "tonic_c10": "memory_recovered", "mist_c10": "memory_recovered"};
