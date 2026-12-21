// 맵 1 산길: 25칸마다 구역(대숲→논→벼랑→언덕) · 구역별 동선 조각 · 묶음별 웨이브 표 비중 · 중간보스 순환 · 보스
// 칸 하나만 손으로 바꾸고 싶으면 overrides에 그 칸만 적는다(buildStage 결과에 덮어씀)
(window.GAME_MAPS = window.GAME_MAPS || {}).map01 = {
  id: 'map01', no: 1, name: '산길',
  zones: [[1, 25, 'bamboo'], [26, 50, 'paddy'], [51, 75, 'cliff'], [76, 100, 'hill']],
  zoneInfo: {   // pieces: data/segments.js 조각 id / bridge: 일반 칸에 한 번 끼우는 다리 조각
    bamboo: { name: '대숲',   width: 640, endProp: 'torii',   pieces: ['u_long', 'u_mid', 'ne_turn', 'nw_turn', 'u_ne', 'u_nw'] },
    paddy:  { name: '논길',   width: 600, endProp: 'lantern', pieces: ['u_mid', 'ne_turn', 'nw_turn', 'ne_short', 'nw_short', 'zig'] },
    cliff:  { name: '벼랑길', width: 480, endProp: 'gate',    pieces: ['u_mid', 'zig', 'e_step', 'w_step', 'ne_short', 'nw_short'], bridge: 'bridge_u' },
    hill:   { name: '언덕',   width: 720, endProp: 'tower',   pieces: ['u_long', 'u_ne', 'u_nw', 'ne_short', 'nw_short', 'u_mid'] }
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
  boss: { type: 'grunt', name: '망루의 무장', escort: 6 },   // 외형·전용 패턴은 아트 방향 확정 뒤
  overrides: { 1: { tutorial: true } }
};
