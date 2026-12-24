import { ball, egg, rod, slab, join, carve, lerp, clamp, smooth, noise, mesh } from './sdf.mjs';

const fold = (x, y, z, seed, wide, high) => noise(x * wide + seed, y * high + x * 4 + seed * 2, z * wide);
export const torso = (x0, y, z) => {
  const x = Math.abs(x0);
  let d = egg(x, y, z, 0, 2.68, -0.01, 0.475, 0.4, 0.305);
  d = join(d, egg(x, y, z, 0, 2.1, 0.0, 0.335, 0.56, 0.255), 0.2);
  d = join(d, ball(x, y, z, 0.47, 2.86, -0.01, 0.175), 0.16);
  d = join(d, rod(x, y, z, [0.4, 2.94, -0.03], [0.1, 3.12, -0.06], 0.1, 0.12), 0.12);
  return join(d, egg(x, y, z, 0.19, 2.68, 0.2, 0.2, 0.15, 0.12), 0.12);
};
const sleeve = (x, y, z) => rod(x, y, z, [0.5, 2.885, -0.005], [0.69, 2.43, 0.005], 0.196, 0.194);
const drape = (x0, y, z) => {
  const face = z > 0 ? 0 : 1.7, around = Math.atan2(x0, z);
  let sum = 0;
  for (const s of [1, -1]) {
    const px = (x0 - s * 0.43) * -s, py = y - 2.62, r = Math.hypot(px, py), turn = Math.atan2(py, px);
    const reach = smooth(0.05, 0.2, r) * smooth(0.85, 0.3, r);
    [[-0.42, 0.1, 0.019], [-0.86, 0.09, 0.024], [-1.24, 0.08, 0.02]].forEach(([at, wide, tall], i) => { const off = (turn - at - 0.1 * Math.sin(r * 6 + s + i * 2 + face)) / wide; sum += tall * reach * Math.exp(-off * off); });
  }
  [[1.86, 0.4, 0.02], [2.0, 2.3, 0.022], [2.17, 4.4, 0.016]].forEach(([at, phase, tall]) => { const off = (y - at - 0.045 * Math.sin(around * 2 + phase + face) - 0.02 * Math.sin(around * 5 + phase)) / 0.036; sum += tall * (0.35 + 0.65 * Math.abs(Math.sin(around * 1.5 + phase))) * Math.exp(-off * off); });
  return sum + 0.02 * Math.sin(around * 7 + 1 + face) * smooth(1.98, 1.66, y);
};
const neck = (x, y, z) => { const py = y - 3.075 - (z + 0.06) * -0.32; return [Math.hypot(x * 1.02, z + 0.055), py]; };

export const shirt = (x0, y, z) => {
  const x = Math.abs(x0), body = torso(x0, y, z);
  const low = smooth(2.75, 1.8, y), side = smooth(0.12, 0.4, x);
  let d = body - 0.024 - low * 0.078 - drape(x0, y, z) - 0.006 * fold(x0, y, z, 3, 7, 3.4) * (0.5 + side) * low;
  d = Math.max(d, 1.63 + 0.02 * Math.cos(x * 6) - y);
  const [r, py] = neck(x, y, z);
  return carve(d, Math.max(r - 0.2, -0.03 - py), 0.02);
};
export const cloth = (x, y, z) => {
  let arm = sleeve(x, y, z) - 0.014 * Math.exp(-(((y - 2.56 - 0.05 * Math.sin(z * 9)) / 0.035) ** 2)) - 0.012 * Math.exp(-(((y - 2.7 - 0.06 * Math.sin(z * 7 + 2)) / 0.04) ** 2)) - 0.005 * fold(x, y, z, 7, 9, 9);
  arm = Math.max(arm, 2.36 + (x - 0.67) * -0.28 - y);
  return carve(arm, rod(x, y, z, [0.65, 2.48, 0.005], [0.7, 2.2, 0.005], 0.165, 0.175), 0.02);
};
export const collar = (x0, y, z) => { const [r, py] = neck(Math.abs(x0), y, z); return Math.hypot((r - 0.212) * 1.2, (py - 0.018) * 0.72) - 0.028; };
export const cuff = (x, y, z) => { const ax = 0.6805 - (y - 2.4) * 0.28, r = Math.hypot(x - ax, z - 0.005), py = y - 2.372 + (x - 0.67) * 0.28; return Math.hypot((r - 0.196) * 1.3, py * 0.62) - 0.02; };

export const shorts = (x0, y, z) => {
  const x = Math.abs(x0);
  let d = egg(x, y, z, 0, 1.74, -0.01, 0.345, 0.29, 0.262);
  d = join(d, egg(x, y, z, 0.15, 1.66, -0.13, 0.17, 0.18, 0.15), 0.1);
  let leg = rod(x, y, z, [0.2, 1.66, 0], [0.28, 1.1, 0.015], 0.225, 0.285) - 0.014 * fold(x0, y, z, 5, 8, 5) * smooth(1.75, 1.3, y);
  leg = Math.max(leg, 1.195 + (x - 0.27) * 0.12 - y);
  leg = carve(leg, rod(x, y, z, [0.27, 1.28, 0.012], [0.284, 0.95, 0.015], 0.215, 0.25), 0.02);
  return Math.max(join(d, leg, 0.07), y - 1.92);
};
export const hem = (x, y, z) => { const r = Math.hypot(x - 0.277, z - 0.014), py = y - 1.19 - (x - 0.27) * 0.12; return Math.hypot((r - 0.264) * 1.25, py * 0.55) - 0.024; };

const finger = (x, y, z, k, grow) => {
  const curl = [1.15, 0.95, 0.8, 0.6][k], long = [0.098, 0.12, 0.128, 0.114][k], spread = (k - 1.5) * 0.1;
  let from = [0.622, [1.728, 1.716, 1.712, 1.72][k], -0.062 + k * 0.0425], d = 9;
  [[0.3, 0.44, 0.0285, 0.0275], [0.95, 0.32, 0.0275, 0.0265], [1.6, 0.26, 0.0265, 0.0235]].forEach(([turn, part, r0, r1]) => {
    const a = curl * turn, step = long * part, to = [from[0] - Math.sin(a) * step, from[1] - Math.cos(a) * step, from[2] + spread * step];
    d = Math.min(d, rod(x, y, z, from, to, r0 + grow, r1 + grow));
    from = to;
  });
  return d;
};
export const hand = (x0, y0, z0, grow = 0) => {
  const x = 0.63 + (x0 - 0.63) / 1.42, y = 1.9 + (y0 - 1.9) / 1.42, z = z0 / 1.42;
  let palm = slab(x, y, z, 0.63, 1.785, 0.002, 0.036 + grow, 0.08 + grow, 0.078 + grow, 0.036 + grow);
  palm = join(palm, egg(x, y, z, 0.608, 1.8, 0.052, 0.04 + grow, 0.062 + grow, 0.042 + grow), 0.03);
  let d = palm;
  for (let k = 0; k < 4; k++) d = Math.min(d, join(palm, finger(x, y, z, k, grow), 0.014));
  const thumb = Math.min(rod(x, y, z, [0.606, 1.806, 0.066], [0.588, 1.742, 0.108], 0.034 + grow, 0.03 + grow), rod(x, y, z, [0.588, 1.742, 0.108], [0.566, 1.682, 0.112], 0.03 + grow, 0.0245 + grow));
  return join(d, thumb, 0.02);
};
export const arm = (x, y, z) => {
  let d = rod(x, y, z, [0.6, 2.75, 0], [0.63, 2.36, -0.005], 0.13, 0.112);
  d = join(d, egg(x, y, z, 0.62, 2.55, 0.03, 0.115, 0.17, 0.12), 0.06);
  d = join(d, rod(x, y, z, [0.63, 2.36, -0.008], [0.63, 1.87, 0.01], 0.106, 0.074), 0.05);
  d = join(d, egg(x, y, z, 0.642, 2.2, 0.012, 0.116, 0.18, 0.112), 0.07);
  return join(d, hand(x, y, z), 0.045);
};
export const glove = (x, y, z) => {
  const palm = hand(x, y, z, 0.022), wrist = Math.max(rod(x, y, z, [0.63, 2.0, 0.005], [0.63, 1.8, 0.01], 0.092, 0.088), y - 1.985);
  const pads = 0.005 * Math.sin(y * 95);
  return join(palm - (y < 1.82 ? pads : 0), wrist, 0.03);
};
export const thigh = (x, y, z) => {
  let d = rod(x, y, z, [0.235, 1.6, 0], [0.24, 0.97, 0.005], 0.2, 0.125);
  d = join(d, egg(x, y, z, 0.262, 1.22, 0.06, 0.13, 0.22, 0.125), 0.07);
  d = join(d, egg(x, y, z, 0.24, 0.965, 0.075, 0.082, 0.092, 0.07), 0.04);
  d = join(d, rod(x, y, z, [0.24, 0.96, 0], [0.24, 0.7, -0.01], 0.122, 0.115), 0.05);
  return Math.max(d, 0.7 - y, y - 1.36) + 0.06 * smooth(1.24, 1.38, y);
};
export const sock = (x, y, z) => {
  let d = rod(x, y, z, [0.24, 0.86, 0], [0.24, 0.24, -0.01], 0.128, 0.09);
  d = join(d, egg(x, y, z, 0.24, 0.62, -0.055, 0.128, 0.2, 0.13), 0.07);
  d = join(d, egg(x, y, z, 0.24, 0.53, 0.055, 0.082, 0.24, 0.07), 0.05);
  d = join(d, egg(x, y, z, 0.24, 0.2, 0.02, 0.098, 0.1, 0.12), 0.05);
  d -= 0.007 * noise(x * 8, y * 24, z * 8) * smooth(0.42, 0.24, y);
  return Math.max(d, y - 0.88);
};
export const band = (x, y, z) => { const r = Math.hypot(x - 0.24, z + 0.004); return Math.hypot((r - 0.135) * 1.3, (y - 0.838) * 0.5) - 0.024; };
const last = (x, z) => { const px = x - 0.245 - 0.02 * smooth(0, 0.4, z), w = lerp(0.088, 0.116, smooth(-0.05, 0.2, z)); return [px, w]; };
export const boot = (x, y, z) => {
  let d = egg(x, y, z, 0.255, 0.108, 0.235, 0.112, 0.088, 0.2);
  d = join(d, rod(x, y, z, [0.243, 0.125, -0.045], [0.255, 0.105, 0.2], 0.094, 0.088), 0.07);
  d = join(d, rod(x, y, z, [0.24, 0.2, 0.0], [0.252, 0.13, 0.18], 0.098, 0.07), 0.05);
  d = join(d, egg(x, y, z, 0.24, 0.15, -0.085, 0.084, 0.115, 0.07), 0.04);
  d = Math.max(d, 0.045 - y, y - 0.262 + z * 0.35);
  return carve(d, rod(x, y, z, [0.24, 0.4, -0.02], [0.24, 0.21, -0.01], 0.1, 0.09), 0.018);
};
export const sole = (x, y, z) => {
  const [px, w] = last(x, z);
  const plan = Math.hypot(px / w, Math.max(0, Math.abs(z - 0.15) - 0.17) / 0.12) - 1;
  let d = Math.max(plan * 0.09, Math.abs(y - 0.052) - 0.02) - 0.008;
  [[0.19, 0.31], [0.315, 0.3], [0.185, 0.19], [0.325, 0.18], [0.19, -0.05], [0.29, -0.05]].forEach(([sx, sz]) => { d = join(d, rod(x, y, z, [sx, 0.05, sz], [sx, 0.006, sz], 0.026, 0.016), 0.012); });
  return d;
};
export const laces = (x, y, z) => {
  let d = 9;
  for (let i = 0; i < 4; i++) { const t = i / 3, cy = lerp(0.248, 0.178, t), cz = lerp(0.085, 0.235, t), w = lerp(0.05, 0.042, t); d = Math.min(d, rod(x, y, z, [0.25 - w, cy - 0.02, cz + 0.005], [0.25, cy, cz], 0.0115), rod(x, y, z, [0.25, cy, cz], [0.25 + w, cy - 0.02, cz + 0.005], 0.0115)); }
  return Math.min(d, rod(x, y, z, [0.25, 0.262, 0.07], [0.305, 0.248, 0.1], 0.01), rod(x, y, z, [0.25, 0.262, 0.07], [0.195, 0.248, 0.1], 0.01));
};

export const whole = (x0, y, z) => {
  const x = Math.abs(x0);
  let d = Math.min(torso(x0, y, z) - 0.03, sleeve(x, y, z));
  if (y < 2) d = Math.min(d, shorts(x0, y, z), thigh(x, y, z));
  if (y < 1.1) d = Math.min(d, sock(x, y, z), boot(x, y, z), sole(x, y, z));
  if (y > 1.5) d = Math.min(d, arm(x, y, z), collar(x0, y, z));
  return Math.min(d, egg(x, y, z, 0, 3.82, 0, 0.43, 0.56, 0.45), rod(x, y, z, [0, 3.4, -0.05], [0, 2.9, -0.08], 0.19));
};

const L = (field, min, max, cell) => () => mesh(field, min, max, cell);
export const PARTS = {
  shirt: L(shirt, [-0.98, 1.5, -0.45], [0.98, 3.3, 0.5], 0.0165),
  sleeve: L(cloth, [0.2, 2.2, -0.34], [1.0, 3.2, 0.34], 0.0145),
  collar: L(collar, [-0.32, 2.85, -0.4], [0.32, 3.3, 0.3], 0.01),
  cuff: L(cuff, [0.38, 2.2, -0.3], [0.98, 2.55, 0.3], 0.01),
  shorts: L(shorts, [-0.62, 1.05, -0.42], [0.62, 2.0, 0.42], 0.0155),
  hem: L(hem, [-0.05, 1.08, -0.32], [0.6, 1.3, 0.34], 0.01),
  arm: L(arm, [0.36, 1.26, -0.24], [0.86, 2.85, 0.3], 0.0095),
  glove: L(glove, [0.34, 1.24, -0.26], [0.9, 2.05, 0.34], 0.009),
  thigh: L(thigh, [-0.02, 0.6, -0.26], [0.52, 1.7, 0.28], 0.014),
  sock: L(sock, [0.04, 0.05, -0.26], [0.44, 0.95, 0.24], 0.0105),
  band: L(band, [0.04, 0.72, -0.24], [0.44, 0.94, 0.24], 0.009),
  boot: L(boot, [0.08, 0.0, -0.22], [0.42, 0.34, 0.5], 0.009),
  sole: L(sole, [0.08, -0.04, -0.22], [0.42, 0.14, 0.5], 0.0085),
  laces: L(laces, [0.14, 0.1, 0.0], [0.36, 0.32, 0.3], 0.0055),
};

const pair = (list) => { const total = list.reduce((sum, [, w]) => sum + w, 0); return list.filter(([, w]) => w > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([bone, w]) => [bone, w / total]); };
export const WEIGHTS = {
  shirt: (x, y) => { const up = smooth(1.72, 2.12, y); return pair([['spine', up], ['hips', 1 - up]]); },
  sleeve: (x, y, z, s) => { const free = smooth(2.98, 2.8, y - (x - 0.55) * 0.5); return pair([['arm' + s, lerp(0.72, 1, free)], ['spine', lerp(0.28, 0, free)]]); },
  collar: () => [['spine', 1]],
  cuff: (x, y, z, s) => [['arm' + s, 1]],
  shorts: (x, y, z, s) => { const side = smooth(0, 0.16, Math.abs(x)), leg = smooth(1.78, 1.42, y) * lerp(0.35, 1, side); const other = s == 'L' ? 'R' : 'L'; return pair([['leg' + s, leg * lerp(0.5, 1, side)], ['leg' + other, leg * lerp(0.5, 0, side)], ['hips', 1 - leg]]); },
  hem: (x, y, z, s) => [['leg' + s, 1]],
  arm: (x, y, z, s) => { const t = smooth(2.25, 2.45, y); return pair([['arm' + s, t], ['fore' + s, 1 - t]]); },
  glove: (x, y, z, s) => [['fore' + s, 1]],
  thigh: (x, y, z, s) => { const t = smooth(0.86, 1.06, y); return pair([['leg' + s, t], ['shin' + s, 1 - t]]); },
  sock: (x, y, z, s) => { const t = smooth(0.13, 0.27, y); return pair([['shin' + s, t], ['foot' + s, 1 - t]]); },
  band: (x, y, z, s) => [['shin' + s, 1]],
  boot: (x, y, z, s) => { const t = smooth(0.19, 0.29, y) * 0.6; return pair([['shin' + s, t], ['foot' + s, 1 - t]]); },
  sole: (x, y, z, s) => [['foot' + s, 1]],
  laces: (x, y, z, s) => [['foot' + s, 1]],
  head: (x, y) => { const t = smooth(-0.34, -0.04, y); return pair([['head', t], ['spine', 1 - t]]); },
};
