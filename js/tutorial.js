/* 해금과 튜토리얼(data/tutorial.js, docs/handoff/plans/unlock-tutorial.md). 그림은 js/tutorialUi.js
   열림은 깬 칸(SAVE.cleared)으로 셈하고, 본 것만 SAVE.tut.seen에 적는다: 단계 id, 'card:기능', 'dot:기능'
   이미 하던 사람(SAVE.tut.all)과 저장하지 않는 시험 주소에서는 모두 열리고 설명, 알림, 금빛 점이 없다. 하던 사람도 every를 적은 설명(숲의 방패)은 한 번 본다 */
const TUT = (() => {
  const D = window.GAME_TUTORIAL, O = D.open, STEP = Object.fromEntries(D.steps.map(s => [s.id, s])), off = new URLSearchParams(location.search).get('tut') === '0';
  let S = null, M = null, R = null;   // S: 이번 판, M: 메뉴의 설명, R: 조작 다시 보기
  const free = () => off || !D.on || typeof TUI === 'undefined' || !!(TRY || RULES.test || window.TILE_TEST || GIANT.test), all = () => free() || !!SAVE.tut.all, seen = () => SAVE.tut.seen, mark = k => { if (!seen()[k]) { seen()[k] = 1; writeSave(); } };

  // ---------- 해금 ----------
  const idOf = n => GAME_MAP_ORDER[Math.floor((n - 1) / GP.block.mapSize)] + ':' + ((n - 1) % GP.block.mapSize + 1), passed = n => n < 1 || !!SAVE.cleared[idOf(n)];
  const got = k => all() || !O[k] || passed(O[k].after), fighting = () => !!G && uiRun && (app === 'play' || app === 'pause');
  const has = k => got(k) || fighting() && G.stage.N > O[k].after;   // 싸우는 동안에는 바로 앞 칸까지 깬 것으로 본다(둘째 맵부터 해 보는 테스터)
  const tell = k => { toast(O[k].after + '칸을 깨면 열려요'); return false; };
  const SHUT = { bag: 'gear', gacha: 'gacha' }, DOT = { auto: 'auto', upgrade: 'upgrade', promote: 'promote', salvage: 'salvage', bulk: 'salvage', 'tab:bag': 'gear', 'tab:gacha': 'gacha' };
  const dotOn = k => !all() && O[k].card && got(k) && !seen()['dot:' + k], used = id => { const k = DOT[id] || (O[id] ? id : null); if (k && !all() && got(k)) mark('dot:' + k); };
  function shut(n) { const k = SHUT[n]; if (!k) return false; if (!got(k)) { tell(k); return true; } used('tab:' + n); return false; }   // 장비와 뽑기 화면으로 가는 길은 모두 goScreen을 지난다
  function tab(k, x, y, icon) { const f = SHUT[k]; if (!f || got(f)) return false; tutLockTab(x, y, icon, O[f].after); return true; }
  const dot = (k, x, y) => { const on = dotOn(k); if (on) tutDot(x, y, UI.t); return on; }, tabDot = (k, x, y) => !!SHUT[k] && dot(SHUT[k], x + 188, y + 28);
  function gate(k, id, x, y, w, h, draw) {   // 메뉴의 단추: 잠겼으면 자물쇠, 열렸으면 draw(false를 돌려주면 금빛 점을 붙이지 않는다)
    if (got(k)) { if (draw() !== false) dot(k, x + w - 18, y + 18); return; } tutLockBtn(x, y, w, h, O[k].name, O[k].after); hit(id, x, y, w, h, () => { UI.shakeT = .25; vib(15); return tell(k); });
  }
  const openAt = (st, stop) => all() ? null : Object.keys(O).find(k => O[k].card && O[k].after === st.N && !!O[k].stop === stop) || null;   // 이 칸을 처음 깨면 열리는 기능
  const autoMsg = st => got('auto') && (all() || st.N !== O.auto.after), gift = N => D.on && D.gift[N] || null;
  function opened(k) {   // 처음 깨서 멈춘 결과창: 알림 한 줄과 눌러 볼 단추
    const b = UI.btns.find(b => b.id === (k === 'gacha' ? 'lobby' : 'gear')); tutCard(k, O[k].name, TUI.card.result, overT); if (b) tutFrame([b.x - 6, b.y - 6, b.w + 12, b.h + 12], UI.t);
  }

  // ---------- 전투 ----------
  const first = () => window.GAME_MAP_ORDER[0] + ':' + D.first.stage, isFirst = id => !all() && !ONE.on && id === first() && !SAVE.cleared[id];
  const live = () => !!S && S.g === G, on = () => live() && S.step, foes = r => G.enemies.filter(e => !e.dead && e.x > 20 && e.x < 1060 && Math.hypot(e.x - G.pl.x, e.y - G.pl.y) <= r), solo = () => live() && S.lone;
  const toFoes = () => { const F = foes(D.near.group), P = G.pl; return F.length ? Math.atan2(F.reduce((t, e) => t + e.y, 0) / F.length - P.y, F.reduce((t, e) => t + e.x, 0) / F.length - P.x) : -Math.PI / 2; };   // 가까운 적들의 가운데 쪽
  const aim = () => S.step && S.step.toward === 'boss' && S.foe ? Math.atan2(S.foe.y - G.pl.y, S.foe.x - G.pl.x) : toFoes(), white = e => e.atk.st === 'windup' && attackColor(e) === '#ffffff';
  function begin() {   // sortie의 끝에서
    S = null; if (!G.rule || free() || ONE.on) return; if (all()) { S = { g: G, only: true, wait: false, step: null, t: 0, age: 0, miss: 0, idle: 0, ang: 0, foe: null, shown: false, lone: null, card: null }; return; }   // 이미 하던 사람: every를 적은 설명만 한 번
    const id = G.stage.id, N = G.stage.N, T = SAVE.tut, card = Object.keys(O).find(k => O[k].card && !O[k].stop && got(k) && !seen()['card:' + k]);
    S = { g: G, wait: isFirst(id) && !T.skip, step: null, t: 0, age: 0, miss: 0, idle: 0, ang: 0, foe: null, shown: false, lone: null, card: card ? { k: card, t: -D.card.wait } : null }; if (S.wait) G.rule.hold = true;
    if (N === D.lone.stage && !SAVE.cleared[id] && !seen().parry && !T.skip) {   // 처음 하는 12칸: 러너 한 명만 먼저. 100마리 안에 드는 적이라 차례에서 하나를 뺀다
      const U = G.rule, i = U.q.findIndex(p => p.type === D.lone.type && !p.kind); if (i < 0) return; if (!--U.q[i].n) U.q.splice(i, 1); U.out++; U.hold = true; S.shown = true; S.lone = { e: null, n: 0, miss: 0, t: 0, st: '' }; rulePack({ type: D.lone.type, n: 1 });
    }
  }
  function done(ok) {   // 단계 하나를 마침(해냄, 건너뜀, 세 번 틀림). 1칸은 깰 때까지 다시 알려 준다
    const s = S.step; S.step = null; S.idle = 0; if (S.wait) { S.wait = false; G.rule.hold = false; mark('line'); return; } if (!s) return;
    if (s.id !== 'parry') { mark(s.id); return; } const L = S.lone; if (!L) return; if (ok && !L.n) { L.n = 1; L.st = ''; } else endLone();
  }
  function endLone() { const e = S.lone.e; if (e && !e.dead) Object.assign(e, { hp: e.hp0, maxHp: e.hp0, speed: e.sp0 }); S.lone = null; S.step = null; G.rule.hold = false; mark('parry'); }
  function skip(every) { if (every) SAVE.tut.skip = true; if (solo()) { S.lone.n = 1; endLone(); } else done(false); if (every) writeSave(); }
  function freeze(s, foe) {   // 화면을 멈춘다. 흔들림, 번쩍임, 떠 있던 글자는 멈춘 채 남지 않게 지운다
    if (G.input.state !== 'IDLE') inputUp(G.input.x, G.input.y, performance.now(), true);
    G.shakeT = G.redFlash = 0; whiteFrames = 0; G.texts = []; G.banner = G.gfb = null; kickReset(); for (const k of ['H_LINE', 'CIRCLE']) G.cd[shapeSkill(k)] = 0; if (!s.any) S.shown = true; Object.assign(S, { step: s, foe: foe || S.foe, t: 0, age: 0, miss: 0 });
  }
  const itemReady = () => { const b = GP.slots.potionBtn, T = SLOT_TYPES.item, s = b && { type: 'item', id: b.id }; G.itemCd = G.itemCd || {}; G.itemUsed = G.itemUsed || {}; return !!b && T.cd(s)[0] <= 0 && T.count(s) > 0; };
  const WHEN = {   // 뜨는 순간. 적이나 화살을 돌려주면 그것을 밝힌다
    ringThree: () => { const n = foes(D.ring.r).length; return n >= D.ring.count || G.t >= D.ring.after && n >= D.ring.less; },
    forkSeen: () => !!G.branch && !G.branch.locked && G.cam.s >= G.bAt - D.sight.fork, hpHalf: () => G.hp > 0 && G.hp <= G.maxHp / 2 && itemReady(), autoStart: () => G.autoSkill && G.t >= D.card.wait,
    bossSeen: s => G.enemies.find(e => !e.dead && (e.kind === 'midboss' || e.kind === 'boss') && !e.giant && G.t - (e.born || 0) >= 0.3 && e.y > D.sight[s.id]), shieldNear: () => foes(D.sight.shield).find(e => e.type === 'shield' && e.shieldOn),
    arrowWhite: () => !foes(D.sight.arrow).some(white) && G.proj.find(a => arrowWhite(a) && Math.hypot(a.x - G.pl.x, a.y - G.pl.y) <= D.sight.arrow)
  };
  const draws = s => /^(line|circle)$/.test(s.finger), rest = s => !draws(s) || !basicBusy();   // 긋기를 배울 때는 기본공격이 쉬는 틈에 멈춘다: 휘두르는 중이면 그은 스킬이 동작 뒤로 밀려 헛친다
  const due = s => s.where === 'battle' && (!S.only || s.every) && WHEN[s.when] && !seen()[s.id] && (s.any || !S.shown) && rest(s) && (s.when === 'autoStart' ? passed(s.at - 1) : !G.autoSkill && G.stage.N >= s.at);   // 전투는 지금 싸우는 칸의 번호로, 2배속은 깬 칸으로
  function tick(dt) {   // 싸우는 동안 화면마다. dt: 실제 시간
    if (!live()) return; S.foe = isFirst(G.stage.id) ? G.enemies.find(e => e.type === 'grunt' && !e.dead) || S.foe : S.foe; const calm = app === 'play' && /^(IDLE|AIM)$/.test(G.input.state) && !G.thrust && !(G.basic.wait || []).length && G.end.openT == null && !G.rule.goal;
    if (S.wait) { const c = G.lastCast; if (c && c.thrust && c.hits > 0) { done(true); return; }   // 알려 주기 전에 스스로 그어 맞혔다
      if (calm && rest(STEP.line) && foes(D.near.first).length && foes(D.near.group).length >= D.near.count) freeze(STEP.line); return; }
    if (app !== 'play' || PS.on) return; const L = S.lone; if (L) { S.t += dt; S.age += dt; if ((L.t += dt) > 25) { endLone(); return; } if (!L.n && L.e && white(L.e) && !L.e.dead && calm) freeze(STEP.parry, L.e); return; }
    if (calm && !SAVE.tut.skip) for (const s of D.steps) { const f = due(s) && WHEN[s.when](s); if (f) { freeze(s, f === true ? null : f); return; } }
    const C = S.card; if (C) { const t = C.t; C.t += dt; if (t < 0 && C.t >= 0) { G.banner = null; mark('card:' + C.k); } if (C.t >= D.card.show) S.card = null; }
    if (!isFirst(G.stage.id) || SAVE.tut.skip) return; if (G.input.state !== 'IDLE' || !foes(D.near.group).length) { S.idle = 0; return; }
    const n = k => Math.floor((k - D.first.idle) / TUI.loop.line), was = S.idle; S.idle += dt; if (S.idle >= D.first.idle && (was < D.first.idle || n(was) !== n(S.idle))) S.ang = toFoes();   // 시범의 방향은 한 번 그을 때마다 새로 정한다(적이 움직여도 떨리지 않게)
  }
  function sim(dt) {   // 전투 계산마다: 연습하는 러너를 정한 자리로 데려오고, 지나간 공격을 센다
    const L = solo(); if (!L) return; const Q = D.lone, P = G.pl; if (!L.e) { const e = L.e = G.enemies.find(e => !e.dead && e.type === Q.type) || null; if (!e) return; Object.assign(e, { hp0: e.maxHp, sp0: e.speed, speed: 0 }); }
    const e = L.e; if (e.dead) { endLone(); return; } e.hp = e.maxHp = 1e9; e.burn = null; const x = P.x + Q.at[0] - e.x, y = P.y + Q.at[1] - e.y, d = Math.hypot(x, y);
    if (e.atk.st === 'idle' && !(e.stun > 0) && !(e.kb > 0)) { const v = Math.min(d, 420 * dt); if (d > 1) { e.x += x / d * v; e.y += y / d * v; } if (d > 14) e.atk.cd = Math.max(e.atk.cd, 0.05); }
    if (L.n && L.st === 'active' && e.atk.st === 'recover' && ++L.miss >= D.giveUp) { endLone(); return; } L.st = e.atk.st;
  }
  const slow = () => { const L = solo(); return L && L.n && L.e && !(L.e.stun > 0) && !(L.e.kb > 0) ? D.practiceSlow : 1; };
  const parried = p => { const L = solo(); if (L && L.n && p.e === L.e) endLone(); };   // parrySuccess의 끝에서: 느린 연습에서 받아쳤다
  function wait(dt) {   // 멈춘 동안 화면마다
    S.t += dt; S.age += dt; const I = G.input; if (S.step.next !== 'act:fork') return; if (I.state === 'GESTURE' && !I.moved && (I.holdT += dt) >= GD.input.holdTime) { enterAim(); S.x0 = I.x; }
    if (I.state === 'AIM' && Math.abs(I.x - S.x0) >= 60) { aimAngle(); done(true); updateBranch(); }   // 꾹 누른 채 옆으로 밀었다. 누르고 있는 손은 그대로 게임이 이어받는다
  }
  const wrong = () => { S.t = 0; if (++S.miss >= D.giveUp) done(false); };
  function down(p, id, t) {   // 손을 댐. true면 여기서 끝(위쪽의 일시정지 단추는 그대로 쓴다)
    if (!live() || p.y < L.hudH) return false; const b = btnAt(p), s = S.step, sk = b && /^tut:skip/.test(b.id); if (!s) { if (S.lone && sk) { skip(false); return true; } return false; } if (S.age < D.minShow) return true;
    if (sk) { skip(b.id === 'tut:skipAll'); return true; } if (s.next === 'any') { done(true); return true; }
    if (s.next === 'press') { if (!inRect(p, box(hole(s.light[0])))) { wrong(); return true; } done(true); if (s.id === 'potion') itemTap(GP.slots.potionBtn.id); else speedTap(); return true; }
    if (G.input.state === 'IDLE' && inPad(p)) { Object.assign(G.input, { state: 'GESTURE', id, x0: p.x, y0: p.y, x: p.x, y: p.y, holdT: 0, moved: false }); beginStroke(id, p, t); S.at = t; } return true;
  }
  function up(x, y, t, cancelled) {
    const s = S.step, I = G.input, st = I.state; I.state = 'IDLE'; if (st === 'AIM' || cancelled || !stroke) { stroke = null; S.t = 0; return; } addSample(x, y, t); const far = stroke.lenTotal >= GD.gestures.minLength;
    if (s.next === 'act:parry') { const tap = t - S.at <= GD.input.tap.maxMs && Math.hypot(x - I.x0, y - I.y0) <= GD.input.tap.maxMove, f = S.foe, P = G.pl; stroke = null; if (!tap) { wrong(); return; } parrySuccess(Object.assign({ ang: Math.atan2(f.y - P.y, f.x - P.x), perfect: true, held: 0 }, s.id === 'arrow' ? { arrow: f, e: f.from } : { e: f })); done(true); return; }   // done이 뒤: 멈춘 채 받아친 것은 연습의 성공으로 세지 않는다
    if (far && s.next !== 'act:fork') { endStroke(false); return; } stroke = null; if (far) wrong(); else S.t = 0;   // 톡 치거나 너무 짧으면 없던 일로
  }
  function judge(g, pts, m) {   // 다 그었다. true면 스킬이 나간다: 알려 준 대로 그었거나, giveUp번째 틀렸을 때
    const s = S.step, T = GD.thrust, P = G.pl, a = Math.atan2(pts[pts.length - 1].y - pts[0].y, pts[pts.length - 1].x - pts[0].x), H = { pts: T.range.map(r => ({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r })), hb: { width: thrustW() }, closed: false }, k = shapeOf(g.id);
    const ok = s.next === 'hit:LINE' ? k === 'LINE' && G.enemies.some(e => !e.dead && hitIn(H, e)) : s.next === 'act:CIRCLE' ? k === 'CIRCLE' : k === 'LINE' && m.gi >= CONFIG.speed.grades.findIndex(x => x.g === 'B'); if (ok) done(true); else wrong(); return ok || !S.step;
  }

  // ---------- 밝히는 곳 ----------
  const box = h => ({ x: h[0], y: h[1], w: h[2], h: h[3] }), grow = (b, n) => [b.x - n, b.y - n, b.w + n * 2, b.h + n * 2];
  const HOLE = {
    pad: () => [30, 1575, 1020, 510], potion: () => grow(GP.slots.potionBtn, 12), speed: () => grow(HUD_BTN.speed, 10), fork: () => [60, 760, 960, 560], forkLeft: () => [60, 760, 480, 560], around: () => [G.pl.x - 330, G.pl.y - 430, 660, 445], duel: () => [(S.foe.x + G.pl.x) / 2 - 270, 1060, 540, 495],
    front: () => { const P = G.pl, F = foes(D.near.group), a = Math.max(20, Math.min(P.x - 120, ...F.map(e => e.x - 90))), b = Math.min(1060, Math.max(P.x + 120, ...F.map(e => e.x + 90))), t = Math.max(720, Math.min(P.y - 320, ...F.map(e => enemyTop(e, 0) - 30))); return [a, t, b - a, 1555 - t]; },
    boss: () => { const e = S.foe, t = enemyTop(e, 0), h = e.y + 110 - t; return [e.x - Math.max(170, h * .36), t - 10, Math.max(340, h * .72), h + 10]; }, foe: () => { const e = S.foe, z = e.size; return [e.x - Math.max(130, z * .8), e.y - z * .5 - 100, Math.max(260, z * 1.6), z + 130]; },
    arrow: () => { const P = G.pl, a = S.foe, x0 = Math.max(20, Math.min(P.x - 170, a.x - 90)), x1 = Math.min(1060, Math.max(P.x + 170, a.x + 90)), y0 = Math.min(P.y - 330, a.y - 90); return [x0, y0, x1 - x0, 1555 - y0]; }
  };
  const btnOf = k => UI.btns.find(b => b.id === (k === 'newItem' ? 'item:' + D.gift[STEP.gear.at - 1] : k.slice(4))), hole = k => { if (HOLE[k]) return HOLE[k](); const b = btnOf(k); return b ? grow(b, 10) : null; };
  function show(s, H, t, age, text) {   // 단계 하나: 음영 → 싸움터의 표시 → 글 상자 → 시범
    const busy = stroke && stroke.moved, P = G && G.pl; tutShade(H, age); if (s.when === 'loneWhite') tutMark(S.foe, S.foe.atk.ang, age); if (s.finger === 'circle') tutRange(P.x, P.y, D.ring.r, age, 1555); if (s.toward) tutArrow(P.x, P.y - 150, aim(), age);
    tutBox(text, TUI.y[s.id], { any: s.next === 'any', all: s.id === 'line', t: age }); if (busy) return;   // 긋는 동안은 시범을 치워 자기 자국이 보이게
    if (s.finger === 'line') tutLine(aim(), t); if (s.finger === 'circle') tutCircle(t); if (s.finger === 'hold' && G.input.state === 'IDLE') tutHold(t); if (s.finger === 'tap') H.length > 1 ? tutTap(540, 1830, t) : tutTapOn(H[0], t);
  }
  function draw() {   // 전투 화면의 맨 위에
    if (!live() || app !== 'play') return; const s = S.step, L = S.lone; if (s) { show(s, s.light.map(hole), S.t, S.age, S.miss && s.miss || s.text); return; }
    if (L && L.n) { tutBox(STEP.parry.again.text, TUI.y.parry, { t: S.age }); if (L.e && !L.e.dead && white(L.e)) { tutMark(L.e, L.e.atk.ang, 1); tutTap(540, 1830, 0.4); } return; }
    if (S.card && S.card.t >= 0) tutCard(S.card.k, O[S.card.k].name, TUI.card.battle, S.card.t); if (!S.wait && S.idle >= D.first.idle) tutNudge(S.ang, S.idle - D.first.idle);
  }
  const need = () => { if (live()) { PT.img.tut_hand; PT.img.btn_small_navy; if (S.card && TUT_ICON[S.card.k]) PT.img[TUT_ICON[S.card.k]]; } };   // 시작 전에 읽어 둘 그림
  const quiet = () => live() && !!S.card && S.card.t >= 0;   // 알림이 떠 있는 동안은 콤보 현판을 띄우지 않는다

  const talking = () => live() && (!!S.step || !!(S.lone && S.lone.n) || quiet());   // 설명이나 알림이 떠 있는 동안

  // ---------- 1칸의 시간 초과 창 ----------
  const late = () => live() && G.rule.late && isFirst(G.stage.id);
  const foe = (x, y) => { const E = S.foe; if (!E) return; const o = Object.assign({}, E); Object.assign(E, { x, y, dead: false, hp: E.maxHp, burn: null, flash: 0, z: 0 }); drawEnemy(E); Object.assign(E, o); };
  function drawLate() { tutLate(D.late, G.rule.kills, G.rule.v.kills, overT, foe, resultPrimary); Object.assign(BTN, { x: 110, y: 1650, w: 860, h: 190 }); }   // 결과창의 판과 제목까지 그린 뒤

  // ---------- 메뉴 ----------
  const where = () => app === 'stage' ? 'stage' : app === 'bag' ? (UI.bulk ? null : UI.sel ? 'sheet' : 'gear') : app === 'gacha' && !UI.rates && !UI.shop ? 'gacha' : null;
  const ABLE = {   // 이 화면에서 지금 해 볼 수 있는가. null이면 이미 해 본 것
    auto: () => !!SAVE.cleared[UI.stageSel] && (SAVE.autoOn ? null : true), gear: () => { const id = D.gift[STEP.gear.at - 1]; return SAVE.inv.includes(id) && (equippedIn(id) ? null : true); }, equip: () => !!seen().gear && !equippedIn(UI.sel), best: () => UI.from !== 'result',
    upgrade: () => { const u = upCost(UI.sel); return canUp(UI.sel) && !u.max && SAVE.cur.gold >= u.gold && SAVE.cur.steel >= (u.steel || 0); }, promote: () => !!GP.upgrade.promoteSeal[itemOf(UI.sel).rarity], salvage: () => true, gacha: () => !(UI.gachaRes || []).length
  };
  function menu() {   // 메뉴 화면을 그린 뒤마다
    const w = where(); if (!w || all() || SAVE.tut.skip) { M = null; return; } const key = w + (w === 'sheet' ? UI.sel : ''); if (!M || M.key !== key) M = { key, at: UI.t, s: null, over: false, miss: 0 };
    if (!M.s && !M.over && UI.t - M.at > 0.35) for (const s of D.steps) { if (s.where !== w || seen()[s.id] || !passed(s.at - 1)) continue; const a = ABLE[s.id](); if (a === null) { mark(s.id); if (s.then) mark(s.then); continue; } if (!a) continue;
      if (s.id === 'gear') { const b = btnOf('newItem'); if (!b || b.h < 200) { if (UI.bagFilter !== 'all') UI.bagFilter = 'all'; else if (UI.gridScroll < UI.scrollMax) UI.gridScroll = Math.min(UI.scrollMax, UI.gridScroll + 120); else M.over = true; return; } }   // 받은 갑옷이 보일 때까지 목록을 내린다
      if (!hole(s.light[0])) continue; Object.assign(M, { s, over: true, t0: UI.t }); break; }
    if (!M.s) return; const H = hole(M.s.light[0]); if (!H) { M.s = null; return; } show(M.s, [H], UI.t - M.t0, UI.t - M.t0, M.s.text);
  }
  function menuDown(p) {   // 메뉴에서 손을 댐. true면 여기서 끝
    if (!M || !M.s || app === 'play') return false; if (UI.t - M.t0 < D.minShow) return true; const s = M.s, end = () => { M.s = null; mark(s.id); }, b = btnAt(p); if (b && b.id === 'tut:skip' || s.next === 'any') { end(); return true; }
    const H = hole(s.light[0]), t = btnOf(s.light[0]); if (H && t && inRect(p, box(H))) { end(); used(t.id); SFX.tick && SFX.tick(); t.fn(); } else if (++M.miss >= D.giveUp) end(); return true;
  }

  // ---------- 조작 다시 보기(일시정지) ----------
  const learned = () => free() ? [] : ['line', 'circle', 'fork', 'parry'].filter(k => all() || seen()[k]);
  function replayBtn() { if (learned().length) uiBtn('tutReplay', 60, 1360, 960, 140, '조작 다시 보기', 'sub', () => { R = { i: 0, t: UI.t }; }); }
  function replay() {   // 켜져 있으면 일시정지 창 대신 그린다. 누르면 다음, 끝나면 일시정지로
    if (!R) return false; const s = STEP[learned()[R.i]]; if (!s) { R = null; return false; } const t = UI.t - R.t; tutShade([HOLE.pad()], t); hit('tutNext', 0, 0, L.W, L.H, () => { if (UI.t - R.t >= D.minShow) R = { i: R.i + 1, t: UI.t }; }); tutBox(s.text, TUI.y.line, { any: true, t }); UI.btns.find(b => b.id === 'tut:skip').fn = () => { R = null; };
    if (s.finger === 'line') tutLine(-Math.PI / 2, t); if (s.finger === 'circle') tutCircle(t); if (s.finger === 'hold') tutHold(t); if (s.finger === 'tap') tutTap(540, 1830, t); return true;
  }
  const closeReplay = () => { R = null; };
  return { off, begin, on, tick, wait, down, up, judge, draw, need, late, drawLate, got, has, shut, tab, tabDot, dot, gate, used, openAt, autoMsg, gift, opened, solo, sim, slow, parried, quiet, talking, menu, menuDown, learned, replayBtn, replay, closeReplay, fighting };
})();
