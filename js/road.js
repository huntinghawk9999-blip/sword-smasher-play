// 끝없는 길(클리어 규칙, 오너 결정 2026-12-24): 적을 다 잡을 때까지 그 칸의 거리가 이어지고, 다 잡으면 앞쪽 화면 밖에 골인 지점(큰 보스 칸은 공터)이 생긴다
// 길은 앞에 이어 붙이고 진행도(cam.s)와 이미 지나온 좌표는 바꾸지 않는다. 그래서 적·주인공·구운 그림이 튀지 않는다
// 거리 배치 칸(1~25, 숲 101~200, 시험용 주소의 26~75): 칸마다 고른 구간(data/street-loop.js)을 도면째 이어 붙이고, 지나간 구간은 도면에서 뺀다 · 그 밖의 칸: 길의 방향 목록만 이어 붙인다(길가의 그림은 진행도에서 저절로 나온다) · 지붕길(76~100): 칸을 시작할 때 한꺼번에 만든 타일 길(js/roofTiles.js)을 그대로 달리고 문 자리만 고른다
const ROAD = (() => {
  const AHEAD = 4500, BACK = 80, U500 = ['U', 500], STEP = { U: [0, -1 / 50], NW: [-Math.SQRT1_2 / 50, -Math.SQRT1_2 / 50], NE: [Math.SQRT1_2 / 50, -Math.SQRT1_2 / 50] }, R2 = v => Math.round(v * 100) / 100;
  const flat = d => d === 'E' || d === 'W', X = () => G.road;

  // ---------- 거리 배치 칸 ----------
  const lineOf = r => { let p = [0, 0]; const v = [[0, 40], [0, 0]]; for (const [d, l] of r) { p = [p[0] + STEP[d][0] * l, p[1] + STEP[d][1] * l]; v.push(p.map(R2)); } v.end = v[v.length - 1][1]; v[v.length - 1] = [v[v.length - 1][0], -200]; return v; };   // 격자 위의 길 가운데 선. 끝은 곧게 더 잇는다
  const cx = (v, y) => { for (let i = 1; i < v.length; i++) if (y >= v[i][1] && y <= v[i - 1][1]) return v[i - 1][0] + (v[i][0] - v[i - 1][0]) * (v[i - 1][1] - y) / (v[i - 1][1] - v[i][1] || 1); return v[v.length - 1][0]; };
  const upAt = (D, v, y) => {   // 길이 곧게 위로 가고 양쪽이 옆담인 줄이면 'h왼오'(h = 담까지 칸 수 8~10, 구역마다 다름), 아니면 ''. 같은 값끼리만 맞댈 수 있다. 물길 갈림길의 안쪽처럼 담 없이 물가뿐인 쪽은 x
    const c = cx(v, y), E = D.inner && (X() && v === X().line.b ? D.b : D).edge; if (cx(v, y + 1) !== c || cx(v, y - 1) !== c || E && E.some(l => cx(l, y + 2) !== cx(l, y - 2))) return ''; const on = x => D.walls.some(w => w[0] === 'side' && Math.abs(w[1] - x) < 0.02 && w[2] >= y + 1 && w[4] <= y - 1);
    for (const h of [8, 9, 10]) { const l = on(c - h), r = on(c + h); if (l && r || D.inner && (l || r)) return h + (l ? 'w' : 'x') + (r ? 'w' : 'x'); } return '';
  };
  function raise(D, v, [a, b]) {   // 이음매에서 아래는 낮은 옆담, 위는 높은 옆담이면 낮은 담도 높인다(담이 중간에 불쑥 솟지 않게). 그 담이 높은 뒷담의 모서리에서 시작할 때만
    const h = parseInt(upAt(D, v, a)) || 8, at = (y, o) => D.walls.find(w => w[0] === 'side' && w[1] === cx(v, y) + o && w[2] >= y + 1 && w[4] <= y - 1), out = []; for (const o of [-h, h]) { const p = at(a, o), q = at(b, o); if (p && q && p[5] && !q[5] && D.walls.some(w => w[0] === 'back' && w[3] === q[1] && w[4] === q[2])) out.push(q); } return out;
  }
  const world = ([gx, gy]) => { const u = gx * 50, v = gy * 29 / VIEW.tilt, c = Math.cos(VIEW.yaw), s = Math.sin(VIEW.yaw); return [u * c + v * s, v * c - u * s]; };
  const add = (W, v, [hi, lo], o) => { const q = W.segs[W.segs.length - 1], w = q.v || v; W.segs.push(Object.assign({ hi, lo, v, dx: R2(cx(w, q.lo) + q.dx - cx(v, hi)), dy: q.lo + q.dy - hi }, o)); };   // 구간 하나를 끝에 잇는다. dx·dy = 도면에서 옮긴 칸
  function pathOf(W, k) {   // 이어 붙인 구간 → 길의 꼭짓점(월드)
    const out = [[0, 0]]; let e = null; for (const q of W.segs) { const v = q.v || W.line[k], lo = q.end != null ? q.end : q.lo == null ? W.cut[k] : q.lo; for (const p of v) if (p[1] < Math.min(q.hi, 0) && p[1] > lo && p[1] > -190) out.push([R2(p[0] + q.dx), p[1] + q.dy]); e = [R2(cx(v, lo) + q.dx), lo + q.dy]; } out.push(e); return out.map(world);
  }
  // 물길 구역(26~50, 151~175)의 물가 선·난간과, 진행도로 적힌 다리·좁아지는 폭도 구간마다 잘라 옮긴다. 공터(폭 720)에서 보통 길로 넘어가는 이음매는 물가가 22 어긋나므로, 도면의 꺾인 물가와 같은 기울기의 짧은 사선으로 잇는다(j = 어긋난 칸)
  const cutLine = (l, hi, lo) => { const o = [], at = (p, q, y) => [p[0] + (q[0] - p[0]) * (p[1] - y) / (p[1] - q[1] || 1), y]; l.forEach((p, i) => { const q = l[i - 1]; if (q) for (const y of [hi, lo]) if (q[1] > y && p[1] < y) o.push(at(q, p, y)); if (p[1] <= hi && p[1] >= lo) o.push(p); }); return o; };
  function lines(W, k) {
    const A = k === 'b' ? W.src.b : W.src, go = L => L.map(l => { const o = []; for (const q of W.segs) if (q.hi !== q.lo) for (const p of cutLine(l, q.hi, q.lo == null ? -999 : q.lo)) { const z = [R2(p[0] + q.dx), R2(p[1] + q.dy)], e = o[o.length - 1], j = e && e[1] === z[1] ? Math.abs(e[0] - z[0]) : 0; if (j > 0.02 && j < 1) z[1] = R2(z[1] - j); if (!e || Math.abs(e[0] - z[0]) + Math.abs(e[1] - z[1]) > 0.02) o.push(z); } return o; });
    return { edge: go(A.edge), wall: go(A.wall), water: A.water && Object.fromEntries(Object.entries(A.water).map(([n, L]) => [n, go(L)])) };
  }
  const runTo = (v, y) => { if (y > 0) return -y * 50; let s = 0; for (let i = 2; i < v.length; i++) { const p = v[i - 1], q = v[i]; if (p[1] <= y) break; const k = q[1] >= y ? 1 : (p[1] - y) / (p[1] - q[1]); s += Math.hypot(q[0] - p[0], q[1] - p[1]) * 50 * k; } return s; };   // 출발점에서 줄 y까지의 진행도
  function along(W, k, L) {   // [시작, 끝, …] 진행도 목록
    const o = []; let s = 0; for (const q of W.segs) { const v = q.v || W.line[k], a = q === W.segs[0] ? 0 : runTo(v, q.hi), b = q.lo == null ? 1e9 : runTo(v, q.lo); for (const [x, y, ...r] of L) { const c = Math.max(x, a), d = Math.min(y, b); if (d > c + 1) o.push([c - a + s, d - a + s, ...r]); } s += b - a; } return o;
  }
  function half(l, y) { const o = []; l.forEach((p, i) => { const q = l[(i + l.length - 1) % l.length]; if ((q[1] > y) !== (p[1] > y)) o.push([q[0] + (p[0] - q[0]) * (q[1] - y) / (q[1] - p[1]), y]); if (p[1] > y) o.push(p); }); return o; }   // 다각형에서 줄 y 아래만
  function plan(W) {   // 이어 붙인 구간 → 거리 배치 데이터(js/street.js가 읽는 모양)
    const D0 = W.src, D = Object.assign({}, D0, { houses: [], walls: [], posts: [], gate: 0 }), O = toScreen(0, 0, G.cam), row = (G.pl.y - O.y) / 29, wet = Array.isArray(D0.edge); for (const n of ['flow', 'glow', 'decks']) if (D0[n]) D[n] = [];
    if (wet) { for (const k of D0.b ? ['a', 'b'] : ['a']) if (!W.k || k === W.k) W.poly[k] = lines(W, k); Object.assign(D, W.poly.a); if (D0.b) D.b = Object.assign({}, D0.b, W.poly.b); if (D0.bridges) D.bridges = along(W, 'a', D0.bridges); if (D0.inner) { const q = W.segs[1]; D.inner = half(D0.inner, q.lo == null ? -999 : q.lo).map(p => [R2(p[0] + q.dx), R2(p[1] + q.dy)]);
      if (W.k) { const i = /\dx/.test(upAt(D0, W.line[W.k], W.C[W.k][0])) ? 0 : 1, top = q.lo + q.dy + 1, L = W.poly[W.k].water.bank[i].filter(p => p[1] < top), x = cx(W.poly[W.k].water.bank[i], top), l = [[x, top], ...L]; D.pond = l.concat(l.map(p => [p[0] + (i ? 30 : -30), p[1]]).reverse()); } } }   // 갈래에 든 뒤에도 두 갈래 사이의 연못이 그쪽에 계속 있게 한다
    const gone = []; W.segs.forEach(q => { q.off = q.lo != null && q.lo + q.dy > row + BACK; });   // gone: 길을 덮어서 뺀 집. 겹침은 이 집과도 견줘, 빠진 자리에 다른 집이 새로 나오지 않는다
    for (const q of W.segs) if (!q.off) { const lo = q.lo == null ? -999 : q.lo, v = q.v || W.line.a, own = (x, y) => Math.abs(x - cx(v, y)) <= 15, inn = (x, y) => y <= q.hi && (y > lo ? !q.near || own(x, y) : q.rest && !own(x, y)), mv = (x, y) => [R2(x + q.dx), R2(y + q.dy)], skip = (W.C.skip || {})[q.tail ? 'goal' : W.k] || [], n0 = D.houses.length, dim = [];   // skip: 다음 구간의 길을 덮는 집(tools/street-loop.mjs가 고른다)
      D0.houses.forEach((h, i) => { if (!inn(h[1], h[2])) return; const [x, y] = mv(h[1], h[2]); if (h[0] === 'chochin' && D.houses.some((o, j) => j < n0 && o[0] === 'chochin' && Math.abs(o[1] - x) < 1.2 && Math.abs(o[2] - y) <= 5.01)) { dim.push(h); return; } if ((q.tail || q.after) && /machiya|kura/.test(h[0]) && [...D.houses, ...gone].some(o => /machiya|kura/.test(o[0]) && Math.abs(o[1] - x) < 9 && o[2] - y < 14)) return; (skip.includes(i) ? gone : D.houses).push([h[0], x, y, h[3], h[4], h[5], h[6], h[7], i + 1]); });   // 앞 구간의 등불과 145px(다섯 줄)까지 다가서는 등불, 이어 온 거리의 집과 겹치는 골인 지점 쪽 집은 뺀다
      const lampOf = f => D0.houses.filter(h => h[0] === 'chochin').reduce((a, h) => Math.hypot(h[1] * 50 - f[0], h[2] * 29 - f[1]) < Math.hypot(a[1] * 50 - f[0], a[2] * 29 - f[1]) ? h : a);   // 비침의 짝 등불. 겹쳐서 뺀 등불(dim)의 비침은 함께 뺀다
      for (const n of ['flow', 'glow']) for (const f of D0[n] || []) if (inn(f[0] / 50, f[1] / 29) && !(n === 'glow' && dim.length && dim.includes(lampOf(f)))) D[n].push([f[0] + q.dx * 50, f[1] + q.dy * 29, ...f.slice(2)]); for (const d of D0.decks || []) if (inn(d[0], (d[1] + d[2]) / 2)) D.decks.push([R2(d[0] + q.dx), R2(d[1] + q.dy), R2(d[2] + q.dy), d[3]]);
      D0.posts.forEach(p => { if (inn(p[0], p[1] - 1e-6) && p[1] < q.hi && p[1] > -88) D.posts.push([...mv(p[0], p[1]), ...p.slice(2)]); });
      for (const w0 of D0.walls) { const w = W.up.includes(w0) ? Object.assign(w0.slice(), { 5: 1 }) : w0; if (w[0] !== 'side') { if (inn((w[1] + w[3]) / 2, (w[2] + w[4]) / 2)) D.walls.push([w[0], ...mv(w[1], w[2]), ...mv(w[3], w[4]), ...w.slice(5)]); continue; }
        const mine = own(w[1], (Math.min(w[2], q.hi) + Math.max(w[4], lo)) / 2) || !q.near && !q.rest, a = Math.min(w[2], q.hi), b = mine ? Math.max(w[4], lo) : q.rest ? w[4] : a; if (a <= b) continue; const [x, y0] = mv(w[1], a), y1 = R2(b + q.dy), p = D.walls.find(o => o[0] === 'side' && o[1] === x && o[4] === y0);
        if (p && p[5] === w[5]) p[4] = y1; else { if (p) D.posts.push([x, y0, 1, 1]); D.walls.push(['side', x, y0, x, y1, ...w.slice(5)]); } }   // 이어진 옆담은 한 줄로 합치고, 담 높이가 다르면 높은 기둥으로 잇는다
      if (q.tail) D.gate = D0.gate.filter(g => own(g[0], g[1])).map(g => [...mv(g[0], g[1]), ...g.slice(2)]); }
    return D;
  }
  function lay(W, top) {   // 길과 배치를 다시 짠다. top: 이 줄 위로 구워 둔 바닥은 버린다(화면 밖)
    const ks = G.paths ? ['a', 'b'] : ['a']; for (const k of ks) { if (W.k && k !== W.k) continue; const o = G.paths ? G.paths[k] : { M: MAP }, M = Object.assign({}, o.M, { path: pathOf(W, k), bridges: along(W, k, W.m0[k].bridges), widthAt: along(W, k, W.m0[k].widthAt) }), P = buildPath(M); if (G.paths) G.paths[k] = { M, P }; if (!G.paths || (W.k || G.branch.pick) === k) { MAP = M; PATH = P; } }
    X().D = plan(W); STREET.relay(top == null ? null : top * 29);
  }
  const org = (M, P) => ({ bridges: M.bridges || [], widthAt: (M.widthAt || []).map(([a, b, w]) => [a, b > P.len - 1 ? 1e9 : b, w]) });   // 원래 길의 다리와 폭. 끝까지 좁은 칸은 이어 붙인 뒤에도 좁다
  function street(D, C) {
    const W = { street: true, src: D, C, line: { a: lineOf(D.route), b: D.b && lineOf(D.b.route) }, cut: { a: C.a[1], b: C.b && C.b[1] }, segs: [], k: '', poly: {}, m0: G.paths ? { a: org(G.paths.a.M, G.paths.a.P), b: org(G.paths.b.M, G.paths.b.P) } : { a: org(MAP, PATH) }, up: G.stage.branch ? [] : raise(D, lineOf(D.route), C.a) }; G.road = W; const L0 = PATH.len;
    if (G.stage.branch) { W.segs.push({ hi: 99, lo: C.pre[1], dx: 0, dy: 0 }); add(W, W.line.a, [C.pre[0], null]); W.segs[1].v = null; W.shift = (C.pre[0] - C.pre[1]) * 50; G.bAt += W.shift; }   // 갈라지기 전 구간을 한 번 되풀이해 갈림길이 시작할 때 화면 밖에 있게 한다
    else { W.segs.push({ hi: 99, lo: C.a[1], v: W.line.a, dx: 0, dy: 0 }); W.k = 'a'; add(W, W.line.a, C.a); }
    lay(W); W.len0 = L0; return W;
  }
  function streetGoal(W) {   // 골인 지점: 화면 위쪽 밖의 곧은 줄에서 원래 칸의 끝부분(문과 그 앞뒤)으로 잇는다
    const v = W.line[W.k], gt = (W.src.gate || []).find(g => Math.abs(g[0] - cx(v, g[1])) <= 8), g0 = gt || [cx(v, v.end), v.end], near = !!G.stage.branch, O = toScreen(0, 0, G.cam); let t = v.end + 4; while (t > v.end && !upAt(W.src, v, t)) t--; const key = upAt(W.src, v, W.C[W.k][1]); if (upAt(W.src, v, t) !== key) while (t < 20 && upAt(W.src, v, t) !== key) t++;   // 끝에서 길이 좁아지는 칸은 좁아지기 전부터 가져온다
    let y = Math.floor((90 - O.y) / 29); const at = Y => W.segs.find(q => Y <= q.hi + q.dy && Y > q.lo + q.dy); for (let i = 0; i < 120; i++, y--) { const q = at(y); if (q && upAt(W.src, q.v, y - q.dy) === key) break; }
    const q = at(y); if (!q) return false; W.segs.length = W.segs.indexOf(q) + 1; q.lo = y - q.dy; add(W, v, [t, Math.floor(g0[1]) - 26], { tail: true, near }); const T = W.segs[W.segs.length - 1], wide = upAt(W.src, v, T.lo); let A = W.C[W.k]; if (wide && upAt(W.src, v, A[0]) !== wide) { let z = T.lo; while (upAt(W.src, v, z - 1) === wide) z--; A = [Math.floor(g0[1]) - 3, z]; } for (let n = 0; n < 4 && n * (A[0] - A[1]) < 70; n++) add(W, v, A, { near, after: true }); lay(W, y + 2); const p = world([g0[0] + T.dx, g0[1] + T.dy]); W.gate = projPath(p[0], p[1]).s; return true;   // 문 뒤는 곧은 옆담이라 그 위에 되풀이 구간을 70줄 넘게 이어, 문을 지나 멈출 때까지 화면을 채운다. 문 앞뒤가 공터라 담 사이가 되풀이 구간과 다르면(60, 70, 180, 190칸) 도면의 문 뒤 공터를 되풀이한다
  }

  function streetBoss(W) { const s = offAhead(); while (PATH.len < s + 3200) { add(W, W.line[W.k], W.C[W.k], { near: !!G.stage.branch }); lay(W); } W.stop = s + 1000 - GD.arrival.stop; }   // 큰 보스 칸(200): 문 없이 같은 길 위에서 멈춘다. 싸우는 동안에도 길은 계속 이어진다

  // ---------- 그 밖의 칸 ----------
  const unitOf = r => { const i = r.findIndex(q => q[0] === 'U'); return i < 0 ? [['U', 700], ['NW', 500]] : r.slice(i); }, trim = r => { const o = r.slice(); while (o.length > 1 && flat(o[o.length - 1][0])) o.pop(); return o; };
  function redo(W) { const o = stagePaths(W.st); if (G.paths) { for (const k of W.k ? [W.k] : ['a', 'b']) G.paths[k] = o[k]; const N = G.paths[W.k || G.branch.pick]; MAP = N.M; PATH = N.P; } else { MAP = o.a.M; PATH = o.a.P; } }
  function grow(W) {   // 되풀이할 묶음 하나를 길 끝에 잇는다. 그 안의 폭과 다리도 함께
    const st = W.st, B = st.branch, L0 = W.raw, more = l => l.concat(W.wide === l || !l.length ? [] : []); W.route.push(...W.unit.map(q => q.slice())); W.raw += routeLen(W.unit);
    const mv = l => l.filter(q => q[0] >= W.u0 && q[1] <= W.u1).map(q => [q[0] - W.u0 + L0, q[1] - W.u0 + L0, ...q.slice(2)]); st.widths = more(st.widths || []).concat(mv(W.w0)); st.bridges = (st.bridges || []).concat(mv(W.b0)); if (B) B.after = W.route; else st.route = W.route;
  }
  function plain(st0) {
    const B0 = st0.branch, big = G.rule.v.boss === 'big', len0 = PATH.len, W = { len0, k: B0 ? '' : 'a' }, st = W.st = Object.assign({}, st0); G.road = W; W.w0 = (st0.widths || []).slice(); W.b0 = (st0.bridges || []).slice(); let base = 0;
    if (B0) {   // 갈라지기 전 길을 늘려 갈림길이 시작할 때 화면 밖에 있게 한다
      const pre = [['U', 900], [st0.n % 2 ? 'NE' : 'NW', 600], ['U', 1500]], d = routeLen(pre) - routeLen(st0.route); st.route = pre; const mv = q => q[0] >= B0.at ? [q[0] + d, q[1] + d, ...q.slice(2)] : null; W.w0 = W.w0.map(mv).filter(Boolean); W.b0 = W.b0.map(mv).filter(Boolean);
      st.branch = Object.assign({}, B0, { at: B0.at + d }); W.route = trim(B0.after); base = routeLen(pre) + routeLen(B0.a.route);
    } else { W.route = trim(st0.route); if (big && W.w0.length) { let left = W.w0[0][0]; W.plaza = W.w0[0][2]; W.w0 = []; W.route = W.route.map(([d, l]) => { const n = Math.min(l, left); left -= n; return [d, n]; }).filter(q => q[1] > 1); } }
    W.unit = unitOf(W.route).map(q => q.slice()); W.raw = base + routeLen(W.route); W.u1 = W.raw; W.u0 = W.raw - routeLen(W.unit); if (!W.route.some(q => q[0] === 'U')) W.u0 = W.u1 + 1;
    const keep = l => l.filter(q => q[1] <= W.raw + 1); st.widths = keep(W.w0); st.bridges = keep(W.b0); if (B0) st.branch.after = W.route; else st.route = W.route;
    G.stage = st; for (let i = 0; i < 12 && W.raw - (B0 ? base : 0) < AHEAD * 1.4; i++) grow(W); redo(W); if (B0) G.bAt = MAP.sOf(st.branch.at); return W;
  }
  function offAhead() {   // 여기부터 앞은 모두 화면 밖인 진행도
    const C = G.cam; let s = Math.min(PATH.len, C.s + 4300); for (let d = s; d > C.s + 600; d -= 20) { const q = pathAt(d), p = toScreen(q.x, q.y, C); if (p.y > -20 && p.x > -560 && p.x < L.W + 560) break; s = d; } return s;
  }
  function flatFrom(s) {   // 골인 지점을 놓을 자리: s부터 900 안에서 길이 화면 위쪽으로 가장 곧게 가는 곳. 다리 위와 다리 바로 옆은 건너뛴다(문기둥이 낭떠러지에 서지 않게)
    let best = s, c0 = -2; const wet = d => MAP.bridges.some(b => d > b[0] - 220 && d < b[1] + 160); for (let d = s; d < PATH.len - 200 && (d < s + 900 || c0 === -2); d += 20) { if (wet(d)) continue; const a = pathAt(d).ang, c = Math.cos(a) * ROUTE_DIR.U[0] + Math.sin(a) * ROUTE_DIR.U[1]; if (c > c0 + 1e-3) { c0 = c; best = d; } } return best;
  }
  function chop(s, more) {   // 길을 s에서 끊고 화면 위로 곧은 구간을 더 잇는다
    const q = pathAt(s), i = pathIdx(s), p = PATH.p.slice(0, i + 1); if (s - PATH.s[i] > 1) p.push({ x: q.x, y: q.y }); if (more) p.push({ x: q.x + ROUTE_DIR.U[0] * more, y: q.y + ROUTE_DIR.U[1] * more }); const S = [0]; for (let j = 1; j < p.length; j++) S.push(S[j - 1] + Math.hypot(p[j].x - p[j - 1].x, p[j].y - p[j - 1].y));
    PATH = { p, s: S, len: S[S.length - 1], g: PATH.g ? straightSegs(p, S) : null }; if (G.paths) G.paths[G.branch.pick].P = PATH;
  }

  // ---------- 바깥에서 부르는 것 ----------
  function start() {   // 칸을 시작할 때 한 번. 이어 붙일 자료가 없는 칸(시험용 주소의 스킨 칸 등)은 원래 길 끝을 골인 지점으로 쓴다
    G.road = null; const st = G.stage; if (!G.rule || !G.rule.v.loop || !st.route) return; if (st.tile) { G.road = { tile: true, k: G.paths ? '' : 'a', len0: PATH.len }; return; } const D = GD.street && (GD.street.stages || {})[st.id] && STREET.walls(st.id), C = (GD.streetLoop || {})[st.id];
    if (streetOn()) { if (!D.big || !C) return; STREET.leave(''); street(D, C); } else if (!MAP.straight) plain(st); G.cam = newCam();
  }
  function tick() {   // 움직이기 전마다: 갈래가 정해졌으면 그 갈래를, 아니면 길 끝을 잇는다
    const W = X(); if (!W || W.done) return; if (G.paths && !W.k) { if (!G.branch.locked) return; W.k = G.branch.pick; if (W.tile) MAP.tile.pick(); if (W.street) { const v = W.line[W.k], q = W.segs[1]; Object.assign(q, { v, lo: W.cut[W.k], rest: true }); add(W, v, W.C[W.k], { near: true }); lay(W); return; } }
    if (W.tile || PATH.len - G.cam.s > AHEAD) return; if (W.street) { add(W, W.line[W.k], W.C[W.k], { near: !!G.stage.branch }); lay(W); } else { grow(W); redo(W); }
  }
  function goal() {   // 다 잡았다: 골인 지점(큰 보스 칸은 공터)을 화면 밖에 놓고 달려가기 시작한다
    const U = G.rule, W = X(), big = U.v.boss === 'big' && !U.bossOut; G.thrust = null; G.proj = []; G.hurtQ = []; if (W) { if (G.paths && !W.k) { G.branch.locked = true; tick(); } W.done = !(big && (W.street || W.tile)); if (W.street) (big ? streetBoss : streetGoal)(W); else if (W.tile) { W[big ? 'stop' : 'gate'] = MAP.tile.goal(big); } else { const s = big ? offAhead() : flatFrom(offAhead()); if (!big) W.gate = s + 60; chop(s, big ? 1000 : 3200); if (big && W.plaza) { MAP = Object.assign({}, MAP, { widthAt: (MAP.widthAt || []).concat([[s - 2, s + 1002, W.plaza]]) }); } } }
    const q = projPath(G.cam.x, G.cam.y); U.goal = { from: q.s, to: big ? W && W.stop || PATH.len - GD.arrival.stop : W && W.gate ? Math.min(PATH.len, W.gate + U.v.goalPast) : PATH.len, t: 0, T: Math.max(0.1, U.v.goalTime), big };
  }
  function run(dt) {   // 골인 지점까지 저절로 달려간다. 처음 goalRamp만큼 빨라진 뒤 그 빠르기로 문을 지나간다. 큰 보스의 공터에서만 끝에서 느려져 멈춘다
    const U = G.rule, g = U.goal, C = G.cam, e = clamp(U.v.goalRamp, 0.01, 0.5), x = clamp((g.t += dt) / g.T, 0, 1), k = x < e ? x * x / (2 * e) : g.big && x > 1 - e ? 1 - e - (1 - x) * (1 - x) / (2 * e) : x - e / 2, s = g.from + (g.to - g.from) * k / (g.big ? 1 - e : 1 - e / 2), q = projPath(C.x, C.y);
    const p = pathOff(Math.max(q.s, s), Math.sign(q.lat) * Math.max(0, Math.abs(q.lat) - G.stage.auto.returnRate * dt)); moveCam(p.x, p.y); G.runT = (G.runT || 0) + dt * 1.6; if (x < 1) return; U.goal = null; if (g.big) ruleBig(); else arrive();
  }
  function over() {   // 지나가는 골인 지점을 주인공 위에 그린다(지붕 밑으로 지나가는 모습)
    const W = X(); if (!W || !W.done) return; if (W.street) STREET.over(G.pl.y); else for (const o of G.props || []) if (o.over) drawProp(o, 1);
  }
  return { start, tick, goal, run, over };
})();
