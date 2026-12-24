import { ball, egg, rod, join, carve, lerp, clamp, smooth, noise, seeded } from './sdf.mjs';
import { headField } from './head.mjs';

const hull = (x, y, z) => egg(x, y, z, 0, 0.7, -0.05, 0.425, 0.43, 0.485);
const along = (keys, t) => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const k = smooth(keys[i - 1][0], keys[i][0], t); return lerp(keys[i - 1][1], keys[i][1], k); } return keys[keys.length - 1][1]; };
const edge = (front, side = 0) => { const keys = [[0, front], [0.55, front - 0.015], [0.95, front - 0.13], [1.18, 0.66 + side], [1.38, 0.5 + side], [1.62, 0.52 + side], [1.8, 0.62 + side], [2.1, 0.36 + side], [2.6, 0.24 + side], [3.2, 0.2 + side]]; return (x, z) => along(keys, Math.abs(Math.atan2(x, z + 0.05))); };
const strand = (x, y, z, amount) => amount * smooth(1.2, 0.95, y) * (noise(Math.atan2(x, z + 0.05) * 9, y * 1.6, 3) * 1.1 + noise(Math.atan2(x, z + 0.05) * 19, y * 2.4, 9) * 0.35);
const cap = (line, thick, groove = 0.006) => (x, y, z) => {
  const over = y - line(x, z), t = thick(y, x, z);
  return Math.max(hull(x, y, z) - 0.012 - t * smooth(-0.01, 0.09, over) - strand(x, y, z, groove), -over * 0.75);
};

const lock = (points, r0, r1, flat = 1) => {
  const min = [9, 9, 9], max = [-9, -9, -9], big = Math.max(r0, r1) + 0.07;
  points.forEach((p) => p.forEach((v, k) => { min[k] = Math.min(min[k], v - big); max[k] = Math.max(max[k], v + big); }));
  const steps = (points.length - 1) * 4, line = [];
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
const bunch = (base, locks, k = 0.022) => (x, y, z) => { let d = base(x, y, z); if (d > 0.7) return d; for (const one of locks) d = join(d, one(x, y, z), k); return d; };
const on = (a, up, out = 0.02) => { const c = Math.cos(up), r = 1 + out / 0.44; return [Math.sin(a) * c * 0.425 * r, 0.7 + Math.sin(up) * 0.43 * r, -0.05 + Math.cos(a) * c * 0.485 * r]; };

export const HAIR = {
  buzz: () => cap(edge(0.955), () => 0.014, 0.002),
  crop: () => {
    const locks = [];
    [[-1.02, 0.42, 0.075], [-0.72, 0.5, 0.092], [-0.36, 0.55, 0.1], [0.02, 0.58, 0.1], [0.4, 0.56, 0.095], [0.76, 0.46, 0.08]].forEach(([a, low, r], i) => locks.push(lock([on(a * 0.35 - 0.3, 1.36, 0.03), on(a * 0.75 - 0.12, 1.05, 0.07), on(a + 0.02, 0.78, 0.075), on(a + 0.2, low, 0.055 - (i % 2) * 0.012)], r, 0.012)));
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 4.4 + Math.PI; locks.push(lock([on(a, 1.3, 0.04), on(a, 0.9, 0.055), on(a, 0.45, 0.035), on(a, 0.1, 0.012)], 0.085, 0.03)); }
    return bunch(cap(edge(0.93), (y) => 0.012 + 0.05 * smooth(0.68, 0.95, y)), locks, 0.03);
  },
  quiff: () => {
    const random = seeded(4), locks = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) {
      const u = (i / (8 - row) - 0.5) * 2, x = u * (0.27 - row * 0.03) + (random() - 0.5) * 0.02, z = 0.31 - row * 0.15 - u * u * 0.12, y = 0.96 + row * 0.1 - u * u * 0.05, h = (0.21 - row * 0.03) * (1 - u * u * 0.35);
      locks.push(lock([[x, y - 0.03, z], [x + 0.02, y + h * 0.75, z + 0.07 - row * 0.02], [x + 0.07, y + h * 1.12, z - 0.08], [x + 0.12 + random() * 0.03, y + h * 0.95, z - 0.26]], 0.058, 0.022));
    }
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; locks.push(lock([on(a * 0.3, 1.35, 0.06), on(Math.PI - a, 1.05, 0.06), on(Math.PI - a, 0.62, 0.03)], 0.06, 0.02)); }
    return bunch(cap(edge(0.94), (y) => 0.01 + 0.045 * smooth(0.7, 0.98, y)), locks);
  },
  spikes: () => {
    const random = seeded(9), locks = [];
    for (let i = 0; i < 46; i++) {
      const t = (i + 0.5) / 46, up = Math.asin(1 - t * 0.62), a = i * 2.39996, base = on(a, up, 0), far = on(a, up, 0.17 + random() * 0.06);
      if (Math.cos(a) > 0.2 && up < 0.62) continue;
      locks.push(lock([base, [lerp(base[0], far[0], 0.55), lerp(base[1], far[1], 0.6), lerp(base[2], far[2], 0.55) + 0.02], [far[0] * 1.02, far[1] + 0.035, far[2] + 0.05]], 0.07, 0.004));
    }
    return bunch(cap(edge(0.945), (y) => 0.012 + 0.05 * smooth(0.66, 0.9, y)), locks, 0.03);
  },
  curls: () => {
    const random = seeded(21), knots = [];
    for (let i = 0; i < 120; i++) {
      const t = (i + 0.5) / 120, up = Math.asin(1 - t * 0.88), a = i * 2.39996, p = on(a, up, 0.055 + random() * 0.045 + 0.04 * Math.sin(up));
      if (Math.cos(a) > 0.15 && up < 0.5) continue;
      if (Math.abs(Math.sin(a)) > 0.6 && Math.cos(a) > -0.35 && up < 0.32) continue;
      knots.push([...p, 0.058 + random() * 0.026, random() * 6, random() * 2 - 1]);
    }
    const base = cap(edge(0.94), (y) => 0.015 + 0.05 * smooth(0.6, 0.9, y));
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
    const base = cap(edge(0.93), () => 0.05);
    return (x, y, z) => {
      const a = noise(x * 13, y * 13, z * 13), b = noise(x * 30 + 7, y * 30, z * 30), round = egg(x, y, z, 0, 0.9, -0.1, 0.62, 0.56, 0.58);
      const face = egg(x, y, z, 0, 0.52, 0.46, 0.4, 0.46, 0.38);
      return join(base(x, y, z), carve(round - a * 0.022 - b * 0.014, face, 0.06), 0.03);
    };
  },
  mullet: () => {
    const random = seeded(31), locks = [];
    [[-0.95, 0.4], [-0.6, 0.5], [-0.24, 0.55], [0.14, 0.56], [0.52, 0.52], [0.86, 0.42]].forEach(([a, low], i) => locks.push(lock([on(a * 0.5, 1.34, 0.04), on(a * 0.85, 1, 0.085), on(a + 0.05, 0.74, 0.08), on(a - 0.16, low, 0.05 - (i % 2) * 0.012)], 0.098, 0.012)));
    for (let i = 0; i < 15; i++) { const a = Math.PI + (i / 14 - 0.5) * 2.7, s = Math.sin(a), low = -0.14 - random() * 0.1 + Math.abs(i / 14 - 0.5) * 0.3; locks.push(lock([on(a, 1, 0.05), on(a, 0.4, 0.09), [s * 0.41, 0.35, -0.05 + Math.cos(a) * 0.44], [s * 0.34, 0.1, -0.05 + Math.cos(a) * 0.4], [s * 0.36, low, -0.1 + Math.cos(a) * 0.46]], 0.07, 0.014)); }
    return bunch(cap(edge(0.93, 0.02), (y, x, z) => 0.018 + 0.05 * smooth(0.6, 0.9, y) + (z < -0.2 ? 0.03 : 0)), locks, 0.03);
  },
  long: () => {
    const random = seeded(17), locks = [];
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        const t = i / 11, a = side * lerp(0.34, 2.95, t), s = Math.sin(a), c = Math.cos(a), low = lerp(0.12, -0.24, t) + random() * 0.07, puff = 1.12 + random() * 0.06;
        locks.push(lock([on(side * 0.12 + a * 0.1, 1.42, 0.035), on(a, 0.95, 0.09), on(a, 0.3, 0.11), [s * 0.47 * puff, 0.42, -0.06 + c * 0.47 * puff], [s * 0.47 * puff, 0.2, -0.09 + c * 0.44], [s * 0.42, low, -0.08 + c * 0.42]], 0.078, 0.016));
      }
    });
    const base = cap(edge(0.945), (y) => 0.03 + 0.03 * smooth(0.6, 0.9, y));
    const all = bunch(base, locks, 0.024);
    return (x, y, z) => carve(all(x, y, z), egg(x, y, z, 0, 0.42, 0.4, 0.41, 0.49, 0.42), 0.03);
  },
  bun: () => {
    const base = cap(edge(0.94), (y) => 0.018 + 0.02 * smooth(0.6, 0.9, y), 0.012);
    return (x, y, z) => {
      const px = x, py = y - 1.12, pz = z + 0.4, a = Math.atan2(py, px), r = Math.hypot(px, py, pz);
      const knot = r - 0.165 - 0.012 * Math.sin(a * 2 + pz * 60 + r * 40), tie = rod(x, y, z, [0, 1.02, -0.33], [0, 1.06, -0.36], 0.1);
      return join(base(x, y, z), Math.min(knot, tie), 0.02);
    };
  },
};

export function beardField(f, kind) {
  const head = headField(f);
  return (x0, y, z) => {
    const x = Math.abs(x0), d = head(x0, y, z);
    if (d > 0.2) return d;
    const my = 0.203, mouth = Math.hypot(x / 0.1, (y - my) / 0.042) - 1;
    const cheek = lerp(0.225, 0.42, smooth(0.16, 0.4, x)), tache = z > 0.3 && x < 0.17 ? smooth(0.17, 0.1, x) * 0.075 : 0;
    const line = kind == 'full' ? Math.max(y - cheek - tache, -0.03 - y + (0.1 - Math.min(z, 0.1)) * 0.4, -z - 0.02) : Math.max(Math.hypot((x - 0.075) / 1.35, y - 0.268 + x * 0.24) - 0.034, 0.3 - z);
    const thick = (kind == 'full' ? 0.034 : 0.04) * smooth(0, 0.05, -line) + 0.006;
    const comb = 0.006 * noise(x0 * 55, y * 12, z * 30);
    return Math.max(d - thick - comb, line, -mouth * 0.045);
  };
}
