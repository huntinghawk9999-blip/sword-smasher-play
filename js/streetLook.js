// 거리와 숲길의 모습을 굽는 그림들(기획: docs/handoff/plans/map-look-fix.md). 값과 스위치는 data/look.js, 부르는 곳은 js/street.js의 바닥 굽기뿐이다
// 무늬는 길이 아니라 땅에 고정한다(거리 좌표 = 출발점이 (0,0)인 화면 px). 그래서 길이 어느 쪽으로 꺾여도 이음 줄이 없다
const STREETLOOK = (() => {
  const K = () => { const Q = window.GAME_LOOK; return Q && Q.on ? Q : null; }, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // ---------- 담 뒤: 구역의 그림 한 장 ----------
  let BK = null, SPOT = null;   // 지금 구역의 한 장(구역이 바뀌면 같은 캔버스에 다시 굽는다) / 등불 밑의 그늘
  const back = z => { const Q = K(); return Q && (Q.behind || {})[z] || null; }, ids = (z, id) => { const Q = back(z), P = K() && (K().plaza || {})[id]; return [...new Set((Q ? Q.im : []).concat(P ? [P.lamp.im, P.flower.im] : []))].filter(n => GD.bgImages.items[n]); };
  function sheet(z) {   // 못 읽은 그림은 빼고 굽는다. 하나도 없으면 null(예전처럼 한 가지 색)
    const Q = back(z); if (!Q) return null; const key = z + ids(z).map(n => bgImg(n) ? 1 : 0).join(''); if (BK && BK.key === key) return BK.c; const L = Q.im.map(n => GD.bgImages.items[n] && bgImg(n) ? n : null).filter(Boolean); if (!L.length) return null;
    const W = Q.dx * Q.nx, H = Q.dy * Q.ny, c = BK ? BK.c : mk(W, H), g = c.getContext('2d'), h = (a, b) => hash(a * 7.3 + b * 3.1 + 1), at = []; c.width = W; c.height = H; g.fillStyle = Q.base || '#17130f'; g.fillRect(0, 0, W, H);
    for (let j = 0; j < Q.ny; j++) for (let i = 0; i < Q.nx; i++) { const n = L[(i * 3 + j * 7 + (h(i + 5, j) > 0.5 ? 1 : 0)) % L.length], im = bgImg(n), k = Q.k || Q.w / im.width * (/bush/.test(n) ? 0.7 : 1); at.push({ im, x: (i + (j % 2) * 0.5) * Q.dx + (h(i, j) - 0.5) * Q.dx * 0.2, y: j * Q.dy + (h(j, i + 9) - 0.5) * Q.dy * 0.3, w: im.width * k, h: im.height * k, flip: h(i + 2, j + 4) < 0.3 }); }
    for (let y0 = -H; y0 <= H * 2; y0 += H) for (const o of at) for (const x0 of [-W, 0, W]) { const x = o.x + x0, y = o.y + y0; if (y - o.h > H || y < 0 || x - o.w / 2 > W || x + o.w / 2 < 0) continue; g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1); g.drawImage(o.im, -o.w / 2, -o.h, o.w, o.h); g.restore(); }   // 뒤에서 앞으로. 가장자리를 넘는 그림은 맞은편에도 그려 이음매를 없앤다
    g.globalCompositeOperation = 'multiply'; g.fillStyle = Q.mul; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = Q.veil; g.fillRect(0, 0, W, H); BK = { key, c }; return c;
  }
  function spot() { if (SPOT) return SPOT; const { r, color: q } = K().lamp; SPOT = mk(r * 2, r * 2); const g = SPOT.getContext('2d'), e = g.createRadialGradient(r, r, r / 6, r, r, r); e.addColorStop(0, `rgba(${q},0.92)`); e.addColorStop(0.5, `rgba(${q},0.72)`); e.addColorStop(1, `rgba(${q},0)`); g.fillStyle = e; g.fillRect(0, 0, r * 2, r * 2); return SPOT; }
  function behind(g, z, x, y, N, items) {   // 타일 한 장(x, y에서 N×N)의 담 뒤. 그렸으면 true
    const c = sheet(z); if (!c) return false; g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(x, y, N, N);
    const { r } = K().lamp, h = r * 0.62; for (const { house: o } of items) if (o && (GD.bgImages.items[o.id] || {}).fb === 'lantern' && o.x > x - r && o.x < x + N + r && o.y > y - r && o.y < y + N + r) g.drawImage(spot(), o.x - r, o.y - 14 - h, r * 2, h * 2);
    return true;
  }
  // ---------- 바닥 ----------
  // 화면 좌표의 격자(가로 cw × 세로 ch)에 정해진 자리마다 하나씩. 되풀이되는 한 장(가로 nx칸, 세로 ny칸)에서는 맞은편과 이어지게 번호를 돌린다
  const H2 = (a, b) => hash(a * 12.9898 + b * 78.233 + 0.123), INV = (x, y) => { const v = y / VIEW.tilt, c = Math.cos(VIEW.yaw), s = Math.sin(VIEW.yaw); return [x * c + v * s, v * c - x * s]; };
  const SCR = g => { g.rotate(-VIEW.yaw); g.scale(1, 1 / VIEW.tilt); };   // 바닥 변환을 풀어 화면 좌표로
  const wrap = (nx, ny, pad, f) => { for (let i = -pad; i < nx + pad; i++) for (let j = -pad; j < ny + pad; j++) f(i, j, ((i % nx) + nx) % nx, ((j % ny) + ny) % ny); };
  function pebbles(g, nx, ny, cw, ch, cols, dens, sz, seed) { wrap(nx, ny, 1, (i, j, a, b) => { const h = H2(a + seed, b); if (h > dens) return; const k = h / dens; g.fillStyle = cols[Math.floor(H2(a, b + seed) * cols.length)]; g.beginPath(); g.ellipse((i + H2(a, b + 3)) * cw, (j + H2(a + 5, b)) * ch, sz * (0.5 + k), sz * (0.28 + k * 0.4), 0, 0, 7); g.fill(); }); }
  function tufts(g, nx, ny, cw, ch, col, dens, seed) { g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); wrap(nx, ny, 1, (i, j, a, b) => { if (H2(a + seed, b * 3 + 1) > dens) return; const x = (i + H2(a, b + 9)) * cw, y = (j + H2(a + 7, b)) * ch; for (let q = -2; q <= 2; q++) { g.moveTo(x + q * 3, y); g.lineTo(x + q * 6.5, y - 15 + Math.abs(q) * 3.5); } }); g.stroke(); }
  function blob(g, x, y, rx, ry, n, seed) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + H2(seed, i) * 0.35, k = 0.82 + 0.3 * H2(seed + 3, i), X = x + Math.cos(a) * rx * k, Y = y + Math.sin(a) * ry * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); }
  let TX = {};   // 되풀이해 까는 한 장들 { 이름: { z, c } }. 구역이 바뀌면 다시 굽는다
  function tex(name, z, W, H, draw) { let t = TX[name]; if (t && t.z === z) return t.c; const c = t ? t.c : mk(W, H), g = c.getContext('2d'); c.width = W; c.height = H; draw(g); TX[name] = { z, c }; return c; }
  const TEX = {
    soil: (z, Q) => tex('soil', z, 1040, 528, g => { g.fillStyle = Q.soil; g.fillRect(0, 0, 1040, 528); g.globalAlpha = 0.26; wrap(8, 8, 2, (i, j, a, b) => { g.fillStyle = Q.sd[Math.floor(H2(a + 2, b) * 3)]; g.beginPath(); g.ellipse((i + H2(b, a)) * 130, (j + H2(a + 3, b)) * 66, 80 + 60 * H2(a, b + 1), 24 + 20 * H2(a, b + 2), 0, 0, 7); g.fill(); }); g.globalAlpha = 0.6; pebbles(g, 26, 22, 40, 24, Q.sd, 0.42, 6, 23); }),
    verge: (z, Q) => tex('verge', z, 552, 331, g => { g.fillStyle = Q.verge; g.fillRect(0, 0, 552, 331); pebbles(g, 23, 23, 24, 331 / 23, Q.vd, 0.62, 7, 41); tufts(g, 12, 12, 46, 331 / 12, Q.tuft, Q.soil ? 0.5 : 0.1, 71); }),
    // 마을의 판석: 바닥 격자에 맞춘 마름모 방향의 돌. 한 줄 높이 70.71, 길이는 네 가지로 섞는다. 가로 800, 세로 928마다 꼭 맞게 되풀이된다(판석 8줄 = 화면에서 (-400, 232), 한 묶음 565.68 = (400, 232))
    slab: (z, Q) => tex('slab', z, 800, 928, g => {
      const RW = 100 / Math.SQRT2, B = RW * 8, CUT = [[0, 2, 3.5, 5.5, 8], [0, 2.5, 4, 6, 8], [0, 1.5, 3.5, 6, 8], [0, 2, 4.5, 6.5, 8]], T = Array.from({ length: 6 }, () => new Path2D()), seam = new Path2D(), lite = new Path2D(), A = Q.tn;
      for (let k = -10; k < 18; k++) for (let m = -2; m < 4; m++) { const id = (((k + 8 * m) % 32) + 32) % 32, c = CUT[Math.floor(H2(id, 1) * 4)], y = k * RW; for (let i = 0; i < 4; i++) { const x = m * B + (k & 1) * RW * 1.25 + c[i] * RW, w = (c[i + 1] - c[i]) * RW; T[Math.floor(H2(id * 5 + i, 4) * 6)].rect(x, y, w, RW); seam.rect(x, y, w, RW); lite.moveTo(x + 5, y + RW - 5); lite.lineTo(x + 5, y + 5); lite.lineTo(x + w - 5, y + 5); } }
      g.fillStyle = Q.slab; g.fillRect(0, 0, 800, 928); g.scale(1, VIEW.tilt); g.rotate(VIEW.yaw); [[255, 0.9], [255, 0.45], [0, 0], [0, 0.5], [0, 1], [0, 1.5]].forEach(([v, a], i) => { if (!a) return; g.fillStyle = `rgba(${v},${v},${v},${A * a})`; g.fill(T[i]); }); g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2.5; g.stroke(lite); g.strokeStyle = 'rgba(0,0,0,0.30)'; g.lineWidth = 4; g.stroke(seam); })
  };
  const lay = (g, c, x, y, N) => { g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(x - 2, y - 2, N + 4, N + 4); };
  // 길 가운데 선에서 떨어진 거리(갈림길이면 가까운 길). 바닥 좌표
  const latOf = (roads, x, y) => { const [X, Y] = INV(x, y); let m = 1e9; for (const r of roads) for (let i = 1; i < r.P.p.length; i++) { const a = r.P.p[i - 1], b = r.P.p[i], dx = b.x - a.x, dy = b.y - a.y, t = clamp(((X - a.x) * dx + (Y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); m = Math.min(m, Math.hypot(X - a.x - dx * t, Y - a.y - dy * t)); } return m; };
  function flags(g, x0, y0, N, Q, roads, W) {   // 둥근 돌: 그늘 → 돌 → 밝은 윗면. 가장자리로 갈수록 드물다
    const F = Q.flag, cw = F.w, ch = F.w / 2;
    for (let j = Math.floor((y0 - 90) / ch); j * ch < y0 + N + 90; j++) for (let i = Math.floor((x0 - 160) / cw) - 1; i * cw < x0 + N + 160; i++) {
      const x = (i + (j & 1) * 0.5 + 0.5 + 0.12 * (H2(i, j) - 0.5)) * cw, y = (j + 0.5 + 0.14 * (H2(j, i) - 0.5)) * ch, d = latOf(roads, x, y) / W; if (H2(i * 3 + 1, j * 7 + 2) > F.dens * (d < F.core ? 1 : Math.max(0, 1 - (d - F.core) / (F.out - F.core)))) continue;
      const n = 6 + Math.floor(H2(i, j + 4) * 3), rx = cw * (0.44 + 0.06 * H2(i + 9, j)), ry = ch * (0.44 + 0.05 * H2(i, j + 9)), id = i * 57 + j * 131;
      g.fillStyle = 'rgba(0,0,0,0.30)'; blob(g, x, y + 5, rx + 2, ry + 2, n, id); g.fill(); g.fillStyle = Q.fc[Math.floor(H2(i + 2, j + 2) * Q.fc.length)]; blob(g, x, y, rx, ry, n, id); g.fill(); g.fillStyle = 'rgba(255,255,255,0.07)'; blob(g, x - 3, y - 3, rx * 0.8, ry * 0.74, n, id); g.fill();
      if (H2(i + 6, j + 6) < F.moss) { g.fillStyle = Q.tuft; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(x + rx * (H2(i, 3) - 0.5), y + ry * 0.5, rx * 0.5, ry * 0.36, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
  }
  function leaves(g, x0, y0, N, Q) { const long = Q.lv > 0.2; g.fillStyle = Q.leaf; for (let i = Math.floor((x0 - 20) / 58); i * 58 < x0 + N + 20; i++) for (let j = Math.floor((y0 - 20) / 34); j * 34 < y0 + N + 20; j++) { if (H2(i + 31, j) > Q.lv) continue; g.globalAlpha = 0.35 + 0.3 * H2(i, j + 7); g.beginPath(); g.ellipse((i + H2(i, j + 31)) * 58, (j + H2(i + 32, j)) * 34, long ? 13 : 7, long ? 3 : 3.5, H2(j, i + 5) * 6.28, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // 흙길의 가장자리를 따라 이끼와 풀. 다른 갈래의 길 안에는 그리지 않는다. 간격은 땅의 눈금에 맞춰, 길을 이어 구간이 달라져도 이미 구운 바닥과 맞는다
  const PT = document.createElement('canvas').getContext('2d');
  function mossy(g, y0, N, Q, inner, { rim, loc }) {
    const y1 = y0 + N, tuft = []; for (const r of inner) {
      const other = inner.filter(o => o !== r).map(o => { const [a, z, b] = rim(o, -10), P = new Path2D(); a.concat(z, [...b].reverse()).forEach((w, i) => { const p = loc(w); i ? P.lineTo(p.x, p.y) : P.moveTo(p.x, p.y); }); P.closePath(); return P; }), hit = (x, y) => other.some(P => PT.isPointInPath(P, x, y)), [a, , b] = rim(r, 0);
      for (const L of [a, b]) for (let i = 1; i < L.length; i++) { const p = loc(L[i - 1]), q = loc(L[i]); if (Math.max(p.y, q.y) < y0 - 60 || Math.min(p.y, q.y) > y1 + 60) continue; const len = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / len, uy = (q.y - p.y) / len, t0 = p.x * ux + p.y * uy, each = (gap, f) => { for (let d = Math.ceil(t0 / gap) * gap - t0; d <= len; d += gap) { const x = p.x + ux * d, y = p.y + uy * d; if (y > y0 - 60 && y < y1 + 60 && !hit(x, y)) f(x, y); } };
        each(34, (x, y) => { const u = Math.round(x / 9 + 0.01), v = Math.round(y / 9 + 0.01); g.fillStyle = H2(u, v) < 0.7 ? Q.verge : Q.vd[Math.floor(H2(v, u) * 3)]; blob(g, x + 26 * (H2(u, v + 1) - 0.5), y, 18 + 26 * H2(u + 1, v), 14 + 12 * H2(u, v + 2), 8, u * 7 + v); g.fill(); });
        each(62, (x, y) => { if (H2(Math.round(x + 0.01), Math.round(y + 0.01)) <= 0.6) tuft.push([x, y]); }); }
    }
    g.strokeStyle = Q.tuft; g.lineCap = 'round'; g.lineWidth = 3.4; g.beginPath(); for (const [x, y] of tuft) for (let c = -2; c <= 2; c++) { g.moveTo(x + c * 3, y + 6); g.lineTo(x + c * 8, y - 14 + Math.abs(c) * 4); } g.stroke();
  }
  function roots(g, y0, N, Q, roads, W, { loc }) {   // 담 밑에서 길로 뻗는 뿌리: 640마다 좌우 번갈아, 굵은 것과 가는 것 한 쌍
    for (const { P } of roads) for (const sd of [-1, 1]) for (let s = sd > 0 ? 210 : 0; s < P.len; s += 640) {
      const q = pathAt(s, P), c = loc(q); if (c.y < y0 - 300 || c.y > y0 + N + 300 || latOf(roads, c.x, c.y) > 5) continue; const id = Math.round(c.x / 50) * 31 + Math.round(c.y / 29), ux = Math.cos(q.ang), uy = Math.sin(q.ang), at = (a, b) => loc({ x: q.x - uy * a * sd + ux * b, y: q.y + ux * a * sd + uy * b });
      for (const [e, b0, l1, b1, w] of [[W + 110, 0, W - 90 - 110 * H2(id, 2), 150, 46], [W + 100, 30, W - 30 - 60 * H2(id, 3), -130, 30]]) { const A = at(e, b0), M = at((e + l1) / 2, (b0 + b1) / 2 + 150 * (H2(id, l1) - 0.5)), B = at(l1, b1);
        for (const [k, col, dy] of [[1.3, 'rgba(0,0,0,0.26)', 6], [1, Q.roots[0], 0], [0.42, Q.roots[1], -4]]) { const L = [], V = []; for (let i = 0; i <= 10; i++) { const t = i / 10, x = (1 - t) * (1 - t) * A.x + 2 * t * (1 - t) * M.x + t * t * B.x, y = (1 - t) * (1 - t) * A.y + 2 * t * (1 - t) * M.y + t * t * B.y + dy, h = w * k * (1 - t * 0.85) * 0.4; L.push([x, y - h]); V.unshift([x, y + h]); } g.fillStyle = col; g.beginPath(); L.concat(V).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); } }
    }
  }
  function wallShade(g, y0, N, walls) {   // 담이 길에 떨구는 그늘
    const Q = K().wallShade, quad = (P, a) => { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    for (const [t, ax, ay, bx, by] of walls) { const x0 = ax * 50, a = ay * 29, x1 = bx * 50, b = by * 29; if (Math.max(a, b) < y0 - 80 || Math.min(a, b) > y0 + N + 80) continue;
      if (t === 'side') { for (const [w, k] of Q.side) quad([[x0, a], [x0 + w, a + w * 0.29], [x0 + w, b + w * 0.29], [x0, b]], k); g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(x0 - 38, b, 38, a - b); } else if (t === 'back') for (const [w, k] of Q.back) quad([[x0, a], [x1, b], [x1, b + w], [x0, a + w]], k); }
  }
  // 타일 한 장의 바닥. A = js/street.js의 그리는 함수들. 그렸으면 true(없는 구역이나 옛 크기의 칸은 예전 바닥)
  function floor(g, z, x0, y0, N, A) {
    const L = K(), Q = L && (L.floor || {})[z], { S, C, Z, width, walls, st, curb, area, line, rim } = A, R = S.roads, E = R[0].edge; if (!Q || !E && !R[0].h) return false; const W = width / 2 - L.edge;
    const within = (rs, k) => { g.beginPath(); for (const r of rs) { const [a, t, b] = E ? [r.edge[0], [], r.edge[1]] : rim(r, k); line(a.concat(t, [...b].reverse())); g.closePath(); } g.clip('nonzero'); };
    const base = Q.soil ? TEX.soil(z, Q) : TEX.slab(z, Q); st(C.gutter, 66); st(Z.edge, 18); curb();
    if (E) { g.save(); within(R); SCR(g); lay(g, base, x0, y0, N); if (Q.soil) { flags(g, x0, y0, N, Q, R, W); leaves(g, x0, y0, N, Q); } g.restore(); return true; }   // 물가: 돌 가장자리는 그대로 두고 그 안만
    const inner = R.map(r => Object.assign({}, r, { h: r.P.g.map(() => W + (Q.soil ? 6 : 0)) })), each = (k, c) => { g.fillStyle = c; for (const r of inner) { area(r, k); g.fill(); } };
    g.save(); within(R, 0); g.save(); SCR(g); lay(g, TEX.verge(z, Q), x0, y0, N); g.restore();
    if (Q.soil) { each(20, 'rgba(0,0,0,0.12)'); each(8, 'rgba(0,0,0,0.12)'); }
    else { each(30, 'rgba(0,0,0,0.30)'); each(24, Q.curb); g.save(); within(inner, 24); g.setLineDash([5, 66]); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 46; for (const r of inner) { const [a, , b] = rim(r, 12); for (const p of [a, b]) { g.beginPath(); line(p); g.stroke(); } } g.restore(); }   // 갓돌: 24 두께, 71마다 끊긴 줄
    g.save(); within(inner, 0); SCR(g); lay(g, base, x0, y0, N); g.restore();
    SCR(g); if (Q.soil) { mossy(g, y0, N, Q, inner, A); flags(g, x0, y0, N, Q, R, W); leaves(g, x0, y0, N, Q); } if (Q.roots) roots(g, y0, N, Q, R, W, A); wallShade(g, y0, N, walls); g.restore(); return true;
  }
  let DZ = null; const zone = Z => { const L = K(), D = L && L.floor && Z.ground && Z.ground.decals; if (!D || !L.floor[G.stage.zone] || !(D.rut || D.puddle)) return Z; if (!DZ || DZ.of !== Z) { const d = Object.assign({}, D); delete d.rut; if (d.puddle) d.puddle = L.puddle; DZ = { of: Z, Z: Object.assign({}, Z, { ground: Object.assign({}, Z.ground, { decals: d }) }) }; } return DZ.Z; };   // 바닥 무늬를 바꾼 구역: 바퀴 자국은 빼고 웅덩이는 줄인다
  // ---------- 큰 보스와 싸우는 돌마당 ----------
  let PZ = null;   // { id, c }
  function plaza(id) {   // 이 칸의 돌마당 그림 { c, Q }. 없으면 null. 칸을 시작할 때(준비 화면) 한 번 굽는다
    const Q = K() && (K().plaza || {})[id]; if (!Q) return PZ = null; if (PZ && PZ.id === id) return PZ;
    const c = mk(Q.w, Q.h), g = c.getContext('2d'), h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, at = (t, k) => [Math.cos(t) * Q.rx * k, Math.sin(t) * Q.ry * k], TAU = 6.2832; g.translate(Q.w / 2, Q.h / 2 + 20); g.lineJoin = 'round';
    const stone = (P, col, w, moss) => { const path = dy => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)); g.closePath(); }; g.fillStyle = g.strokeStyle = 'rgba(0,0,0,0.32)'; g.lineWidth = w[0]; path(6); g.fill(); g.stroke(); g.fillStyle = g.strokeStyle = col; g.lineWidth = w[1]; path(0); g.fill(); g.stroke(); if (moss) { g.save(); path(0); g.clip(); g.fillStyle = Q.moss; g.beginPath(); g.ellipse(moss[0], moss[1], 34, 15, 0, 0, 7); g.fill(); g.restore(); } };
    const soil = g.createRadialGradient(0, 0, 0.8, 0, 0, 1.06); soil.addColorStop(0, `rgb(${Q.soil})`); soil.addColorStop(0.72, `rgb(${Q.soil})`); soil.addColorStop(1, `rgba(${Q.soil},0)`); g.save(); g.scale(Q.rx, Q.ry); g.fillStyle = soil; g.beginPath(); g.arc(0, 0, 1.06, 0, 7); g.fill(); g.restore();
    stone(Array.from({ length: 9 }, (_, i) => at(i / 9 * TAU + 0.2, 0.15)), Q.rim, [8, 8]);
    for (const [a, b, n, off, rim] of Q.rings) for (let i = 0; i < n; i++) { const t0 = (i + off + 0.05 + 0.03 * h(i, n)) / n * TAU, t1 = (i + 1 + off - 0.05 - 0.03 * h(n, i)) / n * TAU, P = []; for (let k = 0; k <= 4; k++) P.push(at(t0 + (t1 - t0) * k / 4, b - 0.012 * h(i + 3, n))); for (let k = 4; k >= 0; k--) P.push(at(t0 + (t1 - t0) * k / 4, a + 0.012)); stone(P, rim ? Q.rim : Q.stone[Math.floor(h(i * 3 + 1, n) * 4)], [9, 7], h(i + 9, n) < 0.24 && P[6]); }
    for (const sd of [-1, 1]) for (const [x0, y, f] of Q.props) { const o = f ? Q.flower : Q.lamp, im = GD.bgImages.items[o.im] && bgImg(o.im); if (!im) continue; const [sx, sy, sw, sh] = o.cut || [0, 0, im.width, im.height], x = x0 * sd; g.fillStyle = Q.glow; for (const r of [1, 0.66, 0.36]) { g.beginPath(); g.ellipse(x, y - 8, 105 * r, 58 * r, 0, 0, 7); g.fill(); } g.drawImage(im, sx, sy, sw, sh, x - sw * o.k / 2, y - sh * o.k + 6, sw * o.k, sh * o.k); }
    return PZ = { id, c, Q };
  }
  function drawPlaza(ctx) {   // 바닥 다음, 캐릭터보다 먼저. 멈추는 자리가 정해지기 전에는 굽기만 한다
    const P = plaza(G.stage.id); if (!P || !G.road || !G.road.stop) return; const q = pathAt(G.road.stop + P.Q.ahead), p = toScreen(q.x, q.y, G.cam), x = Math.round(p.x - P.Q.w / 2), y = Math.round(p.y - P.Q.h / 2 - 20); if (y < L.battleBottom + 200 && y + P.Q.h > 0) ctx.drawImage(P.c, x, y);
  }
  const drop = () => { BK = PZ = null; TX = {}; };   // 전투에서 메뉴로 나갈 때
  return { on: () => !!K(), ids, behind, floor, zone, drawPlaza, drop, get info() { const T = Object.values(TX).concat(PZ || []); return { back: BK && BK.key, tex: Object.keys(TX), plaza: PZ && PZ.id, MB: +((BK ? [BK] : []).concat(T).reduce((m, t) => m + t.c.width * t.c.height * 4, 0) / 1048576).toFixed(1) }; } };
})();
