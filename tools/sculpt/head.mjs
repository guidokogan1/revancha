import { ball, egg, rod, slab, join, carve, meet, spin, lerp, clamp, smooth, noise } from './sdf.mjs';

import { EYE, slitTop, slitLow } from '../../src/gfx/eyes.js';

export const FACES = [
  { name: 'classic', jaw: 0.7, chin: 1, nose: 1, wide: 1, brow: 1, lips: 1, cheek: 1, smile: 1.4 },
  { name: 'square', jaw: 1.5, chin: 1.3, nose: 1.25, wide: 1.03, brow: 1.45, lips: 0.9, cheek: 0.9, smile: 1 },
  { name: 'young', jaw: 0.2, chin: 0.8, nose: 0.7, wide: 1.02, brow: 0.75, lips: 0.95, cheek: 1.4, smile: 1.9 },
  { name: 'broad', jaw: 1, chin: 1, nose: 1.5, wide: 1.05, brow: 1.15, lips: 1.5, cheek: 1.3, smile: 1.6 },
  { name: 'lean', jaw: 0.3, chin: 1.35, nose: 1.4, wide: 0.96, brow: 1.1, lips: 0.85, cheek: 0.7, smile: 1.2 },
];

const WIDE = (f) => 0.084 + 0.009 * f.smile;
const mouthY = (f, x) => 0.2 + f.smile * 0.013 * (x / 0.085) ** 2;

function skull(f) {
  return (x, y, z) => {
    let d = egg(x, y, z, 0, 0.7, -0.05, 0.425, 0.43, 0.485);
    d = join(d, rod(x, y, z, [0, 0.44, 0.045], [0, 0.17 - 0.012 * f.chin, 0.185], 0.348, 0.142 + 0.016 * f.jaw), 0.12);
    d = join(d, ball(x, y, z, 0.2, 0.53, 0.175, 0.165), 0.14);
    d = join(d, ball(x, y, z, 0.182, 0.36, 0.25, 0.14 + 0.01 * f.cheek), 0.17);
    d = join(d, ball(x, y, z, 0.12 + 0.03 * f.jaw, 0.21, 0.08, 0.11 + 0.012 * f.jaw), 0.2);
    d = join(d, egg(x, y, z, 0, 0.085, 0.262, 0.07 * lerp(1, f.chin, 0.6), 0.06, 0.07 * lerp(1, f.chin, 0.7)), 0.14);
    return join(d, egg(x, y, z, 0, 0.225, 0.3, 0.13, 0.1, 0.095), 0.14);
  };
}

export function headField(f) {
  const base = skull(f), n = f.nose, wide = WIDE(f), full = 0.6 + f.lips * 0.3, spots = [];
  const front = (x, y) => { let z = 0.8; for (let i = 0; i < 40; i++) { const d = base(x, y, z); if (d < 0.0005) break; z -= d * 0.8; } return z; };
  for (let i = 0; i <= 8; i++) { const x = (i / 8) * wide; spots.push([x, mouthY(f, x), front(x, mouthY(f, x))]); }
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = base(x, y, z);
    d = carve(d, egg(x, y, z, EYE.mid, EYE.y + 0.05, 0.5, 0.15, 0.12, 0.1), 0.08);
    d = join(d, rod(x, y, z, [0, 0.6, 0.385], [0, 0.385, 0.425 + 0.02 * n], 0.024, 0.03), 0.07);
    d = join(d, egg(x, y, z, 0, 0.368, 0.445 + 0.032 * n, 0.047 * lerp(1, n, 0.6), 0.04 * lerp(1, n, 0.45), 0.05 * lerp(1, n, 0.4)), 0.04);
    d = join(d, egg(x, y, z, 0.036 * lerp(1, n, 0.7), 0.352, 0.432 + 0.012 * n, 0.025 * lerp(1, n, 0.6), 0.021 * lerp(1, n, 0.5), 0.03), 0.032);
    if (y > 0.08 && y < 0.42 && z > 0.15) {
      let line = 9, lips = 9;
      for (let i = 0; i < 8; i++) {
        const [a, b] = [spots[i], spots[i + 1]], [ra, rb] = [i / 8, (i + 1) / 8].map((t) => Math.max(0.12, 1 - t ** 2.2) * full);
        lips = Math.min(lips, rod(x, y, z, [a[0], a[1] + 0.01 * ra, a[2] - 0.01], [b[0], b[1] + 0.01 * rb, b[2] - 0.01], 0.017 * ra, 0.017 * rb), rod(x, y, z, [a[0], a[1] - 0.02 * ra, a[2] - 0.011], [b[0], b[1] - 0.02 * rb, b[2] - 0.011], 0.021 * ra, 0.021 * rb));
        line = Math.min(line, rod(x, y, z, [a[0], a[1], a[2] + 0.004], [b[0], b[1], b[2] + 0.004], 0.007, i == 7 ? 0.0095 : 0.007));
      }
      d = carve(join(d, lips, 0.03), line, 0.013);
    }
    const [ey, ez] = spin(y - 0.45, z + 0.02, -0.18), ex = x - 0.402 - Math.max(0, -ez) * 0.75;
    let ear = egg(ex, ey, ez, 0, 0.005, 0, 0.04, 0.108, 0.082);
    ear = carve(ear, egg(ex, ey, ez, 0.044, 0.018, 0.01, 0.031, 0.07, 0.046), 0.02);
    d = join(d, ear, 0.04);
    if (z > 0) {
      const eye = Math.hypot(x - EYE.x, y - EYE.y, z - EYE.z), across = (x - EYE.mid) / EYE.half, side = clamp(across, -1, 1), top = slitTop(side), low = slitLow(side);
      const around = (Math.hypot((x - EYE.mid) / 0.165, (y - EYE.y - 0.012) / (y > EYE.y ? 0.135 : 0.115)) - 1) * 0.1;
      d = join(d, meet(eye - EYE.r - 0.019, around, 0.09), 0.07);
      const open = Math.max(y - top, low - y, (Math.abs(across) - 0.985) * EYE.half);
      d = carve(d, Math.max(open, EYE.r - 0.04 - eye), 0.007);
    }
    d = join(d, rod(x, y, z, [0, 0.3, -0.05], [0, -0.42, -0.07], 0.115, 0.185), 0.1);
    return d;
  };
}

export function headPaint(f) {
  return (x0, y, z) => {
    const x = Math.abs(x0), my = mouthY(f, x), full = 0.6 + f.lips * 0.3;
    const taper = clamp(1 - (x / WIDE(f)) ** 2, 0, 1) ** 0.6, band = y > my ? (y - my) / (0.029 * full) : (my - y) / (0.04 * full);
    const lip = z > 0.3 && x < 0.12 ? smooth(1.15, 0.7, band / Math.max(taper, 0.05)) : 0;
    const warm = Math.max(0.85 * Math.exp(-(((x - 0.25) / 0.1) ** 2 + ((y - 0.32) / 0.075) ** 2)) * (z > 0.1 ? 1 : 0), Math.exp(-((x / 0.055) ** 2 + ((y - 0.365) / 0.045) ** 2)) * (z > 0.41 ? 1 : 0), x > 0.4 ? 0.6 * smooth(0.4, 0.46, x) : 0);
    return [lip, warm];
  };
}

export function browField(f) {
  const field = headField(f);
  const front = (x, y) => { let z = 0.8; for (let i = 0; i < 50; i++) { const d = field(x, y, z); if (d < 0.0005) break; z -= d * 0.8; } return z + 0.004; };
  const w = 0.016 + 0.008 * f.brow, spots = [[0.08, 0.692], [0.135, 0.714], [0.19, 0.722], [0.25, 0.708], [0.305, 0.67]].map(([x, y]) => [x, y, front(x, y)]), size = [0.85, 1.08, 1.05, 0.85, 0.4];
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = 9;
    for (let i = 0; i < 4; i++) d = Math.min(d, rod(x, y, z, spots[i], spots[i + 1], w * size[i], w * size[i + 1]));
    return d + 0.002 * noise(x * 60, y * 160 + x * 60, z * 60);
  };
}
