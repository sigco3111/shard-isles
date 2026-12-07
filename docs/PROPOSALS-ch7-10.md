# 챕터 7~10 확장 데이터 (제안). 테마명과 챕터 수는 시나리오·월드 담당 확정 전 임시값.
## 레벨 곡선 (3인 파티, 장비·아이템 없음 기준 시뮬. 장비를 사면 쉬워지므로 이 값은 하한)
| 챕터 | 권장 Lv | 임시 테마 | 일반 적 | 보스 |
|---|---|---|---|---|
| 7 | 13~16 | 해풍 군도 | c7_a~e | c7_boss 폭풍 선장 |
| 8 | 16~19 | 잠긴 서고 | c8_a~e | c8_boss 봉인 서고지기 |
| 9 | 19~22 | 공백 균열대 | c9_a~e | c9_boss 균열의 군주 |
| 10 | 22~25 | 끊긴 하늘길 | c10_a~e | c10_boss 끊긴 하늘의 장군 |
기존 해체자(ch6 최종, Lv12)와 이어지는 곡선. 이전 챕터는 Lv3~12.
## 적 (챕터당 5종 + 보스 1, 스킬 3종 + 아군 샤드 스킬 1)
- 스탯 공식(레벨 L=권장 중간값): 일반 hp=(40+14L)*0.5*역할배율, atk=(6+2L)*0.65*배율, 보스 hp 7배 기준. 전부 data/enemies/c<N>_*.json 에 확정값으로 있음.
- 해골형은 불 약점/번개 저항, 고블린형 일부 번개 약점. 아군은 fire/lightning만 있어 그 속성만 사용.
- 적 전용 스킬 12개(mp 0), 상태이상은 기존 slow/poison만.
## 아군 샤드 스킬 (챕터당 1, 샤드 아이템이 grants)
chain_spark(ch7 번개 전체), inferno(ch8 불 전체), mass_mend(ch9 전체 회복, target allies), needle_rain(ch10 물리 전체).
## 소모품 (data/items, 챕터당 2) 와 장비 (data/gear-additions.js.txt, 챕터당 5)
- 소모품 hp/mp 회복량과 가격은 파일에 있음(ch7 회복 약 158 hp 등 레벨 비례). 장비 20종은 GEAR 형식, 샤드 4종 포함.
- 상점 제안: data/shop-proposal.json (챕터 진입 시 해당 챕터 목록 추가, 이전 상품 유지). 드롭은 엔진 미지원이라 제안 안 함.
## 스프라이트 (기존 시트 색조 변경, 라이선스 기록)
- e_goblin_c7~10, e_skeleton_c7~10: LuizMelo Monsters Creatures Fantasy, CC0, 작가 페이지에서 상업 사용 허용 확인 https://luizmelo.itch.io/monsters-creatures-fantasy
- lm_mw_boss7~10: LuizMelo Medieval Warrior Pack, CC0 https://luizmelo.itch.io/medieval-warrior-pack
- 각 data/sprites/*.json 의 source 에 기록. 저장소의 조립본이 원본 zip과 같은지는 미대조. 색조 변경 5장(샘플)은 렌더 확인함(구별 가능), 전체 프레임 애니메이션 화면은 미확인. 이전에 보낸 e_unraveler 는 의도(어두운 붉은색)와 달리 녹색 계열로 나옴, 외형 확정 전 교체 가능.
## 번역 제안: data/tr-en.txt (i18n D 사전에 붙여넣기)
## 시뮬 (엔진 atb+auto, 6인 중 3인 20조합 x 8회, 수동 플레이·아이템 사용 없음)
- 권장 하한 레벨 일반전: ch7 60%, ch8 86%, ch9 80%, ch10 53%. 중간 레벨: 74~98%.
- 보스: 권장 상한 레벨 ch7 90%, ch8 97%, ch9 97%, ch10 48% / 하한 레벨 59%, 72%, 72%, 28%.
- ch10은 의도적으로 가장 어려움(장비 보강 전제). 쉽게 하려면 ch10 적 hp 0.5 계수를 0.45로.
- 실제 브라우저·실기기 미검증. 챕터 7 이후 수는 요청 기준 4개 챕터(7~10)만 준비했고 이후 확장은 같은 공식으로 생성 가능.
