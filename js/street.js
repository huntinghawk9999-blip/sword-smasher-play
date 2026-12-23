// 거리 배치(기획: docs/handoff/plans/castle-town-diagonal-road.md 11절). GD.street.stages에 자리(건물·등불)가 적힌 칸에만 적용한다. 곧은 길(GD.map.straight)이 켜져 있어야 한다
// 화면은 평행 이동만 하므로 바닥·건물·옆담·뒷담은 타일로 한 번만 구워 두고, 적과 앞뒤가 바뀔 수 있는 앞담과 기둥만 G.props로 넘겨 정렬한다
// 좌표: 출발점이 (0,0)인 화면 px(가로 50 × 세로 29 격자와 같은 자리, 위가 음수)
const STREET = (() => {
  // data/street.js에서 빠진 값은 불러올 때 여기 값으로 채운다. 파일을 통째로 못 읽으면 거리 배치 없이 기존 화면으로 그린다
  const DEF = { art: {}, wall: 300, wallDiag: 282.843, trim: 14, inset: 80, back: 1500, ahead: 2400, view: 190, tiles: 31, lead: 200, forkEnd: { mode: 'open', sec: 0.3, extra: 8 }, gate: { after: 200 }, color: {}, zone: {}, halo: 'rgba(255,236,205,0.10)', stages: {} }, X0 = window.GAME_DATA.street;
  if (X0) for (const k in DEF) if (X0[k] == null) X0[k] = DEF[k]; else if (k === 'forkEnd' || k === 'gate') X0[k] = Object.assign({}, DEF[k], X0[k]);
  const R = () => GD.street, on = () => !!(R() && G.stage && R().stages[G.stage.id] && MAP.straight && PATH.g && bad !== G.stage.id);
  const O = () => { const p = toScreen(0, 0, G.cam); return { x: Math.round(p.x), y: Math.round(p.y) }; };   // 지금 화면에서 출발점의 자리
  const loc = (w, o = toScreen(0, 0, { x: 0, y: 0 })) => { const p = toScreen(w.x, w.y, { x: 0, y: 0 }); return { x: p.x - o.x, y: p.y - o.y }; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const poly = (g, P, c) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const seg = (g, a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  let CZ = '', CC = null; const COL = () => { const z = (G.stage && G.stage.zone) || ''; if (!CC || CZ !== z) { CZ = z; CC = Object.assign({}, R().color, R().zone[z]); } return CC; };   // 지금 구역의 색
  let S = null, bad = '';   // 이 칸의 배치와 구운 그림 / 굽다가 오류가 난 칸(기존 화면으로 그린다)

  // ---------- 담 그림: 파일(GD.street.art)이 있으면 그 그림, 없거나 실패하면 임시 도형 ----------
  const ART = {};
  function art(k) {
    const src = R().art[k]; if (!src) return null;
    let r = ART[k]; if (!r || r.file !== src) { r = ART[k] = imgLoad(new Image(), src, 0); r.file = src; }   // 읽기 대기열의 기록을 그대로 쓴다(따로 만들면 대기열이 끝난 줄 모르고 멈춘다)
    need(r); return r.st === 'ok' ? r.im : null;
  }
  // 대각선 담 1칸. 기준점 (0,0) = 화면 아래쪽 끝, 다음 조각은 (+100, -58). nw면 좌우 반전, front면 벽만 74 낮춘 앞담
  function diag(g, front, nw) {
    g.save(); if (nw) g.scale(-1, 1); const cut = front ? 74 : 0, im = art('back'), C = COL();
    if (im) { if (front) { g.beginPath(); g.moveTo(-3, -108); g.lineTo(121, -108); g.lineTo(121, -58); g.lineTo(10, 6); g.lineTo(-3, 6); g.closePath(); g.clip(); } g.drawImage(im, -3, -182 + cut, 124, 188); g.restore(); return; }
    poly(g, [[10, 6], [110, -52], [110, -150 + cut], [10, -92 + cut]], nw ? C.wallLit : C.wall);
    poly(g, [[10, 6], [110, -52], [110, -58], [10, 0]], C.base);
    poly(g, [[-1, -122 + cut], [99, -180 + cut], [120, -151 + cut], [22, -93 + cut]], nw ? C.roofLit : C.roof);
    for (let i = 0; i < 8; i++) { const x = i * 12.5, y = -i * 7.25; seg(g, [x + 5, -122 + cut + y - 3], [x + 27, -94 + cut + y - 3], C.line, 3); g.fillStyle = C.line; g.beginPath(); g.arc(x + 27, -95 + cut + y, 4, 0, 7); g.fill(); }
    seg(g, [22, -93 + cut], [120, -151 + cut], C.line, 3); seg(g, [-1, -121 + cut], [100, -179.5 + cut], C.line, 9); seg(g, [-1, -122 + cut], [100, -180.5 + cut], C.ridge, 5);
    g.restore();
  }
  // 옆담 1칸(위에서 내려다본 지붕). 기준점 = 아래쪽 끝, 다음 조각은 (0, -116)
  function side(g) {
    const im = art('side'), C = COL(); if (im) { g.drawImage(im, -26, -162, 52, 132); return; }
    poly(g, [[0, -161], [-24, -147], [-24, -31], [0, -45]], C.roofLit); poly(g, [[0, -161], [24, -147], [24, -31], [0, -45]], C.roof);
    for (let i = 0; i < 8; i++) { const y = -46 - i * 14.5; seg(g, [-4, y], [-23, y + 12], C.line, 3); seg(g, [4, y], [23, y + 12], C.line, 3); }
    for (const k of [-1, 1]) seg(g, [k * 24, -147], [k * 24, -31], C.line, 3); seg(g, [0, -161], [0, -45], C.line, 11); seg(g, [0, -161], [0, -45], C.ridge, 6);
  }
  // 모서리 기둥. 기준점 = 바닥 가운데. b 몸통 반폭(높은 기둥은 뒤의 옆담 지붕 52를 가린다), r 지붕 반폭, h 몸통 높이, p 지붕 높이. 낮은 기둥 = 높은 기둥의 0.85배 폭에 몸통만 짧게
  function post(g, high) {
    const im = art('post'), C = COL(), [b, r, h, p] = high ? [26, 35, 118, 24] : [22, 30, 32, 20], k = high ? 1 : 0.85, d = b * VIEW.tilt, f = -h + r * VIEW.tilt, top = -h - p; g.save();
    if (im) { g.beginPath(); g.moveTo(-36 * k, top - 6); g.lineTo(36 * k, top - 6); g.lineTo(36 * k, 0); g.lineTo(0, d + 1); g.lineTo(-36 * k, 0); g.closePath(); g.clip(); g.drawImage(im, -36 * k, top - 6, 72 * k, 163 * k); g.restore(); return; }
    poly(g, [[-b, 0], [0, d], [0, f - 4], [-b, -h + 6]], C.wallLit); poly(g, [[b, 0], [0, d], [0, f - 4], [b, -h + 6]], C.wall);
    poly(g, [[-r, -h], [0, top], [0, f]], C.roofLit); poly(g, [[r, -h], [0, top], [0, f]], C.roof);
    seg(g, [-r, -h], [0, f], C.line, 4); seg(g, [r, -h], [0, f], C.line, 4); seg(g, [0, top], [0, f], C.line, 3); g.fillStyle = C.line; g.beginPath(); g.arc(0, top, 6, 0, 7); g.fill();
    g.restore();
  }

  // ---------- 배치: 담과 기둥은 길에서 계산, 건물·등불은 데이터의 자리 ----------
  // 갈래가 정해지면(vr = 고른 갈래) 고르지 않은 길은 갈래 끝에서 100 더 간 T에서 끝나고, 뒷담 두 줄이 "∧"로 감싼다(기획 6-1절). c = 그 길의 담 자리
  const want = () => { const D = R().stages[G.stage.id]; return R().forkEnd.mode !== 'open' && D.dead && G.branch && G.branch.locked ? G.branch.pick : ''; };
  const tip = (F, o, d = 17) => { const b = -Math.SQRT2 * (F.c - o - d), at = (u, v) => ({ x: F.x + F.ux * v - F.uy * u, y: F.y + F.uy * v + F.ux * u }); return { base: at(0, b - o), pts: [at(-o, b - o - 1), at(0, b), at(o, b - o - 1)] }; };   // 가운데 선에서 o만큼 떨어진 "∧". d = 곧은 길과 대각선의 담 간격 차이(20 - 3)
  // 갈림길 바닥: 걷는 폭과 상관없이 1칸처럼 담 밑동까지 채운다. 다리마다 반폭 h(곧은 길 = 담 자리 - 20, 대각선 = 기본 폭의 절반)로 가장자리 선을 긋고 모서리는 두 선의 교점에서 만난다
  const fill = (P, M, B, T) => P.g.map((g, i) => T && i === P.g.length - 1 ? T.c - 20 : Math.abs(g.ux - g.uy) < 0.01 ? Math.ceil((roadW(g.S + g.L / 2, M) / 2 + 2) / 50) * 50 - 20 : B / 2);
  function rim(r, k) {   // [왼쪽 점들, 막힌 끝의 꼭대기, 오른쪽 점들]. k = 가장자리에서 더 나가는 만큼
    const { g } = r.P, n = g.length, side = s => { const o = i => s * (r.h[i] + k), out = [{ x: g[0].x - g[0].uy * o(0), y: g[0].y + g[0].ux * o(0) }];
      for (let i = 1; i < n; i++) { const a = g[i - 1], b = g[i], d = a.ux * b.uy - a.uy * b.ux; out.push({ x: b.x + (o(i - 1) * b.ux - o(i) * a.ux) / d, y: b.y + (o(i - 1) * b.uy - o(i) * a.uy) / d }); }
      const e = g[n - 1], z = r.tip && tip(r.tip, r.h[n - 1] + k); out.push(z ? z.pts[s < 0 ? 0 : 2] : { x: e.x + e.ux * e.L - e.uy * o(n - 1), y: e.y + e.uy * e.L + e.ux * o(n - 1) }); return out; };
    return [side(-1), r.tip ? [tip(r.tip, r.h[n - 1] + k).pts[1]] : [], side(1)];
  }
  const fading = () => R().forkEnd.mode === 'fade' && S.next, cap = () => R().tiles + (fading() ? R().forkEnd.extra : 0), fadeA = () => fading() && S.next.t0 != null ? clamp((G.t - S.next.t0) / R().forkEnd.sec, 0, 1) : 0;   // 서서히 바꾸는 동안만 옛 타일과 새 타일을 함께 두므로 장수가 는다
  const fid = it => [it.x, it.y, it.nw, it.high, !!it.post].join();
  const world = L => L.map(([x, y]) => { const u = x * 50, v = y * 29 / VIEW.tilt, c = Math.cos(VIEW.yaw), s = Math.sin(VIEW.yaw); return { x: u * c + v * s, y: v * c - u * s }; });   // 도면 격자 → 월드
  function build(vr = '') {
    const D = R().stages[G.stage.id], X = R(), src = G.paths ? [G.paths.a, G.paths.b] : [{ M: MAP, P: PATH }];
    // 길을 시작·끝 밖으로 곧게 늘린 그리기용 경로. 갈림길이면 두 갈래
    const ex = (p, h, k) => [p.x + h.ux * k, p.y + h.uy * k], roads = src.map(({ M: M0, P: P0 }, i) => {
      if (vr && 'ab'[i] !== vr) {
        const k = P0.g.findIndex(g => Math.abs(g.S - G.bAt) < 2) + 2, e = P0.p[k], h = P0.g[k - 1], T = [e.x + h.ux * 100, e.y + h.uy * 100], w = G.stage.branch['ab'[i]].width, W = P0.p.slice(0, k).map(p => [p.x, p.y]).concat([T]); W[0] = ex(P0.p[0], P0.g[0], -X.back);
        const M = Object.assign({}, M0, { path: W, bridges: [], widthAt: [[M0.widthAt[0][0] + X.back, 1e9, w]], zone: Object.assign({}, M0.zone, { ambient: {} }) }), P = buildPath(M), runs = roadRuns(P, M, 0, P.len), r = runs[runs.length - 1];
        r.pts.pop(); r.tip = { x: T[0], y: T[1], ux: h.ux, uy: h.uy, c: Math.ceil((w / 2 + 2) / 50) * 50 }; const H = fill(P, M, M0.width, r.tip); return { M: Object.assign(M, { widthAt: [] }), P, h: H, tip: r.tip };
      }
      const V = P0.p.map(p => [p.x, p.y]), n = V.length - 1; V[0] = ex(P0.p[0], P0.g[0], -X.back); V[n] = ex(P0.p[n], P0.g[n - 1], X.ahead);
      const M = Object.assign({}, M0, { path: V, bridges: [], widthAt: (M0.widthAt || []).map(([a, b, w]) => [a + X.back, b + X.back + (b > P0.len - 1 ? 1e9 : 0), w]), zone: Object.assign({}, M0.zone, { ambient: {} }) }), P = buildPath(M);   // 연기는 움직이므로 굽지 않고 smoke()에서
      if (G.paths && !D.edge) { const h = fill(P, M, M0.width); return { M: Object.assign(M, { widthAt: [] }), P, h, end: loc(P0.p[n]) }; }
      if (D.edge) { const A = i ? D.b : D; if (D.water) M.bridges = (D.bridges || []).map(([a, b]) => [a + X.back, b + X.back]); return { M, P, edge: A.edge.map(world), wall: A.wall.map(world), water: A.water && Object.fromEntries(Object.entries(A.water).map(([k, q]) => [k, q.map(world)])) }; }
      return { M, P, end: loc(P0.p[n]), runs: M.widthAt.length ? roadRuns(P, M, 0, P.len) : [{ w: roadW(0, M), pts: P.p }] };
    });
    if (G.paths) roads.forEach((r, i) => { const at = G.bAt + X.back, k = r.P.g.findIndex(g => Math.abs(g.S - at) < 2), o = roads[1 - i].P.g[k], g = r.P.g[k], h = r.P.g[k + 1] || g; r.fork = { x: g.x, y: g.y, nx: g.ux - o.ux, ny: g.uy - o.uy, end: h.S + h.L }; });
    const DV = vr ? D.dead[vr] : D; let walls = [], posts = []; const P = roads[0].P, PP = src[0].P;
    if (DV.walls) {   // 갈림길처럼 길만으로 정할 수 없는 담은 도면의 자리를 쓴다
      posts = DV.posts.map(([x, y, high, z]) => ({ x: x * 50, y: y * 29, high: !!high, z: y * 29 + z })); const at = q => posts.some(p => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 2);
      walls = DV.walls.map(([type, x0, y0, x1, y1]) => { const a = { x: x0 * 50, y: y0 * 29 }, b = { x: x1 * 50, y: y1 * 29 }; return { type, nw: b.x < a.x, a, b, c0: at(a), c1: at(b) }; });
    } else {
    // 담 중심선: 칸마다 길에서 off만큼(화면에서 세로인 길 300, 대각선 283 = 격자에 맞는 거리) 옮긴 두 줄이 만나는 점이 기둥 자리
    const up = h => Math.abs(h.ux - h.uy) < 0.01, off = h => up(h) ? X.wall : X.wallDiag;
    const node = (i, sd) => { const h = P.g[Math.min(i, P.g.length - 1)], o = sd * off(h), q = i && i < P.g.length ? PP.p[i] : P.p[i], x = q.x - h.uy * o, y = q.y + h.ux * o; if (!i || i === P.g.length) return loc({ x, y }); const v = P.g[i - 1], o2 = sd * off(v), k = ((q.x - v.uy * o2 - x) * v.uy - (q.y + v.ux * o2 - y) * v.ux) / (h.ux * v.uy - h.uy * v.ux); return loc({ x: x + h.ux * k, y: y + h.uy * k }); };
    for (const sd of [-1, 1]) P.g.forEach((h, i) => {
      const A = node(i, sd), B = node(i + 1, sd), dx = B.x - A.x, type = Math.abs(dx) < 1 ? 'side' : dx * sd < 0 ? 'back' : 'front';
      walls.push({ type, nw: dx < 0, a: A, b: B, c0: i > 0, c1: i < P.g.length - 1, sd });   // a = 화면 아래쪽 끝. c0·c1 = 그쪽 끝에 기둥이 있는지
    });
    for (let i = 0; i < walls.length - 1; i++) { const w = walls[i], v = walls[i + 1]; if (w.sd !== v.sd) continue; const high = w.type === 'back' || v.type === 'back'; posts.push({ x: w.b.x, y: w.b.y, high, z: w.b.y + (w.type === 'front' ? 59 : 1) }); }
    }
    const items = [];   // 구울 것: { z: 정렬 y, box: [x0, y0, x1, y1], draw(g) }
    const hs = D.houses.map((h, i) => [h, i + 1]).filter(([, n]) => !vr || !DV.off.includes(n - 1)).concat(vr ? DV.add.map((h, i) => [h, 1000 + i]) : []);
    hs.forEach(([[id, gx, gy, flip, sc, dy, dz, dx], n]) => { const x = gx * 50 + dx, y = gy * 29, o = { id, x, y: y + dy, flip: !!flip, sc, n }; items.push({ z: y + dz, house: o, box: [x - 260, o.y - 560, x + 320, o.y + 60] }); });
    for (const w of walls) {
      if (w.type === 'side') { const lo = w.a.y - (w.c0 ? X.trim : 0), hi = w.b.y + (w.c1 ? X.trim : 0); for (let y = lo; y > hi + 1; y -= 116) { const h = Math.min(116, y - hi); items.push({ z: y, side: [w.a.x, y, h], box: [w.a.x - 30, y - 166, w.a.x + 30, y] }); } }
      else { const W = Math.abs(w.b.x - w.a.x), N = Math.max(1, Math.ceil(W / 100 - 0.05)), sx = (w.b.x - w.a.x) / W, sy = (w.b.y - w.a.y) / W * 100, half = Math.abs(W / 100 - N + 0.5) < 0.1;   // 아래쪽 끝부터 1칸씩, 남는 반 칸은 위쪽 끝에 그림의 아래쪽 절반만
        if (half && w.type === 'front') for (const p of posts) if (Math.abs(p.x - w.b.x) + Math.abs(p.y - w.b.y) < 2) p.z = p.y + 30;
        for (let i = 0; i < N; i++) { const cut = half && i === N - 1, d = cut ? i * 100 : Math.min(i * 100, Math.max(0, W - 100)), x = w.a.x + sx * d, y = w.a.y + sy * d / 100, it = { x, y, nw: w.nw, cut, front: w.type === 'front', z: it0(w.type, y, cut ? sy / 2 : sy), box: [x - 126, y - 190, x + 126, y + 10] }; if (it.front) FRONT.push(it); else items.push(Object.assign(it, { back: true })); } }
    }
    for (const p of posts) (p.high ? items : FRONT).push(Object.assign(p, { post: true, box: [p.x - 40, p.y - 160, p.x + 40, p.y + 18] }));
    if (D.gate) for (const [gx, gy, w] of D.gate) { const x = gx * 50, y = gy * 29; items.push({ z: y, gate: { x, y, w }, box: [x - w - 80, y - 400, x + w + 80, y + 12] }); }
    else if (X.gate && D.gate !== 0) for (const { end: e } of roads) if (e) items.push({ z: e.y - X.gate.after * VIEW.tilt, gate: { x: e.x, y: e.y - X.gate.after * VIEW.tilt }, box: [e.x - 380, e.y - 520, e.x + 380, e.y] });
    items.sort((a, b) => a.z - b.z);
    return { id: G.stage.id, len: size(), vr, next: null, roads, walls, posts, items, front: FRONT.splice(0).sort((a, b) => a.z - b.z), ids: [...new Set(hs.map(h => h[0][0]))], tiles: null, pool: [], lv: bgLevel(), sig: '', made: 0 };
  }
  const size = () => (G.paths ? G.paths.a.P : PATH).len;   // 같은 배치인지 보는 값(갈래를 바꿔도 그대로)
  const FRONT = [], it0 = (type, y, sy) => type === 'back' ? y + sy : y;

  // ---------- 굽기 ----------
  const TS = 508, PAD = 2, TOP = 150;   // 타일 512×512(이음매가 보이지 않게 사방 2씩 겹친다). TOP: 화면 위쪽 원경이 덮는 높이라 굽지 않는다
  function drawItem(g, it) {
    g.save();
    if (it.house) { const o = it.house; drawProp(imgProp(o.id, o.x, o.y, hash(o.n), o.n, o), 1); }
    else if (it.side) { const [x, y, h] = it.side; g.translate(x, y); if (h < 116) { g.beginPath(); g.moveTo(-30, -26); g.lineTo(0, -45); g.lineTo(30, -26); g.lineTo(30, -30 - h); g.lineTo(0, -47 - h); g.lineTo(-30, -30 - h); g.closePath(); g.clip(); } side(g); }
    else if (it.back || it.front) { g.translate(it.x, it.y); if (it.cut) { const k = it.nw ? -1 : 1, v = it.front ? 74 : 0; g.beginPath(); [[-80, -400], [50, -400], [50, v - 155], [50, v - 148], [71, v - 121], [60, v - 127], [60, -21], [60, 60], [-80, 60]].forEach(([a, b]) => g.lineTo(a * k, b)); g.closePath(); g.clip(); } diag(g, it.front, it.nw); }
    else if (it.post) { g.translate(it.x, it.y); post(g, it.high); }
    else if (it.gate) { const { x, y } = it.gate, C = COL(), w = it.gate.w || R().wall; for (const k of [-1, 1]) { g.fillStyle = C.gateDark; g.fillRect(x + k * w - 26, y - 6, 52, 16); g.fillStyle = C.gate; g.fillRect(x + k * w - 20, y - 300, 40, 300); } g.fillStyle = C.gate; g.fillRect(x - w - 40, y - 262, w * 2 + 80, 26); g.fillStyle = C.gateDark; g.fillRect(x - w - 64, y - 326, w * 2 + 128, 34); }   // 끝 문 자리(임시)
    g.restore();
  }
  function ground(g, y0, y1) {   // 바닥 → 배수로·경계석 → 길 → 돌바닥. 두 갈래는 층마다 같이 그려 한 길의 선이 다른 길 위로 지나가지 않게 한다
    const X = R(), Z = MAP.zone, C = COL();
    g.fillStyle = C.lot; g.fillRect(-4000, y0, 8000, y1 - y0);
    g.strokeStyle = C.lotLine; g.lineWidth = 2; g.beginPath(); for (let k = Math.floor((y0 - 2400) / 116) * 116; k < y1 + 2400; k += 116) { g.moveTo(-2000, k - 1160); g.lineTo(2000, k + 1160); g.moveTo(-2000, k + 1160); g.lineTo(2000, k - 1160); } g.stroke();
    g.save(); g.scale(1, VIEW.tilt); g.rotate(VIEW.yaw); g.lineJoin = 'miter'; g.lineCap = 'butt';
    const E = S.roads[0].edge, ring = q => { g.beginPath(); line(q[0]); [...q[1]].reverse().forEach(p => g.lineTo(p.x, p.y)); g.closePath(); }, sides = q => { for (const l of q) { g.beginPath(); line(l); g.stroke(); } };
    const line = pts => pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)), area = (r, k) => { const [a, z, b] = rim(r, k); g.beginPath(); line(a.concat(z, b.reverse())); g.closePath(); };
    const st = (c, k) => { g.strokeStyle = g.fillStyle = c; if (E) for (const r of S.roads) { ring(r.edge); g.fill(); if (k) { g.lineWidth = k; sides(r.edge); } } else for (const r of S.roads) if (r.h) { area(r, k / 2); g.fill(); } else for (const n of r.runs) { g.lineWidth = n.w + k; g.beginPath(); line(n.pts); g.stroke(); } };
    const curb = () => { g.setLineDash([40, 6]); if (E) { g.strokeStyle = Z.ground.curb; g.lineWidth = 14; for (const r of S.roads) sides(r.edge); } else if (!S.roads[0].h) st(Z.ground.curb, 14); else { g.strokeStyle = Z.ground.curb; g.lineWidth = 7; for (const r of S.roads) { const [a, z, b] = rim(r, 3.5); for (const p of [a.concat(z), b.concat(z)]) { g.beginPath(); line(p); g.stroke(); } } } g.setLineDash([]); };
    const W = S.roads[0].water; if (W) { const all = f => S.roads.forEach(f), I = R().stages[S.id].inner; g.fillStyle = C.bank; all(r => { ring(r.wall); g.fill(); }); g.fillStyle = C.water; all(r => { ring(r.water.bank); g.fill(); }); if (I) { g.beginPath(); line(world(I)); g.closePath(); g.fill(); } g.strokeStyle = C.stone; g.lineWidth = 12; all(r => sides(r.water.shore)); g.fillStyle = C.yard; all(r => { ring(r.water.shore); g.fill(); }); channel(g, C); }   // 둑길 → 물 → 석축 → 마당
    else if (E) { g.fillStyle = C.shade; if (S.roads[1]) { g.save(); g.beginPath(); for (const r of S.roads) { line(r.wall[0]); [...r.wall[1]].reverse().forEach(p => g.lineTo(p.x, p.y)); g.closePath(); } g.fill('nonzero'); g.restore(); } else { ring(S.roads[0].wall); g.fill(); } } else {
    g.strokeStyle = C.shade; g.lineWidth = X.wall * 2 + 60; g.beginPath(); const caps = []; for (const r of S.roads) { const z = r.tip && tip(r.tip, X.wall + 30, 0); line(z ? r.P.p.slice(0, -1).concat([z.base]) : r.P.p); if (z) caps.push(z.pts); } g.stroke(); g.fillStyle = C.shade; for (const p of caps) { g.beginPath(); line(p); g.fill(); } }   // 반투명이라 한 번에 그어 겹친 곳이 진해지지 않게
    st(C.gutter, 66); st(Z.edge, 18); curb(); st(Z.road, 0);
    for (const r of S.roads) { const { M, P, fork: F } = r;
      let a = P.len, b = 0; for (let s = 0; s <= P.len; s += 40) { const y = loc(pathAt(s, P)).y; if (y > y0 - 260 && y < y1 + 260) { a = Math.min(a, s); b = Math.max(b, s); } } if (b <= a) continue; MAP = M; PATH = P; g.save(); if (E) { ring(r.edge); g.clip(); } else if (r.h) { area(r, -4); g.clip(); }
      if (!F) { drawFloor(Z, a, b); g.restore(); continue; }
      if (a < F.end) { const L = 6000 / Math.hypot(F.nx, F.ny), x = F.nx * L, y = F.ny * L; g.save(); g.beginPath(); g.moveTo(F.x - y, F.y + x); g.lineTo(F.x + y, F.y - x); g.lineTo(F.x + y + x, F.y - x + y); g.lineTo(F.x - y + x, F.y + x + y); g.closePath(); g.clip(); drawFloor(Z, a, Math.min(b, F.end - 1)); g.restore(); }   // 갈라지는 곳은 두 방향의 가운데 선에서 나눈다
      if (b > F.end) drawFloor(Z, Math.max(a, F.end + 1), b); g.restore();
    }
    g.restore();
  }
  // 그림이 모두 오거나 실패로 정해진 뒤에 굽는다(준비 화면이 기다려 주므로 보통 한 번). 기다리는 동안은 전에 구운 것을 그대로 쓴다
  function sig() { let s = ''; for (const id of S.ids) s += bgImg(id) ? 1 : bgWait(id) ? 'w' : 0; for (const k of ['back', 'side', 'post']) s += art(k) ? 1 : ART[k] && R().art[k] && waiting(ART[k]) ? 'w' : 0; return s; }
  const WAIT = { st: 'wait', late: false };   // 굽는 동안 준비 화면을 띄우는 기록(PREP.need)
  const paint = fn => { const c0 = ctx, map0 = MAP, path0 = PATH, lv = bgLevel; try { bgLevel = () => S.lv; fn(); } finally { ctx = c0; MAP = map0; PATH = path0; bgLevel = lv; } };   // 화질 단계는 처음 값으로 고정(전투 중 내려가도 타일끼리 무늬가 달라지지 않게)
  function near(o, e) {   // 화면(+여유 e)에 걸친 타일의 이름
    const m = R().view + e, out = []; for (let ty = Math.floor((TOP - e - o.y) / TS); ty * TS < L.battleBottom + m - o.y; ty++) for (let tx = Math.floor((-m - o.x) / TS); tx * TS < L.W + m - o.x; tx++) out.push(tx + ',' + ty); return out;
  }
  const decks = () => (R().stages[S.id].decks || []).map(([gx, lo, hi, w]) => ({ x: gx * 50, y0: hi * 29, y1: lo * 29, w }));   // 다리: 가운데 x, 위·아래 y, 반폭
  function channel(g, C) {   // 길을 가로지르는 큰 물길(화면에서 가로 띠)
    g.save(); g.rotate(-VIEW.yaw); g.scale(1, 1 / VIEW.tilt);
    for (const d of decks()) { g.fillStyle = C.water; g.fillRect(-4000, d.y0, 8000, d.y1 - d.y0); g.fillStyle = C.stone; g.fillRect(-4000, d.y0 - 4, 8000, 14); g.fillRect(-4000, d.y1 - 5, 8000, 7); }
    g.restore();
  }
  function rails(g, y0, y1) {   // 다리 판과 물가 돌난간(높이 38). 적의 발에서 118 넘게 떨어져 있어 바닥에 같이 굽는다
    const Q = R().stages[S.id].water, C = COL(); if (!Q) return; const D = decks(), on = y => D.some(d => y > d.y0 - 8 && y < d.y1 + 8);
    for (const d of D) { g.fillStyle = C.deck; g.fillRect(d.x - d.w, d.y0 - 6, d.w * 2, d.y1 - d.y0 + 12); g.fillStyle = C.deckLine; for (let y = d.y0 + 12; y < d.y1; y += 23) g.fillRect(d.x - d.w, y, d.w * 2, 3); }
    const RL = [Q, (R().stages[S.id].b || {}).water].filter(Boolean).flatMap(q => q.rail), RD = S.roads, inside = p => { const w = world([[p[0] / 50, p[1] / 29]])[0]; return RD[1] && RD.some(r => { const m0 = MAP, p0 = PATH; MAP = r.M; PATH = r.P; const q = projPath(w.x, w.y), v = Math.abs(q.lat) < roadW(q.s) / 2 + 30; MAP = m0; PATH = p0; return v; }); };   // 갈림목에서는 다른 갈래 바닥 위로 난간이 지나가지 않게
    for (const l of RL) for (let i = 1; i < l.length; i++) { const a = [l[i - 1][0] * 50, l[i - 1][1] * 29], b = [l[i][0] * 50, l[i][1] * 29], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 58)), at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1); if (Math.max(p[1], q[1]) < y0 - 60 || Math.min(p[1], q[1]) > y1 + 60 || inside([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) continue; const red = on((p[1] + q[1]) / 2); for (const h of [32, 16]) seg(g, [p[0], p[1] - h], [q[0], q[1] - h], red ? C.deckRail : h > 20 ? C.rail : C.railDark, h > 20 ? 6 : 4); g.fillStyle = red ? C.deckRail : C.rail; g.fillRect(p[0] - 4, p[1] - 38, 8, 38); } }
  }
  function ripple(o) {   // 흐르는 물결: 물길 가운데 선과 큰 물길에 점선만
    const Q = R().stages[G.stage.id], C = COL(); if (!Q.water) return; ctx.save(); ctx.translate(o.x, o.y); ctx.strokeStyle = C.ripple; ctx.lineWidth = 4; ctx.setLineDash([42, 96]); ctx.lineDashOffset = -G.t * 45;
    for (const W of [Q.water, Q.b && Q.b.water]) if (W) for (let k = 0; k < 2; k++) { if (Q.b && k === (W === Q.water ? 0 : 1)) continue; const s = W.shore[k], b = W.bank[k]; for (const f of [0.35, 0.7]) { ctx.beginPath(); s.forEach((p, i) => { const x = (p[0] + (b[i][0] - p[0]) * f) * 50, y = (p[1] + (b[i][1] - p[1]) * f) * 29; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); } }
    for (const d of (Q.decks || [])) for (const f of [0.25, 0.5, 0.75]) for (const sd of [-1, 1]) { const y = (d[1] + (d[2] - d[1]) * f) * 29, x = d[0] * 50 + sd * (d[3] + 6); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sd * 1400, y); ctx.stroke(); }
    ctx.restore();
  }
  let POOL = null, HALO = null;
  function night(g, x, y, N) {
    const Q = (MAP.zone || {}).night; if (!Q) return; g.fillStyle = 'rgba(10,12,28,' + Q.dark + ')'; g.fillRect(x, y, N, N);
    if (!POOL) { POOL = mk(256, 148); const p = POOL.getContext('2d'), r = p.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,179,90,0.42)'); r.addColorStop(1, 'rgba(255,179,90,0)'); p.setTransform(1, 0, 0, 148 / 256, 0, 0); p.fillStyle = r; p.fillRect(0, 0, 256, 256); }
    for (const { house: h } of S.items) if (h && Q.lights.includes(h.id)) { const k = bgSize(h.id, bgImg(h.id)).w * h.sc / 256 * 1.6 + 0.6, w = 128 * k, t = 74 * k; if (h.x + w > x && h.x - w < x + N && h.y + t > y && h.y - t < y + N) g.drawImage(POOL, h.x - w, h.y - t, w * 2, t * 2); }
  }
  function halo() {   // 주인공 둘레의 빛(어둠을 구웠으므로 위에 옅게 더한다)
    if (!HALO) { HALO = mk(720, 720); const h = HALO.getContext('2d'), r = h.createRadialGradient(360, 360, 0, 360, 360, 360); r.addColorStop(0, R().halo); r.addColorStop(0.8, R().halo); r.addColorStop(1, R().halo.replace(/[\d.]+\)$/, '0)')); h.fillStyle = r; h.fillRect(0, 0, 720, 720); }
    ctx.drawImage(HALO, G.pl.x - 360, G.pl.y - 360);
  }
  function tile(key, keep, V = S) {   // 한 장 굽는다. 정한 장수를 넘으면 가장 먼 것의 캔버스를 다시 쓴다
    const [tx, ty] = key.split(',').map(Number), N = TS + PAD * 2, x = tx * TS - PAD, y = ty * TS - PAD; let c = S.pool.pop() || null;
    if (!c && S.tiles.size + (S.next ? S.next.tiles.size : 0) >= cap()) { let far = null, d = -1; for (const [k, t] of S.tiles) { const v = Math.hypot(t.x - x, t.y - y); if (!keep.includes(k) && v > d) { d = v; far = k; } } if (far) { c = S.tiles.get(far).c; S.tiles.delete(far); } }
    c = c || mk(N, N); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, -x, -y);
    const S0 = S, lv = S.lv; try { S = V; S.lv = lv; paint(() => { ctx = g; MAP = S.roads[0].M; PATH = S.roads[0].P; ground(g, y, y + N); MAP = S.roads[0].M; rails(g, y, y + N); night(g, x, y, N); PATH = S.roads[0].P; for (const it of S.items) if (it.box[0] < x + N && it.box[2] > x && it.box[1] < y + N && it.box[3] > y) drawItem(g, it); }); } finally { S = S0; }
    V.tiles.set(key, { c, x, y }); S.made++;
  }
  function sprites() {   // 정렬할 앞담·낮은 기둥: 모양이 같으면 한 장을 같이 쓴다
    const K = {}; for (const it of S.front) { const [x0, y0, x1, y1] = it.box, k = it.post ? 'p' + it.high : 'f' + it.nw; it.spr = K[k] = K[k] || (() => { const c = mk(x1 - x0, y1 - y0), g = c.getContext('2d'); g.translate(it.x - x0, it.y - y0); it.post ? post(g, it.high) : diag(g, true, it.nw); return c; })(); }
    S.sprMB = Object.values(K).reduce((a, c) => a + c.width * c.height * 4, 0) / 1048576;
  }
  // 갈래가 정해지면 담과 길이 달라진 타일만 새로 만든다. 옛 화면을 둔 채 한 장면에 한 장씩 준비했다가 화면에 걸친 것이 다 되면 한꺼번에 바꾼다
  function change(N) {   // 옛 배치와 새 배치에서 달라진 자리(상자들)
    const id = it => it.house ? 'h' + it.house.n : [it.side ? it.side : it.gate ? 'g' + it.gate.x : [it.x, it.y, it.nw, it.high, !!it.post]].join(), A = new Map(S.items.map(i => [id(i), i])), B = new Map(N.items.map(i => [id(i), i])), out = [];
    for (const [k, i] of A) if (!B.has(k)) out.push(i.box); for (const [k, i] of B) if (!A.has(k)) out.push(i.box);
    S.roads.forEach((r, i) => { const n = N.roads[i], [L, D] = r.P.len > n.P.len ? [r, n] : [n, r]; if (L.P.len !== D.P.len) for (let s = D.P.len - 700; s < L.P.len; s += 100) { const q = loc(pathAt(s, L.P)); out.push([q.x - 420, q.y - 420, q.x + 420, q.y + 420]); } }); return out;
  }
  const hit = (k, B) => { const [tx, ty] = k.split(','), x = tx * TS - PAD, y = ty * TS - PAD, N = TS + PAD * 2; return B.some(b => b[0] < x + N && b[2] > x && b[1] < y + N && b[3] > y); };
  function swap() {
    const N = S.next, { tiles, pool, made, sig, lv } = S; for (const [k, t] of tiles) if (hit(k, N.boxes)) { pool.push(t.c); tiles.delete(k); } for (const [k, t] of N.tiles) tiles.set(k, t);
    S = Object.assign(N, { tiles, pool, made, sig, lv, next: null }); sprites(); S.pool.length = Math.min(S.pool.length, Math.max(0, R().tiles - S.tiles.size));
  }
  function stock(o) {   // 화면에 걸친 것은 바로, 둘레는 한 장면에 한 장씩. 준비 화면 동안은 12ms씩 나눠 둘레까지 채운다
    const must = near(o, 0), mid = k => { const [x, y] = k.split(','); return Math.hypot((x - -0.5) * TS + o.x - L.W / 2, (y - -0.5) * TS + o.y - (TOP + L.battleBottom) / 2); }, all = [...new Set(must.concat(near(o, R().lead).sort((a, b) => mid(a) - mid(b))))].slice(0, R().tiles), lack = k => !S.tiles.has(k), held = prepHold() && !WAIT.late, t0 = performance.now();
    if (held) { for (const k of all) if (lack(k)) { if (performance.now() - t0 > 12) { PREP.idle = 0; need(WAIT); break; } tile(k, all); } return; }
    let n = 0; for (const k of must) if (lack(k)) { if (S.next && !S.pool.length && S.tiles.size + S.next.tiles.size >= cap() && [...S.tiles.keys()].every(q => must.includes(q))) swap(); if (lack(k)) { tile(k, S.next ? must : all); n++; } }   // 바꾸는 중에 장수가 다 차면 먼저 바꿔서 캔버스를 비운다
    if (S.next) { const N = S.next, k = must.find(k => hit(k, N.boxes) && !N.tiles.has(k)); if (k && S.tiles.size + N.tiles.size < cap() + S.pool.length || k && [...S.tiles.keys()].some(q => !must.includes(q))) { if (!n) tile(k, must, N); return; } if (R().forkEnd.mode === 'fade' && !k) { if (N.t0 == null) { N.t0 = G.t; const S0 = S; S = N; try { sprites(); } finally { S = S0; } } if (fadeA() < 1) return; } swap(); for (const q of must) if (lack(q)) tile(q, all); return; }   // 장수가 다 차면 만든 것까지 바꾸고 나머지는 비워진 캔버스로 바로 만든다
    if (!n) { const k = all.find(lack); if (k) tile(k, all); }
  }
  function draw() {   // 바닥 층을 그리고, 적과 같이 정렬할 앞담·기둥을 돌려준다
    try {
      if (!S || S.id !== G.stage.id || S.len !== size()) { FRONT.length = 0; S = build(want()); }
      if (S.tiles && (S.next || S).vr !== want()) { FRONT.length = 0; const N = build(want()); N.tiles = new Map(); N.boxes = change(N); S.next = N; if (prepHold()) swap(); }
      const k = sig(); if (S.sig !== k && !k.includes('w')) { if (S.next) { const N = S.next; N.lv = S.lv; N.made = S.made; N.pool = []; S = N; S.tiles = null; } S.sig = k; S.pool = S.tiles ? [...S.tiles.values()].map(t => t.c) : []; S.tiles = new Map(); sprites(); WAIT.late = false; }
      if (S.tiles) stock(O());
    } catch (e) { console.warn('거리 배치를 굽지 못함 → 기존 화면', e); bad = G.stage.id; S = null; return null; }
    if (!S.tiles) { ctx.fillStyle = COL().lot; ctx.fillRect(-R().view, -R().view, L.W + R().view * 2, L.battleBottom + R().view * 2); return []; }
    const o = O(), MG = R().view, out = [];
    for (const t of S.tiles.values()) { const x = o.x + t.x, y = o.y + t.y; if (x < L.W + MG && x + TS > -MG && y < L.battleBottom + MG && y + TS > -MG) ctx.drawImage(t.c, x, y); }
    const fa = fadeA(); if (fa) { ctx.save(); ctx.globalAlpha *= fa; for (const [k, t] of S.next.tiles) if (hit(k, S.next.boxes)) ctx.drawImage(t.c, o.x + t.x, o.y + t.y); ctx.restore(); }
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, VIEW.tilt); ctx.rotate(VIEW.yaw); drawDecals(MAP.zone, Math.max(0, G.cam.s - 1500), Math.min(PATH.len, G.cam.s + 2500)); ctx.restore();
    ripple(o); smoke(o); if ((MAP.zone || {}).night) halo();
    { const q0 = R().stages[G.stage.id].omon; if (q0 && Math.abs(q0 - G.cam.s) < 2600) { const q = pathAt(q0), p = toScreen(q.x, q.y, G.cam); out.push(imgProp(MAP.zone.gate.img, p.x, p.y + 30, 0, 0)); } }   // 유곽 대문
    const fs = S.front.map(it => [it, 1]); if (fa) { const A = new Set(S.front.map(fid)), B = new Set(S.next.front.map(fid)); for (const q of fs) if (!B.has(fid(q[0]))) q[1] = 1 - fa; for (const it of S.next.front) if (!A.has(fid(it))) fs.push([it, fa]); }
    for (const [it, al] of fs) { const x = Math.round(o.x + it.box[0]), y = Math.round(o.y + it.box[1]); if (x < L.W + MG && x + it.spr.width > -MG && y < L.battleBottom + MG && y + it.spr.height > -MG) out.push({ kind: 'spr', spr: it.spr, sx: x, sy: y, x: o.x + it.x, y: o.y + it.z, w: it.spr.width / 2, h: it.spr.height, n: 0, al }); }
    return out;
  }
  function smoke(o) {   // 굴뚝 연기: drawImgProp과 같은 규칙(3채 중 1채)
    const A = (MAP.zone || {}).ambient; if (!A || !A.smoke || bgLevel() !== 2) return; const t = G.t;
    ctx.save(); ctx.fillStyle = '#c8c4c0';
    for (const { house: q } of S.items) { if (!q || (GD.bgImages.items[q.id].h || 0) < 400 || hash(q.n * 1.7) >= A.smoke) continue; const im = bgImg(q.id); if (!im) continue; const z = bgSize(q.id, im), x = o.x + q.x, y = o.y + q.y, hh = hash(q.n); if (x < -260 || x > L.W + 260 || y - z.h > L.battleBottom || y < 0) continue;
      for (let i = 0; i < 6; i++) { const ph = (t * 0.35 + i / 6 + hh) % 1; ctx.globalAlpha = 0.28 * (1 - ph); ctx.beginPath(); ctx.arc(x + z.w * 0.18 + Math.sin(t + i) * 8 + ph * 30, y - z.h * 0.9 - ph * 150, 10 + ph * 26, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
  }

  // ---------- 적: 담 안에서만 ----------
  const foot = e => (e.size || 0) * 0.42;
  function keep(e) {   // 적의 발이 길 가장자리 안쪽 inset을 넘으면 가장 가까운 변으로 되돌린다. 갈래가 정해지기 전에는 두 갈래 중 하나의 안쪽이면 그대로 둔다
    const f = foot(e), w = toWorld(e.x, e.y + f, G.cam), map0 = MAP, path0 = PATH, two = G.paths && !G.branch.locked; let best = null, n = 0;
    try {
      for (const r of two ? [G.paths.a, G.paths.b] : [{ M: MAP, P: PATH }]) {
        MAP = r.M; PATH = r.P; const q = projPath(w.x, w.y), m = roadW(q.s) / 2 - R().inset, l = Math.abs(q.lat); if (l <= m) { n++; continue; } if (best && l - m >= best.d) continue;
        best = { d: l - m, v: q.s > 0 && q.s < PATH.len ? pathOff(q.s, Math.sign(q.lat) * m) : { x: q.px + (w.x - q.px) * m / l, y: q.py + (w.y - q.py) * m / l } };
      }
    } finally { MAP = map0; PATH = path0; }
    const seen = e.seen; e.seen = e.x > -e.size / 2 && e.x < L.W + e.size / 2 && e.y > 0;   // 화면에 보이던 적
    const B = G.branch; if (B && B.locked && B.kt == null) B.kt = G.t; if (n) return; const soft = two || B && G.t - B.kt < 0.5;   // 갈래가 정해진 직후에만 서서히. 평소에는 찌르기·넉백으로 밀린 만큼 바로 담 안에 맞춘다
    const p = toScreen(best.v.x, best.v.y, G.cam), dx = p.x - e.x, dy = p.y - f - e.y, k = seen && soft ? Math.min(1, 32 / (Math.hypot(dx, dy) || 1)) : 1; e.x += dx * k; e.y += dy * k; e.seen = e.x > -e.size / 2 && e.x < L.W + e.size / 2 && e.y > 0;   // 갈래가 정해질 때 보이던 적은 순간 이동하지 않게 한 장면에 32까지만 옮긴다. 화면에 처음 나오는 장면은 한 번에 옮긴다
  }
  const drop = () => { S = null; };   // 전투에서 메뉴로 나가면 구운 그림을 놓아 준다("다시 출격"은 메뉴를 거치지 않아 남아 있는 타일을 그대로 쓰고 모자란 것만 굽는다)
  const leave = id => { if (S && S.id !== id) S = null; };   // 다른 칸으로 가면 구운 그림을 놓아 준다(같은 칸을 다시 하면 그대로 쓴다)
  const holes = () => { const o = O(), m = R().view; return S && S.tiles ? near(o, -m).filter(k => !S.tiles.has(k)).length : 0; };   // 검사용: 화면 안에 비어 있는 타일 수
  return { on, draw, keep, leave, drop, holes, get info() { return S && S.tiles && { tiles: S.tiles.size + (S.next ? S.next.tiles.size : 0), made: S.made, vr: S.vr, busy: !!S.next, fade: fadeA(), MB: +((S.tiles.size + (S.next ? S.next.tiles.size : 0)) * (TS + PAD * 2) ** 2 * 4 / 1048576 + S.sprMB).toFixed(1), posts: S.posts, walls: S.walls, front: S.front.length, items: S.items.length }; } };
})();
