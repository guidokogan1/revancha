const ask = new URLSearchParams(location.search), id = ask.get('m'), menu = ask.get('v') == 'menu', name = id + (menu ? '-menu' : ''), [W, H] = menu ? [720, 1280] : [1600, 900], art = 'arte/', root = document.querySelector('#art');
const pic = (src, x, y, w, h, z = '') => `<img src="${art}${src}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${z}">`;
window.finish = () => {
  if (id == 'anime') { root.innerHTML = menu ? pic('v.webp', -52, 40, 824, 1204) : pic('tiro.webp', 0, -7, 1600, 914); document.querySelector('#fondo').style.display = document.querySelector('#frente').style.display = 'none'; return; }
  const list = CAPAS[name] || []; let html = id == 'brawl' && menu ? '' : pic(`${name}-plato.webp`, 0, 0, W, H);
  if (id == 'brawl' && menu) { root.insertAdjacentHTML('beforeend', pic('brawl-menu-p0-57-r.webp', list[0].x - 20, list[0].y, list[0].side, list[0].side)); return; }
  if (id != 'bichos') list.forEach((q) => { const s = q.side * 0.5; html += `<i class="sombra" style="left:${q.x + q.side / 2 - s * 0.45}px;top:${q.y + q.side * 0.88 - s * 0.26}px;width:${s}px;height:${s * 0.48}px"></i>`; });
  if (id != 'bichos') html += pic(`${name}-marcas.webp`, 0, 0, W, H);
  [...list.keys()].sort((a, b) => list[a].y + list[a].side - list[b].y - list[b].side).forEach((i) => { const q = list[i]; html += pic(`${name}-p${i}-r.webp`, q.x, q.y, q.side, q.side); });
  if (name == 'bichos') html += pic('bichos-plato.webp', 0, 0, W, H, 'clip-path:circle(62px at 597px 566px)');
  root.innerHTML = html; document.querySelector('#fondo').style.display = 'none'; root.style.display = 'block';
};
