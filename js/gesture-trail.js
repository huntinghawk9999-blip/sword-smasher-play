/* 제스처 궤적 연출. 그림만 그린다(판정, 입력, 위력은 읽기만 함). 외부 그림 없음, shadowBlur 없음.
   쓰는 법: const GT = GestureTrail(캐릭터의 trail);   // 'blade' 또는 { style, width, bits, color }. 아래 '캐릭터별 데이터' 참고
     GT.draw(ctx, stroke, now)          매 장면. stroke는 게임의 그 객체(없으면 null), now는 performance.now()
     GT.release(stroke, id, state, gi, dir)   손을 뗀 순간. id = LINE|H_LINE|DIAG|CIRCLE|V|ZIG|FAIL, state = 'ok'|'cool'|'fail', gi = 속도 등급 0~4(D~S), dir = 인식기의 방향
   좌표는 게임 논리 px(1080×2340), 시간은 ms. 바꿀 값은 모두 아래 TRAIL_CFG에 있다.

   캐릭터별 데이터: trail: { style: 'blade', width: 1, bits: 1, color: { main: '#46a6f5' } }
     style  ink(먹) | blade(칼날) | petal(꽃바람) | spark(금빛 불티)
     width  굵기 배율, bits 알갱이 배율(둘 다 없으면 1)
     color  main(몸통) · dark(테두리) · light(가장 밝은 속). main만 적으면 나머지는 거기서 만든다. 없으면 시안의 원래 색
     쓰지 않는 색: 붉은색·주황빛 붉은색(공격 예고), 흰색(패링 신호) */
const TRAIL_CFG = {
  // ---------- 공통 ----------
  speedMin: [0, 400, 1200, 2400, 4000],   // 등급 경계(px/초). 게임 CONFIG.speed.grades와 같은 값
  speedWindow: 40, speedEase: 45,         // 속도를 재는 구간, 굵기가 따라가는 시간
  keyDist: 9, nodeStep: 7, cornerDeg: 55, // 점을 솎는 간격, 곡선 점 간격, 꺾임으로 보는 각도
  skill: { LINE: '#ffd24a', CIRCLE: '#ff7ae0', V: '#9be37a', ZIG: '#b48cff' },   // 스킬 색(지금 게임 색 그대로)
  dull: '#b4bbd0', dullDark: '#2b2e3b',   // 틀렸을 때, 쿨타임일 때(붉은색을 쓰지 않는다)
  touch: { life: 190, r0: 46, r1: 104 },  // 손을 댄 순간. 손가락이 반지름 약 70을 가리므로 그 바깥까지 퍼진다
  know: { hold: 60, run: 190, width: 11, minLine: 320 },   // 모양을 알아본 순간 시작점에서 손끝까지 빛이 한 번 훑는다
  ok: { sweep: 80, life: 340, width: [18, 26, 36, 50, 68], split: 13 },   // 맞았을 때: 훑는 시간, 전체 시간, 등급별 굵기, 갈라지는 폭
  fail: { life: 380, fall: 900 },          // 틀렸을 때: 회청색 조각으로 부서짐. 전체 시간, 떨어지는 빠르기
  cool: { life: 340, hold: 70, width: 13, seam: 4, bar: 46 },   // 쿨타임일 때: 빛을 잃은 획이 손끝에서 막혀(짧은 막대) 시작점으로 되감김. 가는 속선만 스킬 색
  flourish: { life: 300, lance: [70, 100, 140, 190, 250], ring: 0.24, star: [34, 40, 48, 58, 70] },   // 스킬마다 다른 마무리
  cancel: 120,                             // 짧은 획, 조준으로 바뀐 획이 사라지는 시간
  // ---------- 시안별: 배열은 모두 D, C, B, A, S ----------
  ink: { width: [17, 20, 25, 31, 38], dark: '#17141f', main: '#e2b95c', light: '#f2e5c8', inkA: 0.8, rimA: 0.42, rimW: 6, edgeW: 4, dry: [0, 0, 3, 5, 7], old: 0.5, oldMs: 420,
    bits: [0, 0.3, 1.0, 2.0, 3.4], burst: [4, 7, 12, 18, 26], max: 90 },
  blade: { width: [12, 18, 27, 38, 54], life: [170, 190, 220, 260, 320], back: 0.22, dark: '#16307c', main: '#46a6f5', light: '#bfe4ff', base: 5, after: [0, 0, 1, 2, 3],
    bits: [0, 0, 0.5, 1.4, 2.8], burst: [2, 5, 9, 15, 24], max: 70 },
  petal: { strand: [2, 3, 4, 5, 6], amp: [9, 14, 20, 27, 36], life: [420, 420, 440, 470, 520], dark: '#5c2450', main: '#ff93bf', light: '#ffd9e8', accent: '#b6e7e2', shadeA: 0.36, shadeW: 17, base: 4,
    bits: [0.5, 1.0, 1.7, 2.6, 4.0], burst: [6, 10, 16, 24, 34], max: 80 },
  spark: { width: [7, 10, 14, 19, 26], life: [140, 160, 190, 230, 290], dark: '#3f2a10', main: '#ffc13a', light: '#ffeea6', base: 5,
    bits: [0.6, 1.6, 3.2, 5.5, 9], burst: [8, 14, 24, 38, 56], max: 150 }
};

const GestureTrail = (def, CFG = TRAIL_CFG) => {
  const TAU = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const lv = (A, q) => { const i = Math.min(A.length - 2, q | 0); return mix(A[i], A[i + 1], q - i); };                      // 등급 사이를 잇는 값
  const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const noise = x => { const i = Math.floor(x), f = x - i; return mix(hash(i), hash(i + 1), f * f * (3 - 2 * f)); };        // 0~1, 길이에 묶인 무늬라 흔들리지 않음
  const out = t => 1 - (1 - t) * (1 - t), idOf = id => id === 'H_LINE' || id === 'DIAG' ? 'LINE' : id;
  const level = v => { const M = C.speedMin; for (let i = M.length - 1; i > 0; i--) if (v >= M[i]) return i === M.length - 1 ? i : i + (v - M[i]) / (M[i + 1] - M[i]); return v / M[1]; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const blend = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(mix(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
  /* ---- 캐릭터 데이터 → 이 궤적의 값 ---- */
  def = typeof def === 'string' ? { style: def } : def || {}; const style = CFG[def.style] && CFG[def.style].burst ? def.style : 'blade', col = def.color || {}, kw = def.width || 1, kb = def.bits == null ? 1 : def.bits, mul = (A, k) => A.map(v => v * k), S0 = CFG[style];
  const own = { ...S0, main: col.main || S0.main, dark: col.dark || (col.main ? blend(col.main, '#0c0e20', 0.74) : S0.dark), light: col.light || (col.main ? blend(col.main, '#ffffff', 0.62) : S0.light), bits: mul(S0.bits, kb), burst: mul(S0.burst, kb) }; for (const k of ['width', 'amp']) if (own[k]) own[k] = mul(own[k], kw);
  if (style === 'petal') own.lines = [blend(own.main, own.light, 0.6), own.main, own.accent, own.light, blend(own.main, own.light, 0.3), own.accent]; if (style === 'spark') { own.deep = blend(own.main, own.dark, 0.5); own.cool = blend(own.main, own.dark, 0.36); }
  const C = { ...CFG, [style]: own, ok: { ...CFG.ok, width: mul(CFG.ok.width, kw) } };
  let cur = null, last = 0; const gone = [], bits = [], touches = [], RX = new Float32Array(4096), RY = new Float32Array(4096);

  /* ---- 자취 → 부드러운 점열. 끝 점은 언제나 방금 받은 손가락 자리 ---- */
  function start(s, now) { cur = { s, i: 0, K: [], N: [], fix: 0, done: 0, q: 0, qt: 0, acc: 0, know: null, cand: null, candT: 0, seen: {}, col: null, seed: Math.random() * 99, off: Math.abs(now - s.samples[0].t) > 1000 ? now - s.samples[0].t : 0 };   // off: 이벤트 시각의 기준이 performance.now()와 다른 기기 대비
    touches.push({ x: s.samples[0].x, y: s.samples[0].y, t: 0, r: Math.random() * TAU }); }
  function put(N, a, b, ta, tb) {   // 두 점 사이를 곡선(에르미트)으로 채움. 끝 점 포함
    const d = hyp(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / C.nodeStep));
    for (let k = 1; k <= n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2, p = N[N.length - 1], x = h0 * a.x + h1 * d * ta[0] + h2 * b.x + h3 * d * tb[0], y = h0 * a.y + h1 * d * ta[1] + h2 * b.y + h3 * d * tb[1];
      N.push({ x, y, c: p.c + hyp(x - p.x, y - p.y), t: mix(a.t, b.t, u), q: mix(a.q, b.q, u), corner: k === n && !!b.corner, nx: 0, ny: 0 }); }
  }
  function build(T) {
    const S = T.s.samples, K = T.K, N = T.N; let j = Math.max(0, T.i - 1);
    for (; T.i < S.length; T.i++) { const p = S[T.i]; while (j < T.i - 1 && p.t - S[j].t > C.speedWindow) j++; const dt = p.t - S[j].t; if (T.i && dt >= 4) { T.q += (level((p.c - S[j].c) / dt * 1000) - T.q) * (1 - Math.exp(-Math.max(1, p.t - T.qt) / C.speedEase)); T.qt = p.t; }
      const k = K[K.length - 1]; if (!k || hyp(p.x - k.x, p.y - k.y) >= C.keyDist) K.push({ x: p.x, y: p.y, t: p.t + T.off, q: T.q, corner: false }); }
    if (!N.length) { N.push({ x: K[0].x, y: K[0].y, c: 0, t: K[0].t, q: 0, corner: false, nx: 0, ny: 0 }); T.fix = 1; }
    const e = S[S.length - 1], lk = K[K.length - 1], P = K.slice(Math.max(0, T.done - 1)), off = T.done > 0 ? 1 : 0; if (e.x !== lk.x || e.y !== lk.y) P.push({ x: e.x, y: e.y, t: e.t + T.off, q: T.q, corner: false });
    N.length = T.fix; const dir = (a, b) => { const d = hyp(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / d, (b.y - a.y) / d]; }, real = K.length - Math.max(0, T.done - 1);
    for (let i = off; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], s = dir(a, b), prev = i ? dir(P[i - 1], a) : s, next = P[i + 2] ? dir(b, P[i + 2]) : s, cos = Math.cos(C.cornerDeg * Math.PI / 180);
      const sharpA = prev[0] * s[0] + prev[1] * s[1] < cos, sharpB = next[0] * s[0] + next[1] * s[1] < cos; if (sharpB && P[i + 2]) b.corner = true;
      put(N, a, b, sharpA || !i ? s : dir(P[i - 1], b), sharpB || !P[i + 2] ? s : dir(a, P[i + 2]));
      if (i + 2 < real) { T.fix = N.length; T.done = K.length - real + i + 1; } }   // 앞뒤 점이 다 있는 구간은 확정
    normals(N, Math.max(0, T.fix - 40));
  }
  function normals(N, from) { for (let i = from; i < N.length; i++) { const a = N[i - 1] && !(N[i - 1].corner && 0) ? N[i - 1] : N[i], b = N[i].corner || !N[i + 1] ? N[i] : N[i + 1], d = hyp(b.x - a.x, b.y - a.y) || 1; N[i].nx = (b.y - a.y) / d; N[i].ny = -(b.x - a.x) / d; } }

  /* ---- 그리기 도구: 굵기가 변하는 띠. 꺾이는 점에서 나눠 겹치므로 꼭짓점이 뭉개지지 않는다 ---- */
  function strip(g, N, a, b, w, back = 1) {   // w(점, 번호) = 한쪽 굵기, back = 반대쪽 비율
    let i = a; while (i < b) { let e = i + 1; while (e < b && !N[e].corner) e++; let m = 0;
      for (let k = i; k <= e; k++) { const n = N[k], q = k === i && N[k + 1] ? N[k + 1] : n, W = w(n, k); if (k === i) g.moveTo(n.x + q.nx * W, n.y + q.ny * W); else g.lineTo(n.x + n.nx * W, n.y + n.ny * W); if (m < 4096) { RX[m] = n.x - q.nx * W * back; RY[m++] = n.y - q.ny * W * back; } }
      while (m--) g.lineTo(RX[m], RY[m]); g.closePath(); i = e; }
  }
  const fillStrip = (g, col, al, N, a, b, w, back) => { if (b <= a) return; g.globalAlpha = al; g.fillStyle = col; g.beginPath(); strip(g, N, a, b, w, back); g.fill(); };
  function poly(g, N, a, b, off) { let on = false; for (let i = a; i <= b; i++) { const n = N[i], o = off ? off(n, i) : 0; if (o === null) { on = false; continue; } const x = n.x + n.nx * o, y = n.y + n.ny * o; on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; } }
  const line = (g, col, al, w, N, a, b, off) => { if (b <= a) return; g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); poly(g, N, a, b, off); g.stroke(); };
  const since = (N, t) => { let i = N.length - 1; while (i > 0 && N[i].t > t) i--; return i; };

  /* ---- 알갱이 ---- */
  function spawn(kind, x, y, vx, vy, life, size, col) { if (bits.length >= C[style].max) bits.shift(); bits.push({ kind, x, y, vx, vy, t: 0, life, size, col, r: Math.random() * TAU, w: (Math.random() - 0.5) * 9 }); }
  function shed(T, now) {   // 긋는 동안: 새로 간 길이만큼 흩뿌림
    const st = style, S = C[st], N = T.N, h = N[N.length - 1], p = N[Math.max(0, N.length - 4)]; if (N.length < 5) return; const d = Math.max(0, h.c - (T.shedC || 0)); T.shedC = h.c; T.acc += d / 100 * lv(S.bits, T.q);
    const dl = hyp(h.x - p.x, h.y - p.y) || 1, ux = (h.x - p.x) / dl, uy = (h.y - p.y) / dl;
    for (let k = 0; T.acc >= 1 && k < 14; k++) { T.acc--; const back = Math.random() * d, i = Math.max(0, N.length - 1 - Math.round(back / C.nodeStep)); emit(st, N[i], ux, uy, 0.6 + T.q * 0.3, T.col); } if (T.acc > 1) T.acc = 1;
  }
  function emit(st, n, ux, uy, pow, col) {
    const s = Math.random() < 0.5 ? -1 : 1, r = Math.random();
    if (st === 'spark') { const a = Math.atan2(-uy, -ux) + s * (0.25 + r * 1.0), v = (260 + Math.random() * 520) * pow; spawn('spark', n.x, n.y, Math.cos(a) * v, Math.sin(a) * v, 220 + Math.random() * 260, 3 + Math.random() * 3); }
    else if (st === 'petal') spawn('petal', n.x + n.nx * s * 14, n.y + n.ny * s * 14, ux * 190 * pow + n.nx * s * (60 + r * 150), uy * 190 * pow + n.ny * s * (60 + r * 150) - 30, 480 + Math.random() * 420, 11 + Math.random() * 9);
    else if (st === 'ink') spawn('ink', n.x + n.nx * s * 12, n.y + n.ny * s * 12, ux * 240 * pow * r + n.nx * s * (50 + r * 170), uy * 240 * pow * r + n.ny * s * (50 + r * 170), 200 + Math.random() * 200, 3 + r * r * 8);
    else spawn('shard', n.x + n.nx * 16, n.y + n.ny * 16, ux * 420 * pow + n.nx * (40 + r * 200), uy * 420 * pow + n.ny * (40 + r * 200), 150 + Math.random() * 160, 16 + r * 26, col);
  }
  const PET = typeof document === 'undefined' || style !== 'petal' ? null : [blend(own.main, own.light, 0.45), own.main, own.light, C.dull].map(c => { const k = document.createElement('canvas'); k.width = k.height = 32; const g = k.getContext('2d'); g.translate(16, 16); g.fillStyle = c; g.strokeStyle = own.dark + '99'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-15, 4, -10, -12, -3, -13); g.lineTo(0, -8); g.lineTo(3, -13); g.bezierCurveTo(10, -12, 15, 4, 0, 14); g.fill(); g.stroke(); return k; });
  function drawBits(g, dt) {
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } const s = dt / 1000; b.x += b.vx * s; b.y += b.vy * s;
      if (b.kind === 'spark') { b.vy += 1500 * s; b.vx *= 1 - 1.6 * s; } else if (b.kind === 'petal') { b.vx = b.vx * (1 - 2.6 * s) + Math.sin(b.t / 130 + b.r) * 340 * s; b.vy = b.vy * (1 - 2.6 * s) + 170 * s; b.r += b.w * s * 0.7; } else if (b.kind === 'fall') { b.vy += C.fail.fall * s; b.r += b.w * s; } else { b.vx *= 1 - 5 * s; b.vy *= 1 - 5 * s; } }
    if (!bits.length) return;
    for (const [k0, k1, col, al] of [[0, 0.4, C.spark.light, 1], [0.4, 0.7, C.spark.main, 0.95], [0.7, 1, C.spark.cool, 0.7]]) for (const pass of [0, 1]) { let any = false; g.beginPath(); for (const b of bits) { const k = b.t / b.life; if (b.kind !== 'spark' || k < k0 || k >= k1) continue; any = true; const v = hyp(b.vx, b.vy) || 1, l = Math.min(34, v * 0.034) + 3; g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx / v * l, b.y - b.vy / v * l); } if (any) { g.globalAlpha = pass ? al : al * 0.55; g.strokeStyle = pass ? col : C.spark.dark; g.lineWidth = pass ? 3.6 : 7; g.stroke(); } }
    g.fillStyle = C.ink.dark; g.globalAlpha = 0.8; g.beginPath(); let ink = false; for (const b of bits) if (b.kind === 'ink') { const r = b.size * (1 - b.t / b.life * 0.7); g.moveTo(b.x + r, b.y); g.arc(b.x, b.y, r, 0, TAU); ink = true; } if (ink) g.fill();
    for (const b of bits) { const k = b.t / b.life;
      if (b.kind === 'petal') { g.globalAlpha = Math.min(1, (1 - k) * 2.4); const c = Math.cos(b.r), s = Math.sin(b.r), z = b.size / 16 * (0.45 + 0.55 * Math.abs(Math.cos(b.t / 170 + b.w))), y = b.size / 16; g.save(); g.transform(c * z, s * z, -s * y, c * y, b.x, b.y); g.drawImage(PET[b.col === C.dull ? 3 : (b.w * 7 & 3) % 3], -16, -16); g.restore(); }
      else if (b.kind === 'shard') { const v = hyp(b.vx, b.vy) || 1, l = b.size * (1 - k), ux = b.vx / v, uy = b.vy / v; g.globalAlpha = 0.95 * (1 - k); g.fillStyle = b.col || C.blade.main; g.beginPath(); g.moveTo(b.x + ux * l, b.y + uy * l); g.lineTo(b.x - uy * 4, b.y + ux * 4); g.lineTo(b.x - ux * l, b.y - uy * l); g.lineTo(b.x + uy * 4, b.y - ux * 4); g.fill(); }
      else if (b.kind === 'fall') { const l = b.size / 2, c = Math.cos(b.r) * l, s = Math.sin(b.r) * l; g.globalAlpha = Math.min(1, (1 - k) * 1.8); g.strokeStyle = C.dullDark; g.lineWidth = b.h + 6; g.beginPath(); g.moveTo(b.x - c, b.y - s); g.lineTo(b.x + c, b.y + s); g.stroke(); g.strokeStyle = b.col; g.lineWidth = b.h; g.stroke(); } }
  }

  /* ---- 손을 댄 순간. 톡 치면 패링이므로 작고 짧게, 흰색 없이 ---- */
  function drawTouch(g, dt) {
    for (let i = touches.length - 1; i >= 0; i--) { const p = touches[i], O = C.touch; p.t += dt; const k = p.t / O.life; if (k >= 1) { touches.splice(i, 1); continue; } const r = mix(O.r0, O.r1, out(k)), a = 1 - k * k; g.lineCap = 'round';
      const arc = (col, al, w, a0, a1, rr) => { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(p.x, p.y, rr || r, p.r + a0, p.r + a1); g.stroke(); };
      if (style === 'ink') { arc(C.ink.light, C.ink.rimA * a, 20 * a + 4, 0, 5.2); arc(C.ink.dark, 0.85 * a, 14 * a + 2, 0, 5.2); arc(C.ink.main, a, 3, 0.2, 2.6, r + 5 * a); }
      else if (style === 'blade') for (const s of [0, Math.PI]) { arc(C.blade.dark, 0.6 * a, 15 * a + 2, s + k * 2, s + 1.5 + k * 2.4); arc(C.blade.main, a, 7 * a + 1, s + k * 2, s + 1.4 + k * 2.4); arc(C.blade.light, a, 2.5, s + 0.3 + k * 2, s + 1.2 + k * 2.4); }
      else if (style === 'petal') { arc(C.petal.dark, C.petal.shadeA * a, 9, 0, TAU); arc(C.petal.lines[1], 0.9 * a, 4, 0, TAU); for (let j = 0; j < 5; j++) { const q = p.r + j * TAU / 5 + k; g.save(); g.globalAlpha = a; g.translate(p.x + Math.cos(q) * r, p.y + Math.sin(q) * r); g.rotate(q - Math.PI / 2); g.scale(1.25, 1.25); g.drawImage(PET[j % 3], -16, -16); g.restore(); } }
      else for (const [col, w, al] of [[C.spark.dark, 11, 0.7], [C.spark.main, 6, 1]]) { g.globalAlpha = al * a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let j = 0; j < 9; j++) { const q = p.r + j * TAU / 9 + hash(j) * 0.4, l = (20 + 30 * hash(j + 9)) * a; g.moveTo(p.x + Math.cos(q) * r, p.y + Math.sin(q) * r); g.lineTo(p.x + Math.cos(q) * (r - l), p.y + Math.sin(q) * (r - l)); } g.stroke(); } }
  }

  /* ---- 긋는 동안. fade: 뗀 뒤 남은 밑선의 진하기 ---- */
  const LIVE = {
    ink(g, T, now, fade) { const S = C.ink, N = T.N, m = N.length - 1, H = N[m].c, W = n => lv(S.width, n.q) / 2 * (0.82 + 0.36 * noise(n.c / 22 + T.seed)) * mix(1, S.old, clamp((now - n.t) / S.oldMs, 0, 1)) * Math.min(1, 0.45 + (H - n.c) / 40) * Math.min(1, 0.35 + n.c / 46);
      fillStrip(g, S.light, S.rimA * fade, N, 0, m, n => W(n) + S.rimW); g.fillStyle = S.dark;
      const c = N.filter(n => n.corner); g.globalAlpha = S.inkA * fade; g.beginPath(); strip(g, N, 0, m, W); for (const n of c) { const r = W(n); g.moveTo(n.x + r, n.y); g.arc(n.x, n.y, r, 0, TAU); } g.fill();
      const D = Math.round(lv(S.dry, T.q)); if (D) { g.globalAlpha = 0.72 * fade; g.strokeStyle = S.dark; g.lineWidth = 2.6; g.beginPath(); for (let k = 0; k < D; k++) { const s = k % 2 ? 1 : -1, f = 1.15 + 0.3 * (k >> 1) + 0.12 * hash(k); poly(g, N, Math.max(0, since(N, now - S.oldMs)), m, n => n.q > 1.2 && noise(n.c / 34 + k * 17 + T.seed) > 0.42 ? s * W(n) * f : null); } g.stroke(); }
      line(g, T.col || S.main, 0.95 * fade, S.edgeW, N, 0, m, n => W(n) * 0.72); },
    blade(g, T, now, fade) { const S = C.blade, N = T.N, m = N.length - 1, H = N[m].c; line(g, S.dark, 0.62 * fade, S.base + 7, N, 0, m); line(g, T.col || S.main, 0.95 * fade, S.base, N, 0, m); if (fade < 1) return;
      const life = lv(S.life, T.q), a = since(N, now - life), W = k => n => lv(S.width, n.q) * k * Math.pow(clamp(1 - (now - n.t) / (life * (0.55 + 0.45 * k)), 0, 1), 0.8) * Math.min(1, (H - n.c + 5) / 46);
      const F = Math.round(lv(S.after, T.q)); for (let k = F; k > 0; k--) line(g, S.main, 0.7 - k * 0.15, 3, N, a, m, n => n.q > 1.4 && noise(n.c / 60 + k * 9) > 0.3 ? W(1)(n) * (1.15 + k * 0.26) + 3 : null);
      fillStrip(g, S.dark, 0.62, N, a, m, n => W(1)(n) + 3, S.back); fillStrip(g, S.main, 0.92, N, a, m, W(0.76), S.back); fillStrip(g, S.light, 0.95, N, a, m, W(0.36), S.back); },
    petal(g, T, now, fade) { const S = C.petal, N = T.N, m = N.length - 1, H = N[m].c, life = lv(S.life, T.q), a = since(N, now - life); fillStrip(g, S.dark, S.shadeA * fade, N, 0, m, n => S.shadeW / 2 * Math.min(1, 0.3 + n.c / 60) + (fade < 1 ? 0 : lv(S.amp, n.q) * 0.55 * clamp(1 - (now - n.t) / life, 0, 1) * Math.min(1, (H - n.c) / 90))); line(g, T.col === C.dull ? C.dull : S.lines[1], 0.9 * fade, S.base, N, 0, m); if (fade < 1) return;
      const K = Math.round(lv(S.strand, T.q)); for (let k = 0; k < K; k++) { const f = 70 + 26 * hash(k + 3), ph = k * 2.4 + T.seed; g.globalAlpha = 0.95 - k * 0.07; g.fillStyle = S.lines[k]; g.beginPath(); const o = (n) => { const u = (now - n.t) / life; return Math.sin(n.c / f + ph - now / 160) * lv(S.amp, n.q) * (0.55 + 0.9 * u) * Math.min(1, (H - n.c) / 110); }, w = n => Math.max(0, 1 - (now - n.t) / life) * (3.4 - k * 0.25) * Math.min(1, 0.4 + (H - n.c) / 60);
        g.lineCap = 'round'; ribbon(g, N, a, m, o, w); g.fill(); } },
    spark(g, T, now, fade) { const S = C.spark, N = T.N, m = N.length - 1, H = N[m].c; line(g, S.dark, 0.66 * fade, S.base + 7, N, 0, m); line(g, T.col || S.cool, 0.95 * fade, S.base, N, 0, m); if (fade < 1) return; const life = lv(S.life, T.q), a = since(N, now - life);
      const W = k => n => lv(S.width, n.q) / 2 * k * Math.pow(clamp(1 - (now - n.t) / (life * (0.4 + 0.6 * k)), 0, 1), 0.7) * (0.8 + 0.4 * hash((n.c / 9 | 0) + (now / 33 | 0))) * Math.min(1, (H - n.c + 9) / 26);
      fillStrip(g, S.deep, 0.75, N, a, m, n => W(1)(n) + 4); fillStrip(g, S.main, 1, N, a, m, W(1)); fillStrip(g, S.light, 1, N, a, m, W(0.5)); }
  };
  function ribbon(g, N, a, b, o, w) { let i = a; while (i < b) { let e = i + 1; while (e < b && !N[e].corner) e++; let m = 0; for (let k = i; k <= e; k++) { const n = N[k], q = k === i && N[k + 1] ? N[k + 1] : n, O = o(n), W = w(n); if (k === i) g.moveTo(n.x + q.nx * (O + W), n.y + q.ny * (O + W)); else g.lineTo(n.x + q.nx * (O + W), n.y + q.ny * (O + W)); RX[m] = n.x + q.nx * (O - W); RY[m++] = n.y + q.ny * (O - W); } while (m--) g.lineTo(RX[m], RY[m]); g.closePath(); i = e; } }

  /* ---- 모양을 알아본 순간 ---- */
  function know(T, now) {
    const s = T.s, K = C.know; let id = s.guess ? idOf(s.guess.id) : null; if (id === 'V' || id === 'ZIG') { let n = 0; for (const p of T.N) if (p.corner) n++; if (n < (id === 'V' ? 1 : 2)) id = null; }   // 원을 긋는 도중 잠깐 꺾임으로 보이는 것은 거른다
    if (id !== T.cand) { T.cand = id; T.candT = now; }
    if (now - T.candT >= K.hold && C.skill[id] && id !== T.id && !(id === 'LINE' && s.lenTotal < K.minLine)) { T.id = id; if (!T.seen[id]) { T.seen[id] = 1; T.know = { t0: now, col: C.skill[id] }; } }
    if (T.id) T.col = C.skill[T.id];   // 색은 섞지 않고 바꾼다(섞으면 주황빛이 끼어 공격 예고와 비슷해진다)
  }
  function drawKnow(g, T, now) { const P = T.know; if (!P) return; const k = (now - P.t0) / C.know.run; if (k >= 1.35) { T.know = null; return; } const N = T.N, H = N[N.length - 1].c, h = H * k, span = Math.max(90, H * 0.42), a = N.findIndex(n => n.c >= h - span); if (a < 0) return; let b = a; while (b < N.length - 1 && N[b].c < h) b++; fillStrip(g, P.col, 0.95, N, a, b, n => C.know.width * Math.sin(Math.PI * clamp((n.c - h + span) / span, 0, 1))); }

  /* ---- 손을 뗀 뒤 ---- */
  function geom(R) {   // 마무리에 쓸 점: 꼭짓점, 원의 중심
    const N = R.N, a = N[0], b = N[N.length - 1], d = hyp(b.x - a.x, b.y - a.y) || 1; let hi = 0, lo = 0, hn = a, ln = a, x = 0, y = 0; for (const n of N) { const s = ((n.x - a.x) * (b.y - a.y) - (n.y - a.y) * (b.x - a.x)) / d; if (s > hi) { hi = s; hn = n; } if (s < lo) { lo = s; ln = n; } x += n.x; y += n.y; }
    R.peak = hi > -lo ? hn : ln; R.pair = [hn, ln].sort((p, q) => p.c - q.c); R.cx = x / N.length; R.cy = y / N.length; R.cr = N.reduce((s, n) => s + hyp(n.x - R.cx, n.y - R.cy), 0) / N.length; const p = N[Math.max(0, N.length - 9)], l = hyp(b.x - p.x, b.y - p.y) || 1; R.ux = (b.x - p.x) / l; R.uy = (b.y - p.y) / l;
  }
  function release(s, id, state, gi, dir) {
    if (!cur || cur.s !== s) { if (!s || !s.samples.length) return; start(s, 0); touches.pop(); } const T = cur; cur = null; build(T); if (T.N.length < 3) return;
    const R = { T, N: T.N, id: idOf(id), st: state, gi: gi || 0, dir, t: 0, col: C.skill[idOf(id)] || C.dull }; geom(R); gone.push(R); const S = C[style], N = R.N;
    if (state === 'ok') { const n = Math.round(S.burst[R.gi]); for (let i = 0; i < n; i++) { const p = N[Math.min(N.length - 2, Math.floor((i + Math.random()) / n * N.length))], q = N[Math.min(N.length - 1, N.indexOf(p) + 1)], l = hyp(q.x - p.x, q.y - p.y) || 1; R.pend = R.pend || []; R.pend.push({ p, ux: (q.x - p.x) / l, uy: (q.y - p.y) / l }); } }
    else if (state === 'fail') { const L = N[N.length - 1].c, n = clamp(Math.round(L / 62), 4, 22); for (let i = 0; i < n; i++) { const p = N[Math.floor((i + 0.5) / n * (N.length - 1))]; spawn(style === 'petal' && i % 2 ? 'petal' : 'fall', p.x, p.y, (Math.random() - 0.5) * 90, -40 - Math.random() * 60, C.fail.life * (0.75 + Math.random() * 0.4), Math.min(46, L / n * 0.7), C.dull); const b = bits[bits.length - 1]; b.r = Math.atan2(-p.nx, p.ny) + Math.PI; b.h = style === 'ink' ? 11 : 7; if (b.kind === 'petal') b.size = 14; } }
  }
  const EDGE = { ink: () => C.ink.dark, blade: () => C.blade.dark, petal: () => C.petal.dark, spark: () => C.spark.dark }, BODY = { ink: () => null, blade: () => C.blade.main, petal: () => C.petal.main, spark: () => C.spark.main }, pale = h => css(rgb(h).map(v => mix(v, 255, 0.55)));   // 뗀 뒤의 색: 바깥과 몸통 = 시안 색, 속심 = 스킬 색. 몸통이 먼저 닫히고 스킬 색 선이 남는다
  function drawGone(g, dt, now) {
    for (let i = gone.length - 1; i >= 0; i--) { const R = gone[i], O = C.ok; R.t += dt; const N = R.N, m = N.length - 1, H = N[m].c, life = R.st === 'ok' ? O.life : R.st === 'fail' ? 130 : R.st === 'cool' ? C.cool.life : C.cancel; if (R.t >= life) { gone.splice(i, 1); continue; }
      if (R.st === 'cool') { drawCool(g, R); continue; }
      const rest = clamp(1 - R.t / (R.st === 'ok' ? 130 : life), 0, 0.999); if (rest > 0) { const c = R.T.col; if (R.st !== 'ok') R.T.col = C.dull; LIVE[style](g, R.T, now, rest * (R.st === 'ok' ? 1 : 0.8)); R.T.col = c; } if (R.st !== 'ok') continue;
      const sw = clamp(R.t / O.sweep, 0, 1), h = H * out(sw); if (R.pend) { R.pend = R.pend.filter(q => { if (q.p.c > h) return true; emit(style, q.p, q.ux, q.uy, 0.9 + R.gi * 0.25, R.col); return false; }); if (!R.pend.length) R.pend = null; }
      const k = clamp((R.t - O.sweep * 0.6) / (O.life - O.sweep * 0.6), 0, 1), shut = Math.pow(1 - k, 1.7), W0 = O.width[R.gi] / 2, P = [EDGE[style](), pale(R.col)], body = BODY[style](), seam = Math.pow(1 - k, 0.9); let b = 0; while (b < m && N[b].c < h) b++;
      const w = (f, z = shut) => n => W0 * f * z * Math.pow(Math.sin(Math.PI * clamp(n.c / H * 0.92 + 0.05, 0, 1)), 0.55) * Math.min(1, (h - n.c + 4) / 50 + (sw >= 1 ? 1 : 0)) * (style === 'ink' ? 0.72 + 0.5 * noise(n.c / 17 + 5) : 1);
      const back = style === 'blade' ? 0.45 : 1; fillStrip(g, P[0], 0.8, N, 0, b, n => w(1)(n) + 4 * shut, back); if (body) fillStrip(g, body, 1, N, 0, b, w(0.84), back); fillStrip(g, P[0], 0.7, N, 0, b, n => w(0.42, seam)(n) + 2.5 * seam, back); fillStrip(g, R.col, 1, N, 0, b, w(0.42, seam), back); fillStrip(g, P[1], 1, N, 0, b, w(0.15, seam), back);
      if (sw >= 1) { const o = O.split * (0.5 + R.gi * 0.2) * out(k) + W0 * shut, al = 1 - k; for (const s of [1, -1]) { line(g, P[0], 0.5 * al, 6, N, 0, m, () => s * o); line(g, R.col, al, 2.6, N, 0, m, () => s * o); } }   // 베인 자리가 양쪽으로 벌어짐
      flourish(g, R, (R.t - O.sweep) / C.flourish.life, P); }
  }
  function drawCool(g, R) {   // 모양은 맞았지만 아직 못 씀: 부서지지 않고 막혀서 되감긴다
    const O = C.cool, N = R.N, m = N.length - 1, H = N[m].c, k = clamp((R.t - O.hold) / (O.life - O.hold), 0, 1), h = H * (1 - k * k * (3 - 2 * k)), al = Math.min(1, (1 - k) * 2.2); let b = 0; while (b < m && N[b].c < h) b++; if (b < 2) return;
    const w = z => n => z / 2 * Math.min(1, 0.35 + n.c / 60) * (style === 'ink' ? 0.7 + 0.6 * noise(n.c / 17 + 5) : 1); fillStrip(g, C.dullDark, 0.8 * al, N, 0, b, n => w(O.width)(n) + 4); fillStrip(g, C.dull, 0.95 * al, N, 0, b, w(O.width)); fillStrip(g, R.col, al, N, 0, b, w(O.seam));
    const e = N[b], z = O.bar / 2 * (1 + 0.5 * out(clamp(R.t / O.hold, 0, 1))), x = e.nx * z, y = e.ny * z; g.lineCap = 'round'; for (const [c, q] of [[C.dullDark, 13], [C.dull, 7]]) { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = q; g.beginPath(); g.moveTo(e.x - x, e.y - y); g.lineTo(e.x + x, e.y + y); g.stroke(); }
  }
  function flourish(g, R, k, P) {   // 직선 = 끝을 지나 뻗는 창끝, 원 = 퍼지며 도는 고리, 꺾임 = 뾰족한 쪽으로 날아가는 날, 지그재그 = 꼭짓점이 차례로 번쩍
    if (k <= 0 || k >= 1) return; const F = C.flourish, q = R.gi, e = R.N[R.N.length - 1], a = Math.pow(1 - k, 1.2), two = (f) => { g.globalAlpha = 0.6 * a; g.fillStyle = g.strokeStyle = P[0]; f(5); g.globalAlpha = a; g.fillStyle = g.strokeStyle = R.col; f(0); };
    if (R.id === 'LINE') { const L = F.lance[q], o = L * 0.5 * out(k), x0 = e.x + R.ux * o, y0 = e.y + R.uy * o, l = L * (0.35 + 0.4 * out(k)), w = (4 + q * 1.5) * a; two(p => { g.beginPath(); g.moveTo(x0 + R.ux * l, y0 + R.uy * l); g.lineTo(x0 - R.uy * (w + p), y0 + R.ux * (w + p)); g.lineTo(e.x - R.ux * l * 0.9, e.y - R.uy * l * 0.9); g.lineTo(x0 + R.uy * (w + p), y0 - R.ux * (w + p)); g.fill(); }); }
    else if (R.id === 'CIRCLE') { const r = R.cr * (1 + F.ring * out(k)) + 14, t = k * 3.4 + 0.6; g.lineCap = 'round'; two(p => { g.lineWidth = (5 + q * 1.6) * a + 1 + p; g.beginPath(); for (const s of [0, TAU / 3, TAU * 2 / 3]) { g.moveTo(R.cx + Math.cos(t + s) * r, R.cy + Math.sin(t + s) * r); g.arc(R.cx, R.cy, r, t + s, t + s + 1.45 * (1 - k * 0.6)); } g.stroke(); }); }
    else if (R.id === 'V') { const p0 = R.peak, A = R.N[0], u = (n) => { const d = hyp(n.x - p0.x, n.y - p0.y) || 1; return [(n.x - p0.x) / d, (n.y - p0.y) / d]; }, ua = u(A), ub = u(e), dl = hyp(ua[0] + ub[0], ua[1] + ub[1]) || 1, d = R.dir != null ? [Math.cos(R.dir), Math.sin(R.dir)] : [-(ua[0] + ub[0]) / dl, -(ua[1] + ub[1]) / dl], l = 60 + q * 16; g.lineJoin = 'miter'; g.lineCap = 'butt';
      for (const j of [0, 1]) { const o = 26 + (70 + q * 14) * out(k) - j * 34, x = p0.x + d[0] * o, y = p0.y + d[1] * o, z = l * (1 - j * 0.25); two(p => { g.lineWidth = (8 + q * 2) * a * (1 - j * 0.35) + p; g.beginPath(); g.moveTo(x + ua[0] * z, y + ua[1] * z); g.lineTo(x, y); g.lineTo(x + ub[0] * z, y + ub[1] * z); g.stroke(); }); } g.lineJoin = 'round'; }
    else if (R.id === 'ZIG') [R.N[0], ...R.pair, e].forEach((n, j) => { const t = clamp((k - j * 0.13) / 0.6, 0, 1); if (t <= 0 || t >= 1) return; const r = F.star[q] * Math.sin(Math.PI * Math.sqrt(t)), th = 0.5 + t; two(p => { g.globalAlpha = p ? 0.6 : 1; g.beginPath(); for (let i = 0; i < 8; i++) { const z = (i % 2 ? r * 0.16 : r) + p, c = th + i * Math.PI / 4; g.lineTo(n.x + Math.cos(c) * z, n.y + Math.sin(c) * z); } g.closePath(); g.fill(); }); });
  }

  const api = {
    style, cfg: C, stats: () => ({ bits: bits.length, nodes: cur ? cur.N.length : 0 }), head: () => cur && cur.N[cur.N.length - 1],
    release, clear() { cur = null; gone.length = bits.length = touches.length = 0; },
    draw(g, s, now) {
      const dt = last ? clamp(now - last, 0, 50) : 16; last = now; if (!s && !cur && !gone.length && !bits.length && !touches.length) return;
      if (cur && cur.s !== s) { build(cur); if (cur.N.length > 2) gone.push({ T: cur, N: cur.N, st: 'cancel', t: 0 }); cur = null; }   // release 없이 사라진 획: 짧은 획, 조준 전환
      if (s && !cur && s.samples.length) start(s, now);
      g.save(); g.imageSmoothingEnabled = true; g.lineCap = 'round'; g.lineJoin = 'round'; if (cur) { build(cur); know(cur, now); } drawGone(g, dt, now); g.lineCap = 'round'; g.lineJoin = 'round';
      if (cur && cur.N.length > 2) { LIVE[style](g, cur, now, 1); drawKnow(g, cur, now); shed(cur, now); } drawBits(g, dt); drawTouch(g, dt); g.restore(); g.globalAlpha = 1;
    }
  };
  return api;
};
if (typeof module !== 'undefined') module.exports = { GestureTrail, TRAIL_CFG };
