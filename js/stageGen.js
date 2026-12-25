// 스테이지 생성기: buildStage(mapId, n) → data/segments.js samples와 같은 모양의 스테이지(전투 코드는 그대로 씀)
// 같은 칸은 늘 같은 동선·웨이브(시드 = 'mapId:n'). 수치는 data/progression.js, 맵 규칙은 data/maps/*.js
(function () {
  const PG = window.GAME_PROG, SG = window.GAME_SEGMENTS, MAPS = window.GAME_MAPS || {}, ORDER = window.GAME_MAP_ORDER || [], cache = {};
  function rng(str) {   // 문자열 시드 → 0~1 난수(mulberry32)
    let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  function wpick(R, w) { let s = 0; for (const k in w) s += w[k]; let x = R() * s; for (const k in w) if ((x -= w[k]) < 0) return k; return Object.keys(w)[0]; }
  const DMG_OFF = new URLSearchParams(location.search).get('dmg') === '0', dmgOn = () => !!(PG.damage && PG.damage.on && !DMG_OFF);   // 새 데미지 식을 쓰나
  const grown = (r, N) => Array.isArray(r) ? r.reduce((v, [a, q], i) => N > a ? v * Math.pow(q, Math.min(N, i + 1 < r.length ? r[i + 1][0] : N) - a) : v, 1) : Math.pow(r, N - 1);   // 비율 하나, 또는 구간마다 다른 비율
  function curveAt(k, N) { const c = PG.curves[k], r = dmgOn() && PG.damage[k + 'Rate']; return c.step ? c.base + Math.floor(N / c.step) : c.base * grown(r || c.rate, N); }
  function roleOf(n) { const B = PG.block; return n === B.mapSize ? 'boss' : (B.roles[(n - 1) % B.size + 1] || 'normal'); }
  const lenOf = r => r.reduce((a, x) => a + x[1], 0);
  function merge(r) { const o = []; for (const [d, l] of r) { const p = o[o.length - 1]; if (p && p[0] === d) p[1] += l; else o.push([d, l]); } return o; }
  function grow(R, r, Z, target) {   // 구역 조각을 target 길이까지 이어 붙이고, 넘친 만큼 마지막 ↑ 구간에서 잘라 냄
    for (let g = 0; lenOf(r) < target && g < 30; g++) r.push(...SG.pieces[pick(R, Z.pieces)].route.map(x => x.slice()));
    r = merge(r); let ex = lenOf(r) - target;
    while (ex > 0 && r.length) { const last = r[r.length - 1]; if (last[1] - ex >= 300) { last[1] -= ex; break; } if (r.length === 1) break; ex -= last[1]; r.pop(); }
    return r;
  }
  // 웨이브 트리거 자리: ↑↗↖ 구간(가로 E·W 제외), 코너 뒤 420 밖, 휴식(다리) 밖. 궁수 표는 ↑에서만
  function spots(route, from, to, rests) {
    const o = []; let s = 0;
    for (const [d, l] of route) {
      const a = s, b = (s += l); if (d === 'E' || d === 'W') continue;
      for (let x = Math.max(from, a + (a > 0 ? 420 : 300)); x <= Math.min(to, b - 60); x += 50) if (!rests.some(([p, q]) => x >= p - 50 && x <= q + 50)) o.push({ at: x, d });
    }
    return o;
  }
  function place(route, from, to, count, gap, rests) { const o = []; let cur = from; for (const p of spots(route, from, to, rests)) { if (o.length >= count) break; if (p.at >= cur) { o.push(p); cur = p.at + gap; } } return o; }
  function waveOf(R, M, block, d) {
    let t = wpick(R, M.waveTables[block] || M.waveTables[10]); if (t === 'archer' && d !== 'U') t = 'mixed';
    const k = 1 + PG.waveGrow * (block - 1);
    return pick(R, SG.waves[t]).map(s => Object.assign({}, s, { count: Math.max(1, Math.round(s.count * k)), dirs: s.dirs && s.dirs.slice() }));
  }
  function noShield(st, X) {   // 방패병을 다른 적으로 바꾼다(맵 규칙 noShield). 뽑기가 끝난 뒤라 난수 순서가 그대로다
    if (!X) return st;
    st.waves.forEach((w, i) => { for (const s of w.spawns) if (s.type === 'shield') { if (s.kind) s.type = X.elite; else if (X.double[st.n] === i) Object.assign(s, { type: 'grunt', count: s.count * 2, interval: 0.5 }); else s.type = X.to; delete s.dirs; } });
    if (st.enemies.includes('shield')) st.enemies = [...new Set(st.waves.flatMap(w => w.spawns.map(s => s.type)))];
    return st;
  }
  function buildStage(mapId, n) {
    n = +n; const key = mapId + ':' + n; if (cache[key]) return cache[key];
    const M = MAPS[mapId], B = PG.block; if (!M || !(n >= 1 && n <= B.mapSize)) return null;
    const R = rng(key), role = roleOf(n), N = Math.max(0, ORDER.indexOf(mapId)) * B.mapSize + n, block = Math.ceil(n / B.size), Ln = B.length;
    const zone = (M.zones.find(z => n >= z[0] && n <= z[1]) || M.zones[0])[2], Z = M.zoneInfo[zone];
    const st = { id: key, mapId, n, N, role, block, code: M.no + '-' + n, zone, endProp: Z.endProp, width: Z.width, rests: [], bridges: [], widths: [], waves: [],
      mul: { hp: curveAt('hp', N), get dmg() { return curveAt('dmg', N); } }, get power() { return Math.round(curveAt('power', N)); }, auto: SG.samples[0].auto };
    const W = (at, spawns, br) => st.waves.push(br ? { at, branch: br, spawns } : { at, spawns });
    if (role === 'normal') {
      const target = Ln.normal[0] + R() * (Ln.normal[1] - Ln.normal[0]); let r = [['U', 700]];
      if (Z.bridge && R() < 0.6) r.push(...SG.pieces[pick(R, Z.pieces)].route.map(x => x.slice()), ...SG.pieces[Z.bridge].route.map(x => x.slice()));
      st.route = grow(R, r, Z, target);
      if (Z.bridge) {   // 다리 조각 자리 찾기: 다리 조각 길이 이상인 ↑ 구간(첫 구간 제외)
        const bp = SG.pieces[Z.bridge]; let s = 0;
        for (const [d, l] of st.route) { if (s > 0 && d === 'U' && l >= bp.route[0][1] && !st.bridges.length && R() < 0.8) st.bridges.push([s + bp.bridge[0], s + bp.bridge[1]]); s += l; }
        st.rests = st.bridges.map(b => b.slice());
      }
      for (const p of place(st.route, 300, lenOf(st.route) - 400, R() < 0.5 ? 2 : 3, 800, st.rests)) W(p.at, waveOf(R, M, block, p.d));
    } else if (role === 'branch') {
      const at = B.branchAt, total = Ln.branch[0] + R() * (Ln.branch[1] - Ln.branch[0]);
      st.route = [['U', at]];
      st.branch = { at, a: { name: '오른쪽 기본 길', route: [['NE', 600], ['U', 600]], width: Z.width - 100 },
                        b: { name: '왼쪽 보상 길', route: [['NW', 600], ['U', 600]], width: Z.width - 60, rich: true },
                    after: grow(R, [], Z, total - at - 1200) };
      const end = at + 1200, full = k => st.route.concat(st.branch[k].route, st.branch.after), fl = lenOf(full('a'));
      W(500, waveOf(R, M, block, 'U'));
      for (const k of ['a', 'b']) for (const p of place(full(k), at, end, 1, 0, [])) {
        const sp = waveOf(R, M, block, p.d);
        if (k === 'b') sp.push({ type: pick(R, ['grunt', 'runner', 'shield']), count: 1 + (R() < 0.5 ? 1 : 0), interval: 1.2, from: 'ahead', delay: 1, kind: 'elite', dirs: ['h', 'v', 'd'] });
        W(p.at, sp, k);
      }
      for (const p of place(full('a'), end, fl - 400, R() < 0.5 ? 1 : 2, 800, [])) W(p.at, waveOf(R, M, block, p.d));
    } else {   // midboss · boss: 짧은 동선 뒤 넓은 공터(폭 arena.width)에서 대장 + 호위. 대장이 쓰러져야 끝점 도착 처리
      const lead = grow(R, [['U', 500]], Z, Ln[role]), ar = B.arena[role], s0 = lenOf(lead);
      st.route = merge(lead.concat([['U', ar]])); st.widths = [[s0, s0 + ar, B.arena.width]];
      const fl = lenOf(st.route), ci = (block - 1) % M.midbosses.length, mb = role === 'boss' ? M.boss : M.midbosses[ci];
      for (const p of place(st.route, 300, s0 - 300, 1, 0, [])) W(p.at, waveOf(R, M, block, p.d));
      const esc = role === 'boss' ? M.boss.escort : M.escort + (n >= B.mapSize / 2 ? M.escortAdd : 0);
      const nm = (mb.names || {})[zone] || mb.name; st.bossKind = role; st.bossName = nm;
      W(Math.min(fl - 200, s0 + 420), [{ type: mb.type, count: 1, interval: 1, from: 'ahead', kind: role, name: nm, dirs: ['h', 'v', 'd'] },
        { type: 'grunt', count: esc, interval: 0.5, from: 'sides', delay: 1.5 }]);
    }
    st.name = role === 'midboss' || role === 'boss' ? st.bossName : Z.name + (role === 'branch' ? ' 갈림길' : '');
    st.enemies = [...new Set(st.waves.flatMap(w => w.spawns.map(s => s.type)))];
    noShield(Object.assign(st, M.overrides && M.overrides[n]), M.noShield);
    const mb1 = role === 'midboss' && window.RULES && RULES.boss(st); if (mb1) st.name = mb1.name;   // 클리어 규칙: 실제로 나올 대장의 이름
    return (cache[key] = window.ROOFTILE && (GAME_DATA.map.straight || {}).street ? ROOFTILE.stage(st) : st);   // 지붕길: 타일 길로
  }
  Object.assign(window, { buildStage, curveAt, dmgOn, stageRole: roleOf });
})();
