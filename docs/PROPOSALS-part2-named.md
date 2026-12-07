# 시나리오 ch7~12 맞춤 데이터 (앞서 보낸 ch7-10 확장 패키지 c7_*~c10_* 위에 추가)
앞의 c7_a~e 등은 임의 조우용 풀로 유지, 이번 파일은 시나리오가 요구한 정확한 id.
## 적 (data/enemies)
| id | 챕터(since) | 이름 | 기반 | 비고 |
|---|---|---|---|---|
| void_gull | 7 | 공백새 | c7_b 계열(빠름 spd10, 번개 약점) | 스프라이트는 e_goblin_c7 색조본, 새 형태 스프라이트 없음 |
| crystal_husk | 8 | 결정 허물 | c8_c 계열(방어 높음, 번개 약점/불 저항) | e_skeleton_c8 |
| drowned_void | 9 | 물에 잠긴 공백 | c9_d 계열(마법형) | e_goblin_c9 |
| crystal_warden | 8 보스 | 결정 파수 | c8_boss | lm_mw_boss8. 시나리오 보스 group 'boss' 가 이 id를 가리키게 연결 필요 |
| loom_warden | 10 | 방직 수호자 | c10_c ×강화 | spire 시련 전투용 |
| the_unraveling | 12 보스 | 풀림 | c10_boss 기반 | sprite e_unraveler(기존), 단일 보스 |
routes_storm 전투(void_gull x2 + void_sprite)의 void_sprite는 기존 id 그대로.
## 아이템 (모두 key:true 판매 불가, count 0)
sky_buoy, crystal_thread, glass_petal, memory_fragment, sunken_relic. 컷신의 give_item id와 일치(crystal_thread, memory_fragment, seamstone 확인). ch10 참바늘 재단련 재료는 crystal_thread + seamstone(+ 대바늘) 제안, 재단련 결과 아이템 id(true_needle)는 시나리오 확정 후 추가.
퀘스트 보상 items ["ether"]는 기존 아이템과 일치.
## 레벨 곡선 (권장)
ch7 13~16, ch8 16~19, ch9 19~22, ch10 22~25, ch11 무전투(25), ch12 25~28. 1부 ch1 1~3, ch2 3~5, ch3 5~7, ch4 7~9, ch5 9~11, ch6 11~13(해체자는 Lv12 기준).
## 시뮬 (3인 파티 20조합 x 8회, 장비·아이템·수동 없음, 평균 승률)
공백새 3 Lv13 68% / Lv16 95%, 결정 허물 3 Lv16 92%, 결정 파수 Lv16 84% / Lv19 99%, 물에 잠긴 공백 3 Lv19 95%, 방직 수호자 2 Lv22 96%, 풀림 Lv25 42% / Lv28 66% (6인 Lv25 100%).
ch12 보스는 3인 파티 기준 약간 어렵고 6인 전원 편성 시 쉬운 편. 6인 편성 시 hp를 1.4배로 올리는 선택지가 있음(요청 시 수치 제공).
## 번역 제안
'공백새':'Void Gull','결정 허물':'Crystal Husk','물에 잠긴 공백':'Drowned Void','결정 파수':'Crystal Warden','방직 수호자':'Loom Warden','풀림':'The Unraveling',
'하늘길 부표':'Sky Buoy','결정 실':'Crystal Thread','유리 꽃잎':'Glass Petal','기억 조각':'Memory Fragment','침몰 유품':'Sunken Relic'
## 미검증
브라우저 실행·화면, 색조 변경 스프라이트의 프레임 애니메이션 확인 안 함. 라이선스는 이전 패키지와 동일(LuizMelo CC0).
