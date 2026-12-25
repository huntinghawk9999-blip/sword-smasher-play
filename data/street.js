// 거리 배치 데이터(js/street.js). stages에 적힌 칸에만 적용한다. 담과 기둥은 길에서 계산하므로 여기 없다
window.GAME_DATA.street = {
  art: { back: null, side: null, post: null },   // 담 그림 파일(뒷담 124×188 · 옆담 52×132 · 높은 기둥 72×163). null이거나 못 읽으면 임시 도형. 앞담·낮은 기둥은 이 그림의 벽을 줄여 쓴다
  bArt: { back: 'assets/bg/ch2/b_wall_back.webp', front: 'assets/bg/ch2/b_wall_front.webp', side: 'assets/bg/ch2/b_wall_side.webp', post: 'assets/bg/ch2/b_wall_post.webp', low: 'assets/bg/ch2/b_wall_post_low.webp' },   // 새 크기(칸 데이터에 big: 1)의 담. 뒷담 124×432 · 앞담 124×116 · 옆담 52×132 · 기둥 72×405, 62×72
  bRise: 316,     // 새 크기에서 높은 담이 낮은 담보다 높은 만큼
  bSame: { machiya_c: 'machiya', machiya_night: 'machiya' },   // 새 크기 그림이 아직 없는 가게는 이 그림으로
  bSkip: ['tub', 'pot'],   // 새 크기에서 그리지 않는 소품: 나무통과 화분은 코드로 그린 임시 모양뿐이라 뺀다(그림이 생기면 여기서 지운다)
  wall: 300, wallDiag: 282.843,   // 길 가운데에서 담 중심선까지(화면에서 세로인 길 / 대각선 길)
  trim: 14,       // 옆담을 기둥 앞에서 줄이는 길이(지붕이 기둥 뒤로 삐져나오지 않게)
  inset: 80,      // 적의 발이 길 가장자리에서 떨어지는 거리(주인공의 이동 한계 ±200과 같음)
  back: 1500, ahead: 2400, view: 190,   // 길을 시작·끝 밖으로 그리는 길이, 화면 밖 여유(카메라 밀기 포함)
  tiles: 31, lead: 200,   // 미리 그린 바닥(512×512, 한 장 1MB)을 두는 장수(앞담까지 더해 32MB 안), 화면 둘레로 미리 그리는 폭
  forkEnd: { mode: 'open', sec: 0.3, extra: 8 },   // 갈래가 정해진 뒤 고르지 않은 길: 'open' 끝까지 그대로 / 'cut' 한 장면에 막힌 끝으로 / 'fade' sec초 동안 서서히 막힌 끝으로(그동안 타일을 extra장까지 더 씀)
  gate: { after: 200 },   // 끝 문 자리(임시 도형)
  color: { lot: '#4a3d33', lotLine: 'rgba(255,230,190,0.05)', shade: 'rgba(0,0,0,0.22)', gutter: '#2a221d', wall: '#a8946f', wallLit: '#cbb68f', base: '#5e5140', roof: '#46506b', roofLit: '#5d6a86', ridge: '#6b7894', line: '#2b344a', gate: '#7a4a2c', gateDark: '#3d2618' },
  zone: {   // 구역마다 다른 색(색 이름은 위 color와 같음)
    canal: { lot: '#37332f', gutter: '#1d1a1c', wall: '#7c746c', wallLit: '#979086', base: '#453f3b', roof: '#3b4764', roofLit: '#4d5a7a', ridge: '#5f6d8e', line: '#232c42',
      water: '#1a2947', ripple: 'rgba(170,200,235,0.26)', stone: '#77727a', yard: '#4b4747', bank: '#4a443e', rail: '#8d8a90', railDark: '#4f4c54', deck: '#5a3e26', deckLine: '#2b1d12', deckRail: '#8a3b2c' },
    yukaku: { lot: '#2a2430', shade: 'rgba(0,0,0,0.28)', gutter: '#17131a', wall: '#6d5a55', wallLit: '#87706a', base: '#3a302f', roof: '#2b2d3c', roofLit: '#3b3e50', ridge: '#4a4e63', line: '#191b27' }
  },
  skins: {   // 블록으로 짠 칸의 그림 묶음(칸 데이터의 skin). 적지 않은 것은 상점가 그림 그대로. 바닥·담 임시 도형의 색은 위 zone
    // same: 자리 이름 → 그림 이름 · wall: 담 그림에 곱하는 색(bArt를 적으면 다른 그림) · tint: 건물 그림에 곱하는 색 · edge: 곱할 때 가장자리에 남는 옅은 선을 없앰 · gate: 끝 문 그림(없으면 상점가 문) · deck: 다리 그림(없거나 못 받으면 색판)
    yukaku: { edge: 1, same: { chaya_2: 'inn' }, wall: '#8d84a0', tint: { b_kura: '#9a91ad', b_machiya_b: '#9a91ad', b_sakura: '#b8929c' }, gate: 'b_gate_yukaku' },
    canal: { wall: '#a9a6b4', gate: 'b_gate_canal', deck: 'b_bridge_canal' }
  },
  halo: 'rgba(255,236,205,0.10)',   // 밤 구역: 주인공 둘레 360의 옅은 빛
  stages: {}   // 칸마다 data/street-<맵>-<칸>.js가 채운다(tools/street-data.mjs로 만듦)
};
