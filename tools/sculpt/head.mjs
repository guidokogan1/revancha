import { egg, rod, join, meet, spin, lerp, clamp, smooth, noise } from './sdf.mjs';
import { EYE, MOUTH, lidTop, lidLow } from '../../src/gfx/eyes.js';

export const FACES = [
  { name: 'classic', jaw: 0, chin: 0, nose: 1, wide: 1, brow: 1, lips: 1, cheek: 0, smile: 1, mouth: 1 },
  { name: 'square', jaw: 1, chin: 1, nose: 1.2, wide: 1, brow: 1.5, lips: 0.8, cheek: -0.3, smile: 0.7, mouth: 1.12 },
  { name: 'young', jaw: -0.2, chin: -0.6, nose: 0.75, wide: 1.02, brow: 0.7, lips: 0.85, cheek: 0.8, smile: 1.4, mouth: 0.9 },
  { name: 'broad', jaw: 0.6, chin: 0.2, nose: 1.35, wide: 1.03, brow: 1.15, lips: 1.7, cheek: 0.4, smile: 1.2, mouth: 1.12 },
  { name: 'lean', jaw: -0.1, chin: 1, nose: 1.15, wide: 0.95, brow: 0.95, lips: 0.9, cheek: -0.4, smile: 1, mouth: 0.95 },
];

const HEIGHT = [-0.005, 0.015, 0.05, 0.1, 0.16, 0.24, 0.33, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92, 1, 1.07, 1.11, 1.125];
const FRONT = [0, 0.092, 0.158, 0.223, 0.28, 0.335, 0.371, 0.387, 0.394, 0.402, 0.41, 0.4, 0.36, 0.3, 0.205, 0.11, 0];
const FACE = [0.2, 0.29, 0.33, 0.35, 0.362, 0.382, 0.398, 0.4, 0.4, 0.415, 0.42, 0.4, 0.345, 0.265, 0.15, 0.05, -0.05];
const NAPE = [0.2, 0.1, 0.02, -0.07, -0.16, -0.26, -0.35, -0.42, -0.47, -0.505, -0.52, -0.51, -0.46, -0.38, -0.25, -0.14, -0.05];
const curve = (values) => (y) => {
  let i = 0;
  while (i < HEIGHT.length - 2 && y > HEIGHT[i + 1]) i++;
  const gap = HEIGHT[i + 1] - HEIGHT[i], t = clamp((y - HEIGHT[i]) / gap), slope = (k) => (k <= 0 || k >= HEIGHT.length - 1 ? 0 : (values[k + 1] - values[k - 1]) / (HEIGHT[k + 1] - HEIGHT[k - 1]));
  const near = i == 0 ? (values[1] - values[0]) / gap : slope(i), far = i == HEIGHT.length - 2 ? (values[i + 1] - values[i]) / gap : slope(i + 1);
  return values[i] * (1 + 2 * t) * (1 - t) ** 2 + near * gap * t * (1 - t) ** 2 + values[i + 1] * t * t * (3 - 2 * t) + far * gap * t * t * (t - 1);
};
const ROWS = 256, COLS = 192, HEART = [0.5, -0.02], charts = new Map();
const chart = (f) => {
  if (charts.has(f.name)) return charts.get(f.name);
  const bell = (y, at, wide) => Math.exp(-(((y - at) / wide) ** 2));
  const width = curve(FRONT.map((v, i) => v + (i && i < 16 ? f.jaw * 0.034 * bell(HEIGHT[i], 0.13, 0.12) + f.cheek * 0.014 * bell(HEIGHT[i], 0.32, 0.12) : 0)));
  const front = curve(FACE.map((v, i) => v + f.chin * 0.02 * bell(HEIGHT[i], 0.05, 0.07))), back = curve(NAPE);
  const inside = (x, y, z) => {
    if (y <= HEIGHT[0] || y >= HEIGHT[16]) return false;
    const mid = y < 0.52 ? lerp(0.2, -0.04, smooth(-0.1, 0.52, y)) : -0.045, w = width(y), deep = z > mid ? front(y) - mid : mid - back(y);
    if (w <= 0 || deep <= 0) return false;
    const p = z > mid ? 2 + 0.38 * bell(y, 0.36, 0.22) : 2.1;
    return (x / w) ** p + (Math.abs(z - mid) / deep) ** p < 1;
  };
  let radius = new Float64Array(ROWS * COLS);
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
    const t = ((i + 0.5) / ROWS) * Math.PI, a = (j / (COLS - 1)) * Math.PI, s = Math.sin(t);
    let low = 0, high = 1;
    for (let n = 0; n < 20; n++) { const r = (low + high) / 2; if (inside(Math.sin(a) * s * r, HEART[0] + Math.cos(t) * r, HEART[1] + Math.cos(a) * s * r)) low = r; else high = r; }
    radius[i * COLS + j] = low;
  }
  const at = (i, j) => clamp(i, 0, ROWS - 1) * COLS + (j < 0 ? -j : j >= COLS ? 2 * COLS - 2 - j : j);
  for (let n = 0; n < 14; n++) {
    const next = new Float64Array(ROWS * COLS);
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) next[i * COLS + j] = radius[i * COLS + j] * 0.4 + 0.15 * (radius[at(i - 1, j)] + radius[at(i + 1, j)] + radius[at(i, j - 1)] + radius[at(i, j + 1)]);
    radius = next;
  }
  const lean = radius.map((r, k) => {
    const i = Math.floor(k / COLS), j = k % COLS, up = ((radius[at(i + 1, j)] - radius[at(i - 1, j)]) * ROWS) / (2 * Math.PI) / r, across = ((radius[at(i, j + 1)] - radius[at(i, j - 1)]) * (COLS - 1)) / (2 * Math.PI) / r / Math.max(0.15, Math.sin(((i + 0.5) / ROWS) * Math.PI));
    return 1 / Math.sqrt(1 + up * up + across * across);
  });
  const read = (table, u, v) => {
    const i = Math.floor(u), j = Math.min(COLS - 2, Math.floor(v)), s = u - i, t = v - j, a = clamp(i, 0, ROWS - 1) * COLS + j, b = clamp(i + 1, 0, ROWS - 1) * COLS + j;
    return lerp(lerp(table[a], table[a + 1], t), lerp(table[b], table[b + 1], t), s);
  };
  const field = (x0, y0, z0) => {
    const x = Math.abs(x0), y = y0 - HEART[0], z = z0 - HEART[1], r = Math.hypot(x, y, z);
    if (r < 0.05) return -0.35;
    const u = (Math.acos(clamp(y / r, -1, 1)) / Math.PI) * ROWS - 0.5, v = (Math.atan2(x, z) / Math.PI) * (COLS - 1);
    return (r - read(radius, u, v)) * read(lean, u, v);
  };
  charts.set(f.name, field);
  return field;
};
export const skull = (f) => chart(f);

const bump = (v, wide) => Math.exp(-((v / wide) ** 2));
export function headField(f) {
  const base = skull(f), n = f.nose;
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = base(x, y, z);
    if (z > 0 && Math.abs(d) < 0.25) {
      const eye = Math.hypot(x - EYE.x, y - EYE.y, z - EYE.z) - EYE.r, around = (Math.hypot((x - EYE.mid) / 0.17, (y - EYE.y - 0.01) / 0.17) - 1) * 0.12;
      d = join(d, meet(eye, around, 0.09), 0.07);
      const a = (x - EYE.mid) / EYE.half, gate = smooth(1.25, 0.8, Math.abs(a)), inner = clamp(a, -1, 1), top = lidTop(inner), low = lidLow(inner);
      d -= gate * (0.009 * bump(y - top - 0.02, 0.02) + 0.002 * bump(y - low + 0.012, 0.014)) - 0.007 * smooth(1, 0.8, Math.abs(a)) * smooth(top, top - 0.02, y) * smooth(low, low + 0.02, y);
      d = join(d, rod(x, y, z, [0, 0.5, 0.36], [0, 0.35, 0.4 + 0.012 * n], 0.026, 0.036 * lerp(1, n, 0.6)), 0.07);
      d = join(d, egg(x, y, z, 0, 0.338, 0.42 + 0.014 * n, 0.047 * lerp(1, n, 0.6), 0.04 * lerp(1, n, 0.4), 0.046 * lerp(1, n, 0.5)), 0.035);
      d = join(d, egg(x, y, z, 0.043 * lerp(1, n, 0.8), 0.324, 0.402, 0.026 * lerp(1, n, 0.6), 0.024, 0.032), 0.025);
      d = join(d, egg(x, y, z, 0, MOUTH, 0.325, 0.12, 0.07, 0.06), 0.09);
    }
    const [ey, ez] = spin(y - 0.45, z + 0.02, -0.14), ex = x - 0.372 - Math.max(0, -ez) * 0.7;
    let ear = egg(ex, ey, ez, 0, 0, 0, 0.042, 0.112, 0.086);
    ear = -join(-ear, egg(ex, ey, ez, 0.05, 0.008, 0.012, 0.036, 0.074, 0.054), 0.03);
    d = join(d, ear, 0.035);
    return join(d, rod(x, y, z, [0, 0.3, -0.09], [0, -0.42, -0.08], 0.138, 0.172), 0.05);
  };
}

export function headPaint() {
  return (x0, y, z) => {
    const x = Math.abs(x0), spot = (cx, cy, wx, wy) => Math.exp(-(((x - cx) / wx) ** 2 + ((y - cy) / wy) ** 2));
    return [0, Math.min(1, Math.max(0.9 * spot(0.25, 0.32, 0.1, 0.062) * (z > 0.05 ? 1 : 0), spot(0, 0.332, 0.066, 0.046) * smooth(0.39, 0.43, z), x > 0.38 && Math.abs(y - 0.45) < 0.13 ? 0.95 * smooth(0.37, 0.42, x) : 0))];
  };
}

export function browField(f) {
  const field = headField(f), front = (x, y) => { let z = 0.8; for (let i = 0; i < 50; i++) { const d = field(x, y, z); if (d < 0.0005) break; z -= d * 0.8; } return z + 0.001; };
  const w = 0.0155 + 0.0075 * f.brow, line = [[0.085, 0.682], [0.135, 0.704], [0.19, 0.714], [0.245, 0.705], [0.3, 0.672]].map(([x, y]) => [x, y, front(x, y)]), size = [1, 1.12, 1, 0.72, 0.22];
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = 9;
    for (let i = 0; i < 4; i++) d = join(d, rod(x, y, z, line[i], line[i + 1], w * size[i], w * size[i + 1]), 0.006);
    return d + 0.0008 * noise(x * 40, y * 90 + x * 40, z * 40);
  };
}
