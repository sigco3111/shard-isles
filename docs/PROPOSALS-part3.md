# 3부 (ch13~18) 데이터
## 레벨 곡선 (권장, 3부 시작 Lv28 이상)
ch13 28~30, ch14 30~32, ch15 32~34, ch16 34~36, ch17 36~38, ch18 38~41. (2부 ch12는 25~28에서 이어짐)
## 적 7종 (보스 5)
| id | 챕터 | 이름 | 비고 |
|---|---|---|---|
| knot_sprite | 13 | 매듭 정령 | 일반, 마법형 빠름 |
| knot_guardian | 13 | 매듭 수호자 | 보스, 컷신 enemies ['knot_guardian'] |
| reef_warden | 14 | 암초 파수 | 보스 |
| choir_eel | 15 | 합창 뱀장어 | 일반(컷신 x2), 둔화 사용 |
| abyss_prism | 16 | 심연 프리즘 | 보스, 번개 약점/불 저항 |
| pillar_guard | 17 | 기둥 수호병 | 보스, 불 약점/번개 저항 |
| loom_echo | 18 | 직조틀의 잔영 | 최종 보스 |
기존 재사용: void_gull, drowned_void, crystal_husk, unravel_spawn.
신규 적 스킬 9: knot_pull, star_flare, tide_crash, bell_toll, prism_beam, shard_rain, pillar_slam, dawn_weave, loom_lash (mp 0, 상태이상은 기존 slow/poison만).
보스 hp는 보스별로 개별 보정함(1583/2000/1900/1750/1650)이라 챕터 순서대로 단조 증가하지 않음. atk/def/mag는 레벨에 비례.
## 아이템 8종 (전부 key:true, 판매 불가, count 0)
knot_glass, knot_thread, star_chart, tide_lantern, bell_coral, abyss_shard, abyss_core, pillar_thread. 시나리오 개요의 퀘스트·전리품 용도와 대응.
## 스프라이트: s_<적id> 7종 (각 원본 시트의 색조 변경본)
Monsters Creatures Fantasy(고블린/해골), Medieval Warrior, Wizard Pack. 모두 LuizMelo CC0, source 필드에 URL 기록. 화면 애니메이션은 미확인.
## 시뮬 (엔진 atb, 스킬만 쓰는 봇, 6인 중 3인 20조합 평균 승률. 통합 봇은 약 2~3레벨 약하다고 추정되므로 +2~3 해석)
| 보스 | 내 봇 Lv(승률) |
|---|---|
| knot_guardian | 24:30% 26:47% 27:61% 29:76% 31:92% |
| reef_warden | 26:38% 28:49% 29:56% 31:73% 33:89% |
| abyss_prism | 30:33% 32:56% 33:63% 35:76% 37:86% |
| pillar_guard | 32:39% 34:56% 35:60% 37:68% 39:84% |
| loom_echo | 34:33% 36:57% 37:57% 39:79% 41:85% |
일반 조우: knot_sprite x2 Lv26 93%, choir_eel x2 Lv30 77%/Lv32 88%, unravel_spawn x3 Lv34 100%.
목표: 통합 봇이 챕터 권장 하한+1~2에서 근소 승리. 어긋나면 hp ±5% 조정.
## 번역 제안
'매듭 정령':'Knot Sprite','매듭 수호자':'Knot Guardian','암초 파수':'Reef Warden','합창 뱀장어':'Choir Eel','심연 프리즘':'Abyss Prism','기둥 수호병':'Pillar Guard','직조틀의 잔영':'Loom Echo',
'매듭 유리':'Knot Glass','매듭 실':'Knot Thread','별 해도':'Star Chart','조류 등불':'Tide Lantern','종 산호':'Bell Coral','심연 파편':'Abyss Shard','심연 핵':'Abyss Core','기둥 실':'Pillar Thread',
'매듭 당기기':'Knot Pull','별빛 폭발':'Star Flare','밀물 강타':'Tide Crash','조종':'Toll of the Bell','프리즘 광선':'Prism Beam','파편비':'Shard Rain','기둥 내려치기':'Pillar Slam','새벽 짜기':'Dawn Weave','직조 채찍':'Loom Lash'
## 참고
- 개요 "신규 아이템 없음(ch18)": 반영(추가 없음). 엔딩 보상은 데이터 범위 밖.
- 컷신 enemies 필드가 쓰는 id는 모두 존재(knot_guardian, reef_warden, choir_eel, abyss_prism, pillar_guard, loom_echo). loom_echo는 start_boss의 enemies 형식이라 호스트가 boss 그룹 대신 id를 읽을 수 있어야 함.
- 브라우저 실행 미검증.
