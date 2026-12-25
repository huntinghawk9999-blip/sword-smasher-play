/* 100칸 큰 보스 백련: 물안개에서 솟는 거인의 등장과 그림, 배운 것 네 가지의 시험. 값과 글은 data/giant.js, 규격은 docs/handoff/plans/baekryeon-100.md
   시험 주소 ?giant=1은 이 PC에서만 듣는다. 공개 주소(github.io, 테스터 배포판)에서는 듣지 않고, 거기서 켜려면 data/giant.js의 on을 바꿔야 한다
   꺼져 있으면(on: false) 아무것도 하지 않는다. 켜져 있을 때만 install()이 게임 함수를 감싼다. 감싼 함수는 그 칸의 싸움이 아니면 원래 함수를 그대로 부른다
   B.st: intro 솟는 중 → fight 싸움 → fall 쓰러짐. B.t는 100번째 적을 잡은 순간부터의 초 */
window.GIANT = (() => {
  const D = window.GAME_GIANT, A = D.art, T = D.trial, test = new URLSearchParams(location.search).get('giant') === '1' && !/\.github\.io\.?$/.test(location.hostname), on = (D.on || test) && typeof GIANT_PARTS !== 'undefined';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, mixA = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), io = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); }, out = k => 1 - Math.pow(1 - cl(k, 0, 1), 3), inn = k => Math.pow(cl(k, 0, 1), 3);
  const B = { on: false, g: null, st: '', t: 0, T: null, e: null, tap: null, rush: 0, P: null };
  const mine = () => !!(B.P && G && G.rule && G.rule.v.boss === 'big' && D.stages.includes(G.stage.id)), live = () => B.on && B.g === G, boss = () => live() && B.st === 'fight' ? B.e : null;
  const again = () => !!SAVE.cleared[G.stage.id] || G.autoSkill;   // 이미 깬 칸과 AUTO: 짧은 등장, 시범과 체력 멈춤 없음
  const end = () => { const q = pathAt(PATH.len), s = toScreen(q.x, q.y, G.cam); return [s.x - G.pl.x, s.y - G.pl.y]; };   // 길 끝이 주인공 자리에서 벗어난 만큼
  const leafAng = () => { const [x, y] = A.leafFrom; return Math.atan2(G.pl.y - 60 - y, G.pl.x - x); };

  // ---------- 시험 ----------
  const trial = () => G.trial || (G.trial = { at: {}, miss: { line: 0, circle: 0, parry: 0, fast: 0 }, shown: 0, low: null });
  const seen = () => !T.showAll || again() || trial().shown >= T.order.length;   // 세 공격을 한 번씩 보았는가
  function pass(k) {   // 꽃 한 송이. 처음 필 때만 체력을 깎는다
    const e = boss(), s = trial(); if (!e || s.at[k] != null) return; s.at[k] = B.t; if (k !== 'fast') e.hp = Math.max(seen() ? 1 : Math.min(e.hp, e.maxHp * T.finish.at + 1), e.hp - e.maxHp * T.bloom);
  }
  const hover = () => { const [ox, oy] = end(), [x, y] = A.leafFrom, a = leafAng(); return [70, -10, -90].map(d => ({ x: x + ox + Math.cos(a) * d, y: y + oy + Math.sin(a) * d, r: 30 })); };   // 손바닥 앞에 뜬 꽃잎의 자리
  function ask() {   // 지금 시범을 보여 줄 기술. 한 번 놓친 것만, 처음 깨는 판에서만
    const e = boss(); if (!e || again()) return ''; const s = trial(); if (seen() && e.hp <= e.maxHp * T.finish.at) { s.low = s.low ?? B.t; return B.t - s.low > T.finish.wait ? 'fast' : ''; }
    const k = T.ask[e.pat]; return (e.atk.st === 'windup' || G.proj.some(a => a.from === e && !a.reflected)) && s.at[k] == null && s.miss[k] > 0 ? k : '';
  }
  const hint = () => { const s = G.trial, k = s && Object.keys(T.flowers).find(k => s.at[k] == null); return k ? T.hints[k] : ''; };   // 졌을 때 한 줄: 아직 안 핀 꽃 가운데 맨 앞의 것

  // ---------- 흐름 ----------
  function start() {   // 달려가기가 시작될 때(ROAD.goal 다음)
    const g = G.rule.goal; if (!g || !g.big || !mine()) return; Object.assign(B, { on: true, g: G, st: 'intro', t: 0, T: D.time[again() ? 'short' : 'full'], e: null, tap: null, rush: 0, hit: 0, fell: 0, slap: false, leaf: 0, trail: 0 }); g.to = PATH.len; g.T = B.T.run;
  }
  function fight() {
    const U = G.rule, b = RULES.boss(G.stage); U.hold = false; B.st = 'fight'; B.tap = null; spawnEnemy(b.type === 'shield' || b.type === 'archer' ? 'grunt' : b.type, 0, null, 0, 0, { x: G.pl.x + D.hit.dx, y: G.pl.y + D.hit.dy, kind: 'boss', name: D.name, free: true, boss: { order: { p1: T.order, p2: T.order } } });
    const e = B.e = G.enemies[G.enemies.length - 1]; Object.assign(e, { r: D.hit.r, speed: 0, kbMul: 0, giant: true, born: null, patI: null }); e.dmgMul *= D.dmg; bossNext(e);
  }
  function slap() { B.slap = true; addShake(CONFIG.shake.multi * 1.4); for (let i = 0; i < 22; i++) addPart(A.rest.wrL[0] + rand(-55, 85), 1420, rand(-420, 420), rand(-900, -200), i % 3 ? '#4a4f68' : '#8a90ab', rand(8, 20), 0.7, 1900); }   // 큰 손이 지붕 끝을 짚는다
  function tick(dt) {
    if (B.on && !live()) { B.on = false; B.e = null; } if (!B.on || app !== 'play' && app !== 'clear') return;
    if (B.st === 'intro') { const more = B.rush ? dt * B.rush : 0; if (more && G.rule.goal) G.rule.goal.t += more; dt += more; }
    const t0 = B.t; B.t += dt;
    if (B.st === 'intro') { if (G.banner && B.t >= B.T.rise[0]) G.banner = null; if (!B.slap && B.t >= B.T.hand) slap(); else if (!B.slap && Math.floor(B.t * 8) !== Math.floor(t0 * 8)) addShake(5); if (B.t >= B.T.fight && G.rule.bossOut) fight(); }
    if (B.st === 'fall') B.fell += dt; const e = B.e; if (e && !e.dead) { if (e.flash > 0) B.hit = 0.12; const [ox, oy] = end(); e.x = G.pl.x + ox + D.hit.dx; e.y = G.pl.y + oy + D.hit.dy; } B.hit = Math.max(0, B.hit - dt);
  }
  // 건너뛰기: 처음 등장에서 skip.from이 지난 뒤 새로 댄 손가락의 톡만. 긋거나 누르고 있으면, 위쪽과 아래의 단추를 누르면 아니다
  const skippable = () => live() && B.st === 'intro' && app === 'play' && !PS.on && B.T === D.time.full && !B.rush && B.t >= D.skip.from;
  function down(ev) { if (!skippable()) return; const p = toLogical(ev.clientX, ev.clientY); if (p.y < L.hudH || slotAt(p) >= 0 || [HUD_BTN.speed.hit, HUD_BTN.save.hit, GP.slots.potionBtn].some(r => r && inRect(p, r))) return; B.tap = { id: ev.pointerId, x: p.x, y: p.y, t: performance.now() }; }
  function up(ev) { const q = B.tap, C = GD.input.tap; if (!q || q.id !== ev.pointerId) return; B.tap = null; const p = toLogical(ev.clientX, ev.clientY); if (skippable() && performance.now() - q.t <= C.maxMs && Math.hypot(p.x - q.x, p.y - q.y) <= C.maxMove) B.rush = Math.max(0, (B.T.fight - B.t) / D.skip.rush - 1); }

  // ---------- 자세 ----------
  function pose() {
    const R = A.rest, t = B.t, C = B.T, q = JSON.parse(JSON.stringify(R)), dy = B.st === 'intro' ? (1 - out((t - C.rise[0]) / (C.rise[1] - C.rise[0]))) * A.sink : 0, br = Math.sin(t * 1.9) * 6, e = B.e; q.front = true; q.over = false; q.rise = 1 - dy / A.sink;   // over: 칼이 지붕 위로 넘어옴
    if (B.st === 'intro') { const k = cl((t - (C.hand - 0.22)) / 0.22, 0, 1), u = (t - C.rise[1]) / (C.fight - C.rise[1]); q.wrL[1] = mix(1000, R.wrL[1], inn(k)); q.wrL[0] = mix(180, R.wrL[0], inn(k)); q.front = k > 0; q.gl[2] = mix(26, R.gl[2], io(u)); q.gl[1] = mix(R.gl[1] - 90, R.gl[1], inn(u)); }
    if (B.st === 'fight' && e) {
      const k = e.atk, EA = enemyAtk(e), w = k.st === 'windup' ? k.t / EA.windup : 0, rc = k.st === 'recover' ? k.t / EA.recover : 1, [far, tip] = A.sweep; B.leaf = 0;
      if (e.stun > 0) { q.head[2] -= 9; q.head[1] += 14; q.gl[0] += 60; q.gl[2] += 26; }
      else if (e.pat === 'slash') { if (k.st === 'windup') { const u = io(w * 1.6); q.gl = mixA(R.gl, far, u); q.head[2] = 4 * u; q.head[0] += 14 * u; } if (k.st === 'active') { const u = out(k.t / EA.active * 1.1); q.gl = mixA(far, tip, u); q.over = true; B.trail = u; } if (k.st === 'recover') { const u = io((rc - 0.25) / 0.75); q.gl = mixA(tip, R.gl, u); q.over = u < 0.5; } }
      else if (e.pat === 'slam') { const S = A.slam; if (k.st === 'windup') { const u = io(k.t / 0.55), f = inn((k.t - (EA.windup - 0.16)) / 0.16); q.wrL = mixA(mixA(R.wrL, S.up, u), S.hit, f); q.shL[0] += 70 * f; q.shL[1] += 60 * f; q.padL[0] += 70 * f; q.padL[1] += 50 * f; q.head[2] = -5 * u + 6 * f; q.torso[2] = 2 * f; if (u >= 1 && f <= 0) q.wrL[0] += Math.sin(t * 50) * 4; } if (k.st === 'recover') q.wrL = mixA(k.broke ? S.broke : S.hit, R.wrL, io((rc - 0.3) / 0.7)); }
      else if (e.pat === 'volley') { q.wrL = mixA(R.wrL, A.palm, k.st === 'windup' ? io(w * 2) : k.st === 'recover' ? 1 - io((rc - 0.2) / 0.8) : 0); B.leaf = w; }
    }
    if (B.st === 'fall') { const u = cl(B.fell / D.fall, 0, 1); q.gl[2] += 14 * io(u * 2); q.gl[1] += 60 * io(u * 2); q.head[2] = -4 * io(u * 3); q.head[1] += 10 * io(u * 3); }
    if (B.hit > 0) { q.head[0] += 6; q.torso[0] += 3; }
    for (const k of ['head', 'torso', 'padL', 'padR', 'gl', 'shR', 'shL']) q[k][1] += dy; q.padL[1] += br * 0.8; q.padR[1] += br * 0.8; q.head[1] += br * 1.3; q.torso[1] += br * 0.5; q.gl[1] += br * 0.4; return q;
  }

  // ---------- 그리기 ----------
  function put(n, x, y, a, flip) { const c = B.P[n]; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (a) ctx.rotate(a * Math.PI / 180); ctx.scale(flip ? -A.S : A.S, A.S); ctx.drawImage(c, -c.px, -c.py); ctx.restore(); }
  function sleeve(sx, sy, wx, wy, flip) { const L0 = 440, c = B.P.arm; ctx.save(); ctx.translate(Math.round(wx), Math.round(wy)); ctx.rotate(Math.atan2(wy - sy, wx - sx) - Math.PI / 2); ctx.scale(flip ? -A.S : A.S, A.S * cl(Math.hypot(wx - sx, wy - sy) / L0, 0.55, 1.35)); ctx.drawImage(c, -c.px, -c.py - L0 / A.S); ctx.restore(); }   // 손목에 맞춰 그리고 위쪽 끝은 어깨 밑에 숨긴다
  const along = (g, up) => { const a = g[2] * Math.PI / 180; return [g[0] + Math.sin(a) * up, g[1] - Math.cos(a) * up]; };   // 자루를 따라 주먹에서 up만큼 위
  function sword(g) { put('bladeTip', ...along(g, A.blade[1]), g[2]); put('blade', ...along(g, A.blade[0]), g[2]); put('fist', ...g); }
  function leaf(k) { ctx.fillStyle = '#f3b3cf'; ctx.strokeStyle = '#4a2438'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(46 * k, 0); ctx.quadraticCurveTo(0, -30 * k, -40 * k, 0); ctx.quadraticCurveTo(0, 30 * k, 46 * k, 0); ctx.fill(); ctx.stroke(); }
  function clipRoof(low) {   // 지붕 끝(타원)과 그 아래를 오려 내서 몸이 지붕 뒤에 있는 것처럼 보인다
    const w = roadW(PATH.len) / 2 + 12, X = G.pl.x, Y = G.pl.y; if (!low) { ctx.beginPath(); ctx.rect(-1000, -80, 3080, 1520); ctx.clip(); } ctx.beginPath(); ctx.rect(-1000, -80, 3080, 2800); ctx.moveTo(X - w, 2600); ctx.lineTo(X - w, Y); ctx.ellipse(X, Y, w, w * VIEW.tilt, 0, Math.PI, Math.PI * 2); ctx.lineTo(X + w, 2600); ctx.closePath(); ctx.clip('evenodd');
  }
  function fog(n = 0) { const F = B.fog = B.fog || []; if (F[n]) return F[n]; const c = document.createElement('canvas'); c.width = 8; c.height = 400; const x = c.getContext('2d'), l = x.createLinearGradient(0, 0, 0, 400); for (const [k, v] of n ? [[0, 0], [0.4, 0.8], [0.56, 1], [0.66, 0.9], [1, 0]] : [[0, 0], [0.66, 0.6], [1, 0]]) l.addColorStop(k, `rgba(196,188,222,${v})`); x.fillStyle = l; x.fillRect(0, 0, 8, 400); return F[n] = c; }
  function draw() {   // 길과 원경을 다 그린 뒤, 소품과 적과 주인공보다 먼저. 그래서 백련이 주인공이나 예고를 가리지 않는다
    const [ox, oy] = end(), q = pose(), C = B.T, intro = B.st === 'intro', up = !intro || B.t > C.rise[0], dim = intro ? 0.5 * io(B.t / 0.5) * (1 - io((B.t - C.rise[0]) / (C.fight - C.rise[0]))) : 0, raised = B.st === 'fight' && B.e.pat === 'slam' && B.e.atk.st !== 'idle', gone = B.st === 'fall' ? mix(330, 1520, io((B.fell / D.fall - 0.25) / 0.75)) : 0;
    const armL = () => sleeve(q.shL[0], q.shL[1], q.wrL[0], q.wrL[1]), armR = () => { sleeve(q.shR[0], q.shR[1], q.gl[0], q.gl[1] - 60, true); }, padL = () => put('pad', q.padL[0], q.padL[1]), padR = () => put('pad', q.padR[0], q.padR[1], 0, true);
    ctx.save(); ctx.imageSmoothingEnabled = false; if (dim > 0) { ctx.fillStyle = `rgba(4,5,14,${dim})`; ctx.fillRect(-60, 0, 1200, 2400); } ctx.translate(ox, oy);
    if (gone > 330) { ctx.beginPath(); for (let i = 0; i <= 24; i++) ctx.lineTo(-80 + i * 52, gone + (i % 2 ? 46 : -30) * (1 + i * 7 % 5 / 5)); ctx.lineTo(1240, 2600); ctx.lineTo(-80, 2600); ctx.closePath(); ctx.clip(); }   // 위에서 아래로 꽃잎이 되어 흩어진다
    ctx.save(); clipRoof(); if (up) { put('hair', ...q.head); armR(); put('torso', ...q.torso); padR(); if (!q.over) sword(q.gl); if (q.front) armL(); padL(); put(B.e && B.e.phase2 ? 'headOpen' : 'head', ...q.head); } else if (q.front) sleeve(180, 1700, q.wrL[0], q.wrL[1]);
    ctx.globalAlpha = intro ? io((B.t - C.fog[0]) / (C.fog[1] - C.fog[0])) : 1; ctx.drawImage(fog(), -1000, 1030, 3080, 410); ctx.restore();
    if (intro) { const k = 1 - io((q.rise - 0.5) / 0.35), h = io((B.t - C.hand + 0.4) / 0.15); if (k * h > 0) { ctx.save(); clipRoof(true); ctx.globalAlpha = k * h; ctx.drawImage(fog(1), -1000, 1180, 3080, 460); ctx.restore(); } }   // 솟는 동안: 몸이 잘린 줄(y 1440)을 짙은 안개로 가린다
    if (q.over) {   // 지붕 위로 넘어온 것: 휩쓰는 긴 칼, 내려찍는 팔, 짚은 손
      armR(); padR(); if (B.e.atk.st === 'active') { const N = 12, a = [], b = [], u0 = Math.max(0, B.trail - 0.5); for (let i = 0; i <= N; i++) { const g = mixA(A.sweep[0], A.sweep[1], mix(u0, B.trail, i / N)); a.push(along(g, 790)); b.push(along(g, 520)); } ctx.fillStyle = 'rgba(255,246,214,.5)'; ctx.beginPath(); for (const p of a.concat(b.reverse())) ctx.lineTo(...p); ctx.fill(); } sword(q.gl);
    }
    if (raised) { armL(); padL(); } if (q.front) { if (!raised) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(q.wrL[0] + 6, q.wrL[1] + 160, 104, 26, 0, 0, 7); ctx.fill(); } put('hand', ...q.wrL); }
    if (B.leaf > 0 && B.st === 'fight') { const a = leafAng(); for (let i = 0; i < 3; i++) { const r = 70 - i * 80 * B.leaf; ctx.save(); ctx.translate(A.leafFrom[0] + Math.cos(a) * r, A.leafFrom[1] + Math.sin(a) * r); ctx.rotate(a); leaf(1.15); ctx.restore(); } }
    ctx.restore(); if (gone > 330) for (let i = 0; i < 70; i++) { const a = hash(i), y0 = mix(380, 1440, a), k = (gone - y0) / 420; if (k <= 0 || k > 1.6) continue; ctx.save(); ctx.globalAlpha = cl(1.6 - k, 0, 1); ctx.translate(ox + 140 + i * 0.618 % 1 * 800 + Math.sin(k * 4 + i) * 50, oy + y0 - k * 260); ctx.rotate(i + k * 3); leaf(0.55 + 0.35 * a); ctx.restore(); }
  }
  function lotus(x, y, bloom, k) {   // 봉오리 또는 핀 연꽃. k: 핀 뒤의 초(처음에 크게 터진다)
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 4; ctx.strokeStyle = '#2b1d2c'; const pet = (a, l, w, c) => { ctx.save(); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-w, -l * 0.5, 0, -l); ctx.quadraticCurveTo(w, -l * 0.5, 0, 8); ctx.fill(); ctx.stroke(); ctx.restore(); };
    if (bloom) { const s = 1 + 0.5 * Math.max(0, 1 - k * 3); ctx.scale(s, s); for (const a of [-1.25, 1.25, -0.8, 0.8, -0.38, 0.38, 0]) pet(a, 34, 15, Math.abs(a) > 1 ? '#e79bbd' : '#fbdbe8'); ctx.fillStyle = '#f0c65a'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); } else { pet(-0.34, 32, 26, '#7d7496'); pet(0.34, 32, 26, '#7d7496'); pet(0, 36, 26, '#b3aac9'); } ctx.restore();
  }
  function hud() {   // 체력 막대, 봉오리 네 개, 작은 시범
    const e = boss(); if (!e) return; const s = trial(); hudBigBoss(D.name, e.hp / e.maxHp);
    Object.keys(T.flowers).forEach((k, i) => { const b = T.bud, x = b.at[i], ok = s.at[k] != null; lotus(x + 24, b.y + 2, ok, B.t - s.at[k]); uiTextO(T.flowers[k], x + 64, b.y, b.font, ok ? '#ffd9ea' : '#c9c3d8', 'left', 9, '#17121f'); });
    const k = ask(); if (!k) return; const { x: X, textY } = T.demo, Y = k === 'parry' ? T.demo.parryY : T.demo.y, u = B.t * 1.1 % 1; let hx = X, hy = Y; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#ffe9a8'; ctx.fillStyle = '#fff6da'; ctx.lineWidth = 14; ctx.beginPath();
    if (k === 'circle') { const a = -Math.PI / 2 + u * Math.PI * 2; ctx.arc(X, Y, 100, -Math.PI / 2, a); hx = X + Math.cos(a) * 100; hy = Y + Math.sin(a) * 100; } else if (k === 'parry') ctx.arc(X, Y, 30 + 50 * u, 0, 7); else { const v = k === 'fast' ? Math.min(1, u * 2.4) : u, d = k === 'fast' ? [0, -220] : [-100, -190]; ctx.moveTo(X - d[0] / 2, Y - d[1] / 2); hx = X + d[0] * (v - 0.5); hy = Y + d[1] * (v - 0.5); ctx.lineTo(hx, hy); }
    ctx.stroke(); ctx.beginPath(); ctx.arc(hx, hy, 24, 0, 7); ctx.fill(); ctx.restore(); uiTextO(T.short[k], X, textY, 46, '#fff', 'center', 9, '#0b1220');
  }
  function result() {   // 졌을 때: 핀 꽃과 연습할 것 한 줄
    if (!G.trial || app !== 'over' || RUN.pend || !hint()) return; const P = { x: 90, y: 1010, w: 900, h: 400 }; tuPart('panel_popup', P.x, P.y, P.w, P.h);
    Object.keys(T.flowers).forEach((k, i) => { const x = 540 + (i - 1.5) * 200, ok = G.trial.at[k] != null; lotus(x, P.y + 120, ok, 9); uiText(T.flowers[k], x, P.y + 190, 32, ok ? '#ffd9ea' : '#a39db3', 'center', true); }); uiText(hint(), 540, P.y + 300, 42, TUI.gold, 'center', true, 800);
  }

  // ---------- 게임에 끼우기. index.html의 맨 끝에서 한 번 부른다 ----------
  function install() {
    if (!on) return; if (test) for (let i = 1; i < 100; i++) SAVE.cleared['map02:' + i] = SAVE.cleared['map02:' + i] || { at: 'x', bestTime: 20 }; GIANT_PARTS.make().then(P => { B.P = P; }).catch(() => {});   // 조각을 못 만들면 지금의 큰 보스가 나온다
    cv.addEventListener('pointerdown', down, true); cv.addEventListener('pointerup', up, true); cv.addEventListener('pointercancel', () => { B.tap = null; }, true);
    const W = (name, f) => { const old = window[name]; window[name] = (...a) => f(old, ...a); };
    const goal = ROAD.goal; ROAD.goal = () => { goal(); start(); };
    W('ruleBig', o => { if (!live()) return o(); const U = G.rule; U.bossOut = U.hold = true; if (U.v.bigTime > 0) U.left = U.v.bigTime; });   // 길 끝에 닿은 때. 아직 솟는 중이라 시계는 멈춘 채
    W('ruleBigDone', o => { o(); if (live()) { G.end.openT = D.fall; B.st = 'fall'; } });
    W('killEnemy', (o, e, ...a) => { const r = o(e, ...a); if (e.giant) G.halves = []; return r; });   // 두 동강 나는 조각은 쓰지 않는다
    W('bossNext', (o, e) => { if (e.giant) { const s = trial(), k = T.ask[e.pat]; if (e.patI == null) s.shown = 0; else { s.shown++; if (s.at[k] == null) s.miss[k]++; } } o(e); if (e.giant) Object.assign(e.atkCfg, D.attacks[e.pat]); });
    W('bossPhase2', (o, e) => { if (e.giant) e.phase2 = true; else o(e); });   // 졸개도 띠도 없다. 눈만 크게 뜬다
    W('update', (o, dt) => { const e = boss(), h = e && !seen() ? e.hp : null; o(dt); if (h != null && !e.dead) e.hp = Math.max(e.hp, Math.min(h, e.maxHp * T.finish.at + 1)); tick(dt); });   // 화상처럼 applyHit을 거치지 않는 피해도 세 공격을 다 보기 전에는 끝내지 못한다
    W('moveCam', (o, ...a) => { if (!(live() && B.st !== 'intro')) o(...a); });   // 싸우는 동안 주인공은 길 끝에서 움직이지 않는다
    W('parryPress', (o, ...a) => { if (!(live() && B.st === 'intro')) o(...a); });   // 등장하는 동안의 톡은 패링도 헛패링도 아니다
    W('showBanner', (o, t, ...a) => { if (!(live() && B.t >= B.T.rise[0] && / COMBO!$/.test(t))) o(t, ...a); });   // 콤보 현판이 얼굴을 가리지 않게. 위쪽의 콤보 수는 그대로다
    W('updateArcher', (o, e, ...a) => { const n = G.proj.length; o(e, ...a); if (!e.giant) return; const an = leafAng(), [x, y] = A.leafFrom; G.proj.slice(n).forEach((p, i) => { const v = Math.hypot(p.vx, p.vy); Object.assign(p, { x: x - Math.cos(an) * i * A.leafGap, y: y - Math.sin(an) * i * A.leafGap, vx: Math.cos(an) * v, vy: Math.sin(an) * v }); }); });   // 꽃잎 세 장이 한 줄로
    W('updateSlam', (o, e, ...a) => { const k = e.atk, w = k.st, c = k.cut; o(e, ...a); if (e.giant && w === 'windup' && k.st === 'recover' && k.broke && c) pass('circle'); });
    W('parrySuccess', (o, p) => { o(p); if (p.e && p.e.giant) pass('parry'); });
    W('stepHitbox', (o, H) => {
      const e = boss(); if (!e || H.closed) return o(H); const fly = G.proj.filter(a => a.from === e && !a.dead && !a.reflected), r = o(H);
      if (e.pat === 'volley' && e.atk.st === 'windup' && e.atk.t >= T.early && hover().some(q => hitIn(H, q))) { Object.assign(e.atk, { st: 'recover', t: 0 }); for (const q of hover()) sparks(q.x, q.y, 8); pass('line'); }   // 떠 있을 때 벰
      if (fly.length && (H.petals = (H.petals || 0) + fly.filter(a => a.dead).length) >= T.lineCut) pass('line'); return r;
    });
    W('applyHit', (o, e, i) => {
      if (!e.giant || e.dead) return o(e, i); const low = e.maxHp * T.finish.at;
      if (seen()) { if (e.hp <= low && T.finish.grades.includes(i.grade) && G.thrust && i.dir !== 'BASIC') { pass('fast'); i.power = e.hp + 1; i.fin = true; i.crit = 0; } return o(e, i); }
      const h = e.hp; e.hp += 1e12; const r = o(e, i); e.hp = Math.max(Math.min(h, low + 1), e.hp - 1e12); return r;   // 세 공격을 다 보기 전에는 끝나지 않는다
    });
    W('drawWorld', o => { o(); if (live() && mine()) draw(); });
    W('drawEnemy', (o, e) => { if (!e.giant) o(e); });
    W('drawProj', o => { const e = live() && B.e, all = G.proj; if (!e) return o(); const mineP = a => a.from === e && !a.reflected && !arrowWhite(a); G.proj = all.filter(a => !mineP(a)); o(); G.proj = all; for (const a of all) if (mineP(a)) { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.atan2(a.vy, a.vx)); leaf(1); ctx.restore(); } });
    W('drawEnemyAtk', (o, e) => { const EA = enemyAtk(e); if (!e.giant || EA.kind !== 'projectile') return o(e); if (e.atk.st !== 'windup') return; const [x, y] = A.leafFrom, a = leafAng(), c = Math.cos(a), s = Math.sin(a); ctx.save(); ctx.strokeStyle = '#ff463c'; ctx.globalAlpha = 0.55 + 0.45 * cl(e.atk.t / EA.windup, 0, 1); ctx.lineWidth = 5; ctx.setLineDash([22, 14]); ctx.beginPath(); ctx.moveTo(x + c * 110, y + s * 110); ctx.lineTo(x + c * 760, y + s * 760); ctx.stroke(); ctx.restore(); });
    W('drawSlashes', o => { const m = G.marker, { r, y } = m; if (live() && B.e && G.target === B.e) { m.r = 60; m.y = y - 150; } o(); m.r = r; m.y = y; });   // 조준 표시는 작게, 흑련의 머리에 겹치지 않게 금 매듭 둘레에(맞는 곳은 그대로)
    W('hudRule', o => { o(); hud(); }); W('drawResult', o => { o(); result(); });
    const top = enemyTop; enemyTop = (e, k) => e.giant ? e.y - 250 : top(e, k);
  }
  return { on, test, install, hint, state: B };
})();
