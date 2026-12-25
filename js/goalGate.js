// 지붕길(76~99칸)의 골인 문(오너 확정 2026-12-24, art/goal_gate/README.md): 남색 기와 문에 네모등 두 개
// 새 그림 없이 유곽 문의 기와·들보·기둥에 수로 문의 네모등을 단다. 통째로 줄이면 좁은 길에서 문이 주인공보다 낮아져서, 가운데 기와 줄을 덜거나 더해 폭만 맞춘다
const GOAL_GATE = (() => {
  const A = 'b_gate_yukaku', B = 'b_gate_canal', W = 1059, H = 826, WB = 1045, X0 = 78.5, X1 = 978.5, PER = 29.35, FOOT = 812, K0 = 0.8, MADE = new Map();   // X0·X1 = 기둥 가운데, PER = 기와 한 줄
  const on = () => !!G.road && G.stage.zone === 'roof' && G.rule.v.boss !== 'big', ready = () => { const a = bgImg(A), b = bgImg(B); return a && b ? [a, b] : null; };   // 첫 그리기에서 부르면 준비 화면이 그림을 기다린다
  function make(half) {   // half: 가운데에서 기둥 가운데까지(화면 px). 폭마다 한 번만 만든다
    const key = Math.round(half), im = ready(); if (!im) return null; if (MADE.has(key)) return MADE.get(key); const [a, b] = im;
    const n = Math.round(((X1 - X0) / 2 - half / K0) * 2 / PER), cut = Math.round(n * PER / 2) * 2, w = W - cut, k = half / ((X1 - X0) / 2 - cut / 2), c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = H; const g = c.getContext('2d');
    const src = (img, sx, sy, sw, sh, dx, dy) => { const u = img.width / (img === b ? WB : W); g.drawImage(img, sx * u, sy * u, sw * u, sh * u, dx, dy, sw, sh); };
    const l = n > 0 ? 529 - cut / 2 : 529, m = W - l;   // l: 왼쪽 조각의 오른쪽 끝, m: 오른쪽 조각이 시작하는 자리(이음매가 비치지 않게 2px 겹친다)
    src(a, 0, 0, l, 306, 0, 0); for (let x = l; x < w - l; x += 147) src(a, 382, 0, Math.min(147, w - l - x) + 2, 306, x - 2, 0); src(a, m - 2, 0, l + 2, 306, w - l - 2, 0);   // 지붕과 들보
    src(a, 30, 306, 88, H - 306, 30, 306); src(a, 930, 306, 100, H - 306, 930 - cut, 306);   // 기둥
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(26,30,58,0.30)'; g.fillRect(0, 0, w, H); g.fillStyle = 'rgba(38,40,66,0.92)'; g.fillRect(0, 294, w, 10); g.globalCompositeOperation = 'source-over';   // 밤빛으로 조금 어둡게, 붉은 띠는 남색으로
    for (const x of [162, w - 167]) { const r = g.createRadialGradient(x, 372, 6, x, 372, 120); r.addColorStop(0, 'rgba(255,196,110,0.42)'); r.addColorStop(1, 'rgba(255,196,110,0)'); g.fillStyle = r; g.fillRect(x - 120, 252, 240, 240); src(b, 126, 298, 84, 132, x - 42, 300); }   // 네모등과 불빛
    const o = { c, k, cx: (X0 + X1 - cut) / 2 }; if (MADE.size > 5) MADE.clear(); MADE.set(key, o); return o;
  }
  function draw(o, al) {   // 그렸으면 true. 그림을 못 읽었으면 false(코드로 그린 문으로 대신한다)
    const m = make(Math.abs(o.r.x - o.l.x) / 2); if (!m) return false; ctx.save(); ctx.globalAlpha *= al;
    if (!o.over) for (const p of [o.l, o.r]) { ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(p.x + 10, p.y + 2, 58, 58 * VIEW.tilt * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.translate((o.l.x + o.r.x) / 2, (o.l.y + o.r.y) / 2); ctx.scale(m.k, m.k); ctx.drawImage(m.c, -m.cx, -FOOT); ctx.restore(); return true;
  }
  const warm = half => { if (ready() && !MADE.has(Math.round(half))) make(half); };   // 준비 화면 동안 미리 만든다(문이 처음 보일 때 끊기지 않게)
  return { on, ready, draw, warm, made: MADE };
})();
