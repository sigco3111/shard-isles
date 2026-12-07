// English UI layer: Korean source strings are replaced in DOM text when the language is 'en'.
// Longest keys first so phrases win over their parts.
const D = {
  '수선공 견습생': 'Repair Apprentice', '수선공 견습': 'Repair Appr.', '사냥꾼 소녀에게 보고': 'report to Huntress Girl', '사냥꾼 소녀': 'Huntress Girl', '떠돌이 마법사': 'Wandering Mage', '떠돌이 마법': 'Wandering Mage',
  '고블린': 'Goblin', '해골 병사': 'Skeleton Soldier', '공백 정령': 'Void Wisp', '공백 가르기': 'Void Rend', '대수선': 'Grand Repair', '바늘 베기': 'Needle Slash', '수선(회복)': 'Mend (Heal)', '불씨': 'Ember', '스파크': 'Spark', '안개 늪': 'Mist Marsh',
  '연발 사격': 'Volley', '일점 관통': 'Pinpoint Pierce', '조준 사격': 'Aimed Shot', '마력약': 'Ether', '불사조 깃': 'Phoenix Down', '회복약': 'Potion',
  '퀘스트 완료! 골드 150, EXP 60': 'Quest complete! 150 gold, 60 EXP', '퀘스트 고블린 처치': 'Quest: Defeat Goblins', '퀘스트 수락': 'Quest accepted', '파티 전원 회복': 'Party fully healed', '레벨 업!': 'Level up!',
  '전투 위임 설정': 'Auto-Battle Settings', '캐릭터별 (직접 조작)': 'Per character (manual)', '회복 기준 HP': 'Heal below HP', '위임 설정': 'Auto Settings', '위임 켬': 'Auto ON', '위임 끔': 'Auto OFF', '소리 켬': 'Sound ON', '소리 끔': 'Sound OFF',
  '효과 높음': 'FX High', '효과 낮음': 'FX Low', '효과 끔': 'FX Off', '탭하여 계속': 'Tap to continue', '도망 실패': 'Escape failed', '도망쳤다': 'Escaped', '전멸...': 'Defeated...', '승리!': 'Victory!',
  '한계돌파: ': 'Limit: ', '한계돌파': 'Limit Break', '약점 우선': 'Weakness first', 'HP 낮은 적': 'Lowest HP foe', '낮은 적': 'Lowest HP foe', '높은 적': 'Highest HP foe', '위급할 때만': 'Emergency only', '위기일 때만': 'Emergency only', '필요할 때': 'When needed', '찰 때마다': 'When ready',
  '아껴 쓰기': 'Conserve', '쓰지 않기': 'Never', '마음껏': 'Free', '밀릴 때': 'When losing', '안 함': 'Never', '무작위': 'Random', '보통': 'Normal',
  '수선 바늘': 'Sewing Needle', '황동 지팡이': 'Brass Staff', '덧댄 조끼': 'Patched Vest', '안개 망토': 'Mist Cloak', '바람 부적': 'Wind Charm', '샤드 부적': 'Shard Charm',
  '추천 장비로 한 번에': 'Auto-equip best gear', '공격 중심': 'Attack focus', '방어 중심': 'Defense focus', '방어구': 'Armor', '무기': 'Weapon', '부적': 'Charm', '없음': 'None', '장비': 'Equipment', '공격+': 'ATK+', '마력+': 'MAG+', '방어+': 'DEF+', '마방+': 'MDEF+', '속도+': 'SPD+',
  '불꽃 샤드': 'Flame Shard', '번개 샤드': 'Bolt Shard', '치유 샤드': 'Mend Shard', '안개 샤드': 'Mist Shard', '샤드 1': 'Shard 1', '샤드 2': 'Shard 2', '기술:': 'Skill: ', '안개늪': 'Mist Marsh',
  '이프리트 샤드': 'Ifrit Shard', '직조자 샤드': 'Weaver Shard', '이프리트': 'Ifrit', '이음의 직조자': 'Seam Weaver', '소환': 'Summon', '소환!': 'Summon!', '소환:': 'Summon: ', '회': 'x',
  '광부 방패수':'Miner Shieldbearer','항구 도적 겸 항해사':'Harbor Rogue and Navigator','요새 기사':'Bastion Knight','곡괭이 내려치기':'Pick Strike','진동':'Tremor','돌더미 방벽':'Rubble Wall','낙반':'Cave-In','단검 난무':'Dagger Flurry','독침':'Poison Dart','순풍':'Tailwind','폭풍 속 일격':'Strike in the Storm','방패 강타':'Shield Bash','진영 회복':'Rally Heal','성채의 함성':'Bastion Cry','철벽 돌격':'Ironwall Charge','돌팔매':'Rock Throw','녹슨 칼날':'Rusty Blade','내려찍기':'Smash Down','뼈 흔들기':'Bone Rattle','방패 밀치기':'Shield Shove','공백 파동':'Void Pulse','고블린 굴착꾼':'Goblin Digger','고블린 약탈꾼':'Goblin Raider','고블린 두목':'Goblin Chief','해골 방패병':'Skeleton Shieldman','해골 주술사':'Skeleton Caller','해골 대장':'Skeleton Captain',
  '부식된 광맥 파수꾼':'Corroded Lode Warden','이음석':'Seamstone',
  '골드': 'Gold', '행상인': 'Merchant', '보유': 'Owned', '새 게임': 'New Game', '닫기': 'Close', '뒤로': 'Back', '공격': 'Attack', '기술': 'Skills', '아이템': 'Items', '방어': 'Defend', '도망': 'Flee', '대상': 'Target',
  '균형': 'Balanced', '절약': 'Frugal', '총력': 'All-out', '안전': 'Safe', '둔화': 'Slow', '가속': 'Haste', '해제:': 'End:', '실패': 'Failed', '독': 'Poison', '낮음': 'Low', '높음': 'High', 'MP 사용': 'MP use', '사용': 'Use', '효과': 'FX', '위임': 'Auto', '이음': 'Link', '이동 가능': 'Walkable',
};
const keys = Object.keys(D).sort((a, b) => b.length - a.length);
const HANGUL = /[가-힣]/;
const tr = (s) => { let o = s; for (const k of keys) if (o.includes(k)) o = o.split(k).join(D[k]); return o; };
export function enableEnglish() {
  const fix = (n) => { if (n.nodeType === 3) { if (HANGUL.test(n.data)) { const t = tr(n.data); if (t !== n.data) n.data = t; } } else if (n.childNodes) n.childNodes.forEach(fix); };
  const mo = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); } });
  mo.observe(document.body, { childList: true, characterData: true, subtree: true }); fix(document.body);
}
export { tr };
