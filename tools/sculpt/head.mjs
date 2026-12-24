import { ball, egg, rod, slab, join, carve, meet, spin, lerp, clamp, smooth, noise } from './sdf.mjs';

export const EYE = { x: 0.172, y: 0.57, z: 0.338, r: 0.124 };

export const FACES = [
  { name: 'classic', jaw: 1, chin: 1.1, nose: 1.6, wide: 0.98, brow: 1.1, lips: 1, cheek: 1, smile: 0.7 },
  { name: 'square', jaw: 1.9, chin: 1.5, nose: 1.35, wide: 1.09, brow: 1.7, lips: 0.85, cheek: 0.8, smile: 0.1 },
  { name: 'young', jaw: 0.4, chin: 0.75, nose: 0.9, wide: 1, brow: 0.6, lips: 1, cheek: 1.6, smile: 1.25 },
  { name: 'broad', jaw: 1.3, chin: 0.95, nose: 1.8, wide: 1.1, brow: 1.2, lips: 1.7, cheek: 1.3, smile: 0.9 },
  { name: 'lean', jaw: 0.6, chin: 1.8, nose: 2.5, wide: 0.88, brow: 1.2, lips: 0.75, cheek: 1.7, smile: 0.4 },
];

const mouthY = (f, x) => 0.262 + (f.smile - 0.25) * 0.036 * (x / 0.12) ** 2;

export function headField(f) {
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = egg(x, y, z, 0, 0.7, -0.05, 0.425, 0.43, 0.485);
    d = join(d, egg(x, y, z, 0, 0.42, 0.07, 0.34, 0.37, 0.37), 0.14);
    d = join(d, ball(x, y, z, 0.19 + 0.018 * f.jaw, 0.25, 0.02, 0.1 + 0.035 * f.jaw), 0.14);
    d = join(d, rod(x, y, z, [0.215, 0.2, 0.06], [0.06, 0.08, 0.3], 0.085 * lerp(1, f.jaw, 0.5), 0.09), 0.1);
    d = join(d, egg(x, y, z, 0, 0.075, 0.325, 0.095 * lerp(1, f.chin, 0.7), 0.075, 0.085 * f.chin), 0.09);
    d = join(d, egg(x, y, z, 0.16, 0.3, 0.15, 0.185, 0.2, 0.2), 0.12);
    d = join(d, ball(x, y, z, 0.235, 0.43, 0.27, 0.095 + 0.012 * f.cheek), 0.09);
    d = join(d, rod(x, y, z, [0.03, 0.71, 0.425], [0.25, 0.735, 0.32], 0.035 * f.brow + 0.018, 0.03), 0.09);
    d = carve(d, egg(x, y, z, EYE.x, EYE.y, 0.5, 0.14, 0.1, 0.1), 0.075);
    d = join(d, egg(x, y, z, 0, 0.27, 0.365, 0.15, 0.115, 0.1), 0.08);
    const n = f.nose;
    d = join(d, rod(x, y, z, [0, 0.64, 0.42], [0, 0.44, 0.485 + 0.03 * n], 0.036, 0.05), 0.06);
    d = join(d, egg(x, y, z, 0, 0.415, 0.5 + 0.035 * n, 0.066 * lerp(1, n, 0.6), 0.058 * lerp(1, n, 0.3), 0.066), 0.035);
    d = join(d, egg(x, y, z, 0.066 * lerp(1, n, 0.6), 0.4, 0.485, 0.04 * lerp(1, n, 0.3), 0.036 * lerp(1, n, 0.3), 0.05), 0.024);
    d = carve(d, egg(x, y, z, 0.036, 0.366, 0.525, 0.02, 0.014, 0.024), 0.014);
    if (y > 0.1 && y < 0.42 && z > 0.2) {
      const full = 0.72 + f.lips * 0.32, wide = 0.118 + 0.022 * f.smile + 0.01 * (f.lips - 1);
      let line = 9, upper = 9, lower = 9;
      for (let i = 0; i < 6; i++) {
        const [p, q] = [i / 6, (i + 1) / 6].map((t) => [t * wide, mouthY(f, t * wide), 0.468 - t * t * 0.055]), [ra, rb] = [i / 6, (i + 1) / 6].map((t) => Math.max(0.1, 1 - t ** 2.4));
        const bow = [i, i + 1].map((k) => (k == 1 ? 0.007 : k == 0 ? 0.001 : 0.004 * (1 - k / 6)));
        upper = join(upper, rod(x, y, z, [p[0], p[1] + 0.017 * full * ra + bow[0], p[2] - 0.004], [q[0], q[1] + 0.017 * full * rb + bow[1], q[2] - 0.004], 0.022 * full * ra, 0.022 * full * rb), 0.006);
        lower = join(lower, rod(x, y, z, [p[0], p[1] - 0.022 * full * ra, p[2] - 0.002], [q[0], q[1] - 0.022 * full * rb, q[2] - 0.002], 0.027 * full * ra, 0.027 * full * rb), 0.006);
        line = Math.min(line, rod(x, y, z, [p[0], p[1], p[2] + 0.024], [q[0] * 1.06, q[1], q[2] + 0.016], 0.0085, 0.0075));
      }
      d = join(join(d, upper, 0.026), lower, 0.026);
      d = carve(d, line, 0.016);
    }
    d = carve(d, egg(x, y, z, 0, 0.165, 0.475, 0.09, 0.02, 0.05), 0.05);
    const [ey, ez] = spin(y - 0.5, z + 0.02, -0.18), ex = x - 0.405 - Math.max(0, -ez) * 0.42;
    let ear = egg(ex, ey, ez, 0, 0.005, 0, 0.042, 0.135, 0.09);
    ear = carve(ear, egg(ex, ey, ez, 0.045, 0.02, 0.008, 0.034, 0.088, 0.052), 0.018);
    ear = join(ear, egg(ex, ey, ez, 0.016, -0.005, 0.052, 0.018, 0.026, 0.016), 0.02);
    d = join(d, ear, 0.035);
    const eye = Math.hypot(x - EYE.x, y - EYE.y, z - EYE.z), across = (x - EYE.x) / 0.108, arch = Math.max(0, 1 - across * across);
    const slitUp = EYE.y + 0.012 + 0.052 * arch ** 0.7 + across * 0.004, slitLow = EYE.y - 0.014 - 0.036 * arch ** 0.8;
    const open = Math.max(y - slitUp, slitLow - y, (Math.abs(across) - 0.97) * 0.1);
    d = join(d, Math.max(eye - EYE.r - 0.011, y - EYE.y - 0.14), 0.055);
    d = carve(d, Math.max(open, EYE.r - 0.035 - eye), 0.007);
    d = join(d, rod(x, y, z, [0, 0.3, -0.05], [0, -0.42, -0.07], 0.185, 0.185), 0.09);
    d = join(d, rod(x, y, z, [0.2, 0.2, -0.1], [0.05, -0.36, 0.06], 0.03, 0.035), 0.09);
    return d;
  };
}

export function headPaint(f) {
  return (x0, y, z) => {
    const x = Math.abs(x0), my = mouthY(f, x), full = 0.72 + f.lips * 0.32;
    const taper = clamp(1 - (x / (0.118 + 0.022 * f.smile)) ** 2, 0, 1) ** 0.6, band = y > my ? (y - my) / (0.045 * full) : (my - y) / (0.058 * full);
    const lip = z > 0.36 && x < 0.13 ? smooth(1.05, 0.8, band / Math.max(taper, 0.05)) : 0;
    const warm = Math.max(0.75 * Math.exp(-(((x - 0.235) / 0.11) ** 2 + ((y - 0.4) / 0.09) ** 2)) * (z > 0.1 ? 1 : 0), 0.9 * Math.exp(-((x / 0.075) ** 2 + ((y - 0.41) / 0.05) ** 2)) * (z > 0.45 ? 1 : 0), x > 0.4 ? 0.6 * smooth(0.4, 0.46, x) : 0);
    return [lip, warm];
  };
}

export function browField(f) {
  return (x0, y, z) => {
    const x = Math.abs(x0);
    const a = [0.066, 0.752 - 0.03 * (f.brow - 0.65), 0.462], b = [0.17, 0.772, 0.418], c = [0.298, 0.712, 0.285], w = 0.02 + 0.007 * f.brow;
    let d = join(rod(x, y, z, a, b, w, w * 1.05), rod(x, y, z, b, c, w * 1.05, w * 0.4), 0.02);
    d += 0.003 * noise(x * 60, y * 160 + x * 60, z * 60);
    return d;
  };
}
