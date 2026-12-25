// 지붕길(map02 76~100칸)의 숫자와 그림. 규격: docs/handoff/plans/tile-roof-bridge.md 10장(오너 결정 2026-12-25: 지붕 720, 다리 560). 그리는 코드는 js/roofTiles.js
// 켜고 끄기: data/gameplay.js의 map.straight.roof. 끄거나 클리어 규칙이 꺼지면(?rule=off) 옛 길
window.GAME_ROOF = {
  lane: { roof: 280, bridge: 200, pad: 160, slope: 0.5 },   // 걸을 수 있는 폭의 절반(길 폭 720·560에서 양쪽 80씩 뺀 값). 다리 앞뒤 pad부터 slope 기울기로 서서히 바뀐다
  bridgeW: 560,                     // 다리 상판의 폭. 지붕의 그림 폭은 격자에 맞춘 800
  rail: { back: 132, front: 44 },   // 난간 높이(화면 px): 뒤쪽과 옆, 앞쪽(화면 아래. 더 높으면 발을 가린다)
  pier: 245,                        // 다리 기둥이 서는 자리(가운데에서 좌우)
  // 길: 조각을 칸마다 정해진 차례로 이어 len만큼 한꺼번에 만든다. 가장 멀리 가는 판이 20,000 남짓이다
  len: 32000, start: 5,             // 첫 지붕의 칸 수(한 칸 200)
  fork: { before: 15, bridge: 6, roof: 7 },   // 갈림길: 앞 지붕, 갈라지는 다리, 그 뒤 지붕의 칸 수
  arena: { every: 2, roof: 15, stop: 700 },   // 큰 보스 칸: 조각 every개마다 곧은 지붕 roof칸을 넣어 둔다. 다 잡으면 화면 밖에서 처음 나오는 그 지붕의 stop 안쪽에 멈춰 싸운다
  goal: { min: 2400, roof: 6 },     // 골인 문: 주인공보다 min 이상 앞의 화면 밖 지붕. 문이나 싸울 자리가 멀면 화면 밖에서 길을 잘라 곧은 지붕(문은 roof칸, 싸울 자리는 arena.roof칸)을 바로 잇는다
  drift: 12,                        // 출발점에서 옆으로 벗어날 수 있는 칸 수(한 칸 화면 100px)
  early: [6000, 2],                 // 이 거리 안에 다리가 이만큼은 있게 고른다
  order: { 77: 81, 91: 8 },         // 칸: 조각의 차례를 몇 번째부터 고를지. 없으면 0. 이 두 칸은 옆으로 도는 다리가 골인 앞에 겹쳐 멀리 달렸다(docs/handoff/plans/release-polish.md). 50이 넘으면 early를 따로 확인할 것(81은 다리가 3,100과 5,200에 있다)
  pieces: {                         // [방향, 칸 수, 1 = 다리]. 다리는 양 끝 한 칸씩을 뺀 자리에 놓인다
    u_mid: [['U', 4]], ne_turn: [['NE', 5, 1], ['U', 3]], nw_turn: [['NW', 5, 1], ['U', 3]], ne_short: [['NE', 3], ['U', 4]], nw_short: [['NW', 3], ['U', 4]],
    zig: [['NE', 6, 1], ['NW', 3], ['U', 2]], e_step: [['NE', 3], ['E', 4, 1], ['NE', 3], ['U', 2]], w_step: [['NW', 3], ['W', 4, 1], ['NW', 3], ['U', 2]], bridge_u: [['U', 5, 1]]
  },
  pack: { before: 380, near: 900, after: 50 },   // 떼가 설 자리가 다리에 걸리면 다리 앞 before로 당기고, 주인공과 near보다 가까워지면 다리 뒤 after로 민다
  lamp: { img: 'andon', every: 260, side: 332, from: 150, to: 60, bridge: 170 },   // 등불: 화면 위로 곧게 가는 지붕에 every마다 좌우 번갈아(이동 한계의 52 밖). 구간의 처음 from·끝 to, 다리 앞뒤 bridge는 비운다
  tower: { past: 320, arena: 900, side: 310 },   // 망루: 골인 문을 past(큰 보스 칸은 멈추는 자리를 arena) 넘게 지난 지붕 가장자리
  // 아래로 보이는 마을: 이미 있는 집 그림을 작고 어둡게 깔아 한 장으로 굽고 땅과 같은 빠르기로 이어 붙인다
  town: { k: 0.62, cell: [440, 330], n: [4, 4], imgs: ['b_machiya', 'b_kura', 'b_chaya', 'b_machiya_b', 'b_inn', 'b_kura', 'b_machiya', 'b_chaya'], base: '#0b0d16', tint: '#a3add6', veil: 'rgba(18,24,44,0.22)', dim: 'rgba(8,10,20,0.5)' },
  // 조각 그림(assets/bg/tiles_roof/). 못 읽은 것은 그 조각만 색면으로 그린다. 크기는 화면의 두 배
  // floor 바닥 기와 · eave 막새 · wall 벽 · ridge 뒤 용마루 · side 옆 변 · corner 모서리 · deck 다리 상판 · step 디딤판 · post 다리 기둥
  // rail 다리 난간(400×264 = 한 칸 200×132. 앞쪽 낮은 난간은 위의 44만큼). 그림: art/roof_rail(오너 확정 2026-12-25)
  art: { floor: 'tr_flat_roof.png', eave: 'tr_eave.png', wall: 'tr_wall.png', ridge: 'tr_ridge.png', side: 'tr_side.png', corner: 'tr_corner.png', deck: 'tr_deck.png', step: 'tr_step.png', post: 'tr_post.png', rail: 'tr_rail.png' }
};
