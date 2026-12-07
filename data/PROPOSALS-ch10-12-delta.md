# ch10~12 변경분
- 적: unravel_spawn(풀림의 파편, since 12, 스프라이트 e_skeleton_c10 기존 색조본). 3마리 조우 3인 파티 Lv25 승률 83%, Lv28 92% (장비·아이템 없음, 20조합 x 8회).
- 아이템(판매 불가 key:true): true_needle, old_bobbin, shard_debris, first_thread_scrap. 컷신 give_item id와 일치(true_needle 확인).
- true_needle gear 제안(gear.js 직접 수정 안 함): true_needle: { name: '참바늘', slot: 'weapon', bonus: { atk: 12, mag: 8, spd: 2 }, key: true }. 앞서 제안한 great_needle(atk6 mag4 spd1)의 재단련 결과로 대바늘을 대체. 재료는 crystal_thread + great_needle 제안, 소비 처리는 호스트.
- 기존 loom_warden, the_unraveling 그대로. spire 시련 3 전투 [loom_warden, drowned_void, crystal_husk]는 모두 존재하는 id. 시련 1 [loom_warden x2]도 존재.
- 번역 제안: '풀림의 파편':'Unraveling Shard','참바늘':'True Needle','낡은 실패':'Old Bobbin','샤드 잔해':'Shard Debris','첫 올 조각':'First Thread Scrap'
- 시나리오 개요 v2가 요구한 ch10 시련 2 puzzle emit(trial_puzzle)은 전투 데이터 범위 밖이라 통합 담당 확인 필요.
