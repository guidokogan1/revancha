import * as T from 'three';
import { cone, blob, melt, slice, carve, off } from '../mundos/sculpt.js';

const V = (x, y, z) => new T.Vector3(x, y, z), hold = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, both = [1, -1];
export const PART = { skin: 0, hair: 1, knit: 2, rib: 3, felt: 4, glove: 5, sock: 6, boot: 7, sole: 8, lace: 9, digit: 10, eye: 11, brow: 12, arc: 13, stud: 14, cap: 15, strap: 16, maw: 17, teeth: 18 };
const CHIN = 3.5, EYES = { x: 0.2, y: 0.775 }, BROW = { x: 0.213, y: 1.01 }, LIPS = 0.345;
const HIP = 2.07, OUT = 0.265, SHOULDER = [0.67, 3.03, 0.02], UPPER = V(0.43, -0.9, -0.03).normalize(), FORE = V(0.36, -0.86, 0.36).normalize(), LONG = 0.66;
export const SHIFT = { arm: [0.67 - 0.45, 3.03 - 3.23], leg: [0.265 - 0.21, 0] };
const flip = (v, s) => V(v.x * s, v.y, v.z), shoulder = (s) => V(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]), elbow = (s) => shoulder(s).addScaledVector(flip(UPPER, s), LONG), on = (a, way, far) => a.clone().addScaledVector(way, far);
const field = (f, box) => { f.box = box; return f; }, lifted = (f, y) => field((a, b, c) => f(a, b - y, c), f.box.map((v, i) => v + (i % 3 == 1 ? y : 0)));
const dig = (f, g, k) => field((x, y, z) => { const d = f(x, y, z), far = k - d; if (far <= 0 || off(g.box, x, y, z) > far * far) return d; const e = -g(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; }, f.box);

const FACE = { wide: 0.5, taper: 0.09, front: 0.765, back: -0.46, high: 1.5, round: 0.39 };
const massOf = (shape) => {
  const { wide, taper, front, back, high, round } = { ...FACE, ...shape }, mid = (front + back) / 2, deep = (front - back) / 2;
  return field((x, y, z) => {
    const jaw = 0.32 * soft(0.42, -0.2, z) * hold(1 - y / 0.95, 0, 1.3), h = y - jaw, thin = 1 - taper * soft(0.35, 1.35, h) - 0.03 * soft(0.38, 0, h), a = Math.abs(x) / thin, b = z + 0.05 * soft(0.55, 1.35, h) + 0.02 * soft(0.3, 0, h) + 0.9 * Math.min(x * x, 0.2) * soft(-0.05, 0.5, z) - mid, r = round, rx = a - wide + r, ry = Math.abs(h - high / 2) - high / 2 + r, rz = Math.abs(b) - deep + r;
    return (Math.hypot(Math.max(rx, 0), Math.max(ry, 0), Math.max(rz, 0)) + Math.min(Math.max(rx, ry, rz), 0) - r) * 0.74;
  }, [-wide - 0.05, -0.05, back - 0.1, wide + 0.05, high + 0.05, front + 0.05]);
};
const depth = (mass, x, y) => { let z = 1.2; for (let i = 0; i < 90; i++) { const d = mass(x, y, z); if (d < 0.0008 || z < -1) break; z -= d * 1.05; } return z; };
const TERMS = (x, y) => { const a = x * x, b = y - 0.7; return [1, a, a * a, b, b * b, b * b * b, b ** 4, a * b, a * b * b, a * a * b]; };
const fitted = (mass) => {
  const n = 10, m = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (let x = 0; x <= 0.4; x += 0.04) for (let y = 0.1; y <= 1.2; y += 0.05) { const k = TERMS(x, y), z = depth(mass, x, y); if (z < 0) continue; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) m[i][j] += k[i] * k[j]; m[i][n] += k[i] * z; } }
  for (let i = 0; i < n; i++) { let p = i; for (let k = i; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k; [m[i], m[p]] = [m[p], m[i]]; const d = m[i][i]; m[i] = m[i].map((v) => v / d); for (let k = 0; k < n; k++) if (k != i) { const f = m[k][i]; m[k] = m[k].map((v, j) => v - f * m[i][j]); } }
  return m.map((row) => row[n]);
};

const sheet = (at, nu, nv, wrapU = false) => {
  const position = [], normal = [], weft = [], index = [], e = 0.004;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = at(u, v), a = at(wrapU ? u + e : Math.min(1, u + e), v).sub(at(wrapU ? u - e : Math.max(0, u - e), v)), b = at(u, Math.min(1, v + e)).sub(at(u, Math.max(0, v - e))), n = a.cross(b);
    if (n.lengthSq() < 1e-16) n.copy(at(u, v < 0.5 ? 0 : 1)).sub(at(u, v < 0.5 ? 0.06 : 0.94));
    n.normalize(); position.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); weft.push(u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; index.push(a, b, d, a, d, c); }
  return { position, normal, weft, index };
};
const sausage = (path, thick, { flat = 1, up = V(0, 0, 1), around = 12, along = 14, ends = 0.18, tip = 1, knots = 0 } = {}) => {
  const point = (t) => path(hold(t, 0, 1)), frame = (t) => { const way = point(Math.min(1, t + 0.02)).sub(point(Math.max(0, t - 0.02))).normalize(), side = way.clone().cross(typeof up == 'function' ? up(t) : up).normalize(); return [side, side.clone().cross(way).normalize()]; };
  return sheet((u, v) => { const t = 0.5 - 0.5 * Math.cos(v * Math.PI), out = Math.min(t, 1 - t) / ends, cap = out < 1 ? Math.sqrt(Math.max(0, 1 - (1 - out) ** 2)) : 1, r = thick * cap * (1 + (tip - 1) * t) * (knots ? 0.62 + 0.5 * Math.abs(Math.sin(t * Math.PI * knots)) ** 0.7 : 1), [a, b] = frame(t), turn = -u * Math.PI * 2; return point(t).addScaledVector(a, Math.cos(turn) * r).addScaledVector(b, Math.sin(turn) * r * flat); }, around, along, true);
};
const hoop = (at, axis, wide, fat, tall, squeeze = 1, around = 44) => {
  const base = Math.abs(axis.y) > 0.99 ? V(1, 0, 0) : V(0, 1, 0).cross(axis).normalize(), other = axis.clone().cross(base).normalize();
  return sheet((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, out = base.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a) * squeeze), far = wide + Math.cos(b) * fat; return at.clone().addScaledVector(out, far).addScaledVector(axis, -Math.sin(b) * tall); }, around, 10, true);
};
const chain = (path, r, n = 4) => melt(0.01, ...Array.from({ length: n }, (_, i) => cone(path(i / n), path((i + 1) / n), r)));
const bend = (a, b, c) => (t) => a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);
const trail = (points) => { const curve = new T.CatmullRomCurve3(points, false, 'centripetal'); return (t) => curve.getPointAt(hold(t, 0, 1)); };

const SCALP = { at: V(0, 0.9, 0.05), r: V(0.5, 0.57, 0.58) }, WHORL = V(0.05, 0.8, 0.52).normalize();
const chance = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const HAIR = {
  mechones: () => {
    const locks = [], east = V(1, 0, 0).addScaledVector(WHORL, -WHORL.x).normalize(), north = WHORL.clone().cross(east), spot = (theta, phi, far) => { const n = WHORL.clone().multiplyScalar(Math.cos(theta)).addScaledVector(east, Math.sin(theta) * Math.cos(phi)).addScaledVector(north, Math.sin(theta) * Math.sin(phi)); return n.multiply(SCALP.r).multiplyScalar(far).add(SCALP.at); };
    const rows = [[10, 5, 40, 1.66, 0.112], [32, 8, 40, 1.8, 0.116], [56, 10, 38, 1.84, 0.118], [80, 11, 36, 1.8, 0.118], [104, 11, 32, 1.64, 0.114], [125, 10, 25, 1.5, 0.11]];
    rows.forEach(([from, count, span, lift, thick], row) => { for (let i = 0; i < count; i++) {
      const id = row * 20 + i, phi = ((i + (row % 2) * 0.5 + chance(id, 1) * 0.16) / count) * Math.PI * 2, a = ((from + chance(id, 2) * 4) * Math.PI) / 180, b = a + ((span + chance(id, 3) * 6) * Math.PI) / 180, start = spot(a, phi, 1.0), end = spot(b, phi + chance(id, 4) * 0.12, lift + chance(id, 5) * 0.05), mid = spot((a + b) / 2, phi, (1 + lift) / 2 + 0.03);
      const face = (p) => p.z > 0.2 && p.y < 1.24 + Math.abs(p.x) * 0.1 - soft(0.3, 0.52, Math.abs(p.x)) * 0.4, ear = (p) => Math.abs(p.x) > 0.3 && p.y < 0.8 && p.z > -0.14;
      if (face(end) || face(mid) || face(start) || ear(end) || ear(mid) || end.y < 0.1) continue;
      locks.push([bend(start, mid, end), thick * (1 + chance(id, 6) * 0.07)]);
    } });
    const lay = (a, b, c, r) => locks.push([bend(V(...a), V(...b), V(...c)), r]);
    lay([0.12, 1.42, 0.55], [0.1, 1.45, 0.82], [-0.05, 1.26, 0.85], 0.108); lay([-0.05, 1.42, 0.52], [-0.24, 1.44, 0.78], [-0.36, 1.23, 0.72], 0.102); lay([0.2, 1.42, 0.5], [0.33, 1.46, 0.74], [0.42, 1.27, 0.66], 0.1);
    lay([-0.22, 1.4, 0.42], [-0.46, 1.4, 0.6], [-0.6, 1.14, 0.48], 0.104); lay([0.32, 1.4, 0.4], [0.52, 1.4, 0.54], [0.63, 1.16, 0.42], 0.104);
    [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].forEach((x, i) => lay([x * 0.8, 0.78, -0.36], [x * 1.05, 0.54, -0.68 + Math.abs(x) * 0.35], [x * 1.05, [0.4, 0.2, 0.27, 0.19, 0.27, 0.2, 0.4][i], -0.58 + Math.abs(x) * 0.35], 0.1));
    both.forEach((s) => { lay([s * 0.38, 1.36, 0.34], [s * 0.62, 1.36, 0.06], [s * 0.86, 1.22, -0.2], 0.1); lay([s * 0.44, 1.24, 0.4], [s * 0.64, 1.14, 0.14], [s * 0.8, 0.98, -0.2], 0.102); lay([s * 0.45, 1.3, 0.2], [s * 0.62, 1.2, -0.05], [s * 0.78, 1.08, -0.34], 0.104); lay([s * 0.46, 1.1, 0.24], [s * 0.64, 0.96, 0.0], [s * 0.78, 0.76, -0.3], 0.1); lay([s * 0.46, 0.98, 0.04], [s * 0.6, 0.8, -0.18], [s * 0.7, 0.52, -0.4], 0.098); });
    lay([0.02, 1.42, 0.05], [0.03, 1.6, -0.3], [0.06, 1.42, -0.66], 0.106); [1, -1].forEach((s) => lay([s * 0.2, 1.4, 0.0], [s * 0.3, 1.52, -0.32], [s * 0.36, 1.28, -0.66], 0.104)); lay([0.44, 1.14, 0.24], [0.57, 1.0, 0.32], [0.5, 0.7, 0.26], 0.092); lay([-0.44, 1.14, 0.24], [-0.57, 1.0, 0.32], [-0.5, 0.7, 0.26], 0.092);
    lay([0.04, 1.42, 0.3], [0.1, 1.68, 0.32], [0.2, 1.84, 0.2], 0.108); lay([-0.08, 1.42, 0.24], [-0.2, 1.68, 0.22], [-0.38, 1.78, 0.08], 0.104); lay([0.12, 1.45, 0.5], [0.12, 1.62, 0.66], [0.02, 1.55, 0.72], 0.11);
    return locks;
  },
};
const slide = (mass, a, b, far, lift = 0) => { const from = V(...a).sub(SCALP.at).normalize(), to = V(...b).sub(SCALP.at).normalize(), points = []; for (let i = 0; i <= 8; i++) { const way = from.clone().lerp(to, i / 8).normalize(); let r = 1.3; for (let k = 0; k < 40; k++) r -= (mass(SCALP.at.x + way.x * r, SCALP.at.y + way.y * r, SCALP.at.z + way.z * r) - far - lift * Math.sin((i / 8) * Math.PI)) * 0.9; points.push(way.multiplyScalar(r).add(SCALP.at)); } return trail(points); };
HAIR.cola = (mass) => {
  const locks = [], TIE = [0.06, 1.42, -0.42], lay = (points, r, more) => locks.push([trail(points.map((p) => V(...p))), r, more]), comb = (a, r, far = 0.03) => locks.push([slide(mass, a, TIE, far, 0.02), r, { tip: 0.94, flat: 0.72 }]);
  both.forEach((s) => { [[0.12, 1.4, 0.5], [0.3, 1.36, 0.42], [0.44, 1.24, 0.34], [0.5, 1.1, 0.26], [0.52, 0.95, 0.12]].forEach((a, i) => comb([s * a[0], a[1], a[2]], 0.12)); [[0.53, 0.86, -0.04], [0.5, 0.72, -0.16], [0.47, 0.56, -0.25], [0.4, 0.42, -0.34], [0.28, 0.33, -0.41], [0.14, 0.3, -0.45]].forEach((a) => comb([s * a[0], a[1], a[2]], 0.115)); });
  comb([0, 0.3, -0.46], 0.115);
  [[-0.31, 1.13, 0.085], [-0.17, 1.17, 0.095], [-0.02, 1.2, 0.092], [0.13, 1.16, 0.096], [0.28, 1.13, 0.088]].forEach(([x, y, r], i) => { const z = depth(mass, x, y) + 0.05; lay([[x * 0.55 + 0.02, 1.5, 0.3], [x * 0.85, 1.47, 0.58], [x, y + 0.13, z + 0.02], [x * 1.04, y, z]], r, { tip: 0.82 }); });
  both.forEach((s) => { lay([[s * 0.2, 1.48, 0.42], [s * 0.42, 1.33, 0.52], [s * 0.525, 1.05, 0.44], [s * 0.55, 0.72, 0.34], [s * 0.555, 0.4, 0.3]], 0.086, { tip: 0.5, along: 20 }); lay([[s * 0.32, 1.42, 0.3], [s * 0.5, 1.22, 0.36], [s * 0.565, 0.98, 0.26], [s * 0.575, 0.76, 0.2]], 0.078, { tip: 0.55 }); });
  const [a, b, c] = TIE;
  [[0.0, 0.06, -0.02, 0.0], [-0.17, 0.02, 0.06, 0.14], [0.18, 0.02, 0.06, 0.2], [-0.08, -0.06, 0.2, -0.08], [0.1, -0.06, 0.22, 0.05], [-0.24, -0.08, 0.22, 0.34], [0.26, -0.08, 0.24, 0.42]].forEach(([x, up1, near, end], i) => lay([[a + x * 0.35, b + up1 * 0.3, c + 0.03], [a + x * 0.7, b + 0.2 + up1, c - 0.24 + near * 0.6], [a + x * 1.15, b + 0.02 + up1, c - 0.6 + near], [a + x * 1.3, b - 0.55, c - 0.7 + near], [a + x * 1.15, b - 1.1, c - 0.6 + near], [a + x * 0.9, -0.22 + end, c - 0.5 + near]], 0.158, { tip: 0.42, along: 26, loose: 1 }));
  return locks;
};
HAIR.gorro = HAIR.calvo = () => [];
const curl = (at, way, r, long = 0.5) => { const a = at.clone().addScaledVector(way, -r * long * 2), b = at.clone().addScaledVector(way, r * long * 2); return [bend(a, at, b), r, { tip: 1, ends: 0.5, along: 8, around: 11, dot: at }]; };
const strewn = (n, at, size, keep, r, seed) => { const list = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + chance(i, seed) * 0.12, ring = Math.sqrt(1 - y * y), n1 = V(Math.cos(a) * ring, y, Math.sin(a) * ring), spot = n1.clone().multiply(size).multiplyScalar(1 + chance(i, seed + 1) * 0.03).add(at); if (!keep(spot)) continue; const way = V(chance(i, seed + 2), chance(i, seed + 3), chance(i, seed + 4)).cross(n1).normalize(); list.push(curl(spot, way, r * (1 + chance(i, seed + 5) * 0.1), 0.62)); } return list; };
HAIR.afro = () => strewn(150, V(0, 0.95, -0.06), V(0.8, 0.8, 0.76), (p) => p.y > 0.08 && !(p.z > 0.12 && p.y < 1.26 - Math.max(0, Math.abs(p.x) - 0.42) * 1.1) && !(Math.abs(p.x) > 0.4 && p.y < 0.86 && p.z > -0.16), 0.172, 3).concat(strewn(70, V(0, 0.92, -0.02), V(0.6, 0.66, 0.62), (p) => p.y > 0.3 && !(p.z > 0.1 && p.y < 1.24) && !(Math.abs(p.x) > 0.4 && p.y < 0.9), 0.17, 21));
HAIR.rulos = () => strewn(150, V(0, 1.1, -0.02), V(0.6, 0.58, 0.64), (p) => p.y > 0.42 && !(p.z > 0.16 && p.y < 1.24) && !(Math.abs(p.x) > 0.36 && p.y < 0.92 && p.z > -0.2), 0.125, 33).concat(Array.from({ length: 11 }, (_, i) => { const x = (i - 5) * 0.1, a = Math.abs(x); return curl(V(x, 1.36 - x * x * 0.5 + (i % 2) * 0.05, 0.66 - a * a * 1.1), V(chance(i, 2), 0.3, chance(i, 5)).normalize(), 0.115, 0.6); }), both.flatMap((s) => [[0.55, 1.16, 0.34], [0.57, 1.0, 0.2]].map((a, i) => curl(V(s * a[0], a[1], a[2]), V(0.2, 1, i - 0.4).normalize(), 0.11, 0.6))));
HAIR.flequillo = (mass) => {
  const locks = [], TOP = [0.06, 1.5, -0.1];
  [-0.46, -0.34, -0.21, -0.08, 0.06, 0.2, 0.33, 0.45].forEach((x, i) => locks.push([slide(mass, TOP, [x * 1.05 - 0.05, 1.13 + Math.abs(x) * 0.1 - (i % 2) * 0.07, 0.72 - x * x * 1.3], 0.05, 0.06), 0.115, { tip: 0.2, flat: 0.7 }]));
  both.forEach((s) => [[0.55, 0.66, 0.26], [0.57, 0.86, 0.08], [0.55, 0.56, -0.1], [0.5, 0.4, -0.28], [0.36, 0.24, -0.42], [0.2, 0.2, -0.48], [0.05, 0.16, -0.5]].forEach((a) => locks.push([slide(mass, TOP, [s * a[0], a[1], a[2]], 0.05, 0.05), 0.125, { tip: 0.3, flat: 0.72 }])));
  return locks;
};
HAIR.recto = () => strewn(130, V(0, 1.3, 0.09), V(0.49, 0.38, 0.63), (p) => p.y > 1.26 + Math.max(0, p.z - 0.3) * 0.1, 0.098, 9).concat([-0.28, -0.1, 0.1, 0.28].flatMap((x) => [-0.32, -0.12, 0.08, 0.28, 0.45].map((z) => curl(V(x, 1.66 - x * x * 0.4, z), V(chance(x * 9, z * 7), 0.2, chance(z * 5, 3)).normalize(), 0.105, 0.6))));
HAIR.jopo = (mass) => {
  const locks = [], lay = (points, r, more) => locks.push([trail(points.map((p) => V(...p))), r, more]);
  [-0.44, -0.31, -0.18, -0.05, 0.08, 0.21, 0.34, 0.45].forEach((x, i) => { const z = 0.62 - x * x * 0.9, up1 = 0.05 * Math.sin(i * 2.1); lay([[x, 1.31 - x * x * 0.5, z], [x + 0.07, 1.6 + up1 + x * 0.12, z + 0.13], [x * 0.92 + 0.17, 1.76 + up1 + x * 0.14, z - 0.14], [x * 0.8 + 0.13, 1.66, z - 0.5], [x * 0.75, 1.36, -0.42]], 0.125, { tip: 0.72, along: 22 }); });
  both.forEach((s) => { [[0.46, 1.24, 0.42], [0.5, 1.1, 0.32], [0.52, 0.96, 0.22], [0.53, 0.84, 0.1]].forEach((a, i) => locks.push([slide(mass, [s * a[0], a[1], a[2]], [s * (0.26 + i * 0.02), 0.86 - i * 0.16, -0.5], 0.0, 0.02), 0.1, { tip: 0.85, flat: 0.62 }])); [0.08, 0.24, 0.38].forEach((x, i) => locks.push([slide(mass, [s * x, 1.2, -0.44], [s * x * 1.15, 0.36 + i * 0.05, -0.46], 0.0, 0.02), 0.115, { tip: 0.8, flat: 0.62 }])); });
  return locks;
};
HAIR.melena = () => {
  const locks = [], lay = (points, r, more) => locks.push([trail(points.map((p) => V(...p))), r, more]), part = -0.1;
  both.forEach((s) => { for (let i = 0; i < 9; i++) { const a = 1.02 + (i / 8) * (Math.PI - 1.02), x = Math.sin(a), z = Math.cos(a), low = 0.14 + 0.05 * Math.sin(i * 2.7) + (i == 0) * 0.05; lay([[part, 1.5, 0.42 - i * 0.1], [part + (s * x * 0.62 - part) * 0.8, 1.4, z * 0.5 - 0.02 + (i < 3) * 0.05], [s * x * 0.78, 1.0, z * 0.7 - 0.08], [s * x * 0.87, 0.52, z * 0.74 - 0.1], [s * x * 0.72, low, z * 0.6 - 0.08]], 0.142, { tip: 0.82, along: 22, loose: i > 5 ? 0 : 0 }); } });
  lay([[part, 1.48, 0.48], [0.14, 1.42, 0.68], [0.38, 1.24, 0.6], [0.55, 0.98, 0.42], [0.62, 0.68, 0.36]], 0.12, { tip: 0.7, along: 20 }); lay([[part, 1.48, 0.44], [-0.26, 1.42, 0.62], [-0.45, 1.22, 0.52], [-0.58, 0.95, 0.4], [-0.62, 0.64, 0.35]], 0.115, { tip: 0.7, along: 20 });
  lay([[part, 1.5, 0.3], [0.1, 1.52, 0.5], [0.36, 1.36, 0.5], [0.6, 1.08, 0.3]], 0.13, { tip: 0.9 }); lay([[part, 1.5, 0.28], [-0.3, 1.5, 0.42], [-0.5, 1.3, 0.38], [-0.66, 1.05, 0.24]], 0.125, { tip: 0.9 });
  return locks;
};
HAIR.rodete = (mass) => {
  const locks = [], lay = (points, r, more) => locks.push([trail(points.map((p) => V(...p))), r, more]), TIE = [0, 1.46, -0.3], bun = V(0.02, 1.76, -0.34);
  both.forEach((s) => { [[0.07, 1.3, 0.64], [0.21, 1.27, 0.6], [0.34, 1.2, 0.52], [0.45, 1.08, 0.42], [0.51, 0.94, 0.28], [0.53, 0.84, -0.02], [0.5, 0.7, -0.16], [0.46, 0.55, -0.26], [0.38, 0.42, -0.35], [0.26, 0.34, -0.42], [0.12, 0.31, -0.46]].forEach((a) => locks.push([slide(mass, [s * a[0], a[1], a[2]], TIE, 0.035, 0.03), 0.108, { tip: 0.9, flat: 0.76 }])); lay([[s * 0.3, 1.36, 0.44], [s * 0.5, 1.2, 0.5], [s * 0.57, 0.96, 0.42], [s * 0.53, 0.76, 0.42], [s * 0.6, 0.56, 0.38], [s * 0.55, 0.36, 0.38], [s * 0.62, 0.2, 0.36]], 0.068, { tip: 0.42, along: 26 }); });
  for (let i = 0; i < 8; i++) { const from = (i / 8) * Math.PI * 2; locks.push([trail(Array.from({ length: 7 }, (_, k) => { const t = k / 6, a = from + t * 2.5, b = 0.35 + t * 2.4; return V(Math.sin(b) * Math.cos(a) * 0.25, -Math.cos(b) * 0.23, Math.sin(b) * Math.sin(a) * 0.25).add(bun); })), 0.125, { tip: 0.85, along: 18, loose: 0 }]); }
  return locks;
};
HAIR.trenzas = (mass) => {
  const locks = [], NAPE = [0, 0.66, -0.52];
  [0, 0.13, 0.26, 0.38, 0.47].forEach((x, i) => (i ? both : [1]).forEach((s) => { locks.push([slide(mass, [s * x, 1.31 - x * x * 0.9, 0.66 - x * x * 1.1], [s * x * 0.7, NAPE[1] + 0.22 - i * 0.09, NAPE[2]], 0.045, 0.02), 0.088, { tip: 1, along: 46, knots: 10, ends: 0.06, around: 9 }]); }));
  both.forEach((s) => [[0.52, 0.92, 0.18], [0.52, 0.76, -0.12]].forEach((a, i) => locks.push([slide(mass, [s * a[0], a[1], a[2]], [s * 0.2, 0.42 - i * 0.06, -0.5], 0.045, 0.02), 0.086, { tip: 1, along: 32, knots: 7, ends: 0.08, around: 10 }])));
  [[0, 0.0], [-0.15, 0.1], [0.15, 0.06], [-0.28, 0.24], [0.29, 0.2]].forEach(([x, low], i) => locks.push([trail([V(x * 0.7, 0.72, -0.5), V(x, 0.5, -0.66), V(x * 1.15, 0.18, -0.7), V(x * 1.2, -0.42 + low, -0.62)]), 0.112, { tip: 0.72, along: 40, knots: 7, ends: 0.08, loose: 0.3, around: 10 }]));
  return locks;
};
const DIGITS = { 2: [[[-0.13, 0.15], [-0.07, 0.24], [0.06, 0.24], [0.13, 0.14], [0.06, 0.0], [-0.14, -0.24]], [[-0.14, -0.24], [0.15, -0.24]]], 5: [[[0.13, 0.24], [-0.11, 0.24]], [[-0.11, 0.24], [-0.13, 0.04]], [[-0.13, 0.04], [0.04, 0.08], [0.14, -0.04], [0.12, -0.19], [0, -0.25], [-0.13, -0.19]]], 6: [[[0.12, 0.2], [0.02, 0.25], [-0.1, 0.14], [-0.14, -0.08], [-0.08, -0.23], [0.05, -0.24], [0.14, -0.12], [0.07, 0.01], [-0.06, 0.0], [-0.13, -0.08]]], 8: [[[0, 0.02], [-0.11, 0.08], [-0.1, 0.21], [0, 0.25], [0.1, 0.21], [0.11, 0.08], [0, 0.02]], [[0, 0.02], [-0.13, -0.06], [-0.13, -0.2], [0, -0.25], [0.13, -0.2], [0.13, -0.06], [0, 0.02]]], 3: [[[-0.125, 0.19], [-0.06, 0.24], [0.06, 0.24], [0.125, 0.18], [0.11, 0.06], [0.01, 0.015]], [[0.01, 0.015], [0.12, -0.04], [0.14, -0.15], [0.07, -0.24], [-0.06, -0.25], [-0.135, -0.19]]], 4: [[[0.05, 0.245], [-0.15, -0.09]], [[-0.15, -0.09], [0.15, -0.09]], [[0.06, 0.245], [0.06, -0.25]]], 7: [[[-0.14, 0.245], [0.14, 0.245]], [[0.14, 0.245], [0.03, 0.0], [-0.045, -0.255]], [[-0.14, 0.245], [-0.142, 0.17]]], 1: [[[-0.1, 0.15], [0.005, 0.245]], [[0.005, 0.245], [0.005, -0.25]], [[-0.11, -0.25], [0.12, -0.25]]], 9: [[[0.13, 0.03], [0.07, -0.01], [-0.08, -0.01], [-0.13, 0.03], [-0.138, 0.1], [-0.135, 0.19], [-0.09, 0.245], [0.07, 0.245], [0.13, 0.2], [0.138, 0.08], [0.138, -0.06], [0.132, -0.18], [0.08, -0.245], [-0.05, -0.25], [-0.13, -0.225]]] };

const settled = (mesh, f) => {
  const { position: p, normal: n } = mesh.attributes, e = 0.012;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i);
    for (let k = 0; k < 3; k++) { const d = hold(f(x, y, z), -0.03, 0.03); x -= a * d; y -= b * d; z -= c * d; }
    const u = f(x + e, y - e, z - e), v = f(x - e, y - e, z + e), w = f(x - e, y + e, z - e), q = f(x + e, y + e, z + e); a = u - v - w + q; b = w - u - v + q; c = v - u - w + q;
    const l = Math.hypot(a, b, c) || 1; p.setXYZ(i, x, y, z); n.setXYZ(i, a / l, b / l, c / l);
  }
  return mesh;
};

function partsOf(look, number, id, coarse) {
  const list = [], put = (region, make, weigh, shape, side = 0) => list.push({ region, make, weigh, shape, side }), solid = (region, shape, weigh, step, side) => put(region, () => { const m = settled(carve(shape, step * coarse, true), shape), out = { position: [...m.attributes.position.array], normal: [...m.attributes.normal.array], weft: null, index: [...m.index.array] }; m.dispose(); return out; }, weigh, shape, side);
  const only = (name) => () => [[id[name], 1]], pair = (a, b, k) => [[id[a], 1 - k], [id[b], k]], few = (n) => Math.max(5, Math.round(n / (coarse > 1 ? 1.7 : 1)));
  const up = (points) => (t) => points(t).add(V(0, CHIN, 0)), head = only('head');

  const { limb = 1, waist = 1 } = look.cuerpo || {}, side = 0.1 + ((look.cara || {}).wide || 0.5), bare = look.barrio == 'gorro' || look.barrio == 'calvo', pulled = /cola|rodete|jopo|trenzas|rulos/.test(look.barrio), thick = { afro: 0.06, melena: 0.1, recto: 0.022 }[look.barrio] || 0.035, keeper = !!look.guantes, brows = (look.cara || {}).ceja || 0.053;
  const mass = massOf(look.cara), front = (x, y) => depth(mass, x, y), nose = { w: 0.152, h: 0.116, d: 0.15, y: 0.575, ...(look.cara || {}).nose };
  const ears = both.map((s) => { const turn = new T.Matrix4().makeRotationY(-s * 0.62).multiply(new T.Matrix4().makeRotationZ(s * -0.08)); return melt(0.05, dig(blob(V(s * side, 0.6, -0.01), V(0.165, 0.2, 0.078), turn), blob(V(s * (side + 0.02), 0.61, 0.09), V(0.092, 0.122, 0.06), turn), 0.05)); });
  const skull = melt(0.045, melt(0.07, mass, blob(V(0, nose.y, front(0, nose.y) + 0.055), V(nose.w, nose.h, nose.d))), ...ears);
  solid(PART.skin, lifted(skull, CHIN), head, 0.03, 1);
  solid(PART.skin, melt(0.05, cone(V(0, 3.2, -0.01), V(0, 3.86, 0.07), 0.31, 0.3)), (x, y) => pair('spine', 'head', soft(3.36, 3.6, y)), 0.05);

  if (!bare) { const cap = dig(slice(field((x, y, z) => mass(x, y, z) - thick, mass.box.map((v, i) => v + (i < 3 ? -0.05 - thick : 0.05 + thick))), V(0, 1.27, 0.5), V(0, -0.5, 0.82).normalize(), 0.04), melt(0.02, ...both.map((s) => blob(V(s * 0.6, 0.45, 0.1), V(0.34, 0.36, 0.36)))), 0.05);
  solid(PART.hair, lifted(slice(cap, V(0, pulled ? 0.36 : 0.56, 0), V(0, -1, 0.35).normalize(), 0.03), CHIN), head, 0.045, pulled || look.barrio == 'recto' ? -1 : 0); }
  HAIR[look.barrio](mass).forEach(([path, r, { tip = 1.04, flat = 1, along = 14, loose = 0, ends = 0.2, knots = 0, around = 14, dot } = {}], i) => { const line = up(path), centre = SCALP.at.clone().add(V(0, CHIN, 0)); put(PART.hair, () => sausage(line, r, { up: (t) => line(t).sub(centre), around: few(around), along: few(along), ends, tip, flat, knots }), head, dot ? blob(dot.clone().add(V(0, CHIN, 0)), V(r, r, r)) : chain(line, r * 0.9 * Math.min(1, (1 + tip) / 2)), loose + 0.1 + (i % 9) * 0.1); });
  if (look.barrio == 'gorro') gorro();
  if (look.barba) barba();
  if (look.bigote) bigote(look.bigote, 0.045);

  function gorro() {
    const at = V(0, 1.1 + CHIN, 0.09), axis = V(0, 0.95, -0.3).normalize(), ahead = V(1, 0, 0).cross(axis).normalize(), dome = (u, v) => { const a = -u * Math.PI * 2, t = v * Math.PI * 0.5, out = Math.cos(t) ** 0.72, high = Math.sin(t) ** 0.92; return at.clone().addScaledVector(V(1, 0, 0), Math.cos(a) * out * 0.6).addScaledVector(ahead, Math.sin(a) * out * 0.7).addScaledVector(axis, high * 0.72 - 0.05); };
    put(PART.cap, () => sheet(dome, few(56), few(18), true), head, blob(at.clone().addScaledVector(axis, 0.18), V(0.56, 0.42, 0.64)), 11);
    put(PART.cap, () => hoop(at.clone().addScaledVector(axis, 0.02), axis, 0.6, 0.07, 0.165, 1.14, few(56)), head, blob(at, V(0.62, 0.14, 0.7)), 8);
    const nape = slice(dig(slice(field((x, y, z) => mass(x, y, z) - 0.058, mass.box.map((v, i) => v + (i < 3 ? -0.09 : 0.09))), V(0, 0, -0.06), V(0, 0, 1), 0.06), melt(0.02, ...both.map((s) => blob(V(s * 0.62, 0.58, 0.06), V(0.24, 0.27, 0.2)))), 0.05), V(0, 0.3, -0.3), V(0, -1, 0), 0.12);
    solid(PART.hair, lifted(slice(nape, V(0, 0.98, 0), V(0, 1, 0), 0.03), CHIN), head, 0.045, -1);
  }
  function bigote(wide, out) {
    both.forEach((s) => { const line = trail([[-0.03, 0.452], [0.1, 0.474], [0.23, 0.41], [0.31, 0.335]].map(([x, y]) => V(s * x, y + CHIN, front(x, y) + out))); put(PART.hair, () => sausage(line, wide, { around: few(12), along: few(16), ends: 0.16, tip: 0.72 }), head, blob(V(0, CHIN + 0.1, 0.3), V(0.02, 0.02, 0.02)), -0.5); });
  }
  function barba() {
    const skin = (x, y, z) => mass(x, y, z) - 0.055 * (look.barrio == 'calvo' ? 1 - 0.9 * soft(0.5, 0.86, y) : 1) - 0.04 * soft(0.5, 0.1, y), rim = (x) => 0.4 + 0.2 * soft(0.18, 0.4, Math.abs(x)) + (look.barrio == 'calvo' ? 0.3 : 0.42) * soft(0.37, 0.54, Math.abs(x));
    const all = melt(0.12, field(skin, mass.box.map((v, i) => v + (i < 3 ? -0.12 : 0.12))), blob(V(0, 0.12, 0.42), V(0.41, 0.27, 0.36)));
    const cut = field((x, y, z) => { const d = all(x, y, z), e = (y - rim(x)) * 0.5, g = (0.1 + 0.12 * soft(0.5, 0.2, y) - z) * 0.9, k = 0.05, top = Math.max(e, g), h = Math.max(k - Math.abs(d - top), 0) / k; return Math.max(d, top) + h * h * k * 0.25; }, all.box);
    solid(PART.hair, lifted(cut, CHIN), head, 0.026, -1);
    list[list.length - 1].shape = blob(V(0, CHIN + 0.1, 0.3), V(0.02, 0.02, 0.02));
    bigote(0.064, 0.06);
  }

  both.forEach((s) => {
    const seat = (x, y, out = 0) => V(s * x, y + CHIN, front(x, y) + out), eyeAt = seat(EYES.x, EYES.y), slope = (front(EYES.x + 0.03, EYES.y) - front(EYES.x - 0.03, EYES.y)) / 0.06;
    put(PART.eye, () => sheet((u, v) => { const a = -u * Math.PI * 2, b = v * Math.PI, x = Math.cos(a) * Math.sin(b), y = Math.cos(b), z = Math.sin(a) * Math.sin(b); return V(eyeAt.x + x * 0.045, eyeAt.y + y * 0.093, eyeAt.z + z * 0.026 + x * s * 0.045 * slope); }, few(18), few(14), true), head, blob(eyeAt, V(0.03, 0.06, 0.01)), s);
    const arc = (t) => { const x = EYES.x + (t - 0.5) * 0.215, y = EYES.y - 0.035 + 0.082 * (1 - (2 * t - 1) ** 2); return seat(x, y, 0.004); };
    put(PART.arc, () => sausage(arc, 0.0185, { around: 8, along: 12, ends: 0.1 }), head, blob(eyeAt, V(0.01, 0.01, 0.01)), s);
    const line = (t) => { const x = 0.04 + t * 0.325, y = BROW.y + 0.04 * Math.sin(Math.min(1, t * 1.02) * Math.PI) - 0.022 * t; return seat(x, y, 0.018); };
    put(PART.brow, () => sausage(line, brows, { around: few(12), along: few(16), ends: 0.14, flat: 0.8 }), head, chain(line, 0.03), s);
  });
  const flat = (region, nu, nv) => put(region, () => { const m = sheet((u, v) => V(u, v, 0), nu, nv), n = m.weft.length / 2; return { ...m, position: Array.from({ length: n * 3 }, (_, i) => [0, CHIN + LIPS, 0.6][i % 3]), normal: Array.from({ length: n * 3 }, (_, i) => +(i % 3 == 2)) }; }, head, blob(V(0, CHIN + LIPS, 0.3), V(0.01, 0.01, 0.01)));
  flat(PART.maw, 18, 12); flat(PART.teeth, 18, 5);

  const trunk = melt(0.2, blob(V(0, 2.8, 0), V(0.64 * (1 + waist) / 2, 0.58, 0.39)), blob(V(0, 2.3, 0.02), V(0.59 * waist, 0.6, 0.43 * waist)), cone(V(-0.54, 2.98, -0.01), V(0.54, 2.98, -0.01), 0.27), blob(V(0, 3.17, 0), V(0.5, 0.27, 0.42))), shirt = slice(trunk, V(0, 1.97, 0), V(0, -1, 0), 0.07);
  const torso = (x, y) => { const arm = 0.42 * soft(0.48, 0.7, Math.abs(x)) * soft(2.75, 3.05, y), hips = 1 - soft(1.95, 2.5, y); return [[id[x > 0 ? 'armL' : 'armR'], arm], [id.spine, (1 - arm) * (1 - hips)], [id.hips, (1 - arm) * hips]]; };
  solid(PART.knit, shirt, torso, 0.05);
  put(PART.rib, () => hoop(V(0, 3.4, 0.02), V(0, 1, -0.1).normalize(), 0.39, 0.074, 0.078, 0.92, few(48)), only('spine'), field((x, y, z) => Math.hypot(Math.hypot(x, z) - 0.39, y - 3.4) - 0.06, [-0.5, 3.32, -0.5, 0.5, 3.48, 0.5]), 38);
  put(PART.rib, () => { const wide = (a) => { const dir = V(Math.sin(a), 0, Math.cos(a)); let r = 0.85; for (let i = 0; i < 40; i++) r -= trunk(dir.x * r, 2.12, dir.z * r) * 0.8; return r; }; return sheet((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, r = wide(a) - 0.02 + Math.cos(b) * 0.045; return V(Math.sin(a) * r, 2.02 + Math.sin(b) * 0.08, Math.cos(a) * r); }, few(52), 8, true); }, torso, blob(V(0, 2.0, 0), V(0.5, 0.08, 0.38)), -46);
  const chest = (x, y, way) => { let z = way * 0.8; for (let i = 0; i < 60; i++) z -= way * trunk(x, y, z) * 0.9; return z; };
  both.forEach((way) => (DIGITS[number] || DIGITS[9]).forEach((line) => { const size = way > 0 ? 1.02 : 1.25, path = trail(line.map(([x, y]) => { const a = way * x * size, b = (way > 0 ? 2.83 : 2.78) + y * size; return V(a, b, chest(a, b, way) + way * 0.012); })); put(PART.digit, () => sausage(path, 0.048 * size, { up: V(0, 0, way), around: 8, along: few(44), ends: 0.03, flat: 0.75 }), only('spine'), chain(path, 0.03, 10)); }));

  const split = (x, y) => { const left = soft(-0.06, 0.06, x), down = soft(2.12, 1.72, y); return [[id.hips, 1 - down], [id.legL, down * left], [id.legR, down * (1 - left)]]; };
  solid(PART.felt, melt(0.05, blob(V(0, 2.02 - (waist < 1) * 0.05, 0.01), V(0.52 * Math.min(1, waist ** 3), 0.27, 0.42 * Math.min(1, waist ** 3))), ...both.map((s) => slice(cone(V(s * 0.25, 1.95, 0), V(s * 0.35, 1.1, 0.01), 0.285, 0.315 * (1 + limb) / 2), V(0, 1.27, 0), V(s * 0.1, -1, 0).normalize(), 0.05))), split, 0.05);
  both.forEach((s) => {
    const n = s > 0 ? 'L' : 'R', w = flip(UPPER, s), f = flip(FORE, s), o = shoulder(s), e = elbow(s), bent = w.clone().add(f).normalize(), arm = only(`arm${n}`), fold = (x, y, z) => pair(`arm${n}`, `fore${n}`, soft(-0.16, 0.16, (x - e.x) * bent.x + (y - e.y) * bent.y + (z - e.z) * bent.z));
    if (keeper) {
      solid(PART.knit, slice(melt(0.07, cone(on(o, w, 0.02), e, 0.235, 0.215), blob(o.clone().add(V(-s * 0.05, -0.04, 0)), V(0.25, 0.235, 0.255)), cone(e, on(e, f, 0.6), 0.215, 0.205)), on(e, f, 0.6), f, 0.04), fold, 0.045, s);
      put(PART.rib, () => hoop(on(e, f, 0.6), f, 0.175, 0.05, 0.075, 1, few(32)), only(`fore${n}`), cone(on(e, f, 0.57), on(e, f, 0.63), 0.18), 24);
    } else {
    solid(PART.knit, slice(melt(0.06, cone(on(o, w, 0.02), on(o, w, 0.7), 0.235, 0.262), blob(o.clone().add(V(-s * 0.05, -0.04, 0)), V(0.25, 0.235, 0.255))), on(o, w, 0.565), w, 0.04), arm, 0.045, s);
    put(PART.rib, () => hoop(on(o, w, 0.57), w, 0.235, 0.052, 0.07, 1, few(32)), arm, cone(on(o, w, 0.545), on(o, w, 0.595), 0.23), 24);
    }
    if (!keeper) solid(PART.skin, melt(0.08, cone(on(o, w, 0.32), e, 0.195 * limb, 0.18 * limb), cone(e, on(e, f, 0.3), 0.18 * limb, 0.2 * limb), cone(on(e, f, 0.3), on(e, f, 0.74), 0.2 * limb, 0.175 * limb)), fold, 0.05);
    const palm = on(e, f, 0.88), out = V(0, 0, 1).addScaledVector(f, -f.z).normalize(), across = f.clone().cross(out).normalize().multiplyScalar(-s), turn = new T.Matrix4().makeBasis(across, f, out), G = 1.2 * (1 + limb) / 2, at = (a, b, c) => palm.clone().addScaledVector(across, a * G).addScaledVector(f, b * G).addScaledVector(out, c * G);
    if (keeper) {
      const tips = [[-0.17, 0.33], [-0.065, 0.41], [0.05, 0.42], [0.16, 0.36]], hand = only(`fore${n}`), limbs = tips.map(([z, far]) => cone(at(0, 0.08, z * 0.86), at(-0.03, far, z * 1.42), 0.092, 0.084)), thumb = melt(0.05, cone(at(-0.02, -0.08, 0.14), at(-0.05, 0.05, 0.3), 0.1, 0.095), cone(at(-0.05, 0.05, 0.3), at(-0.06, 0.18, 0.36), 0.095, 0.085));
      solid(PART.glove, melt(0.025, melt(0.05, blob(palm, V(0.17, 0.26, 0.27), turn), cone(on(e, f, 0.64), palm, 0.18, 0.19)), ...limbs, thumb), hand, 0.034);
      put(PART.strap, () => hoop(on(e, f, 0.72), f, 0.17, 0.045, 0.055, 1.08, few(28)), hand, cone(on(e, f, 0.7), on(e, f, 0.74), 0.17));
      [-0.115, -0.005, 0.105].forEach((z) => { const line = trail([at(0.066, 0.25, z * 1.16), at(0.132, 0.1, z), at(0.136, -0.04, z * 0.8)]); put(PART.strap, () => sausage(line, 0.021, { up: across, around: 6, along: 10, ends: 0.12 }), hand, chain(line, 0.01)); });
    } else {
    const fingers = [-0.15, -0.05, 0.05, 0.145].map((z, i) => melt(0.03, cone(at(0.1, 0.06, z), at(0.07, 0.2 - (i % 3 ? 0 : 0.025), z), 0.09), cone(at(0.07, 0.2 - (i % 3 ? 0 : 0.025), z), at(-0.1, 0.17, z * 0.92), 0.09, 0.086), cone(at(-0.1, 0.17, z * 0.92), at(-0.13, 0.04, z * 0.88), 0.086, 0.08)));
    solid(PART.skin, melt(0.03, melt(0.05, blob(palm, V(0.216, 0.25, 0.25), turn), cone(on(e, f, 0.66), palm, 0.175, 0.2)), melt(0.035, ...fingers), melt(0.05, cone(at(-0.05, -0.04, 0.19), at(-0.13, 0.08, 0.17), 0.1, 0.094), cone(at(-0.13, 0.08, 0.17), at(-0.185, 0.11, 0.04), 0.094, 0.084))), only(`fore${n}`), 0.036);
    }

    const x0 = s * OUT, knee = (x, y) => pair(`leg${n}`, `shin${n}`, soft(1.3, 0.96, y)), ankle = (x, y) => pair(`shin${n}`, `foot${n}`, soft(0.32, 0.14, y)), foot = only(`foot${n}`), x1 = x0 + s * 0.02;
    solid(PART.skin, melt(0.08, cone(V(x0 + s * 0.01, 1.74, 0), V(x0, 1.24, 0.01), 0.24 * limb, 0.215 * limb), blob(V(x0, 1.12, 0.035), V(0.21 * limb, 0.19, 0.205 * limb)), cone(V(x0, 1.1, 0), V(x0, 0.72, -0.02), 0.195 * limb, 0.2 * limb)), knee, 0.05);
    solid(PART.sock, melt(0.05, cone(V(x0, 0.9, -0.01), V(x0, 0.68, -0.025), 0.222, 0.235), cone(V(x0, 0.68, -0.025), V(x0, 0.24, -0.02), 0.235, 0.18)), (x, y) => ankle(x, y), 0.045, s);
    put(PART.rib, () => hoop(V(x0, 0.955, -0.01), V(0, 1, 0), 0.215, 0.044, 0.09, 1, few(32)), (x, y) => knee(x, y), cone(V(x0, 0.92, 0), V(x0, 0.99, 0), 0.2), 24);
    const last = (grow, low, high) => slice(slice(melt(0.12, cone(V(x1, 0.2, -0.14), V(x1, 0.27, -0.06), 0.19 + grow, 0.18 + grow), cone(V(x1, 0.16, 0.05), V(x1 + s * 0.035, 0.14, 0.46), 0.18 + grow, 0.205 + grow), blob(V(x1 + s * 0.035, 0.18, 0.5), V(0.215 + grow, 0.17 + grow, 0.22 + grow))), V(0, low, 0), V(0, -1, 0), 0.04), V(0, high, 0), V(0, 1, 0), 0.04);
    solid(PART.boot, melt(0.05, last(0, 0.05, 0.5), slice(cone(V(x1, 0.24, -0.06), V(x1, 0.5, -0.04), 0.2, 0.205), V(0, 0.44, 0), V(0, 1, 0.25).normalize(), 0.03)), foot, 0.04, s);
    put(PART.boot, () => hoop(V(x1, 0.455, -0.04), V(0, 1, 0.25).normalize(), 0.18, 0.045, 0.048, 1, few(26)), foot, blob(V(x1, 0.44, -0.04), V(0.2, 0.05, 0.2)), 0);
    solid(PART.sole, last(0.022, 0.035, 0.105), foot, 0.045);
    [[-0.1, -0.16], [0.1, -0.16], [-0.12, 0.22], [0.13, 0.22], [-0.08, 0.5], [0.13, 0.5]].forEach(([x, z]) => solid(PART.stud, cone(V(x1 + s * (z > 0 ? 0.03 : 0) + x, 0.06, z), V(x1 + s * (z > 0 ? 0.03 : 0) + x, 0.022, z), 0.05, 0.04), foot, 0.04));
    const boot = last(0, 0.05, 0.5), over = (x, z) => { let y = 0.7; for (let i = 0; i < 50; i++) y -= boot(x1 + x, y, z) * 0.8; return V(x1 + x, y + 0.012, z); };
    [0.17, 0.26, 0.35].forEach((z) => both.forEach((k) => put(PART.lace, () => sausage(trail([-0.1, -0.05, 0, 0.05, 0.1].map((x) => over(x, z + (k * x) * 0.3))), 0.019, { up: V(0, 1, 0), around: 6, along: 8, ends: 0.1 }), foot, blob(over(0, z), V(0.1, 0.02, 0.02)))));
    const knot = over(0, 0.13).add(V(0, 0.02, 0)); both.forEach((k) => { put(PART.lace, () => sausage(trail([knot, knot.clone().add(V(k * 0.09, 0.05, 0.02)), knot.clone().add(V(k * 0.17, 0.035, 0.05)), knot.clone().add(V(k * 0.14, 0.0, 0.09)), knot.clone().add(V(k * 0.02, 0.005, 0.02))]), 0.02, { up: V(0, 1, 0), around: 6, along: 14, ends: 0.05 }), foot, blob(knot, V(0.05, 0.02, 0.05))); put(PART.lace, () => sausage(trail([knot, knot.clone().add(V(k * 0.07, 0.01, 0.09)), over(k * 0.15, 0.27).add(V(0, 0.01, 0))]), 0.018, { up: V(0, 1, 0), around: 6, along: 8, ends: 0.08 }), foot, blob(knot, V(0.05, 0.02, 0.05))); });
  });
  list.fit = fitted(mass);
  return list;
}

const outward = (m) => {
  const { position: p, normal: n, index } = m; let volume = 0;
  for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]; volume += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  if (volume < -1e-6) { for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
  if ([...p, ...n].some((v) => !Number.isFinite(v))) console.error('broken part');
  return m;
};
const SHARP = 1, stock = new Map();
export function cuerpo(look, number, names) {
  const key = JSON.stringify([look.barrio, look.cara || 0, look.cuerpo || 0, look.barba || 0, look.guantes || 0, look.bigote || 0, number]); if (stock.has(key)) return stock.get(key);
  const id = Object.fromEntries(names.map((name, i) => [name, i])), all = { position: [], normal: [], aux: [], weft: [], bone: [], weight: [] }, index = [], ranges = []; let fit;
  [SHARP, 1.7, 3].forEach((coarse) => {
    const from = index.length, list = partsOf(look, number, id, coarse), near = list.map((one) => one.shape); fit = list.fit;
    const whole = (close, x, y, z, most) => { let d = most; for (const f of close) if (off(f.box, x, y, z) < d * d) { d = Math.min(d, f(x, y, z)); if (d <= 0) return 0; } return d; };
    list.forEach(({ region, make, weigh, side }) => {
      const m = outward(make()), start = all.position.length / 3, n = m.position.length / 3, low = [9, 9, 9], high = [-9, -9, -9]; for (let i = 0; i < n * 3; i++) { const v = m.position[i], k = i % 3; if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v; }
      const close = near.filter(({ box }) => [0, 1, 2].every((k) => box[k] - 0.5 < high[k] && box[k + 3] + 0.5 > low[k]));
      for (let i = 0; i < n; i++) {
        const x = m.position[i * 3], y = m.position[i * 3 + 1], z = m.position[i * 3 + 2], a = m.normal[i * 3], b = m.normal[i * 3 + 1], c = m.normal[i * 3 + 2], shade = region > 16 ? 1 : (whole(close, x + a * 0.1, y + b * 0.1, z + c * 0.1, 0.1) / 0.1 + whole(close, x + a * 0.24, y + b * 0.24, z + c * 0.24, 0.24) / 0.24) / 2;
        all.position.push(x, y, z); all.normal.push(a, b, c); all.aux.push(region, shade, side); all.weft.push(m.weft ? m.weft[i * 2] : 0, m.weft ? m.weft[i * 2 + 1] : 0);
        const pairs = weigh(x, y, z).filter(([, w]) => w > 0.001), sum = pairs.reduce((t, [, w]) => t + w, 0) || 1;
        for (let k = 0; k < 4; k++) { all.bone.push(pairs[k] ? pairs[k][0] : 0); all.weight.push(pairs[k] ? pairs[k][1] / sum : 0); }
      }
      for (const i of m.index) index.push(start + i);
    });
    ranges.push([from, index.length - from]);
  });
  const shape = new T.BufferGeometry(); [['position', 3], ['normal', 3], ['aux', 3], ['weft', 2]].forEach(([name, size]) => shape.setAttribute(name, new T.Float32BufferAttribute(all[name], size)));
  shape.setAttribute('skinIndex', new T.Uint8BufferAttribute(all.bone, 4)); shape.setAttribute('skinWeight', new T.Float32BufferAttribute(all.weight, 4)); shape.setIndex(index);
  shape.userData = { parts: { full: ranges[0], mid: ranges[1], low: ranges[2] }, fit }; stock.set(key, shape); return shape;
}

const pose = (brow, mouth, shut = [0, 0], wide = 1) => ({ left: brow[0], right: brow[1] || brow[0], mouth, shut, wide });
export const GESTOS = {
  calm: pose([[0, 0, 0]], [0.235, 0.055, 0, 0, 0, 0]),
  smile: pose([[0.04, 0.03, 0.02]], [0.26, 0.1, 0, 0, 0, 0]),
  grit: pose([[-0.42, -0.08, -0.025]], [0.225, 0.05, 0, 0, 0, 0.05]),
  awe: pose([[0.06, 0.075, 0.05]], [0.052, 0, 0.055, 0.06, 0, 0], [0, 0], 1.06),
  joy: pose([[0.08, 0.065, 0.045]], [0.225, 0.08, 0.015, 0.215, 1, 0], [1, 1]),
  worry: pose([[0.36, 0.02, 0]], [0.15, -0.045, 0, 0, 0, 0]),
  anger: pose([[-0.44, -0.09, -0.03]], [0.18, -0.07, 0, 0, 0, 0]),
  wink: pose([[-0.22, -0.045, 0], [-0.02, 0.05, 0.04]], [0.2, 0.075, 0, 0, 0, 0.11], [1, 0]),
  sad: pose([[0.5, 0.03, 0]], [0.185, -0.07, 0, 0, 0, 0]),
  shout: pose([[-0.3, -0.03, 0]], [0.165, 0.02, 0.05, 0.17, 1, 0]),
};
GESTOS.blink = GESTOS.calm;

export function materia(shared) {
  const make = (value) => ({ value }), tones = shared || { uTone: make(Array.from({ length: 20 }, () => new T.Color())), uSecond: make(new T.Color()), uDye: make(new T.Color()), uDraw: make(0), uCheek: make(new T.Color()), uFreckle: make(0), uBrowL: make(V(0, 0, 0)), uBrowR: make(V(0, 0, 0)), uShut: make(new T.Vector2()), uOpen: make(new T.Vector2(1, 1)), uMouth: make(new T.Vector4(0.24, 0.07, 0, 0)), uSlant: make(new T.Vector2()), uFit: make(new Array(10).fill(0)), uSeed: make(0), uFlash: make(0), uFlop: make(V(0, 0, 0)), uMood: make(new Array(11).fill(0)), uSoil: make(new T.Color()), uGrime: make(0), uSweat: make(0), uSway: make(0), uLift: make(new T.Vector2()), uLook: make(0), uBrow: make(new T.Vector2()), uLid: make(new T.Vector4()), uWarm: make(new T.Color()), uIris: make(new T.Color()), uShort: make(0), uStubble: make(0), uShirt: make(null), uGaze: make(new T.Vector2()) };
  const material = new T.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), f = (v) => v.toFixed(4); material.tones = tones;
  const shared3 = `uniform vec4 uMouth; uniform vec2 uSlant; uniform float uFit[10];
    float faceAt(vec2 p) { float a = p.x * p.x, b = p.y - 0.7; return uFit[0] + uFit[1] * a + uFit[2] * a * a + uFit[3] * b + uFit[4] * b * b + uFit[5] * b * b * b + uFit[6] * b * b * b * b + uFit[7] * a * b + uFit[8] * a * b * b + uFit[9] * a * a * b; }
    float lipAt(float t) { return ${f(LIPS)} + uMouth.y * (t * t - 0.5) + uSlant.y * t * 0.5; }`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tones);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aux; attribute vec2 weft; varying vec3 vAux, vRest, vFacing; varying vec2 vWeft; uniform vec3 uBrowL, uBrowR, uFlop; uniform vec2 uShut, uOpen; ${shared3}`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vAux = aux; vWeft = weft; vFacing = normal; float s = aux.z < 0.0 ? -1.0 : 1.0; vec2 was = position.xy - vec2(0.0, ${f(CHIN)}); bool moved = false; vec2 now = was; float sunk = 0.0;
        if (aux.x == 11.0) { vec2 mid = vec2(s * ${f(EYES.x)}, ${f(EYES.y)}); float shut = s > 0.0 ? uShut.x : uShut.y, open = s > 0.0 ? uOpen.x : uOpen.y; now = mid + (was - mid) * vec2(1.0 + (1.0 - open) * 0.25, max(0.1, open * (1.0 - shut))); sunk = step(0.75, shut) * 0.12; moved = true; }
        if (aux.x == 13.0) { sunk = (1.0 - step(0.75, s > 0.0 ? uShut.x : uShut.y)) * 0.12; }
        if (aux.x == 12.0) { vec3 b = s > 0.0 ? uBrowL : uBrowR; vec2 mid = vec2(s * ${f(BROW.x)}, ${f(BROW.y)}), d = was - mid; float a = -b.x * s, c = cos(a), n = sin(a), t = d.x / 0.17; now = mid + vec2(d.x * c - d.y * n, d.x * n + d.y * c) + vec2(0.0, b.y + b.z * (0.6 - t * t)); moved = true; }
        if (moved) { transformed.xy = now + vec2(0.0, ${f(CHIN)}); transformed.z += faceAt(now) - faceAt(was); } transformed.z -= sunk;
        if (aux.x > 16.5) { float t = weft.x * 2.0 - 1.0, x = t * uMouth.x * 1.06, half1 = sqrt(max(0.0, 1.0 - pow(abs(t), 2.6))), top = lipAt(t) + uMouth.z * half1 + 0.012, low = lipAt(t) - uMouth.w * half1 - 0.012; vec2 at; float deep;
          if (aux.x < 17.5) { at = vec2(x, mix(low, top, weft.y)); deep = 0.02 + 0.13 * sqrt(max(0.0, 1.0 - t * t)) * sqrt(max(0.0, sin(3.1416 * weft.y))); }
          else { float tall = min(0.066, (top - low) * 0.42) * uSlant.x; at = vec2(x * 0.98, top - tall * (1.0 - weft.y)); deep = 0.058 - 0.012 * sin(3.1416 * weft.y); }
          transformed = vec3(at.x, at.y + ${f(CHIN)}, faceAt(at) - deep - step(uMouth.z + uMouth.w, 0.012) * 0.25); }
        if (aux.x == 1.0 && aux.z > 0.05) transformed += uFlop * weft.y * weft.y * (aux.z > 1.0 ? 2.4 : 0.9);
        if (aux.x == 1.0 && aux.z < -0.1 && position.z > 0.3) { float t = clamp(was.x / uMouth.x, -1.0, 1.0);
          if (aux.z > -0.8) transformed.y += uMouth.y * (was.x * was.x / 0.07 - 0.4) * 0.45 + uMouth.z * 0.7;
          else { float line = lipAt(t), low = line - uMouth.w * sqrt(max(0.0, 1.0 - t * t)) - 0.03, d = length(vec2(max(0.0, abs(was.x) - uMouth.x * 0.92), max(max(was.y - line - uMouth.z, low - was.y), 0.0))); transformed.z -= 0.13 * (1.0 - smoothstep(0.012, 0.062, d)); } }
        vRest = aux.x == 11.0 || aux.x == 12.0 || aux.x == 13.0 || aux.x > 16.5 ? transformed : position;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAux, vRest, vFacing; varying vec2 vWeft; uniform vec3 uTone[20], uSecond, uCheek, uDye; uniform float uDraw, uSeed, uFlash, uFreckle; ${shared3}
      float hash3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float pits(vec3 p, float size, float some) { vec3 q = p / size, i = floor(q), d = fract(q) - 0.5; float a = hash3(i + 3.0), b = hash3(i + 7.0), c = hash3(i + 11.0); d -= (vec3(a, b, c) - 0.5) * 0.5; d.x *= 0.6 + b; return step(1.0 - some, c) * smoothstep(0.2, 0.04, length(d)); }
      float stitch(vec2 p) { float x = fract(p.x) * 2.0 - 1.0, leg = abs(x) * 2.0 - 1.0, y = fract(p.y - abs(x) * 0.62) * 2.0 - 1.0; return sqrt(max(0.0, 1.0 - 0.86 * leg * leg)) * sqrt(max(0.0, 1.0 - 0.8 * y * y)); }
      vec2 wrap(vec3 d, vec3 axis, vec3 fore, float count) { vec3 q = d - axis * dot(d, axis); return vec2(atan(dot(q, normalize(cross(axis, fore))), dot(q, fore)) / 6.28318 * count, dot(d, axis)); }
      vec2 loops(vec3 p) { float s = vAux.z < 0.0 ? -1.0 : 1.0;
        if (vAux.x > 5.5) return vec2(atan(p.x - s * ${f(OUT)}, p.z) / 6.28318 * 24.0, p.y * 19.0);
        if (abs(vAux.z) > 0.5) { vec2 q = wrap(p - vec3(s * ${f(SHOULDER[0])}, ${f(SHOULDER[1])}, ${f(SHOULDER[2])}), vec3(s * ${f(UPPER.x)}, ${f(UPPER.y)}, ${f(UPPER.z)}), vec3(0.0, ${f(UPPER.z)}, ${f(-UPPER.y)}), 26.0); return vec2(q.x, q.y * -18.5); }
        return vec2(atan(p.x, p.z * 1.4) / 6.28318 * 54.0, (p.y + max(0.0, 0.5 - length(p.xz * vec2(0.94, 1.36))) * 0.9) * 18.5); }
      int part = 0; float fine = 1.0, wide1 = 0.02;
      float mouthLine(vec2 p) { float t = p.x / uMouth.x, w = clamp(t, -1.0, 1.0); return length(vec2((t - w) * uMouth.x, p.y - lipAt(w))); }
      float height(vec3 p, vec2 w) {
        if (part == 0) { float h = (cloud(p * 5.0 + uSeed) - 0.5) * 0.013 + ((cloud(p * 13.0 + uSeed) - 0.5) * 0.0085 + (cloud(p * 29.0) - 0.5) * 0.0045) * fine - (pits(p + uSeed, 0.055, 0.42) * 0.0042 + pits(p * 1.0 + 9.3, 0.033, 0.4) * 0.0022) * fine;
          if (vAux.z > 0.5 && p.z > 0.2) { vec2 q = p.xy - vec2(0.0, ${f(CHIN)}); if (uMouth.z + uMouth.w < 0.012) { float d = mouthLine(q); h -= 0.02 * exp(-d * d / 0.00016) + 0.004 * exp(-d * d / 0.0016); float e = length(vec2(abs(q.x) - uMouth.x, q.y - lipAt(sign(q.x)))); h -= 0.012 * exp(-e * e / 0.0004); } }
          return h; }
        if (part == 1 && vAux.z < 0.0) { float r = cloud(vec3(p.x * 13.0, p.y * 4.2, p.z * 13.0)), n = cloud(vec3(p.x * 25.0, p.y * 7.0 + 3.0, p.z * 25.0)); return smoothstep(0.0, 0.16, abs(r - 0.5)) * 0.012 + smoothstep(0.0, 0.14, abs(n - 0.5)) * 0.007 * fine; }
        if (part == 15) return stitch(vec2(w.x * 46.0, w.y * vAux.z)) * 0.03 * fine + (cloud(p * 46.0) - 0.5) * 0.005 * fine;
        if (part == 5) return (cloud(p * 38.0) - 0.5) * 0.008 * fine + (cloud(p * 9.0) - 0.5) * 0.014;
        if (part == 16) return (cloud(p * 34.0) - 0.5) * 0.006 * fine;
        if (part == 1 || part == 12) { float a = w.x * 6.28318, l = w.y * 5.0, tw = sin(a * 2.0 + l * 5.0) * 0.12; vec3 q = vec3(cos(a) * 1.5, sin(a) * 1.5, l) + vAux.z * 37.0; float r = cloud(q * vec3(2.6, 2.6, 2.4) + tw), n = cloud(q * vec3(4.2, 4.2, 3.6) + 5.0); return (smoothstep(0.0, 0.14, abs(r - 0.5)) * 0.011 + smoothstep(0.0, 0.12, abs(n - 0.5)) * 0.007 + (cloud(p * 34.0) - 0.5) * 0.004 * fine) * (vAux.z == 0.0 ? 0.0 : 1.0); }
        if (part == 2 || part == 6) return stitch(loops(p)) * 0.026 * fine + (cloud(p * 46.0) - 0.5) * 0.005 * fine + (cloud(p * 3.4) - 0.5) * 0.045;
        if (part == 3) { float n = abs(vAux.z), k = fract(w.x * n) * 2.0 - 1.0; return sqrt(max(0.0, 1.0 - k * k * 0.92)) * 0.026 * fine + (cloud(p * 46.0) - 0.5) * 0.005 * fine; }
        if (part == 10) { return stitch(vec2(w.x * 3.0, w.y * 26.0)) * 0.02 * fine; }
        if (part == 4) return (cloud(p * 38.0) - 0.5) * 0.011 * fine + (cloud(p * 17.0) - 0.5) * 0.012 + (cloud(p * vec3(4.0, 1.6, 4.0)) - 0.5) * 0.05;
        if (part == 7) { return (cloud(p * 7.0) - 0.5) * 0.02 + smoothstep(0.0, 0.1, abs(cloud(p * 26.0) - 0.5)) * 0.004 * fine + (cloud(p * 40.0) - 0.5) * 0.004 * fine; }
        if (part == 9) return sin((w.y * 16.0 + w.x) * 6.28318) * 0.004 * fine;
        return 0.0; }`)
      .replace('#include <color_fragment>', `part = int(vAux.x + 0.5); vec3 tone = uTone[part]; float grain = max(length(dFdx(vRest)), length(dFdy(vRest))); wide1 = grain; fine = smoothstep(0.034, 0.012, grain); float shut = smoothstep(0.0, 0.9, vAux.y); vec2 q = vRest.xy - vec2(0.0, ${f(CHIN)});
        if (part == 0) { float k = cloud(vRest * 3.0 + uSeed); tone *= 0.9 + 0.12 * k + 0.1 * cloud(vRest * 24.0); tone *= 1.0 - 0.13 * pits(vRest + uSeed, 0.055, 0.42) * fine;
          if (vAux.z > 0.5 && uFreckle > 0.0 && vRest.z > 0.2) { float s = sign(q.x), dots = 0.0; vec2 c = vec2(abs(q.x) + s * 0.008, q.y + s * 0.012); vec2 spots[9] = vec2[9](vec2(0.25, 0.655), vec2(0.3, 0.7), vec2(0.355, 0.665), vec2(0.31, 0.625), vec2(0.26, 0.585), vec2(0.36, 0.59), vec2(0.405, 0.635), vec2(0.315, 0.55), vec2(0.4, 0.705)); for (int i = 0; i < 9; i++) { float r = 0.0125 + 0.006 * fract(float(i) * 0.618), w = grain * 0.7 + 0.002; dots = max(dots, smoothstep(r + w, r - w, length(c - spots[i]))); } tone = mix(tone, uCheek * 0.72, dots * uFreckle); }
          if (vAux.z > 0.5) { tone = mix(tone, uCheek, 0.55 * smoothstep(0.2, 0.06, length((vRest - vec3(0.0, ${f(CHIN + 0.53)}, 0.88)) * vec3(0.8, 1.0, 1.0))) + 0.4 * smoothstep(0.55, 0.72, abs(vRest.x)));
            if (vRest.z > 0.2) { float w = grain * 0.9, open = uMouth.z + uMouth.w, t = q.x / uMouth.x; if (open < 0.012) { float d = mouthLine(q); tone = mix(tone, vec3(0.055, 0.018, 0.012), 0.94 * smoothstep(0.0095 + w, 0.0095 - w, d)); }
              else { float h = sqrt(max(0.0, 1.0 - pow(min(1.0, abs(t)), 2.6))), h2 = pow(max(0.0, 1.0 - t * t), 0.6), mid = lipAt(clamp(t, -1.0, 1.0)); if (abs(t) < 1.0 && q.y < mid + uMouth.z * h && q.y > mid - uMouth.w * h2) discard; float d = max(abs(t) > 1.0 ? (abs(t) - 1.0) * uMouth.x : 0.0, max(q.y - mid - uMouth.z * h, mid - uMouth.w * h2 - q.y)); tone *= 1.0 - 0.45 * smoothstep(0.022, 0.0, d); } } } }
        if (part == 1 || part == 12) { float h = height(vRest, vWeft); tone *= vAux.z == 0.0 ? 0.5 : 0.72 + h * 18.0; }
        if (part == 1 && vAux.z < -0.8 && vRest.z > 0.3) { float t = clamp(q.x / (uMouth.x * 1.02), -1.0, 1.0), line = lipAt(t), high = line + uMouth.z * sqrt(1.0 - t * t) + 0.012, low = line - uMouth.w * pow(1.0 - t * t, 0.6) - 0.024; float d = length(vec2(max(0.0, abs(q.x) - uMouth.x * 1.02), max(max(q.y - high, low - q.y), 0.0))); float open = dot(normalize(vNormal), normalize(vViewPosition)); if (d < 0.016 && open > 0.42) discard; if (d < 0.016) tone *= 0.55; tone *= 1.0 - 0.4 * smoothstep(0.045, 0.016, d); }
        if (part == 15) tone *= mix(0.9, 0.5 + 0.58 * stitch(vec2(vWeft.x * 46.0, vWeft.y * vAux.z)), fine);
        if (part == 5) tone *= 0.88 + 0.2 * cloud(vRest * 30.0);
        if (part == 2 || part == 6) { vec2 l = loops(vRest); float h = stitch(l); if (part == 6) { float band = smoothstep(0.036 + grain, 0.036 - grain, abs(abs(vRest.y - 0.72) - 0.066)); tone = mix(tone, uSecond, band); } else if (uDraw > 0.5) { float w = grain + 0.004, arm = step(0.5, abs(vAux.z)), d; if (uDraw < 1.5) d = mix(0.085 - abs(fract(vRest.x / 0.34 + 0.5) - 0.5) * 0.34, -1.0, arm); else if (uDraw < 2.5) d = vRest.x; else if (uDraw < 3.5) d = mix(0.15 - abs((vRest.y - 2.68) * 0.72 + vRest.x * sign(vRest.z) * 0.8), -1.0, arm); else d = 0.09 - abs(fract((vRest.y - 0.05) / 0.36) - 0.5) * 0.36; tone = mix(tone, uDye, smoothstep(-w, w, d)); } tone *= mix(0.88, 0.46 + 0.62 * h, fine) * (0.93 + 0.14 * cloud(vRest * 30.0)); }
        if (part == 3) { float k = fract(vWeft.x * abs(vAux.z)) * 2.0 - 1.0; if (vAux.z < 0.0) tone = uTone[2]; tone *= mix(0.94, 0.68 + 0.36 * sqrt(max(0.0, 1.0 - k * k)), fine); }
        if (part == 10) tone *= mix(0.97, 0.78 + 0.26 * stitch(vec2(vWeft.x * 3.0, vWeft.y * 26.0)), fine);
        if (part == 4) { float w = grain * 0.8 + 0.003, bar = smoothstep(0.03 + w, 0.03 - w, abs(abs(vRest.z - 0.01) - 0.07)) * step(0.36, abs(vRest.x)); tone = mix(tone, uTone[3] * 0.95, bar); tone *= 0.82 + 0.36 * cloud(vRest * 42.0) * fine + 0.18 * (1.0 - fine); tone *= 1.0 - 0.35 * smoothstep(0.012, 0.004, abs(vRest.y - abs(vRest.x) * 0.1 - 1.345)); }
        if (part == 7) { tone *= 0.72 + 0.5 * cloud(vRest * 9.0); }
        if (part == 17) tone *= 0.5 + 0.5 * smoothstep(0.75, 0.1, vWeft.y);
        diffuseColor.rgb = tone; if (part > 10 && part != 14 && part != 15 && part != 16) shut = part > 16 ? 0.7 : 1.0; if (part == 0 && vAux.z > 0.5) shut = mix(shut, 1.0, 0.45); shut = mix(0.3, 1.0, shut);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), px = dFdx(vRest), py = dFdy(vRest); vec2 wx = dFdx(vWeft), wy = dFdy(vWeft); if (abs(wx.x) + abs(wy.x) > 0.5) { wx = vec2(0.0); wy = vec2(0.0); } float h0 = height(vRest, vWeft), hx = height(vRest + px, vWeft + wx) - h0, hy = height(vRest + py, vWeft + wy) - h0; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2) * 1.2; normal = normalize(abs(det) * normal + clamp(grad, -abs(det) * 1.3, abs(det) * 1.3)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = part == 11 || part == 13 ? 0.62 : part == 0 ? 0.74 : part == 7 ? 0.68 : part == 18 ? 0.6 : part == 1 || part == 12 ? 0.82 : 0.98;')
      .replace('#include <aomap_fragment>', 'vec3 bleed = part == 0 ? pow(vec3(shut), vec3(0.5, 1.0, 1.2)) : vec3(shut); reflectedLight.indirectDiffuse *= bleed; reflectedLight.directDiffuse *= mix(vec3(1.0), bleed, 0.4); reflectedLight.indirectSpecular *= shut * 0.5; reflectedLight.directSpecular *= part == 11 || part == 13 ? 0.35 : 0.8;')
      .replace('#include <opaque_fragment>', `float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        if (part == 0) outgoingLight += diffuseColor.rgb * vec3(0.34, 0.14, 0.09) * (0.2 + pow(edge, 2.0)) * 0.45 * shut;
        if (part == 2 || part == 3 || part == 4 || part == 5 || part == 15 || part == 6 || part == 10) outgoingLight += diffuseColor.rgb * vec3(1.0, 0.86, 0.72) * pow(edge, 2.6) * 0.5 * shut;
        if (part == 0) { float l = dot(outgoingLight, vec3(0.3, 0.55, 0.15)); outgoingLight = mix(outgoingLight, vec3(l) * vec3(1.12, 0.98, 0.86), 0.2 * smoothstep(0.4, 1.0, l)); }
        outgoingLight = mix(outgoingLight, vec3(1.0), uFlash);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'barrio';
  return material;
}

export const olvidar = (shape) => { for (const [key, one] of stock) if (one == shape) { stock.delete(key); shape.dispose(); } };
