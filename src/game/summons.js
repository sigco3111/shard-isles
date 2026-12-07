// Summon definitions (engine createSummons contract). A summon shard in a shard slot teaches the summon.
export const SUMMONS = {
  ifrit: { id: 'ifrit', name: '이프리트', power: 3.6, mp: 16, kind: 'magic', elem: 'fire', target: 'all', uses: 2 },
  seamweaver: { id: 'seamweaver', name: '이음의 직조자', power: 2.6, mp: 12, kind: 'magic', target: 'all', uses: 3 },
};
export const summonsOf = (equipped = {}, gear = {}) => Object.values(equipped).map((id) => id && gear[id]?.summon).filter(Boolean);
