// 동선 조각 견본(1-1~1-4 동선에서 잘라 냄)·웨이브 표 4종·원본 견본 스테이지. 맵 파일(maps/*.js)이 zone별로 조각 id를 고른다
// pieces: [방향, 길이(raw px)] 목록. 방향은 U(↑) NE(↗) NW(↖) E(→) W(←). 가로(E·W)는 600 이하, 그 구간엔 웨이브를 안 둔다(stageGen)
window.GAME_SEGMENTS = {
  pieces: {
    u_long:   { route: [['U', 1200]] },                       // 1-4 첫 ↑
    u_mid:    { route: [['U', 800]] },
    ne_turn:  { route: [['NE', 600], ['U', 600]] },           // 1-1 ↗ 뒤 ↑
    nw_turn:  { route: [['NW', 600], ['U', 600]] },
    ne_short: { route: [['NE', 400], ['U', 800]] },
    nw_short: { route: [['NW', 400], ['U', 800]] },
    u_ne:     { route: [['U', 700], ['NE', 400]] },           // 1-4 ↑ 뒤 ↗
    u_nw:     { route: [['U', 700], ['NW', 400]] },
    zig:      { route: [['NE', 500], ['NW', 500], ['U', 500]] },   // 1-3 ↗↖
    e_step:   { route: [['NE', 400], ['E', 400], ['NE', 400], ['U', 500]] },   // 1-3 → 구간(스폰 없음)
    w_step:   { route: [['NW', 400], ['W', 400], ['NW', 400], ['U', 500]] },
    bridge_u: { route: [['U', 1100]], bridge: [300, 800] }    // 1-3 출렁다리(휴식 구간)
  },
  // 웨이브 표 4종(맵 파일 waveTables가 묶음별 비중을 정함). count는 묶음마다 progression.waveGrow만큼 늘어남
  waves: {
    intro:  [ [{ type: 'grunt', count: 6, interval: 0.6, from: 'ahead' }],
              [{ type: 'grunt', count: 6, interval: 0.5, from: 'ahead' }, { type: 'grunt', count: 4, interval: 0.5, from: 'sides', delay: 1 }] ],
    mixed:  [ [{ type: 'grunt', count: 6, interval: 0.5, from: 'ahead' }, { type: 'runner', count: 5, interval: 0.45, from: 'sides', delay: 1 }],
              [{ type: 'runner', count: 8, interval: 0.45, from: 'sides' }],
              [{ type: 'grunt', count: 12, interval: 0.4 }] ],
    shield: [ [{ type: 'shield', count: 2, interval: 1.0, from: 'ahead', dirs: ['h', 'v'] }, { type: 'grunt', count: 6, interval: 0.5, from: 'ahead', delay: 1.2 }],
              [{ type: 'shield', count: 3, interval: 1.2, from: 'ahead', dirs: ['h', 'v', 'd'] }] ],
    archer: [ [{ type: 'archer', count: 2, interval: 1.5, from: 'ahead' }, { type: 'grunt', count: 6, interval: 0.5, from: 'ahead', delay: 1 }],
              [{ type: 'archer', count: 1, interval: 1, from: 'ahead' }, { type: 'runner', count: 6, interval: 0.45, from: 'sides', delay: 1 }] ]
  },
  // 원본 견본 스테이지(1-1~1-4 동선 기획). 스테이지 선택엔 안 나오고 회귀 검사·startGame('s1'~'s4')에서 씀
  samples: [
    { id: 's1', code: '1-1', name: '대숲 외길', zone: 'bamboo', endProp: 'torii', width: 640,
      route: [['U', 1600], ['NE', 1000], ['U', 1400], ['NW', 1000], ['U', 1400], ['NE', 800]],
      rests: [[4000, 5000]],
      waves: [
        { at: 700,  spawns: [{ type: 'grunt', count: 6, interval: 0.6, from: 'ahead' }] },
        { at: 2000, spawns: [{ type: 'grunt', count: 6, interval: 0.5, from: 'ahead' }, { type: 'grunt', count: 6, interval: 0.5, from: 'sides', delay: 1 }] },
        { at: 3000, spawns: [{ type: 'shield', count: 2, interval: 1.0, from: 'ahead', dirs: ['h', 'v'] }, { type: 'grunt', count: 8, interval: 0.5, from: 'ahead', delay: 1.2 }] },
        { at: 5400, spawns: [{ type: 'runner', count: 10, interval: 0.45, from: 'sides' }] },
        { at: 6100, spawns: [{ type: 'grunt', count: 16, interval: 0.35 }, { type: 'shield', count: 2, interval: 1.0, from: 'ahead', delay: 1.5, dirs: ['v', 'h'] }] }
      ],
      // 동선 자동 이동: route 'path' = map.path 중심선 / speed 'belt' = 웨이브 속도×map.speedMul(숫자면 고정 px/s)
      // engageSpeedMul: 기본공격 영역에 적이 있을 때 전진 배율(0 = 멈춤) / engageMaxStop: 이 초를 넘게 멈추면 50% 속도로 전진
      // returnRate: 중심선 복귀 속도(px/s). 이동은 항상 자동(수동 이동키 없음)
      auto: { route: 'path', speed: 'belt', engageSpeedMul: 0, engageMaxStop: 3, returnRate: 400 } },   // auto가 없는 스테이지는 s1 것을 쓴다
    { id: 's2', code: '1-2', name: '갈림길', zone: 'paddy', endProp: 'lantern', width: 600,
      route: [['U', 1400], ['NE', 1200]],
      branch: { at: 2600, a: { name: '오른쪽 논두렁', route: [['U', 1800], ['NW', 1000]], width: 480 },
                          b: { name: '왼쪽 마을 골목', route: [['NW', 1000], ['U', 1800]], width: 560 },
                after: [['U', 1200], ['NE', 1000], ['U', 800]] },
      rests: [[2200, 2600], [5400, 5800]],
      waves: [
        { at: 800,  spawns: [{ type: 'grunt', count: 10, interval: 0.5, from: 'ahead' }] },
        { at: 1800, spawns: [{ type: 'runner', count: 8, interval: 0.45, from: 'sides' }, { type: 'grunt', count: 6, interval: 0.5, from: 'sides', delay: 1 }] },
        { at: 3000, branch: 'b', spawns: [{ type: 'runner', count: 10, interval: 0.4, from: 'sides' }] },
        { at: 3300, branch: 'a', spawns: [{ type: 'shield', count: 3, interval: 1.2, from: 'ahead', dirs: ['h', 'v', 'd'] }] },
        { at: 4400, branch: 'b', spawns: [{ type: 'archer', count: 2, interval: 2.0, from: 'ahead' }, { type: 'grunt', count: 8, interval: 0.5, from: 'ahead', delay: 1 }] },
        { at: 4800, branch: 'a', spawns: [{ type: 'grunt', count: 20, interval: 0.3 }] },
        { at: 6000, spawns: [{ type: 'grunt', count: 14, interval: 0.4, from: 'ahead' }, { type: 'runner', count: 6, interval: 0.5, from: 'sides', delay: 1 }] },
        { at: 8000, spawns: [{ type: 'shield', count: 2, interval: 1.0, from: 'ahead', dirs: ['v', 'h'] }, { type: 'runner', count: 8, interval: 0.45, from: 'sides', delay: 1 }] }
      ] },
    { id: 's3', code: '1-3', name: '무너진 외길', zone: 'cliff', endProp: 'gate', width: 440,
      route: [['U', 1200], ['NE', 900], ['E', 600], ['NE', 900], ['NW', 900], ['U', 1200], ['NW', 800], ['U', 1000]],
      bridges: [[2100, 2700]],
      rests: [[2100, 2700], [5700, 6500]],
      waves: [
        { at: 700,  spawns: [{ type: 'grunt', count: 8, interval: 0.5, from: 'ahead' }] },
        { at: 1700, spawns: [{ type: 'shield', count: 2, interval: 1.0, from: 'ahead', dirs: ['h', 'v'] }] },
        { at: 3100, spawns: [{ type: 'runner', count: 8, interval: 0.4, from: 'ahead' }] },
        { at: 4000, spawns: [{ type: 'grunt', count: 14, interval: 0.4, from: 'ahead' }] },
        { at: 5000, spawns: [{ type: 'shield', count: 3, interval: 1.0, from: 'ahead', dirs: ['v', 'h', 'd'] }, { type: 'archer', count: 1, interval: 1, from: 'ahead', delay: 1.5 }] },
        { at: 6900, spawns: [{ type: 'grunt', count: 12, interval: 0.4, from: 'ahead' }, { type: 'shield', count: 2, interval: 1.0, from: 'ahead', delay: 1, dirs: ['h', 'd'] }, { type: 'runner', count: 6, interval: 0.45, from: 'sides', delay: 2 }] }
      ] },
    { id: 's4', code: '1-4', name: '궁수 언덕', zone: 'hill', endProp: 'tower', width: 720,
      route: [['U', 2000], ['NE', 800], ['U', 2000], ['NW', 800], ['U', 2200], ['NE', 600]],
      rests: [[4800, 5400]],
      waves: [
        { at: 900,  spawns: [{ type: 'archer', count: 1, interval: 1, from: 'terrace' }, { type: 'grunt', count: 6, interval: 0.5, from: 'ahead', delay: 0.5 }] },
        { at: 2400, spawns: [{ type: 'runner', count: 10, interval: 0.4, from: 'sides' }] },
        { at: 3400, spawns: [{ type: 'archer', count: 2, interval: 1.5, from: 'terrace' }, { type: 'shield', count: 2, interval: 1.0, from: 'ahead', delay: 1, dirs: ['h', 'v'] }] },
        { at: 4400, spawns: [{ type: 'grunt', count: 20, interval: 0.3 }] },
        { at: 6000, spawns: [{ type: 'archer', count: 3, interval: 1.5, from: 'terrace' }, { type: 'runner', count: 8, interval: 0.45, from: 'sides', delay: 1 }] },
        { at: 7000, spawns: [{ type: 'shield', count: 3, interval: 1.0, from: 'ahead', dirs: ['h', 'v', 'd'] }, { type: 'archer', count: 2, interval: 1.5, from: 'terrace', delay: 1 }, { type: 'grunt', count: 14, interval: 0.35, delay: 2 }] }
      ] }
  ]
};
