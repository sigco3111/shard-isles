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
