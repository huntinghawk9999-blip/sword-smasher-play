// 기와지붕·나무다리 타일. 지붕길 76~100칸과 시험 구간(?tiletest=1)이 같이 쓴다. 숫자와 그림 이름은 data/roof.js
// 규격: docs/handoff/plans/tile-roof-bridge.md · 격자 모델은 기획 참고 코드(tile-model-wide.cjs)를 옮긴 것
(function () {
'use strict';
const R0 = window.GAME_ROOF; if (!R0) return;   // 자료가 없으면 옛 길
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
// 다리 양끝: 구간 끝에서 한 칸 안쪽. 90도 꺾임 옆과 갈림목은 두 칸
function build(list, o = {}) {
  const segs = toSegs(list), runs = [[]], bridges = []; let v = [0, 0], s = 0, carry = null;
  segs.forEach((g, i) => {
    const D = DIR[g.d], L = D[2], base = v, at = k => [base[0] + D[0] * k, base[1] + D[1] * k], p = segs[i - 1], q = segs[i + 1], f = F[g.d];
    let k0 = 0, min = carry && carry.m; if (carry && --carry.n <= 0) carry = null; g.s = s;
    const put = (a, b, x) => runs[runs.length - 1].push({ v0: at(a), v1: at(b), d: g.d, ...x });
    g.br.forEach(([x, y]) => {
      const first = x === 0, last = y === g.n, dg = isDiag(g.d), c0 = x + (dg && first && ((o.fork && i === 1) || (p && perp(p.d, g.d))) ? 2 : 1), c1 = y - (dg && last && q && perp(g.d, q.d) ? 2 : 1), e0 = c0 - 1, e1 = c1 + 1;
      const A = at(c0), B = at(c1), R = runs[runs.length - 1], max = [g.d, f(A)], nR = R.length; put(k0, e0, { max, min }); min = null;
      if (first) for (let j = nR - 1; j >= 0 && j >= nR - 2; j--) R[j].max = max;   // 꺾임 바로 앞 지붕도 같은 선에서 자른다
      bridges.push({ d: g.d, A, B, n: c1 - c0, s0: s + c0 * L, s1: s + c1 * L });
      runs.push([]); k0 = e1; min = [g.d, f(B)]; if (last) carry = { m: min, n: 2 };
    });
    put(k0, g.n, { min }); v = at(g.n); s += segLen(g);
  });
  runs[0].forEach(x => { x.cutS = 2; });   // 시작·끝변: 한 칸 밖에서 평평하게
  if (segs[segs.length - 1].d === 'U') runs[runs.length - 1].forEach(x => { x.cutN = v[1] - 2; });
  return { segs, runs, bridges, len: s, end: v };
}
const SUP = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
function inPiece(p, x) {   // 팔각형(반폭 4·대각 6)을 구간을 따라 쓸고 간 모양
  for (let i = 0; i < 8; i++) { const n = SUP[i], m = q => n[0] * q[0] + n[1] * q[1]; if (m(p) > Math.max(m(x.v0), m(x.v1)) + (i < 4 ? 4 : 6) + 1e-6) return false; }
  if (x.max && F[x.max[0]](p) > x.max[1] + 1e-6) return false;
  if (x.min && F[x.min[0]](p) < x.min[1] - 1e-6) return false;
  if (x.cutS !== undefined && p[1] > x.cutS + 1e-6) return false;
  return !(x.cutN !== undefined && p[1] < x.cutN - 1e-6);
}
const inRun = (p, R) => R.some(x => inPiece(p, x));
// 마름모 칸(중심 a+b 홀수)을 네 조각(위오른·아래오른·아래왼·위왼)으로 나눠 채움 판정. also: 함께 만족해야 하는 다른 길의 첫 지붕(갈림목)
const Q = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
function cells(R, also) {
  const A = [], B = [], out = new Map(); R.forEach(x => [x.v0, x.v1].forEach(v => { A.push(v[0]); B.push(v[1]); }));
  for (let a = Math.min(...A) - 7; a <= Math.max(...A) + 7; a++) for (let b = Math.floor(Math.min(...B)) - 7; b <= Math.max(...B) + 7; b++) {
    if ((a + b) % 2 === 0) continue; let m = 0;
    Q.forEach((q, i) => { const p = [a + q[0] / 3, b + q[1] / 3]; if (inRun(p, R) && (!also || inRun(p, also))) m |= 1 << i; }); if (m) out.set(a + ',' + b, { a, b, m });
  }
  return out;
}
function edges(C) {   // 바깥 변 {n: 바깥 방향, p→q: 시계 방향 격자점}
  const E = [], has = (a, b, i) => { const c = C.get(a + ',' + b); return !!(c && c.m & (1 << i)); };
  for (const { a, b, m } of C.values()) {
    const top = [a, b - 1], R = [a + 1, b], bot = [a, b + 1], L = [a - 1, b];
    if (m & 1 && !has(a + 1, b - 1, 2)) E.push({ n: 'NE', p: top, q: R });
    if (m & 2 && !has(a + 1, b + 1, 3)) E.push({ n: 'SE', p: R, q: bot });
    if (m & 4 && !has(a - 1, b + 1, 0)) E.push({ n: 'SW', p: bot, q: L });
    if (m & 8 && !has(a - 1, b - 1, 1)) E.push({ n: 'NW', p: L, q: top });
    if (m === 3) E.push({ n: 'W', p: bot, q: top }); else if (m === 12) E.push({ n: 'E', p: top, q: bot });
    else if (m === 9) E.push({ n: 'S', p: R, q: L }); else if (m === 6) E.push({ n: 'N', p: L, q: R });
  }
  return E;
}
const BW = R0.bridgeW;
function inBridge(P, b, w = BW, pad = 60) {
  const A = [b.A[0] * PX, b.A[1] * PY / TILT], B = [b.B[0] * PX, b.B[1] * PY / TILT], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, dx = P[0] - A[0], dy = P[1] - A[1], t = dx * ux + dy * uy, l = Math.abs(-dx * uy + dy * ux);
  return t >= -pad && t <= L + pad && l <= w / 2 + 1e-6;
}
function from(A, s, key) { let lo = 0, hi = A.length; while (lo < hi) { const k = lo + hi >> 1; if (key(A[k]) < s) lo = k + 1; else hi = k; } return lo; }   // key가 s 이상인 첫 자리
function lane(m, s) {   // 진행도 s에서 걸을 수 있는 폭의 절반
  const N = R0.lane, reach = N.pad + (N.roof - N.bridge) / N.slope, B = m.bridges; let v = N.roof;
  for (let i = from(B, s - reach, b => b.s1); i < B.length && B[i].s0 - reach < s; i++) v = Math.min(v, N.bridge + Math.max(0, B[i].s0 - N.pad - s, s - B[i].s1 - N.pad) * N.slope); return v;
}
const upAt = (m, s) => { const g = m.segs[Math.max(0, from(m.segs, s + 1e-6, q => q.s) - 1)]; return g.d === 'U'; };   // 화면 위로 곧게 가는 구간인지

/* ---------- 그리기: 화면 둘레만 소형 캔버스에 구워 두고 매 프레임 그 그림만 옮긴다. 조각 그림이 없으면 색면 ---------- */
const C = { face: '#6c6f78', rib: '#61646c', ribL: '#777a83', eave: '#343847', cap: '#a3a7b3', ridge: '#4a4d58', deck: '#6e5034', gap: '#54391f', beam: '#2a1b10', rail: '#8a6440', bar: '#9a7048', lit: '#b98a5c', dark: '#12141c' };
const S = p => [p[0] * PX, p[1] * PY], dn = (p, h) => [p[0], p[1] + h], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], FRONT = ['S', 'SE', 'SW'];
const ART = {};   // 이름 → { im, rec, ok(그릴 그림) }
function loadArt() {
  if (ART.floor) return;
  for (const k in R0.art) { const a = ART[k] = { im: null, rec: null, ok: null }; if (!R0.art[k]) continue; const im = a.im = new Image();
    // 바닥 기와는 쿼터뷰에서 한 칸 변이 약 116px이라 먼저 128로 곱게 줄여 두고 눕힌다(그대로 눕히면 잔선이 깨짐)
    im.onload = () => { if (!im.naturalWidth) return; if (k !== 'floor') { a.ok = im; return; } const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 128, 128); a.ok = c; };
    a.rec = imgLoad(im, 'assets/bg/tiles_roof/' + R0.art[k], 0.5); }
}
const pic = k => ART[k] && ART[k].ok, artWait = () => { let w = false; for (const k in ART) if (ART[k].rec && need(ART[k].rec)) w = true; return w; }, artN = () => Object.keys(ART).filter(pic).join();
let g = null;   // 지금 그리는 소형 캔버스
const trace = a => { a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
const poly = (a, f, st, w) => { g.beginPath(); trace(a); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = w; g.stroke(); } };
const line = (a, b, c, w) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const fade = (y, h, c) => { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, c); l.addColorStop(1, C.dark); return l; };
const lay = (im, sx, sy, sw, sh, o, u, v, eu = 0, ev = 0) => { g.save(); g.transform((u[0] - o[0]) / sw, (u[1] - o[1]) / sw, (v[0] - o[0]) / sh, (v[1] - o[1]) / sh, o[0], o[1]); g.drawImage(im, sx, sy, sw, sh, 0, 0, sw + eu, sh + ev); g.restore(); };   // 그림 한 조각을 평행사변형(o, o→u 가로, o→v 세로)에 맞춘다. eu·ev: 이음매가 비치지 않게 넘겨 그리는 몫
function strip(k, p, q, dy, h) {   // 가로로 이어지는 띠(막새·벽·용마루): 화면 가로 200에 그림 한 장
  const im = pic(k); if (!im) return false; const [a, b] = p[0] < q[0] ? [p, q] : [q, p], w = b[0] - a[0], sw = Math.round(im.width * w / 200); lay(im, 0, 0, sw, im.height, dn(a, dy), dn(b, dy), dn(a, dy + h), 1); return true;
}
function wall(e) { const p = S(e.p), q = S(e.q), y = Math.min(p[1], q[1]); if (!strip('wall', p, q, 28, 92)) poly([p, q, dn(q, 120), dn(p, 120)], fade(y, 120 + Math.abs(p[1] - q[1]), '#4a4048')); }
function edge(e) {
  const p = S(e.p), q = S(e.q);
  if (FRONT.includes(e.n)) {   // 처마 + 막새
    if (strip('eave', p, q, 0, 28)) return;
    poly([p, q, dn(q, 28), dn(p, 28)], C.eave); const n = e.n === 'S' ? 8 : 4; g.fillStyle = C.cap;
    for (let i = 0; i < n; i++) { const m = mix(p, q, (i + .5) / n); g.beginPath(); g.ellipse(m[0], m[1] + 14, 8, 10, 0, 0, Math.PI * 2); g.fill(); }
    line(p, q, C.ribL, 3);
  } else if (e.n === 'E' || e.n === 'W') {
    const im = pic('side'), d = e.n === 'E' ? -1 : 1, x = p[0], y = Math.min(p[1], q[1]); if (im) { for (let i = 0; i < 2; i++) lay(im, 0, 8, 52, 116, [x + d * 24, y + i * 58], [x - d * 2, y + i * 58], [x + d * 24, y + i * 58 + 58], 0, 1); return; }   // 담의 옆 지붕
    poly([p, q, [q[0] + d * 14, q[1]], [p[0] + d * 14, p[1]]], C.ridge); line(p, q, C.cap, 2);
  } else if (!strip('ridge', p, q, -26, 26)) { poly([p, q, dn(q, -26), dn(p, -26)], C.ridge); line(dn(p, -26), dn(q, -26), C.cap, 4); }   // 뒤 용마루
}
function corner(p) { const im = pic('corner'); if (im) { g.drawImage(im, p[0] - 27, p[1] - 30, 54, 49); return; } g.beginPath(); g.roundRect ? g.roundRect(p[0] - 10, p[1] - 14, 20, 30, 8) : g.rect(p[0] - 10, p[1] - 14, 20, 30); g.fillStyle = C.cap; g.fill(); g.strokeStyle = C.eave; g.lineWidth = 3; g.stroke(); }
function fill(cs) {   // 기와 면 + 기와 골 줄
  g.save(); g.beginPath();
  for (const c of cs) { const v = [[c.a, c.b - 1], [c.a + 1, c.b], [c.a, c.b + 1], [c.a - 1, c.b]]; for (let i = 0; i < 4; i++) if (c.m & 1 << i) trace([[c.a, c.b], v[i], v[(i + 1) % 4]].map(S)); }
  g.fillStyle = C.face; g.fill(); g.strokeStyle = C.face; g.lineWidth = 1.5; g.stroke(); g.clip(); const im = pic('floor');
  for (const c of cs) { const t = S([c.a, c.b - 1]), r = S([c.a + 1, c.b]), l = S([c.a - 1, c.b]);
    if (im) { lay(im, 0, 0, 128, 128, t, l, r, 0.5, 0.5); continue; }   // 칸마다 한 장: 기와 줄은 위 꼭짓점 → 오른쪽 꼭짓점 방향. 0.5px 넉넉히 그려 칸 사이 틈을 막는다
    for (let i = 0; i < 4; i++) { const a = mix(t, l, (i + .5) / 4), b = [a[0] + r[0] - t[0], a[1] + r[1] - t[1]]; line(a, b, C.rib, 9); line([a[0] + 3, a[1] - 5], [b[0] + 3, b[1] - 5], C.ribL, 2); } }
  g.restore();
}
function frame(b) { const D = DIR[b.d], L = D[2], u = [D[0] * PX / L, D[1] * PY / TILT / L], w = [-u[1], u[0]], O = [b.A[0] * PX, b.A[1] * PY / TILT]; return { L, len: b.n * L, at: (t, l, h = 0) => [O[0] + u[0] * t + w[0] * l, (O[1] + u[1] * t + w[1] * l) * TILT - h] }; }
function rail(f, l, n, H) {   // 난간. 그림은 위에서부터 H만큼 쓴다. 다리 양 끝에는 온전한 기둥을 한 번 더 세우고, 옆에서 보이는 곧은 다리(↑)는 기둥의 가운데 토막을 세로로 이어 한 줄로 세운다
  const im = pic('rail'), a = f.at(0, l), post = t => { const p = f.at(t, l); g.drawImage(im, 187, 0, 26, H * 2, p[0] - 6.5, p[1] - H, 13, H); };
  if (im) {
    if (Math.abs(f.at(f.L, l)[0] - a[0]) < 1) { const e = f.at(f.len, l), y0 = Math.min(a[1], e[1]) - H, y1 = Math.max(a[1], e[1]); g.save(); g.beginPath(); g.rect(a[0] - 9, y0, 18, y1 - y0); g.clip(); for (let y = y0; y < y1; y += 48) g.drawImage(im, 186, 90, 28, 100, a[0] - 8.5, y, 17, 48.5); g.fillStyle = C.beam; g.fillRect(a[0] - 8, y0, 16, 2.5); g.restore(); return; }
    for (let t = 0; t < f.len - 1; t += f.L) { const p = f.at(t, l), q = f.at(t + f.L, l), [u, v] = p[0] < q[0] ? [p, q] : [q, p]; lay(im, 0, 0, Math.round((v[0] - u[0]) * 2), H * 2, dn(u, -H), dn(v, -H), u, 1); } post(0); post(f.len); return;
  }
  const big = H > 60; for (let i = 0; i <= n; i++) { const t = f.len * i / n; line(f.at(t, l), f.at(t, l, H), C.beam, big ? 17 : 13); line(f.at(t, l), f.at(t, l, H), C.rail, big ? 11 : 8); }
  for (const [y, w] of big ? [[H - 6, 16], [H * .62, 9], [H * .22, 9]] : [[H - 3, 9], [H * .45, 6]]) { line(f.at(0, l, y), f.at(f.len, l, y), C.beam, w + 5); line(f.at(0, l, y), f.at(f.len, l, y), C.bar, w); }
}
function piers(b) { const f = frame(b), im = pic('post'); for (let i = 0; i <= b.n; i++) for (const l of [-R0.pier, R0.pier]) { const p = f.at(i * f.L, l); if (im) { g.drawImage(im, p[0] - 11, p[1], 22, 160); continue; } g.fillStyle = fade(p[1], 160, '#5a3f28'); g.fillRect(p[0] - 11, p[1], 22, 160); } }
function deck(b) {
  const f = frame(b), h = BW / 2, lo = f.at(0, h)[1] > f.at(0, -h)[1] ? h : -h, im = pic('deck'), post = pic('post'), quad = (t0, t1, h) => [f.at(t0, -h), f.at(t1, -h), f.at(t1, h), f.at(t0, h)];
  if (b.d !== 'U') { const p = f.at(0, lo), q = f.at(f.len, lo), [a, z] = p[0] < q[0] ? [p, q] : [q, p]; poly([a, z, dn(z, 24), dn(a, 24)], C.beam); if (post) { const n = Math.ceil((z[0] - a[0]) / 80); for (let i = 0; i < n; i++) { const c = mix(a, z, i / n), e = mix(a, z, (i + 1) / n); lay(post, 0, 0, 44, 160, dn(c, 24), c, dn(e, 24), 0, 1); } } }   // 상판의 옆 두께(기둥 나무를 눕힌 것)
  poly(quad(-40, f.len + 40, h), C.deck);
  if (im) {   // 널 한 장(가로 = 다리 폭)을 길이로 이어 깐다
    g.save(); g.beginPath(); trace(quad(0, f.len, h)); g.clip(); const st = im.height * 2 * h / im.width; for (let t = 0; t < f.len; t += st) lay(im, 0, 0, im.width, im.height, f.at(t, -h), f.at(t, h), f.at(t + st, -h), 0, 1); g.restore();
  } else for (let i = 0; i <= b.n * 5; i++) line(f.at(i * f.L / 5, -h), f.at(i * f.L / 5, h), C.gap, 3);
  const H = h + 14, step = pic('step'), bar = pic('rail'); for (const [t, d] of [[0, -1], [f.len, 1]]) {   // 디딤판: 널을 돌려 깔고 바깥 끝에 난간의 맨 위 가로대를 눕힌다
    const Z = quad(t, t + d * 40, H); if (!step) { poly(Z, C.bar, C.gap, 3); continue; } g.save(); g.beginPath(); trace(Z); g.clip(); const t0 = d < 0 ? -f.L : f.len, e = f.len / 2 + d * (f.len / 2 + 40);
    for (let l = -H; l < H; l += f.L) lay(step, 0, 0, 512, 512, f.at(t0, l), f.at(t0 + f.L, l), f.at(t0, l + f.L), 1, 1);
    if (bar) for (let l = -H; l < H; l += 200) lay(bar, 0, 0, 400, 32, f.at(e, l), f.at(e, l + 200), f.at(e - d * 26, l), 1); g.restore();
  }
  rail(f, -lo, b.n * 2, R0.rail.back); rail(f, lo, b.n * 2, b.d === 'U' ? R0.rail.back : R0.rail.front);
}
const PAD = 2, TS = 512 - PAD * 2, CAP = 31;   // 한 장 512×512(1MB, 사방 2씩 겹쳐 그려 둔다). 32MB 안
const box = (P, up, dn) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); return [Math.min(...X) - 24, Math.min(...Y) - up, Math.max(...X) + 24, Math.max(...Y) + dn]; }, touch = (b, x, y) => b[0] < x + TS && b[2] > x && b[1] < y + TS && b[3] > y;
// 지붕과 다리의 자리와 상자. 칸과 변은 그 지붕을 처음 구울 때 만든다. 갈림길은 첫 지붕을 두 다리 쪽에서 모두 자르고, 갈라진 다음 지붕까지는 두 길을 다, 그 뒤는 고른 길만 그린다
function shape(ms) {
  const runs = [], bridges = [], fork = ms.length > 1;
  ms.forEach((m, k) => { m.runs.forEach((r, i) => { if (!k || i) runs.push({ r, k, near: fork && i < 2, also: !i && fork ? ms[1].runs[0] : null, box: box(r.flatMap(x => [x.v0, x.v1]).map(v => [v[0] * PX, v[1] * PY]).flatMap(p => [[p[0] - 600, p[1] - 348], [p[0] + 600, p[1] + 348]]), 40, 180) }); });
    m.bridges.forEach((d, i) => { const f = frame(d), w = BW / 2 + 20; bridges.push({ d, k, near: fork && !i, box: box([f.at(-60, -w), f.at(-60, w), f.at(f.len + 60, -w), f.at(f.len + 60, w)], R0.rail.back + 20, 180) }); }); });
  return { runs, bridges, pick: fork ? -1 : 0 };
}
function open(r) {
  if (r.c) return r; const c = cells(r.r, r.also), V = {}; r.K = [];
  r.E = edges(c).map(e => ({ e, box: box([S(e.p), S(e.q)], 40, 180) })); for (const { e } of r.E) { (V[e.p] = V[e.p] || {}).o = e; (V[e.q] = V[e.q] || {}).i = e; } for (const k in V) if (V[k].i && V[k].o && V[k].i.n !== V[k].o.n) r.K.push(S(k.split(',').map(Number)));
  r.c = [...c.values()].map(v => Object.assign(v, { box: [(v.a - 1) * PX - 2, (v.b - 1) * PY - 2, (v.a + 1) * PX + 2, (v.b + 1) * PY + 2] })); return r;
}
const shown = (H, o) => o.near || o.k === H.pick;
function bake(H, x, y, spare) {   // 한 장을 굽는다: 지붕 벽 → 기둥 → 뒤 마루·기와 → 처마·모서리 → 상판·난간. 그릴 것이 없으면 null
  const on = o => touch(o.box, x, y), back = o => o.e.n[0] === 'N', runs = H.runs.filter(r => shown(H, r) && on(r)).map(open), B = H.bridges.filter(b => shown(H, b) && on(b));
  if (!B.length && !runs.some(r => r.E.some(on) || r.c.some(on))) return null; const c = spare() || document.createElement('canvas'); if (!c.width || c.width !== TS + PAD * 2) c.width = c.height = TS + PAD * 2;
  g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, TS + PAD * 2, TS + PAD * 2); g.translate(PAD - x, PAD - y); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  try {
    for (const r of runs) r.E.filter(o => FRONT.includes(o.e.n) && on(o)).forEach(o => wall(o.e));
    B.forEach(b => piers(b.d));
    for (const r of runs) {
      const E = r.E.filter(on), cs = r.c.filter(on); E.filter(back).forEach(o => edge(o.e)); if (cs.length) fill(cs); E.filter(o => !back(o)).forEach(o => edge(o.e));
      for (const p of r.K) if (p[0] > x - 30 && p[0] < x + TS + 30 && p[1] > y - 30 && p[1] < y + TS + 32) corner(p);
    }
    B.forEach(b => deck(b.d));
  } finally { g = null; }
  return c;
}
// 화면의 실제 픽셀에 맞춰 옮긴다: 걸을 때 줄 무늬가 매 프레임 다르게 뭉개져 자글거리는 것을 막음
function snapper(ctx) { const M = ctx.getTransform(), flat = !M.b && !M.c, f = (v, a, e) => (Math.round(v * a + e) - e) / a; const W = ctx.canvas.width, H = ctx.canvas.height; return [v => flat ? f(v, M.a, M.e) : v, v => flat ? f(v, M.d, M.f) : v, (x, y, w, h) => !flat || (x + w) * M.a + M.e > 0 && x * M.a + M.e < W && (y + h) * M.d + M.f > 0 && y * M.d + M.f < H]; }   // 셋째: 화면에 걸치는지(둘레의 여분은 화면이 흔들릴 때만 보인다)
let IMG = null, TOWN = null;   // 지금 칸의 타일(한 칸 것만 둔다) · 아래 마을 한 장
// 마을 원본 다섯 장은 게임을 켠 뒤 처음 그릴 때 푸는 데 오래 걸린다. 이어 할 칸이 지붕길이면 대기실에서 한 장씩 미리 풀어 둔다. 크기를 줄여 두면 그림이 달라지므로 원래 크기로 둔다. 실패하면 원본을 쓴다
let RAW = {}, busy = false;
function warm(on) {   // 화면이 정지해 있는 대기실과 칸 고르기에서 매 장면 부른다. on이 false면 내려놓는다
  if (!on) { for (const n in RAW) if (RAW[n]) RAW[n].close(); RAW = {}; return; } if (busy || !window.createImageBitmap) return;
  const n = [...new Set(R0.town.imgs)].filter(n => !(n in RAW) && bgImg(n))[0], to = RAW; if (!n) return; busy = true; to[n] = null;
  const im = bgImg(n), own = () => createImageBitmap(im);   // 받아 둔 파일을 다시 읽어 풀면 화면을 멈추지 않는다. 파일로 연 화면처럼 읽을 수 없으면 그림에서 바로(한 장에 몇십 ms)
  (/^http/.test(im.src) ? fetch(im.src, { cache: 'force-cache' }).then(r => r.ok ? r.blob() : Promise.reject(new Error(r.status))).then(createImageBitmap).catch(own) : own()).then(b => { if (to === RAW) to[n] = b; else b.close(); }).catch(e => console.warn('마을 그림을 미리 풀지 못해 원본으로', n, e.message)).then(() => { busy = false; });
}
function townPic() {
  if (TOWN) return TOWN; const D = R0.town, im = {}; let wait = false; for (const n of new Set(D.imgs)) { im[n] = bgImg(n); if (!im[n] && bgWait(n)) wait = true; if (im[n] && RAW[n]) im[n] = RAW[n]; } const N = D.imgs.filter(n => im[n]); if (wait || !N.length) return null;
  const [DX, DY] = D.cell, [NX, NY] = D.n, W = DX * NX, H = DY * NY, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = D.base; x.fillRect(0, 0, W, H);
  const L = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) L.push([(i + (j % 2) * 0.5) * DX + (hash(i * 7 + j * 3) - .5) * 50, j * DY + (hash(i * 5 + j * 11) - .5) * 40, im[N[(i * 3 + j * 5) % N.length]], hash(i * 13 + j) < 0.25]);
  for (let oy = -1; oy <= 2; oy++) for (const [px, py, m, flip] of L) for (const ox of [-W, 0, W]) { const w = m.width * D.k, h = m.height * D.k, X = px + ox, Y = py + oy * H; if (Y - h > H || Y < 0 || X - w > W || X + w < 0) continue; x.save(); x.translate(X, Y); if (flip) x.scale(-1, 1); x.drawImage(m, -w / 2, -h, w, h); x.restore(); }
  x.globalCompositeOperation = 'multiply'; x.fillStyle = D.tint; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; for (const f of [D.veil, D.dim]) { x.fillStyle = f; x.fillRect(0, 0, W, H); } return TOWN = c;
}
// lists: 길 하나 또는 갈림길의 [오른쪽, 왼쪽]
function make(lists) {
  const whole = lists.slice(), fork = lists.length > 1, id = {}; let ms = null, lamps = null, yagura = null;   // whole: 골인 자리를 놓으며 자르기 전의 길. 칸을 다시 시작하면 여기서부터
  const models = () => ms || (ms = lists.map(l => build(l, { fork }))), at = () => fork && G.branch && G.branch.pick === 'b' ? 1 : 0, cur = () => models()[at()];
  const bind = (M, n) => { M.tile = tile; M.widthAt = []; M.wAt = s => 2 * (lane(models()[n], s) + GD.move.edgeMargin); };
  function lampsOf(m, n) {   // 등불 자리: 곧은 ↑ 지붕마다 좌우 번갈아. 꺾임목에서 지붕이 잘려 나간 자리는 뺀다
    const D = R0.lamp, o = [], P = G.paths ? G.paths[n ? 'b' : 'a'].P : PATH, r = Math.SQRT1_2;
    m.segs.forEach((q, i) => { if (q.d === 'U' && !(n && !i)) for (let d = q.s + D.from, k = i; d < q.s + segLen(q) - D.to; d += D.every, k++) { const b = m.bridges[from(m.bridges, d - D.bridge, b => b.s1)]; if (b && b.s0 - D.bridge < d) continue; const sd = k % 2 ? 1 : -1, p = pathOff(d, sd * D.side, P); if ([-30, 30].every(e => m.runs.some(R => inRun([((p.x - p.y) * r + e) / PX, (p.x + p.y) * r * TILT / PY], R)))) o.push([d, sd * D.side, k]); } }); return o;
  }
  const lampList = () => lamps || (lamps = models().map(lampsOf)), gateOk = (m, d) => lane(m, d) >= R0.lane.roof && upAt(m, d - 60) && upAt(m, d + 260);   // 문은 다리에서 떨어진 곧은 지붕에 선다
  function yaguraAt(gate, big) {   // 망루 자리: 문을 지나 처음 나오는, 등불과 떨어진 지붕 가장자리
    const D = R0.tower, n = at(), m = models()[n], L0 = lampList()[n], r = Math.SQRT1_2; const d0 = gate + (big ? D.arena : D.past); for (let d = d0; d < d0 + 1000; d += 20) for (const l of [D.side, -D.side]) {
      if (L0.some(q => Math.abs(q[0] - d) < 120 && q[1] * l > 0)) continue; const p = pathOff(d, l); if ([[-90, 0], [90, 0], [0, -60], [0, 60]].every(([a, b]) => m.runs.some(R => inRun([((p.x - p.y) * r + a) / PX, ((p.x + p.y) * r + b) * TILT / PY], R)))) return [d, l, gate]; } return [0, 0, gate];
  }
  function splice(n, list, s) {   // 길 n을 진행도 s 뒤부터 새 조각 차례로 바꾼다. 화면에 보이는 것은 그대로다. 구워 둔 것은 달라진 자리만 버린다
    const o = toScreen(0, 0, G.cam), old = PATH; lists[n] = list; models()[n] = build(list, { fork }); PATH = buildPath({ straight: true, path: routeVerts(toSegs(list).map(g => [g.d, segLen(g)])) }); if (G.paths) G.paths[G.branch.pick].P = PATH; lamps = yagura = null;
    if (!IMG || IMG.id !== id || !IMG.H) return; const key = r => r.k + JSON.stringify(r.r), had = new Map(IMG.H.runs.map(r => [key(r), r])), H = shape(models()); H.pick = IMG.H.pick; H.runs = H.runs.map(r => had.get(key(r)) || r); IMG.H = H;
    const B = [old, PATH].flatMap(P => { const v = [pathAt(s, P)].concat(P.p.filter((_, i) => P.s[i] > s && P.s[i] < s + 6000)).map(q => { const z = toScreen(q.x, q.y, G.cam); return [z.x - o.x, z.y - o.y]; }); return v.slice(1).map((b, i) => box([v[i], b].flatMap(p => [[p[0] - 600, p[1] - 240], [p[0] + 600, p[1] + 120]]), 40, 180)); });
    for (const [k, t] of IMG.T) if (B.some(b => touch(b, t.x, t.y))) IMG.T.delete(k);
  }
  const spot = (s, l, P) => { const p = pathOff(s, l, P); return toScreen(p.x, p.y, G.cam); };
  const tile = {
    get model() { return models()[0]; }, get models() { return models(); }, get town() { return TOWN; },
    attach(M, P, k = 'a') { if (lists.some((l, i) => l !== whole[i])) { lists = whole.slice(); ms = IMG = null; } lamps = yagura = null; bind(M, k === 'b' ? 1 : 0); loadArt(); if (IMG && IMG.H && fork) IMG = null; },   // 칸을 시작할 때 길마다 한 번
    ground(ctx, cam, mg) {   // 아래 마을. 그렸으면 true
      const c = townPic(); if (!c) return false; const [X, Y, vis] = snapper(ctx), o = toScreen(0, 0, cam), m = (a, n) => ((a % n) + n) % n; for (let x = m(o.x + mg, c.width) - c.width - mg; x < L.W + mg; x += c.width) for (let y = m(o.y + mg, c.height) - c.height - mg; y < L.battleBottom + mg; y += c.height) if (vis(x, y, c.width, c.height)) ctx.drawImage(c, X(x), Y(y), c.width + 1, c.height + 1); return true;
    },
    draw(ctx, cam) {
      const mg = (GD.camKick && GD.camKick.margin) || 0; if (artWait()) return;   // 읽는 중이면 준비 화면이 덮음
      const key = artN(); if (!IMG || IMG.id !== id || IMG.key !== key) { IMG = { id, key, T: new Map(), H: shape(models()) }; if (fork && G.branch && G.branch.locked) IMG.H.pick = at(); } const H = IMG.H, K = IMG.T;
      const o = toScreen(0, 0, cam), near = e => { const out = [], m = mg + e; for (let ty = Math.floor((-m - o.y) / TS); ty * TS < L.battleBottom + m - o.y; ty++) for (let tx = Math.floor((-m - o.x) / TS); tx * TS < L.W + m - o.x; tx++) out.push(tx + ',' + ty); return out; };
      const must = near(0), put = k => { const [x, y] = k.split(',').map(v => v * TS); let n = 0;
        const spare = () => { let far = null, d = -1; for (const [q, t] of K) if (t.c) { n++; const v = Math.hypot(t.x - x, t.y - y); if (!must.includes(q) && v > d) { d = v; far = q; } } if (n < CAP || !far) return null; const c = K.get(far).c; K.delete(far); return c; };   // 가장 먼 장의 캔버스를 다시 쓴다
        const c = bake(H, x, y, spare); K.set(k, { x, y, c }); return !!c; };
      let n = 0; for (const k of must) if (!K.has(k) && put(k)) n++; if (!n) for (const k of near(260)) if (!K.has(k) && put(k)) break;   // 화면 것은 바로, 둘레는 한 장면에 한 장
      const [X, Y, vis] = snapper(ctx); ctx.save(); ctx.imageSmoothingEnabled = true;
      const ox = X(o.x), oy = Y(o.y); for (const k of must) { const t = K.get(k); if (!t || !t.c) continue; const x = ox + t.x, y = oy + t.y, x0 = X(x), y0 = Y(y); if (vis(x0, y0, TS, TS)) ctx.drawImage(t.c, PAD, PAD, TS, TS, x0, y0, X(x + TS) - x0, Y(y + TS) - y0); } ctx.restore();
    },
    lamps(out) {   // 밤 불빛을 내는 등불
      lampList().forEach((l, n) => { const other = fork && n !== at(), P = G.paths ? G.paths[n ? 'b' : 'a'].P : PATH, stop = other ? models()[n].segs[1].s + 2200 : 1e9;
        for (let i = from(l, G.cam.s - 1400, q => q[0]); i < l.length && l[i][0] < Math.min(stop, G.cam.s + 3400); i++) { const [s, side, k] = l[i], p = spot(s, side, P); if (p.x > -200 && p.x < L.W + 200 && p.y > -60 && p.y < L.battleBottom + 480) out.push(imgProp(R0.lamp.img, p.x, p.y, hash(k + 7), k)); } });
    },
    tower(out) {   // 도착 소품: 골인 문이나 큰 보스와 싸우는 자리를 지난 지붕 가장자리
      const E = String(G.stage.endProp), s = G.road && (G.road.gate || G.road.stop); if (!s || !E.startsWith('img:')) return; if (!yagura || yagura[2] !== s) yagura = yaguraAt(s, !G.road.gate); if (!yagura[1]) return; const p = spot(yagura[0], yagura[1]); out.push(imgProp(E.slice(4), p.x, p.y, 0, 0));
    },
    // ---------- 끝없는 길(js/road.js) ----------
    front(s) {   // 떼가 설 자리: 다리에 걸리면 다리 앞 지붕으로 당기고, 너무 가까워지면 다리 건너 지붕으로 민다
      const D = R0.pack, B = cur().bridges; for (let i = from(B, s - D.after, b => b.s1); i < B.length && s > B[i].s0 - D.before; i++) { if (s >= B[i].s1 + D.after) continue; const a = Math.max(B[i].s0 - D.before, i ? B[i - 1].s1 + D.after : 0); if (a >= G.cam.s + D.near) return a; s = B[i].s1 + D.after; } return s;
    },
    pick() { const H = IMG && IMG.id === id && IMG.H; if (!H || H.pick === at()) return; H.pick = at(); const N = H.runs.concat(H.bridges).filter(o => !o.near && o.k === H.pick); for (const [k, t] of IMG.T) if (N.some(o => touch(o.box, t.x, t.y))) IMG.T.delete(k); },   // 갈래가 정해졌다: 그 뒤의 길을 마저 그린다(지금은 화면 밖)
    gate(s) { const m = cur(); for (let d = s; d < PATH.len - 1500; d += 20) if (gateOk(m, d)) return d; return Math.max(G.cam.s, PATH.len - 1100); },   // 골인 문을 세울 자리: s부터 처음 나오는, 다리에서 떨어진 곧은 지붕
    arena(s) {   // 큰 보스와 싸우려고 멈출 자리: s부터 처음 나오는, 다리 없이 곧게 이어진 긴 지붕의 안쪽
      const m = cur(), D = R0.arena, room = D.roof * 200 - 300, free = d => { for (let k = 0; k <= room; k += 100) if (lane(m, d + k) < R0.lane.roof || !upAt(m, d + k)) return false; return true; }; let d = s; while (d < PATH.len - room - 800 && !free(d)) d += 20; return d + D.stop;
    },
    goal(big) {   // 다 잡았다: 골인 문이나 큰 보스와 싸울 자리. 화면 밖에서 가장 가까운 알맞은 지붕을 고르고, 멀면 화면 밖에서 길을 잘라 곧은 지붕을 바로 잇는다(잘린 뒤의 조각은 그 뒤에 이어진다)
      const C = G.cam, out = (x, y, X, Y) => { const z = toScreen(x, y, C); return z.y < -Y || z.x < -X || z.x > L.W + X; }, off = (d, X, Y) => { const q = pathAt(d); return out(q.x, q.y, X, Y); };
      let s = Math.min(PATH.len, C.s + 7000); for (let d = s; d > C.s + 600 && off(d, 560, 20); d -= 20) s = d;   // 여기부터 앞은 길이 모두 화면 밖
      const find = big ? () => tile.arena(s) : () => { for (let d = C.s + R0.goal.min; d < PATH.len - 1500; d += 20) if (off(d, 560, 20) && gateOk(cur(), d)) { const y = yaguraAt(d), q = pathOff(y[0], y[1]); if (!y[1] || out(q.x, q.y, 300, 20)) return d; } return tile.gate(s); };
      const n = at(), l = lists[n], d = find(); let v = 0;
      for (let i = 0; i < l.length; i++) { const [q, k, b] = l[i], u = DIR[q][2]; for (let j = b ? k : 1; j <= k; j++) {
        const c = v + j * u; if (c < s || q === 'E' || q === 'W' || q !== 'U' && j < Math.min(3, k)) continue; if (c + 200 + (big ? R0.arena.stop : 0) >= d) return d; if (!off(c, 640, 320)) continue;   // 길이 달라지면 옆으로 640, 아래로 320까지(지붕 옆 모서리 116 + 벽과 다리 기둥) 모양이 달라진다
        let r = i; while (l[r][0] !== 'U') r++;   // 조각은 모두 U로 끝난다: 남은 토막은 버리고 다음 조각부터 잇는다
        splice(n, l.slice(0, i).concat([b ? l[i] : [q, j], ['U', big ? R0.arena.roof : R0.goal.roof]], l.slice(r + 1)), c); return find(); } v += k * u; }
      return d;
    },
    ends(x, y, q) {   // 길 시작·끝 바깥으로는 120까지만(지붕은 200까지 그려짐, 여유 80)
      if (q.s > 0.01 && q.s < PATH.len - 0.01) return [x, y];
      const a = pathAt(q.s).ang, t = (x - q.px) * Math.cos(a) + (y - q.py) * Math.sin(a), o = t - clamp(t, -120, 120); return [x - Math.cos(a) * o, y - Math.sin(a) * o];
    },
    clamp(e) {   // 적을 길 폭 안으로(걷기·넉백·카메라 밀림 모두). 화면 좌표 → 월드에서 재고 되돌림
      const w = toWorld(e.x, e.y, G.cam), q = projPath(w.x, w.y), lim = roadW(q.s) / 2 - GD.move.edgeMargin, k = q.d > lim ? lim / q.d : 1, [x, y] = tile.ends(q.px + (w.x - q.px) * k, q.py + (w.y - q.py) * k, q); if (x === w.x && y === w.y) return;
      const p = toScreen(x, y, G.cam); e.x = p.x; e.y = p.y;
    },
    on(x, y) { const c = Math.SQRT1_2, p = [(x - y) * c, (x + y) * c], q = [p[0] / PX, p[1] * TILT / PY], M = models(); return M.some(m => m.bridges.some(b => inBridge(p, b, BW, 0))) ? 'bridge' : M.some(m => m.runs.some(R => inRun(q, R))) ? 'roof' : M.some(m => m.bridges.some(b => inBridge(p, b, BW, 60))) ? 'bridge' : ''; },   // 검사용: 월드 점이 지붕·다리 위인지
    spawn() {   // 앞쪽 지붕·다리 위에서만 등장
      const A = MAP.spawnAhead, vis = Math.max(200, aheadVis() - 60), a1 = Math.min(A[1], vis), a = rand(Math.min(A[0], a1), a1), s = Math.min(PATH.len, G.cam.s + a), q = pathAt(s), l = rand(-1, 1) * (roadW(s) / 2 - GD.move.edgeMargin), p = toScreen(q.x - Math.sin(q.ang) * l, q.y + Math.cos(q.ang) * l, G.cam);
      return { x: p.x, y: p.y, nx: 1, ny: 1, path: true };
    }
  };
  Object.defineProperty(tile, 'info', { get: () => { const n = IMG && IMG.id === id ? [...IMG.T.values()].filter(t => t.c).length : 0; return { tiles: n, MB: n + (TOWN ? TOWN.width * TOWN.height * 4 / 1048576 : 0) }; } });   // 검사용
  return tile;
}
// 지붕길 칸: stageGen이 만든 칸의 길만 끝없는 타일 길로 바꾼다. 적의 종류와 수는 그대로(나오는 자리는 클리어 규칙이 정한다)
function roll(n, fork, big) {   // 칸 번호로 정해지는 차례
  const K = Object.keys(R0.pieces), W = { NE: 1, NW: -1, E: 2, W: -2 }, sum = (p, f) => p.reduce((a, q) => a + f(q), 0), len = p => sum(p, ([d, c]) => c * DIR[d][2]), side = p => sum(p, ([d, c]) => (W[d] || 0) * c);
  for (let t = (R0.order || {})[n] || 0; ; t++) {
    let q = (n * 7919 + 17 + t * 104729) | 0; const R = () => { q = q + 0x6D2B79F5 | 0; let v = Math.imul(q ^ q >>> 15, 1 | q); v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v; return ((v ^ v >>> 14) >>> 0) / 4294967296; };
    const Y = R0.fork, l = fork ? [['U', Y.before], ['NE', Y.bridge, 1], ['U', Y.roof]] : [['U', R0.start]], at0 = len(l); let s = at0, x = side(l), br = 0, near = 0, last = '', c = 0;
    while (s < R0.len) { if (big && c >= R0.arena.every) { l.push(['U', R0.arena.roof]); s += R0.arena.roof * 200; c = 0; } const k = K[Math.floor(R() * K.length)], p = R0.pieces[k], z = x + side(p); if (k === last || Math.abs(z) > R0.drift || fork && br < 2 && z < Y.bridge) continue; if (p.some(e => e[2])) { br++; if (s - at0 < R0.early[0]) near++; } x = z; s += len(p); last = k; c++; l.push(...p); }   // 같은 조각은 잇달아 놓지 않는다. 갈림길: 두 길이 겹치지 않게, 갈라진 뒤 다리 둘을 지날 때까지는 안쪽으로 돌아오지 않는다
    l.push(['U', 5]); if (near >= R0.early[1] || t > 50) return l;
  }
}
const FLIP = { U: 'U', NE: 'NW', NW: 'NE', E: 'W', W: 'E' };
function stage(st) {
  const v = window.RULES && RULES.of(st); if (st.mapId !== 'map02' || st.zone !== 'roof' || !v || !v.loop) return st;
  const l = roll(st.n, !!st.branch, v.boss === 'big'), lists = st.branch ? [l, l.map(([d, n, b]) => [FLIP[d], n, b])] : [l], r = lists.map(q => toSegs(q).map(g => [g.d, segLen(g)])), B = st.branch;   // 왼쪽 길은 오른쪽 길을 뒤집은 것
  const o = Object.assign({}, st, { tile: make(lists), straight: true, rests: [], bridges: [], widths: [], width: 2 * (R0.lane.roof + 80) });
  if (B) { o.route = r[0].slice(0, 1); o.branch = Object.assign({}, B, { at: r[0][0][1], a: Object.assign({}, B.a, { route: r[0].slice(1) }), b: Object.assign({}, B.b, { route: r[1].slice(1) }), after: [] }); } else o.route = r[0];
  return o;
}
window.ROOFTILE = { make, stage: st => { try { return stage(st); } catch (e) { console.warn('지붕길 자료를 쓰지 못해 기존 길로', st.id, e); return st; } }, drop: () => { IMG = TOWN = null; }, warm, DIR };
})();
