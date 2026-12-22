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
    { type: 'grunt', name: '졸개 대장' }, { type: 'runner', name: '러너 대장' },
    { type: 'shield', name: '방패 대장' }, { type: 'archer', name: '궁수 대장' }
  ],
  escort: 4, escortAdd: 3,
  boss: { type: 'grunt', name: '성하의 무장', escort: 6 },   // 외형·전용 패턴은 아트 방향 확정 뒤
  overrides: { 1: { tutorial: true } }
};
