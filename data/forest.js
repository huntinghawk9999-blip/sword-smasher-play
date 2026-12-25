// 숲(둘째 맵 101~200칸, 기획: forest-map-101-200.md). 늘 읽는다. 주소가 ?skin=old면 읽지 않아 산길 그대로다
// 바꾸는 것은 구역의 이름·색·폭·끝 소품, 맵 이름, 방패 규칙, 적 겉모습뿐이다. pieces·bridge·waveTables·25칸 경계·map01이라는 이름은 적 떼와 저장 기록이 달라지므로 그대로 둔다
{ const D = window.GAME_DATA, M = window.GAME_MAPS.map01, S = D.street, dir = 'assets/bg/forest/';
  // ---------- 맵: 구역 순서와 이름 ----------
  const ZONES = [['f_bamboo', '새벽 대숲', 728], ['f_cedar', '안개 삼나무길', 728], ['f_stream', '이끼 물숲', 676], ['f_deep', '빛버섯 고목숲', 832]];
  M.name = '깊은 숲'; M.boss = Object.assign({}, M.boss, { name: '고목의 숲지기' });   // 둘 다 임시 이름
  M.zones = M.zones.map(([a, b, old], i) => { const [id, name, width] = ZONES[i]; M.zoneInfo[id] = Object.assign({}, M.zoneInfo[old], { name, width, endProp: 'gate' }); return [a, b, id]; });
  // ---------- 구역 색: 하늘, 먼 숲, 길 ----------
  Object.assign(D.zones, {
    f_bamboo: { sky: ['#7d97a0', '#cfdcc8'], far: '#54706a', mid: { kind: 'bamboo', color: '#35513f', img: 'f_bamboo_far' }, grass: '#2f3d2c', check: 'rgba(200,235,180,0.04)', road: '#928a6c', edge: '#b5ad8c', side: '#141a12', fg: { kind: 'leaf', color: '#9cc77a' }, ground: { floor: 'stone', curb: '#b0b09a', decals: { leaf: 6 } } },
    f_cedar: { sky: ['#aab6b8', '#dfe6e4'], far: '#7f8f90', mid: { kind: 'crags', color: '#46585a', img: 'f_cedar_far' }, grass: '#2a3230', check: 'rgba(230,240,240,0.035)', road: '#877e74', edge: '#aaa196', side: '#121616', fg: { kind: 'dust', color: '#e6eeee' }, ground: { floor: 'stone', curb: '#a8aaa4', decals: { leaf: 4 } } },
    f_stream: { sky: ['#6f9484', '#cfe0a8'], far: '#456656', mid: { kind: 'bamboo', color: '#2c4a3a', img: 'f_stream_far' }, grass: '#233029', check: 'rgba(200,240,190,0.04)', road: '#7c8474', edge: '#9aa48e', side: '#0f1613', fg: { kind: 'firefly', color: '#e6f3b0' }, ground: { floor: 'stone', curb: '#9aa392', decals: { puddle: 4, leaf: 4 } } },
    f_deep: { sky: ['#1b2138', '#3c4a6e'], far: '#262d48', mid: { kind: 'crags', color: '#1a1f34', img: 'f_deep_far' }, grass: '#1e2130', check: 'rgba(170,210,255,0.035)', road: '#7e7c8c', edge: '#9a98ac', side: '#0b0d16', night: { dark: 0.15, lights: ['f_deep_lamp'] }, fg: { kind: 'firefly', color: '#9ff0e0' }, ground: { floor: 'stone', curb: '#9492a6', decals: { leaf: 3 } } }
  });
  // ---------- 마당, 물, 임시 도형의 색(그림을 못 읽었을 때도 이 색). glow: 등불이 바닥과 물에 비치는 빛(R,G,B) ----------
  Object.assign(S.zone, {
    f_bamboo: { lot: '#2f3d2c', lotLine: 'rgba(200,235,180,0.04)', gutter: '#1c261a', wall: '#4d6b3f', wallLit: '#5f8a4e', base: '#33472b', roof: '#5f8a4e', roofLit: '#76a05c', ridge: '#8db36f', line: '#26351f', gate: '#b79a5a', gateDark: '#6f5a30' },
    f_cedar: { lot: '#2a3230', lotLine: 'rgba(230,240,240,0.03)', gutter: '#191f1e', wall: '#5a4a3e', wallLit: '#6e5c4e', base: '#3a2f28', roof: '#3f5e52', roofLit: '#4f7466', ridge: '#648a7a', line: '#20302a', gate: '#c9bfa2', gateDark: '#5a4a3e' },
    f_stream: { lot: '#233029', gutter: '#121b18', wall: '#4b5d3a', wallLit: '#5d7148', base: '#303c26', roof: '#4a7350', roofLit: '#648c58', ridge: '#7ba06a', line: '#1c2c20', gate: '#8a7a5c', gateDark: '#4e4432', glow: '220,240,150',
      water: '#1b474a', ripple: 'rgba(200,240,225,0.24)', stone: '#66705f', yard: '#3a463a', bank: '#34402f', rail: '#6d7a55', railDark: '#3c462f', deck: '#785c3e', deckLine: '#3a2b1c', deckRail: '#5e4830' },
    f_deep: { lot: '#1e2130', shade: 'rgba(0,0,0,0.26)', gutter: '#10121c', wall: '#35324a', wallLit: '#46425e', base: '#232136', roof: '#3d4668', roofLit: '#4d5880', ridge: '#62709c', line: '#171a2a', gate: '#5d5674', gateDark: '#332f48', glow: '110,230,215' }
  });
  // ---------- 그림: 지금은 모두 임시다(tools/forest-temp.py). 진짜 그림이 오면 assets/bg/forest/의 같은 이름 파일을 덮어쓰고 stamp-assets만 돌린다 ----------
  // 크기와 기준점(ax·ay: 바닥의 앞 모서리)은 인계 문서 8장의 그림 장부와 같다
  const I = D.bgImages.items, add = (name, o) => { I['b_' + name] = Object.assign({ lazy: 1, dir, file: name + '.webp' }, o); }, A = { h: 1095, fb: 'house', ax: 410.9, ay: 1085.7 };
  // trees: 집 대신 나무가 서는 스킨. 집 자리에 뒷담을 잇고(js/street.js joined), 그림자는 밑동의 둥근 그림자로 그린다(up·rx: 그림 너비에 대한 높이와 반폭)
  for (const [z] of ZONES) {
    const deep = z === 'f_deep', front = z === 'f_bamboo' || z === 'f_cedar', g = front ? 'fa' : 'fb', w = p => dir + p + '.webp';
    add(z + '_tree_a', deep ? { h: 1053, fb: 'house', ax: 392.7, ay: 1050.3 } : A); add(z + '_small_a', { h: front ? 484 : 485, fb: 'tree' }); add(z + '_lamp', { h: 450, fb: 'lantern' });
    add(z + '_gate', Object.assign({ fb: 'gate' }, front ? { h: 765, ax: 558.1, ay: 732.7, half: 400 } : deep ? { h: 826, ax: 528.8, ay: 812, half: 449.8 } : { h: 855, ax: 523, ay: 793, half: 450 })); I[z + '_far'] = { lazy: 1, dir };
    S.skins[z] = { edge: 1, trees: { up: 0.17, rx: 0.28 }, gate: 'b_' + z + '_gate', tint: {}, bArt: { back: w(z + '_wall_back'), side: w(z + '_wall_side'), post: w(z + '_wall_post'), front: w(g + '_wall_front'), low: w(g + '_wall_low') },
      same: Object.assign({ chochin: z + '_lamp', machiya_b: g + '_grove', kura: g + '_rock', rice_bags: g + '_bush', yanagi: z + '_small_a', laundry: z + '_small_a' }, front ? { machiya: z + '_tree_a', machiya_c: 'fa_tree_b', well: 'fa_small_b', tub: 'fa_stump' } : deep ? { chaya_2: z + '_tree_a', chaya: 'fb_tree_b', sakura: 'fb_small_b' } : { machiya_night: z + '_tree_a', chaya: 'fb_tree_b' }) };
  }
  S.skins.f_stream.deck = 'b_f_stream_bridge'; add('f_stream_bridge', { h: 385, fb: 'gate', ax: 393, ay: 345 });
  add('fa_tree_b', A); add('fb_tree_b', { h: 1058, fb: 'house', ax: 391.2, ay: 1056 }); add('fa_small_b', { h: 440, fb: 'tub' }); add('fb_small_b', { h: 211, fb: 'tree' }); add('fa_stump', { h: 141, fb: 'tub' });
  for (const g of ['fa', 'fb']) { add(g + '_grove', { h: 920, fb: 'house' }); add(g + '_rock', { h: 1082, fb: 'house' }); add(g + '_bush', { h: 198, fb: 'tub' }); }
  // 두 구역이 나눠 쓰는 그림에 구역마다 곱하는 색. wall은 담 종류마다
  const shade = (z, g, c) => { for (const k of ['tree_b', 'grove', 'bush', 'small_b', 'rock']) S.skins[z].tint['b_' + g + '_' + k] = c; S.skins[z].wall = { front: c }; };
  shade('f_bamboo', 'fa', '#e8f6c8'); shade('f_cedar', 'fa', '#cfe2e6'); shade('f_stream', 'fb', '#cdeec0'); shade('f_deep', 'fb', '#c6c4f0'); S.skins.f_deep.tint.b_fb_rock = '#a4a8d8';   // 고목숲의 바위만 더 푸르고 어둡게
  // ---------- 방패: 스킬(손과 AUTO 모두)이 같은 적의 방패에 count번 막히면 깨진다. 0이면 끔 ----------
  D.shieldWear = { count: 3, maps: ['map01'] };
  // ---------- 길 끝에서 부르는 졸개: 주인공 자리 대신 끝 문 앞, 길 끝에서 최대 to 너머까지 ----------
  D.spawn.past = { maps: ['map01', 'map02'], to: 560 };
  // ---------- 적 겉모습: 구역마다 A벌·B벌. 그림이 오면 enemyArt에 이름을 적는다(assets/sprites/forest/<벌>_<종류>.webp). 종류: grunt runner shield archer, 대장 cap_<종류>, 200칸 대장 boss_forest ----------
  D.enemyLook = { f_bamboo: 'A', f_cedar: 'A', f_stream: 'B', f_deep: 'B' };
  D.enemyTint = { A: 'rgba(120,150,70,0.20)', B: 'rgba(60,170,160,0.24)' };   // 그림이 올 때까지 지금 그림에 옅게 덧칠하는 색
  D.enemyArt = [];
}
