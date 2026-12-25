// 지붕길 다리 밑 낭떠러지: 처마와 벽(오너 확정 시안 가, art/roof_pit/README.md)
// 바닥 지붕의 240칸 네모를 다리 구간만큼 통째로 비운 모양. 옆으로는 같은 무늬가 되풀이되므로 네 칸 폭의 그림 한 장만 그려 두고 이어 붙인다
window.ROOF_PIT = (() => {
  const T = 240, GAP = 10, RT = Math.SQRT1_2, H = 250, REP = 4, WD = REP * T * Math.SQRT2, PAD = 4, KEEP = 3, IMG = new Map();
  const poly = (c, a) => { c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); };
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), dn = (p, h) => ({ x: p.x, y: p.y + h }), mod = (a, n) => ((a % n) + n) % n;
  const at = (x, y) => ({ x: (x - y) * RT, y: (x + y) * RT * VIEW.tilt });   // 격자 원점에서 잰 화면 자리
  const quad = (i, j) => [at(i * T - GAP, j * T - GAP), at((i + 1) * T + GAP, j * T - GAP), at((i + 1) * T + GAP, (j + 1) * T + GAP), at(i * T - GAP, (j + 1) * T + GAP)];   // 위, 오른쪽, 아래, 왼쪽
  function rows(fx, fy, len) {   // 비울 네모의 줄(i + j): 다리의 처음에서 80, 끝에서 60 안쪽에 가운데가 드는 줄
    const o = []; for (let r = -20; r <= 20; r++) { const t = (fx + fy - (r + 1) * T) * RT + len / 2; if (t >= 80 && t <= len - 60) o.push(r); } return o;
  }
  function make(R, S) {   // 그림 한 장: 가로 WD(앞뒤로 PAD만큼 더), 세로는 비운 줄 전체
    const y0 = at(R[0] * T, 0).y - 12, y1 = at((R[R.length - 1] + 2) * T, 0).y + 12, cv = document.createElement('canvas'); cv.width = Math.ceil((WD + PAD * 2) * S); cv.height = Math.ceil((y1 - y0) * S);
    const c = cv.getContext('2d'), Q = [], out = new Set(R); c.scale(S, S); c.translate(PAD, -y0);
    for (const r of R) for (let k = -3; k <= REP * 2 + 3; k++) if (mod(k - r, 2) === 0) { const i = (r + k) / 2, j = (r - k) / 2; Q.push({ r, k, q: quad(i, j) }); }
    c.beginPath(); for (const { q } of Q) { q.forEach((p, n) => n ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); } c.clip();
    let g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#10131f'); g.addColorStop(1, '#090b14'); c.fillStyle = g; c.fillRect(-PAD, y0, WD + PAD * 2, y1 - y0);
    const E = []; if (!out.has(R[0] - 1)) for (const { r, k, q } of Q) if (r === R[0]) E.push([q[0], q[1], 0, k], [q[3], q[0], 1, k]);   // 건너편 지붕의 벽과 처마: 맨 윗줄의 위쪽 두 변
    for (const [p, q, s, k] of E) {
      const y = Math.min(p.y, q.y); poly(c, [p, q, dn(q, H), dn(p, H)]); let l = c.createLinearGradient(0, y, 0, y + H + 60); l.addColorStop(0, s ? '#4a465a' : '#383546'); l.addColorStop(.35, s ? '#363446' : '#2a2938'); l.addColorStop(1, 'rgba(12,14,24,0)'); c.fillStyle = l; c.fill();
      c.save(); poly(c, [p, q, dn(q, H), dn(p, H)]); c.clip();
      c.lineWidth = 7; for (let n = 0; n <= 4; n++) { const u = lerp(p, q, n / 4), w = c.createLinearGradient(0, u.y, 0, u.y + H * .8); w.addColorStop(0, 'rgba(20,16,22,0.85)'); w.addColorStop(1, 'rgba(20,16,22,0)'); c.strokeStyle = w; c.beginPath(); c.moveTo(u.x, u.y); c.lineTo(u.x, u.y + H * .8); c.stroke(); }   // 기둥
      c.strokeStyle = 'rgba(20,16,22,0.6)'; c.lineWidth = 6; c.beginPath(); c.moveTo(p.x, p.y + 88); c.lineTo(q.x, q.y + 88); c.stroke();
      const n = Math.floor(hash(mod(k, REP * 2) * 3 + s * 11 + 5) * 4);   // 창의 자리는 네모의 번호로 정한다: 걸어도 바뀌지 않는다
      if (n < 3) { const u = lerp(p, q, (n + .22) / 4), v = lerp(p, q, (n + .78) / 4); poly(c, [dn(u, 42), dn(v, 42), dn(v, 78), dn(u, 78)]); c.fillStyle = 'rgba(226,172,102,0.34)'; c.fill(); c.strokeStyle = 'rgba(24,18,22,0.8)'; c.lineWidth = 2.5; c.stroke(); for (let m = 1; m < 4; m++) { const z = lerp(u, v, m / 4); c.beginPath(); c.moveTo(z.x, z.y + 42); c.lineTo(z.x, z.y + 78); c.stroke(); } }
      c.restore();
      poly(c, [dn(p, 20), dn(q, 20), dn(q, 40), dn(p, 40)]); c.fillStyle = 'rgba(6,7,14,0.5)'; c.fill();   // 처마 밑 그늘
      poly(c, [p, q, dn(q, 20), dn(p, 20)]); c.fillStyle = '#262a3a'; c.fill(); c.fillStyle = '#6a7188'; for (let m = 0; m < 10; m++) { const u = lerp(p, q, (m + .5) / 10); c.beginPath(); c.ellipse(u.x, u.y + 11, 6, 7, 0, 0, Math.PI * 2); c.fill(); }   // 처마와 막새
      c.strokeStyle = '#6b7186'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
    }
    c.strokeStyle = '#4d5368'; c.lineWidth = 8; for (const { r, q } of Q) if (r === R[R.length - 1]) { c.beginPath(); c.moveTo(q[3].x, q[3].y); c.lineTo(q[2].x, q[2].y); c.lineTo(q[1].x, q[1].y); c.stroke(); }   // 이쪽 지붕의 가장자리(용마루)
    return { cv, y0, h: y1 - y0 };
  }
  function draw(ctx, a, b, Z) {   // 다리 [a, b]의 낭떠러지. 길보다 먼저 그린다
    const m = pathAt((a + b) / 2), i0 = Math.floor(m.x / T), j0 = Math.floor(m.y / T), R = rows(m.x - i0 * T, m.y - j0 * T, b - a); if (!R.length) return;
    const O = toScreen(i0 * T, j0 * T, G.cam), S = Math.min(1, Math.max(0.5, Math.ceil(ctx.getTransform().a * 10 - 0.001) / 10)), key = R.join() + '|' + S.toFixed(1), top = O.y + at(R[0] * T, 0).y - 12, bot = O.y + at((R[R.length - 1] + 2) * T, 0).y + 12; if (bot < -40 || top > L.battleBottom + 40) return;
    let I = IMG.get(key); if (!I) { I = make(R, S); if (IMG.size >= KEEP) IMG.delete(IMG.keys().next().value); IMG.set(key, I); }
    const w = I.cv.width / S, h = I.cv.height / S, x0 = O.x + (Math.floor((-40 - O.x) / WD)) * WD; for (let x = x0; x < L.W + 40; x += WD) ctx.drawImage(I.cv, x - PAD, O.y + I.y0, w, h);
    if (bot > L.padTop) {   // 입력 영역은 바닥처럼 대비를 낮춘다
      ctx.save(); ctx.beginPath(); const k0 = Math.floor((-40 - O.x) / (T * RT)) - 2, k1 = Math.ceil((L.W + 40 - O.x) / (T * RT)) + 2; for (const r of R) for (let k = k0; k <= k1; k++) if (mod(k - r, 2) === 0) { quad((r + k) / 2, (r - k) / 2).forEach((p, n) => n ? ctx.lineTo(O.x + p.x, O.y + p.y) : ctx.moveTo(O.x + p.x, O.y + p.y)); ctx.closePath(); }
      ctx.clip(); ctx.fillStyle = Z.grass; ctx.globalAlpha = 0.3; ctx.fillRect(-40, L.padTop, L.W + 80, L.battleBottom - L.padTop + 40); ctx.restore();
    }
  }
  return { draw, on: (Z, M) => !!(Z.low && Z.low.fill === 'roofSlope' && !M.tile && VIEW.yaw > 0.78 && VIEW.yaw < 0.79), size: () => [...IMG.values()].map(i => [i.cv.width, i.cv.height]) };
})();
