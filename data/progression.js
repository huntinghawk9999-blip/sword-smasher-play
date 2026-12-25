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
  block: {
    devOpenMaps: true,   // 개발·테스트용: 다음 맵 1칸을 앞 맵 보스 없이 열어 둠(출시 전 false)    // 10칸 묶음 안 위치별 역할(1~10). 맵의 마지막 칸은 보스
    size: 10, mapSize: 100,
    roles: { 3: 'branch', 7: 'branch', 10: 'midboss' },   // 나머지 'normal'
    length: { normal: [2400, 3000], branch: [3000, 3600], midboss: 1600, boss: 1200 },   // midboss·boss는 공터 앞 동선
    arena: { midboss: 900, boss: 1000, width: 720 },   // 공터 길이·폭
    branchAt: 1000                                     // 갈림길: 1000에서 갈라져 1200 뒤(2200) 같은 동선으로
  },
  damage: {   // 데미지 식(docs/handoff/plans/damage-system-step.md, 치명타와 숫자는 confirmed-three.md 2장). on: false나 주소 ?dmg=0이면 전 식
    on: true, atkMin: 10,
    length: true,        // 손으로 그은 스킬에 길이 계수(CONFIG.length의 mul)를 곱함. AUTO·버튼·기본공격은 1
    burnMul: 0.3,        // 화상: 1초에 공격력 × 0.3
    reflectMul: 1,       // 화살 반사: 공격력 × 1
    defK: 100, hurtCap: 0.6,   // 받는 피해 = 적 피해 × 100 ÷ (100 + 방어력), 한 번에 최대 체력의 60%까지
    crit: true, critMul: 1.5, critBase: 0.05,   // 치명타: 스킬과 기본공격에만, 맞은 적마다 따로. false면 숫자 표시만 새것
    critGrade: { A: 0.10, S: 0.20 },            // 손으로 그은 스킬에만(AUTO·버튼·기본공격은 0)
    critRarity: { 2: 0.03, 3: 0.06, 4: 0.10 },  // 낀 무기의 등급
    nums: { max: 12, over: 4, perHit: 3, normal: ['#ffffff', 40], crit: ['#ffd24a', 56], hurt: ['#ffb070', 64] },   // 숫자 [색, 크기]. 화면에 max개까지. 한 번의 공격에 over마리 넘게 맞으면 perHit개만 보이고 나머지는 합계
    // 적 체력·공격력 곡선. curves.hp·curves.dmg 대신. [그 칸부터, 한 칸마다 곱하는 비율]. 700번째 칸까지 쉽게(오너 2026-12-23, docs/handoff/plans/stage-difficulty-700.md)
    hpRate:  [[1, 1.03],  [100, 1.004], [200, 1.0004], [700, 1.003], [800, 1.005], [900, 1.007]],
    dmgRate: [[1, 1.012], [100, 1.003], [200, 1.0008], [700, 1.003], [800, 1.005], [900, 1.007]],
    powerRate: [[1, 1.017], [100, 1.0015], [200, 1.0005], [700, 1.003], [800, 1.005], [900, 1.007]],   // 권장 전투력 곡선(표시만). curves.power 대신. 100칸까지는 칸마다 1.017배, 그 뒤는 적이 거의 세지지 않는 만큼만(오너 2026-12-23)
    power: { atk: 0.85, body: 0.15, body0: 126 },   // 전투력. 126 = 시작 장비의 체력 120 × 1.05
    pick: { calc: 1.15, onHit: 1.05 }   // 추천 장착을 고를 때만: 공격력·체력이 없는 반지와 화염 효과를 공격력 배율로 친 어림값
  },
  waveGrow: 0.04,   // 묶음 하나 오를 때마다 웨이브 마릿수 +4%
  kindMul: {        // 적 종류 배율(체력·피해·크기)
    elite:   { hp: 2,  dmg: 1.15, size: 1.15, knock: 0.5 },   // knock: 넉백 배율   // 보상 길 정예
    midboss: { hp: 4,  dmg: 1.3,  size: 1.35, knock: 0.5 },   // 클리어 규칙에서는 대장·보스의 hp·dmg 대신 data/rules.js의 midHp·midDmg·bigHp·bigDmg를 쓴다
    boss:    { hp: 30, dmg: 1.6,  size: 1.8,  knock: 0.1 }
  },
  boss: { phase2At: 0.5, summon: { type: 'grunt', count: 6, from: 'sides' },   // 체력 50%에서 2단계: 졸개 소환 + 패턴 1개 추가
    order: { p1: ['slash', 'slam'], p2: ['slash', 'volley', 'slam'] },        // 패턴 순환(1단계 / 2단계)
    attacks: {   // 모두 예고가 있음. enemyAttack.default 위에 덮어씀
      slash:  { range: 70, hitTol: 40, windup: 54 / 60, active: 12 / 60, recover: 39 / 60, cooldown: 36 / 60, damage: 9 },   // 패링 가능: 큰 베기(붉은 호 예고)
      volley: { kind: 'projectile', hold: 640, windup: 54 / 60, recover: 54 / 60, cooldown: 36 / 60, damage: 6, count: 3, spread: 16,   // 패링 가능: 화살 3발 부채꼴(반사됨)
                projectile: { speed: 700, radius: 18, life: 2.2, cutBySkill: true, cutByBasic: false } },
      slam:   { kind: 'slam', range: 160, windup: 84 / 60, recover: 60 / 60, cooldown: 48 / 60, damage: 16, radius: 230, breakPct: 0.05 }   // 패링 불가: 캐릭터 자리 범위 내려찍기. 예고 중 최대 체력 5% 피해·띄우기·경직이면 끊김
    } },
  rewards: {  // gold는 G(N) 배수. steel: p 확률로 min~max / add: STEEL(N)+add 확정 / fixed: 고정. gear.rare: 희귀 이상 확률
    normal:     { gold: 1,   steel: { p: 0.2, min: 1, max: 2 }, gear: { p: 0.1, rare: 0 } },
    branchSafe: { gold: 1,   steel: { p: 0.2, min: 1, max: 2 }, gear: { p: 0.1, rare: 0 } },
    branchRich: { gold: 1.8, steel: { p: 0.4, min: 2, max: 4 }, chest: { p: 0.3, rare: 0.2 } },
    midboss:    { gold: 5,   steel: { add: 2 }, gear: { p: 1, rare: 0.35 }, seal: { first: 1 }, dia: { first: 30 } },   // dia: 묶음 첫 완주
    boss:       { gold: 20,  steel: { fixed: 15 }, gear: { first: 3 }, seal: { first: 10, repeat: 1, daily: 3 }, dia: { first: 300 } },
    firstClearGoldMul: 2
  },
  // 인게임 최하단 4슬롯. type: skill(id=제스처) | item(id=items 키) | empty. 순서·종류를 여기서만 바꾸면 된다
  slots: {
    layout: [ { type: 'skill', id: 'LINE' }, { type: 'skill', id: 'CIRCLE' }, { type: 'skill', id: 'V' }, { type: 'skill', id: 'ZIG' } ],   // 2026-12-22: 직선·원·꺾임·지그재그. 예전 ㅡ(가로베기)·/(참격)는 스킬만 보관
    potionBtn: { id: 'potion', x: 40, y: 1440, w: 110, h: 110 },   // 회복약: 긋는 영역(y 1560~) 밖 왼쪽 작은 버튼
    tapGrade: 'C',            // 슬롯을 눌러 시전하면 C 등급(손으로 그리면 속도에 따라 D~S)
    bar: { y: 2120, h: 150, gap: 20, side: 40, space: 28 },   // 논리 px(1080×2340). 홈 인디케이터 위 70px 여백
    dotIdleAlpha: 0.25,       // 기준점(흰 점): 손을 떼고 공격 예고도 없을 때 투명도
    items: { potion: { name: '회복약', sym: '+', heal: 0.3, cooldown: 8, perRun: 2 } }   // 출격마다 perRun개
  },
  auto: { maxSkills: 2, grade: 'C', defaultSkills: ['LINE', 'CIRCLE'], interval: 0.8, nextDelay: 1.5, speed: { mul: 2, back: 1.5 }, wake: { retry: 30, gap: 5 },
    save: { idle: 180, wait: 84, maxStep: 0.5, haltMin: 10, fallMax: 5, cardMin: 60, cardTime: 5 } },   // 절전: 저절로 켜지는 초, 계산 사이 쉬는 밀리초(그리는 신호까지 더해 1초에 약 10번), 한 번에 넘기는 최대 초, 멈춤으로 보는 초, 같은 칸 연속 쓰러짐 알림, 얻은 것 판을 띄우는 최소 초와 떠 있는 초
  // speed: 2배속 배율과, 손을 뗀 뒤 다시 2배가 되기까지의 초 / wake: 잠금 막기가 거절된 뒤 다시 청하는 초, 청하는 최소 간격 / interval: 자동 시전 사이 최소 초(스킬 쿨타임이 0.1초라 연타 방지) / 자동: 캐릭터 창에서 고른 제스처 2칸만, 등급 C. 패링은 수동
  atkBase: 10,  // 장비 공격력 합 ÷ 10 = 플레이어 위력 배율(시작 장비 = ×1)
  upgrade: {    // 장비 강화: 골드(주 소모처). +5·+10에서 다음 단계로 갈 때 강철 조각 돌파(× 등급). 단계마다 공격력·HP +10%
    max: 15, statPer: 0.1, goldBase: 60, goldRate: 1.22, breaks: { 5: 10, 10: 30 },
    salvage: { 1: 5, 2: 15, 3: 40, 4: 100 },   // 분해 → 강철 조각(등급별)
    promoteSeal: { 1: 2, 2: 5, 3: 15 }          // 승급: 보스 인장으로 같은 부위 한 등급 위 장비로 바꿈(강화 단계 유지)
  },
  shop: [   // 상점·보스 인장 교환소(뽑기 화면). cur: gold|seal
    { name: '일반 장비 1개', rarity: 1, cur: 'gold', cost: 600 },
    { name: '희귀 장비 1개', rarity: 2, cur: 'gold', cost: 2500 },
    { name: '영웅 장비 1개', rarity: 3, cur: 'seal', cost: 10 },
    { name: '전설 장비 1개', rarity: 4, cur: 'seal', cost: 40 }
  ]
};
