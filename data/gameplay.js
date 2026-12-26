/* =====================================================================
   스워드스매셔 — 게임플레이 데이터 (제스처·자동 조준·스킬·무기·장비·스킨·월드 연출)
   밸런싱은 이 파일만 고친다. index.html CONFIG는 입력·레이아웃·적·웨이브 등 기존 수치.
   JSON이 아니라 JS인 이유: index.html을 file://로 바로 열면 fetch(JSON)가 막힌다.
   좌표 단위: 논리 px(1080×2340). 각도: 도(°).
   ===================================================================== */
window.GAME_DATA = {
  // ---------- 제스처 인식 (손을 뗄 때 1회 판정) ----------
  gestures: {
    minLength: 140,            // 경로 길이 이 미만이면 FAIL('짧음')
    circle: {
      minRotationDeg: 260,     // 누적 회전각(부호 무시) 이상
      maxClosure: 0.5,         // 시작-끝 거리 / 바운딩박스 긴 변 이하 (닫힌 정도)
      minAspect: 0.4,          // 바운딩박스 짧은 변 / 긴 변 이상 (납작한 원 거절)
      minDiam: 90, maxDiam: 900
    },
    line: {
      anyAngle: true,          // 2026-12-22: 가로·세로·사선 모두 같은 직선(방향은 시작점→끝점)
      minStraightness: 0.82,   // 순변위 / 경로 길이 이상이면 직선
      minNet: 160              // 순변위 최소
    },
    horizontal: { maxAngle: 27 },              // |수평 대비 각| ≤ 27° → H_LINE  (밸런스 2026-12-19: 22→27, 거친 ㅡ(±20°+끝갈고리) 정답률 92→95%+)
    diag: { minAngle: 28, maxAngle: 68, allowBackslash: true },  // '\'도 DIAG로 받을지 (밸런스 2026-12-19: minAngle 25→28, ㅡ 상한과 사각지대 없이 맞물리게)
    onFail: 'feedback',        // 'feedback' = 패드에 실패 표시 / 'ignore' = 조용히 무시
    shapes: true,              // 직선·원이 아닌 획은 꺾임(V)·지그재그(ZIG) 인식기로 다시 봄(2026-12-22)
    labels: {                  // 화면 표시용
      LINE:   { icon: '/',  color: '#ffd24a' },
      V:      { icon: 'V',  color: '#9be37a' },
      ZIG:    { icon: 'Z',  color: '#b48cff' },
      H_LINE: { icon: 'ㅡ', color: '#7fd8ff' },
      DIAG:   { icon: '/',  color: '#ffd24a' },
      CIRCLE: { icon: 'o',  color: '#ff7ae0' },
      FAIL:   { icon: '×',  color: '#ff6a6a' }
    },
    failText: { short: '너무 짧아요', vertical: '세로선은 없어요', ambiguous: '모양이 애매해요', backslash: '역사선(\\)은 꺼져 있어요', cooldown: '쿨타임' }
  },

  // ---------- 자동 조준 ----------
  targeting: {
    tierRank: { boss: 3, elite: 2, normal: 1 },
    // 위에서부터 비교. order: desc=클수록 강함, asc=작을수록 우선. tieOnly=true면 현재 타깃과 비교할 때 쓰지 않음(왔다 갔다 방지)
    criteria: [
      { key: 'tier',     order: 'desc' },
      { key: 'maxHp',    order: 'desc' },      // 'hp'(남은 HP)로 바꿀 수 있음
      { key: 'distance', order: 'asc', tieOnly: true }
    ],
    range: 1400,               // 플레이어로부터 최대 거리
    minY: 150,                 // 이 y보다 위(화면 밖·HUD 뒤)면 조준 안 함
    markerLerp: 18,            // 조준 마크 이동 속도(클수록 빠름)
    noTargetAim: { x: 540, y: 700 }   // 적이 없을 때 헛스윙 방향
  },

  // ---------- 스킬 (판정 형태별 공통 인터페이스) ----------
  // shape: sweep(가로 띠) | line(선분, 관통) | circle(원)
  // origin: target(타깃 중심) | player(플레이어 중심)
  // breaks: 방패병 방향 중 이 스킬이 깨는 것 (h=↔ ㅡ, d=⤢ /, v=○ o)
  skills: {
    // 위력·쿨타임·넉백·히트스톱·방패 파훼. 판정 영역(모양·크기)은 무기의 hitbox가 정한다. launch: 띄우기 세기
    sword_sweep: { name: '가로베기', mul: 1.0, cooldown: 0.1,  knock: 110, hitstop: 45, breaks: ['h'] },
    sword_slash: { name: '참격',     mul: 1.3, cooldown: 0.1,  knock: 130, hitstop: 50, breaks: ['d'] },
    sword_thrust: { name: '발도섬광', mul: 1.6, cooldown: 0.16, knock: 60, hitstop: 50, breaks: ['h', 'd'], thrust: true },   // 방패: 가로베기(h)·참격(d)이 슬롯에서 빠져 찌르기가 둘 다 깸   // 가안(위력·쿨타임·넉백은 창 찌르기 값). 판정·전진은 GD.thrust
    sword_upper: { name: '올려베기', mul: 1.5, cooldown: 0.25, knock: 60,  hitstop: 60, breaks: ['v'], launch: 950 },
    spear_sweep: { name: '휩쓸기',   mul: 0.9, cooldown: 0.14, knock: 90,  hitstop: 40, breaks: ['h'] },
    spear_thrust:{ name: '찌르기',   mul: 1.6, cooldown: 0.16, knock: 170, hitstop: 50, breaks: ['d'] },
    // 기본공격(자동 발동·광역): 범위·모양은 무기 basic에. 속도 등급은 basicAttack.grade로 고정
    // 검 기본공격 3단(기본공격 3단 기획 확정 2026-12-20). knock = 넉백 거리(px, knockScale 적용 전), bounceMul = 방패 튕김 넉백 배율
    sword_basic1: { name: '발도 우로베기', mul: 0.40, knock: 50,  hitstop: 20, breaks: [] },
    sword_basic2: { name: '좌로베기',      mul: 0.40, knock: 50,  hitstop: 20, breaks: [] },
    sword_basic3: { name: '회전베기',      mul: 0.80, knock: 100, hitstop: 60, breaks: [], bounceMul: 1.5 },
    spear_basic: { name: '기본 찌르기', mul: 0.55, cooldown: 1.73, knock: 60, hitstop: 20, breaks: [] },
    spear_whirl: { name: '회전창',   mul: 1.1, cooldown: 0.45, knock: 70,  hitstop: 50, breaks: ['v'] }
  },

  // ---------- 무기: 제스처 → 스킬 매핑 + 무기 배율 ----------
  weapons: {
    // hitbox[제스처]: 패드에 실제로 그린 궤적 모양을 그대로 키워 만든 판정 띠. 같은 제스처라도 무기마다 범위·모양이 다르다
    //   length: 궤적 긴 쪽을 이 길이(px)로 맞춤(원형은 지름) / width: 띠 두께 / offset: 캐릭터 앞 거리(원형은 캐릭터 중심)
    //   angle: 궤적 추가 회전(°) / duration: 판정 지속(초) / hits: 같은 적을 스윙당 몇 번 / hitInterval: 다단히트 간격(초)
    sword: { name: '검', powerMul: 1.0, color: '#cfe8ff', gestureMap: { H_LINE: 'sword_sweep', DIAG: 'sword_slash', CIRCLE: 'sword_upper' },
      // basicCombo: 기본공격 콤보(다음 타 호 안에 적이 있으면 자동 발동, 1→2→3→1)
      //   arc: from/to = 바라보는 방향 기준 각도(°, +=화면 시계), dir cw|ccw, rIn~rOut 고리, curve = 칼날 진행 곡선, bladeWidth = 이펙트 띠 폭
      //   timing: windup(선딜)·active(판정)·recovery(후딜) 초, next = 이 타 시작 → 다음 타 시작 최소 간격
      //   resetAfter: 후딜 끝부터 이 시간 안에 다음 타가 안 나오면 1타로 / feel.vib·shake: 이 타 적중 시만(없으면 0)
      basicCombo: {
        resetAfter: 1.2, resetOnHurt: false,
        cycle: [
          { id: 'drawSlashR', skill: 'sword_basic1',
            arc: { kind: 'arc', from: -80, to: 80, dir: 'cw', rIn: 40, rOut: 280, bladeWidth: 46, curve: 'easeOutQuad' },
            timing: { source: 'data', windup: 0.12, active: 0.10, recovery: 0.18, next: 1.0 }, hits: 1, hitInterval: 0,
            fx: { color: '#e8f4ff', width: 46, trail: 0.35, life: 0.14 } },
          { id: 'slashL', skill: 'sword_basic2',
            arc: { kind: 'arc', from: 80, to: -80, dir: 'ccw', rIn: 40, rOut: 280, bladeWidth: 46, curve: 'easeOutQuad' },
            timing: { source: 'data', windup: 0.10, active: 0.10, recovery: 0.20, next: 1.1 }, hits: 1, hitInterval: 0,
            fx: { color: '#e8f4ff', width: 46, trail: 0.35, life: 0.14 } },
          { id: 'spin', skill: 'sword_basic3',
            arc: { kind: 'arc', from: -90, to: 270, dir: 'cw', rIn: 0, rOut: 360, bladeWidth: 64, curve: 'easeOutQuad' },
            timing: { source: 'data', windup: 0.20, active: 0.24, recovery: 0.36, next: 1.8 }, hits: 1, hitInterval: 0,
            fx: { color: '#fff4c8', width: 64, trail: 0.35, life: 0.18 }, feel: { vib: 12, shake: 4 } }
        ]
      },
      // sheath: 대태도 발도·납도. drawOn = 칼집 상태에서 이 타가 나가면 발도 / drawSplit = 선딜 안 잡기·뽑기(합 = 1타 windup)
      //   sheatheTime: 납도 시간(3타는 후딜 안에 포함) / cancelSheathe: 납도 중 적이 오면 바로 발도
      // parry: 근접 패링 창 = 판정 시작 pre ms 전 ~ 판정 끝, 퍼펙트 = 판정 시작 perfectPre ms 전 ~ perfectPost ms 후, 방향 허용 ±dirTol°
      //   성공: 적 경직 stun초(elite eliteStun) + 넉백 knock px, 반격창 counterTime초 동안 그 적에게 스킬 위력 ×counterMul·방패 무시, 화살 반사 피해 ×reflectMul
      //   perfect: 퍼펙트일 때 덮어쓰는 값(반사 화살 관통 pierce)
      parry: { pre: 240, perfectPre: 75, perfectPost: 30, dirTol: 50, stun: 0.8, eliteStun: 0.5, knock: 120, counterTime: 1.0, counterMul: 1.5, reflectMul: 2.0,
               perfect: { stun: 1.2, knock: 160, counterMul: 2.0, pierce: 1 } },
      sheath: { hand: 'left', drawOn: 0, drawSplit: [0.05, 0.07], sheatheAfter: ['comboEnd', 'reset', 'skillIdle'], sheatheTime: 0.24, cancelSheathe: true },
      hitbox: {
        H_LINE: { length: 520, width: 120, offset: 170, angle: 0, duration: 0.12, hits: 1, hitInterval: 0.1 },
        DIAG:   { length: 560, width: 100, offset: 160, angle: 0, duration: 0.12, hits: 1, hitInterval: 0.1 },
        CIRCLE: { length: 400, width: 110, offset: 0,   angle: 0, duration: 0.2,  hits: 2, hitInterval: 0.1 }
      } },
    // 창: basicCombo 없음 → basic(단일 부채꼴)을 1타 콤보로 변환해 사용(창 3단 수치는 가안이라 미적용)
    spear: { name: '창', powerMul: 1.0, color: '#ffe0a0', gestureMap: { H_LINE: 'spear_sweep', DIAG: 'spear_thrust', CIRCLE: 'spear_whirl' },
      parry: { pre: 240, perfectPre: 50, perfectPost: 25, dirTol: 40, stun: 0.9, eliteStun: 0.5, knock: 160, counterTime: 1.0, counterMul: 1.8, reflectMul: 2.0,
               perfect: { stun: 1.2, knock: 200, counterMul: 2.2, pierce: 1 } },
      basic: { skill: 'spear_basic', shape: 'sector', radius: 360, arcDeg: 100, windup: 0.1, duration: 0.1, hits: 1 },
      hitbox: {
        H_LINE: { length: 680, width: 70,  offset: 230, angle: 0, duration: 0.14, hits: 1, hitInterval: 0.1 },
        DIAG:   { length: 760, width: 60,  offset: 280, angle: 0, duration: 0.1,  hits: 1, hitInterval: 0.1 },
        CIRCLE: { length: 520, width: 90,  offset: 0,   angle: 0, duration: 0.3,  hits: 3, hitInterval: 0.09 }
      } }
  },

  // ---------- 장비: 효과 목록 (trigger별 공통 훅) ----------
  // trigger 'calc'  : 위력 계산 시 조건 충족하면 powerMul 곱함. cond: comboGte / targetTier
  // trigger 'onHit' : 맞힐 때 상태이상 부여. status: burn(dps, dur)
  equipment: {
    fire_charm:  { name: '화염 부적',   effects: [{ trigger: 'onHit', status: 'burn', dps: 3, dur: 2.0 }] },
    hunter_ring: { name: '사냥꾼 반지', effects: [{ trigger: 'calc', cond: { comboGte: 10 }, powerMul: 1.2 }] }
  },

  // ---------- 새 적 도트: 보이는 그림만 바꾼다. 맞는 범위(r), 공격 거리, 수치는 그대로. 이 묶음을 지우면 예전 그림으로 돌아간다 ----------
  // zones: '맵:구역' → 종류마다 쓸 그림(대장은 cap_종류). 없는 종류는 예전 그림
  // pics: scale 배율(정수) · sole 발바닥 아래 줄 · top 머리(무기) 꼭대기 줄 · cx 두 발의 가운데 칸 · feet 두 발의 너비(그림자와 발밑 체력 줄) · back 뒷발이 앞발보다 올라간 칸
  //   움직임이 오면 walk: { n: 장수, fps } 를 적고 assets/sprites/enemies/<이름>_walk.webp(정사각 칸을 가로로 이은 그림, 정지 그림과 같은 칸 크기)를 둔다
  // chest: 대장만. 흑련의 공격이 맞는 범위를 발에서 이 높이까지 위로 늘인다(폭은 지금 맞는 반지름 그대로) · edge: 정예 졸개의 몸 둘레 테두리 [굵기, 색]. 크림색이 밝은 길과 섞이지 않게 바깥에 어두운 선 2
  // hit: 졸개만. 적 좌표 하나에 더해 맞는지 볼 자리 [x, y](적 좌표에서). 반지름, 공격 거리, 체력은 그대로. 지우면 좌표 하나로 돌아간다
  // tip: 쏘는 것과 조준선이 시작하는 자리(붓끝) [칸, 줄]. 맞는 길과 시간은 그대로
  // shield: 방패병만 { at: [칸, 줄] 방패 앞면의 가운데, size: 금의 크기(칸), crack: 금의 색 }. crack이 없으면 짙은 남색에 흰 테
  // foot: 적 좌표에서 발까지 · bar: 대장 머리 위 체력 줄 너비와, 머리가 화면 위로 나갔을 때 머무는 높이
  enemyDots: { foot: 40, bar: { w: 300, minY: 285 }, edge: [[8, '#2a1c12'], [6, '#fff2c0']],
    zones: {
      'map02:machi':  { grunt: 'thug', runner: 'courier', brute: 'big_rice', cap_grunt: 'thug_boss', cap_runner: 'courier_boss' },
      'map02:canal':  { grunt: 'boatman', runner: 'diver', archer: 'hat_archer', brute: 'big_mallet' },
      'map02:yukaku': { grunt: 'ronin', runner: 'mask_runner', archer: 'mask_archer', brute: 'big_mask' },
      'map02:roof':   { grunt: 'hood_grunt', runner: 'sickle', archer: 'hood_archer', brute: 'big_hood' },
      'map01:f_bamboo': { grunt: 'bandit', runner: 'wolf' },   // 숲 앞 50칸(101~150). 값: art/enemies/forest_game_values.md
      'map01:f_cedar':  { grunt: 'bandit', runner: 'wolf' },
      'map01:f_stream': { grunt: 'moss_guard', runner: 'shade_wolf', archer: 'thorn_archer', shield: 'bark_shield' },   // 숲 뒤 50칸(151~200). 값: art/enemies/moss_guard/dot, shade_wolf/dot, thorn_archer/dot, bark_shield/dot의 game_values.md
      'map01:f_deep':   { grunt: 'moss_guard', runner: 'shade_wolf', archer: 'thorn_archer', shield: 'bark_shield' }
    },
    pics: {
      thug:         { scale: 1, sole: 193, top: 13, cx: 104, feet: 96, back: 14 },
      courier:      { scale: 1, sole: 248, top: 87, cx: 94, feet: 110, back: 9 },
      big_rice:     { scale: 1, sole: 249, top: 13, cx: 129, feet: 104, back: 18 },
      boatman:      { scale: 1, sole: 193, top: 15, cx: 104, feet: 96, back: 14 },
      diver:        { scale: 1, sole: 248, top: 100, cx: 106, feet: 96, back: 12 },
      hat_archer:   { scale: 1, sole: 248, top: 58, cx: 124, feet: 96, back: 16 },
      big_mallet:   { scale: 1, sole: 248, top: 12, cx: 140, feet: 104, back: 14 },
      ronin:        { scale: 1, sole: 248, top: 63, cx: 139, feet: 96, back: 15 },
      mask_runner:  { scale: 1, sole: 248, top: 99, cx: 113, feet: 96, back: 13 },
      mask_archer:  { scale: 1, sole: 248, top: 55, cx: 119, feet: 96, back: 6 },
      big_mask:     { scale: 1, sole: 253, top: 12, cx: 136, feet: 104, back: 16 },
      hood_grunt:   { scale: 1, sole: 248, top: 56, cx: 135, feet: 96, back: 17 },
      sickle:       { scale: 1, sole: 249, top: 99, cx: 112, feet: 110, back: 12 },
      hood_archer:  { scale: 1, sole: 247, top: 68, cx: 133, feet: 96, back: 20 },
      big_hood:     { scale: 1, sole: 248, top: 10, cx: 139, feet: 110, back: 18 },
      bandit:       { scale: 1, sole: 248, top: 69, cx: 136, feet: 68, back: 6 },
      wolf:         { scale: 1, sole: 248, top: 101, cx: 177, feet: 74, back: 6, hit: [[-5, -42], [-55, -62], [-100, -85]] },   // cx는 두 앞발의 가운데(몸은 왼쪽 위로 뻗음). hit: 머리, 등, 엉덩이(오너 확정 2026-12-25)
      moss_guard:   { scale: 1, sole: 248, top: 57, cx: 137, feet: 76, back: 13 },   // top은 창끝(투구 꼭대기는 67). 그림의 맨 아래(251)는 창 자루 끝이라 sole은 신발에 맞춘다
      shade_wolf:   { scale: 1, sole: 248, top: 100, cx: 130, feet: 74, back: 40 },   // 러너. 맞는 점은 하나(베기 폭 130을 전제로 오너가 정함)
      thorn_archer: { scale: 1, sole: 248, top: 68, cx: 116, feet: 63, back: 17 },   // 가시 활잡이(오너 확정 2026-12-26). top은 두건 꼭대기. 화살은 다른 궁수처럼 몸 가운데에서 나간다
      bark_shield:  { scale: 1, sole: 248, top: 12, cx: 132, feet: 90, back: 17, shield: { at: [133, 155], size: 190, crack: '#cda06c', sign: 8 } },   // 나무껍질 방패병(오너 확정 2026-12-25). sign: 막는 방향 표시의 가운데를 머리 꼭대기에서 이만큼 아래(투구 위)에. 없으면 머리 위 44
      thug_boss:    { scale: 2, sole: 247, top: 13, cx: 133, feet: 100, back: 22, chest: 266 },
      courier_boss: { scale: 2, sole: 248, top: 19, cx: 138, feet: 86, back: 16, chest: 222 },
      seolsong:     { scale: 2, sole: 251, top: 39, cx: 143, feet: 82, back: 19, chest: 300, walk: { n: 8, fps: 8 } },   // top은 걷는 그림의 가장 높은 장(정지 도트는 40). walk: 걷는 그림 seolsong_walk.webp(8장). 멈추면 정지 도트
      moran:        { scale: 2, sole: 251, top: 20, cx: 166, feet: 70, back: 8, chest: 300 },
      uryu:         { scale: 2, sole: 251, top: 11, cx: 123, feet: 90, back: 12, chest: 300 },   // top은 우산 꼭대기(정수리는 42)
      changpo:      { scale: 2, sole: 251, top: 11, cx: 142, feet: 100, back: 5, chest: 300 },   // top은 닻 꼭대기(정수리는 42)
      hyeonwol:     { scale: 2, sole: 253, top: 2, cx: 119, feet: 60, back: 2, chest: 300 },   // top은 활의 위 끝(정수리는 61)
      chuguk:       { scale: 2, sole: 253, top: 48, cx: 130, feet: 80, back: 2, chest: 300 },   // 저울대와 쇠추, 접시는 맞는 폭에 넣지 않는다
      deunghwa:     { scale: 2, sole: 253, top: 44, cx: 123, feet: 76, back: 1, chest: 300 },   // top은 삿대의 굽은 끝(정수리는 47)
      nagaeng:      { scale: 2, sole: 253, top: 26, cx: 167, feet: 136, back: 22, chest: 300 },   // top은 세운 칼끝(정수리는 58). 뻗은 칼은 맞는 폭에 넣지 않는다
      eoksae:       { scale: 2, sole: 253, top: 17, cx: 158, feet: 120, back: 1, chest: 300 },   // top은 가운데 창끝. 날리는 머리는 맞는 폭에 넣지 않는다
      meoru:        { scale: 2, sole: 254, top: 4, cx: 128, feet: 86, back: 2, chest: 300, tip: [200, 214] },   // top은 바구니에 든 잎의 끝(정수리는 46). 바구니와 대롱은 맞는 폭에 넣지 않는다. tip은 대롱 끝
      jagwi:        { scale: 2, sole: 254, top: 23, cx: 128, feet: 86, back: 10, chest: 300 },   // top은 비녀로 꽂은 먹칼의 끝(정수리는 44). 톱은 맞는 폭에 넣지 않는다
      iri:          { scale: 2, sole: 253, top: 105, cx: 130, feet: 110, back: 1, chest: 200 },   // 한쪽 무릎을 꿇은 그림이라 키가 낮고, 맞는 높이도 낮다
      yeoul:        { scale: 2, sole: 253, top: 43, cx: 128, feet: 84, back: 5, chest: 300 },   // 왼쪽으로 뻗은 피리는 맞는 폭에 넣지 않는다
      eoseureum:    { scale: 2, sole: 253, top: 37, cx: 128, feet: 84, back: 8, chest: 300, tip: [45, 240] },   // top은 갓의 꼭대기. 붓과 갓의 테는 맞는 폭에 넣지 않는다
      supjigi:      { scale: 2, sole: 253, top: 43, cx: 128, feet: 90, back: 2, chest: 300 }   // 200칸 큰 보스. 빗장은 맞는 폭에 넣지 않는다
    },
    // 새 도트가 아직 없는 보스: 옛 그림을 임시로 키우고 가슴까지 맞게 한다(오너 확정 2026-12-24, 25). 새 도트가 들어온 칸은 저절로 쓰지 않는다. 맞는 반지름, 공격 거리, 체력은 그대로
    // maps: 작은 보스를 키울 맵. 지금 쓰는 칸은 숲의 고비(160, 170), 반디(185, 195) 네 칸 · chest: 발에서 키의 이 비율까지 맞는다
    // boss: 큰 보스는 칸마다 따로. 100칸 임시 보스는 키 456(백련을 켜면 쓰지 않는다). 200칸은 숲지기의 도트가 들어올 때까지 예전 크기
    // 값은 pics와 같고, 칸은 그림을 64칸으로 본 것. 키는 졸개·덩치 378, 러너 304(옆으로 긴 그림이라 더 키우면 길을 덮는다), 궁수 364. 가장 큰 졸개는 241
    old: { maps: ['map02', 'map01'], chest: 0.6, boss: { 'map02:100': { scale: 456 / 54, sole: 59, top: 5, cx: 32, feet: 29, back: 2 } }, pics: {
      grunt:  { scale: 7, sole: 59, top: 5, cx: 32, feet: 29, back: 2 }, brute: { scale: 7, sole: 59, top: 5, cx: 32, feet: 29, back: 2 },
      runner: { scale: 8, sole: 51, top: 13, cx: 34, feet: 26, back: 4 }, archer: { scale: 6.125, sole: 59.5, top: 0, cx: 32, feet: 36, back: 2 }
    } } },

  // ---------- 스킨: 외형만. 성능 키가 있으면 로더가 지우고 경고한다 ----------
  skins: {
    default: { name: '기본', sprite: 'hero', filter: 'none' },
    crimson: { name: '진홍', sprite: 'hero', filter: 'hue-rotate(140deg) saturate(1.4)' }
  },

  // ---------- 빌드 프리셋 (타이틀에서 탭으로 순환) ----------
  builds: [
    { weapon: 'sword', equipment: ['fire_charm', 'hunter_ring'], skin: 'default' },
    { weapon: 'spear', equipment: ['fire_charm', 'hunter_ring'], skin: 'default' },
    { weapon: 'sword', equipment: [], skin: 'crimson' },
    { weapon: 'spear', equipment: [], skin: 'crimson' }
  ],

  // ---------- 기본공격 공통 ----------
  knockScale: 2.0,   // 모든 공격 넉백 거리 배율(2026-12-20 1.0→2.0). 개별 knock 값은 그대로 두고 여기서 일괄 조정
  // 타격감 P0(타격감 기획): 히트스톱은 합산 대신 최대값, 끝난 지 chainWindow 안 재발생은 chainMul배, 1회 상한 cap(S등급 capS)
  //   knock: 넉백 시간 T = clamp(t0 + 거리/perPx, tMin, tMax)초, easeOutCubic, 거리 상한 max, 맞는 중 재피격은 max(남은, 새) + 남은×restack
  //   basic: 기본공격 적중 진동·떨림 0(타별 feel만), 처치 진동 killVib / audio: 마스터 컴프레서·동시 발음 상한·피치 흔들기
  feel: {
    hitstop: { cap: 110, capS: 120, chainWindow: 0.12, chainMul: 0.6 },
    knock: { t0: 0.16, perPx: 1000, tMin: 0.18, tMax: 0.40, max: 360, restack: 0.2 },
    basic: { killVib: 9 },
    audio: { compThreshold: -18, compRatio: 4, compAttack: 0.003, compRelease: 0.12, maxVoices: 12, voiceLife: 0.3, pitchJitter: 0.04 }
  },
  // skillWait: 기본공격을 휘두르는 중에 쓴 스킬은 그 동작이 끝난 틈에 나간다. 담아 두는 수(가안 2). 0이면 스킬이 동작을 끊는다(전 방식, skillCancelsWindup)
  basicAttack: { enabled: true, aim: 'target-in-area', skillWait: 2, skillCancelsWindup: true, grade: 'C', showArea: 'engaged' },
  // 기본공격 카메라 밀기·복귀(가안 2026-12-22, 기획 B안). 그리기 전용·실제 시간. push/zoom/ret는 [헛스윙, 적중], 3타는 밀기 없이 살짝 물러남
  camKick: { lead: 0.04, pushTime: 0.06, margin: 160, maxPush: 80, zoomMin: 0.96, zoomMax: 1.08, repeatWin: 0.8, repeatMul: 0.5, autoMul: 0.6, levels: [1, 0.5, 0],
    hits: [{ pull: -12, push: [30, 46], zoom: [1.02, 1.04], ret: [0.20, 0.28] }, { pull: 0, push: [16, 16], zoom: [1, 1], ret: [0.16, 0.20] }, { pull: 0, push: [0, 0], zoom: [0.97, 0.97], ret: [0.20, 0.24] }],
    thrust: { pull: -18, push: [44, 72], zoom: [1.03, 1.06], ret: [0.24, 0.32] } },   // 발도 후 찌르기(B안 가안 그대로): 발도 동안 당김 → 찌르기 밀기 [헛스윙, 적중]

  // ---------- 이동 (방향키 = 카메라/월드 이동, 캐릭터 화면 좌표는 고정) ----------
  // 발도 후 찌르기(가안). range: 칼끝 판정 [시작, 끝](px, 캐릭터 기준) · width: 판정 폭 · hits: 적마다 맞는 횟수(관통)
  //   dash: 찌를 때 전진 거리(화면 px, 배경이 움직이는 양. 적 기준으로는 × groundLock 0.4라 판정 끝은 600+120=720) · dashTime: 전진에 걸리는 시간(초) · tail: 전진 뒤 판정 유지(초) · drawTime: 발도 시간(초, 이미 뽑았으면 0)
  //   draw: 발도 판정 — mul 찌르기 위력 대비 데미지(0이면 맞았는지만 기록, 숫자 하나로 켜짐) · from 발도 진행도 이 값부터 판정 · knock 넉백 · hitstop · breaks 방패 파훼
  //   발도 범위는 기본공격 1타(발도 우로베기) 호를 그대로 씀
  // 확정된 셋(docs/handoff/plans/confirmed-three.md)의 스위치. 1 켬, 0 끔. 하나를 꺼도 나머지는 그대로. 시험용 주소 ?hit3=wide:0,fly:0
  hit3: { wide: 1, fly: 1 },   // wide: 발도섬광의 폭을 thrust.wide로(끄면 thrust.width) · fly: 날아가 치기
  // 날아가 치기: 스킬·기본공격으로 쓰러진 적이 주인공 반대쪽으로 dist(px)를 time(초) 동안 날아가며, 적의 크기 × 1.35 + pad 안에 닿은 적을 공격력 × mul로 한 번 친다. knock 넉백
  fly: { dist: 260, time: 0.15, pad: 20, mul: 0.5, knock: 40 },
  thrust: { range: [60, 600], width: 70, wide: 130, hits: 1, dash: 300, dashTime: 0.12, tail: 0.06, drawTime: 0.12,
            draw: { mul: 0, from: 0, knock: 0, hitstop: 20, breaks: [] } },
  move: {
    speed: 300,        // 방향키 최대 이동 속도(월드 px/s)
    curve: 1.5,        // 크기 곡선: 출력 = 크기^curve (살짝 밀면 천천히)
    edgeMargin: 80,    // 길 가장자리 여유(월드 px)
    maxBack: 300,      // 최대 진행도 대비 후진 허용 거리
    arriveTol: 40,     // 끝점 도착 판정 거리
    faceMove: true     // 조준 대상이 없으면 이동 방향으로 몸을 돌림
  },

  // ---------- 한 손가락 입력: 플로팅 방향키 ↔ 롱프레스 제스처 ----------
  input: {
    padHeight: 620,      // 트랙패드 세로 길이(논리 px, 하단 홈 인디케이터 위). 줄이면 전투 화면이 그만큼 커진다
    // 제스처 시전 방향·위치 = 패드 정중앙 흰 점 기준 제스처 중심의 상대 위치
    //   mode: 'pad-relative' | 'face'(예전 방식: 조준 방향) / deadzone: 이 비율(중심~패드 짧은 반폭) 안에서 그리면 예전 방식
    //   reachMul: 선 제스처 최대 시전 거리 = 무기 hitbox.offset × 이 값 / circleMaxOffset: 원 제스처 최대 중심 이동(px)
    cast: { mode: 'pad-relative', deadzone: 0.15, reachMul: 1.25, circleMaxOffset: 170 },
    // 한 손 조작(테스터 옵션 ?ctl=one): holdTime 꾹 누르면 제스처(주소 ?hold=0.2 로 덮어씀), holdTol 이 안이면 꾹·넘으면 방향키(px), lockTime 떼고 방향 고정(초),
    //   releaseBack 떼기 직전 버리는 시간(초), stickRadius 방향키 크기(넘으면 중심이 따라옴), walkMin 이 거리부터 걷고 방향이 바뀜, speed 최대 걷는 속도(월드 px/초), autoResume AUTO일 때 떼고 다시 자동 전진까지(초)
    one: { holdTime: 0.25, holdTol: 24, lockTime: 1.0, releaseBack: 0.06, stickRadius: 120, walkMin: 36, speed: 220, autoResume: 1.5 },
    // 제스처 모양 → 스킬(2026-12-22, 모양 4개). 빈칸('')이면 인식만 되고 아무 스킬도 안 나감, 슬롯도 기호만 흐리게. 없는 키(CIRCLE)는 무기의 gestureMap을 씀
    //   LINE 직선(가로·세로·사선 무관, 선이 끝나는 쪽) · V 꺾임(뾰족한 끝 쪽) · ZIG 지그재그(마지막 획 쪽). 가로베기 'sword_sweep'·참격 'sword_slash'도 넣을 수 있음
    shapeSkills: { LINE: 'sword_thrust', V: '', ZIG: '' },
    holdTime: 0.30,      // 이 시간 동안 거의 안 움직이고 누르고 있으면 조준 모드(제스처 취소)
    holdTol: 18,         // 홀드 판정 허용 이동(패드 px). 넘게 움직이면 그 터치는 끝까지 제스처
    holdArcDelay: 0.08,  // 홀드 진행 호 표시 시작
    aimDeadzone: 30,     // 조준 중 손가락이 흰 점에서 이 거리 안이면 방향 유지
        haptic: { pattern: 15, fallback: 'flash+tick' },   // 진동(ms) / 미지원 시 대체 피드백
    gestureText: '제스처', aimText: '조준', cancelText: '취소',
    // 패링(방향 탭 1안 확정 2026-12-20, 시간은 plans/parry-timing.md 2026-12-24): 누른 실제 시간 ≤ tap.maxMs, 이동 ≤ tap.maxMove면 탭. 판정은 누른 순간(latencyMs만큼 이르게 보정)
    //   누른 순간이 패링 창 안이면 그 공격 피해를 tap.maxMs 동안 보류, 탭으로 끝나면 성공 / 제스처·홀드로 이어지면 보류 피해 적용
    //   화살 창: 충돌 예상 arrowPre ms 전 ~ 충돌, 퍼펙트 arrowPerfect ms 전 ~ 충돌 / 헛패링이면 lockout초 패링 불가
    //   (근접 창·방향 허용·보상 수치는 weapons.<w>.parry, 모두 가안 → 실기기 후 조정)
    tap: { maxMs: 200, maxMove: 20 },
    parry: { latencyMs: 40, lockout: 0.4, easy: false, easyWindowMul: 1.3, arrowPre: 290, arrowPerfect: 90,
             hitstop: 90, perfectHitstop: 120, perfectSlow: { time: 0.25, scale: 0.5 },
             vib: [15, 20, 30], perfectVib: [20, 25, 40], shake: 8, text: '패링!', perfectText: '완벽!' }
  },

  // ---------- 스테이지 (1챕터 동양풍 산길 · 맵 동선 기획안 2026-12-21) ----------
  // route: [방향, 길이] 목록. 방향은 화면 기준 U=↑ NE=↗ NW=↖ E=→ W=← (월드 꼭짓점은 로더가 계산, 꺾임은 map.smooth로 둥글게)
  // width: 길 폭(월드 px) / zone: 아래 zones 키(색·소품·전경) / endProp: 끝점 소품 torii|lantern|gate|tower / bridges: 다리 구간 [s0, s1]
  // waves: at = 캐릭터가 동선 거리 s에 닿으면 시작(시간 아님). spawns: { type, count, interval(초/마리), delay, from, dirs(방패 방향) }
  //   from: 'ahead' 길 앞쪽 | 'sides' 좌우 가장자리 | 'left' | 'right' | 'terrace' 길 밖 고지 | 없음 = 기존 사방 규칙(map.pathSpawn 비율)
  //   branch: 'a'|'b' = 갈림길에서 그 길을 골랐을 때만
  // branch: { at, a, b, after } 갈림길. at 600px 전부터 홀드 조준 방향과 가까운 갈래로, 안 고르면 a(오른쪽 ↑). at 60px 전에 확정
  // rests: 휴식 구간 [s0, s1] (웨이브 트리거 금지 · 로더가 콘솔 경고로 검사)
  // stages: data/segments.js의 samples(견본)로 옮김. 실제 칸은 js/stageGen.js buildStage(mapId, n)이 만든다
  // 구역 팔레트(배경 아트 전 임시 색면). sky: 하늘 위·아래 / far: 먼 산 / mid: 중경 실루엣 / grass·check: 바닥 / road·edge·side: 길 윗면·테두리·옆면
  // prop: 길가 소품 bamboo|lantern|rock|banner / fg: 6층 전경 파티클 leaf|firefly|dust|petal (화면 위 140~400·좌우 가장자리 100px에만)
  zones: {
    bamboo: { sky: ['#5d7a66', '#a9c2a4'], far: '#4c6654', mid: { kind: 'bamboo', color: '#2f4636' }, grass: '#1a281d', check: 'rgba(190,230,170,0.045)', road: '#3a3226', edge: '#6b5a40', side: '#16110b', prop: 'bamboo', fg: { kind: 'leaf', color: '#9cc77a' } },
    paddy:  { sky: ['#6c7c6c', '#c3ceb8'], far: '#5e6c54', mid: { kind: 'roofs', color: '#34322f' }, grass: '#1c2a1d', check: 'rgba(120,170,200,0.06)', road: '#3d3424', edge: '#6e5f42', side: '#17120b', prop: 'lantern', fg: { kind: 'firefly', color: '#e8f27a' } },
    cliff:  { sky: ['#585c63', '#a3a7ad'], far: '#44474e', mid: { kind: 'crags', color: '#2e3035' }, grass: '#1d1d21', check: 'rgba(255,255,255,0.03)', road: '#3b352d', edge: '#6a6052', side: '#100e0e', prop: 'rock', fg: { kind: 'dust', color: '#b9a888' } },
    hill:   { sky: ['#9a6a4a', '#e0c39a'], far: '#6a523f', mid: { kind: 'castle', color: '#372b25' }, grass: '#25211a', check: 'rgba(255,220,160,0.045)', road: '#403a30', edge: '#7a6c56', side: '#16130e', prop: 'banner', fg: { kind: 'petal', color: '#f2b7c4' } }
  },
  // 2챕터 성하 마을(기획: 기와 거리·유곽 배경 기획안). props: big=건물(2칸에 1개)·small=그 사이·low=길보다 화면 아래쪽 가장자리용(130px 이하)
  // night: 어둠 막 알파(캐릭터 둘레 360은 절반) + lights 소품 밑 빛 웅덩이 / mid.img·fg.imgs: assets/bg/ch2 이미지(실패 시 Canvas 폴백)
  zones2: {
    machi:  { sky: ['#7a4a52', '#e0a477'], far: '#5a4a48', mid: { kind: 'roofs', color: '#3a3436', img: 'mid_dusk' }, grass: '#2a2422', check: 'rgba(255,220,180,0.04)', road: '#8a7862', edge: '#b9a58a', side: '#16110e',
              props: { big: ['machiya', 'machiya_b', 'machiya_c', 'kura'], small: ['nobori', 'andon'], low: ['andon'], tree: ['pine', 'well', 'laundry'] }, fg: { kind: 'petal', color: '#f2b7c4', imgs: ['petals'] },
              ground: { floor: 'stone', curb: '#c9bca8', gutter: true, decals: { petal: 6, rut: 2 } }, low: { fill: 'roofs', yard: 0.3, bank: 70, roof: '#4a4c56', yardCol: '#4a3a2e' },
              edgeSet: { per1000: 9, kinds: ['pot', 'tub', 'andon', 'rice_bags', 'bench_parasol'] }, ambient: { smoke: 0.33, sway: ['nobori'], birds: 30 },
              landmarks: { every: 5, kinds: ['hinomi', 'kura'] }, foreign: ['glass_shop', 'globe_stall'], foreignRate: 0.1 },
    canal:  { sky: ['#3e3a5c', '#b0707a'], far: '#3a3450', mid: { kind: 'roofs', color: '#2c2a38', img: 'mid_dusk' }, grass: '#2a2a36', check: 'rgba(140,170,220,0.05)', road: '#7a7066', edge: '#9a8e80', side: '#141018',
              props: { big: ['machiya_night', 'machiya_b', 'kura'], small: ['chochin'], low: ['andon'], tree: ['yanagi', 'yanagi', 'pine'] }, night: { dark: 0.2, lights: ['chochin', 'andon', 'machiya_night', 'glass_shop'] }, fg: { kind: 'firefly', color: '#e8f27a' },
              ground: { floor: 'stone', curb: '#a89c8c', decals: { puddle: 5, leaf: 4 } }, low: { fill: 'water', width: 560, shift: 230, water: '#26364a', bank: 60, roof: '#3a3a48', yardCol: '#3a3430', yard: 0.2, boats: 0.4 },
              edgeSet: { per1000: 8, kinds: ['pot', 'tub', 'andon', 'rice_bags'] }, ambient: { smoke: 0.33, sway: ['chochin'] },
              landmarks: { every: 5, kinds: ['suisha'] }, foreign: ['glass_shop', 'globe_stall'], foreignRate: 0.1 },
    yukaku: { sky: ['#141522', '#3a2a44'], far: '#241e30', mid: { kind: 'roofs', color: '#1d1a26', img: 'mid_night' }, grass: '#2c2626', check: 'rgba(255,200,140,0.035)', road: '#6e655f', edge: '#8a7f78', side: '#100c12', stars: true,
              props: { big: ['chaya', 'machiya_night', 'machiya_c'], small: ['chochin'], low: ['andon'], tree: ['yanagi', 'pine', 'well'] }, gate: { at: 1200, img: 'omon' }, night: { dark: 0.45, lights: ['chochin', 'andon', 'chaya', 'inn', 'kiro3', 'machiya_night', 'glass_shop'] }, fg: { kind: 'ember', color: '#ffcf7a', imgs: ['lanternline', 'embers'] },
              ground: { floor: 'stone', curb: '#9a8e86', gutter: true, decals: { puddle: 5, petal: 4 } }, low: { fill: 'roofs', yard: 0.25, bank: 70, roof: '#2c2a36', yardCol: '#2f3a2c', windows: true },
              edgeSet: { per1000: 9, kinds: ['pot', 'andon', 'tub', 'bench_parasol'] }, ambient: { sway: ['chochin'], glow: ['chaya', 'kiro3'] },
              landmarks: { every: 5, kinds: ['kiro3'] }, foreign: ['glass_shop'], foreignRate: 0.08 },
    roof:   { sky: ['#0f1424', '#2c3550'], far: '#1c2234', mid: { kind: 'castle', color: '#11141e', img: 'mid_night' }, grass: '#1a1d2a', check: 'rgba(200,210,255,0.03)', road: '#56596a', edge: '#6c6f7c', side: '#0a0c12', stars: true, moon: true,
              props: { big: ['onigawara'], small: ['chochin'], low: ['andon'], tree: ['pine'] }, night: { dark: 0.4, lights: ['chochin', 'andon'] }, fg: { kind: 'petal', color: '#f2b7c4', imgs: ['petals'] },
              ground: { floor: 'tiles', curb: '#7c7f8c' }, low: { fill: 'roofSlope', bank: 50, roof: '#33374a', windows: true },
              edgeSet: { per1000: 6, kinds: ['andon', 'pot'] }, ambient: { sway: ['chochin'], birds: 30 },
              landmarks: { every: 5, kinds: ['hinomi'] }, far3: { img: 'tenshu', x: 720, grow: 0.6 } }
  },
  // 배경 이미지(assets/bg/<dir>/<id>.png). 화면 크기: w 또는 h 하나만 주면 원본 비율로. fb: 로드 실패 시 Canvas 폴백 모양
  bgImages: { dir: 'assets/bg/ch2/', items: {
    machiya: { h: 460, fb: 'house' }, machiya_night: { h: 460, fb: 'house' }, chaya: { h: 480, fb: 'house' }, nobori: { h: 200, fb: 'banner' },
    andon: { h: 100, fb: 'lantern' }, chochin: { h: 200, fb: 'lantern' }, yanagi: { h: 300, fb: 'tree' }, onigawara: { h: 170, fb: 'house' },
    omon: { w: 760, fb: 'gate' }, bridge_rail: { w: 420, fb: 'gate' }, yagura: { h: 380, fb: 'tower' },
    mid_dusk: {}, mid_night: {}, lanternline: {}, petals: {}, embers: {},
    machiya_b: { h: 440, fb: 'house' }, machiya_c: { h: 440, fb: 'house' }, kura: { h: 400, fb: 'house' }, kiro3: { h: 600, fb: 'house' }, hinomi: { h: 520, fb: 'tower' }, suisha: { h: 360, fb: 'house' },
    glass_shop: { h: 440, fb: 'house' }, globe_stall: { h: 170, fb: 'banner' }, well: { h: 200, fb: 'tub' }, laundry: { h: 220, fb: 'banner' }, pine: { h: 230, fb: 'tree' },
    wall: { w: 240, fb: 'wall' }, rice_bags: { h: 90, fb: 'tub' }, bench_parasol: { h: 130, fb: 'pot' }, boat: { w: 220, fb: 'boat' }, tenshu: {}, crow_a: {}, crow_b: {},
    pot: { w: 56, h: 60, code: 'pot' }, tub: { w: 60, h: 64, code: 'tub' },
    // 새 크기(B안, 기획: map-scale.md). lazy: 쓰는 칸에서만 읽음(파일은 webp). ax·ay: 그림에서 바닥의 앞 모서리 자리(격자 점보다 11.4 아래에 놓는다). k: 코드로 그리는 소품의 배율. half: 끝 문 그림의 기둥 간격 절반(칸의 담 거리에 맞춰 커진다). file: 다른 이름의 파일을 쓸 때
    b_machiya: { h: 1095, fb: 'house', lazy: 1, ax: 410.9, ay: 1085.7 }, b_chaya: { h: 1058, fb: 'house', lazy: 1, ax: 391.2, ay: 1056 }, b_machiya_b: { h: 920, fb: 'house', lazy: 1 }, b_kura: { h: 1082, fb: 'house', lazy: 1 },
    b_gate: { h: 765, fb: 'gate', lazy: 1, ax: 558.1, ay: 732.7, half: 400 }, b_gate_canal: { h: 855, fb: 'gate', lazy: 1, ax: 523, ay: 793, half: 450 }, b_bridge_canal: { h: 385, fb: 'gate', lazy: 1, ax: 393, ay: 345 }, b_gate_yukaku: { h: 826, fb: 'gate', lazy: 1, ax: 528.8, ay: 812, half: 449.8 }, b_inn: { h: 1053, fb: 'house', lazy: 1, ax: 392.7, ay: 1050.3 }, b_sakura: { h: 211, fb: 'tree', lazy: 1 }, b_yanagi: { h: 485, fb: 'tree', lazy: 1, file: 'yanagi.png' },
    b_chochin: { h: 450, fb: 'lantern', lazy: 1 }, b_laundry: { h: 484, fb: 'banner', lazy: 1 }, b_well: { h: 440, fb: 'tub', lazy: 1 }, b_rice_bags: { h: 198, fb: 'tub', lazy: 1 },
    b_pot: { w: 123.2, h: 132, code: 'pot', k: 2.2 }, b_tub: { w: 132, h: 140.8, code: 'tub', k: 2.2 }
  } },
  bgDetail: 'auto',   // 배경 디테일: 'auto'(프레임 50 아래 3초면 한 단계 내림) | 'high' | 'mid' | 'low'
  save: { key: 'swordsmasher.save.v1' },

  // ---------- 적 근접 공격 (접촉 피해 없음: 짧은 사정거리까지 다가와 예고 → 판정 → 후딜) ----------
  // range: 몸 가장자리 사이 공격 시작 거리(px) / windup: 예고(패링 판정 기준 구간) / active: 판정 구간(이때 사정거리+hitTol 안이면 피해 1회)
  // recover: 후딜 / cooldown: 다음 공격까지 / damage: 피해 / 넉백·경직·공중이면 예고 취소
  // ---------- 로비·캐릭터·가방 UI (기획안 '기본 게임 구성·UI 흐름' 2026-12-21) ----------
  // 이번 단계는 화면과 장착까지. 전투력·보상·강화·분해·드롭·자동 시전은 자리만(다음 단계에서 밸런스와 함께)
  items: {
    odachi_basic: { slot: 'weapon',    weapon: 'sword', name: '수련용 대태도', rarity: 1, atk: 10 },
    // 전용 무기(임시): 등급·수치·얻는 방법·전용 옵션 미정. 뽑기·보상 풀에 없음, 주소 ?kokuren 으로만 장비 목록에 나타남(저장하지 않음)
    // 초상 그림: parts+sword·scab·pet1~3.png(v5 부위 그림), dir+stage·stage_full.webp(무대). guard = 칼 그림에서 코등이 중심(px), scabX = 합본에서 칼 왼쪽 → 칼집 왼쪽 거리(px)
    odachi_kokuren: { slot: 'weapon', weapon: 'sword', name: '흑도 : 코쿠렌', rarity: 4, atk: 40, tester: 'kokuren', portrait: { dir: 'assets/ui/weapon/kokuren/', parts: 'assets/ui/menu_paint/detail_odachi_kokuren_', guard: [764, 67], scabX: 781 } },
    spear_basic:  { slot: 'weapon',    weapon: 'spear', name: '수련용 창',     rarity: 1, atk: 10 },
    cloth_armor:  { slot: 'armor',     name: '남색 전투복', rarity: 1, hp: 20, def: 5 },
    fire_charm:   { slot: 'accessory', name: '화염 부적',   rarity: 2, equip: 'fire_charm' },    // equipment 효과 훅 그대로
    hunter_ring:  { slot: 'accessory', name: '사냥꾼 반지', rarity: 2, equip: 'hunter_ring' }
  },
  slots: [ { key: 'weapon', name: '무기', type: 'weapon' }, { key: 'armor', name: '방어구', type: 'armor' },
           { key: 'acc1', name: '장신구 1', type: 'accessory' }, { key: 'acc2', name: '장신구 2', type: 'accessory' } ],
  rarity: { 1: { name: '일반', color: '#99aaaa' }, 2: { name: '희귀', color: '#4ea8ff' }, 3: { name: '영웅', color: '#c06bff' }, 4: { name: '전설', color: '#ffb43a' } },
  ui: {
    startInv: ['odachi_basic', 'spear_basic', 'cloth_armor', 'fire_charm', 'hunter_ring'],
    startEquip: { weapon: 'odachi_basic', armor: 'cloth_armor', acc1: 'fire_charm', acc2: 'hunter_ring' },
    lobbyHeroSize: 900, lobbyDaisTop: 1200,   // 그림 단상 위쪽 y(폭 1040, 캐릭터 발이 윗면 안에 오게)
    // 무대 패널(도트 UI 장비·캐릭터 모음) 대기 애니: PixelLab 2판 9프레임(마지막 = 첫 자세라 dropLast로 빼고 반복). figTop = 프레임 안 머리 위 줄(실측), 발 = JSON anchor.y
    //   bust: 가슴 영역 rect [x, y, w, h](192px 프레임 원본 픽셀)만 위아래로 amp px(원본 픽셀) 오르내림. 가운데가 최대, 테두리는 0이라 틈·줄 없음
    //   period: 'loop' = 대기 한 바퀴(8프레임 ÷ 8fps = 1초)에 한 번, 숫자면 초. lag = 몸보다 늦게 따라가는 정도(한 주기 비율)
    //   sheet: lobby_idle_v3.json 값을 옮겨 둠(file:// 로 열어도 fetch 없이 읽게). 시트를 바꾸면 이 값만 맞추면 됨
    lobbyIdle: { sheet: { file: 'assets/sprites/pixellab_hero/lobby_idle/v3/lobby_idle_v3.webp', frameWidth: 256, frameHeight: 256, anchor: { x: 130, y: 250 }, frames: 16, fps: 10 }, figTop: 8.5, dropLast: false, pingpong: false,   // 3판(2026-12-23 사용자 확정 GIF): 16프레임을 순서대로 반복. figTop = 몸(머리끝~발) 크기가 2판과 같아지는 값. 2판은 v2/lobby_idle_v2.png(192칸, 발 96·188, 9프레임, fps 8, figTop 12, dropLast: true)
                 // stage: 무대별 [발 y, 키 px, 무대 안쪽 아래 y]. A안 시안 비율(캐릭터 키 = 무대 안쪽 높이의 장비 76%·캐릭터 모음 64%, 발 = 90%대). floor: 바닥 쪽 따뜻한 그늘(on = 쓰는 무대, 시안은 장비 화면만. 색, 높이 px), 바닥 타일 부품이 오면 교체
                 stage: { gear: [706, 420, 735], roster: [844, 440, 875], band: [384, 196, 390], floor: { on: [], color: '150,110,60', h: 250, alpha: 0.38 } },
                 // deco: A안 무대 부품(assets/ui/menu_a, 2026-12-22). floor = 돌바닥 쓰는 무대, floorH 높이, fadeX·fadeY = 좌우·위 가장자리가 사라지는 비율, knots = 붉은 매듭 쓰는 무대, knotSize px(시안 비율 80 안팎)
                 deco: { floor: ['gear'], floorH: 238, fadeX: 0.28, fadeY: 0.35, floorAlpha: 1, knots: ['roster'], knotSize: 66 },
                 bust: { on: false,   /* 1판 확정으로 끔(코드는 남김) */ amp: 1.5, period: 'loop', lag: 0.15, rect: [111, 102, 49, 27] } },
    // 아이템 창(세로 목업 2026-12-22): 분류 탭 + 오른쪽 세로 필터 줄. icon = 필터 칸 그림(전용 아이콘 부품이 오면 교체)
    bagCats: [],   // 분류 탭 줄. 재료와 소모품이 늘 비어 있어 뺐다(오너 확정 2026-12-25). 다시 넣으면 index.html의 GRID를 100 내린다
    bagFilters: [['all', '전체'], ['weapon', '무기', 'filter_weapon'], ['armor', '방어구', 'filter_armor'], ['accessory', '장신구', 'filter_accessory'], ['lock', '잠금', 'icon_lock']],
    bulkMax: 20,   // 분해 목록 최대 개수
    tabs: [['char', '캐릭터'], ['bag', '장비'], ['lobby', '출격'], ['gacha', '뽑기'], ['quest', '도전']],
    // 캐릭터 모음: own 없는 칸은 실루엣 + 획득처. 장비는 계정 공용 4칸. skins는 GD.skins 키
    // lv·lvMax·star: 캐릭터 창 표시용(올리는 방법은 추후 결정). illust: 캐릭터 창 일러스트(없으면 도트 확대)
    // 캐릭터 창 큰 칸(오너 확정 2026-12-24): 에셋 보관소의 '흑련 컨셉 작화 · 와라지 수정'(2026-12-25, 짚신이 바뀐 판). 칸의 아래 끝이 무릎에 오게 놓았다(오너 지시 2026-12-25). 선과 색은 그대로 두고 칸 크기로 줄여 자리만 옮긴 그림이다. 꽃잎과 배경색도 그 원화의 것
    // mode 'still' = 정지 그림 + 날리는 꽃잎. 머리카락·소매·끈·숨은 새 원화의 부위 그림이 오면 'parts'로 되살린다(부위 자리와 관절 값의 보기는 cfb346c의 이 자리)
    // w·h = 꽃잎 자리의 단위, face = 앞쪽 꽃잎이 비켜 가는 얼굴 [x, y, 안 그리는 반지름, 옅어지는 폭]
    portrait: { heroine: { dir: 'assets/portrait/kokuren/', w: 832, h: 1062, mode: 'still', on: { petal: true }, face: [489, 262, 142, 68],
      petals: [[636, 50, 28], [684, 119, 33], [233, 125, 34], [237, 211, 46], [744, 206, 26], [772, 303, 32], [149, 299, 23], [212, 343, 22], [846, 455, 28], [144, 471, 43], [853, 564, 36], [800, 693, 39], [778, 801, 22], [152, 834, 36], [832, 896, 25], [737, 928, 56], [207, 937, 26], [674, 989, 20], [243, 988, 20], [623, 1047, 26], [654, 1093, 36]] } },
    portraitPerf: { fps: [30, 20], scale: [1, 0.5], budgetMs: 7, window: 20, warmup: 12, retrySec: 8, retries: 2 },   // 단계 0 → 1(해상도 절반·20fps) → 정지 그림. 창을 연 직후 warmup장은 재지 않음, 정지로 내려가도 retrySec 뒤 단계 1로 retries번 다시 시도. 주소 ?plv=0|1|still 고정, ?pdbg 단계 표시
    characters: [ { id: 'heroine', name: '흑련', trail: { style: 'blade' }, weaponType: '대태도', skins: ['default', 'crimson'], own: true, lv: 1, lvMax: 50, star: 1,
                    illust: 'assets/portrait/kokuren/still.webp' },
                  { id: 'hero_m', name: '남자 주인공', from: '준비 중' } ],
    hiddenSkins: ['crimson'],   // 목록에서 숨길 스킨(GD.skins 키). 비우면([]) 다시 보임. 착용 중이던 저장값은 지우지 않고 기본으로만 보임
    // 메뉴 배경(대기실·장비·캐릭터·뽑기·출격창): 구역 → 그림. 없는 구역은 단색. dim: 음영(전체 all, 구역별 예외) / crop: 출격창 풍경 창에서 보여 줄 세로 가운데(비율)
    menuBg: { dir: 'assets/bg/menu/', zones: { machi: 'machi.webp', canal: 'canal.webp', yukaku: 'yukaku.webp', roof: 'roof.webp' }, dim: { all: 0.68, machi: 0.75 }, crop: { machi: 0.56, canal: 0.53, yukaku: 0.68, roof: 0.4 } },
    rosterSlots: 6,
    gearSorts: [['rarity', '등급순'], ['lv', '강화순'], ['new', '최근 획득순']],
    bulkGrades: [1, 2],   // 일괄 분해 등급 체크(일반·희귀)
    holdRepeat: { delay: 0.45, every: 0.12 }   // 강화 길게 누르기
  },

  // ---------- 캐릭터 프레임 애니메이션 ----------
  // dirs: 방향(e se s sw w nw n ne)별 가로 시트 PNG(정사각 프레임을 가로로 이어 붙임, 프레임 수 = 가로/세로). 방향 추가 = 여기에 한 줄.
  //   없는 방향은 좌우 반전(sw↔se, w↔e, nw↔ne) → 그래도 없으면 각도가 가장 가까운 방향으로 그림. 시트가 하나도 안 읽히면 예전 정지 그림+흔들기.
  // bounce: 프레임별 그리기 y오프셋(ref px 기준, +아래), 캐릭터 화면 좌표는 그대로. fps는 기본 이동 속도 기준(느려지면 같이 느려짐)
  // 인게임 주인공 그림 전환: 'classic' = 기존 달리기 시트(기본) · 'pixellab' = PixelLab 시트(테스트). 주소 뒤 ?hero=pixellab 로도 켬
  heroSprite: 'classic',
  // 테스터 옵션 ?hero=run180: 달리기 정지 도트 180×180, 방향마다 1장(path + 방향 + .png, 없는 방향은 좌우 반전). 그림만 바꾸면 됨
  // scale: 정수 배율(지금 달리기 도트 키 약 337px ≈ 그림 속 키 144px × 2), footY: 그림에서 발바닥 줄(px), feetAt: 캐릭터 좌표 아래 발 자리(px, 지금 그림과 같게)
  heroRun180: { path: 'assets/sprites/run180/run_', dirs: ['e', 'se', 's', 'ne', 'n'], scale: 2, footY: 165, feetAt: 9 },
  // PixelLab판: JSON(프레임 크기·방향·반전 규칙)을 읽어 프레임 단위로 잘라 재생. scale = 정수 배율(픽셀 보간 끔),
  //   footY = 프레임 안 발 밑 줄(실측 126/128). 캐릭터 키 약 111px × 3 = 333px ≈ 기존판 336px
  //   v5(2026-12-22): 남동 달리기 9프레임만 → 남동·남서(반전)만 PixelLab, 나머지 방향은 기존판. 크기·발은 기존판 첫 프레임(같은 원본)에 맞춤: 키 122px × 2.75 ≈ 336px
  //   fps: 'run' = 기존 달리기와 같은 프레임 간격(anims.hero.run.fps). 이전: v4/hero4_pixellab.json scale 3 footY 124, hero_pixellab.json footY 126
  heroPixellab: { json: 'assets/sprites/pixellab_hero/v5/hero5_pixellab.json', scale: 2.75, footY: 124, fps: 'run' },   // v4(2026-12-22, 확정 도트 원본 기반). 이전: hero_pixellab.json footY 126
  anims: {
    hero: {
      run: { fps: 11, ref: 2048, scale: 2.34375,   // 2.34375 = 450px ÷ player.drawSize 192 → 로비 대기 도트(900px)의 절반 크기(사용자 결정 2026-12-21)
              bounce: [0, 24, 0, -40, 0, 24, 0, -40],
             dirs: { se: 'assets/sprites/hero_run_se.png', s: 'assets/sprites/hero_run_s.png', e: 'assets/sprites/hero_run_e.png', ne: 'assets/sprites/hero_run_ne.png', n: 'assets/sprites/hero_run_n.png' },   // s: dot_run_s8(정면). e·ne·n: dot_run_e8·ne8·n8. 왼쪽(sw·w·nw)은 se·e·ne 좌우 반전
             // bust: 가슴 2차 움직임 코드 변형(꺼 둠: 2026-12-21부터 가슴 움직임을 그린 프레임 dot_run_se8_bust 사용, 픽셀 깨짐 때문). 몸 바운스를 lag 프레임 늦게 따라감(+아래)
             //   amp: 바운스 최대(40)일 때 그리는 화면 기준 최대 이동 px(450px 그림 기준, 정수로 반올림)
             //   rects: 프레임별 가슴 영역 [x, y, w, h] (ref 2048px 프레임 기준, 방향 se). strips: 위아래 가장자리는 0으로 줄어드는 띠 수
             bust: { on: false, amp: 3, lag: 1, strips: 6,
                     rects: [[944, 904, 288, 168], [944, 904, 288, 168], [944, 904, 288, 168], [944, 904, 288, 168],
                             [944, 944, 288, 168], [944, 944, 288, 168], [944, 944, 288, 168], [944, 944, 288, 168]] } },  // 원본 assets/concepts/main_character/dot_run_se8_bust (2048px 8장 → 512px 시트)
      idle: { fps: 1, ref: 2048, scale: 1.0, bounce: [0], dirs: { se: 'assets/sprites/hero_idle_se.png' } }   // 로비·캐릭터 창용 대기 도트(dot_idle/gemini_idle_v5, 512px 1장)
    }
  },

  // 시간은 장 수(1/60초)로 적는다: windup 예고 / active 맞는 순간(피해는 마지막 장, 그 앞까지 패링) / recover 빈틈 / cooldown 쉬기
  enemyAttack: {
    default: { range: 40, hitTol: 30, windup: 30 / 60, active: 11 / 60, recover: 25 / 60, cooldown: 42 / 60, damage: 5 },
    grunt:  { damage: 5 },
    runner: { damage: 4, windup: 21 / 60, cooldown: 30 / 60 },
    shield: { damage: 8, windup: 39 / 60, range: 50 },
    brute:  { damage: 8, windup: 39 / 60, range: 50 },   // 덩치 큰 적: 방패병과 같음
    // 궁수(원거리 A안 확정 2026-12-20): holdRange 거리까지 다가와 멈춤 → windup(조준선 예고) → 화살 발사 → recover(후딜) → cooldown
    archer: { kind: 'projectile', holdRange: [650, 850], windup: 42 / 60, recover: 72 / 60, cooldown: 54 / 60, damage: 5,
              projectile: { speed: 750, radius: 16, life: 2.0, cutBySkill: true, cutByBasic: false } }
  },
  // 화살 공통: 동시 최대(날아가는 화살 + 조준 중인 궁수), 예고가 겹치면 늦은 쪽을 staggerDelay초 미룸, 근접 예고의 마지막 telegraphFlash초는 흰색
  //   화살은 닿기 arrowFlash초 전부터 흰색이고, 닿은 뒤 arrowHold초 동안은 아직 패링할 수 있다(그 뒤에 피해)
  projectiles: { maxProjectiles: 2, staggerDelay: 0.4, telegraphFlash: 12 / 60, arrowFlash: 15 / 60, arrowHold: 3 / 60 },

  // ---------- 근접 전투 (캐릭터 고정, 제자리 베기) ----------
  combat: {
    swingTime: 0.2,            // 베기 모션 시간(초). 캐릭터 좌표는 절대 바뀌지 않는다
    faceTurn: 14,              // 대기 중 조준 적 방향으로 몸을 돌리는 속도
    playerRadius: 46, hitShake: 4,
    whiffText: '헛스윙'
  },

  // ---------- 적 스폰 (사방·불규칙) ----------
  arrival: {   // 도착 규칙: 남은 적을 다 잡아야 도착(docs/handoff/plans/arrival-rule.md). 주소 ?arrival=0 으로도 끈다
    on: true,                         // false면 전 방식
    maps: { map02: true, map01: false },   // 맵마다 켜고 끔(map02 = 첫째 맵, map01 = 둘째 맵). false인 맵은 적이 남아 있어도 도착한다. 둘째 맵은 AUTO가 방패병을 못 깨서 끔(오너 결정, 2026-12-23)
    stop: 680,                        // 나올 적이 있으면 길 끝에서 이만큼 앞에 멈춤(horde.front + endDrop + 20, 함께 바꿀 것)
    holdSpeed: 150, holdMin: 200,     // 끝 싸움에서 궁수가 다가오는 빠르기(초당)와 멈추는 거리
    farAt: 600, farMul: 2,            // 이보다 먼 적은 두 배로 달려옴
    runAfter: 6,                      // 이만큼(초) 기본공격이 닿지 않은 적은 가까워도 닿을 때까지 두 배로 달려옴
    giveUp: 20,                       // 아무 일도 없이 이만큼(초) 지나면 길을 엶
    openDelay: 0.6,                   // 마지막 적이 쓰러진 뒤 도착까지(실제 시간)
    showLeft: true                    // 끝 싸움 동안 "남은 적 3" 표시
  },
  horde: {   // 떼로 나오기(핵앤슬래시 1단계, docs/handoff/plans/hack-and-slash-step1.md). 주소 ?horde=0 으로도 끈다
    on: true,                         // false면 모든 칸이 전 방식
    stages: ['map02:13', 'map02:23'], // 이 칸에서만 켠다
    types: ['grunt', 'runner'],       // 떼로 나오는 적(정예·대장은 빼고)
    countMul: 2, hpMul: 0.5,
    packSize: 7, perRow: 4, colGap: 120, rowGap: 110, jitter: [12, 10], stagger: 0.02,   // 떼 크기·줄 모양(px)·한 마리씩 늦게(초)
    maxOnScreen: 18,
    lead: 500,                        // 웨이브를 이만큼 일찍 시작
    firstAt: 100,                     // 첫 웨이브가 시작하는 가장 이른 자리
    see: 1300, front: 600,            // 떼가 나타나는 거리(진행도): 가장 멀리, 가장 가까이
    tail: 150, endDrop: 60,           // 마지막 떼와 길 끝 사이, 이보다 끝에 가까우면 내보내지 않음
    packGap: 0,                       // 1이면 떼가 설 자리에 다른 적이 있을 때 기다림(새 몬스터 그림을 넣을 때)
    meleeTokens: 3, retry: 0.15,      // 동시에 때리는 근접 적, 다시 보는 간격(초)
    fadeIn: 0.2                       // 나타날 때 투명 → 불투명(초)
  },
  spawn: {
    sides: { top: 0.4, left: 0.2, right: 0.2, bottom: 0.2 },   // 가장자리별 등장 비중
    edgeMargin: 70,                  // 화면 밖에서 등장하는 거리
    clear: { near: 230, to: 460 },   // 스킨 칸(26~75칸 새 거리)에서만: 나오는 순간 near보다 가까우면 to만큼 앞으로 옮김(대장·정예 빼고)
    past: { maps: ['map02'], to: 560 },   // 새 거리: 길 끝이 가까워 나올 거리가 모자라면 끝 문 앞(길 끝에서 to 너머)까지 쓴다. 지우면 끔
    clusterMin: 1, clusterMax: 4,    // 한 번에 나오는 무리 크기
    clusterSpread: 160,              // 무리 안 흩어짐(px)
    clusterStagger: 0.25,            // 무리 안 등장 시차(초)
    intervalJitter: 0.45,            // 스폰 간격 ±비율
    speedVar: 0.25                   // 개체 이동 속도 ±비율
  },

  // ---------- 임시 외길 맵 (정식 맵 데이터로 교체 예정) ----------
  map: {
    name: '임시 외길',
    // 고정 쿼터뷰(yaw 45°) 기준: 월드 ↑(0,-1) = 화면 ↗ 대각선 / (1,-1) = 화면 → 가로 / (-1,-1) = 화면 ↑ / (-1,0) = 화면 ↖ 대각선 / (-1,1) = 화면 ← 가로
    path: [[0, 0], [0, -1600], [1131, -2731], [1131, -3931], [282, -4780], [-1118, -4780], [-2249, -3649], [-3249, -3649], [-3956, -4356]],   // 월드 좌표 꼭짓점(시작→끝)
    smooth: 3,                 // 꺾임 다듬기 횟수(클수록 완만한 곡선)
    // 꺾이는 길을 곧은 대각선 + 뾰족한 모서리로(위 smooth 대신). maps: 맵 전체('map02') · zones: 맵의 한 구역('map02:machi') · stages: 칸 하나('map02:1')
    straight: { street: false, roof: true, maps: [], zones: [], stages: Array.from({ length: 25 }, (_, i) => 'map02:' + (i + 1)) },   // 상점가 1~25칸(블록으로 조립한 새 크기). roof: 지붕길 76~100칸의 기와지붕·나무다리(data/roof.js). street: true면 옛 크기 자료가 있는 26~75칸(data/street-map02-*.js)도 켠다. 새 크기로 다시 만들 때까지 꺼 둔다(오너 2026-12-23)
    width: 640,                // 길 폭(월드 px)
    view: { yaw: 45, tilt: 0.58 },   // 쿼터뷰: 바닥 회전각(°)·세로 눕힘 비율(작을수록 더 눕힘)
    speedMul: 1.0,             // 카메라 전진 속도 = 웨이브 벨트 속도 × 이 값
    groundLock: 0.4,           // 적이 땅에 붙어 카메라 이동만큼 밀리는 비율(1 = 완전 고정 지형)
    pathSpawn: 0.45,           // 스폰 중 길 앞쪽(안쪽 진행 구간)에서 나오는 비율, 나머지는 가장자리
    spawnAhead: [450, 800],    // 길 앞쪽 스폰 거리 범위(월드 px)
    minAheadDot: 0.2,          // 가장자리 스폰 허용 방향: 진행 방향과의 cos ≥ 이 값(0 = 옆까지, 뒤쪽은 항상 금지)
    endLabel: '도착!'
  },

  // ---------- 월드 이동감 연출 ----------
  world: {
    scrollAxis: 'vertical',    // 현재 vertical만 구현 (적이 위→아래, 플레이어 하단 고정)
    farSpeedMul: 0.12,         // 먼 배경(산·하늘) 스크롤 배율
    sideSpeedMul: 1.0,         // 옆 지형(기둥·나무)
    floorTile: 120,            // 바닥 타일 간격
    groundTile: 220,           // 쿼터뷰 잔디 바둑판 크기
    roadDepth: 22,             // 길 두께(옆면) 표시 높이
    sideGap: 260,              // 옆 지형 오브젝트 간격
    run: { freq: 9, bob: 7, lean: 0.05 },           // 달리기 모션
    dust: { interval: 0.09, life: 0.45, size: [10, 22] },
    speedLines: { count: 10, minBelt: 200, alpha: 0.18 }
  }
};
