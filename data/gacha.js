// 장비 뽑기: 확률·천장·풀. 뽑기 화면 확률표가 이 파일을 그대로 읽어 보여 준다(확률형 아이템 확률 표시). 가격(원화)은 추후 결정
window.GAME_GACHA = {
  cost: { one: 100, ten: 1000 },                      // 다이아. 무상 다이아부터 씀
  rates: { 1: 0.60, 2: 0.30, 3: 0.085, 4: 0.015 },    // 일반·희귀·영웅·전설(등급 안에서는 장비마다 같은 확률)
  tenGuarantee: 2,                                    // 10회는 희귀 이상 1개 보장
  pity: 80,                                           // 80회 안에 전설이 없으면 80회째 전설
  ticketEvery: 5,                                     // 중간보스 첫 처치 5번마다 뽑기권 1장
  dupSteel: { 1: 5, 2: 15, 3: 40, 4: 100 },           // 이미 있는 장비 → 강철 조각
  devFreeDia: 1000,                                   // 테스트용 무상 다이아 버튼(결제 미구현). 0이면 버튼 숨김. 출시 전 0
  // 풀: 새 맵을 열 때 여기에 장비 id를 더하면 끝. 시작 장비(gameplay.items)도 포함
  pool: ['odachi_basic', 'odachi_steel', 'odachi_crimson', 'odachi_moon', 'spear_basic', 'spear_steel', 'spear_wind', 'spear_dragon',
         'cloth_armor', 'leather_armor', 'scale_armor', 'dragon_armor', 'iron_ring', 'jade_beads', 'fire_charm', 'hunter_ring', 'oni_mask', 'phoenix_feather'],
  items: {   // gameplay.items에 합쳐짐
    odachi_steel:    { slot: 'weapon', weapon: 'sword', name: '강철 대태도', rarity: 2, atk: 16 },
    odachi_crimson:  { slot: 'weapon', weapon: 'sword', name: '홍련 대태도', rarity: 3, atk: 26 },
    odachi_moon:     { slot: 'weapon', weapon: 'sword', name: '월광 대태도', rarity: 4, atk: 40 },
    spear_steel:     { slot: 'weapon', weapon: 'spear', name: '강철 창',     rarity: 2, atk: 16 },
    spear_wind:      { slot: 'weapon', weapon: 'spear', name: '풍신 창',     rarity: 3, atk: 26 },
    spear_dragon:    { slot: 'weapon', weapon: 'spear', name: '용아 창',     rarity: 4, atk: 40 },
    leather_armor:   { slot: 'armor', name: '가죽 흉갑', rarity: 2, hp: 40, def: 10 },
    scale_armor:     { slot: 'armor', name: '미늘 갑옷', rarity: 3, hp: 70, def: 18 },
    dragon_armor:    { slot: 'armor', name: '용린 갑옷', rarity: 4, hp: 110, def: 30 },
    iron_ring:       { slot: 'accessory', name: '쇠 반지',   rarity: 1, atk: 3 },
    jade_beads:      { slot: 'accessory', name: '옥 염주',   rarity: 1, hp: 10 },
    oni_mask:        { slot: 'accessory', name: '도깨비 탈', rarity: 3, atk: 8, hp: 20 },
    phoenix_feather: { slot: 'accessory', name: '봉황 깃',   rarity: 4, atk: 12, equip: 'fire_charm' }
  }
};
