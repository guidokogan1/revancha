import { ball, egg, rod, join, carve, lerp, clamp, smooth, noise, seeded } from './sdf.mjs';
import { headField, skull, FACES } from './head.mjs';
import { MOUTH } from '../../src/gfx/eyes.js';

const hull = skull(FACES[0]);
const along = (keys, t) => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const k = smooth(keys[i - 1][0], keys[i][0], t); return lerp(keys[i - 1][1], keys[i][1], k); } return keys[keys.length - 1][1]; };
const edge = (front, side = 0) => { const keys = [[0, front + 0.012], [0.35, front + 0.004], [0.7, front - 0.05], [1, front - 0.17], [1.2, 0.64 + side], [1.42, 0.4 + side], [1.6, 0.42 + side], [1.78, 0.55 + side], [2.1, 0.3 + side], [2.6, 0.2 + side], [3.2, 0.17 + side]]; return (x, z) => along(keys, Math.abs(Math.atan2(x, z + 0.05))); };
const strand = (x, y, z, amount) => amount * smooth(1.2, 0.95, y) * (noise(Math.atan2(x, z + 0.05) * 9, y * 1.6, 3) * 1.1 + noise(Math.atan2(x, z + 0.05) * 19, y * 2.4, 9) * 0.35);
const cap = (line, thick, groove = 0.006, lip = 0.012) => (x, y, z) => {
  const over = y - line(x, z), t = thick(y, x, z);
  return Math.max(hull(x, y, z) - lip - t * smooth(-0.01, 0.09, over) - strand(x, y, z, groove), -over * 0.75);
};

const lock = (points, r0, r1, flat = 1) => {
  const min = [9, 9, 9], max = [-9, -9, -9], big = Math.max(r0, r1) + 0.07;
  points.forEach((p) => p.forEach((v, k) => { min[k] = Math.min(min[k], v - big); max[k] = Math.max(max[k], v + big); }));
  const steps = (points.length - 1) * 7, line = [];
  const at = (t) => { const n = points.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, p = (k) => points[clamp(k, 0, n)]; return [0, 1, 2].map((q) => { const [a, b, c, d] = [p(i - 1)[q], p(i)[q], p(i + 1)[q], p(i + 2)[q]]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); }); };
  const size = (t) => lerp(r0, r1, t ** 1.6) * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.25 + 0.2) * Math.PI) ** 0.7);
  for (let i = 0; i <= steps; i++) line.push([at(i / steps), Math.max(0.006, size(i / steps))]);
  return (x, y, z) => {
    if (x < min[0] || y < min[1] || z < min[2] || x > max[0] || y > max[1] || z > max[2]) return 0.08;
    let d = 9;
    for (let i = 0; i < steps; i++) d = Math.min(d, rod(x, y, z, line[i][0], line[i + 1][0], line[i][1], line[i + 1][1]));
    return d * flat;
  };
};
const clump = (points, wide, tip, thin = 1.9) => {
  const min = [9, 9, 9], max = [-9, -9, -9], n = points.length - 1, line = [], steps = n * 13;
  points.forEach((p) => p.forEach((v, k) => { min[k] = Math.min(min[k], v - wide - 0.08); max[k] = Math.max(max[k], v + wide + 0.08); }));
  const at = (t) => { const i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, p = (k) => points[clamp(k, 0, n)]; return [0, 1, 2].map((q) => { const [a, b, c, d] = [p(i - 1)[q], p(i)[q], p(i + 1)[q], p(i + 2)[q]]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); }); };
  for (let i = 0; i <= steps; i++) { const t = i / steps; line.push([at(t), lerp(tip, wide, Math.min(1, 0.55 + t * 1.6) * Math.max(0, 1 - Math.max(0, (t - 0.3) / 0.7) ** 1.35))]); }
  return (x, y, z) => {
    if (x < min[0] || y < min[1] || z < min[2] || x > max[0] || y > max[1] || z > max[2]) return 0.08;
    let best = 9;
    for (let i = 0; i < steps; i++) {
      const [a, ra] = line[i], [b, rb] = line[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz || 1));
      const cx = a[0] + bx * t, cy = a[1] + by * t, cz = a[2] + bz * t, px = x - cx, py = y - cy, pz = z - cz, far = Math.hypot(cx, cy - 0.68, cz + 0.05), up = (px * cx + py * (cy - 0.68) + pz * (cz + 0.05)) / far;
      best = Math.min(best, (Math.sqrt(Math.max(0, px * px + py * py + pz * pz - up * up) + (up * thin) ** 2) - lerp(ra, rb, t)) / thin);
    }
    return best;
  };
};
const bunch = (base, locks, k = 0.022) => (x, y, z) => { let d = base(x, y, z); if (d > 0.7) return d; for (const one of locks) d = join(d, one(x, y, z), k); return d; };
const on = (a, up, out = 0.02) => { const c = Math.cos(up), r = 1 + out / 0.44; return [Math.sin(a) * c * 0.425 * r, 0.7 + Math.sin(up) * 0.43 * r, -0.05 + Math.cos(a) * c * 0.485 * r]; };

export const HAIR = {
  buzz: () => { const base = cap(edge(0.915), () => 0.014, 0, 0.002); return (x, y, z) => base(x, y, z) - 0.0022 * noise(x * 60, y * 60, z * 60); },
  crop: () => {
    const locks = [];
    [-0.95, -0.62, -0.28, 0.08, 0.44, 0.8].forEach((a, i) => locks.push(clump([on(a * 0.4 - 0.5, 1.34, 0.05), on(a * 0.8 - 0.22, 0.98, 0.075), on(a, 0.68, 0.075), on(a + 0.26, 0.4 + (i % 2) * 0.07 + a * 0.05, 0.05)], 0.135, 0.004)));
    [[1.2, 0.2], [-1.2, 0.2], [1.75, 0.05], [-1.75, 0.05], [2.3, -0.1], [-2.3, -0.1], [2.85, -0.2], [-2.85, -0.2]].forEach(([a, low]) => locks.push(clump([on(a * 0.9 - 0.2, 1.3, 0.05), on(a, 0.9, 0.065), on(a + 0.05, 0.5, 0.05), on(a + 0.12, low, 0.03)], 0.16, 0.006)));
    return bunch(cap(edge(0.93), (y) => 0.014 + 0.03 * smooth(0.6, 0.95, y)), locks, 0.012);
  },
  quiff: () => {
    const locks = [];
    [[-0.27, 0.05], [-0.15, 0.1], [-0.02, 0.135], [0.12, 0.13], [0.24, 0.085]].forEach(([x, h], i) => {
      const z = 0.36 - x * x * 2.2;
      locks.push(clump([[x - 0.03, 0.88 - x * x, z - 0.06], [x + 0.015, 1.03 + h * 0.4, z + 0.055], [x + 0.1, 1.13 + h, z - 0.08], [x + 0.21, 1.15 + h * 0.8 + (i % 2) * 0.03, z - 0.28]], 0.125, 0.004, 1.5));
    });
    [-0.24, 0, 0.24].forEach((x) => locks.push(clump([[x - 0.02, 1.1 - x * x, 0.14], [x + 0.06, 1.19 - x * x, -0.05], [x + 0.13, 1.13 - x * x * 1.6, -0.27], [x * 0.9 + 0.12, 0.96 - x * x, -0.49]], 0.15, 0.006)));
    return bunch(cap(edge(0.92), (y) => 0.01 + 0.03 * smooth(0.62, 0.98, y), 0.004, 0.006), locks, 0.012);
  },
  spikes: () => {
    const locks = [];
    [[-0.28, -0.1, 0.1], [-0.17, 0.02, 0.17], [-0.05, -0.06, 0.2], [0.07, 0.09, 0.21], [0.18, 0.02, 0.16], [0.28, 0.12, 0.1]].forEach(([x, lean, h]) => {
      const z = 0.36 - x * x * 2.2;
      locks.push(clump([[x, 0.87 - x * x, z - 0.07], [x + lean * 0.3, 1.0 + h * 0.4, z + 0.035], [x + lean * 0.8, 1.08 + h * 0.55, z - 0.02], [x + lean * 1.7, 1.12 + h * 0.75, z - 0.06]], 0.115, 0.002, 1.5));
    });
    [[-0.2, 0.02, 0.14], [-0.04, 0.02, 0.2], [0.13, 0.02, 0.17], [-0.14, -0.2, 0.13], [0.06, -0.2, 0.16], [0.22, -0.18, 0.1]].forEach(([x, z, h], i) => locks.push(clump([[x * 0.9, 1.02, z + 0.08], [x, 1.12 + h * 0.4, z + 0.04], [x * 1.15 + 0.02, 1.13 + h * 0.8, z - 0.07], [x * 1.3 + (i % 2 ? 0.07 : -0.05), 1.13 + h, z - 0.18]], 0.12, 0.002, 1.5)));
    [[1.2, 0.75], [-1.2, 0.75], [1.75, 0.7], [-1.75, 0.7], [2.35, 0.6], [-2.35, 0.6], [3.14, 0.65]].forEach(([a, up]) => locks.push(clump([on(a, up - 0.45, -0.02), on(a, up, 0.05), on(a + 0.05 * Math.sign(a), up + 0.25, 0.09), on(a + 0.15 * Math.sign(a), up + 0.36, 0.16)], 0.15, 0.002, 1.6)));
    return bunch(cap(edge(0.915), (y) => 0.012 + 0.035 * smooth(0.6, 0.95, y), 0.004, 0.006), locks, 0.012);
  },
  curls: () => {
    const random = seeded(21), knots = [];
    for (let i = 0; i < 120; i++) {
      const t = (i + 0.5) / 120, up = Math.asin(1 - t * 0.88), a = i * 2.39996, p = on(a, up, 0.055 + random() * 0.045 + 0.04 * Math.sin(up));
      if (Math.cos(a) > 0.15 && up < 0.5) continue;
      if (Math.abs(Math.sin(a)) > 0.6 && Math.cos(a) > -0.35 && up < 0.32) continue;
      knots.push([...p, 0.058 + random() * 0.026, random() * 6, random() * 2 - 1]);
    }
    const base = cap(edge(0.9), (y) => 0.015 + 0.05 * smooth(0.6, 0.9, y));
    return (x, y, z) => {
      let d = base(x, y, z);
      if (d > 0.3) return d;
      for (const [kx, ky, kz, r, turn, lean] of knots) {
        const px = x - kx, py = y - ky, pz = z - kz, far = Math.hypot(px, py, pz);
        if (far > r + 0.08) continue;
        const swirl = Math.atan2(py + lean * pz, px) + far * 46 + turn;
        d = join(d, far - r - 0.007 * Math.sin(swirl * 2), 0.012);
      }
      return d;
    };
  },
  afro: () => {
    const base = cap(edge(0.88), () => 0.05);
    return (x, y, z) => {
      const a = noise(x * 13, y * 13, z * 13), b = noise(x * 30 + 7, y * 30, z * 30), round = egg(x, y, z, 0, 0.9, -0.1, 0.62, 0.56, 0.58);
      const face = egg(x, y, z, 0, 0.44, 0.46, 0.41, 0.46, 0.38);
      return join(base(x, y, z), carve(round - a * 0.022 - b * 0.014, face, 0.06), 0.03);
    };
  },
  mullet: () => {
    const locks = [];
    [[-0.85, 0.42], [-0.45, 0.46], [-0.05, 0.5], [0.36, 0.48], [0.76, 0.42]].forEach(([a, low], i) => locks.push(clump([on(a * 0.5 + 0.15, 1.34, 0.05), on(a * 0.85 + 0.08, 0.98, 0.09), on(a, 0.72, 0.09), on(a - 0.24, low + (i % 2) * 0.07, 0.06)], 0.13, 0.004)));
    for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5, a = Math.PI + t * 2.7, s = Math.sin(a), c = Math.cos(a), low = -0.2 + Math.abs(t) * 0.3 + (i % 2) * 0.06; locks.push(clump([on(a, 1.05, 0.05), on(a, 0.4, 0.09), [s * 0.43, 0.36, -0.05 + c * 0.45], [s * 0.35, 0.1, -0.06 + c * 0.4], [s * 0.38, low, -0.1 + c * 0.47]], 0.125, 0.005, 1.7)); }
    return bunch(cap(edge(0.92, 0.02), (y, x, z) => 0.018 + 0.04 * smooth(0.6, 0.9, y) + (z < -0.2 ? 0.03 : 0)), locks, 0.012);
  },
  long: () => {
    const locks = [];
    [-1, 1].forEach((side) => {
      locks.push(clump([on(side * 0.08, 1.42, 0.05), on(side * 0.3, 0.98, 0.1), on(side * 0.8, 0.52, 0.12), on(side * 1.12, 0.05, 0.13), [side * 0.47, 0.42, 0.14]], 0.15, 0.02, 1.6));
      [[1.25, 0.02], [1.75, -0.08], [2.25, -0.13], [2.8, -0.16]].forEach(([turn, low]) => { const a = side * turn, s = Math.sin(a), c = Math.cos(a); locks.push(clump([on(a, 0.8, 0.09), on(a, 0.2, 0.13), [s * 0.53, 0.38, -0.08 + c * 0.51], [s * 0.53, 0.16, -0.09 + c * 0.5], [s * 0.42, low, -0.09 + c * 0.38]], 0.17, 0.05, 1.8)); });
    });
    const crown = cap(edge(0.945), (y) => 0.03 + 0.03 * smooth(0.6, 0.9, y));
    const mane = (x, y, z) => { const wave = 0.016 * Math.sin(Math.atan2(x, z + 0.09) * 13 + y * 5) + 0.01 * Math.sin(Math.atan2(x, z + 0.09) * 29); return Math.max(egg(x, y, z, 0, 0.45, -0.09, 0.525, 0.72, 0.51) + wave, y - 0.95, -0.12 - y + 0.5 * wave + 0.12 * smooth(-0.2, 0.3, z), z - 0.17) * 0.8; };
    const all = bunch((x, y, z) => join(crown(x, y, z), mane(x, y, z), 0.04), locks, 0.03);
    return (x, y, z) => carve(all(x, y, z), Math.max(egg(x, y, z, 0, 0.4, 0.34, 0.425, 0.53, 0.5), -z - 0.05), 0.04);
  },
  bun: () => {
    const locks = [];
    for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 4.6, s = Math.sin(a), c = Math.cos(a), low = along([[0, 0.62], [0.7, 0.52], [1.2, 0.2], [2.3, -0.1]], Math.abs(a)); locks.push(clump([on(a, low, -0.075), on(a * 0.97, low + 0.35, 0.022), [s * 0.2, 1.06 - (1 - c) * 0.02, -0.16 + c * 0.12], [s * 0.05, 1.12, -0.28 + c * 0.04]], 0.13, 0.03, 2.4)); }
    const base = bunch(cap(edge(0.925), (y) => 0.012 + 0.018 * smooth(0.6, 0.9, y), 0.004, 0.006), locks, 0.012);
    return (x, y, z) => {
      const px = x, py = y - 1.2, pz = z + 0.32, a = Math.atan2(py, px), far = Math.hypot(px, py * 1.12, pz);
      const knot = far - 0.155 - 0.014 * Math.sin(a * 2 + pz * 34 + far * 26), tie = rod(x, y, z, [0, 1.06, -0.29], [0, 1.1, -0.3], 0.1);
      return join(base(x, y, z), Math.min(knot, tie), 0.02);
    };
  },
};

export function beardField(f, kind) {
  const head = headField(f);
  return (x0, y, z) => {
    const x = Math.abs(x0), d = head(x0, y, z);
    if (d > 0.2) return d;
    const my = MOUTH - 0.004, mouth = Math.hypot(x / 0.108, (y - my) / 0.04) - 1;
    const cheek = lerp(0.2, 0.36, smooth(0.16, 0.42, x)), tache = z > 0.3 && x < 0.17 ? smooth(0.17, 0.1, x) * 0.072 : 0;
    const line = kind == 'full' ? Math.max(y - cheek - tache, -0.03 - y + (0.1 - Math.min(z, 0.1)) * 0.4, -z - 0.02) : Math.max(Math.hypot((x - 0.075) / 1.35, y - 0.266 + x * 0.2) - 0.022, 0.3 - z);
    const thick = (kind == 'full' ? 0.034 : 0.04) * smooth(0, 0.05, -line) + 0.006;
    const comb = 0.006 * noise(x0 * 55, y * 12, z * 30);
    return Math.max(d - thick - comb, line, -mouth * 0.045);
  };
}
