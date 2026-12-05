# 게임 개발 참고 스킬 (2026-12-05 설치)

출처: https://github.com/gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0 · LICENSE, NOTICE 함께 보관 · 가져온 시점은 SOURCE_COMMIT.txt)

이 폴더는 게임에 들어가는 코드가 아니라, 게임을 다듬을 때 Claude가 읽는 **참고 문서**예요 (마크다운만 가져왔고 실행 스크립트는 뺐어요).
포켓몬 어드벤처(poke/) · 오픈월드(world/) 작업을 시작할 때 해당 주제의 SKILL.md를 먼저 읽고 작업해요.

| 할 일 | 읽을 문서 |
|---|---|
| 타격감 · 화면 흔들림 · 히트스톱 · 숫자 튀기 | game-feel/SKILL.md |
| 기록 저장 · 백업 · 예전 기록 옮기기(버전) | save-systems/SKILL.md |
| 능력치 · 데미지 식 · 난이도 곡선 · 아이템 등급 | rpg/SKILL.md |
| 메뉴 · HUD · 알림창 정리 | game-ui-ux/SKILL.md |
| 효과음 · 배경음 · 믹싱 | audio-design/SKILL.md |
| 적 AI | game-ai/SKILL.md, ai-behavior-trees-utility-ai/SKILL.md |
| 끝없는 던전(균열) · 랜덤 맵 | roguelike/SKILL.md, procedural-gen/SKILL.md, level-design/SKILL.md |
| 느려질 때 | performance-optimization/SKILL.md |
| 카메라 | camera-systems/SKILL.md |
| 조작(조이스틱 · 터치) | input-systems/SKILL.md |

주의: 문서 안의 코드는 Godot · Unity 예시가 많아요. 우리 게임은 HTML5 캔버스라서 원리(수치 · 순서 · 주의점)만 가져와서 자바스크립트로 옮겨 써요.
