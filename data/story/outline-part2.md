# 샤드 아일즈 2부 개요 (ch7~12) — 전부 창작 [제안]

1부(ch1~6) 완결 후, 엔딩에서 본 먼 섬들의 풀림을 쫓아 항구 도적의 하늘길로 먼 조각군으로 간다. 해체자의 잃은 섬과 최초의 바늘질 기원을 밟는 이야기. 플레이어 동료는 확정 6인 유지, 새 인물은 NPC만.
볼륨 산정: 1부 3~5h + 2부 챕터당 2.5~4h(사이드 2개씩) + ch12 이후 반복 콘텐츠('오늘의 풀림' 일일 수선) ≈ 30h.

- ch7 먼 바다의 항로 (routes, dungeon): 항로 측량, 공백새, 도적의 항해사 면모. 완료 플래그 routes_charted.
- ch8 유리 꽃밭 섬 (glassbloom, dungeon): 결정화된 이음, 결정 실 수확, 결정 파수 보스. 완료 플래그 glass_thread_taken.
- ch9 가라앉은 섬 (sunken, dungeon): 해체자의 기억 조각 3개, 동기 확인. 완료 플래그 memory_recovered.
- ch10 방직공의 탑 (spire, dungeon): 세 시련, 참바늘 재단련. 완료 플래그 true_needle_forged.
- ch11 해체자의 이음 (refuge, town): 무전투 회유 챕터, 사람을 기우는 수선. 완료 플래그 unraveler_mended.
- ch12 최초의 이음 (loomdeep, dungeon): 2부 최종 보스 '풀림', 최초의 이음 수선, emit ending {chapter:'ch12'}. 완료 플래그 first_seam_mended.

이번 전달: ch7~9 완전 구현(대사·컷신·퀘스트, ch2~6 v2와 같은 형식). ch10~12는 개요 확정 후 같은 방식으로 이어서 구현.

## ch7~9 필요 목록 (별도 요청분)
- 신규 맵/노드(맵 담당): routes, glassbloom, sunken (모두 dungeon). 앵커: routes=waypoint_a/b/c·항로 중간·배, glassbloom=결정 광맥(crystal_vein), sunken=기억 조각 1/2/3.
- 신규 적(콘텐츠 담당): void_gull, crystal_husk, drowned_void, glassbloom 보스(결정 파수, group 'boss' 간접 참조).
- 신규 아이템(콘텐츠 담당): sky_buoy, crystal_thread, glass_petal, memory_fragment, sunken_relic.
- 초상화: ch7~9는 신규 없음(기존 6인 재사용).
- 월드 잠금(통합 담당): routes {locked, unlock.flags ['world_mended'], links ['harbor','glassbloom']}, glassbloom {unlock.flags ['routes_charted'], links ['routes','sunken']}, sunken {unlock.flags ['glass_thread_taken'], links ['glassbloom']}. harbor.links에 'routes' 추가.
- 호스트 플래그: routes_storm_won, glass_warden_defeated (모두 winFlag로 명시됨), ch7_quest_claimed.

## ch10~12 구현 완료 (이번 전달분)
- ch10 방직공의 탑(spire): 메인 세 시련(reach 3 + ready=spire_trials_done 호스트 집계 플래그 제안), 시련 1/3 전투(winFlag spire_trial_1_won/3_won), 시련 2도 전투(trial_puzzle은 통합에서 미채택, start_battle {enemies:['loom_warden'], winFlag:'spire_trial_2_won'}). spire_forge에서 true_needle + true_needle_forged. 사이드 2(파수 처치, 실타래 수집).
- ch11 해체자의 이음(refuge, town, 무전투): talk x3 메인, refuge_confession(talk 트리거) → 퀘스트 → refuge_mend(수령 시 호스트 ch11_quest_claimed → set unraveler_mended). 사이드 1개만 포함(전투 없는 챕터 성격) + 잔해 정리.
- ch12 최초의 이음(loomdeep): 잠금 true_needle_forged + unraveler_mended. 최종 보스 winFlag loomdeep_boss_defeated → loomdeep_mend(skippable false, set first_seam_mended, emit ending {chapter:'ch12'}). 사이드 2.

## ch10~12 필요 목록
- 신규 맵/노드(맵 담당): spire(dungeon, zone trial_floor_1/2/3·화로), refuge(town, npc unraveler), loomdeep(dungeon, zone seam_depths·최심층).
- 신규 적(콘텐츠 담당): loom_warden, unravel_spawn, 2부 최종 보스 '풀림'(loomdeep group 'boss').
- 신규 아이템: true_needle, old_bobbin, shard_debris, first_thread_scrap.
- 초상화: weaver 신규 제안(임시 miner), unraveler는 임시 wanderer 유지.
- 월드 잠금(통합 담당): spire unlock.flags ['memory_recovered'] links ['sunken','refuge'], refuge unlock.flags ['true_needle_forged'] links ['spire','loomdeep'], loomdeep unlock.flags ['true_needle_ready'] links ['refuge'] (결합 플래그: refuge_mend 컷신이 true_needle_forged+unraveler_mended 충족 시점에 설정). sunken.links에 'spire' 추가.
- 호스트 플래그: spire_trial_1/2/3_won(winFlag), spire_trials_done(호스트가 reach 완료로 설정), loomdeep_boss_defeated(winFlag), ch10/ch11_quest_claimed.
