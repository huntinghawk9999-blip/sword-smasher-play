// 기와지붕·나무다리 타일(색면 + 기와 바닥 그림). 지붕길 76~100칸과 시험 구간(?tiletest=1)이 같이 쓴다
// 규격: docs/handoff/plans/tile-roof-bridge.md · 격자 모델은 기획 참고 코드(tile-model.cjs)를 옮긴 것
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
const C = { face: '#6c6f78', rib: '#61646c', ribL: '#777a83', eave: '#343847', cap: '#a3a7b3', ridge: '#4a4d58', deck: '#6e5034', gap: '#54391f', beam: '#3f2a18', rail: '#8a6440', thr: '#8f6b44', dark: '#12141c' };
const S = p => [p[0] * PX, p[1] * PY], dn = (p, h) => [p[0], p[1] + h], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], FRONT = ['S', 'SE', 'SW'];
// 기와 바닥 그림(걷는 지붕 면에만 눕혀 깐다). 못 읽으면 위의 색면. 쿼터뷰에서 한 칸 변이 약 116px이라 먼저 128로 곱게 줄여 두고 눕힌다(그대로 눕히면 잔선이 깨짐)
const TX = { im: null, rec: null, small: null };
function loadTex() {
  if (TX.rec) return; const im = TX.im = new Image();
  im.onload = () => { if (!im.naturalWidth) return; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 128, 128); TX.small = c; };
  TX.rec = imgLoad(im, 'assets/bg/tiles_roof/tr_flat_roof.png', 0.5);
}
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
  if (TX.small) {   // 칸마다 한 장: 기와 줄은 위 꼭짓점 → 오른쪽 꼭짓점 방향. 0.5px 넉넉히 그려 칸 사이 틈을 막는다
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    for (const c of cs) { const t = S([c.a, c.b - 1]), r = S([c.a + 1, c.b]), l = S([c.a - 1, c.b]); g.save(); g.transform((l[0] - t[0]) / 128, (l[1] - t[1]) / 128, (r[0] - t[0]) / 128, (r[1] - t[1]) / 128, t[0], t[1]); g.drawImage(TX.small, 0, 0, 128.5, 128.5); g.restore(); }
    g.restore(); return;
  }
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
const PAD = 2, TS = 512 - PAD * 2, CAP = 31;   // 한 장 512×512(1MB, 사방 2씩 겹쳐 그려 둔다). 32MB 안
const box = (P, up, dn) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); return [Math.min(...X) - 24, Math.min(...Y) - up, Math.max(...X) + 24, Math.max(...Y) + dn]; }, touch = (b, x, y) => b[0] < x + TS && b[2] > x && b[1] < y + TS && b[3] > y;
function shape(ms) {   // 칸마다 한 번: 지붕 칸과 변, 다리의 자리와 상자. 갈림길은 첫 지붕을 두 다리 쪽에서 모두 자르고 나머지는 두 길을 다 그린다
  const [a, b] = ms, runs = [];
  a.runs.forEach((r, i) => { const c = cells(r); if (b && !i) for (const [k, v] of c) { let q = 0; Q.forEach((d, n) => { if (v.m & 1 << n && inRun([v.a + d[0] / 3, v.b + d[1] / 3], b.runs[0])) q |= 1 << n; }); if (q) v.m = q; else c.delete(k); } runs.push(c); });
  if (b) b.runs.slice(1).forEach(r => runs.push(cells(r)));
  const out = runs.map(c => { const E = edges(c).E.map(e => ({ e, box: box([S(e.p), S(e.q)], 40, 180) })), V = {}, K = []; for (const { e } of E) { (V[e.p] = V[e.p] || {}).o = e; (V[e.q] = V[e.q] || {}).i = e; } for (const k in V) if (V[k].i && V[k].o && V[k].i.n !== V[k].o.n) K.push(S(k.split(',').map(Number)));
    return { c: [...c.values()].map(v => Object.assign(v, { box: [(v.a - 1) * PX - 2, (v.b - 1) * PY - 2, (v.a + 1) * PX + 2, (v.b + 1) * PY + 2] })), E, K }; });
  return { runs: out, bridges: ms.flatMap(m => m.bridges).map(d => { const f = frame(d); return { d, box: box([f.at(-60, -240), f.at(-60, 240), f.at(f.len + 60, -240), f.at(f.len + 60, 240)], 60, 180) }; }) };
}
function bake(H, x, y, c) {   // 지붕 벽 → 기둥 → 뒤 마루·기와 → 처마·모서리 → 상판·난간
  g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, TS + PAD * 2, TS + PAD * 2); g.translate(PAD - x, PAD - y); const on = o => touch(o.box, x, y), back = o => o.e.n[0] === 'N';
  try {
    for (const r of H.runs) r.E.filter(o => FRONT.includes(o.e.n) && on(o)).forEach(o => wall(o.e));
    const B = H.bridges.filter(on); B.forEach(b => piers(b.d));
    for (const r of H.runs) {
      const E = r.E.filter(on), cs = r.c.filter(on); E.filter(back).forEach(o => edge(o.e)); if (cs.length) fill(cs); E.filter(o => !back(o)).forEach(o => edge(o.e));
      for (const p of r.K) if (p[0] > x - 20 && p[0] < x + TS + 20 && p[1] > y - 30 && p[1] < y + TS + 30) { g.beginPath(); g.roundRect ? g.roundRect(p[0] - 10, p[1] - 14, 20, 30, 8) : g.rect(p[0] - 10, p[1] - 14, 20, 30); g.fillStyle = C.cap; g.fill(); g.strokeStyle = C.eave; g.lineWidth = 3; g.stroke(); }
    }
    B.forEach(b => deck(b.d));
  } finally { g = null; }
}
let IMG = null;   // 지금 칸의 타일(한 칸 것만 둔다)
// lists: 길 하나 또는 [오른쪽, 왼쪽]. halfs: 길마다 이동 한계 [[진행도, 가운데에서 한쪽 거리], ...](없으면 모델에서 계산)
function make(lists, halfs) {
  const models = lists.map(l => build(l, { fork: lists.length > 1 })), id = {}; let H = null;
  const tile = {
    model: models[0], models,
    attach(M, P, k = 'a') {   // 길 폭을 구간값 대신 함수로: 이동 한계(지붕 280·보통 200·다리 140) + 가장자리 여유
      const n = k === 'b' ? 1 : 0, mg = GD.move.edgeMargin; let T = halfs && halfs[n]; if (!T) { const c = Math.SQRT1_2, lim = limits(models[n], P.p.map(p => [(p.x - p.y) * c, (p.x + p.y) * c])); T = lim.map((v, i) => [P.s[i], v]); }
      M.tile = tile; if (halfs) M.widthAt = []; M.wAt = s => { s = clamp(s, 0, P.len); let i = 1; while (i < T.length - 1 && T[i][0] < s) i++; const [a, u] = T[i - 1], [b, v] = T[i], q = clamp((s - a) / ((b - a) || 1), 0, 1); return 2 * (u + (v - u) * q + mg); };
      loadTex();
    },
    draw(ctx, cam) {
      const mg = (GD.camKick && GD.camKick.margin) || 0; ctx.fillStyle = 'rgba(8,10,20,.5)'; ctx.fillRect(-mg, -mg, L.W + mg * 2, L.battleBottom + mg * 2);   // 아래 마을을 어둡게
      if (need(TX.rec)) return;   // 읽는 중이면 준비 화면이 덮음
      H = H || shape(models); if (!IMG || IMG.id !== id || IMG.tex !== !!TX.small) IMG = { id, tex: !!TX.small, T: new Map() };
      const o = toScreen(0, 0, cam), near = e => { const out = [], m = mg + e; for (let ty = Math.floor((-m - o.y) / TS); ty * TS < L.battleBottom + m - o.y; ty++) for (let tx = Math.floor((-m - o.x) / TS); tx * TS < L.W + m - o.x; tx++) out.push(tx + ',' + ty); return out; };
      const lack = k => !IMG.T.has(k), must = near(0), put = k => { const [x, y] = k.split(',').map(v => v * TS); let c = null;
        if (![...H.runs.flatMap(r => r.E), ...H.bridges].some(b => touch(b.box, x, y)) && !H.runs.some(r => r.c.some(b => touch(b.box, x, y)))) { IMG.T.set(k, { x, y, c: null }); return false; }   // 빈 하늘은 그림을 두지 않는다
        if ([...IMG.T.values()].filter(t => t.c).length >= CAP) { let far = null, d = -1; for (const [q, t] of IMG.T) { const v = Math.hypot(t.x - x, t.y - y); if (t.c && !must.includes(q) && v > d) { d = v; far = q; } } if (far) { c = IMG.T.get(far).c; IMG.T.delete(far); } }
        if (!c) { c = document.createElement('canvas'); c.width = c.height = TS + PAD * 2; } bake(H, x, y, c); IMG.T.set(k, { x, y, c }); return true; };
      let n = 0; for (const k of must) if (lack(k) && put(k)) n++; if (!n) for (const k of near(260)) if (lack(k) && put(k)) break;   // 화면 것은 바로, 둘레는 한 장면에 한 장
      // 화면의 실제 픽셀에 맞춰 옮긴다: 걸을 때 줄 무늬가 매 프레임 다르게 뭉개져 자글거리는 것을 막음
      const F = ctx.getTransform(), flat = !F.b && !F.c, snap = (v, a, e) => (Math.round(v * a + e) - e) / a, X = v => flat ? snap(v, F.a, F.e) : v, Y = v => flat ? snap(v, F.d, F.f) : v; ctx.save(); ctx.imageSmoothingEnabled = true;
      const ox = X(o.x), oy = Y(o.y); for (const k of must) { const t = IMG.T.get(k); if (!t || !t.c) continue; const x = ox + t.x, y = oy + t.y, x0 = X(x), y0 = Y(y); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, X(x + TS) - x0, Y(y + TS) - y0); ctx.clip(); ctx.drawImage(t.c, x - PAD, y - PAD); ctx.restore(); } ctx.restore();
    },
    props(out) {
      if (PATH.len - G.cam.s < 3000 && String(G.stage.endProp).startsWith('img:')) { const E = pathAt(PATH.len), p = toScreen(E.x + Math.cos(E.ang) * 170, E.y + Math.sin(E.ang) * 170, G.cam); out.push(imgProp(G.stage.endProp.slice(4), p.x, p.y, 0, 0)); }   // 도착 소품: 끝 지붕의 위쪽 가장자리
      // 등불: ↑ 지붕의 양쪽 가장자리(이동 한계와 처마 사이). 밤 불빛을 낸다
      const P0 = PATH, M0 = MAP; try { for (const k of G.paths ? ['a', 'b'] : ['']) { if (k) { MAP = G.paths[k].M; PATH = G.paths[k].P; } const m = models[k === 'b' ? 1 : 0]; let s = 0; m.segs.forEach((q, i) => { const e = s + segLen(q); if (q.d === 'U' && !(k === 'b' && !i)) for (let d = s + 150, n = i; d < e - 60; d += 260, n++) { if (m.bridges.some(b => d > b.s0 - 170 && d < b.s1 + 170)) continue; const sd = n % 2 ? 1 : -1, c = pathAt(d), l = sd * (roadW(d) / 2 - GD.move.edgeMargin + 52), p = toScreen(c.x - Math.sin(c.ang) * l, c.y + Math.cos(c.ang) * l, G.cam); if (p.y > -60 && p.y < L.battleBottom + 260 && p.x > -200 && p.x < L.W + 200) out.push(imgProp('andon', p.x, p.y, 0, n)); } s = e; }); } } finally { MAP = M0; PATH = P0; }
    },
    ends(x, y, q) {   // 길 시작·끝 바깥으로는 120까지만(지붕은 200까지 그려짐, 여유 80)
      if (q.s > 0.01 && q.s < PATH.len - 0.01) return [x, y];
      const a = pathAt(q.s).ang, t = (x - q.px) * Math.cos(a) + (y - q.py) * Math.sin(a), o = t - clamp(t, -120, 120); return [x - Math.cos(a) * o, y - Math.sin(a) * o];
    },
    clamp(e) {   // 적을 길 폭 안으로(걷기·넉백·카메라 밀림 모두). 화면 좌표 → 월드에서 재고 되돌림
      const w = toWorld(e.x, e.y, G.cam), q = projPath(w.x, w.y), lim = roadW(q.s) / 2 - GD.move.edgeMargin, k = q.d > lim ? lim / q.d : 1, [x, y] = tile.ends(q.px + (w.x - q.px) * k, q.py + (w.y - q.py) * k, q); if (x === w.x && y === w.y) return;
      const p = toScreen(x, y, G.cam); e.x = p.x; e.y = p.y;
    },
    on(x, y) { const c = Math.SQRT1_2, p = [(x - y) * c, (x + y) * c], q = [p[0] / PX, p[1] * TILT / PY]; return models.some(m => m.runs.some(R => inRun(q, R))) ? 'roof' : models.some(m => m.bridges.some(b => inBridge(p, b, BW, 60))) ? 'bridge' : ''; },   // 검사용: 월드 점이 지붕·다리 위인지
    spawn() {   // 앞쪽 지붕·다리 위에서만 등장
      const A = MAP.spawnAhead, vis = Math.max(200, aheadVis() - 60), a1 = Math.min(A[1], vis), a = rand(Math.min(A[0], a1), a1), s = Math.min(PATH.len, G.cam.s + a), q = pathAt(s), l = rand(-1, 1) * (roadW(s) / 2 - GD.move.edgeMargin), p = toScreen(q.x - Math.sin(q.ang) * l, q.y + Math.cos(q.ang) * l, G.cam);
      return { x: p.x, y: p.y, nx: 1, ny: 1, path: true };
    }
  };
  Object.defineProperty(tile, 'info', { get: () => { const n = IMG && IMG.id === id ? [...IMG.T.values()].filter(t => t.c).length : 0; return { tiles: n, MB: n }; } });   // 검사용
  return tile;
}
// 실제 지붕길 칸(data/roof-map02.js): stageGen이 만든 칸의 길·휴식·적 등장 자리만 바꾼다. 적의 종류와 수는 그대로
function stage(st) {
  const D = (window.GAME_ROOF || {})[st.id]; if (!D) return st;
  const tile = make(D.map(d => d.list), D.map(d => d.half)), ms = tile.models, R1 = v => Math.round(v * 10) / 10, route = m => m.segs.map(q => [q.d, segLen(q)]), rests = m => m.bridges.map(b => [b.s0 - 50, b.s1 + 50]), m = ms[0], len = m.len;
  const spots = (m, from, to) => { const o = []; let a = 0; m.segs.forEach(q => { const b = a + segLen(q); if (q.d === 'U') for (let x = Math.max(from, a + (a > 0 ? 420 : 300)); x <= Math.min(to, b - 60); x += 50) if (!m.bridges.some(k => x >= k.s0 - 50 && x <= k.s1 + 50)) o.push(x); a = b; }); return o; };   // ↑ 지붕에서만, 꺾임 뒤 420, 다리 앞뒤 50 밖
  const place = (m, W, from, to) => { if (!W.length) return true; const o = spots(m, from, to); for (let gap = 800; gap >= 100; gap -= 100) { const r = []; for (const x of o) if (r.length < W.length && (!r.length || x >= r[r.length - 1] + gap)) r.push(x); if (r.length === W.length) { W.forEach((w, i) => w.at = R1(r[i])); return true; } } return false; };
  const waves = st.waves.map(w => Object.assign({}, w)).sort((a, b) => a.at - b.at), big = waves.find(w => w.spawns.some(x => x.kind === 'midboss' || x.kind === 'boss')), end = len - 1000; let ok = true;
  if (st.branch) { const at = segLen(m.segs[0]), to = at + segLen(m.segs[1]) + segLen(m.segs[2]), old = st.branch.at + lenOf(st.branch.a.route); ok = place(m, waves.filter(w => !w.branch && w.at < st.branch.at), 500, at - 200);
    ['a', 'b'].forEach((k, i) => { ok = place(ms[i], waves.filter(w => w.branch === k), at, to) && ok; }); ok = place(m, waves.filter(w => !w.branch && w.at >= old), to, len - 400) && ok;
    const r = ms.map(route); st = Object.assign({}, st, { route: r[0].slice(0, 1), branch: Object.assign({}, st.branch, { at, a: Object.assign({}, st.branch.a, { route: r[0].slice(1, 3) }), b: Object.assign({}, st.branch.b, { route: r[1].slice(1, 3) }), after: r[0].slice(3) }) });
  } else { ok = place(m, waves.filter(w => w !== big), 300, big ? end - 300 : len - 400); if (big) big.at = R1(Math.min(len - 200, end + 420)); st = Object.assign({}, st, { route: route(m) }); }
  if (!ok) { console.warn('지붕길: 적 자리를 정하지 못해 기존 길로', st.id); return null; }
  return Object.assign(st, { tile, straight: true, waves: waves.sort((a, b) => a.at - b.at), rests: rests(m), bridges: [], widths: [], width: 560 });
}
const lenOf = r => r.reduce((a, x) => a + x[1], 0);
window.ROOFTILE = { make, stage: st => { try { return stage(st) || st; } catch (e) { console.warn('지붕길 자료를 쓰지 못해 기존 길로', st.id, e); return st; } }, drop: () => { IMG = null; }, DIR };
})();
