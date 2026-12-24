// 맵 1 성하 마을(1~100칸): 25칸마다 구역(기와 상점가 해질녘→수로 초저녁→유곽 대문 거리 밤→기와지붕길 밤). 배경 기획: 기와 거리·유곽 배경 기획안 · 구역별 동선 조각 · 묶음별 웨이브 표 비중 · 중간보스 순환 · 보스
// 칸 하나만 손으로 바꾸고 싶으면 overrides에 그 칸만 적는다(buildStage 결과에 덮어씀)
(window.GAME_MAPS = window.GAME_MAPS || {}).map02 = {
  id: 'map02', no: 1, name: '성하 마을',
  zones: [[1, 25, 'machi'], [26, 50, 'canal'], [51, 75, 'yukaku'], [76, 100, 'roof']],
  zoneInfo: {   // pieces: data/segments.js 조각 id / bridge: 일반 칸에 한 번 끼우는 다리 조각
    machi:  { name: '기와 상점가',   width: 560, endProp: 'gate',             pieces: ['u_long', 'u_mid', 'ne_turn', 'nw_turn', 'u_ne', 'u_nw'] },
    canal:  { name: '수로',         width: 520, endProp: 'img:bridge_rail',  pieces: ['u_mid', 'ne_turn', 'nw_turn', 'u_ne', 'u_nw', 'zig'], bridge: 'bridge_u' },
    yukaku: { name: '유곽 대문 거리', width: 640, endProp: 'lantern',          pieces: ['u_long', 'u_mid', 'u_ne', 'u_nw', 'ne_short', 'nw_short'] },
    roof:   { name: '기와지붕길',     width: 440, endProp: 'img:yagura',       pieces: ['u_mid', 'zig', 'e_step', 'w_step', 'ne_short', 'nw_short'], bridge: 'bridge_u' }
  },
  waveTables: {   // 묶음(1~10)별 표 비중. 궁수 표는 ↑ 구간 트리거에서만(아니면 mixed로 바뀜)
    1: { intro: 1 }, 2: { intro: 0.6, mixed: 0.4 }, 3: { mixed: 0.7, shield: 0.3 }, 4: { mixed: 0.5, shield: 0.3, archer: 0.2 },
    5: { mixed: 0.4, shield: 0.35, archer: 0.25 }, 6: { mixed: 0.35, shield: 0.35, archer: 0.3 }, 7: { mixed: 0.3, shield: 0.4, archer: 0.3 },
    8: { mixed: 0.3, shield: 0.4, archer: 0.3 }, 9: { mixed: 0.25, shield: 0.4, archer: 0.35 }, 10: { mixed: 0.25, shield: 0.4, archer: 0.35 }
  },
  midbosses: [   // 10·20·30·40… 순환. 50칸부터 호위 +escortAdd
    { type: 'grunt', name: '졸개 대장', names: { machi: '건달 왕초' } }, { type: 'runner', name: '러너 대장', names: { machi: '파발 두령' } },   // names: 새 그림이 있는 구역의 이름
    { type: 'brute', name: '덩치 대장' }, { type: 'archer', name: '궁수 대장' }
  ],
  escort: 4, escortAdd: 3,
  // 이 맵에는 방패병이 없다(오너 확정 2026-12-23, docs/handoff/plans/no-shield-map1.md 7장). 웨이브를 다 뽑은 뒤 종류만 바꾼다: waveTables의 비중을 바꾸면 다른 칸의 적까지 바뀐다
  noShield: { to: 'brute', elite: 'grunt', double: { 34: 2, 79: 0 } },   // 보통 → to, 정예 → 정예 졸개, double: { 칸: 몇 번째 웨이브(0부터) }는 졸개 두 배
  boss: { type: 'grunt', name: '성하의 무장', escort: 6 },   // 외형·전용 패턴은 아트 방향 확정 뒤
  // 45·68·70·83·88·90·97칸: 적 구성 조정(오너 확정 2026-12-23, docs/handoff/plans/castle-town-enemies.md 3장). 바뀐 값은 줄 끝에 적는다
  overrides: {
    1: { tutorial: true },
    45: { waves: [
      { at: 300, spawns: [{ type: 'brute', count: 2, interval: 1, from: 'ahead' }, { type: 'grunt', count: 7, interval: 0.5, from: 'ahead', delay: 4 }] },   // 졸개 1.2초 → 4초 뒤
      { at: 1100, spawns: [{ type: 'brute', count: 3, interval: 1.2, from: 'ahead' }] }] },
    68: { waves: [   // 러너 10·7·6 → 6·4·3
      { at: 300, spawns: [{ type: 'runner', count: 6, interval: 0.45, from: 'sides' }] },
      { at: 1100, spawns: [{ type: 'archer', count: 1, interval: 1, from: 'ahead' }, { type: 'runner', count: 4, interval: 0.45, from: 'sides', delay: 1 }] },
      { at: 1900, spawns: [{ type: 'grunt', count: 7, interval: 0.5, from: 'ahead' }, { type: 'runner', count: 3, interval: 0.45, from: 'sides', delay: 1 }] }] },
    70: { waves: [
      { at: 300, spawns: [{ type: 'archer', count: 1, interval: 1, from: 'ahead' }, { type: 'runner', count: 4, interval: 0.45, from: 'sides', delay: 1 }] },   // 러너 7 → 4
      { at: 2020, spawns: [{ type: 'brute', count: 1, interval: 1, from: 'ahead', kind: 'midboss', name: '덩치 대장', dirs: ['h', 'v', 'd'] }, { type: 'grunt', count: 7, interval: 0.5, from: 'sides', delay: 1.5 }] }] },
    83: { waves: [
      { at: 500, spawns: [{ type: 'grunt', count: 8, interval: 0.5, from: 'ahead' }, { type: 'runner', count: 7, interval: 0.45, from: 'sides', delay: 2.5 }] },   // 러너 1초 → 2.5초 뒤
      { at: 1420, branch: 'a', spawns: [{ type: 'grunt', count: 16, interval: 0.4 }] },
      { at: 1420, branch: 'b', spawns: [{ type: 'runner', count: 11, interval: 0.45, from: 'sides' }, { type: 'grunt', count: 1, interval: 1.2, from: 'ahead', delay: 1, kind: 'elite', dirs: ['h', 'v', 'd'] }] }] },
    88: { enemies: ['archer', 'grunt', 'runner'], waves: [
      { at: 300, spawns: [{ type: 'archer', count: 2, interval: 1.5, from: 'ahead' }, { type: 'grunt', count: 8, interval: 0.5, from: 'ahead', delay: 1 }] },   // 궁수 1·러너 8 → 궁수 2·졸개 8
      { at: 1970, spawns: [{ type: 'archer', count: 1, interval: 1, from: 'ahead' }, { type: 'runner', count: 8, interval: 0.45, from: 'sides', delay: 1 }] }] },
    90: { enemies: ['runner', 'grunt'], waves: [
      { at: 300, spawns: [{ type: 'runner', count: 4, interval: 0.45, from: 'sides', delay: 1 }] },   // 궁수 1·러너 8 → 러너 4
      { at: 1920, spawns: [{ type: 'grunt', count: 1, interval: 1, from: 'ahead', kind: 'midboss', name: '졸개 대장', dirs: ['h', 'v', 'd'] }, { type: 'grunt', count: 7, interval: 0.5, from: 'sides', delay: 1.5 }] }] },
    97: { waves: [
      { at: 500, spawns: [{ type: 'brute', count: 3, interval: 1.2, from: 'ahead' }] },   // 덩치 4 → 3
      { at: 1420, branch: 'a', spawns: [{ type: 'grunt', count: 16, interval: 0.4 }] },
      { at: 1420, branch: 'b', spawns: [{ type: 'grunt', count: 16, interval: 0.4 }, { type: 'runner', count: 2, interval: 1.2, from: 'ahead', delay: 1, kind: 'elite', dirs: ['h', 'v', 'd'] }] }] }
  }
};
