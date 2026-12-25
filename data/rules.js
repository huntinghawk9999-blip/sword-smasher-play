// 클리어 규칙의 숫자는 모두 여기에 있다(docs/handoff/plans/clear-rule-100.md). 이 파일만 고치면 된다
// 덮어쓰는 차례: base → map → zone → kind → stage → 시험용 주소. 뒤에 적은 것이 이긴다. 바꿀 값만 적는다
// 시험용 주소: ?rule=time:30,kills:50,cap:36 (모든 칸, 저장 안 함) · ?rule=off (전 규칙)
window.GAME_RULES = {
  on: true,                 // false면 전 규칙(도착 규칙)
  bossEvery: 5,             // 작은 보스가 나오는 칸 간격
  bigEvery: 100,            // 큰 보스가 나오는 칸 간격(작은 보스보다 먼저)
  // 방패병의 한도(모든 칸): max마리를 넘는 방패병은 졸개로 바꿔 내보낸다. max 0이면 원래 구성. stages에 칸을 적으면 그 칸만. 원래는 166, 188칸이 모두 방패병이라 다 깨기 전에 시간이 끝났다
  shieldCap: { max: 20, stages: null },
  base: {
    kills: 100, time: 20,           // 처치 수, 제한 시간(초, 게임 안의 시간)
    cap: 24,                        // 한 화면에 있는 적(80까지)
    pack: 7, gap: 0.8,              // 떼 크기, 떼와 떼 사이(초). 화면이 비면 기다리지 않는다
    melee: 3,                       // 동시에 때리는 근접 적
    front: 1300,                    // 적이 나타나는 곳: 길을 따라 주인공 앞 이만큼(화면에서는 약 0.6배). 가까우면 나타나자마자 칼에 닿아 보이지 않는다
    // 끝없는 길(js/road.js): 적을 다 잡을 때까지 길이 이어지고, 다 잡으면 화면 밖에 골인 지점이 생겨 저절로 달려간다
    loop: 1,                        // 0이면 원래 길의 끝이 골인 지점
    runSpeed: 240,                  // 싸우면서 나아가는 빠르기(초당). 발도섬광의 돌진(300)은 따로 더해진다
    goalTime: 1.5,                  // 골인 지점(큰 보스 칸은 공터)까지 달려가는 시간(초). 이 동안 시계가 멈추고 피해가 없다
    goalRamp: 0.2,                  // 그 시간 가운데 처음 빨라지는 몫. 그 뒤로는 같은 빠르기로 문을 지나간다
    goalPast: 1000,                 // 문을 이만큼 지나간 순간 클리어
    spaceBig: 150, spaceSmall: 60,  // 적끼리 떨어지는 거리(화면 px): 덩치·궁수·대장, 졸개·러너. 앞뒤로는 0.62배. 둘 다 0이면 포개져도 그대로
    keepIn: 1,                      // 적을 길 안에 둔다. 0이면 담이 있는 칸만
    backAt: 120, backSpeed: 420,    // 주인공 뒤로 backAt(화면 px)보다 처진 적은 곁으로 돌아올 때까지 초당 backSpeed로 달려온다(졸개의 평소 빠르기는 110). 앞에서 오는 적은 그대로. backSpeed 0이면 끔
    branchHold: 50,                 // 갈림길: 갈래에 들기 전에 나오는 수. 갈래까지 12초쯤 걸려서, 30이면 천천히 긋는 사람은 남은 시간에 70마리를 못 잡는다
    enemyHp: 1, enemyDmg: 1, enemySpeed: 1,   // 지금 값에 곱함
    packHp: 1,                      // 떼로 나오는 졸개·러너의 체력에 더 곱함
    heroDmg: 1,                     // 주인공이 주는 피해에 곱함
    wear: 0,                        // 스킬(손과 AUTO 모두)이 같은 방패에 이만큼 막히면 깨짐. 0이면 안 깨짐
    mix: null,                      // null = 그 칸의 지금 비율. 예: { grunt: 60, runner: 30, archer: 10 }
    bossSide: 160, bossStep: 240,   // 큰 보스와 작은 보스는 주인공 바로 뒤가 아니라 옆으로 bossSide(화면 px)만큼 비켜 선다(사정거리보다 멀면 사정거리까지). 가려져 있으면 초당 bossStep으로 비켜난다. bossSide 0이면 전처럼 곧장 온다
    midAt: 50, midHp: 8, midDmg: 1.3,         // 작은 보스: 몇 마리 뒤(kills보다 작게), 체력 배, 피해 배
    bigAt: 100, bigHp: 30, bigDmg: 1.6,       // 큰 보스: 몇 마리 뒤(kills를 바꾸면 함께), 체력 배, 피해 배
    bigTime: 20                     // 큰 보스가 나올 때 시간을 이만큼으로 다시 채움. 0이면 그대로
  },
  // 작은 보스 칸의 콤보 현판(오너 확정 2026-12-24): 보스가 나오기 near마리 전부터 미뤘다가, 보스가 나온 지 age초가 지나고 이름표의 위쪽이 화면 세로 clear 아래로 내려오면 life초 동안 띄운다. 보스가 먼저 쓰러지면 바로. null이면 다른 칸처럼 바로
  comboLate: { near: 12, age: 0.5, clear: 515, life: 0.7 },
  map:   { map01: { wear: 3, gap: 0.3, pack: 9 } },    // 맵: map02 = 첫째, map01 = 둘째. wear 3 = 오너가 확인한 방패 횟수. 손으로 할 때도 같다(오너 결정 2026-12-25)
  zone:  {                          // 구역. 예: 'map02:roof': { gap: 1 }. 둘째 맵은 숲의 구역 이름(f_bamboo·f_cedar·f_stream·f_deep)과 옛 산길(?skin=old)의 이름을 나란히 적는다
    'map01:f_cedar': { enemyHp: 0.75 }, 'map01:f_stream': { enemyHp: 0.65 }, 'map01:f_deep': { enemyHp: 0.6 },
    'map01:paddy': { enemyHp: 0.75 }, 'map01:cliff': { enemyHp: 0.65 }, 'map01:hill': { enemyHp: 0.6 }   // 둘째 맵 126칸 뒤: 방패병이 많아 낮은 장비로 시간이 모자랐다
  },
  kind:  { normal: {}, branch: {}, mid: {}, big: {} },   // 칸 종류: 일반, 갈림길, 작은 보스, 큰 보스
  stage: {
    'map01:22': { enemyHp: 0.7 }, 'map01:29': { enemyHp: 0.5 }, 'map01:35': { enemyHp: 0.4, midHp: 12 }, 'map01:44': { enemyHp: 0.45 }, 'map01:45': { enemyHp: 0.4 }, 'map01:49': { enemyHp: 0.35 }, 'map01:50': { enemyHp: 0.4, midHp: 6 }, 'map01:52': { enemyHp: 0.4 }, 'map01:64': { enemyHp: 0.45 }, 'map01:67': { enemyHp: 0.45 }, 'map01:71': { enemyHp: 0.45 }, 'map01:78': { enemyHp: 0.4 }, 'map01:88': { enemyHp: 0.45 }, 'map01:92': { enemyHp: 0.4 }, 'map01:94': { enemyHp: 0.45 }, 'map01:96': { enemyHp: 0.4 }, 'map01:99': { enemyHp: 0.45 },   // 방패병이 20마리 안팎이거나 더 많은 칸. 1초에 한 번 긋는 손으로 세 판에 두 판은 이기게(가안)
    // 바탕 적을 바꾼 숲의 작은 보스(data/bosses.js): 기본 체력이 달라진 만큼 배율을 바꿔 칸마다의 체력은 전과 똑같다. 러너였던 칸 6, 방패병이었던 칸 12(35·50칸은 위에)
    'map01:10': { midHp: 6 }, 'map01:30': { midHp: 6 }, 'map01:70': { midHp: 6 }, 'map01:90': { midHp: 6 }, 'map01:15': { midHp: 12 }, 'map01:55': { midHp: 12 }, 'map01:75': { midHp: 12 }, 'map01:95': { midHp: 12 },
    'map02:10': { midHp: 6 }, 'map02:30': { midHp: 6 }, 'map02:50': { midHp: 6 }, 'map02:70': { midHp: 6 }, 'map02:90': { midHp: 6 }, 'map02:35': { midHp: 12 }, 'map02:65': { midHp: 16 / 3 },   // 바탕 적을 바꾼 칸(bosses.js의 type). 최대 체력이 바꾸기 전과 같다
    'map02:5': { midHp: 5 }, 'map02:15': { midHp: 7.5 },   // 장비도 강화도 열리기 전이라 지면 세질 길이 없다(docs/handoff/plans/unlock-tutorial.md 13장)
    'map02:100': { bigHp: 15.75 }, 'map01:100': { bigHp: 21 }   // 30이면 낮은 장비가 보스에 22초를 써서 시간이 끝난다. 21이면 16초. 첫 맵 100칸은 느린 손으로도 깨게 21의 75%(오너 2026-12-25)
  }                                 // 칸 하나. 예: 'map02:1': { kills: 30 }. boss: 'mid' · 'big' · 'none'으로 보스가 나오는지만 바꿀 수도 있다. 누가 나오는지는 data/bosses.js
};
