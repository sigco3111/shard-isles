# data/story — 시나리오 패키지 계약 노트

## 소유 경계
- 시나리오 담당(이 패키지): data/story/**, data/cutscenes/**(신규), data/dialogue/ 내 신규 id 파일만.
- 기존 dialogue gunner/wanderer, world/main.json, main.js, i18n, 저장 구조: 통합 담당. 아래는 '제안 텍스트'이며 직접 수정 없음.

## 컷신 계약 (월드 담당 모듈 기준, HANDOFF 이벤트 형식 대신 이 계약 사용)
- 파일: data/cutscenes/<id>.json, { id, skippable, steps[] }. step: dialogue{c ref}|camera|wait|actor|set{flag}|unlock{node}|emit{name,data}|parallel.
- 좌표: 맵 셀 [x,z] 2D로 통일(월드 변환은 호스트). 한 컷신 안에서 차원 혼용 금지. actor id = 맵 npc id 또는 hero.
- 전투: 컷신은 종료 대기 불가 → emit start_boss/start_battle로 넘기고 결과 플래그는 호스트가 설정, 후속 연출은 flag 트리거 컷신으로 분리.
- 플래그: set은 컷신 한곳에서만. 전투 승리 플래그만 호스트 설정(mine_boss_defeated, seam_edge_battle_won).
- 건너뛰기: 모듈이 남은 set/unlock/emit을 순서대로 적용하므로 진행 필수 플래그 보존됨(모듈 동작으로 검증됨).

## 플래그 목록 (이 패키지가 사용)
- harbor_intro_done, mine_gate_seen, mine_enter_seen (컷신 set, 진행 표시)
- seam_edge_battle_won (호스트, harbor_edge 전투 승리)
- seam_edge_mended (harbor_edge_mend 컷신 set → 퀘스트 ch1_mend_edge ready)
- mine_boss_defeated (호스트, 보스 승리) → mine_clear 컷신 트리거
- mine_cleared (mine_clear 컷신 set → fort 해금 공통 플래그)
- 상자 플래그 chest_harbor_shore/chest_mine_n/ore_mine_s: 맵 prop이 소유.

## 다른 담당에게 보내는 제안 (미확정, 확인 후 반영)
1. 통합 담당: world/main.json 링크 잠금 — harbor.links ["mine",{"to":"fort","flag":"mine_cleared"}], mine.links ["harbor",{"to":"gap","flag":"mine_boss_defeated"}], fort.links ["harbor",{"to":"gap","flag":"mine_boss_defeated"}]. 이 스크래치 적용으로 맵 검증기 strict 통과 확인함.
2. 맵 담당: harbor에 이벤트 2개 앵커 추가 — {"id":"harbor_edge","anchor":[13,23],"trigger":{"type":"enter","once":true},"script":"harbor_edge"}, {"id":"harbor_edge_mend","anchor":[13,23],"trigger":{"type":"flag","flag":"seam_edge_battle_won"},"script":"harbor_edge_mend"}.
3. 통합 담당(퀘스트 상태 저장): 퀘스트 파일의 dialogue 상태별 id 매핑 로드, ready_when_flag 필드(제안) 처리.
4. 동료 콘텐츠 담당: 신규 아이템 seamstone(챕터2 보상, 바늘 단련 소재), 신규 동료 miner/knight/thief 수치, 보스 적 id(현재 mine 보스 그룹은 placeholder → mine_boss_intro는 emit start_boss {map,group:'boss'}로 간접 참조해 id 불필요).
5. 통합 담당(동료 합류): mine_gate 컷신 choice index 0(수락) 시 퀘스트 ch1_goblin_cull 시작 + gunner 합류 처리. mine_clear의 emit recruit {character:'miner'} 처리.
6. 에셋: merchant 대사는 초상화 knight 임시 사용(전용 초상화 제안). 해체자 초상화는 ch3~ch4 때 확정.

## manifest.json 추가 필요 (통합 담당)
- dialogue에 merchant, miner, ch1_*, ch2_* id 추가 / world 변경 없음 / cutscenes·story는 로더가 생기면 등록.
