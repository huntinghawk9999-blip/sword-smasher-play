// 기와지붕·나무다리 시험 구간(색면만). 주소에 ?tiletest=1 이 있을 때만 index.html이 불러온다
// 규격: docs/handoff/plans/tile-roof-bridge.md · 도면 03. 격자 모델은 기획 참고 코드(tile-model.cjs)를 옮긴 것
(function () {
'use strict';
const T = 100 * Math.SQRT2, PX = 100, PY = 58, TILT = 0.58;
const DIR = { U: [0, -2, 200], NE: [1, -1, T], NW: [-1, -1, T], E: [2, 0, 200], W: [-2, 0, 200] };   // 한 칸의 격자 이동, 월드 길이
const F = { U: p => -p[1], NE: p => p[0] - p[1], NW: p => -p[0] - p[1], E: p => p[0], W: p => -p[0] };   // 진행 방향으로 커지는 값
const segLen = s => s.n * DIR[s.d][2];
const isDiag = d => d === 'NE' || d === 'NW', perp = (x, y) => isDiag(x) && isDiag(y) && x !== y;
// 조각 → 구간 목록. 같은 방향은 합치고 다리 위치(칸)를 옮긴다
function toSegs(list) {
  const r = [];
  for (const [d, n, b] of list) {
    let l = r[r.length - 1]; if (!l || l.d !== d) r.push(l = { d, n: 0, br: [] });
    if (b) l.br.push([l.n, l.n + n]); l.n += n;
  }
  return r;
}
// 다리 양끝(칸 단위): U = 구간 끝에서 1.5칸(300), E·W = 꼭짓점에서 0.5칸(100), NE·NW = 1칸(141), 90도 꺾임 옆과 갈림목은 2칸
function build(list, o = {}) {
  const segs = toSegs(list), runs = [[]], bridges = [], verts = [[0, 0]]; let v = [0, 0], s = 0, carry = null;
  segs.forEach((g, i) => {
    const D = DIR[g.d], L = D[2], base = v, at = k => [base[0] + D[0] * k, base[1] + D[1] * k], p = segs[i - 1], q = segs[i + 1], f = F[g.d];
    let k0 = 0, min = carry && carry.m; if (carry && --carry.n <= 0) carry = null;
    const put = (a, b, x) => {   // U 지붕이 4칸 이상이면 넓게(반폭 4). 다리 쪽 2칸은 보통 폭으로 남겨 끝변을 격자에 맞춘다
      const R = runs[runs.length - 1], cutU = g.d === 'U', lo = a + (a > 0 ? 2 : p ? 1 : 0), hi = b - (x.max && b > g.n - 2 && !g.br.some(y => y[1] === g.n) ? 0 : x.max ? 2 : q && !o.fork ? 1 : 0);   // 꺾임 옆 1칸도 보통 폭
      R.push({ v0: at(a), v1: at(b), hw: 3, d: g.d, ...x }); if (cutU && g.n >= 4 && hi - lo >= 1) R.push({ v0: at(lo), v1: at(hi), hw: 4, d: g.d, ...x });
    };
    g.br.forEach(([x, y]) => {
      let c0, c1, e0, e1; const first = x === 0, last = y === g.n;
      if (isDiag(g.d)) { c0 = x + (first && ((o.fork && i === 1) || (p && perp(p.d, g.d))) ? 2 : 1); c1 = y - (last && q && perp(g.d, q.d) ? 2 : 1); e0 = c0 - 1; e1 = c1 + 1; }
      else { const m = g.d === 'U' ? 1.5 : 0.5; c0 = x + m; c1 = y - m; e0 = c0 - 0.5; e1 = c1 + 0.5; }
      const A = at(c0), B = at(c1), R = runs[runs.length - 1], max = [g.d, f(A)];
      const nR = R.length; put(k0, e0, { max, min }); min = null;
      if (first) for (let j = nR - 1; j >= 0 && j >= nR - 2; j--) R[j].max = max;   // 꺾임 바로 앞 지붕도 같은 선에서 자른다
      bridges.push({ d: g.d, A, B, n: c1 - c0, s0: s + c0 * L, s1: s + c1 * L });
      runs.push([]); k0 = e1; min = [g.d, f(B)]; if (last) carry = { m: min, n: 2 };
    });
    put(k0, g.n, { min });
    for (let k = 1; k <= g.n; k++) verts.push(at(k));
    v = at(g.n); s += segLen(g);
  });
  runs[0].forEach(x => { x.cutS = runs[0].some(y => y.hw === 4 && y.v0[1] === 0) ? 2 : 1; });   // 시작·끝변: 보통 폭은 반 칸, 넓은 폭은 한 칸 밖에서 평평하게
  if (segs[segs.length - 1].d === 'U') { const R = runs[runs.length - 1], w = R.some(y => y.hw === 4 && y.v1[1] === v[1]); R.forEach(x => { x.cutN = v[1] - (w ? 2 : 1); }); }
  return { segs, runs, bridges, verts, len: s, end: v };
}
const SUP = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
function inPiece(p, x) {   // 팔각형(보통 반폭 3·대각 4 / 넓은 4·대각 6)을 구간을 따라 쓸고 간 모양
  const h = x.hw, hd = h === 4 ? 6 : 4;
  for (let i = 0; i < 8; i++) { const n = SUP[i], m = q => n[0] * q[0] + n[1] * q[1]; if (m(p) > Math.max(m(x.v0), m(x.v1)) + (i < 4 ? h : hd) + 1e-6) return false; }
  if (x.max && F[x.max[0]](p) > x.max[1] + 1e-6) return false;
  if (x.min && F[x.min[0]](p) < x.min[1] - 1e-6) return false;
  if (x.cutS !== undefined && p[1] > x.cutS + 1e-6) return false;
  return !(x.cutN !== undefined && p[1] < x.cutN - 1e-6);
}
const inRun = (p, R) => R.some(x => inPiece(p, x));
// 마름모 칸(중심 a+b 홀수)을 네 조각(위오른·아래오른·아래왼·위왼)으로 나눠 채움 판정
const Q = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
function cells(R) {
  const A = [], B = [], out = new Map(); R.forEach(x => [x.v0, x.v1].forEach(v => { A.push(v[0]); B.push(v[1]); }));
  for (let a = Math.min(...A) - 7; a <= Math.max(...A) + 7; a++) for (let b = Math.floor(Math.min(...B)) - 7; b <= Math.max(...B) + 7; b++) {
    if ((a + b) % 2 === 0) continue; let m = 0;
    Q.forEach((q, i) => { if (inRun([a + q[0] / 3, b + q[1] / 3], R)) m |= 1 << i; }); if (m) out.set(a + ',' + b, { a, b, m });
  }
  return out;
}
const KIND = { 15: 'full', 3: 'half_R', 12: 'half_L', 9: 'half_T', 6: 'half_B' };
function edges(C) {   // 바깥 변 {n: 바깥 방향, p→q: 시계 방향 격자점}
  const E = [], bad = [], has = (a, b, i) => { const c = C.get(a + ',' + b); return !!(c && c.m & (1 << i)); };
  for (const { a, b, m } of C.values()) {
    const top = [a, b - 1], R = [a + 1, b], bot = [a, b + 1], L = [a - 1, b];
    if (m & 1 && !has(a + 1, b - 1, 2)) E.push({ n: 'NE', p: top, q: R });
    if (m & 2 && !has(a + 1, b + 1, 3)) E.push({ n: 'SE', p: R, q: bot });
    if (m & 4 && !has(a - 1, b + 1, 0)) E.push({ n: 'SW', p: bot, q: L });
    if (m & 8 && !has(a - 1, b - 1, 1)) E.push({ n: 'NW', p: L, q: top });
    if (m === 3) E.push({ n: 'W', p: bot, q: top }); else if (m === 12) E.push({ n: 'E', p: top, q: bot });
    else if (m === 9) E.push({ n: 'S', p: R, q: L }); else if (m === 6) E.push({ n: 'N', p: L, q: R }); else if (m !== 15) bad.push([a, b, m]);
  }
  return { E, bad };
}
const BW = 440;
function inBridge(P, b, w = BW, pad = 60) {
  const A = [b.A[0] * PX, b.A[1] * PY / TILT], B = [b.B[0] * PX, b.B[1] * PY / TILT], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, dx = P[0] - A[0], dy = P[1] - A[1], t = dx * ux + dy * uy, l = Math.abs(-dx * uy + dy * ux);
  return t >= -pad && t <= L + pad && l <= w / 2 + 1e-6;
}
// 이동 한계(중심선에서 좌우 거리): 다리 440 → 140, 보통 지붕 560 → 200, 넓은 지붕 720 → 280. 폭이 바뀌는 곳은 기울기 0.5로 서서히
function limits(m, P) {
  const raw = P.map(p => { if (m.bridges.some(b => inBridge(p, b, 900, 160))) return 140; const y = p[1] * TILT / PY, x = p[0] / PX; return m.runs.some(R => R.some(z => z.hw === 4 && Math.abs(x - z.v0[0]) < 0.3 && y <= z.v0[1] && y >= z.v1[1])) ? 280 : 200; });
  const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return raw.map((r, i) => { let v = r; for (let j = 0; j < P.length; j++) v = Math.min(v, raw[j] + Math.abs(s[j] - s[i]) * 0.5); return v; });
}

/* ---------- 색면 그리기(도면 draw.cjs와 같은 치수·색). 시작할 때 한 장에 그려 두고 매 프레임 그 그림만 옮긴다 ---------- */
const C = { face: '#56596a', rib: '#494c5b', ribL: '#666a7c', eave: '#343847', cap: '#8a90a2', ridge: '#3c4050', deck: '#6e5034', gap: '#54391f', beam: '#3f2a18', rail: '#8a6440', thr: '#8f6b44', dark: '#12141c' };
const S = p => [p[0] * PX, p[1] * PY], dn = (p, h) => [p[0], p[1] + h], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], FRONT = ['S', 'SE', 'SW'];
let g = null;   // 지금 그리는 소형 캔버스
const trace = a => { a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
const poly = (a, f, st, w) => { g.beginPath(); trace(a); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = w; g.stroke(); } };
const line = (a, b, c, w) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const fade = (y, h, c) => { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, c); l.addColorStop(1, C.dark); return l; };
function wall(e) { const p = S(e.p), q = S(e.q), y = Math.min(p[1], q[1]); poly([p, q, dn(q, 120), dn(p, 120)], fade(y, 120 + Math.abs(p[1] - q[1]), '#4a4048')); }
function edge(e) {
  const p = S(e.p), q = S(e.q);
  if (FRONT.includes(e.n)) {   // 처마 + 막새
    poly([p, q, dn(q, 28), dn(p, 28)], C.eave); const n = e.n === 'S' ? 8 : 4; g.fillStyle = C.cap;
    for (let i = 0; i < n; i++) { const m = mix(p, q, (i + .5) / n); g.beginPath(); g.ellipse(m[0], m[1] + 14, 8, 10, 0, 0, Math.PI * 2); g.fill(); }
    line(p, q, C.ribL, 3);
  } else if (e.n === 'E' || e.n === 'W') { const d = e.n === 'E' ? -14 : 14; poly([p, q, [q[0] + d, q[1]], [p[0] + d, p[1]]], C.ridge); line(p, q, C.cap, 2); }
  else { poly([p, q, dn(q, -26), dn(p, -26)], C.ridge); line(dn(p, -26), dn(q, -26), C.cap, 4); }   // 뒤 용마루
}
function fill(cs) {   // 기와 면 + 기와 골 줄
  g.save(); g.beginPath();
  for (const c of cs) { const v = [[c.a, c.b - 1], [c.a + 1, c.b], [c.a, c.b + 1], [c.a - 1, c.b]]; for (let i = 0; i < 4; i++) if (c.m & 1 << i) trace([[c.a, c.b], v[i], v[(i + 1) % 4]].map(S)); }
  g.fillStyle = C.face; g.fill(); g.strokeStyle = C.face; g.lineWidth = 1.5; g.stroke(); g.clip();
  for (const c of cs) { const t = S([c.a, c.b - 1]), r = S([c.a + 1, c.b]), l = S([c.a - 1, c.b]); for (let i = 0; i < 4; i++) { const a = mix(t, l, (i + .5) / 4), b = [a[0] + r[0] - t[0], a[1] + r[1] - t[1]]; line(a, b, C.rib, 9); line([a[0] + 3, a[1] - 5], [b[0] + 3, b[1] - 5], C.ribL, 2); } }
  g.restore();
}
function frame(b) { const D = DIR[b.d], L = D[2], u = [D[0] * PX / L, D[1] * PY / TILT / L], w = [-u[1], u[0]], O = [b.A[0] * PX, b.A[1] * PY / TILT]; return { L, len: b.n * L, at: (t, l, h = 0) => [O[0] + u[0] * t + w[0] * l, (O[1] + u[1] * t + w[1] * l) * TILT - h] }; }
function rail(f, l, n) {
  for (let i = 0; i <= n; i++) { const t = f.len * i / n; line(f.at(t, l), f.at(t, l, 44), C.beam, 11); line(f.at(t, l), f.at(t, l, 44), C.rail, 6); }
  line(f.at(0, l, 40), f.at(f.len, l, 40), C.beam, 12); line(f.at(0, l, 42), f.at(f.len, l, 42), C.rail, 7); line(f.at(0, l, 20), f.at(f.len, l, 20), C.rail, 4);
}
function piers(b) { const f = frame(b); for (let i = 0; i <= b.n; i++) for (const l of [-190, 190]) { const p = f.at(i * f.L, l); g.fillStyle = fade(p[1], 160, '#5a3f28'); g.fillRect(p[0] - 11, p[1], 22, 160); } }
function deck(b) {
  const f = frame(b), h = 220, lo = f.at(0, h)[1] > f.at(0, -h)[1] ? h : -h;
  if (b.d !== 'U') poly([f.at(0, lo), f.at(f.len, lo), dn(f.at(f.len, lo), 24), dn(f.at(0, lo), 24)], C.beam);
  poly([f.at(-40, -h), f.at(f.len + 40, -h), f.at(f.len + 40, h), f.at(-40, h)], C.deck);
  for (let i = 0; i <= b.n * 5; i++) line(f.at(i * f.L / 5, -h), f.at(i * f.L / 5, h), C.gap, 3);
  for (const [p, q] of [[-40, 0], [f.len, f.len + 40]]) poly([f.at(p, -h - 14), f.at(q, -h - 14), f.at(q, h + 14), f.at(p, h + 14)], C.thr, C.gap, 3);   // 디딤판
  rail(f, -lo, b.n * 2); rail(f, lo, b.n * 2);
}
function render(m) {   // 지붕 벽 → 기둥 → 뒤 마루·기와 → 처마·모서리 → 상판·난간. 반환: 그림과 격자 원점 자리
  const R = m.runs.map(r => { const c = cells(r); return { c: [...c.values()], E: edges(c).E }; }), xs = [], ys = [];
  for (const r of R) for (const c of r.c) { xs.push((c.a - 1) * PX, (c.a + 1) * PX); ys.push((c.b - 1) * PY - 60, (c.b + 1) * PY + 170); }
  const x0 = Math.min(...xs) - 20, y0 = Math.min(...ys), cv = document.createElement('canvas'); cv.width = Math.max(...xs) + 20 - x0; cv.height = Math.max(...ys) - y0;
  g = cv.getContext('2d'); g.translate(-x0, -y0);
  for (const r of R) r.E.filter(e => FRONT.includes(e.n)).forEach(wall);
  m.bridges.forEach(piers);
  for (const r of R) {
    const back = e => e.n[0] === 'N'; r.E.filter(back).forEach(edge); fill(r.c); r.E.filter(e => !back(e)).forEach(edge);
    const V = {}; for (const e of r.E) { (V[e.p] = V[e.p] || {}).o = e; (V[e.q] = V[e.q] || {}).i = e; }
    for (const k in V) if (V[k].i && V[k].o && V[k].i.n !== V[k].o.n) { const p = S(k.split(',').map(Number)); g.beginPath(); g.roundRect ? g.roundRect(p[0] - 10, p[1] - 14, 20, 30, 8) : g.rect(p[0] - 10, p[1] - 14, 20, 30); g.fillStyle = C.cap; g.fill(); g.strokeStyle = C.eave; g.lineWidth = 3; g.stroke(); }
  }
  m.bridges.forEach(deck); g = null;
  return { cv, x0, y0 };
}

/* ---------- 시험 스테이지: 지붕 A(↑5) → 다리(↗5, 실제 3칸) → 지붕 B(↑6) ---------- */
const LIST = [['U', 5], ['NE', 5, 1], ['U', 6]], MODEL = build(LIST); let IMG = null;
const tile = {
  model: MODEL,
  attach(M, P) {   // 길 폭을 구간값 대신 함수로: 이동 한계(지붕 280·보통 200·다리 140) + 가장자리 여유. 폭이 바뀌는 곳은 기울기 0.5
    const c = Math.SQRT1_2, lim = limits(MODEL, P.p.map(p => [(p.x - p.y) * c, (p.x + p.y) * c])), mg = GD.move.edgeMargin;
    M.tile = tile; M.wAt = s => { const i = Math.min(pathIdx(clamp(s, 0, P.len), P), lim.length - 2), k = clamp((s - P.s[i]) / ((P.s[i + 1] - P.s[i]) || 1), 0, 1); return 2 * (lim[i] + (lim[i + 1] - lim[i]) * k + mg); };
    IMG = IMG || render(MODEL);
  },
  draw(ctx, cam) { const o = toScreen(0, 0, cam); ctx.drawImage(IMG.cv, Math.round(o.x + IMG.x0), Math.round(o.y + IMG.y0)); },
  ends(x, y, q) {   // 길 시작·끝 바깥으로는 120까지만(지붕은 200까지 그려짐, 여유 80)
    if (q.s > 0.01 && q.s < PATH.len - 0.01) return [x, y];
    const a = pathAt(q.s).ang, t = (x - q.px) * Math.cos(a) + (y - q.py) * Math.sin(a), o = t - clamp(t, -120, 120); return [x - Math.cos(a) * o, y - Math.sin(a) * o];
  },
  clamp(e) {   // 적을 길 폭 안으로(걷기·넉백·카메라 밀림 모두). 화면 좌표 → 월드에서 재고 되돌림
    const w = toWorld(e.x, e.y, G.cam), q = projPath(w.x, w.y), lim = roadW(q.s) / 2 - GD.move.edgeMargin, k = q.d > lim ? lim / q.d : 1, [x, y] = tile.ends(q.px + (w.x - q.px) * k, q.py + (w.y - q.py) * k, q); if (x === w.x && y === w.y) return;
    const p = toScreen(x, y, G.cam); e.x = p.x; e.y = p.y;
  },
  on(x, y) { const c = Math.SQRT1_2, p = [(x - y) * c, (x + y) * c], q = [p[0] / PX, p[1] * TILT / PY]; return MODEL.runs.some(R => inRun(q, R)) ? 'roof' : MODEL.bridges.some(b => inBridge(p, b, BW, 60)) ? 'bridge' : ''; },   // 검사용: 월드 점이 지붕·다리 위인지
  spawn() {   // 앞쪽 지붕·다리 위에서만 등장
    const A = MAP.spawnAhead, vis = Math.max(200, aheadVis() - 60), a1 = Math.min(A[1], vis), a = rand(Math.min(A[0], a1), a1), s = Math.min(PATH.len, G.cam.s + a), q = pathAt(s), l = rand(-1, 1) * (roadW(s) / 2 - GD.move.edgeMargin), p = toScreen(q.x - Math.sin(q.ang) * l, q.y + Math.cos(q.ang) * l, G.cam);
    return { x: p.x, y: p.y, nx: 1, ny: 1, path: true };
  }
};
const DT = window.GAME_DATA, Z = DT.zones2.roof;
DT.zones2.tiletest = Object.assign({}, Z, { props: null, edgeSet: null, landmarks: null, ground: null });   // 하늘·원경·아래 마을·밤 어둠은 지금 지붕길 그대로, 길가 소품만 뺌
window.GAME_SEGMENTS.samples.push({ id: 'tiletest', code: '시험', name: '기와지붕·나무다리', zone: 'tiletest', width: 600, tile,
  route: LIST.flatMap(([d, n]) => Array.from({ length: n }, () => [d, DIR[d][2]])),   // 중심선 점을 한 칸마다
  rests: MODEL.bridges.map(b => [b.s0 - 50, b.s1 + 50]),
  waves: [
    { at: 300, spawns: [{ type: 'grunt', count: 6, interval: 0.5 }] },
    { at: 650, spawns: [{ type: 'grunt', count: 5, interval: 0.5 }, { type: 'shield', count: 1, interval: 1, dirs: ['h'], delay: 1 }] },
    { at: 2110, spawns: [{ type: 'grunt', count: 8, interval: 0.45 }, { type: 'archer', count: 2, interval: 1, delay: 1 }] },
    { at: 2500, spawns: [{ type: 'runner', count: 6, interval: 0.45 }, { type: 'grunt', count: 6, interval: 0.5, delay: 1 }] }
  ] });
window.TILE_TEST = tile;
})();
