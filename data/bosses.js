// 클리어 규칙의 보스: 누가 어느 칸에 나오는지, 그림, 이름, 크기, 기술과 세기를 여기서만 바꾼다(docs/handoff/plans/map1-bosses.md, map1-bosses-dev.md)
// stages에 없는 칸은 지금 대장 네 명(data/maps의 midbosses)이 5칸마다 차례로 나온다. 전 규칙(rule=off)은 이 파일을 쓰지 않는다
window.GAME_BOSSES = {
  // 작은 보스가 공격하는 차례. skill = 그 보스의 대표 기술, basic = 바탕 적의 일반 공격. first: 처음 만나는 칸, again: 다시 만나는 칸
  // 첫 기술: 나오자마자 이 거리(화면 px)에서 예고를 시작하고, 예고하는 동안 near까지 초당 rush로 달려든다. AUTO에서 기술을 쓰기 전에 쓰러지지 않게. range 0이면 끔
  open: { range: 900, rush: 420, near: 260 },
  order: { first: ['skill', 'basic', 'basic'], again: ['skill', 'basic'] },
  // 대표 기술의 값: progression.boss.attacks(큰 보스와 같은 것) 위에 덮어쓴다. breakPct 1: 피해로는 안 끊기고 올려베기와 비틀거림에만 끊긴다
  // 달리면서 싸우면 계속 밀려나 큰 보스의 거리(베기 70, 내려찍기 160)로는 시작도 못 한다. 그래서 멀리서 시작한다
  skills: { slash: { range: 300, hitTol: 100 }, volley: {}, slam: { breakPct: 1, range: 560 } },
  list: {
    // 이름표: {
    //   skill: 'slash',           // 대표 기술: slash 베기 · slam 내려찍기 · volley 화살 3발
    //   fx: 'line',               // 기술의 그림(예고는 그대로): cards 패 · moon 긴 화살 · ink 먹 방울 · weight 쇠추 · lantern 등불 · twin 두 줄 · line 곧은 선 · fork 짚빛 세 줄 · anchor 닻 · smoke 연기 · saw 톱니
    //   cut: 'ripple',            // 베기가 맞는 순간의 붉은 직선 대신 쓸 그림. 일반 공격까지 모두: ripple 물결
    //   shot: 'wolf',             // 화살 대신 날아갈 그림. 일반 공격까지 모두: wolf 늑대 도트 · dart 머루물 든 독침
    //   type: 'grunt',            // 바탕이 되는 적(움직임, 기본 체력과 공격): grunt · runner · brute · archer · shield. 없으면 그 칸의 지금 대장(이름과 그림도. name과 pic을 적으면 그것만 바뀜)
    //   name: '설송',
    //   pic: 'thug_boss',         // 그림: gameplay.enemyDots.pics의 이름(배율, 발 자리, 맞는 높이도 거기). 없으면 그 구역 대장의 그림
    //   size: 1, hp: 1, dmg: 1,   // 맞는 크기, 체력, 피해. 규칙(rules.js)의 midHp·midDmg·bigHp·bigDmg에 더 곱함. r은 맞는 반지름(px)만 직접 정함
    //   order: { first: ['skill', 'slam', 'basic'], again: ['skill', 'slam'] },   // skill과 함께: 이 보스만의 차례. slash, volley, slam도 섞을 수 있다. 없으면 위의 order
    //   order: { p1: ['slash'], p2: ['slash'] }   // skill 대신 큰 보스처럼 기술을 돌려 쓸 때의 차례(p2는 체력 절반 뒤)
    //   attacks: { slam: { breakPct: 1 } },   // order의 p1, p2와 함께: 이 보스만의 기술 값. progression.boss.attacks 위에 덮어쓴다
    //   atk: { windup: 0.8 }      // skill도 order도 없을 때 바탕 적의 공격에서 바꿀 값
    // }
    // 성하 마을(docs/handoff/plans/map1-bosses-dev.md 6장). 바탕 적은 대표 기술이 화살이면 궁수, 모란은 덩치(졸개로 하면 75칸이 느린 손에 어려워진다), 나머지는 졸개. 바탕 적이 바뀐 만큼의 체력은 rules.js의 midHp로 맞춘다
    uryu:     { type: 'archer', name: '우류', pic: 'uryu', skill: 'volley', fx: 'cards', r: 54 },   // r: 맞는 크기. 15칸이 덩치였을 때와 같다. 궁수의 40이면 처음 온 사람이 15칸에서 더 진다(오너 2026-12-25)
    chuguk:   { type: 'grunt', name: '추국', pic: 'chuguk', skill: 'slash', fx: 'weight' },
    changpo:  { type: 'grunt', name: '창포', pic: 'changpo', skill: 'slam', fx: 'anchor' },
    deunghwa: { type: 'grunt', name: '등화', pic: 'deunghwa', skill: 'slash', fx: 'lantern' },
    moran:    { type: 'brute', name: '모란', pic: 'moran', skill: 'slam', fx: 'smoke' },
    nagaeng:  { type: 'grunt', name: '낙앵', pic: 'nagaeng', skill: 'slash', fx: 'twin' },
    hyeonwol: { type: 'archer', name: '현월', pic: 'hyeonwol', skill: 'volley', fx: 'moon' },
    seolsong: { type: 'grunt', name: '설송', pic: 'seolsong', skill: 'slash', fx: 'line' },
    // 숲(docs/handoff/plans/map2-villains.md 8장, 9장). 바탕 적은 대표 기술이 화살이면 궁수, 아니면 졸개. 그림이 올 때까지 이름은 그 대장의 이름
    eoksae:    { type: 'grunt',  name: '억새', pic: 'eoksae', skill: 'slash', fx: 'fork' },
    meoru:     { type: 'archer', name: '머루', pic: 'meoru', skill: 'volley', shot: 'dart' },   // 독침(오너 확정 2026-12-25, docs/handoff/plans/meoru-dart.md)
    iri:       { type: 'archer', name: '이리', pic: 'iri', skill: 'volley', shot: 'wolf', order: { first: ['skill', 'basic'], again: ['skill', 'basic'] } },                    // 이리
    jagwi:     { type: 'grunt',  name: '자귀', pic: 'jagwi', skill: 'slash', fx: 'saw', order: { first: ['skill', 'basic'], again: ['skill', 'basic'] } },
    yeoul:     { type: 'grunt',  name: '여울', pic: 'yeoul', skill: 'slam', cut: 'ripple', order: { first: ['skill', 'slash', 'basic'], again: ['skill', 'slash', 'basic'] } },  // 여울
    gobi:      { type: 'grunt',  name: '졸개 대장', skill: 'slash',  order: { first: ['skill', 'slam', 'basic'], again: ['skill', 'slam', 'basic'] } },    // 고비
    eoseureum: { type: 'archer', name: '어스름', pic: 'eoseureum', skill: 'volley', fx: 'ink', order: { first: ['skill', 'slam'], again: ['skill', 'slam', 'slash'] } },             // 어스름
    bandi:     { type: 'grunt',  name: '졸개 대장', skill: 'slam',   order: { first: ['skill', 'volley'], again: ['skill', 'volley', 'slash'] } },         // 반디
    // 200칸 큰 보스(map2-villains.md 10장). 내려찍기로 시작하고, 내려찍기는 피해로 끊기지 않는다(올려베기로 끊는다). 화살은 쏘지 않는다. damage 8: 큰 보스의 16이면 직선만 긋는 느린 손이 거의 진다(오너 2026-12-25)
    supjigi:   { type: 'grunt',  name: '고목의 숲지기', pic: 'supjigi', order: { p1: ['slam', 'slash'], p2: ['slam', 'slash'] }, attacks: { slam: { breakPct: 1, damage: 8 } } }
  },
  stages: {   // 칸: 이름표
    'map02:5': 'uryu', 'map02:10': 'chuguk', 'map02:15': 'uryu', 'map02:20': 'chuguk', 'map02:25': 'uryu',
    'map02:30': 'changpo', 'map02:35': 'deunghwa', 'map02:40': 'changpo', 'map02:45': 'deunghwa', 'map02:50': 'changpo',
    'map02:55': 'moran', 'map02:60': 'nagaeng', 'map02:65': 'moran', 'map02:70': 'nagaeng', 'map02:75': 'moran',
    'map02:80': 'hyeonwol', 'map02:85': 'seolsong', 'map02:90': 'hyeonwol', 'map02:95': 'seolsong',
    'map01:5': 'eoksae', 'map01:10': 'meoru', 'map01:15': 'eoksae', 'map01:20': 'meoru', 'map01:25': 'eoksae',
    'map01:30': 'iri', 'map01:35': 'jagwi', 'map01:40': 'iri', 'map01:45': 'jagwi', 'map01:50': 'iri',
    'map01:55': 'yeoul', 'map01:60': 'gobi', 'map01:65': 'yeoul', 'map01:70': 'gobi', 'map01:75': 'yeoul',
    'map01:80': 'eoseureum', 'map01:85': 'bandi', 'map01:90': 'eoseureum', 'map01:95': 'bandi',
    'map01:100': 'supjigi'
  }
};
