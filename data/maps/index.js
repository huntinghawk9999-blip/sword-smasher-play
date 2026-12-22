// 맵 순서(2026-12-22 사용자 결정): 1~100칸 = 성하 마을(map02), 101~200칸 = 산길(map01). id는 저장 기록 키('map01:n')라 바꾸지 않고 순서만 바꾼다. 화면 번호는 각 맵 파일의 no
// 새 맵은 data/maps/mapNN.js(map01 복사 후 구역·웨이브 표·보스만 바꿈)를 만들고 아래 줄 끝에 id를 넣는다
// 칸 번호 N = (순서-1)×100 + n 으로 성장 곡선이 이어진다. 아래 줄이 맵 파일을 순서대로 읽어 들인다(index.html은 손대지 않음)
window.GAME_MAP_ORDER = ['map02', 'map01'];
for (const id of window.GAME_MAP_ORDER) document.write('<script src="data/maps/' + id + '.js' + (window.ASSET_VER && ASSET_VER['data/maps/' + id + '.js'] ? '?v=' + ASSET_VER['data/maps/' + id + '.js'] : '') + '"><\/script>');
