// 맵 순서. 101칸부터는 여기에 'map02'를 넣고 data/maps/map02.js(map01 복사 후 구역·웨이브 표·보스만 바꿈)를 만들면 끝
// 칸 번호 N = (순서-1)×100 + n 으로 성장 곡선이 이어진다. 아래 줄이 맵 파일을 순서대로 읽어 들인다(index.html은 손대지 않음)
window.GAME_MAP_ORDER = ['map01', 'map02'];
for (const id of window.GAME_MAP_ORDER) document.write('<script src="data/maps/' + id + '.js"><\/script>');
