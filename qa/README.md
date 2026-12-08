# touch QA bot (uncommitted work-in-progress)

브라우저 터치 QA 봇. 390x844 터치 전용 입력, 관찰 훅은 읽기 전용.

- bot.mjs: 코어 러너. 검출기: nav-automove(안내 자동이동), hud-undefined, zero-reward(전투 보상 0), chain-encounter(연속 인카운트, 12칸 그레이스 기준), exit-blocked(출구 예 후 이동 없음), dlg-loop, stuck(45초 무진행), goal.
- scenarios.mjs: mine-new(새 게임→고블린 claim), gap-nav(구 세이브→틈섬 보스 컷신), void-reward(틈섬 배회→전투 보상).
- 실행: 게임 루트에서 `npx vite --port 4173 &` 후 `node qa/scenarios.mjs <이름>`. playwright는 /tmp/node_modules에서 import(절대경로) — 이식 시 의존성 정리 필요.
- 결과: /tmp/touchbot/results/<이름>.jsonl + qa-report-touch.jsonl(데이터 QA와 동일 스키마: scenario/checks[{id,level,where,msg,pass}]/pass/screenshot).
- 알려진 봇 한계: 맵 전환이 전체 페이지 내비게이션이라 재접속 로직에 의존; 스폰-인접 출구에서 autoExit 90초 윈도우와 상호작용으로 핑퐁 가능(아래 후보 버그).
