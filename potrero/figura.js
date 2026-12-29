import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cone, blob, melt, slice, carve, off } from '../mundos/sculpt.js';
import { cuerpo } from './barrio.js';
const V = (x, y, z) => new T.Vector3(x, y, z), hold = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dig = (f, g, k) => { const one = (x, y, z) => { const d = f(x, y, z), far = k - d; if (far <= 0 || (g.box && off(g.box, x, y, z) > far * far)) return d; const e = -g(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; }; one.box = f.box; return one; };
const ring = (at, wide, thick, flat = 1) => { const one = (x, y, z) => Math.hypot(Math.hypot(x - at.x, (z - at.z) * flat) - wide, y - at.y) - thick, r = wide + thick; one.box = [at.x - r, at.y - thick, at.z - r, at.x + r, at.y + thick, at.z + r]; return one; };
const lock = (a, b, c, r, tip = 0.02) => { const parts = [], n = 5, p = (t) => V(...[0, 1, 2].map((i) => (1 - t) * (1 - t) * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i])), w = (t) => r * (0.72 + 0.9 * t * (1 - t)) * (1 - t ** 2.2) + tip * t; for (let i = 0; i < n; i++) parts.push(cone(p(i / n), p((i + 1) / n), w(i / n), w((i + 1) / n))); return melt(0.03, ...parts); };
const scalp = (az, el, far = 1) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return [Math.sin(a) * Math.cos(e) * 0.89 * far, 0.12 + Math.sin(e) * 0.92 * far, -0.08 + Math.cos(a) * Math.cos(e) * 0.96 * far]; };
const strand = (az, el, az2, el2, far, r, puff = 0.18, tip = 0.03) => lock(scalp(az, el, 0.92), scalp((az + az2) / 2, (el + el2) / 2, (1 + far) / 2 + puff), scalp(az2, el2, far), r, tip);
const wave = (i, k) => Math.sin(i * 12.9898 + k * 4.1) * 0.5;
const balls = (n, far, r, low, front) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + 0.5) * (1 - low) / n, a = i * 2.39996, c = Math.sqrt(1 - y * y), x = Math.sin(a) * c, z = Math.cos(a) * c; return [x, y, z, i]; }).filter(([x, y, z]) => y > (z > 0.1 ? front - Math.abs(x) * 0.35 : low)).map(([x, y, z, i]) => blob(V(x * far, 0.14 + y * far * 0.96, -0.1 + z * far), V(1, 1, 1).multiplyScalar(r * (1 + wave(i, 1) * 0.35))));
const fan = (list, make) => list.map((v, i) => make(v, i));
const HAIR = {
  buzz: () => [],
  mop: () => [blob(V(0, 0.36, -0.27), V(0.86, 0.9, 0.86)), ...fan([-66, -46, -27, -9, 9, 27, 46, 66], (az, i) => lock(scalp(az * 0.7 + 20, 80, 0.94), scalp(az * 0.95 + 6, 62, 1.3 + wave(i, 1) * 0.12), scalp(az * 1.04 - 9 + wave(i, 4) * 12, 37 + wave(i, 2) * 14, 1.08), 0.17, 0.012)), ...fan([-60, -30, 0, 30, 60, 90, 120, 150, 180, 210, 240, 270], (az, i) => lock(scalp(az + 40, 82, 0.95), scalp(az + 14, 64, 1.44 + wave(i, 3) * 0.24), scalp(az - 12, 36 + wave(i, 5) * 22, 1.4 + wave(i, 2) * 0.26), 0.18, 0.008)), ...fan([-128, -104, -82, 82, 104, 128], (az, i) => lock(scalp(az, 46, 0.94), scalp(az, 20, 1.18), scalp(az * 0.98, -8 + wave(i, 2) * 12, 1.06), 0.17, 0.02)), ...fan([146, 168, 190, 214], (az, i) => lock(scalp(az, 40, 0.94), scalp(az, 6, 1.18), scalp(az + 5, -34 + wave(i, 2) * 12, 1.04), 0.19, 0.02))],
  cola: () => [blob(V(0, 0.34, -0.27), V(0.84, 0.88, 0.86)), ...fan([-60, -40, -20, 0, 20, 40, 60], (az) => lock(scalp(az, 47, 0.95), scalp(az * 0.95, 74, 1.42), [0, 0.86, -0.92], 0.15, 0.1)), ...fan([-125, -160, 165, 130], (az) => lock(scalp(az, -4, 0.95), scalp(az, 36, 1.08), [0, 0.8, -0.96], 0.17, 0.1)), ...fan([-34, -14, 10], (az, i) => lock(scalp(az + 26, 62, 0.95), scalp(az + 4, 60, 1.2), scalp(az - 26, 44 + i * 5, 1.07), 0.12, 0.01)), lock(scalp(62, 46, 0.95), scalp(72, 20, 1.12), scalp(66, -22, 1.02), 0.08, 0.01), blob(V(0, 0.86, -1.0), V(0.15, 0.17, 0.12)), ...fan([-0.24, -0.08, 0.1, 0.26], (x, i) => lock([x * 0.3, 0.88, -1.02], [x * 1.6, 1.25 - i * 0.05, -1.95], [x * 2.3, -0.75 - (i % 2) * 0.35, -1.6], 0.2, 0.012))],
  crop: () => [...fan([-62, -38, -14, 10, 34, 58], (az, i) => strand(az * 0.8, 66, az * 1.05 + 8, 36 + wave(i, 2) * 9, 1.13, 0.24, 0.16)), ...fan([-80, -48, -16, 16, 48, 80], (az, i) => strand(az + 20, 82, az + 6, 58 + wave(i, 5) * 8, 1.2, 0.25, 0.14)), ...fan([-150, -110, 110, 150, 180], (az) => strand(az, 70, az, 30, 1.08, 0.3, 0.08, 0.1))],
  quiff: () => [...fan([-50, -32, -14, 4, 22, 40, 56], (az, i) => lock(scalp(az, 44, 0.9), scalp(az - 6, 50 + (i % 2) * 6, 1.62 - i * 0.05 + (i % 2) * 0.08), scalp(az + 40, 74 - i * 5, 1.5 - i * 0.05 + (i % 3) * 0.07), 0.23, 0.03)), ...fan([-55, -20, 15, 50], (az, i) => lock(scalp(az, 68, 0.9), scalp(az + 5, 80, 1.46), scalp(az + 100, 74, 1.36 + (i % 2) * 0.08), 0.26, 0.04)), ...fan([130, 165, 200, 230], (az) => strand(az, 72, az, 26, 1.07, 0.3, 0.1, 0.1))],
  spikes: () => [...fan([-54, -30, -4, 22, 48], (az, i) => lock(scalp(az, 48, 0.88), scalp(az, 52, 1.4), scalp(az + 10 + wave(i, 2) * 16, 66 + wave(i, 4) * 8, 1.74 + wave(i, 1) * 0.2), 0.27, 0.02)), ...fan([-90, -45, 0, 45, 90], (az, i) => lock(scalp(az, 72, 0.88), scalp(az, 76, 1.4), scalp(az + 8, 78, 1.78 + wave(i, 6) * 0.2), 0.27, 0.02)), ...fan([-115, -85, 85, 115], (az) => lock(scalp(az, 40, 0.88), scalp(az, 48, 1.25), scalp(az * 1.04, 58, 1.46), 0.26, 0.02)), ...fan([145, 180, 215], (az) => lock(scalp(az, 40, 0.88), scalp(az, 40, 1.3), scalp(az, 48, 1.5), 0.3, 0.02))],
  slick: () => [...fan([-52, -31, -10, 11, 32, 53], (az, i) => lock(scalp(az, 46, 0.93), scalp(az * 0.9, 74, 1.36), scalp(180 - az * 0.7, 48, 1.12), 0.21, 0.09)), ...fan([150, 180, 210], (az) => strand(az, 55, az, -12, 1.08, 0.28, 0.06, 0.08))],
  mullet: () => [...fan([-60, -36, -12, 12, 36, 60], (az, i) => strand(az * 0.8, 68, az * 1.1 - 10, 40 + wave(i, 2) * 12, 1.18, 0.25, 0.2)), ...fan([-90, -30, 30, 90], (az) => strand(az, 84, az + 25, 58, 1.24, 0.27, 0.12)), ...fan([112, 134, 157, 180, 203, 226, 248], (az, i) => lock(scalp(az, 35, 0.9), scalp(az, -8, 1.3), [Math.sin(az * Math.PI / 180) * 0.78, -1.12 + wave(i, 3) * 0.2, -0.98 + Math.abs(az - 180) * 0.004], 0.3, 0.03))],
  crest: () => [62, 78, 94, 112, 130, 150].map((el, i) => { const e = el * Math.PI / 180, at = (far, lean) => [0, 0.12 + Math.sin(e + lean) * 0.92 * far, -0.08 + Math.cos(e + lean) * 0.96 * far]; return lock(at(0.86, 0), at(1.35, 0.03), at(1.68 - Math.abs(i - 2) * 0.07, 0.2), 0.29, 0.03); }),
  long: () => [...fan([4, 28, 52], (az, i) => lock(scalp(az - 6, 74, 0.95), scalp(az + 34, 46, 1.36), scalp(78 + i * 10, -8, 1.12), 0.25, 0.07)), ...fan([-2, -28, -52], (az, i) => lock(scalp(az - 2, 74, 0.95), scalp(az - 34, 46, 1.36), scalp(-78 - i * 10, -8, 1.12), 0.25, 0.07)), ...fan([92, 114, 136, 158, 180, 202, 224, 246, 268], (az, i) => lock(scalp(az, 40, 0.92), scalp(az, -10, 1.22), [Math.sin(az * Math.PI / 180) * 0.92, -1.0 + wave(i, 2) * 0.16, -0.1 + Math.cos(az * Math.PI / 180) * 0.86], 0.29, 0.05))],
  bun: () => [...fan([-54, -32, -10, 12, 34, 56], (az) => lock(scalp(az, 44, 0.94), scalp(az * 0.9, 74, 1.2), [0, 1.04, -0.6], 0.2, 0.14)), ...fan([-104, -126, -150, 180, 150, 126, 104], (az) => lock(scalp(az, Math.abs(az) < 110 ? 14 : -4, 0.94), scalp(az, 36, 1.12), [0, 1.0, -0.66], 0.22, 0.14)), blob(V(0, 1.24, -0.72), V(0.36, 0.33, 0.36)), lock([0.3, 1.2, -0.52], [0, 1.62, -0.6], [-0.32, 1.24, -0.86], 0.16, 0.08)],
  pony: () => [...fan([-54, -32, -10, 12, 34, 56], (az) => lock(scalp(az, 44, 0.94), scalp(az * 0.9, 74, 1.2), [0, 0.94, -0.88], 0.2, 0.14)), ...fan([-130, -165, 165, 130], (az) => lock(scalp(az, -4, 0.94), scalp(az, 36, 1.14), [0, 0.9, -0.92], 0.24, 0.14)), lock([0, 0.96, -0.9], [0.1, 1.5, -1.7], [0.3, 0.1, -1.95], 0.36, 0.04), lock([0, 0.92, -0.92], [-0.12, 1.2, -1.75], [-0.02, -0.25, -1.75], 0.3, 0.04)],
  curls: () => balls(70, 1.03, 0.2, -0.4, 0.4),
  afro: () => [blob(V(0, 0.42, -0.34), V(1.1, 1.02, 0.94)), ...balls(110, 1.2, 0.2, -0.4, 0.56)],
};
const PLAIN = {
  mop: () => [blob(V(0, 0.36, -0.14), V(0.9, 0.9, 0.94)), blob(V(0.12, 0.72, 0.42), V(0.62, 0.3, 0.42)), blob(V(-0.42, 0.62, 0.36), V(0.36, 0.28, 0.4))],
  cola: () => [blob(V(0, 0.3, -0.16), V(0.88, 0.93, 0.95)), lock([0, 0.78, -0.92], [0, 1.0, -1.7], [0, -0.55, -1.5], 0.32, 0.08)],
};
const KIND = { curls: 1, afro: 1, buzz: 2 };
const J = { hip: 2.07, out: 0.21, thigh: 0.94, shin: 0.93, spine: 2.23, side: 0.45, top: 3.23, upper: 0.66, fore: 0.9, neck: 3.56 }, SKULL = 0.63, HEAD = V(0, J.neck + 0.52, 0.05);
export const BONES = [
  ['hips', null, 0, J.hip, 0], ['spine', 'hips', 0, J.spine - J.hip, 0], ['head', 'spine', 0, J.neck - J.spine, 0],
  ['armL', 'spine', J.side, J.top - J.spine, 0.02], ['foreL', 'armL', 0, -J.upper, 0], ['armR', 'spine', -J.side, J.top - J.spine, 0.02], ['foreR', 'armR', 0, -J.upper, 0],
  ['legL', 'hips', J.out, 0, 0], ['shinL', 'legL', 0, -J.thigh, 0], ['footL', 'shinL', 0, -J.shin, 0], ['legR', 'hips', -J.out, 0, 0], ['shinR', 'legR', 0, -J.thigh, 0], ['footR', 'shinR', 0, -J.shin, 0],
];
const id = Object.fromEntries(BONES.map(([name], i) => [name, i]));
export const REGION = { skin: 0, hair: 1, shirt: 2, trim: 3, shorts: 4, hem: 5, socks: 6, boots: 7, sole: 8, laces: 9, glove: 10, eye: 11, band: 12, lid: 13, globe: 14, gum: 15, lips: 16, maw: 17, teeth: 18, tongue: 19 };
export const MOODS = ['blink', 'angry', 'sad', 'awe', 'calm', 'smile', 'laugh', 'frown', 'grit', 'shout', 'grin'];
export const FACES = 1;
const UPPER = V(0.43, -0.9, -0.03).normalize(), FORE = V(0.36, -0.86, 0.36).normalize(), flip = (v, s) => V(v.x * s, v.y, v.z);
const shoulder = (s) => V(s * J.side, J.top, 0.02), elbow = (s) => shoulder(s).addScaledVector(flip(UPPER, s), J.upper);

export function bind(bones) {
  const rest = {}, plain = {}, spot = (at, way) => new T.Matrix4().compose(at, new T.Quaternion().setFromUnitVectors(V(0, -1, 0), way), V(1, 1, 1)).invert();
  BONES.forEach(([name, parent, x, y, z]) => { const [a, b, c] = parent ? plain[parent] : [0, 0, 0]; plain[name] = [a + x, b + y, c + z]; rest[name] = new T.Matrix4().makeTranslation(-plain[name][0], -plain[name][1], -plain[name][2]); });
  [['L', 1], ['R', -1]].forEach(([n, s]) => { rest[`arm${n}`] = spot(shoulder(s), flip(UPPER, s)); rest[`fore${n}`] = spot(elbow(s), flip(FORE, s)); });
  return new T.Skeleton(bones, BONES.map(([name]) => rest[name]));
}

const on = (from, way, far) => from.clone().addScaledVector(way, far);
function torso(look, keeper) {
  const list = [], put = (region, shape, weigh, step = 0.045, extra) => list.push({ region, shape, weigh, step: step * (step < 0.034 ? 1.2 : 1.3), extra });
  const { wide = 1, belly = 0, limb = 1, slouch = 1 } = look.build || {}, two = (a, b, k) => [[id[a], 1 - k], [id[b], k]], sides = [['L', 1], ['R', -1]];
  const trunk = melt(0.14, blob(V(0, 2.96, 0), V(0.45 * wide, 0.44, 0.3)), blob(V(0, 2.42, 0.02 + belly * 0.1), V((0.38 + belly * 0.1) * wide, 0.5, 0.28 + belly * 0.16)), cone(V(-0.3 * wide, 3.2, -0.01), V(0.3 * wide, 3.2, -0.01), 0.15)), loose = melt(0.16, trunk, cone(V(0, 2.6, 0.02), V(0, 2.02, 0.02), 0.31 + belly * 0.05, 0.36 + belly * 0.05), cone(V(-0.2, 2.75, 0.01), V(-0.2, 2.1, 0.01), 0.27 + belly * 0.05), cone(V(0.2, 2.75, 0.01), V(0.2, 2.1, 0.01), 0.27 + belly * 0.05), blob(V(0, 1.98, 0.01), V(0.5 + belly * 0.05, 0.22, 0.36 + belly * 0.05)));
  const cloth = (x, y, z) => { const n = x > 0 ? 'L' : 'R', arm = soft(-0.02, 0.14, trunk(x, y, z)) * soft(0.34, 0.5, Math.abs(x)) * soft(2.35, 2.6, y), hips = 1 - soft(1.95, 2.5, y); return [[id[`arm${n}`], arm], [id.spine, (1 - arm) * (1 - hips)], [id.hips, (1 - arm) * hips]]; };
  const sleeves = sides.map(([, s]) => { const w = flip(UPPER, s), o = shoulder(s); return LOOK.pixel ? slice(cone(on(o, w, 0.0), on(o, w, 0.86), 0.185, 0.235), on(o, w, 0.6), w, 0.03) : slice(cone(on(o, w, 0.0), on(o, w, 0.86), 0.158, 0.205), on(o, w, 0.58), w, 0.05); });
  if (LOOK.pixel) put(REGION.shirt, slice(melt(0.08, loose, ...sleeves), V(0, 1.93, 0), V(0, -1, 0), 0.03), cloth, 0.04, 'cloth');
  else { put(REGION.shirt, slice(loose, V(0, 1.93, 0), V(0, -1, 0), 0.03), (x, y) => { const arm = 0.4 * soft(0.3, 0.46, Math.abs(x)) * soft(2.85, 3.15, y), hips = 1 - soft(1.95, 2.5, y); return [[id[x > 0 ? 'armL' : 'armR'], arm], [id.spine, (1 - arm) * (1 - hips)], [id.hips, (1 - arm) * hips]]; }, 0.04, 'cloth'); sides.forEach(([n, s], i) => put(REGION.shirt, melt(0.05, sleeves[i], blob(shoulder(s).add(V(-s * 0.03, -0.015, 0)), V(0.16, 0.155, 0.16))), () => [[id[`arm${n}`], 1]], 0.04, 'cloth')); }
  sides.forEach(([n, s]) => put(REGION.shirt, blob(shoulder(s).addScaledVector(flip(UPPER, s), 0.015), V(0.165, 0.165, 0.165)), () => [[id[`arm${n}`], 1]], 0.05, 'cap'));
  put(REGION.trim, ring(V(0, 3.36, 0.02), 0.19, 0.042), () => [[id.spine, 1]], 0.03);
  put(REGION.skin, melt(0.05, cone(V(0, 3.2, 0), V(0, 3.74, 0.03), 0.145, 0.14), blob(V(0, 3.52, 0.14), V(0.045, 0.06, 0.05))), (x, y) => two('spine', 'head', soft(3.4, 3.65, y)));
  const legSplit = (x, y) => { const left = soft(-0.06, 0.06, x), down = soft(2.12, 1.72, y); return [[id.hips, 1 - down], [id.legL, down * left], [id.legR, down * (1 - left)]]; };
  put(REGION.shorts, melt(0.03, blob(V(0, 2.04, 0), V(0.4 + belly * 0.04, 0.24, 0.31)), ...sides.map(([, s]) => slice(cone(V(s * 0.18, 1.98, 0), V(s * 0.335, 1.06, 0.01), 0.215, 0.235), V(0, 1.24, 0), V(s * 0.12, -1, 0).normalize(), 0.03))), legSplit, 0.042);
  sides.forEach(([n, s]) => {
    const w = flip(UPPER, s), f = flip(FORE, s), e = elbow(s), o = shoulder(s), bent = w.clone().add(f).normalize(), fold = (x, y, z) => two(`arm${n}`, `fore${n}`, soft(-0.13, 0.13, (x - e.x) * bent.x + (y - e.y) * bent.y + (z - e.z) * bent.z)), r = limb;
    put(keeper ? REGION.shirt : REGION.skin, melt(0.05, cone(on(o, w, 0.36), e, (LOOK.pixel ? 0.115 : 0.14) * r, (LOOK.pixel ? 0.095 : 0.105) * r), blob(e, V(0.1, 0.1, 0.1).multiplyScalar(r)), cone(e, on(e, f, 0.26), 0.098 * r, 0.118 * r), cone(on(e, f, 0.26), on(e, f, 0.78), 0.118 * r, 0.078 * r)), fold, 0.034, keeper ? 'cap' : undefined);
    const palm = on(e, f, 0.9), out = V(0, 0, 1).addScaledVector(f, -f.z).normalize(), across = f.clone().cross(out).normalize().multiplyScalar(-s), big = keeper ? 1.7 : 1.42, turn = new T.Matrix4().makeBasis(across, f, out), mitt = [blob(palm, V(0.082, 0.14, 0.13).multiplyScalar(big), turn)];
    if (LOOK.pixel) mitt.push(cone(palm, on(palm, f, 0.16 * big), 0.1 * big, 0.085 * big)); else [-0.1, -0.034, 0.034, 0.1].forEach((off, i) => { const root = on(on(palm, out, off * big), f, 0.07 * big), mid = on(on(on(root, f, (i % 3 ? 0.115 : 0.09) * big), across, -0.015 * big), out, off * 0.25), tip = on(on(mid, f, 0.075 * big), across, -0.06 * big), thick = keeper ? 1.25 : 1; mitt.push(cone(root, mid, 0.038 * big * thick, 0.036 * big * thick), cone(mid, tip, 0.036 * big * thick, 0.032 * big * thick)); });
    mitt.push(cone(on(on(palm, out, 0.08 * big), f, -0.05), on(on(on(palm, out, 0.19 * big), f, 0.08 * big), across, -0.06 * big), 0.046 * big, 0.038 * big));
    put(keeper ? REGION.glove : REGION.skin, melt(0.012, ...mitt), () => [[id[`fore${n}`], 1]], keeper ? 0.03 : 0.022);
    if (keeper || (look.wrist && s > 0)) put(REGION.trim, slice(slice(cone(on(e, f, 0.5), on(e, f, 0.84), keeper ? 0.15 : 0.115), on(e, f, 0.62), f.clone().negate(), 0.03), on(e, f, 0.76), f, 0.03), () => [[id[`fore${n}`], 1]], 0.03);
    const x0 = s * J.out, knee = (x, y) => two(`leg${n}`, `shin${n}`, soft(1.27, 0.99, y)), ankle = (x, y) => two(`shin${n}`, `foot${n}`, soft(0.3, 0.12, y)), low = s > 0 && slouch;
    put(REGION.skin, melt(0.05, cone(V(x0, 1.74, 0), V(x0, 1.26, 0.01), 0.15 * r, 0.118 * r), blob(V(x0, 1.14, 0.045), V(0.118, 0.12, 0.115).multiplyScalar(r)), cone(V(x0, 1.1, 0), V(x0, 0.7, -0.035), 0.108 * r, 0.135 * r), cone(V(x0, 0.7, -0.035), V(x0, 0.24, 0), 0.135 * r, 0.09 * r)), knee, 0.036);
    const folds = low ? [0.5, 0.41, 0.32].map((y, i) => ring(V(x0 + (i % 2 ? 0.012 : -0.01), y, -0.02), 0.105 * r, 0.052 - i * 0.004)) : [ring(V(x0, 0.86, -0.012), 0.105 * r, 0.045)];
    put(REGION.socks, melt(0.045, low ? cone(V(x0, 0.46, -0.02), V(x0, 0.2, 0), 0.138 * r, 0.118 * r) : cone(V(x0, 0.84, -0.01), V(x0, 0.66, -0.035), 0.13 * r, 0.155 * r), cone(V(x0, low ? 0.4 : 0.66, low ? -0.02 : -0.035), V(x0, 0.2, 0), (low ? 0.135 : 0.155) * r, 0.115 * r), ...folds), ankle, 0.032);
    const tread = (grow, bottom, high) => slice(slice(melt(0.11, cone(V(x0, 0.18, -0.12), V(x0, 0.25, -0.06), 0.17 + grow, 0.15 + grow), cone(V(x0 + s * 0.01, 0.13, 0.04), V(x0 + s * 0.055, 0.12, 0.47), 0.165 + grow, 0.2 + grow), blob(V(x0 + s * 0.06, 0.17, 0.52), V(0.19 + grow, 0.15 + grow, 0.19 + grow))), V(0, bottom, 0), V(0, -1, 0), 0.03), V(0, high, 0), V(0, 1, 0), 0.03);
    put(REGION.boots, melt(0.04, tread(0, 0.04, 0.42), slice(slice(cone(V(x0, 0.2, -0.04), V(x0, 0.56, -0.05), 0.155, 0.16), V(0, 0.47, 0), V(0, 1, 0), 0.02), V(0, 0.16, 0), V(0, -1, 0), 0.02), ring(V(x0, 0.455, -0.045), 0.128, 0.042)), () => [[id[`foot${n}`], 1]], 0.032);
    put(REGION.sole, tread(0.026, -0.01, 0.09), () => [[id[`foot${n}`], 1]], 0.034);
    if (!LOOK.pixel) [[0.12, 0.44], [0.2, 0.375], [0.3, 0.325], [0.4, 0.295]].forEach(([z, y], i) => put(REGION.laces, melt(0.01, cone(V(x0 + s * 0.02 - 0.085, y - 0.01, z), V(x0 + s * 0.02 + 0.085, y + 0.012, z + 0.03), 0.02), cone(V(x0 + s * 0.02 + 0.085, y - 0.01, z), V(x0 + s * 0.02 - 0.085, y + 0.012, z + 0.03), 0.02), ...(i ? [] : [ring(V(x0 + s * 0.02 - 0.085, y + 0.01, z + 0.06), 0.055, 0.016), ring(V(x0 + s * 0.02 + 0.085, y + 0.01, z + 0.06), 0.055, 0.016)])), () => [[id[`foot${n}`], 1]], 0.02));
  });
  list.trunk = trunk;
  return list;
}
const LENS = { x: 0.345, y: 0.09, w: 0.215, h: 0.165 };
const EYE = { x: 0.295, y: 0.07, z: 0.565, w: 0.192, h: 0.192, d: 0.192 };
function skullOf(look) {
  const list = [], put = (region, shape, weigh, step = 0.045, extra) => list.push({ region, shape, weigh, step: step * (step < 0.034 ? 1.1 : 1.2), extra });
  const top = () => [[id.head, 1]], at = (f) => { const one = (x, y, z) => f((x - HEAD.x) / SKULL, (y - HEAD.y) / SKULL, (z - HEAD.z) / SKULL) * SKULL; one.box = f.box.map((v, i) => v * SKULL + HEAD.getComponent(i % 3)); return one; };
  const { jaw = 0.62, chin = 0.62, nose = [0.13, 0.12, 0.17], thick = 0.09, long = 0.25, ear = 1, hook = 0, cheek = 1, age = 0.35, soft = 0, bend = 0, tip = 0, cleft = 0, brow = 1, tall = 1, crown = 1 } = look.shape || {}, beard = look.beard3 || 0, both = [-1, 1];
  const oldMass = () => melt(0.24, blob(V(0, 0.2, -0.1), V(0.82, 0.8, 0.9)), blob(V(0, -0.3, 0.1), V(jaw + 0.06, chin, 0.7)), cone(V(-jaw * 0.55, -0.7, 0.2), V(jaw * 0.55, -0.7, 0.2), 0.2), blob(V(0, -0.86, 0.46), V(jaw * 0.36, 0.17, 0.24)), ...both.map((s) => blob(V(s * 0.46, -0.24, 0.5), V(0.24 * cheek, 0.19 * cheek, 0.24))), cone(V(-0.36, 0.36, 0.7), V(0.36, 0.36, 0.7), 0.12));
  const mass = LOOK.pixel ? oldMass() : melt(0.18, melt(0.26, blob(V(0, 0.27, -0.1), V(0.77 * brow, 0.79 * crown, 0.85)), blob(V(0, -0.3, 0.02), V(0.38 + jaw * 0.5, 0.66 * tall, 0.69)), cone(V(-jaw * 0.7, -0.54 * tall, 0.1), V(jaw * 0.7, -0.54 * tall, 0.1), 0.24), blob(V(0, -0.83 * tall, 0.44), V(jaw * (soft ? 0.5 : 0.6), 0.14 + chin * 0.12, 0.27))), blob(V(0, -0.53, 0.42), V(0.42, 0.25, 0.34)), ...both.map((s) => blob(V(s * 0.42, -0.44, 0.36), V(0.22, 0.22, 0.24))), ...both.map((s) => blob(V(s * 0.47, -0.2 + soft * 0.03, 0.44), V(0.24 * cheek, 0.18 * cheek, 0.25))), ...both.map((s) => cone(V(s * 0.12, 0.31, 0.68), V(s * 0.48, 0.32, 0.52), 0.07 + (soft ? 0 : thick * 0.3), 0.06)));
  const front = (x, y) => { let z = 1.3; for (let i = 0; i < 40; i++) { const d = mass(x, y, z); if (!LOOK.pixel && d < 0.001) break; z -= Math.max(0.002, d * 0.8); } return z; };
  const flatSkull = () => melt(0.08, mass, blob(V(0, -0.1, 0.84), V(0.13, 0.15, 0.2)), ...both.map((s) => blob(V(s * 0.88, -0.04, -0.1), V(0.12, 0.22, 0.17))));
  const snout = () => {
    const [w, , far] = nose, y = -0.2 - hook * 0.06 + tip, z = front(0, -0.2) + 0.0 + far * 0.85, bridge = [cone(V(0, 0.25, front(0, 0.25) - 0.02), V(bend, 0.05, (front(0, 0.25) + z) / 2 - 0.02), 0.05, 0.05 + w * 0.14), cone(V(bend, 0.05, (front(0, 0.25) + z) / 2 - 0.02), V(0, y + 0.06, z - 0.06), 0.05 + w * 0.14, 0.05 + w * 0.3)];
    if (hook) bridge.push(blob(V(bend, 0.06, (front(0, 0.25) * 0.45 + z * 0.55) + 0.02), V(0.06, 0.1, 0.07)));
    const whole = melt(0.07, ...bridge, blob(V(0, y, z), V(w * 0.75 + 0.03, 0.09 + w * 0.1, 0.086)), ...both.map((s) => blob(V(s * w * 0.86, y - 0.035, z - 0.07), V(w * 0.46 + 0.012, 0.075, 0.095))));
    return dig(whole, melt(0.01, ...both.map((s) => blob(V(s * w * 0.58, y - 0.108, z - 0.045), V(w * 0.24 + 0.01, 0.038, 0.045)))), 0.03);
  };
  const ears = () => both.map((s) => { const turn = new T.Matrix4().makeRotationY(s * -0.45); return melt(0.03, dig(blob(V(s * 0.82, -0.04, -0.14), V(0.1 * ear, 0.25 * ear, 0.17 * ear), turn), blob(V(s * 0.92, -0.03, -0.06), V(0.06, 0.16 * ear, 0.1 * ear)), 0.04), blob(V(s * 0.85, -0.06, -0.09), V(0.05, 0.1 * ear, 0.05 * ear)), blob(V(s * 0.79, -0.23 * ear, -0.06), V(0.055, 0.07, 0.07))); });
  const sculpt = () => {
    const holes = both.map((s) => blob(V(s * EYE.x, EYE.y, EYE.z + 0.17), V(0.222, 0.195, 0.12))), corner = (s) => V(s * 0.31, MOUTH.y + 0.03, front(s * 0.31, MOUTH.y + 0.03) + 0.018), wing = (s) => V(s * (nose[0] + 0.07), -0.27, front(s * (nose[0] + 0.07), -0.27) + 0.02);
    const folds = age > 0.5 ? both.map((s) => cone(wing(s), corner(s), 0.008 + 0.014 * age, 0.006 + 0.01 * age)) : [], bags = age > 0.6 ? both.map((s) => cone(V(s * 0.19, -0.19, front(s * 0.19, -0.19) + 0.022), V(s * 0.42, -0.18, front(s * 0.42, -0.18) + 0.022), 0.016, 0.012)) : [];
    const marks = [blob(V(0, -0.73, front(0, -0.73) + 0.018), V(0.11, 0.02, 0.03)), ...(cleft ? [cone(V(0, -0.86, front(0, -0.86) + 0.012), V(0, -0.95, front(0, -0.95) + 0.012), 0.022)] : [])];
    const made = melt(0.045, melt(0.032, dig(dig(mass, melt(0.001, ...holes), 0.09), melt(0.001, ...folds, ...bags, ...marks), 0.05), snout()), ...ears()), one = (x, y, z) => made(x, y, z) + 0.0065 * Math.sin(x * 9 + look.seed) * Math.sin(y * 8 + look.seed * 1.7) * Math.sin(z * 7 + 1); one.box = made.box; return one;
  };
  put(REGION.skin, at(LOOK.pixel ? flatSkull() : sculpt()), top, LOOK.pixel ? 0.027 : 0.021, 'face');
  if (!LOOK.pixel) {
    const seat = (s, grow) => ({ ball: [V(HEAD.x + s * EYE.x * SKULL, HEAD.y + EYE.y * SKULL, HEAD.z + EYE.z * SKULL), V(EYE.w, EYE.h, EYE.d).multiplyScalar(SKULL * grow), 30], shape: at(blob(V(s * EYE.x, EYE.y, EYE.z), V(EYE.w, EYE.h, EYE.d).multiplyScalar(grow))) });
    both.forEach((s) => { [[REGION.globe, 1], [REGION.lid, 1.09]].forEach(([region, grow]) => list.push({ region, weigh: top, step: 0.03, extra: s > 0 ? 'right' : 'left', ...seat(s, grow) }));
      const spot = (t) => { const x = (soft ? 0.135 : 0.11) + t * ((soft ? 0.17 : 0.2) + long * 1.0 + (soft ? 0.06 : 0)), y = (soft ? 0.335 : 0.32) + Math.sin(Math.min(1, t * (soft ? 0.8 : 1.1)) * Math.PI) * 0.055 - t * t * 0.05; return V(s * x, y, front(s * x, y) + 0.02); }, fat = (t) => (soft ? 0.045 - 0.022 * t : Math.max(0.03, thick * 0.72 * (0.66 + 0.34 * Math.sin(Math.min(1, t * 1.5 + 0.15) * Math.PI)) * (1 - 0.5 * t * t)));
      put(REGION.eye, at(melt(0.03, ...[0, 0.25, 0.5, 0.75].map((t) => cone(spot(t), spot(t + 0.25), fat(t), fat(t + 0.25))))), top, 0.018, s > 0 ? 'right' : 'left'); });
    const lay = (region, kind, nu, nv, wrap) => list.push({ region, weigh: top, shape: at(blob(V(0, MOUTH.y, 0.5), V(0.01, 0.01, 0.01))), grid: { kind, nu, nv, at: V(HEAD.x, HEAD.y + MOUTH.y * SKULL, HEAD.z + front(0, MOUTH.y) * SKULL), wide: 0.17 * SKULL } });
    lay(REGION.lips, 0, 36, 9); lay(REGION.maw, 1, 14, 9); lay(REGION.teeth, 2, 16, 4); lay(REGION.teeth, 3, 16, 4); lay(REGION.tongue, 4, 10, 6);
  }
  const wool = look.style == 'gorro';
  if (wool) {
    put(REGION.band, at(melt(0.04, slice(blob(V(0, 0.3, -0.12), V(0.97, 0.94, 1.0)), V(0, 0.42, 0.5), V(0, -1, 0.42).normalize(), 0.05), slice(slice(blob(V(0, 0.24, -0.1), V(1.04, 1.0, 1.08)), V(0, 0.42, 0.5), V(0, -1, 0.42).normalize(), 0.06), V(0, 0.66, 0.5), V(0, 1, -0.42).normalize(), 0.06), blob(V(0.02, 1.24, -0.2), V(0.16, 0.14, 0.16)))), top, 0.03);
    put(REGION.hair, at(slice(slice(blob(V(0, 0.06, -0.1), V(0.89, 0.88, 0.92)), V(0, 0.3, 0), V(0, 1, 0), 0.04), V(0, 0, -0.02), V(0, 0, 1), 0.08)), top, 0.036);
  } else {
    const line = V(0, look.style == 'calvo' ? 1.2 : look.style == 'long' ? 0.24 : LOOK.pixel ? 0.46 : 0.56, 0.5), thin = look.style == 'buzz' || look.style == 'crest', bulk = thin ? 0.95 : 0.99;
    const under = Object.assign((x, y, z) => mass(x, y, z) - 0.03, { box: mass.box.map((v, i) => v + (i < 3 ? -0.05 : 0.05)) });
    const shell = melt(0.03, under, blob(V(0, 0.2, -0.12), V(0.88, 0.86, 0.95).multiplyScalar(bulk))), bare = melt(0.05, ...both.map((s) => blob(V(s * 1.0, -0.16, 0.02), V(0.3, 0.36, 0.27))));
    const way = V(0, -0.55, 0.7).normalize(), ragged = (f) => { const temples = soft ? 0.05 : 0.17, one = (x, y, z) => { const d = f(x, y, z); if (d > 0.08) return d; const w = Math.abs(x), e = (y - line.y) * way.y + (z - line.z) * way.z + temples * Math.exp(-(((w - 0.42) / 0.17) ** 2)) - 0.05 * Math.exp(-((w / 0.13) ** 2)) + 0.022 * Math.sin(x * 23 + look.seed) + 0.014 * Math.sin(x * 51 + look.seed * 2); return Math.max(d, e * 0.8); }; one.box = f.box; return one; };
    const cap = look.style == 'calvo' ? dig(slice(slice(slice(shell, V(0, 0.34, 0), V(0, 1, -0.45).normalize(), 0.12), V(0, 0, 0.12), V(0, 0, 1), 0.1), V(0, -0.5, 0), V(0, -1, 0), 0.1), bare, 0.05) : dig(slice(slice(LOOK.pixel ? shell : ragged(shell), line, V(0, -0.55, 0.7).normalize(), 0.05), V(0, -0.46, 0), V(0, -1, 0), 0.1), bare, 0.05);
    const crowd = KIND[look.style] == 1 ? 0.07 : 0.018, tufts = ((LOOK.pixel && PLAIN[look.style]) || HAIR[look.style] || HAIR.buzz)();
    put(REGION.hair, at(tufts.length ? melt(crowd, cap, ...tufts) : cap), top, 0.03);
  }
  if (beard) {
    const wrap = (x, y, z) => mass(x, y, z) - 0.05, fur = (f, box) => { f.box = box; return f; }, box = [-1, -1.35, -0.3, 1, 0.05, 1.1];
    const face = (x, y, out) => V(x, y, front(x, y) + out), lips = blob(face(0, MOUTH.y, 0), V(0.25, 0.1, 0.4)), tash = melt(0.05, ...both.map((s) => melt(0.04, cone(face(s * 0.05, -0.435, 0.03), face(s * 0.24, -0.47, 0.03), 0.08, 0.07), cone(face(s * 0.24, -0.47, 0.03), face(s * 0.38, -0.62, 0.01), 0.07, 0.022))));
    if (beard == 1) put(REGION.hair, at(tash), top, 0.026);
    if (beard == 2) put(REGION.hair, at(melt(0.04, tash, dig(fur((x, y, z) => { const a = wrap(x, y, z), b = y + (LOOK.pixel ? 0.34 : 0.44) - Math.max(0, Math.abs(x) - 0.42) * 1.5, c = 0.02 - z, k = 0.08, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(Math.max(a, b) + h * h * k * 0.25, c); }, box), lips, 0.05))), top, 0.032);
    if (beard == 3) put(REGION.hair, at(melt(0.04, tash, blob(V(0, -0.94, 0.64), V(0.17, 0.17, 0.13)))), top, 0.026);
  }
  if (look.band && KIND[look.style] != 1) put(REGION.band, at(slice(slice(blob(V(0, 0.18, -0.1), V(0.96, 0.96, 1.0)), V(0, 0.62, 0), V(0, 1, -0.1).normalize(), 0.03), V(0, 0.4, 0), V(0, -1, 0.1).normalize(), 0.03)), top, 0.03);
  if (!LOOK.pixel) {
    const rows = []; for (let x = 0; x <= 0.24; x += 0.06) for (let y = -0.2; y <= 0.12; y += 0.04) rows.push([[1, x * x, y, y * y], front(x, MOUTH.y + y)]);
    const m = [0, 1, 2, 3].map((i) => [0, 1, 2, 3, 4].map((j) => rows.reduce((sum, [k, z]) => sum + k[i] * (j == 4 ? z : k[j]), 0)));
    for (let i = 0; i < 4; i++) { const d = m[i][i]; m[i] = m[i].map((v) => v / d); for (let k = 0; k < 4; k++) if (k != i) { const f = m[k][i]; m[k] = m[k].map((v, j) => v - f * m[i][j]); } }
    list.fit = m.map((row) => row[4]);
  }
  return list;
}

const stock = new Map(), LODS = [1, 2.1];
const kept = (key, make) => { if (!stock.has(key)) stock.set(key, make()); return stock.get(key); };
const settled = (mesh, f) => {
  const { position: p, normal: n } = mesh.attributes, e = 0.012;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i);
    for (let k = 0; k < 2; k++) { const d = hold(f(x, y, z), -0.03, 0.03); x -= a * d; y -= b * d; z -= c * d; }
    const u = f(x + e, y - e, z - e), v = f(x - e, y - e, z + e), w = f(x - e, y + e, z - e), q = f(x + e, y + e, z + e); a = u - v - w + q; b = w - u - v + q; c = v - u - w + q;
    const l = Math.hypot(a, b, c) || 1; p.setXYZ(i, x, y, z); n.setXYZ(i, a / l, b / l, c / l);
  }
  return mesh;
};
const size = ({ box }) => (box[3] - box[0]) * (box[4] - box[1]) * (box[5] - box[2]);
const carved = (list, around, coarse) => {
  const near = [...around].sort((a, b) => size(a) - size(b)), whole = (x, y, z, cap) => { let d = cap; for (const f of near) if (off(f.box, x, y, z) < d * d) { d = Math.min(d, f(x, y, z)); if (d <= 0) return 0; } return d; }, out = { position: [], normal: [], aux: [], bone: [], weight: [], index: [] };
  list.forEach(({ region, shape, weigh, step, extra, ball, grid }) => {
    if (coarse > 1 && region == REGION.laces) return;
    if (grid) {
      const { kind, nu, nv, at, wide } = grid, start = out.position.length / 3, [[bone]] = weigh();
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; out.position.push(at.x + (u * 2 - 1) * wide, at.y, at.z); out.normal.push(u, v, kind); out.aux.push(region, 1, 0); out.bone.push(bone, 0, 0, 0); out.weight.push(1, 0, 0, 0); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = start + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; out.index.push(a, b, d, a, d, c); }
      return;
    }
    const mesh = ball ? new T.SphereGeometry(1, coarse > 1 ? 12 : ball[2], coarse > 1 ? 9 : ball[2] - 6).applyMatrix4(new T.Matrix4().compose(ball[0], new T.Quaternion(), ball[1])) : settled(carve(shape, region == REGION.eye && coarse > 1 ? step * 1.5 : step * coarse, true), shape), p = mesh.attributes.position, n = mesh.attributes.normal, start = out.position.length / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i);
      out.position.push(x, y, z); out.normal.push(a, b, c);
      const shade = [0.1, 0.22].reduce((sum, far) => sum + whole(x + a * far, y + b * far, z + c * far, far) / far, 0) / 2;
      out.aux.push(region, extra == 'cap' ? 0.85 : shade, extra == 'face' || extra == 'right' ? 1 : extra == 'left' ? -1 : extra == 'cloth' ? list.trunk(x, y, z) : 0);
      const pairs = weigh(x, y, z).filter(([, w]) => w > 0.001), sum = pairs.reduce((all, [, w]) => all + w, 0) || 1;
      for (let k = 0; k < 4; k++) { out.bone.push(pairs[k] ? pairs[k][0] : 0); out.weight.push(pairs[k] ? pairs[k][1] / sum : 0); }
    }
    for (let i = 0; i < mesh.index.count; i++) out.index.push(start + mesh.index.getX(i));
    mesh.dispose();
  });
  return out;
};
const NECK = blob(V(0, 4.08, 0.03), V(0.5, 0.52, 0.52)), CHEST = cone(V(-0.35, 3.1, 0), V(0.35, 3.1, 0), 0.32);
const chunks = (key, make, near) => kept(key, () => { const list = make(); return LODS.map((coarse) => carved(list, [...list.map((one) => one.shape), near], coarse)); });
export const muzzleOf = (look) => kept(`hocico${headKey(look)}`, () => skullOf(look).fit);
const headKey = (look) => ['head', look.style, look.band, look.beard3 || 0, JSON.stringify([look.shape || 0])].join();
export const headOf = (look) => chunks(headKey(look), () => skullOf(look), CHEST);
export const trunkOf = (look, keeper) => chunks(['trunk', !!look.wrist, !!keeper, JSON.stringify(look.build || 0)].join(), () => torso(look, keeper), NECK);
export const horneado = new Map(), hecho = (look, keeper) => JSON.stringify([LOOK.pixel, look.barrio, look.cara, look.cuerpo, look.barba, look.guantes, look.bigote, LOOK.pixel || look.dorsal, look.style, look.band, look.beard3, look.shape, look.build, !!look.wrist, !!keeper]);
export const tirar = (shape) => { for (const [key, one] of horneado) if (one == shape) horneado.delete(key); shape.dispose(); };
export function bodyGeometry(look, keeper) {
  const ready = horneado.get(hecho(look, keeper)); if (ready) return ready;
  if (look.barrio && !LOOK.pixel) return cuerpo(look, look.dorsal, BONES.map(([name]) => name));
  return kept([headKey(look), !!keeper, JSON.stringify(look.build || 0)].join(), () => {
    const body = trunkOf(look, keeper), head = headOf(look), all = { position: [], normal: [], aux: [], bone: [], weight: [] }, index = [], ranges = [], join = (to, from) => { for (let i = 0; i < from.length; i++) to.push(from[i]); };
    LODS.forEach((_, k) => {
      const from = index.length;
      [body[k], head[k]].forEach((part) => { const start = all.position.length / 3; Object.keys(all).forEach((name) => join(all[name], part[name])); part.index.forEach((i) => index.push(start + i)); });
      ranges.push([from, index.length - from]);
    });
    const shape = new T.BufferGeometry();
    [['position', 3], ['normal', 3], ['aux', 3]].forEach(([name, size]) => shape.setAttribute(name, new T.Float32BufferAttribute(all[name], size)));
    shape.setAttribute('skinIndex', new T.Uint8BufferAttribute(all.bone, 4));
    shape.setAttribute('skinWeight', new T.Float32BufferAttribute(all.weight, 4));
    shape.setIndex(index);
    shape.userData.parts = { full: ranges[0], mid: ranges[1], low: ranges[1] };
    return shape;
  });
}

const CELL = [320, 240], COLS = 4, sheets = new Map(), MOUTH = { get y() { return LOOK.pixel ? -0.62 : -0.55; }, w: 0.62, h: 0.44 };
export const LOOKS = ['calm', 'grit', 'shout', 'joy', 'smile', 'sad', 'blink', 'awe'];
const BROWS = { calm: [0.04, 0.01], grit: [-0.36, -0.05], shout: [-0.3, 0.01], joy: [0.16, 0.08], smile: [0.1, 0.04], sad: [0.42, 0.02], blink: [0, -0.02], awe: [0.2, 0.12] };
const LIDS = { calm: [0.74, -1.05, 0.05, 0], grit: [0.6, -0.8, 0.34, 0.06], shout: [0.8, -0.95, 0.2, 0], joy: [0.8, -0.7, 0, 0.3], smile: [0.82, -0.85, 0.02, 0.16], sad: [0.56, -1.05, -0.32, 0], blink: [-0.45, -0.5, 0, 0], awe: [1.3, -1.3, 0, 0] };
const OPEN = { calm: [0.68, -0.62, 0.05, 0], grit: [0.48, -0.44, 0.24, 0.1], shout: [0.76, -0.6, 0.12, 0.05], joy: [0.64, -0.42, 0, 0.34], smile: [0.68, -0.54, 0.03, 0.14], sad: [0.6, -0.64, -0.22, 0], blink: [-0.34, -0.36, 0, 0.02], awe: [0.92, -0.84, 0, 0] };
const FROWN = { calm: [0.06, 0], grit: [-0.26, -0.03], shout: [-0.2, 0], joy: [0.1, 0.035], smile: [0.08, 0.02], sad: [0.28, 0.02], blink: [0, -0.01], awe: [0.12, 0.05] };
const MAWS = { calm: [0.2, 0.035, 0, 0, 0, 0, 0, 0.01], grit: [0.24, -0.01, 0.04, 0.05, 1, 1, 0, 0], shout: [0.2, -0.01, 0.07, 0.17, 1, 0.5, 1, 0], joy: [0.29, 0.1, 0.02, 0.19, 1, 0, 1, 0], smile: [0.27, 0.09, 0, 0, 0, 0, 0, 0.012], sad: [0.16, -0.05, 0, 0, 0, 0, 0, 0], blink: [0.2, 0.035, 0, 0, 0, 0, 0, 0.01], awe: [0.085, 0, 0.06, 0.1, 0.6, 0, 0.6, 0] };
export const mawOf = (name) => MAWS[name];
export const browsOf = (name) => (LOOK.pixel ? BROWS : FROWN)[name];
export const lidsOf = (name) => (LOOK.pixel ? LIDS : OPEN)[name];
export function faceSheet({ mouth = 1, skew = 1, skin = '#c98a60' } = {}) {
  const key = JSON.stringify([mouth, skew, skin]);
  if (sheets.has(key)) return sheets.get(key);
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), [W, H] = CELL; canvas.width = W * COLS; canvas.height = H * 2;
  const path = (draw) => { c.beginPath(); draw(); }, tone = (r, g, b) => `#${new T.Color(skin).multiply(new T.Color(r, g, b)).getHexString()}`, line = tone(0.2, 0.09, 0.1), soft = tone(0.55, 0.36, 0.34), lip = tone(0.86, 0.48, 0.45);
  const bow = (points) => { c.moveTo(points[0], points[1]); for (let i = 2; i < points.length; i += 4) c.quadraticCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3]); };
  LOOKS.forEach((mood, i) => {
    c.save(); c.translate((i % COLS) * W, Math.floor(i / COLS) * H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.translate(W / 2, H / 2 - 6); c.scale(1.5625 * mouth * skew, 1.5625 * mouth); c.lineCap = c.lineJoin = 'round';
    const under = (x, y, w) => { c.save(); c.globalAlpha = 0.5; c.fillStyle = soft; path(() => c.ellipse(x, y, w, 5, 0, 0, 7)); c.filter = 'blur(3px)'; c.fill(); c.restore(); };
    const open = (shape, { top, deep, teeth = 0, low = 0, tongue = 0, w = 60 }) => {
      c.strokeStyle = lip; c.lineWidth = 13; path(() => bow(shape)); c.stroke();
      const inside = c.createLinearGradient(0, top, 0, deep); inside.addColorStop(0, '#3a0a16'); inside.addColorStop(1, '#86222f'); path(() => bow(shape)); c.fillStyle = inside; c.fill();
      c.save(); path(() => bow(shape)); c.clip();
      if (tongue) { const g = c.createLinearGradient(0, deep - tongue, 0, deep); g.addColorStop(0, '#c9666a'); g.addColorStop(1, '#a8444c'); c.fillStyle = g; path(() => c.ellipse(2, deep + 4, w * 0.62, tongue, 0, 0, 7)); c.fill(); }
      const row = (y, h) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#e9e2d2'); g.addColorStop(0.35, '#fbf7ee'); g.addColorStop(1, '#efe8da'); c.fillStyle = g; c.beginPath(); c.roundRect(-w * 1.2, y, w * 2.4, h, 7); c.fill(); };
      if (teeth) row(top - 14, teeth + 14); if (low) row(deep - low, low + 14);
      c.restore(); c.strokeStyle = line; c.lineWidth = 4.5; path(() => bow(shape)); c.stroke();
    };
    const nick = (x, y, s) => { c.strokeStyle = soft; c.lineWidth = 4; path(() => { c.moveTo(x, y - 8); c.quadraticCurveTo(x + s * 7, y, x + s * 2, y + 8); }); c.stroke(); };
    if (mood == 'calm') { under(4, 34, 24); c.strokeStyle = line; c.lineWidth = 8; path(() => bow([-38, 2, 4, 18, 48, -8])); c.stroke(); nick(48, -8, 1); }
    if (mood == 'blink' || mood == 'smile') { under(4, 40, 24); c.strokeStyle = line; c.lineWidth = 8; path(() => bow([-46, 0, 4, 38, 56, -14])); c.stroke(); nick(60, -16, 1); nick(-50, -2, -1); }
    if (mood == 'sad') { under(0, 40, 20); c.strokeStyle = line; c.lineWidth = 6; path(() => bow([-36, 22, 0, -10, 36, 22])); c.stroke(); nick(-40, 24, -1); nick(40, 24, 1); }
    if (mood == 'grit') { under(0, 48, 34); open([-60, -2, 0, -20, 60, -4, 74, 30, 44, 34, 0, 26, -44, 36, -74, 30, -60, -2], { top: -14, deep: 36, teeth: 26, low: 22, w: 62 }); c.strokeStyle = '#d6cbc0'; c.lineWidth = 2; [-40, -20, 0, 20, 40].forEach((x) => { path(() => { c.moveTo(x, -10); c.lineTo(x * 0.96, 28); }); c.stroke(); }); c.strokeStyle = '#7c5a68'; c.lineWidth = 3.4; path(() => bow([-60, 13, 0, 5, 60, 12])); c.stroke(); nick(-72, 14, -1); nick(72, 14, 1); }
    if (mood == 'joy') { under(0, 76, 30); open([-68, -22, 0, -4, 68, -24, 66, 62, 0, 62, -66, 62, -68, -22], { top: -18, deep: 62, teeth: 32, tongue: 30, w: 66 }); nick(-76, -24, -1); nick(76, -26, 1); }
    if (mood == 'shout') { under(0, 74, 28); open([-48, -16, 0, -36, 52, -18, 68, 58, 4, 60, -62, 58, -48, -16], { top: -26, deep: 60, teeth: 28, low: 9, tongue: 26, w: 52 }); }
    if (mood == 'awe') open([-20, 8, -20, -18, 0, -18, 22, -18, 22, 10, 22, 40, 0, 40, -20, 40, -20, 8], { top: -18, deep: 40, teeth: 12, w: 20 });
    c.restore();
  });
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  sheets.set(key, map);
  return map;
}

export const LOOK = { pixel: false, earth: null, sun: new T.Vector3(0, 1, 0) };
export const CEL = `vec3 cel(vec3 tone, float lit, float high) {
    vec3 shade = tone * vec3(0.5, 0.46, 0.62), deep = tone * vec3(0.3, 0.25, 0.42), top = min(tone * 1.16 + vec3(0.07, 0.06, 0.03), vec3(1.0));
    return lit < 0.12 ? (high < -0.2 ? deep : shade) : lit > 0.78 ? top : tone; }`;
export function figureMaterial(shared) {
  const { pixel } = LOOK, material = pixel ? new T.MeshLambertMaterial() : new T.MeshStandardMaterial({ roughness: 0.94, metalness: 0 }), make = (value) => ({ value });
  const tones = shared || { uTone: make(Array.from({ length: 20 }, () => new T.Color())), uFace: make(null), uLook: make(0), uShirt: make(null), uKit: make(null), uSleeve: make(new T.Color()), uMood: make(MOODS.map(() => 0)), uWarm: make(new T.Color()), uIris: make(new T.Color()), uShort: make(0), uStubble: make(0), uSoil: make(new T.Color()), uGrime: make(0), uSweat: make(0), uSway: make(0), uLift: make(new T.Vector2()), uFlop: make(new T.Vector3()), uGaze: make(new T.Vector2()), uSeed: make(0), uBrow: make(new T.Vector2()), uFlash: make(0), uLid: make(new T.Vector4(0.66, -1.05, 0, 0)), uEyes: make(new T.Vector3(1, 1, 0)), uFace3: make(new T.Vector3()), uAccent: make(new T.Color()), uMark: make(new T.Vector2(0.09, 0.25)), uMouth: make(new T.Vector4(0.17, 0.02, 0, 0)), uBite: make(new T.Vector4()), uLips: make(1), uMuzzle: make(new T.Vector4(0.8, -0.6, 0, -0.6)) };
  material.tones = tones;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tones, { uEarth: { value: LOOK.earth } });
    const f = (v) => v.toFixed(4), eye = `vec3(vAux.z * ${f(EYE.x * SKULL)}, ${f(HEAD.y + EYE.y * SKULL)}, ${f(HEAD.z + EYE.z * SKULL)})`, wide = `vec3(${f(EYE.w * SKULL)}, ${f(EYE.h * SKULL)}, ${f(EYE.d * SKULL)})`;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aux; uniform vec3 uFlop, uEyes; uniform vec2 uLift, uBrow, uMark; uniform vec4 uMouth, uBite, uMuzzle; uniform float uLips; varying vec3 vAux, vRest, vEye, vFacing, vFace;
        vec3 onFace(vec2 p, float deep) { float d = p.y - ${f(MOUTH.y)}; return vec3(p, uMuzzle.x + uMuzzle.y * p.x * p.x + uMuzzle.z * d + uMuzzle.w * d * d - deep); }
        vec3 maw(vec3 q) {
          float u = q.x, v = q.y;
          if (q.z < 0.5) { float a = -6.28318 * u, b = 6.28318 * v, x = cos(a), s = sin(a), up = smoothstep(-0.05, 0.05, s), thin = abs(s), r = mix(0.047, 0.036, up) * uLips * (0.3 + 0.7 * pow(thin, 0.55)), bow = up * 0.012 * (1.0 - smoothstep(0.0, 0.25, abs(x))), y = ${f(MOUTH.y)} + uMouth.y * (x * x - 0.35) + uBite.w * x + mix(-uMouth.w, uMouth.z, up) * thin + mix(-1.0, 1.0, up) * r * 0.86 - bow; return onFace(vec2(x * uMouth.x * 1.04, y + sin(b) * r * mix(-1.0, 1.0, up)), -cos(b) * r * 0.9 - 0.006 - 0.012 * thin); }
          float x = (u * 2.0 - 1.0) * 0.99, c = ${f(MOUTH.y)} + uMouth.y * (x * x - 0.35) + uBite.w * x, gap = sqrt(max(0.0, 1.0 - x * x)), top = c + uMouth.z * gap, low = c - uMouth.w * gap, bend = x * x;
          if (q.z < 1.5) return onFace(vec2(x * uMouth.x * 1.12, mix(low - 0.03, top + 0.03, v)), 0.012 + 0.2 * sqrt(max(0.0, 1.0 - bend * bend)) * sqrt(max(0.0, sin(3.1416 * v))));
          if (q.z < 2.5) { float tall = min(0.085, (top - low) * 0.5 + 0.012) * uBite.x; return onFace(vec2(x * uMouth.x * 0.94, top + 0.014 - tall * (1.0 - v)), 0.03 + 0.035 * bend - 0.012 * sin(3.1416 * v)); }
          if (q.z < 3.5) { float tall = min(0.075, (top - low) * 0.5 + 0.01) * uBite.y; return onFace(vec2(x * uMouth.x * 0.9, low - 0.014 + tall * v), 0.036 + 0.035 * bend - 0.01 * sin(3.1416 * v)); }
          return onFace(vec2(x * uMouth.x * 0.66, low - 0.02 + v * 0.115 * uBite.z * gap), 0.05 + 0.1 * v * v + 0.05 * bend);
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        if (aux.x > 15.5) { vec3 du = maw(normal + vec3(0.004, 0.0, 0.0)) - maw(normal - vec3(0.004, 0.0, 0.0)), dv = maw(normal + vec3(0.0, 0.01, 0.0)) - maw(normal - vec3(0.0, 0.01, 0.0)); objectNormal = normalize(cross(du, dv) + vec3(0.0, 0.0, 1e-5)); }`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vAux = aux; vRest = position; vEye = vec3(0.0); vFacing = normal; vec3 on = (position - vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)})) / ${f(SKULL)};
        ${pixel ? '' : `if (aux.x > 15.5) { transformed = maw(normal) * ${f(SKULL)} + vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)}); vRest = transformed; vFacing = vec3(0.0, 0.0, 1.0); vEye = normal; }
        if ((aux.x == 0.0 && aux.z > 0.5) || (aux.x == 1.0 && on.y < -0.3 && on.z > 0.0)) { transformed.y -= (uMouth.w * 0.62 + uMouth.z * 0.1) * smoothstep(-0.46, -0.86, on.y) * smoothstep(-0.3, 0.2, on.z); vec2 k = (vec2(abs(on.x), on.y) - vec2(0.44, -0.24)) / vec2(0.2, 0.17); float puff = exp(-dot(k, k)) * step(0.0, on.z) * max(0.0, uMouth.y); transformed += vec3(aux.x == 0.0 ? normal * puff * 0.7 : vec3(0.0)) + vec3(0.0, puff * 0.45, 0.0); }`}
        if (aux.x == 1.0) { float loose = smoothstep(4.25, 5.0, position.y) + smoothstep(-0.5, -1.1, position.z) * 0.8; transformed += uFlop * loose * 1.6; }
        if (aux.x == 11.0) { vec2 mid = vec2(aux.z * ${f(0.28 * SKULL)}, ${f(HEAD.y + (pixel ? 0.4 : 0.35) * SKULL)}), far = transformed.xy - mid; float a = -uBrow.x * aux.z, c = cos(a), n = sin(a); transformed.xy = mid + vec2(far.x * c - far.y * n, far.x * n + far.y * c) + vec2(aux.z * uEyes.z, uBrow.y + uMark.y * step(0.0, aux.z)); transformed.z += max(0.0, -uBrow.y) * 0.4; }
        if (aux.x > 12.5 && aux.x < 14.5) { vec3 mid = ${eye}; vEye = (position - mid) / ${wide} / (aux.x > 13.5 ? 1.0 : 1.09); transformed = mid + (position - mid) * vec3(uEyes.xy, 1.0); transformed.x += aux.z * uEyes.z; }
        if (aux.x == 2.0 && abs(position.x) < 0.6) transformed += uFlop * 0.7 * smoothstep(2.5, 1.95, position.y);
        vFace = transformed;`);
    if (pixel) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        if ((aux.x == 0.0 && aux.z > 0.5) || (aux.x == 1.0 && position.y > ${f(HEAD.y - 0.3)})) objectNormal = normalize(position - vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)}));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAux, vRest, vEye, vFacing, vFace; uniform vec4 uMouth, uBite; uniform vec3 uTone[20], uSleeve, uIris, uFace3, uAccent, uEyes; uniform vec4 uLid; uniform vec2 uGaze, uMark, uBrow; uniform sampler2D uKit, uFace, uEarth; uniform float uLook, uFlash, uShort, uSeed;
        float hash3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        vec4 mud(vec3 p) { vec3 w = pow(abs(normalize(vFacing)), vec3(5.0)); w /= w.x + w.y + w.z; return texture2D(uEarth, p.zy) * w.x + texture2D(uEarth, p.xz) * w.y + texture2D(uEarth, p.xy) * w.z; }
        ${pixel ? CEL : ''}
        float relief = 0.0, orb = 0.0, brow = 0.0, shine = -1.0;`)
      .replace('#include <color_fragment>', `int region = int(vAux.x + 0.5); vec3 tone = uTone[region]; float grain = max(length(dFdx(vRest)), length(dFdy(vRest))), near = ${pixel ? '0.0' : 'smoothstep(0.045, 0.01, grain)'}, side = vRest.x < 0.0 ? -1.0 : 1.0;
        vec4 lump = ${pixel ? 'vec4(0.5, 0.5, 0.0, 0.5)' : 'mud(vRest * 0.48 + uSeed * 0.13)'}, weave = ${pixel ? 'vec4(0.5, 0.5, 0.0, 0.5)' : 'mud(vRest * 1.5 + uSeed * 0.07)'}; bool wool = region == 2 || region == 3 || region == 4 || region == 6 || region == 12; const vec3 SOIL = vec3(0.115, 0.075, 0.045);
        if (region == 2) {
          float across = clamp(0.5 + vRest.x / 1.16, 0.01, 0.99), high = clamp((vRest.y - 1.95) / 1.5, 0.01, 0.99);
          tone = mix(texture2D(uKit, vec2((1.0 - across) * 0.5 + 0.5, high)).rgb, texture2D(uKit, vec2(across * 0.5, high)).rgb, smoothstep(-0.015, 0.015, vRest.z));
          vec3 slack = vRest - vec3(side * ${f(J.side)}, ${f(J.top)}, 0.02), limb = vec3(side * ${f(UPPER.x)}, ${f(UPPER.y)}, ${f(UPPER.z)}); float along = dot(slack, limb), arm = step(0.475 + max(0.0, 3.0 - vRest.y) * 0.14, abs(vRest.x)) * step(2.4, vRest.y), w = grain * 0.8 + 0.002, torn = (weave.a - 0.5) * 0.09;
          if (along > 0.1 && abs(vRest.x) > 0.36 && length(slack - limb * along) < 0.232) arm = 1.0;
          if (abs(vAux.y - 0.85) < 0.0006 && fwidth(vAux.y) < 0.0004) arm = 1.0; tone = mix(tone, uSleeve, arm); tone = mix(tone, uTone[3], ${pixel ? '0.0' : '1.0'} * arm * smoothstep(0.49 - w, 0.49 + w, along + torn * 0.2));
          ${pixel ? '' : 'if (arm < 0.5 && vRest.y < 1.962) discard;'}
          if (${pixel ? 'false' : 'true'} && arm > 0.5 && along > 0.575 && length(slack - limb * along) < 0.165) tone = uSleeve * 0.28;
          vec3 p = vRest * vec3(2.4, 4.8, 2.4) + vec3(uSeed, 0.0, 0.0);
          float fold = sin(cloud(p) * 9.0) * 0.5 + 0.5, crease = sin(cloud(p * 0.55 + 4.0) * 11.0) * 0.5 + 0.5; relief = (fold * 0.022 + crease * 0.03) * (0.55 + smoothstep(2.9, 2.1, vRest.y)) * ${pixel ? '0.0' : '1.0'};
        }
        if (region == 4) {
          float lean = vRest.y - abs(vRest.x) * 0.12, w = grain * 0.8 + 0.002, torn = (weave.a - 0.5) * 0.12;
          ${pixel ? '' : 'if (lean < 1.262) discard;'}
          tone = mix(tone, uTone[5], smoothstep(0.045 + w, 0.045 - w, abs(vRest.z + 0.01)) * step(0.28, abs(vRest.x)));
          tone *= mix(1.0, 0.5, smoothstep(0.012, 0.004, abs(lean - 1.35)));
          float flute = sin(cloud(vec3(vRest.x * 4.0, vRest.y * 1.2 + uSeed, vRest.z * 4.0)) * 9.0) * 0.5 + 0.5; relief = flute * 0.035 * ${pixel ? '0.0' : '1.0'};
        }
        if (region == 6) { float turn = atan(vRest.x - side * ${f(J.out)}, vRest.z); tone = mix(tone, uTone[3], ${pixel ? '0.0' : '1.0'} * smoothstep(0.045, 0.035, abs(vRest.y - 0.74))); relief = sin(turn * 26.0) * 0.007 * near; }
        if (region == 7) { tone = mix(tone, uAccent, smoothstep(0.022, 0.014, abs(vRest.z - 0.13 - (0.24 - vRest.y) * 0.9)) * smoothstep(0.36, 0.33, vRest.y) + smoothstep(0.022, 0.014, abs(vRest.z - 0.03 - (0.24 - vRest.y) * 0.9)) * smoothstep(0.36, 0.33, vRest.y) * ${pixel ? '0.0' : '1.0'}); tone = mix(tone, uAccent * 0.8, 0.55 * smoothstep(0.52, 0.72, weave.a) * ${pixel ? '0.0' : '1.0'}); }
        if (region == 1) {
          vec3 d = vRest - vec3(0.0, ${f(HEAD.y + 0.1)}, ${f(HEAD.z - 0.1)}), pole = normalize(vec3(0.0, 0.9, -0.42)); vec3 flat3 = d - pole * dot(d, pole); float turn = atan(flat3.x, dot(flat3, vec3(0.0, 0.42, 0.9))), reach = length(flat3);
          if (uShort < 0.5) { float comb = cloud(vec3(turn * 11.0, reach * 1.5, uSeed)) * 0.6 + cloud(vec3(turn * 27.0, reach * 2.5, 3.0)) * 0.4; relief = comb * 0.034 * ${pixel ? '0.0' : '1.0'}; tone *= ${pixel ? '1.4' : '0.62 + comb * 0.7'}; }
          else if (uShort < 1.5) { float knot = cloud(vRest * 17.0); relief = knot * 0.045 * near; tone *= 0.75 + knot * 0.45; }
          else { float fuzz = cloud(vRest * 60.0); relief = fuzz * 0.01 * near; tone *= 0.85 + fuzz * 0.3; }
        }
        if (region == 0) {
          ${pixel ? 'relief = 0.0; tone *= 0.96 + 0.08 * lump.a;' : `vec4 fine = mud(vRest * 2.9 + uSeed * 0.11), press = mud(vRest * 0.95 + uSeed * 0.23); float knead = cloud(vRest * 5.2 + uSeed), thumb = cloud(vRest * 2.1 + uSeed * 1.7), whorl = sin((length(vRest.xy - vec2(0.55 * side, 3.6 + thumb * 0.5)) + knead * 0.07) * 150.0) * smoothstep(0.56, 0.74, thumb) * smoothstep(0.012, 0.004, grain);
            relief = (knead - 0.5) * 0.072 + (texture2D(uEarth, vRest.xy * 0.62 + vRest.z * 0.4, 2.5).r - 0.5) * 0.008 + ((fine.a - 0.5) * 0.0085 + whorl * 0.0005) * near; tone *= 0.78 + 0.26 * press.a + 0.18 * fine.a; tone = mix(tone, tone * vec3(1.1, 0.78, 0.7), 0.42 * smoothstep(0.42, 0.75, press.b)); tone = mix(tone, tone * vec3(0.6, 0.48, 0.42), 0.4 * smoothstep(0.62, 0.8, fine.b * 0.6 + press.a * 0.35) * near);`}
          if (vAux.z < 0.5 && vRest.y < 1.9) { tone = mix(tone, SOIL * 2.4, ${pixel ? '0.0' : '0.34'} * smoothstep(1.0, 0.4, vRest.y) * smoothstep(0.25, 0.7, lump.a)); float hurt = smoothstep(0.17, 0.06, length((vRest - vec3(-0.21, 1.17, 0.1)) * vec3(1.0, 0.8, 0.6)) + (weave.a - 0.5) * 0.14); tone = mix(tone, vec3(0.42, 0.06, 0.045), hurt * 0.0); }
        }
        ${pixel ? `if (region == 0 && vAux.z > 0.5) { vec3 at = (vRest - vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)})) / ${f(SKULL)}; tone = mix(tone, vec3(0.035, 0.016, 0.02), step(abs(abs(at.x) - 0.3), 0.085) * step(abs(at.y - 0.05), 0.12) * step(0.3, at.z)); }` : ''}
        if (${pixel ? 'false' : 'region == 0 && vAux.z > 0.5'}) {
          vec3 at = (vRest - vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)})) / ${f(SKULL)};
          vec2 rose = vec2((abs(at.x) - 0.45) / 0.24, (at.y + 0.3) / 0.2);
          tone = mix(tone, tone * vec3(1.1, 0.7, 0.62), 0.75 * uFace3.x * exp(-dot(rose, rose)) * step(0.0, at.z));
          { vec2 p = vec2(abs(at.x), at.y); float hollow = exp(-dot(p - vec2(0.5, -0.44), p - vec2(0.5, -0.44)) / 0.0256), under = exp(-dot(p - vec2(0.0, -0.7), p - vec2(0.0, -0.7)) / 0.01), beside = exp(-dot(p - vec2(0.17, -0.12), p - vec2(0.17, -0.12)) / 0.005), high = exp(-dot(p - vec2(0.45, -0.1), p - vec2(0.45, -0.1)) / 0.02); tone *= 1.0 + step(0.0, at.z) * (0.1 * high - 0.18 * hollow - 0.18 * under - 0.14 * beside); }
          tone = mix(tone, tone * vec3(1.1, 0.68, 0.6), 0.36 * exp(-dot(at.xy - vec2(0.0, -0.26), at.xy - vec2(0.0, -0.26)) * 40.0) * step(0.8, at.z) + 0.4 * smoothstep(0.78, 0.92, abs(at.x)));
          float chip = smoothstep(0.76, 0.82, cloud(vRest * 9.0 + uSeed)) * smoothstep(0.55, 0.62, cloud(vRest * 34.0 + 5.0)); tone = mix(tone, tone * vec3(0.62, 0.55, 0.52), chip * 0.0);
          tone = mix(tone, uTone[1] * 0.8, uFace3.z * ${pixel ? '0.0' : '0.26'} * smoothstep(-0.14, -0.46, at.y - abs(at.x) * 0.12) * smoothstep(-0.2, 0.2, at.z) * (0.35 + 0.65 * smoothstep(0.3, 0.7, cloud(vRest * 74.0))));
          if (uFace3.y > 0.5 && at.z > 0.0) { vec2 q = vec2(abs(at.x), at.y); float dots = min(min(length(q - vec2(0.4, -0.24)), length(q - vec2(0.54, -0.25))), min(min(length(q - vec2(0.36, -0.29)), length(q - vec2(0.56, -0.12))), min(length(q - vec2(0.47, -0.32)), length(vec2(at.x, at.y) - vec2(0.05, -0.06))))); tone = mix(tone, tone * vec3(0.6, 0.32, 0.22), 0.85 * smoothstep(0.03, 0.016, dots)); }
          vec2 m = ((vFace - vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)})) / ${f(SKULL)}).xy; float mx = m.x / uMouth.x;
          if (at.z > 0.2 && abs(mx) < 1.0 && uMouth.z + uMouth.w > 0.006) { float c = ${f(MOUTH.y)} + uMouth.y * (mx * mx - 0.35) + uBite.w * mx, gap = sqrt(1.0 - mx * mx); if (m.y < c + uMouth.z * gap + 0.012 && m.y > c - uMouth.w * gap - 0.012) discard; }
          vec2 rim = (vec2(abs(at.x), at.y) - vec2(${f(EYE.x)}, ${f(EYE.y)})) / 0.27; tone = mix(tone, tone * vec3(0.94, 0.78, 0.76), 0.16 * exp(-pow(dot(rim, rim), 2.0)) * step(0.2, at.z));
        }
        if (region == 16) { tone *= 0.88 + 0.24 * lump.a; if (uMouth.z + uMouth.w < 0.02) tone *= 1.0 - 0.72 * smoothstep(0.02, 0.006, abs(((vFace.y - ${f(HEAD.y)}) / ${f(SKULL)}) - (${f(MOUTH.y)} + uMouth.y * (pow((vFace.x / ${f(SKULL)}) / uMouth.x, 2.0) - 0.35) + uBite.w * (vFace.x / ${f(SKULL)}) / uMouth.x))); relief = (weave.a - 0.5) * 0.006 * near; }
        if (region == 17) tone = mix(vec3(0.3, 0.05, 0.06), vec3(0.03, 0.004, 0.01), smoothstep(0.0, 0.35, min(vEye.y, 1.0 - vEye.y)));
        if (region == 18) { float n = vEye.x * 8.0, crack = abs(fract(n) - 0.5); tone = vec3(1.02, 0.97, 0.84) * (0.72 + 0.28 * smoothstep(0.5, 0.4, crack)) * (0.8 + 0.2 * smoothstep(0.0, 0.5, 1.0 - abs(vEye.x * 2.0 - 1.0))); }
        if (region == 19) tone = vec3(0.6, 0.17, 0.17) * (0.8 + 0.2 * smoothstep(0.0, 0.08, abs(vEye.x - 0.5)));
        if (region == 11 && ${pixel ? 'false' : 'true'}) { float hair = cloud(vec3(vRest.x * 46.0 + vRest.y * 30.0 * side, vRest.y * 12.0, vRest.z * 8.0)); tone *= 0.6 + 0.8 * hair; relief = hair * 0.02 * near; }
        if (wool) { relief += (weave.g - 0.5) * ${pixel ? '0.02' : '0.032'} * near; tone *= ${pixel ? '0.8 + 0.36 * weave.g + 0.14 * (lump.a - 0.5)' : '0.74 + 0.5 * weave.g + 0.2 * (lump.a - 0.5)'}; float low = region == 2 ? smoothstep(2.75, 1.95, vRest.y) * 0.7 : region == 4 ? 0.75 : region == 6 ? 0.8 : 0.1; tone = mix(tone, SOIL * (1.2 + weave.g), ${pixel ? '0.0' : '0.34'} * low * smoothstep(0.3, 0.85, lump.b * 0.75 + weave.a * 0.45)); tone = mix(tone, vec3(dot(tone, vec3(0.3, 0.6, 0.1))), 0.0); }
        if (region > 6 && region < 10 || region == 11) { relief += (weave.r - 0.5) * 0.02 * near; if (region != 11) tone = mix(tone, SOIL * 1.7, ${pixel ? '0.0' : '0.42'} * smoothstep(0.35, 0.75, lump.b * 0.6 + weave.a * 0.5 + (0.2 - vRest.y) * 0.9 * step(vRest.y, 1.0))); }
        if (region == 13 || region == 14) {
          if (region == 13) tone *= vec3(1.08, 0.98, 1.0);
          float x = vEye.x * vAux.z, top = uLid.x - 0.42 * x * x + (uLid.z + uMark.x) * x, low = uLid.y + uLid.w * (1.0 - x * x) + 0.36 * x * x + uMark.x * x, w = 0.02 + grain * 3.0;
          if (vEye.z < 0.0) discard;
          if (region == 13) {
            if (vEye.y < top && vEye.y > low) discard;
            relief = 0.0; float lash = smoothstep(0.13 + w, 0.13 - w, vEye.y - top) * step(top, vEye.y) * step(low, top); lash *= step(0.0, vEye.z); tone = mix(tone, uTone[15], lash * 0.9);
          } else {
            vec2 q = vEye.xy * vec2(${f(EYE.w)}, ${f(EYE.h)}) - vec2(-0.012 * vAux.z, -0.004) - clamp(uGaze, -1.0, 1.0) * vec2(0.055, 0.045); float r = length(q) * ${pixel ? '0.62' : '1.0'}, e = grain * 0.9 + 0.003;
            tone = vec3(0.86, 0.82, 0.74) * (1.0 - 0.45 * smoothstep(0.5, 0.0, top - vEye.y)) * (1.0 - 0.2 * smoothstep(0.6, 1.0, length(vEye.xy)));
            tone = mix(tone, uIris * 0.8 * mix(1.0, 0.35, smoothstep(0.074, 0.104, r)) * (0.8 + 0.7 * smoothstep(0.03, -0.09, q.y)) * (0.9 + 0.14 * sin(atan(q.y, q.x) * 22.0) * near), smoothstep(0.112 + e, 0.112 - e, r));
            tone = mix(tone, vec3(0.012, 0.008, 0.01), smoothstep(0.052 + e, 0.052 - e, r));
            shine = max(0.95 * smoothstep(0.026 + e, 0.026 - e, length(q - vec2(-0.034, 0.042))), 0.5 * smoothstep(0.012 + e, 0.012 - e, length(q - vec2(0.034, -0.036)))); if (r > 0.12) shine = -1.0;
          }
        }
        diffuseColor.rgb = tone; float shut = mix(0.34, 1.0, smoothstep(0.0, 0.95, vAux.y)); if (region == 14 || orb > 0.5) shut = 0.92; if (region == 13) shut = max(shut, 0.75); if (region > 16) shut = region == 18 ? 1.0 : 0.5; if (region == 0 && vAux.z > 0.5) shut = mix(shut, 1.0, 0.16);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${pixel ? '' : '{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 grad = sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2) * 1.2; normal = normalize(abs(det) * normal + clamp(grad * (region == 0 && vAux.z > 0.5 ? 0.6 : 1.0), -abs(det) * 1.1, abs(det) * 1.1)); }'}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = region == 14 || orb > 0.5 ? 0.24 : region == 18 || region == 19 ? 0.35 : region == 16 ? 0.5 : region == 0 && vAux.z > 0.5 ? 0.66 : region == 0 || region == 13 ? 0.72 : region == 7 ? 0.62 : 0.97;')
      .replace('#include <aomap_fragment>', 'vec3 bleed = region == 0 || region == 13 ? pow(vec3(shut), vec3(0.55, 1.1, 1.25)) : vec3(shut); reflectedLight.indirectDiffuse *= bleed; reflectedLight.directDiffuse *= mix(vec3(1.0), bleed, 0.5) * (region == 0 || region == 13 ? 0.92 : 1.0); reflectedLight.indirectSpecular *= shut * 0.6;')
      .replace('#include <opaque_fragment>', pixel ? `float lit = dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(0.0001, dot(diffuseColor.rgb, vec3(0.3333))); outgoingLight = region == 14 || region == 15 ? diffuseColor.rgb : region == 0 || region == 1 ? diffuseColor.rgb * (lit < 0.3 ? vec3(0.68, 0.56, 0.6) : vec3(1.0)) : cel(diffuseColor.rgb, lit, normalize(normal).y); outgoingLight = mix(outgoingLight, vec3(1.0), uFlash);
        #include <opaque_fragment>` : `float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        if (region == 0 || region == 13) outgoingLight += diffuseColor.rgb * vec3(0.5, 0.16, 0.08) * pow(edge, 2.0) * 0.5 * shut;
        if (wool || region == 1) outgoingLight += diffuseColor.rgb * vec3(1.0, 0.85, 0.7) * pow(edge, 3.0) * 0.35 * shut * (0.4 + weave.a);
        if (region == 0 && vAux.z > 0.5) outgoingLight += diffuseColor.rgb * mix(vec3(0.1, 0.066, 0.046), vec3(0.16), orb);
        if (shine > 0.0) outgoingLight = mix(outgoingLight, vec3(1.0), shine);
        outgoingLight = mix(outgoingLight, vec3(1.0), uFlash);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => (pixel ? 'pixel' : 'arcilla');
  return material;
}
export const glove = (_, side) => kept(`glove${side}`, () => {
  const fingers = [[-0.235, 0.47, -0.13], [-0.08, 0.6, -0.04], [0.08, 0.61, 0.04], [0.235, 0.5, 0.13]].map(([x, y, lean]) => [V(x * 0.92, 0.16, 0), V(x + lean, y, -0.02), x, lean]), thumb = [V(side * 0.2, -0.1, 0), V(side * 0.42, 0.06, -0.02), V(side * 0.5, 0.24, -0.05)];
  const hand = melt(0.035, blob(V(0, -0.02, 0), V(0.345, 0.3, 0.17)), blob(V(side * 0.14, -0.14, -0.04), V(0.2, 0.17, 0.16)), ...fingers.map(([from, to]) => cone(from, to, 0.112, 0.1)), cone(thumb[0], thumb[1], 0.13, 0.115), cone(thumb[1], thumb[2], 0.115, 0.1));
  const pads = fingers.map(([from, to]) => { const mid = from.clone().lerp(to, 0.62); return blob(mid.setZ(0.062), V(0.074, 0.15, 0.068), new T.Matrix4().makeRotationZ(-Math.atan2(to.x - from.x, to.y - from.y))); });
  const plate = slice(slice(blob(V(0, -0.02, 0.075), V(0.285, 0.25, 0.135)), V(0, 0.12, 0), V(0, 1, 0), 0.06), V(0, -0.2, 0), V(0, -1, 0), 0.05), nail = blob(V(side * 0.44, 0.13, 0.055), V(0.07, 0.12, 0.066), new T.Matrix4().makeRotationZ(-side * 0.42));
  const strap = slice(slice(blob(V(0, -0.3, 0), V(0.285, 0.36, 0.225)), V(0, -0.24, 0), V(0, 1, 0), 0.04), V(0, -0.37, 0), V(0, -1, 0), 0.04), tab = blob(V(-side * 0.1, -0.305, 0.215), V(0.1, 0.052, 0.035)), cuff = slice(cone(V(0, -0.36, 0), V(0, -0.7, 0), 0.2, 0.275), V(0, -0.56, 0), V(0, -1, 0), 0.06);
  const parts = [[hand, '#d9cdb4', 0.036], ...pads.map((pad) => [pad, '#8a4a2c', 0.03]), [plate, '#6d3a24', 0.034], [nail, '#8a4a2c', 0.03], [strap, '#2b2550', 0.034], [tab, '#c9a24a', 0.024], [cuff, '#cfc3a8', 0.036]].map(([shape, tint, step]) => {
    const out = carve(shape, step), tone = new T.Color(tint), tones = [];
    for (let n = 0; n < out.attributes.position.count; n++) tone.toArray(tones, n * 3);
    out.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
    return out;
  });
  return mergeGeometries(parts).rotateY(-Math.PI / 2);
}).clone();
export const kindOf = (style) => KIND[style] || 0;
export const skin = { ready: true };
