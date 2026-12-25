// 해금과 튜토리얼의 값, 글, 순서(2026-12-24 확정, docs/handoff/plans/unlock-tutorial.md). 이 파일만 고치면 된다. 동작은 js/tutorial.js, 그림은 js/tutorialUi.js
// on을 false로 하면 모두 열리고 설명도 뜨지 않는다. 시험용 주소 ?tut=0도 같고, 저장하지 않는다
// 칸 번호는 첫째 맵부터 이어 센 번호(둘째 맵 22칸 = 122)
window.GAME_TUTORIAL = {
  on: true,
  practiceSlow: 0.35,        // 연습하는 동안의 빠르기(패링)
  minShow: 0.4,              // 뜬 뒤 이만큼은 누름을 받지 않는다(초). 긋던 손가락이 바로 넘기지 않게
  giveUp: 3,                 // 이만큼 실패하면 저절로 넘어간다

  // 가까이 왔다고 보는 거리(px, 흑련의 발에서). first: 가장 가까운 적이 이 안에 들고, group 안에 count명이 있을 때 멈춘다
  near: { first: 320, group: 480, count: 3 },
  // 2칸: r 안에 count명이 모이면 멈춘다. after초가 지나도 안 모이면 less명으로
  ring: { r: 200, count: 3, after: 3, less: 2 },
  // 멈추는 자리(시험 화면에서 쓴 값, 가안). fork: 갈래가 시작되는 곳까지 남은 길, mid·grade: 보스의 발이 이 세로 자리를 넘었을 때(머리까지 보이고 글 상자와 안 겹친다. mid가 1000이면 그 전에 찌르기에 맞아 설명 없이 쓰러지는 판이 있었다), arrow·shield: 흑련에서의 거리
  sight: { fork: 600, mid: 850, grade: 1230, arrow: 300, shield: 330 },
  // 전투 화면의 "새로 열렸어요": 칸이 시작되고 wait초 뒤에 떠서 show초 동안
  card: { wait: 1.2, show: 2 },
  // 처음 깨기 전의 1칸: 첫 긋기가 맞을 때까지 시계를 멈춘다. idle초 동안 긋지 않으면 멈추지 않고 작은 시범만 띄운다
  first: { stage: 1, holdClock: true, idle: 2.5 },
  // 1칸에서 시간이 끝났을 때(처음 깨기 전에만). 다시 하면 직선 설명부터 다시
  late: { stage: 1, text: ['적 쪽으로 쭉 그어요', '한 번에 여럿을 베어요'], again: '다시 해 보기', foes: [[330, 1190], [430, 1120], [500, 1230]] },
  // 처음 하는 12칸: 첫 떼보다 먼저 이 적 한 명만 나온다(100마리 안에 든다). 연습이 끝날 때까지 시계와 다음 떼, 기본공격을 멈춘다
  lone: { stage: 12, type: 'runner', at: [110, -10], clear: 300 },   // at: 러너가 와서 서는 자리(흑련의 발에서 오른쪽 110, 위로 10). clear: 이 안에 다른 적이 없어야 한다
  // 처음 깬 칸의 정해진 보상
  gift: { 10: 'leather_armor' },

  // 열리는 때. after: 이 칸을 깨면 열린다. look: 열리기 전 모습 (lock = 자물쇠와 "n칸에서 열림", hide = 안 보임)
  // card: "새로 열렸어요" 한 줄. stop: 그 칸을 처음 깬 뒤 다음 칸으로 저절로 넘어가지 않고 결과창에서 알린다
  open: {
    circle:  { after: 1,  look: 'hide', name: '올려베기' },
    auto:    { after: 5,  look: 'lock', name: 'AUTO',    card: true },
    gear:    { after: 10, look: 'lock', name: '장비',    card: true, stop: true },
    upgrade: { after: 15, look: 'lock', name: '강화',    card: true, stop: true },
    speed2:  { after: 20, look: 'hide', name: '2배속',   card: true },
    promote: { after: 25, look: 'lock', name: '승급',    card: true },
    save:    { after: 30, look: 'hide', name: '절전',    card: true },   // 설명은 지금 있는 절전 창이 한다
    salvage: { after: 35, look: 'lock', name: '분해',    card: true },
    gacha:   { after: 40, look: 'lock', name: '뽑기',    card: true, stop: true }
  },

  // 배우는 차례. at: 이 칸부터(한 번만). 전투(battle)는 지금 싸우는 칸의 번호로, 메뉴와 speed2는 깬 칸으로 본다(at-1칸을 깼으면). 문서 12장
  // where: battle | stage(출격창) | gear | sheet(장비 상세) | gacha
  // every: true면 해금이 들어오기 전부터 하던 사람(모두 열린 저장)에게도 한 번 띄운다
  // 한 판에 하나만 띄운다. any: true인 것(회복약)은 급하니 다른 것을 띄운 판에도 띄운다
  // toward: true면 가까운 적들의 가운데로, 'boss'면 보스 쪽으로 시범과 화살표가 향한다. newItem: gift로 받은 장비(가죽 흉갑)의 칸
  // when: 뜨는 순간. light: 밝히는 곳. next: 넘어가는 조건 (act = 그 동작 성공. gradeB = B등급 이상으로 긋기, hit = 그은 선에 적이 한 명이라도 닿음, press = 밝힌 곳 누름, any = 아무 데나)
  steps: [
    { id: 'line',    at: 1,  where: 'battle', when: 'enemyNear',   light: ['front', 'pad'],  finger: 'line',   toward: true, next: 'hit:LINE', text: ['적 쪽으로 쭉 그어 보세요', '그은 쪽으로 달려가 베어요'], miss: ['적이 있는 쪽으로 그어 보세요'] },
    { id: 'circle',  at: 2,  where: 'battle', when: 'ringThree',   light: ['around', 'pad'], finger: 'circle', next: 'act:CIRCLE', text: ['동그라미를 그려 보세요', '둘레의 적을 올려 베어요'] },
    { id: 'fork',    at: 3,  where: 'battle', when: 'forkSeen',    light: ['fork', 'pad'],   finger: 'hold',   next: 'act:fork',   text: ['꾹 누른 채 왼쪽으로 밀어요', '가고 싶은 길을 고를 수 있어요'] },
    { id: 'mid',     at: 5,  where: 'battle', when: 'bossSeen',    light: ['boss'],          finger: null,     next: 'any',        text: ['작은 보스예요', '붉은 표시가 나오면 곧 공격해요'] },
    { id: 'auto',    at: 6,  where: 'stage',  when: 'clearedPick', light: ['hit:auto'],      finger: 'tap',    next: 'press',      text: ['AUTO를 켜 보세요', '이미 깬 칸은 저절로 싸워요'] },
    { id: 'rich',    at: 7,  where: 'battle', when: 'forkSeen',    light: ['forkLeft'],      finger: null,     next: 'any',        text: ['왼쪽은 보상 길이에요', '강한 정예가 나오고 보상이 커요'] },
    { id: 'grade',   at: 10, where: 'battle', when: 'bossSeen',    light: ['boss', 'pad'],   finger: 'line',   toward: 'boss', next: 'act:gradeB', text: ['더 빨리 그어 보세요', '빠를수록 세게 베어요'] },
    { id: 'potion',  at: 1,  where: 'battle', when: 'hpHalf',      light: ['potion'],        finger: 'tap',    next: 'press',      any: true, text: ['회복약을 눌러 보세요', '한 판에 두 번 쓸 수 있어요'] },
    { id: 'gear',    at: 11, where: 'gear',   when: 'enter',       light: ['newItem'],       finger: 'tap',    next: 'press',      text: ['새 장비를 골라 보세요'], then: 'equip' },
    { id: 'equip',   at: 11, where: 'sheet',  when: 'enter',       light: ['hit:equip'],     finger: 'tap',    next: 'press',      text: ['장착을 누르면 입어요'] },
    { id: 'parry',   at: 12, where: 'battle', when: 'loneWhite',   light: ['duel', 'pad'],   finger: 'tap',    next: 'act:parry',  text: ['흰 표시가 뜨면, 톡!', '공격을 받아쳐요'], again: { slow: true, text: ['이번에는 직접 해 보세요'] } },
    { id: 'best',    at: 13, where: 'gear',   when: 'enter',       light: ['hit:recommend'], finger: 'tap',    next: 'press',      text: ['추천 장착을 눌러 보세요', '좋은 방어구와 장신구를 골라 줘요'] },
    { id: 'upgrade', at: 16, where: 'sheet',  when: 'enter',       light: ['hit:upgrade'],   finger: 'tap',    next: 'press',      text: ['강화를 눌러 보세요', '골드로 장비가 세져요'] },
    { id: 'speed2',  at: 22, where: 'battle', when: 'autoStart',   light: ['speed'],         finger: 'tap',    next: 'press',      text: ['2배속을 눌러 보세요', 'AUTO일 때 두 배로 빨라요'] },
    { id: 'promote', at: 26, where: 'sheet',  when: 'enter',       light: ['hit:promote'],   finger: null,     next: 'any',        text: ['승급하면 한 등급 올라요', '보스 인장을 써요'] },
    { id: 'arrow',   at: 33, where: 'battle', when: 'arrowWhite',  light: ['arrow', 'pad'],  finger: 'tap',    next: 'act:parry',  text: ['화살도 받아칠 수 있어요', '하얘지면, 톡!'] },
    { id: 'salvage', at: 36, where: 'gear',   when: 'enter',       light: ['hit:bulk'],      finger: null,     next: 'any',        text: ['안 쓰는 장비는 분해해요', '강화에 쓰는 강철이 나와요'] },
    { id: 'gacha',   at: 41, where: 'gacha',  when: 'enter',       light: ['hit:pull1'],      finger: null,     next: 'any',        text: ['다이아로 장비를 뽑아요', '확률은 확률표에서 볼 수 있어요'] },
    { id: 'shield',  at: 122, every: true, where: 'battle', when: 'shieldNear', light: ['foe'],           finger: null,     next: 'any',        text: ['방패의 표시를 보세요', '같은 모양으로 그으면 깨져요'] }
  ]
};
