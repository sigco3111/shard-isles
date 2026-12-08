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
  '해적 고블린': 'Pirate Goblin', '돛줄 고블린': 'Rigging Goblin', '폭풍 해골': 'Storm Skeleton', '닻 해골병': 'Anchor Skeleton', '갈매기 정령': 'Gull Wisp', '폭풍 선장': 'Storm Captain', '공백새': 'Void Gull', '서고 해골 서기': 'Archive Skeleton Scribe',
  '먼지 골렘병': 'Dust Golem', '잉크 고블린': 'Ink Goblin', '책갈피 도둑': 'Bookmark Thief', '봉랍 파수': 'Wax Seal Warden', '봉인 서고지기': 'Seal Archive Keeper', '봉인 기록자': 'Seal Archivist', '봉인 파수병': 'Seal Sentinel', '봉인 수호': 'Seal Ward',
  '결정 허물': 'Crystal Husk', '결정 파수': 'Crystal Warden', '균열 고블린': 'Rift Goblin', '균열 해골': 'Rift Skeleton', '공백 순례자': 'Void Pilgrim', '틈새 약탈자': 'Crevice Raider', '틈새 감시자': 'Crevice Watcher', '균열의 군주': 'Rift Lord',
  '물에 잠긴 공백': 'Drowned Void', '합창 뱀장어': 'Choir Eel', '심연 프리즘': 'Abyss Prism', '암초 파수': 'Reef Warden', '공백 거수': 'Void Brute', '공백 야습자': 'Void Raider', '끊긴 올 병사': 'Severed Strand Soldier', '늘어진 올 고블린': 'Frayed Strand Goblin',
  '해체자의 사도': 'Apostle of the Unraveler', '올 사냥꾼': 'Strand Hunter', '허공 기수': 'Void Rider', '끊긴 하늘의 장군': 'General of the Severed Sky', '방직 수호자': 'Loom Warden', '매듭 수호자': 'Knot Guardian', '매듭 정령': 'Knot Sprite', '매듭꾼의 심장': 'Knotter Heart',
  '날줄 도깨비': 'Warp Imp', '날줄 악귀': 'Warp Devil', '옷감 공포': 'Cloth Horror', '갈대 올가미': 'Reed Snare', '기둥 수호병': 'Pillar Guard', '마모 좀벌레': 'Fray Mite', '마모 덩어리': 'Fray Lump', '실패 골렘': 'Spool Golem',
  '솔기지기': 'Seam Keeper', '마모의 화신': 'Fray Avatar', '풀림의 파편': 'Unravel Spawn', '풀림': 'The Unraveling', '해체자': 'Unraveler', '직조틀의 잔영': 'Loom Echo', '얽힘 실먼지': 'Tangle Wisp', '얽힘 티끌': 'Tangle Mote',
  '닻 내리찍기': 'Anchor Drop', '스콜': 'Squall', '조종': 'Bell Toll', '밀물 강타': 'Tide Crash', '먹물 번짐': 'Ink Blot', '먼지 폭풍': 'Dust Storm', '쪽 베기': 'Page Cut', '차가운 가위질': 'Cold Snip',
  '균열 물기': 'Rift Bite', '균열 쇄도': 'Rift Surge', '공허의 손길': 'Hollow Touch', '프리즘 광선': 'Prism Beam', '별빛 폭발': 'Star Flare', '절단 호': 'Severing Arc', '직조 채찍': 'Loom Lash', '직조틀 파편': 'Loom Shred',
  '매듭 당기기': 'Knot Pull', '매듭 묶기': 'Knot Bind', '매듭 바늘질': 'Needle Stitch', '실 끊기': 'Thread Sever', '날줄 끊기': 'Strand Snap', '날줄 돌풍': 'Warp Gust', '옷감 질식': 'Swath Smother', '옷감 파도': 'Cloth Wave',
  '갈대 채찍': 'Reed Whip', '기둥 내려치기': 'Pillar Slam', '마모 가루날림': 'Fray Dust', '마모의 포효': 'Fray Howl', '심장 조이기': 'Heart Squeeze', '얽힘 조이기': 'Tangle Squeeze', '풀린 올의 울음': 'Frayed Wail', '실 풀기': 'Unspool',
  '올 풀기': 'Unravel Cut', '솔기 찢기': 'Seam Rend', '이음 찢기': 'Seam Tear', '새벽 짜기': 'Dawn Weave', '바늘비': 'Needle Rain', '파편비': 'Shard Rain', '연쇄 스파크': 'Chain Spark', '업화': 'Inferno',
  '합창 수선': 'Mass Mend', '돌풍 베기': 'Gale Slash', '항구의 실': 'Harbor Thread', '광맥의 실': 'Lode Thread', '요새의 실': 'Fort Thread', '봉인 실': 'Seal Thread', '결정 실': 'Crystal Thread', '기둥 실': 'Pillar Thread',
  '매듭 실': 'Knot Thread', '첫 올 조각': 'First Thread Scrap', '풀린 올': 'Loose Thread', '새벽의 끝올': 'Dawn End', '날줄 가닥': 'Warp Strand', '유리 꽃잎': 'Glass Petal', '하늘길 부표': 'Sky Buoy', '기억 조각': 'Memory Fragment',
  '기억 옷감': 'Memory Swath', '침몰 유품': 'Sunken Relic', '낡은 실패': 'Old Bobbin', '거울 실패': 'Mirror Spool', '쌍둥이 보빈': 'Twin Bobbin', '쌍실 매듭': 'Twin Knot', '별 조각': 'Star Fragment', '별 부스러기': 'Star Shard',
  '별 해도': 'Star Chart', '조류 등불': 'Tide Lantern', '종 산호': 'Bell Coral', '심연 파편': 'Abyss Shard', '심연 핵': 'Abyss Core', '매듭 유리': 'Knot Glass', '매듭 바늘': 'Knot Needle', '매듭 부적': 'Knot Charm',
  '침묵 표식': 'Hush Token', '갈대 매듭': 'Reed Knot', '마모 섬유': 'Fray Fiber', '솔기 분필': 'Seam Chalk', '보급 상자': 'Supply Crate', '대바늘': 'Great Needle', '참바늘': 'True Needle', '습지 솜털': 'Marsh Down',
  '샤드 잔해': 'Shard Debris', '해풍 회복약': 'Gale Potion', '해풍 마력약': 'Gale Ether', '서고 회복약': 'Archive Potion', '서고 마력약': 'Archive Ether', '균열 회복약': 'Rift Potion', '균열 마력약': 'Rift Ether', '하늘길 회복약': 'Skyway Potion',
  '하늘길 마력약': 'Skyway Ether',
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
