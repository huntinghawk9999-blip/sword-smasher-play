// 성장 곡선·칸 역할·보상 표·자동 모드 값 (기획안 '100스테이지·재화 시스템' 2026-12-21). 수치는 밸런스 세션 조정용 초안
// N = 전체 칸 번호(맵 k의 n칸 = (k-1)×100 + n). 모든 곡선이 N 하나로 계산돼서 맵을 늘려도 식은 그대로
window.GAME_PROG = {
  curves: {
    hp:    { base: 1,   rate: 1.03  },   // 적 기본 체력(gameplay.enemies)에 곱함
    dmg:   { base: 1,   rate: 1.012 },   // 적 공격 피해에 곱함
    gold:  { base: 30,  rate: 1.025 },   // 골드 기준값 G(N)
    power: { base: 100, rate: 1.028 },   // 권장 전투력(스테이지 선택 표시)
    steel: { base: 1,   step: 20 }       // STEEL(N) = 1 + ⌊N/20⌋
  },
  block: {    // 10칸 묶음 안 위치별 역할(1~10). 맵의 마지막 칸은 보스
    size: 10, mapSize: 100,
    roles: { 3: 'branch', 7: 'branch', 10: 'midboss' },   // 나머지 'normal'
    length: { normal: [2400, 3000], branch: [3000, 3600], midboss: 1600, boss: 1200 },   // midboss·boss는 공터 앞 동선
    arena: { midboss: 900, boss: 1000, width: 720 },   // 공터 길이·폭
    branchAt: 1000                                     // 갈림길: 1000에서 갈라져 1200 뒤(2200) 같은 동선으로
  },
  waveGrow: 0.04,   // 묶음 하나 오를 때마다 웨이브 마릿수 +4%
  kindMul: {        // 적 종류 배율(체력·피해·크기)
    elite:   { hp: 2,  dmg: 1.15, size: 1.15 },   // 보상 길 정예
    midboss: { hp: 4,  dmg: 1.3,  size: 1.35 },
    boss:    { hp: 30, dmg: 1.6,  size: 1.8 }
  },
  boss: { phase2At: 0.5, summon: { type: 'grunt', count: 6, from: 'sides' } },   // 체력 50%에서 졸개 소환(전용 패턴은 외형 확정 뒤)
  rewards: {  // gold는 G(N) 배수. steel: p 확률로 min~max / add: STEEL(N)+add 확정 / fixed: 고정. gear.rare: 희귀 이상 확률
    normal:     { gold: 1,   steel: { p: 0.2, min: 1, max: 2 }, gear: { p: 0.1, rare: 0 } },
    branchSafe: { gold: 1,   steel: { p: 0.2, min: 1, max: 2 }, gear: { p: 0.1, rare: 0 } },
    branchRich: { gold: 1.8, steel: { p: 0.4, min: 2, max: 4 }, chest: { p: 0.3, rare: 0.2 } },
    midboss:    { gold: 5,   steel: { add: 2 }, gear: { p: 1, rare: 0.35 }, seal: { first: 1 }, dia: { first: 30 } },   // dia: 묶음 첫 완주
    boss:       { gold: 20,  steel: { fixed: 15 }, gear: { first: 3 }, seal: { first: 10, repeat: 1, daily: 3 }, dia: { first: 300 } },
    firstClearGoldMul: 2
  },
  auto: { maxSkills: 2, grade: 'C', defaultSkills: ['H_LINE', 'DIAG'], interval: 0.8, nextDelay: 1.5 },   // interval: 자동 시전 사이 최소 초(스킬 쿨타임이 0.1초라 연타 방지) / 자동: 캐릭터 창에서 고른 제스처 2칸만, 등급 C. 패링은 수동
  atkBase: 10   // 장비 공격력 합 ÷ 10 = 플레이어 위력 배율(시작 장비 = ×1)
};
