// 클리어 규칙(data/rules.js)의 값을 합쳐 읽고, 칸마다 나올 적의 차례를 짠다. 화면과 전투 상태는 모른다
(function () {
  const D = window.GAME_RULES, Q = new URLSearchParams(location.search).get('rule') || '', OFF = Q === 'off', SET = {}, told = {};
  if (Q && !OFF) for (const s of Q.split(',')) { const [k, v] = s.split(':'); if (typeof D.base[k] === 'number' && v !== '' && isFinite(v)) SET[k] = +v; else console.warn('규칙 시험 주소: 모르는 값 ' + s); }
  const on = () => D.on && !OFF, test = OFF || Object.keys(SET).length > 0;
  const kindOf = st => { const own = (D.stage[st.id] || {}).boss, b = own || (st.n % D.bigEvery === 0 ? 'big' : st.n % D.bossEvery === 0 ? 'mid' : 'none'); return b === 'none' ? (st.branch ? 'branch' : 'normal') : b; };
  function of(st) {   // 그 칸의 값. 규칙이 꺼졌거나 칸 번호가 없는 시험 칸이면 null
    if (!on() || !st || !st.waves || !st.N) return null;
    const kind = kindOf(st), v = Object.assign({}, D.base, D.map[st.mapId], D.zone[st.mapId + ':' + st.zone], D.kind[kind], D.stage[st.id], SET, { boss: kind === 'mid' || kind === 'big' ? kind : null });
    const bad = [!(v.time > 0) && 'time', !(v.kills >= 1) && 'kills', !(v.pack >= 1) && 'pack', !(v.cap >= 1 && v.cap <= 80) && 'cap', v.boss === 'mid' && !(v.midAt < v.kills) && 'midAt ≥ kills', v.boss === 'big' && v.bigAt > v.kills && 'bigAt > kills'].filter(Boolean).join(', ');
    if (bad && !told[st.id]) { told[st.id] = 1; console.warn('규칙 값 확인 ' + st.id + ': ' + bad); }
    return v;
  }
  function boss(st) {   // 그 칸의 대장: data/bosses.js에 적은 사람, 없으면 맵 데이터(midbosses, boss)에서 차례로. 이름은 구역마다 다를 수 있다
    const v = of(st), M = window.GAME_MAPS[st.mapId]; if (!v || !v.boss) return null;
    const X = window.GAME_BOSSES, id = X.stages[st.id], P = X.list[id], own = P && Object.assign({ first: Object.keys(X.stages).find(k => X.stages[k] === id) === st.id }, P), B = own && own.type ? own : (v.boss === 'big' ? M.boss : M.midbosses[Math.max(0, Math.ceil(st.n / D.bossEvery) - 1) % M.midbosses.length]);
    return { type: B.type, kind: v.boss === 'big' ? 'boss' : 'midboss', name: own && own.name || (B.names || {})[st.zone] || B.name, own };
  }
  function split(n, w) {   // n마리를 비율대로 나눈다. 합은 꼭 n
    const K = Object.keys(w).filter(k => w[k] > 0), T = K.reduce((a, k) => a + w[k], 0); if (!K.length) return n > 0 ? { grunt: n } : {};
    const o = {}; let left = n; for (const k of K) { o[k] = Math.floor(n * w[k] / T); left -= o[k]; }
    for (const k of K.slice().sort((a, b) => (n * w[b] / T) % 1 - (n * w[a] / T) % 1)) if (left-- > 0) o[k]++; return o;
  }
  function plan(st, v, n, pick) {   // n마리가 나올 차례 [{ type, n, kind }]. 졸개와 러너는 떼로, 나머지는 한 마리씩 떼 사이에 고르게. pick: 갈림길에서 고른 쪽
    const c = {}, el = []; for (const w of st.waves) if (!w.branch || w.branch === pick) for (const s of w.spawns) if (!s.kind) c[s.type] = (c[s.type] || 0) + s.count; else if (s.kind === 'elite') for (let i = 0; i < s.count && el.length < n; i++) el.push({ type: s.type, n: 1, kind: 'elite' });
    const o = split(n - el.length, v.mix || c), K = D.shieldCap; if (K && K.max > 0 && (!K.stages || K.stages.includes(st.id)) && o.shield > K.max) { o.grunt = (o.grunt || 0) + o.shield - K.max; o.shield = K.max; }
    const G0 = o.grunt || 0, R0 = o.runner || 0, one = [], q = []; let g = G0, r = R0;
    for (const k in o) if (k !== 'grunt' && k !== 'runner') for (let i = 0; i < o[k]; i++) one.push({ at: (i + 0.5) / o[k], p: { type: k, n: 1 } });
    el.forEach((p, i) => one.push({ at: (i + 0.5) / el.length, p }));
    while (g > 0 || r > 0) { const useG = r <= 0 || g > 0 && g / G0 >= r / R0, L = useG ? g : r, k = L < v.pack * 1.5 ? L : Math.round(v.pack); q.push({ type: useG ? 'grunt' : 'runner', n: k }); if (useG) g -= k; else r -= k; }
    const m = q.length; one.sort((a, b) => b.at - a.at).forEach(x => q.splice(Math.floor(x.at * m), 0, x.p)); return q;   // 뒤에서부터 끼워 자리가 밀리지 않게
  }
  window.RULES = { of, on, boss, plan, kindOf, test };
})();
