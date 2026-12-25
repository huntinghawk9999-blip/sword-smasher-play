// 거리와 숲길의 모습(기획: docs/handoff/plans/map-look-fix.md 6장, 오너 확정 2026-12-25). 그리는 코드는 js/streetLook.js
// 걷는 폭, 담, 문, 다리는 바꾸지 않는다. on을 false로 하면 모두 예전 모습으로 그린다. 이 파일이 없어도 예전 모습이다
window.GAME_LOOK = {
  on: true,
  // 담 뒤: 이미 있는 집과 나무 그림을 작고 어둡게 겹쳐 구역마다 한 장으로 굽고, 담 뒤의 땅에 되풀이해 깐다
  // im: 그림(data의 bgImages 이름) / k: 원래 크기의 몇 배(마을), w: 그림의 폭(숲, 덤불은 그 0.7배) / dx·dy: 놓는 간격 / nx·ny: 한 장에 놓는 줄 수 / mul: 곱하는 색, veil: 그 위의 막 / base: 맨 밑의 색
  behind: {
    machi:    { im: ['b_machiya', 'b_kura', 'b_machiya_b', 'b_machiya', 'b_kura'], k: 0.7, dx: 430, dy: 300, nx: 4, ny: 4, mul: '#a89f98', veil: 'rgba(40,30,24,0.34)' },
    canal:    { im: ['b_machiya', 'b_kura', 'b_chaya', 'b_machiya_b'], k: 0.7, dx: 430, dy: 300, nx: 4, ny: 4, mul: '#8088a6', veil: 'rgba(20,24,40,0.36)' },
    yukaku:   { im: ['b_inn', 'b_chaya', 'b_machiya_b', 'b_inn', 'b_kura'], k: 0.7, dx: 430, dy: 300, nx: 4, ny: 4, mul: '#8a7fa8', veil: 'rgba(22,16,38,0.34)' },
    f_bamboo: { im: ['b_f_bamboo_tree_a', 'b_fa_grove', 'b_f_bamboo_tree_a', 'b_fa_tree_b', 'b_fa_bush'], w: 330, dx: 190, dy: 95, nx: 6, ny: 12, mul: '#9aa890', veil: 'rgba(16,34,18,0.42)', base: '#1d3320' },
    f_cedar:  { im: ['b_f_cedar_tree_a', 'b_fa_tree_b', 'b_f_cedar_tree_a', 'b_fa_grove', 'b_fa_bush'], w: 330, dx: 190, dy: 95, nx: 6, ny: 12, mul: '#8b9a94', veil: 'rgba(16,28,26,0.44)', base: '#182824' },
    f_stream: { im: ['b_f_stream_tree_a', 'b_fb_tree_b', 'b_fb_grove', 'b_f_stream_tree_a', 'b_fb_bush'], w: 330, dx: 190, dy: 95, nx: 6, ny: 12, mul: '#90a296', veil: 'rgba(12,32,24,0.42)', base: '#15302a' },
    f_deep:   { im: ['b_f_deep_tree_a', 'b_fb_tree_b', 'b_f_deep_tree_a', 'b_fb_grove', 'b_fb_bush'], w: 330, dx: 190, dy: 95, nx: 6, ny: 12, mul: '#7f88a8', veil: 'rgba(14,16,34,0.42)', base: '#141a30' }
  },
  // 바닥: 걷는 폭은 그대로 두고 까는 무늬만 바꾼다. 무늬는 길이 아니라 땅에 고정해 꺾이는 곳에도 이음 줄이 없다. 여기 없는 구역은 예전 바닥
  // 숲: 흙(soil, 얼룩과 자갈 sd) 위에 둥근 돌(fc). flag: w 돌의 폭, dens 빽빽함, core까지는 고르게 깔고 out으로 갈수록 드물게(가운데에서 흙길 끝까지를 1로), moss 이끼 낀 돌의 몫 / leaf·lv: 떨어진 잎의 색과 몫 / roots: 담 밑에서 뻗는 뿌리의 색
  // 마을: 비스듬한 판석(slab). tn: 판석끼리의 밝기 차이 / curb: 갓돌. 수로는 물가의 돌을 그대로 두므로 판석만
  // 길섶(verge, 자갈 vd, 풀 tuft): 바닥 끝에서 담까지의 걷지 않는 땅
  floor: {
    machi:    { slab: '#8f7d62', tn: 0.1, curb: '#b5a68c', verge: '#6f5f4a', vd: ['#5a4c3a', '#857257', '#94815f'], tuft: '#6d7443' },
    canal:    { slab: '#6f6862', tn: 0.1 },
    yukaku:   { slab: '#786f6d', tn: 0.08, curb: '#978d93', verge: '#3a343d', vd: ['#2f2932', '#463f4a', '#544d5a'], tuft: '#3d4a3c' },
    f_bamboo: { soil: '#80734f', sd: ['#6b603f', '#94875f', '#a69a6e'], verge: '#4d5736', vd: ['#3c4629', '#66723f', '#7c8449'], fc: ['#a59c7e', '#988f72', '#b0a88b', '#8c8468'], flag: { w: 150, dens: 0.62, core: 0.35, out: 0.85, moss: 0.12 }, leaf: '#b9bd72', lv: 0.3, tuft: '#7f9a4c' },
    f_cedar:  { soil: '#6e6153', sd: ['#5a4f43', '#82735f', '#907f69'], verge: '#3d4a40', vd: ['#303b33', '#526153', '#5f6f5e'], fc: ['#837b6f', '#7a7266', '#8c8478', '#716a5f'], flag: { w: 128, dens: 0.96, core: 0.62, out: 1.02, moss: 0.22 }, leaf: '#8a5f3c', lv: 0.1, tuft: '#5f7a5c' },
    f_stream: { soil: '#66705a', sd: ['#535d49', '#7b866a', '#8c9778'], verge: '#4c6146', vd: ['#3c4f39', '#647d57', '#7a9364'], fc: ['#747e69', '#6c7661', '#7d8772', '#656f5a'], flag: { w: 138, dens: 0.94, core: 0.7, out: 1.1, moss: 0.42 }, leaf: '#a9bd7a', lv: 0.08, tuft: '#7f9a5c' },
    f_deep:   { soil: '#555368', sd: ['#454357', '#68667e', '#76748e'], verge: '#33374a', vd: ['#282b3c', '#434963', '#50587a'], fc: ['#7b798a', '#6f6d7f', '#878596', '#646274'], flag: { w: 172, dens: 0.9, core: 0.6, out: 1.05, moss: 0.16 }, leaf: '#6fc7bd', lv: 0.05, tuft: '#4d6b7c', roots: ['#443f55', '#5d5872'] }
  },
  edge: 68,   // 바닥을 까는 폭: 가운데에서 (길 폭 ÷ 2 - edge)까지(숲은 6 더). 그 바깥이 길섶
  wallShade: { side: [[84, 0.10], [62, 0.10], [38, 0.13]], back: [[52, 0.14], [30, 0.16], [14, 0.18]] },   // 담이 길에 떨구는 그늘 [너비, 진하기]: 옆담은 길 쪽으로, 앞이 보이는 담은 아래로
  puddle: 2,   // 1,000마다 놓는 웅덩이의 수(예전 4~5)
  // 큰 보스와 싸우는 둥근 돌마당(200칸). 큰 보스 앞에서 멈추는 자리의 ahead 앞에 깔고, 담 밑의 걷지 않는 자리에 빛버섯과 초롱꽃을 놓는다. 걷는 폭은 그대로다
  // rx·ry: 반폭과 반높이 / rings: [안쪽, 바깥쪽(반폭을 1로), 돌의 수, 어긋남, 밝은 테두리인지] / props: [가운데에서 옆으로, 아래로, 0 빛버섯·1 초롱꽃](좌우에 하나씩)
  plaza: {
    'map01:100': { ahead: 1500, w: 1040, h: 1100, rx: 412, ry: 450, soil: '75,71,96', stone: ['#8a879b', '#7f7c90', '#94919f', '#747186'], rim: '#a3a0b4', moss: 'rgba(58,120,118,0.5)', glow: 'rgba(110,230,215,0.10)',
      rings: [[0.21, 0.36, 8, 0.2, 0], [0.41, 0.55, 14, 0.5, 0], [0.60, 0.73, 20, 0.1, 0], [0.77, 0.83, 32, 0, 1], [0.87, 0.98, 28, 0.3, 0]],
      lamp: { im: 'b_f_deep_lamp', cut: [0, 380, 119, 70], k: 0.86 }, flower: { im: 'b_fb_small_b', k: 0.42 }, props: [[368, -350, 0], [376, -230, 1], [380, -110, 0], [380, 10, 0], [378, 130, 1], [372, 250, 0], [366, 360, 0]] }
  },
  lamp: { r: 120, color: '8,7,9' }   // 등불과 석등 밑의 어두운 둥근 그늘. 뒤의 집과 나무에서 등불이 떨어져 보이게 한다
};
