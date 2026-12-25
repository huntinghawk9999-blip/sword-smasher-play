/* 해금과 튜토리얼 화면의 그림(UI 아트). art/ui_tutorial/tutorial-ui.js를 그대로 옮겼다(다시 해 보기 단추의 동작만 이음). 규칙은 docs/handoff/plans/unlock-tutorial.md, 글과 순서는 data/tutorial.js가 정한다.
   새 그림은 손가락(assets/ui/menu_paint/tut_hand.png) 하나이고 나머지는 이미 있는 부품과 코드로 그린다. 바꿀 값은 TUI에 모았다.
   t는 그 화면이 뜬 뒤의 초(실제 시간). 시범은 t로 되풀이한다. 색에 빨강과 주황은 쓰지 않는다(공격 예고의 색) */
const TUI = {
  dim: 'rgba(6,8,18,.72)', gold: '#ffd98a', name: '#ffe9a8', sub: '#e8cf9a', ink: '#0b1220',
  box: { x: 80, w: 920, h1: 150, h2: 220, f1: 62, f2: 42 }, skip: { w: 220, h: 84, gap: 16, pad: 20, all: 300, f: 38 },   // pad: 눌리는 곳을 그림보다 넓힘
  // 단계마다 글 상자의 위쪽 y(건너뛰기는 그 위 100). 메뉴는 단추와 글이 없는 자리로: 출격창은 풍경 창, 장비 상세는 위쪽 그림
  y: { line: 440, circle: 440, fork: 440, rich: 440, mid: 1640, grade: 440, parry: 440, arrow: 440, shield: 440, potion: 900, speed2: 720, auto: 422, gear: 1500, best: 1500, salvage: 1500, equip: 560, upgrade: 560, promote: 560, gacha: 980 },
  frame: { r: 34, w: 6 },
  hand: { h: 270, tip: [0.39, 0.03], small: 0.8 },   // tip: 그림에서 손끝의 자리(폭, 높이에 대한 비율)
  trail: { w: 34, line: '#17386b', main: '#7fd8ff', core: '#eefaff' }, arrow: { from: 80, to: 330, w: 34, head: 92 },
  loop: { line: 1.7, circle: 2.2, hold: 2.4, tap: 1.3 },
  mark: { r: 66, w: 34, bang: 118 }, dot: 26, lock: { tab: 30, btn: 34 }, card: { x: 90, w: 900, h: 190, result: 1490, battle: 300 }
};
const tuEase = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, tuFont = s => 'bold ' + s + 'px ' + FONT;
function tuPart(name, x, y, w, h) { if (PT.img[name]) withPaint(() => nine(name, x, y, w, h)); else { ctx.fillStyle = 'rgba(16,20,38,.95)'; ctx.strokeStyle = '#b98a45'; ctx.lineWidth = 4; roundRect(x, y, w, h, 20); ctx.fill(); ctx.stroke(); } }

// ---------- 음영과 밝힌 곳 ----------
function tutShade(holes, t) {   // holes: [x, y, 폭, 높이] 여러 개. 겹쳐도 된다
  ctx.save(); for (const [x, y, w, h] of holes) { const r = Math.min(TUI.frame.r, w / 2, h / 2); ctx.beginPath(); ctx.rect(0, 0, L.W, L.H); ctx.roundRect(x, y, w, h, r); ctx.clip('evenodd'); } ctx.fillStyle = TUI.dim; ctx.fillRect(0, 0, L.W, L.H); ctx.restore();
  for (const h of holes) tutFrame(h, t);
}
function tutFrame([x, y, w, h], t) {   // 금빛 테두리: 네모에 맞춰 늘어난다. 밝기만 천천히 오르내린다
  const r = Math.min(TUI.frame.r, w / 2, h / 2), k = 0.5 + 0.5 * Math.sin(t * 3.4), W = TUI.frame.w, st = (lw, c) => { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke(); };
  ctx.save(); st(W + 26, `rgba(255,217,138,${0.06 + 0.08 * k})`); st(W + 14, `rgba(255,217,138,${0.12 + 0.14 * k})`); st(W + 5, 'rgba(24,18,20,.9)');
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fff0bd'); g.addColorStop(0.5, '#dcae5c'); g.addColorStop(1, '#f3cf86'); st(W, g); if (Math.min(w, h) < 260) { ctx.restore(); return; }   // 단추처럼 작은 곳은 선만
  const c = Math.min(46, w * 0.24, h * 0.24); ctx.lineWidth = W + 5; ctx.strokeStyle = '#fff0bd'; ctx.lineCap = 'round';   // 네 귀퉁이만 굵게
  for (const [a, b, p, q] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { ctx.beginPath(); ctx.moveTo(a, b + q * (r + c * 0.35)); ctx.arcTo(a, b, a + p * (r + c), b, r); ctx.lineTo(a + p * (r + c * 0.35), b); ctx.stroke(); }
  ctx.restore();
}

// ---------- 글 상자와 건너뛰기 ----------
function tutBox(text, y, o) {   // o: { any 아무 데나 누르면 넘어감, all 모두 건너뛰기도 보임, t }. 눌리는 곳은 id 'tut:skip', 'tut:skipAll'
  o = o || {}; const B = TUI.box, two = !!text[1], h = two ? B.h2 : B.h1, S = TUI.skip, sy = y - S.h - S.gap;
  tuPart('panel_popup', B.x, y, B.w, h); uiText(text[0], 540, y + (two ? 100 : 97), B.f1, '#fff', 'center', true, B.w - 80); if (two) uiText(text[1], 540, y + 170, B.f2, TUI.sub, 'center', true, B.w - 80);
  const btn = (id, x, w, s) => { tuPart('btn_small_navy', x, sy, w, S.h); uiText(s, x + w / 2, sy + S.h / 2 + 14, S.f, '#dfe5f2', 'center', true, w - 40); hit(id, x - S.pad / 2, sy - S.pad, w + S.pad, S.h + S.pad + S.gap, null); };
  const x = B.x + B.w - S.w; btn('tut:skip', x, S.w, '건너뛰기'); if (o.all) btn('tut:skipAll', x - S.all - 24, S.all, '모두 건너뛰기');
  if (o.any) { ctx.save(); ctx.globalAlpha = 0.65 + 0.35 * Math.sin((o.t || 0) * 4); uiTextO('화면을 누르면 계속해요', 540, y + h + 62, 38, '#fff', 'center', 8, TUI.ink); ctx.restore(); }
  return h;
}

// ---------- 손가락과 긋는 자국 ----------
function tutHand(x, y, a, k, flip) {   // 손끝이 (x, y). a: 기울기(양수면 손이 왼쪽 아래로), k: 크기, flip: 좌우 뒤집기
  const im = PT.img.tut_hand, H = TUI.hand.h * (k || 1); ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  if (im) { const w = H * im.naturalWidth / im.naturalHeight; if (flip) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, -w * TUI.hand.tip[0], -H * TUI.hand.tip[1], w, H); }
  else { ctx.fillStyle = '#fff6e6'; ctx.strokeStyle = '#2a2733'; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-28 * (k || 1), 0, 56 * (k || 1), H * 0.7, 28 * (k || 1)); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function tuStrip(P, w0, w1) {   // 꼬리(w0)에서 끝(w1)으로 굵어지는 띠
  const n = P.length; if (n < 2) return; const A = [], C = []; for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2, nx = -(q[1] - p[1]) / d * w, ny = (q[0] - p[0]) / d * w; A.push([P[i][0] + nx, P[i][1] + ny]); C.push([P[i][0] - nx, P[i][1] - ny]); }
  const e = P[n - 1], b = P[n - 2], a = Math.atan2(e[1] - b[1], e[0] - b[0]); ctx.beginPath(); A.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.arc(e[0], e[1], w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true); for (let i = n - 1; i >= 0; i--) ctx.lineTo(C[i][0], C[i][1]); ctx.closePath(); ctx.fill();
}
function tuTrail(P, k) { const T = TUI.trail, w = T.w * (k || 1); if (P.length < 2) return; for (const [c, add, m] of [[T.line, 12, 1], [T.main, 0, 1], [T.core, 0, 0.42]]) { ctx.fillStyle = c; tuStrip(P, 4 + add, w * m + add); } }
const tuPath = (f, a, b) => { const P = []; if (b - a < 0.004) return P; for (let i = 0; i <= 72; i++) P.push(f(a + (b - a) * i / 72)); return P; };
function tutLine(a, t, o) {   // 직선 시범. a: 적이 있는 쪽(라디안). o: { x, y 가운데, len 반 길이, k 크기 }
  o = Object.assign({ x: 540, y: 1840, len: 205, k: 1 }, o); const c = Math.cos(a), n = Math.sin(a), f = u => [o.x + c * o.len * (2 * u - 1), o.y + n * o.len * (2 * u - 1)], q = t % TUI.loop.line, u = tuEase((q - 0.2) / 0.5), v = tuEase((q - 1.05) / 0.4);
  ctx.save(); ctx.globalAlpha *= clamp(q / 0.15, 0, 1) * clamp((TUI.loop.line - q) / 0.2, 0, 1); tuTrail(tuPath(f, v, u), o.k); const p = f(u), left = c < 0; tutHand(p[0], p[1], left ? 0.75 : -0.75, o.k, left); ctx.restore();
}
function tutNudge(a, t) { ctx.save(); ctx.globalAlpha = 0.8; tutLine(a, t, { len: 160, k: TUI.hand.small }); ctx.restore(); }   // 손을 멈춘 사람에게: 작고 흐리게
function tutCircle(t) { const R = 160, q = t % TUI.loop.circle, u = tuEase((q - 0.2) / 1), v = tuEase((q - 1.5) / 0.45), f = s => { const a = -5.7 + s * 6; return [540 + R * Math.cos(a), 1810 + R * Math.sin(a)]; };
  ctx.save(); ctx.globalAlpha = clamp(q / 0.15, 0, 1) * clamp((TUI.loop.circle - q) / 0.2, 0, 1); tuTrail(tuPath(f, v, u)); const p = f(u); tutHand(p[0], p[1], -0.4, 1, false); ctx.restore(); }
function tutHold(t) {   // 꾹 누른 채 왼쪽으로
  const q = t % TUI.loop.hold, hold = clamp((q - 0.2) / 0.55, 0, 1), u = tuEase((q - 0.85) / 0.6), X = 690, Y = 1790, x = X - 300 * u; ctx.save(); ctx.globalAlpha = clamp(q / 0.15, 0, 1) * clamp((TUI.loop.hold - q) / 0.2, 0, 1); ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const cx = X - 330 - i * 62, al = ctx.globalAlpha; ctx.globalAlpha = al * clamp((x - 82 - cx - 22) / 50, 0, 1); for (const [c, w] of [[TUI.trail.line, 26], [TUI.trail.main, 14]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx + 22, Y - 40); ctx.lineTo(cx - 18, Y); ctx.lineTo(cx + 22, Y + 40); ctx.stroke(); } ctx.globalAlpha = al; }
  tuTrail(tuPath(s => [X - 300 * s, Y], 0, u)); for (const [c, w] of [[TUI.trail.line, 22], [TUI.trail.main, 12]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, Y, 66, -Math.PI / 2, -Math.PI / 2 + hold * Math.PI * 2); ctx.stroke(); } tutHand(x, Y, -0.4, 1, false); ctx.restore();
}
function tutTapOn([x, y, w, h], t) { tutTap(x + w * (w < 200 ? 0.5 : 0.84), y + h * 0.9, t, 0.62); }   // 단추 누르기: 단추 아래쪽을 짚어 글자를 가리지 않는다
function tutTap(x, y, t, k) {   // 누르기: 손끝이 닿을 때 고리 두 개가 퍼진다. 화면 오른쪽이면 손을 왼쪽 아래로. k: 고리 크기
  const q = t % TUI.loop.tap, d = 1 - tuEase(q / 0.3) + tuEase((q - 0.75) / 0.35), r = clamp((q - 0.28) / 0.65, 0, 1), left = x > 800; k = k || 1; ctx.save();
  if (r > 0 && r < 1) for (const m of [1, 0.6]) for (const [c, w] of [[TUI.trail.line, 13], [TUI.trail.main, 7]]) { ctx.globalAlpha = 1 - r; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, (30 + 86 * r * m) * k, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1; tutHand(x + (left ? -1 : 1) * 16 * d, y + 34 * d, left ? 0.45 : -0.45, 1, left); ctx.restore();
}

// ---------- 싸움터에 그리는 것 ----------
function tutArrow(x, y, a, t, k) {   // 흑련에서 적이 있는 쪽으로. (x, y)는 몸 가운데, k: 크기
  const A = TUI.arrow, s = 14 * Math.sin(t * 4), w = A.w / 2, h = A.head / 2, P = [[A.from, -w * 0.35], [A.to - 84, -w], [A.to - 92, -h], [A.to, 0], [A.to - 92, h], [A.to - 84, w], [A.from, w * 0.35]]; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k || 1, k || 1); ctx.translate(s, 0); ctx.lineJoin = 'round'; ctx.beginPath(); P.forEach(([p, q], i) => ctx[i ? 'lineTo' : 'moveTo'](p, q)); ctx.closePath();
  ctx.strokeStyle = TUI.trail.line; ctx.lineWidth = 16; ctx.stroke(); const g = ctx.createLinearGradient(A.from, 0, A.to, 0); g.addColorStop(0, '#4fb2ea'); g.addColorStop(1, '#c9f0ff'); ctx.fillStyle = g; ctx.fill(); ctx.restore();
}
function tutRange(x, y, r, t, bottom) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, L.W, bottom); ctx.clip(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.setLineDash([30, 20]); ctx.lineDashOffset = -t * 40; ctx.lineCap = 'round'; ctx.strokeStyle = TUI.trail.line; ctx.lineWidth = 14; ctx.stroke(); ctx.strokeStyle = TUI.trail.main; ctx.lineWidth = 7; ctx.stroke(); ctx.restore(); }   // 올려베기가 닿는 거리. bottom 아래(긋는 곳)로는 그리지 않는다: 원 시범과 겹치지 않게
function tutMark(e, a, t) {   // 받아칠 때의 흰 표시를 크게: 적 앞의 초승달과 머리 위 느낌표. a: 적이 치는 쪽
  const M = TUI.mark, R = e.r + M.r, pop = 1 + 0.35 * Math.max(0, 1 - t / 0.18), s = 1.02; ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.arc(e.x, e.y, R + M.w / 2, a - s, a + s); const k = R * 0.94, d = R * 0.06 + 4; ctx.arc(e.x - Math.cos(a) * d, e.y - Math.sin(a) * d, k, a + s * 0.97, a - s * 0.97, true); ctx.closePath();
  ctx.strokeStyle = TUI.trail.line; ctx.lineWidth = 14; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill();
  const h = M.bang * pop, y = enemyTop(e, 0) + 2, w = h * 0.15; ctx.translate(e.x, y); ctx.beginPath(); ctx.moveTo(-w, -h); ctx.quadraticCurveTo(0, -h - w * 0.9, w, -h); ctx.lineTo(w * 0.5, -h * 0.34); ctx.quadraticCurveTo(0, -h * 0.28, -w * 0.5, -h * 0.34); ctx.closePath(); ctx.moveTo(w * 0.85, -w * 0.85); ctx.arc(0, -w * 0.85, w * 0.85, 0, 7); ctx.stroke(); ctx.fill(); ctx.restore();
}

// ---------- 열림 표시 ----------
const TUT_ICON = { gear: 'tab_gear', upgrade: 'icon_hammer', gacha: 'tab_gacha', promote: 'cur_seal', salvage: 'cur_steel' }, TUT_BTN = { auto: ['btn_teal', 'AUTO'], speed2: ['btn_teal', '2배속'], save: ['btn_small_navy', '절전'] };   // 단추로만 나오는 기능은 그 단추 모양을 보여 준다
function tutCard(k, name, y, t) {   // "새로 열렸어요" 한 줄. 결과창 안은 TUI.card.result, 싸우는 중은 TUI.card.battle
  const C = TUI.card, s = tuEase(t / 0.25), B = TUT_BTN[k]; ctx.save(); ctx.globalAlpha = s; ctx.translate(0, (1 - s) * 40); tuPart('panel_popup', C.x, y, C.w, C.h); tutFrame([C.x + 3, y + 3, C.w - 6, C.h - 6], t);
  if (B) { tuPart(B[0], C.x + 40, y + 42, 150, 106); uiText(B[1], C.x + 115, y + 108, 36, '#fff', 'center', true, 120); } else maPic(PT.img[TUT_ICON[k]], C.x + 115, y + 32, 126, 150);
  uiText('새로 열렸어요', C.x + 230, y + 76, 38, TUI.gold, 'left', true); uiText(name, C.x + 230, y + 146, 60, '#fff', 'left', true, 620); ctx.restore();
}
function tutLockTab(x, y, icon, n) {   // 아래 탭 한 칸을 잠긴 모습으로(탭 하나를 통째로 그린다)
  withPaint(() => { nine('tabcell_normal', x, y, 216, 160); ctx.fillStyle = 'rgba(8,10,20,.6)'; roundRect(x + 8, y + 8, 200, 144, 12); ctx.fill(); ctx.globalAlpha = 0.28; maPic(mimg(icon), x + 108, y + 22, 84); ctx.globalAlpha = 1; maPic(mimg('icon_lock'), x + 108, y + 26, 78); uiText(n + '칸에서 열림', x + 108, y + 140, TUI.lock.tab, TUI.name, 'center', true, 188); });
}
function tutLockBtn(x, y, w, h, name, n) {   // 장비 창의 단추와 출격창의 AUTO: 잠긴 단추를 통째로 그린다
  tuPart('btn_disabled', x, y, w, h); const f = Math.min(42, h * 0.29), m = y + h / 2; ctx.font = tuFont(f); const tw = ctx.measureText(name).width, x0 = x + w / 2 - (tw + f * 1.25) / 2; withPaint(() => maPic(mimg('icon_lock'), x0 + f * 0.5, m - f * 1.12, f * 1.15)); uiText(name, x0 + f * 1.25, m - f * 0.12, f, '#d3d8e4', 'left', true); uiText(n + '칸에서 열림', x + w / 2, m + f * 1.02, TUI.lock.btn, TUI.name, 'center', true, w - 44);
}
function tutDot(x, y, t) {   // 막 열린 탭과 단추의 오른쪽 위. (x, y)는 점의 가운데
  const r = TUI.dot / 2, k = 0.5 + 0.5 * Math.sin(t * 3.4); ctx.save(); ctx.fillStyle = `rgba(255,217,138,${0.18 + 0.22 * k})`; ctx.beginPath(); ctx.arc(x, y, r + 8, 0, 7); ctx.fill(); const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffd45e'); g.addColorStop(1, '#c98f2c'); ctx.fillStyle = g; ctx.strokeStyle = '#1a1c30'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.fill(); ctx.restore();
}

// ---------- 1칸에서 시간이 끝났을 때 ----------
function tutLate(M, kills, need, t, foe, again) {   // M: data/tutorial.js의 late. foe: 적 하나를 (x, y)에 그리는 함수(불붙음 burn과 체력 막대는 끄고 그린다). 결과창의 어둠, 판, 현판까지 그린 뒤 부른다
  uiText('적 ' + kills + ' / ' + need, 540, 690, 64, TUI.gold, 'center', true); tuPart('panel_popup', 110, 740, 860, 860); uiText(M.text[0], 540, 852, 62, '#fff', 'center', true, 780); uiText(M.text[1], 540, 924, 44, TUI.sub, 'center', true, 780);
  const X = 165, Y = 965, W = 750, H = 585; ctx.save(); ctx.beginPath(); ctx.roundRect(X, Y, W, H, 20); ctx.clip(); ctx.fillStyle = '#5b5046'; ctx.fillRect(X, Y, W, H); ctx.strokeStyle = 'rgba(38,30,28,.4)'; ctx.lineWidth = 3; ctx.beginPath(); for (let j = 0; j * 58 < H; j++) { ctx.moveTo(X, Y + j * 58); ctx.lineTo(X + W, Y + j * 58); for (let i = 0; i < 7; i++) { const a = X + i * 128 + (j % 2 ? 64 : 0); ctx.moveTo(a, Y + j * 58); ctx.lineTo(a, Y + j * 58 + 58); } } ctx.stroke();
  const g = ctx.createRadialGradient(540, Y + H / 2, 120, 540, Y + H / 2, 480); g.addColorStop(0, 'rgba(10,8,14,0)'); g.addColorStop(1, 'rgba(10,8,14,.55)'); ctx.fillStyle = g; ctx.fillRect(X, Y, W, H); for (const [x, y] of M.foes) foe(x, y);
  const a = Math.atan2(-190, -112); tutArrow(596, 1405, a, t, 0.6); tutLine(a, t, { x: 762, y: 1440, len: 100, k: 0.8 }); ctx.restore(); ctx.save(); ctx.strokeStyle = '#b98a45'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(X, Y, W, H, 20); ctx.stroke(); ctx.restore();
  ptBtn('tut:again', 110, 1650, 860, 190, '', 'cy', again); uiText(M.again, 540, 1768, 68, '#fff', 'center', true); ptBtn('lobby', 330, 1880, 420, 130, '대기실로', 'sub', () => goScreen('lobby'));
}
