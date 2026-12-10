# 게임 효과음 목록 (attack 저장소 공용) — 2026-12-10

모든 게임(포켓 나이츠 knights, 포켓몬 어드벤처 poke, 제미타, 단어 게임 등)에서 같이 써요.
경로: `poke/sfx/<이름>.mp3` (knights 에서는 `../poke/sfx/`), 모두 mono 96k mp3, 소리 크기 맞춤(평균 -20dB).
숫자가 붙은 것은 같은 소리의 후보(ElevenLabs 가 4개씩 만듦), 숫자 없는 것이 지금 게임에 쓰는 기본값.

## el_* — ElevenLabs 로 유종호 님이 만든 소리 (12/10)
| 이름 | 무엇 | 쓰는 곳 |
|---|---|---|
| el_click (1~4 el_tclick, el_click2·3) | 부드러운 클릭 | 나이츠 메뉴 누르기 |
| el_pop, el_bpop1~4, el_cpop1~4, el_mpop1~4 | 뽁 / 거품 / 마법 뽁 | 나이츠 확인 · 단어 게임 |
| el_spark1~4, el_coin(1~4) | 반짝 줍기 · 동전 | 나이츠 골드 |
| el_lvup(1~4) | 경쾌한 마림바 상승 | 나이츠 레벨 업 |
| el_win(3·4), el_lose(2·4), el_fanfare2, el_grand1·3, el_triumph2, el_sad1 | 승리 · 패배 · 팡파레 | 나이츠 승리/패배 |
| el_burn(1~4) · el_poison(1~4) · el_para(1~4) · el_ice(a1~4,b1~4) · el_dizzy(1,2,4) | 화상 · 독 · 감전 · 빙결 · 기절 | 나이츠 상태이상 |
| el_heal(1~4) · el_aura(1,4) | 회복 · 버프 | 나이츠 회복/응원 기술 |
| el_faint(3·4) | 쓰러짐 | 나이츠 KO |
| el_charge(1~4) · el_sword(1~4) | 궁극기 기 모으기 · 칼 연타 | 나이츠 궁극기 |
| el_card(1), el_slap1~4 · el_reveal(1~4) · el_gate3·4 | 카드 · 전설 등장 · 돌문 | 나이츠 소환 |
| el_punch1·4, el_poof3, el_thump1~4, el_thud2, el_boing1~3, el_bomb2 | 타격 · 펑 · 쿵 · 띠용 · 폭탄 | (아직 안 씀) |
| el_vball1~4, el_spike1·3·4 | 배구공 · 강스파이크 | (제미타 배구용, 아직 안 씀) |
| el_wood1~4, el_piece2~4 | 나무 말 놓기 | (장기용, 아직 안 씀) |
| el_combo1~4, el_block1~4, el_candy2, el_correct4, el_special4 | 타일 게임 콤보 · 블록 · 정답 · 특수 | (단어 게임용, 아직 안 씀) |
| el_bell1·3, el_tick1~4, el_chime3, el_chime_b1~4, el_rise3, el_two1~4, el_ding1~3, el_beep3, el_alarm4, el_drama3, el_whoosh1·2, el_swoosh1~4 | 종 · 시계 · 차임 · 딩동 · 휙 | (아직 안 씀) |

## k2_* — 무료(CC0) 타격음 · 타입 소리 (Kenney, untamedpixels) — 출처 CREDITS.txt
k2_<타입>(FIRE 등 18개) 기술 첫 방 · k2_h1~5 펀치 · k2_s1~3 칼 · k2_m1~3 쇠 · k2_g1~3 유리 · k2_r1~2 돌 · k2_fin 마무리 · k2_boom 폭발

## 원래 있던 소리
explosion, splash, zap, leaf, … (예전 소리, 대부분 안 씀)
