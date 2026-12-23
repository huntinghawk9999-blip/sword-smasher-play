// 기와지붕·나무다리 시험 구간: 지붕 A(↑5) → 다리(↗5, 실제 3칸) → 지붕 B(↑6). 주소에 ?tiletest=1 이 있을 때만 index.html이 불러온다. 그리기는 js/roofTiles.js
(function () {
'use strict';
const LIST = [['U', 5], ['NE', 5, 1], ['U', 6]], tile = ROOFTILE.make([LIST]);
const DT = window.GAME_DATA, Z = DT.zones2.roof;
DT.zones2.tiletest = Object.assign({}, Z, { props: null, edgeSet: null, landmarks: null, ground: null });   // 하늘·원경·아래 마을·밤 어둠은 지금 지붕길 그대로, 길가 소품만 뺌
window.GAME_SEGMENTS.samples.push({ id: 'tiletest', code: '시험', name: '기와지붕·나무다리', zone: 'tiletest', width: 600, tile,
  route: LIST.flatMap(([d, n]) => Array.from({ length: n }, () => [d, ROOFTILE.DIR[d][2]])),   // 중심선 점을 한 칸마다
  rests: tile.model.bridges.map(b => [b.s0 - 50, b.s1 + 50]),
  waves: [
    { at: 300, spawns: [{ type: 'grunt', count: 6, interval: 0.5 }] },
    { at: 650, spawns: [{ type: 'grunt', count: 5, interval: 0.5 }, { type: 'shield', count: 1, interval: 1, dirs: ['h'], delay: 1 }] },
    { at: 2110, spawns: [{ type: 'grunt', count: 8, interval: 0.45 }, { type: 'archer', count: 2, interval: 1, delay: 1 }] },
    { at: 2500, spawns: [{ type: 'runner', count: 6, interval: 0.45 }, { type: 'grunt', count: 6, interval: 0.5, delay: 1 }] }
  ] });
window.TILE_TEST = tile;
})();
