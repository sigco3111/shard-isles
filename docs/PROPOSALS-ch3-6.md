# 챕터 3~6 데이터 (아이템/적) 연결 제안
## 아이템 (data/items/*.json, 스키마 필수 id/name/target 충족, count 0, "key": true 선택 필드 = 판매 불가 재료)
seamstone(v1), seal_thread(ch4), thread_harbor/thread_mine/thread_fort(ch5), great_needle(ch5 핵심).
README의 "6종"은 seamstone 포함 6종으로 해석함(요청 메시지에는 5개 id가 나열됨).
- 상점은 price 가 있는 아이템만 판매하도록 하고 key:true 는 판매·버리기 제외 필요(통합 담당).
- great_needle은 gear 형식 제안. gear.js 는 직접 수정하지 않음. GEAR에 아래 한 줄 추가 제안(price 없음, 상점 목록 제외):
  great_needle: { name: '대바늘', slot: 'weapon', bonus: { atk: 6, mag: 4, spd: 1 }, key: true },
  지급은 컷신 atelier_forge 이후 give_item great_needle(+ gear owned 에도 반영). 재료 소비(seamstone, seal_thread, thread_* 3종)는 호스트 처리.
## 적
- fort 야습: void_raider(since3), void_brute(보스급, boss:true). 스프라이트 없음(기존 void_sprite와 같은 방식). 전용 공백 스프라이트 에셋 필요, 없으면 e_skeleton 임시.
- seal 파수: seal_sentinel, seal_archivist (e_skeleton 사용, 불 약점, 번개 저항).
- 최종: unraveler(boss, since 6), 스프라이트 e_unraveler = lm_wz 색조 변경본(Wizard Pack CC0 https://luizmelo.itch.io/wizard-pack). 단일 보스, 다단계 연출은 엔진 미지원.
- 신규 적 스킬 4: unravel_cut, seam_tear, thread_sever, seal_ward.
- lode_warden(v3), 그 외 since 값은 시나리오 제안값.
- 동료 knight(ch3)/thief(ch4)는 v2에 이미 포함. 합류 컷신의 recruit 연결만 필요.
## 번역 제안
'이음석':'Seamstone','봉인 실':'Seal Thread','항구의 실':'Harbor Thread','광맥의 실':'Lode Thread','요새의 실':'Bastion Thread','대바늘':'Great Needle',
'공백 야습자':'Void Raider','공백 거수':'Void Brute','봉인 파수병':'Seal Sentinel','봉인 기록자':'Seal Archivist','해체자':'The Unraveler','부식된 광맥 파수꾼':'Corroded Loadwarden',
'올 풀기':'Unravel Cut','이음 찢기':'Seam Tear','실 끊기':'Thread Sever','봉인 수호':'Seal Ward'
## 밸런스 시뮬 (엔진 atb+auto, 장비·아이템 없음, 40회, 레벨 보정 hp/atk 등 +12%/Lv)
- fort 야습자2+거수 vs 5인 Lv5: 30/40
- seal 파수병2+기록자 vs 6인 Lv8: 34/40
- 해체자 vs 6인 Lv12: 34/40, Lv8: 0/40 (레벨 권장 구간 확인용)
- 실제 브라우저 실행·화면은 미검증. 색조 변경 스프라이트는 화면 미확인.
