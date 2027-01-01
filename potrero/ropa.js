const tela = (shirt, stripe, design, shorts, socks, ink) => ({ shirt, stripe, design, sleeve: shirt, trim: ink, shorts, hem: shorts, socks, boots: '#f6f6ff', sole: '#c9cbe0', ink, band: '#ffffff', laces: '#f6f6ff' });
export const REMERAS = [
  { id: 'siempre', name: 'La de siempre', hue: '#d8362a', ink: '#fff6e4', wool: { knit: '#b8362c' } },
  { id: 'bastones', name: 'A bastones', hue: '#d8362a', ink: '#fff6e4', wool: { knit: '#b8362c', dibujo: 1, tinte: '#ead9b8', digit: '#262b40', raya: '#b3271f' }, tela: tela('#d3122f', '#ffffff', 'stripes', '#1a1428', '#1a1428', '#1a1428') },
  { id: 'mitades', name: 'Mitad y mitad', hue: '#27356e', ink: '#fff6e4', wool: { knit: '#2c3a78', dibujo: 2, tinte: '#b8362c', raya: '#2c3a78', felt: '#d9ceb4' }, tela: tela('#2746b8', '#d3122f', 'half', '#f4f6ff', '#2746b8', '#ffffff') },
  { id: 'banda', name: 'Banda verde', hue: '#1c6b3c', ink: '#fff6e4', wool: { knit: '#e9dcc0', dibujo: 3, tinte: '#2f8f4e', digit: '#23222e', raya: '#2f8f4e', felt: '#1f5a38' }, tela: tela('#f4f1e6', '#118a45', 'sash', '#0e4d34', '#f4f1e6', '#23222e') },
  { id: 'aros', name: 'A aros', hue: '#2f7f9c', ink: '#fff6e4', wool: { knit: '#5aa9c8', dibujo: 4, tinte: '#27356e', raya: '#27356e', felt: '#27356e' }, tela: tela('#5cc8f0', '#17304f', 'hoop', '#17304f', '#5cc8f0', '#ffffff') },
  { id: 'noche', name: 'Nocturna', hue: '#23222e', ink: '#ffcf1f', wool: { knit: '#30303c', raya: '#e2a41f', digit: '#f0b63a', felt: '#1c1c26' }, tela: tela('#2c2a40', '#2c2a40', 'plain', '#17162a', '#ffd21f', '#ffd21f') },
  { id: 'chicle', name: 'Chicle', hue: '#a83a72', ink: '#fff6e4', wool: { knit: '#d0628c', raya: '#d0628c', felt: '#3a2038' }, tela: tela('#ff7ab8', '#ff7ab8', 'plain', '#3a1a3a', '#ff7ab8', '#3a1a3a') },
  { id: 'carnaval', name: 'Carnaval', hue: '#5a3f9a', ink: '#fff6e4', wool: { knit: '#6a55a0', dibujo: 3, tinte: '#e2a41f', raya: '#e2a41f', felt: '#2b2348' }, tela: tela('#6d45d8', '#ffd21f', 'sash', '#2a1766', '#6d45d8', '#ffffff') },
  { id: 'campeona', name: 'Campeona', hue: '#b57a12', ink: '#fff6e4', wool: { knit: '#ece0c6', dibujo: 1, tinte: '#d9a13a', digit: '#23222e', raya: '#d9a13a', felt: '#23222e' }, tela: tela('#fffdf2', '#ffc93c', 'stripes', '#1a1428', '#fffdf2', '#1a1428'), gana: 'Ganá una final', listo: (one) => one.won > 0 },
  { id: 'halcona', name: 'Halcona', hue: '#1f3f8f', ink: '#fff6e4', wool: { knit: '#3d68b8', raya: '#3d68b8', felt: '#d9ceb4' }, tela: tela('#2f6fe0', '#2f6fe0', 'plain', '#f4f6ff', '#2f6fe0', '#ffffff'), gana: 'Ganale otra vez a Halcones', listo: (one) => one.best > 5 },
  { id: 'colosal', name: 'Colosal', hue: '#23222e', ink: '#fff6e4', wool: { knit: '#30303c', dibujo: 2, tinte: '#d9ceb4', digit: '#c0392b', raya: '#d9ceb4', felt: '#1c1c26' }, tela: tela('#23222e', '#f4f1e6', 'half', '#23222e', '#23222e', '#e5402c'), gana: 'Mudate a El Coloso', listo: (one) => one.obras > 11 },
];
export const PELOTAS = [
  { id: 'clasica', name: 'La clásica' },
  { id: 'cuero', name: 'De cuero', mode: 0, hide: '#9a5a2c', patch: '#7d4520' },
  { id: 'naranja', name: 'Naranja', mode: 0, hide: '#ff7a1f', patch: '#2a1a14' },
  { id: 'gajos', name: 'De gajos', mode: 1, hide: '#f7ead0', patch: '#d8362a', third: '#2f58b4' },
  { id: 'estrellada', name: 'Estrellada', mode: 2, hide: '#f7ead0', patch: '#7a3fc0' },
  { id: 'rayo', name: 'Rayo', mode: 1, hide: '#23222e', patch: '#ffcf1f', third: '#23222e' },
  { id: 'dorada', name: 'De oro', mode: 2, hide: '#ffc42e', patch: '#fff6d8', gana: 'Ganá 5 finales', listo: (one) => one.won > 4 },
  { id: 'copera', name: 'De la Copa', mode: 2, hide: '#2f58c8', patch: '#ffcf1f', gana: 'Ganá la Copa del Finde', listo: (one) => one.copas > 0 },
];
export const remera = (id) => REMERAS.find((one) => one.id == id) || REMERAS[0], pelota = (id) => PELOTAS.find((one) => one.id == id) || PELOTAS[0];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
export const choca = (id, knit) => { const { wool } = remera(id); return far(wool.knit, knit) < 75 || (!!wool.dibujo && far(wool.tinte, knit) < (wool.dibujo == 3 ? 30 : 60)); };
export const lejos = (id, list) => { const { wool } = remera(id), gap = (one) => Math.min(far(wool.knit, one.wool.knit), wool.dibujo ? far(wool.tinte, one.wool.knit) : 999); return list.reduce((best, one) => (gap(one) > gap(best) ? one : best)); };
