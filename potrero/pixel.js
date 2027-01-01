const store = new Map();
const TONES = { blanco: ['#ffffff', '#c9d2ff'], oro: ['#fff8c4', '#ffd21f'], fuego: ['#ffd21f', '#ff5a1f'], celeste: ['#c9fbff', '#38d6f0'], rojo: ['#ff9aa8', '#e8183a'], tinta: ['#0b0d28', '#0b0d28'] };
export function pix(text, { size = 1, tone = 'blanco', lean = true, deep = 2, rim = true, block = 2, tall = size } = {}) {
  const key = [text, size, tone, lean, deep, rim, tall].join('|');
  if (!store.has(key)) {
    const draft = document.createElement('canvas'), d = draft.getContext('2d', { willReadFrequently: true }); d.font = '700 8px Silkscreen'; draft.width = Math.ceil(d.measureText(text).width) + 2; draft.height = 12; d.font = '700 8px Silkscreen'; d.textBaseline = 'alphabetic'; d.fillText(text, 1, 9);
    const { data } = d.getImageData(0, 0, draft.width, 12), rows = []; for (let y = 0; y < 12; y++) for (let x = 0; x < draft.width; x++) if (data[(y * draft.width + x) * 4 + 3] > 110) rows.push([x, y]);
    [...text].forEach((letter, i) => { if (letter != '4') return; const from = 1 + Math.round(d.measureText(text.slice(0, i)).width), wide = Math.round(d.measureText('4').width) - 1; for (let k = rows.length - 1; k >= 0; k--) if (rows[k][0] >= from && rows[k][0] < from + wide + 1) rows.splice(k, 1); for (let y = 0; y < 5; y++) for (let x = 0; x < wide; x++) if (x >= wide - 2 || y == 2 || (y < 2 && x < 2)) rows.push([from + x, y + 4]); });
    [...text].forEach((letter, i) => { if (letter != 'º') return; const from = 1 + Math.round(d.measureText(text.slice(0, i)).width), to = 1 + Math.round(d.measureText(text.slice(0, i + 1)).width); for (let k = rows.length - 1; k >= 0; k--) if (rows[k][0] >= from && rows[k][0] < to) rows.splice(k, 1); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (x != 1 || y != 1) rows.push([from + x, y + 4]); });
    const top = Math.min(...rows.map((r) => r[1])), low = Math.max(...rows.map((r) => r[1])), capTop = 4, pad = rim ? 1 : 0, high0 = (low - top + 1) * tall, slant = lean ? Math.floor(high0 / 4) : 0, sheet = document.createElement('canvas'), c = sheet.getContext('2d'); sheet.width = draft.width * size + slant + pad * 2; sheet.height = high0 + pad * 2 + deep;
    const on = (paint) => rows.forEach(([x, y]) => { for (let k = 0; k < tall; k++) { const row = (y - top) * tall + k + (y < capTop - 1 ? Math.round(tall * 0.7) : 0), shift = lean ? Math.floor((high0 - row) / 4) : 0; paint(x * size + shift + pad, row + pad, y); } });
    if (rim) { c.fillStyle = '#0b0a1c'; on((x, y) => c.fillRect(x - 1, y - 1, size + 2, 3 + deep)); }
    const [high, base] = TONES[tone]; on((x, y, row) => { c.fillStyle = row <= capTop + 1 ? high : base; c.fillRect(x, y, size, 1); });
    store.set(key, { src: sheet.toDataURL(), w: sheet.width, h: sheet.height, up: Math.max(0, capTop - top) * tall, dn: Math.max(0, low - 8) * tall });
  }
  const { src, w, h, up, dn } = store.get(key), nudge = `${up ? `;--up:${-up * block}px` : ''}${dn ? `;--dn:${-dn * block}px` : ''}`; return `<img class="px" alt="${text}" src="${src}" style="width:calc(${w * block}px * var(--zoom,1));height:calc(${h * block}px * var(--zoom,1))${nudge}">`;
}
const ruler = document.createElement('canvas').getContext('2d');
export function widthOf(text, size) { ruler.font = '700 8px Silkscreen'; return Math.ceil(ruler.measureText(text).width) * size + Math.ceil(size * 4) + 4; }
export function stamp(path, block, size = 15) {
  const key = `${size}${path}`; if (!store.has(key)) { const c = document.createElement('canvas'), d = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = size; d.scale(size / 236, size / 236); d.translate(-10, -10); d.fill(new Path2D(path)); const image = d.getImageData(0, 0, size, size); for (let i = 0; i < image.data.length; i += 4) { const on = image.data[i + 3] > 120; image.data.set(on ? [255, 255, 255, 255] : [0, 0, 0, 0], i); } d.putImageData(image, 0, 0); store.set(key, { src: c.toDataURL() }); }
  return `<img class="px" alt="" src="${store.get(key).src}" style="width:calc(${size * block}px * var(--zoom,1));height:calc(${size * block}px * var(--zoom,1))">`;
}
