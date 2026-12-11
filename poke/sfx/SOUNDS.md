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

## kh_* · kz_* — 격투 타격음 (12/10, 여러 소리를 겹쳐 세게 만든 것) — 지금 나이츠 · 어드벤처 전투에 씀
| 이름 | 무엇 | 쓰는 곳 |
|---|---|---|
| kh_light / kh_mid / kh_heavy | 약한 · 중간 · 강한 타격 | 기본 공격 · 기술 첫 방 · 연타 마지막 · 궁극기 첫 방 |
| kh_crit | 치명타 | 치명타 |
| kh_combo | 연타 한 방 | 연타 (물리) |
| kh_slash, kz_slash1·2 | 칼 타격 | 연타 (악 · 벌레 · 강철 · 드래곤 · 비행 · 풀) |
| kz_mhit1~4 | 마법 피격(짧게) | 연타 (불 · 물 · 전기 · 얼음 · 에스퍼 · 고스트 · 페어리 · 독) |
| kz_fire / kz_ice / kz_elec / kz_orb | 쏘기(불덩이 · 얼음 조각 · 번개 · 마법 구슬) | 멀리서 쏘는 기술 시작 |
| kz_shield | 방패 막기 | 보호막으로 막음 |
| el_gulp1 | 꿀꺽 | 어드벤처 상처약 |

## 12/10 오후에 더 받은 el_* (원본, 길이 그대로)
el_bat2~4 방망이 · el_mallet1 · el_heavy4 · el_crit4 · el_shield1~4 · el_mhit1~4 · el_slash1~4 · el_hslash1~4 · el_dual0~4 · el_sword1~4 ·
el_cast1~4 · el_fball1~4 · el_ishard1~4 · el_ispear1~4(1b) · el_icrush3·4 · el_bolt1~4 · el_orb1~4 · el_pcombo/scombo/mcombo1~4 · el_gulp1~4, gulpb2·4, gulpc1·2 · el_cork1·4

## dl_* — 듀얼리스트(CC0) 효과음 22개 (12/11, rpg 저장소에서)
dl_swing1~3 칼 휘두르기(나이츠 근접 공격) · dl_hit1~3 타격 · dl_crit · dl_heal · dl_ult · dl_boss(나이츠 보스 전투 시작) · dl_spawn(나이츠 전투 시작) · dl_warn · dl_slam · dl_spin · dl_roll · dl_hurt · dl_mdie·2 · dl_coin · dl_loot · dl_clear · dl_ui

## 배경음악 poke/bgm2
town · forest · temple (제미나이) · battle(안 씀, 졸림) · rb01~rb46 (rpg 저장소 오리지널 10곡, 나이츠 전투: 지역별 rb01~21 · 보스 rb26 · 던전 rb31 · 결투장 rb36 · 탑 rb41 · 월드보스 rb46)
