import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cone, blob, melt, slice, carve } from '../mundos/sculpt.js';
const V = (x, y, z) => new T.Vector3(x, y, z), hold = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dig = (f, g, k) => { const one = (x, y, z) => { const d = f(x, y, z), e = -g(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; }; one.box = f.box; return one; };
const ring = (at, wide, thick, flat = 1) => { const one = (x, y, z) => Math.hypot(Math.hypot(x - at.x, (z - at.z) * flat) - wide, y - at.y) - thick, r = wide + thick; one.box = [at.x - r, at.y - thick, at.z - r, at.x + r, at.y + thick, at.z + r]; return one; };
const lock = (a, b, c, r, tip = 0.02) => { const parts = [], n = 5, p = (t) => V(...[0, 1, 2].map((i) => (1 - t) * (1 - t) * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i])), w = (t) => r * (0.72 + 0.9 * t * (1 - t)) * (1 - t ** 2.2) + tip * t; for (let i = 0; i < n; i++) parts.push(cone(p(i / n), p((i + 1) / n), w(i / n), w((i + 1) / n))); return melt(0.03, ...parts); };
const scalp = (az, el, far = 1) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return [Math.sin(a) * Math.cos(e) * 0.89 * far, 0.12 + Math.sin(e) * 0.92 * far, -0.08 + Math.cos(a) * Math.cos(e) * 0.96 * far]; };
const strand = (az, el, az2, el2, far, r, puff = 0.18, tip = 0.03) => lock(scalp(az, el, 0.92), scalp((az + az2) / 2, (el + el2) / 2, (1 + far) / 2 + puff), scalp(az2, el2, far), r, tip);
const wave = (i, k) => Math.sin(i * 12.9898 + k * 4.1) * 0.5;
const balls = (n, far, r, low, front) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + 0.5) * (1 - low) / n, a = i * 2.39996, c = Math.sqrt(1 - y * y), x = Math.sin(a) * c, z = Math.cos(a) * c; return [x, y, z, i]; }).filter(([x, y, z]) => y > (z > 0.1 ? front - Math.abs(x) * 0.35 : low)).map(([x, y, z, i]) => blob(V(x * far, 0.14 + y * far * 0.96, -0.1 + z * far), V(1, 1, 1).multiplyScalar(r * (1 + wave(i, 1) * 0.35))));
const fan = (list, make) => list.map((v, i) => make(v, i));
const HAIR = {
  buzz: () => [],
  crop: () => [...fan([-62, -38, -14, 10, 34, 58], (az, i) => strand(az * 0.8, 66, az * 1.05 + 8, 36 + wave(i, 2) * 9, 1.13, 0.24, 0.16)), ...fan([-80, -48, -16, 16, 48, 80], (az, i) => strand(az + 20, 82, az + 6, 58 + wave(i, 5) * 8, 1.2, 0.25, 0.14)), ...fan([-150, -110, 110, 150, 180], (az) => strand(az, 70, az, 30, 1.08, 0.3, 0.08, 0.1))],
  quiff: () => [...fan([-50, -32, -14, 4, 22, 40, 56], (az, i) => lock(scalp(az, 44, 0.9), scalp(az - 6, 50 + (i % 2) * 6, 1.62 - i * 0.05 + (i % 2) * 0.08), scalp(az + 40, 74 - i * 5, 1.5 - i * 0.05 + (i % 3) * 0.07), 0.23, 0.03)), ...fan([-55, -20, 15, 50], (az, i) => lock(scalp(az, 68, 0.9), scalp(az + 5, 80, 1.46), scalp(az + 100, 74, 1.36 + (i % 2) * 0.08), 0.26, 0.04)), ...fan([130, 165, 200, 230], (az) => strand(az, 72, az, 26, 1.07, 0.3, 0.1, 0.1))],
  spikes: () => [...fan([-54, -30, -4, 22, 48], (az, i) => lock(scalp(az, 48, 0.88), scalp(az, 52, 1.4), scalp(az + 10 + wave(i, 2) * 16, 66 + wave(i, 4) * 8, 1.74 + wave(i, 1) * 0.2), 0.27, 0.02)), ...fan([-90, -45, 0, 45, 90], (az, i) => lock(scalp(az, 72, 0.88), scalp(az, 76, 1.4), scalp(az + 8, 78, 1.78 + wave(i, 6) * 0.2), 0.27, 0.02)), ...fan([-115, -85, 85, 115], (az) => lock(scalp(az, 40, 0.88), scalp(az, 48, 1.25), scalp(az * 1.04, 58, 1.46), 0.26, 0.02)), ...fan([145, 180, 215], (az) => lock(scalp(az, 40, 0.88), scalp(az, 40, 1.3), scalp(az, 48, 1.5), 0.3, 0.02))],
  slick: () => [...fan([-52, -31, -10, 11, 32, 53], (az, i) => lock(scalp(az, 46, 0.93), scalp(az * 0.9, 74, 1.36), scalp(180 - az * 0.7, 48, 1.12), 0.21, 0.09)), ...fan([150, 180, 210], (az) => strand(az, 55, az, -12, 1.08, 0.28, 0.06, 0.08))],
  mullet: () => [...fan([-60, -36, -12, 12, 36, 60], (az, i) => strand(az * 0.8, 68, az * 1.1 - 10, 40 + wave(i, 2) * 12, 1.18, 0.25, 0.2)), ...fan([-90, -30, 30, 90], (az) => strand(az, 84, az + 25, 58, 1.24, 0.27, 0.12)), ...fan([112, 134, 157, 180, 203, 226, 248], (az, i) => lock(scalp(az, 35, 0.9), scalp(az, -8, 1.3), [Math.sin(az * Math.PI / 180) * 0.78, -1.12 + wave(i, 3) * 0.2, -0.98 + Math.abs(az - 180) * 0.004], 0.3, 0.03))],
  crest: () => [62, 78, 94, 112, 130, 150].map((el, i) => { const e = el * Math.PI / 180, at = (far, lean) => [0, 0.12 + Math.sin(e + lean) * 0.92 * far, -0.08 + Math.cos(e + lean) * 0.96 * far]; return lock(at(0.86, 0), at(1.35, 0.03), at(1.68 - Math.abs(i - 2) * 0.07, 0.2), 0.29, 0.03); }),
  long: () => [...fan([4, 28, 52], (az, i) => lock(scalp(az - 6, 74, 0.95), scalp(az + 34, 46, 1.36), scalp(78 + i * 10, -8, 1.12), 0.25, 0.07)), ...fan([-2, -28, -52], (az, i) => lock(scalp(az - 2, 74, 0.95), scalp(az - 34, 46, 1.36), scalp(-78 - i * 10, -8, 1.12), 0.25, 0.07)), ...fan([92, 114, 136, 158, 180, 202, 224, 246, 268], (az, i) => lock(scalp(az, 40, 0.92), scalp(az, -10, 1.22), [Math.sin(az * Math.PI / 180) * 0.92, -1.0 + wave(i, 2) * 0.16, -0.1 + Math.cos(az * Math.PI / 180) * 0.86], 0.29, 0.05))],
  bun: () => [...fan([-54, -32, -10, 12, 34, 56], (az) => lock(scalp(az, 44, 0.94), scalp(az * 0.9, 74, 1.2), [0, 1.04, -0.6], 0.2, 0.14)), ...fan([-130, -165, 165, 130], (az) => lock(scalp(az, -4, 0.94), scalp(az, 36, 1.14), [0, 1.0, -0.66], 0.24, 0.14)), blob(V(0, 1.24, -0.72), V(0.36, 0.33, 0.36)), lock([0.3, 1.2, -0.52], [0, 1.62, -0.6], [-0.32, 1.24, -0.86], 0.16, 0.08)],
  pony: () => [...fan([-54, -32, -10, 12, 34, 56], (az) => lock(scalp(az, 44, 0.94), scalp(az * 0.9, 74, 1.2), [0, 0.94, -0.88], 0.2, 0.14)), ...fan([-130, -165, 165, 130], (az) => lock(scalp(az, -4, 0.94), scalp(az, 36, 1.14), [0, 0.9, -0.92], 0.24, 0.14)), lock([0, 0.96, -0.9], [0.1, 1.5, -1.7], [0.3, 0.1, -1.95], 0.36, 0.04), lock([0, 0.92, -0.92], [-0.12, 1.2, -1.75], [-0.02, -0.25, -1.75], 0.3, 0.04)],
  curls: () => balls(70, 1.03, 0.2, -0.4, 0.4),
  afro: () => [blob(V(0, 0.3, -0.18), V(1.16, 1.08, 1.08)), ...balls(110, 1.24, 0.2, -0.4, 0.42)],
};
const KIND = { curls: 1, afro: 1, buzz: 2 };
const J = { hip: 2.07, out: 0.21, thigh: 0.94, shin: 0.93, spine: 2.23, side: 0.45, top: 3.23, upper: 0.66, fore: 0.9, neck: 3.56 }, SKULL = 0.8, HEAD = V(0, J.neck + 0.6, 0.06);
export const BONES = [
  ['hips', null, 0, J.hip, 0], ['spine', 'hips', 0, J.spine - J.hip, 0], ['head', 'spine', 0, J.neck - J.spine, 0],
  ['armL', 'spine', J.side, J.top - J.spine, 0.02], ['foreL', 'armL', 0, -J.upper, 0], ['armR', 'spine', -J.side, J.top - J.spine, 0.02], ['foreR', 'armR', 0, -J.upper, 0],
  ['legL', 'hips', J.out, 0, 0], ['shinL', 'legL', 0, -J.thigh, 0], ['footL', 'shinL', 0, -J.shin, 0], ['legR', 'hips', -J.out, 0, 0], ['shinR', 'legR', 0, -J.thigh, 0], ['footR', 'shinR', 0, -J.shin, 0],
];
const id = Object.fromEntries(BONES.map(([name], i) => [name, i]));
export const REGION = { skin: 0, hair: 1, shirt: 2, trim: 3, shorts: 4, hem: 5, socks: 6, boots: 7, sole: 8, laces: 9, glove: 10, eye: 11, band: 12, lid: 13, globe: 14, gum: 15 };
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
  const list = [], put = (region, shape, weigh, step = 0.045, extra) => list.push({ region, shape, weigh, step: step * (step < 0.034 ? 1.2 : 1.42), extra });
  const two = (a, b, k) => [[id[a], 1 - k], [id[b], k]], sides = [['L', 1], ['R', -1]];
  const trunk = melt(0.16, blob(V(0, 2.98, 0.02), V(0.55, 0.42, 0.38)), blob(V(0, 2.42, 0.02), V(0.41, 0.5, 0.335)), cone(V(-0.3, 3.19, 0), V(0.3, 3.19, 0), 0.2)), loose = melt(0.12, trunk, blob(V(0, 2.08, 0.01), V(0.47, 0.2, 0.385)));
  const cloth = (x, y, z) => { const n = x > 0 ? 'L' : 'R', arm = soft(-0.02, 0.16, trunk(x, y, z)) * soft(0.36, 0.5, Math.abs(x)) * soft(2.35, 2.6, y), hips = 1 - soft(1.95, 2.5, y); return [[id[`arm${n}`], arm], [id.spine, (1 - arm) * (1 - hips)], [id.hips, (1 - arm) * hips]]; };
  const sleeves = sides.map(([, s]) => { const w = flip(UPPER, s), o = shoulder(s); return slice(cone(on(o, w, 0.02), on(o, w, 0.8), 0.225, 0.29), on(o, w, 0.55), w, 0.09); });
  put(REGION.shirt, slice(melt(0.07, loose, ...sleeves), V(0, 1.96, 0), V(0, -1, 0), 0.09), cloth, 0.044, 'cloth');
  sides.forEach(([n, s]) => put(REGION.shirt, blob(shoulder(s).addScaledVector(flip(UPPER, s), 0.015), V(0.25, 0.25, 0.25)), () => [[id[`arm${n}`], 1]], 0.05, 'cap'));
  put(REGION.trim, ring(V(0, 3.36, 0.02), 0.225, 0.052), () => [[id.spine, 1]], 0.032);
  put(REGION.skin, cone(V(0, 3.2, 0), V(0, 3.74, 0.03), 0.205, 0.2), (x, y) => two('spine', 'head', soft(3.4, 3.65, y)));
  const legSplit = (x, y) => { const left = soft(-0.06, 0.06, x), down = soft(2.12, 1.72, y); return [[id.hips, 1 - down], [id.legL, down * left], [id.legR, down * (1 - left)]]; };
  put(REGION.shorts, melt(0.03, blob(V(0, 2.04, 0), V(0.43, 0.27, 0.34)), ...sides.map(([, s]) => slice(cone(V(s * 0.2, 1.98, 0), V(s * 0.315, 1.3, 0.01), 0.235, 0.268), V(0, 1.42, 0), V(s * 0.16, -1, 0).normalize(), 0.09))), legSplit, 0.044);
  sides.forEach(([n, s]) => {
    const w = flip(UPPER, s), f = flip(FORE, s), e = elbow(s), o = shoulder(s), bent = w.clone().add(f).normalize(), fold = (x, y, z) => two(`arm${n}`, `fore${n}`, soft(-0.13, 0.13, (x - e.x) * bent.x + (y - e.y) * bent.y + (z - e.z) * bent.z));
    put(REGION.skin, melt(0.06, cone(on(o, w, 0.36), e, 0.165, 0.135), cone(e, on(e, f, 0.28), 0.135, 0.178), cone(on(e, f, 0.28), on(e, f, 0.76), 0.178, 0.112)), fold, 0.04);
    const palm = on(e, f, 0.88), out = V(0, 0, 1).addScaledVector(f, -f.z).normalize(), across = f.clone().cross(out).normalize().multiplyScalar(-s), big = keeper ? 1.62 : 1.38, turn = new T.Matrix4().makeBasis(across, f, out), mitt = [blob(palm, V(0.092, 0.15, 0.14).multiplyScalar(big), turn)];
    [-0.1, -0.034, 0.034, 0.1].forEach((off, i) => { const root = on(on(palm, out, off * big), f, 0.07 * big), mid = on(on(root, f, (i % 3 ? 0.1 : 0.08) * big), across, -0.02 * big), tip = on(on(mid, f, 0.05 * big), across, -0.075 * big); mitt.push(cone(root, mid, 0.044 * big, 0.043 * big), cone(mid, tip, 0.043 * big, 0.038 * big)); });
    mitt.push(cone(on(on(palm, out, 0.08 * big), f, -0.05), on(on(on(palm, out, 0.19 * big), f, 0.08 * big), across, -0.06 * big), 0.052 * big, 0.042 * big));
    put(keeper ? REGION.glove : REGION.skin, melt(0.016, ...mitt), () => [[id[`fore${n}`], 1]], keeper ? 0.032 : 0.026);
    if (keeper || look.band) put(REGION.trim, slice(slice(cone(on(e, f, 0.5), on(e, f, 0.84), keeper ? 0.175 : 0.16), on(e, f, 0.62), f.clone().negate(), 0.05), on(e, f, 0.76), f, 0.05), () => [[id[`fore${n}`], 1]], 0.032);
    const x0 = s * J.out, knee = (x, y) => two(`leg${n}`, `shin${n}`, soft(1.29, 0.97, y)), ankle = (x, y) => two(`shin${n}`, `foot${n}`, soft(0.3, 0.12, y));
    put(REGION.skin, melt(0.06, cone(V(x0, 1.72, 0), V(x0, 1.28, 0.01), 0.19, 0.16), blob(V(x0, 1.17, 0.05), V(0.15, 0.13, 0.14)), cone(V(x0, 1.12, 0), V(x0, 0.86, -0.01), 0.142, 0.15)), knee, 0.042);
    put(REGION.socks, melt(0.05, cone(V(x0, 0.92, 0), V(x0, 0.66, -0.045), 0.165, 0.205), cone(V(x0, 0.66, -0.045), V(x0, 0.2, 0), 0.205, 0.145), ring(V(x0, 0.95, 0), 0.125, 0.07), blob(V(x0, 0.62, 0.09), V(0.12, 0.26, 0.1))), ankle, 0.036);
    const tread = (grow, low, high) => slice(slice(melt(0.1, cone(V(x0, 0.17, -0.1), V(x0, 0.24, -0.06), 0.185 + grow, 0.17 + grow), cone(V(x0 + s * 0.01, 0.13, 0.02), V(x0 + s * 0.045, 0.1, 0.44), 0.185 + grow, 0.18 + grow)), V(0, low, 0), V(0, -1, 0), 0.03), V(0, high, 0), V(0, 1, 0), 0.03);
    put(REGION.boots, melt(0.05, tread(0, 0.04, 0.4), ring(V(x0, 0.35, -0.03), 0.13, 0.06), cone(V(x0, 0.34, 0.1), V(x0 + s * 0.02, 0.4, 0.17), 0.075, 0.06)), () => [[id[`foot${n}`], 1]], 0.034);
    put(REGION.sole, tread(0.028, -0.01, 0.1), () => [[id[`foot${n}`], 1]], 0.034);
    [0.19, 0.275, 0.36].forEach((z, i) => put(REGION.laces, cone(V(x0 + s * 0.03 - 0.085, 0.322 - i * 0.022, z), V(x0 + s * 0.03 + 0.085, 0.322 - i * 0.022, z), 0.026), () => [[id[`foot${n}`], 1]], 0.022));
  });
  list.trunk = trunk;
  return list;
}
const EYE = { x: 0.31, y: 0.06, z: 0.665, w: 0.225, h: 0.27, d: 0.225 };
function skullOf(look) {
  const list = [], put = (region, shape, weigh, step = 0.045, extra) => list.push({ region, shape, weigh, step: step * (step < 0.034 ? 1.2 : 1.42), extra });
  const top = () => [[id.head, 1]], at = (f) => { const one = (x, y, z) => f((x - HEAD.x) / SKULL, (y - HEAD.y) / SKULL, (z - HEAD.z) / SKULL) * SKULL; one.box = f.box.map((v, i) => v * SKULL + HEAD.getComponent(i % 3)); return one; };
  const { jaw = 0.7, chin = 0.56, nose = [0.13, 0.11, 0.13], thick = 0.085, long = 0.24 } = look.shape || {}, beard = look.beard3 || 0, both = [-1, 1];
  const mass = melt(0.26, blob(V(0, 0.16, -0.08), V(0.86, 0.84, 0.92)), blob(V(0, -0.34, 0.08), V(jaw + 0.07, chin - 0.05, 0.76)), cone(V(-jaw * 0.5, -0.6, 0.2), V(jaw * 0.5, -0.6, 0.2), 0.22), blob(V(0, -0.72, 0.44), V(jaw * 0.38, 0.17, 0.26)), ...both.map((s) => blob(V(s * 0.45, -0.27, 0.52), V(0.27, 0.23, 0.26))), cone(V(-0.36, 0.38, 0.7), V(0.36, 0.38, 0.7), 0.13));
  const skull = dig(melt(0.12, mass, blob(V(0, -0.47, 0.68), V(0.33, 0.2, 0.18))), melt(0.02, ...both.map((s) => blob(V(s * EYE.x, EYE.y, 1.0), V(0.25, 0.27, 0.24)))), 0.14);
  const snout = melt(0.07, cone(V(0, 0.12, 0.8), V(0, -0.1, 0.92), 0.07, 0.085), blob(V(0, -0.15, 0.97), V(nose[0] * 0.92, nose[1] * 0.95, nose[2])), ...both.map((s) => blob(V(s * nose[0] * 0.85, -0.185, 0.9), V(nose[0] * 0.55, nose[1] * 0.62, 0.08))));
  const ears = both.map((s) => dig(blob(V(s * 0.91, -0.08, -0.08), V(0.12, 0.23, 0.18)), blob(V(s * 1.02, -0.06, -0.02), V(0.09, 0.15, 0.11)), 0.05));
  put(REGION.skin, at(melt(0.07, melt(0.05, skull, snout), ...ears)), top, 0.036, 'face');
  both.forEach((s, k) => {
    put(REGION.eye, at(melt(0.06, cone(V(s * 0.17, 0.41, 0.86), V(s * (0.16 + long * 0.6), 0.465, 0.83), thick * 0.74, thick * 0.78), cone(V(s * (0.16 + long * 0.6), 0.465, 0.83), V(s * (0.2 + long * 1.2), 0.4, 0.73), thick * 0.78, thick * 0.26))), top, 0.026, k ? 'right' : 'left');
    [[REGION.globe, 1, 22], [REGION.lid, 1.075, 26]].forEach(([region, grow, fine]) => list.push({ region, ball: [V(s * EYE.x, EYE.y, EYE.z).multiplyScalar(SKULL).add(HEAD), V(EYE.w, EYE.h, EYE.d).multiplyScalar(SKULL * grow), fine], shape: at(blob(V(s * EYE.x, EYE.y, EYE.z), V(EYE.w, EYE.h, EYE.d))), weigh: top, extra: k ? 'right' : 'left' }));
  });
  const line = V(0, look.band && KIND[look.style] != 1 ? 0.66 : look.style == 'long' ? 0.24 : 0.41, 0.5), thin = look.style == 'buzz' || look.style == 'crest', bulk = thin ? 0.965 : 1;
  const under = Object.assign((x, y, z) => mass(x, y, z) - 0.035, { box: mass.box.map((v, i) => v + (i < 3 ? -0.05 : 0.05)) });
  const cap = dig(slice(slice(melt(0.03, under, blob(V(0, 0.16, -0.1), V(0.925, 0.9, 0.975).multiplyScalar(bulk))), line, V(0, -0.55, 0.7).normalize(), 0.05), V(0, -0.46, 0), V(0, -1, 0), 0.1), melt(0.05, ...both.map((s) => blob(V(s * 1.0, -0.2, 0.02), V(0.3, 0.36, 0.27)))), 0.05);
  const crowd = KIND[look.style] == 1 ? 0.09 : 0.035, tufts = HAIR[look.style]();
  put(REGION.hair, at(tufts.length ? melt(crowd, cap, ...tufts) : cap), top, 0.036);
  if (beard) {
    const wrap = (x, y, z) => mass(x, y, z) - 0.045, fur = (f, box) => { f.box = box; return f; }, box = [-1, -1.1, -0.3, 1, 0.05, 1.1];
    const lips = blob(V(0, -0.48, 0.92), V(0.27, 0.135, 0.4)), tash = melt(0.05, ...both.map((s) => cone(V(s * 0.05, -0.295, 0.9), V(s * 0.27, -0.38, 0.8), 0.06, 0.03)));
    if (beard == 1) put(REGION.hair, at(tash), top, 0.03);
    if (beard == 2) put(REGION.hair, at(melt(0.04, tash, dig(fur((x, y, z) => { const a = wrap(x, y, z), b = y + 0.3 - Math.max(0, Math.abs(x) - 0.45) * 1.1, c = 0.02 - z, k = 0.08, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(Math.max(a, b) + h * h * k * 0.25, c); }, box), lips, 0.05))), top, 0.036);
    if (beard == 3) put(REGION.hair, at(melt(0.04, tash, blob(V(0, -0.8, 0.66), V(0.17, 0.15, 0.13)))), top, 0.03);
  }
  if (look.band && KIND[look.style] != 1) put(REGION.band, at(slice(slice(blob(V(0, 0.16, -0.08), V(1.05, 1.02, 1.06)), V(0, 0.76, 0), V(0, 1, -0.1).normalize(), 0.05), V(0, 0.5, 0), V(0, -1, 0.1).normalize(), 0.05)), top, 0.034);
  return list;
}

const stock = new Map(), LODS = [1, 2.1];
const kept = (key, make) => { if (!stock.has(key)) stock.set(key, make()); return stock.get(key); };
const settled = (mesh, f) => {
  const { position: p, normal: n } = mesh.attributes, e = 0.012;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i);
    for (let k = 0; k < 2; k++) { const d = hold(f(x, y, z), -0.03, 0.03); x -= a * d; y -= b * d; z -= c * d; }
    a = f(x + e, y, z) - f(x - e, y, z); b = f(x, y + e, z) - f(x, y - e, z); c = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1; p.setXYZ(i, x, y, z); n.setXYZ(i, a / l, b / l, c / l);
  }
  return mesh;
};
const carved = (list, around, coarse) => {
  const whole = melt(0.001, ...around), out = { position: [], normal: [], aux: [], bone: [], weight: [], index: [] };
  list.forEach(({ region, shape, weigh, step, extra, ball }) => {
    if (coarse > 1 && region == REGION.laces) return;
    const mesh = ball ? new T.SphereGeometry(1, coarse > 1 ? 12 : ball[2], coarse > 1 ? 9 : ball[2] - 6).applyMatrix4(new T.Matrix4().compose(ball[0], new T.Quaternion(), ball[1])) : settled(carve(shape, region == REGION.eye && coarse > 1 ? step * 1.5 : step * coarse), shape), p = mesh.attributes.position, n = mesh.attributes.normal, start = out.position.length / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i);
      out.position.push(x, y, z); out.normal.push(a, b, c);
      const shade = [0.1, 0.22].reduce((sum, far) => sum + hold(whole(x + a * far, y + b * far, z + c * far) / far, 0, 1), 0) / 2;
      out.aux.push(region, extra == 'cap' ? 0.85 : shade, extra == 'face' || extra == 'right' ? 1 : extra == 'left' ? -1 : extra == 'cloth' ? list.trunk(x, y, z) : 0);
      const pairs = weigh(x, y, z).filter(([, w]) => w > 0.001), sum = pairs.reduce((all, [, w]) => all + w, 0) || 1;
      for (let k = 0; k < 4; k++) { out.bone.push(pairs[k] ? pairs[k][0] : 0); out.weight.push(pairs[k] ? pairs[k][1] / sum : 0); }
    }
    for (let i = 0; i < mesh.index.count; i++) out.index.push(start + mesh.index.getX(i));
    mesh.dispose();
  });
  return out;
};
const NECK = blob(V(0, 4.1, 0.03), V(0.72, 0.68, 0.72)), CHEST = cone(V(-0.35, 3.1, 0), V(0.35, 3.1, 0), 0.32);
const chunks = (key, make, near) => kept(key, () => { const list = make(); return LODS.map((coarse) => carved(list, [...list.map((one) => one.shape), near], coarse)); });
const headKey = (look) => ['head', look.style, look.band, look.beard3 || 0, JSON.stringify(look.shape || 0)].join();
export const headOf = (look) => chunks(headKey(look), () => skullOf(look), CHEST);
export const trunkOf = (look, keeper) => chunks(['trunk', !!look.band, !!keeper].join(), () => torso(look, keeper), NECK);
export function bodyGeometry(look, keeper) {
  return kept([headKey(look), !!keeper].join(), () => {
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

const CELL = [320, 240], COLS = 4, sheets = new Map(), MOUTH = { y: -0.47, w: 0.8, h: 0.6 };
export const LOOKS = ['calm', 'grit', 'shout', 'joy', 'smile', 'sad', 'blink', 'awe'];
const BROWS = { calm: [0.0, 0], grit: [-0.46, -0.075], shout: [-0.3, 0.01], joy: [0.16, 0.08], smile: [-0.06, 0.03], sad: [0.42, 0.02], blink: [0, -0.02], awe: [0.2, 0.12] };
const LIDS = { calm: [0.66, -1.05, 0.04, 0], grit: [0.42, -0.7, 0.42, 0.06], shout: [0.62, -0.85, 0.24, 0], joy: [-1.4, -0.16, 0, 0.52], smile: [0.62, -0.78, 0.06, 0.2], sad: [0.42, -1.05, -0.4, 0], blink: [-0.5, -0.5, 0, 0], awe: [1.3, -1.3, 0, 0] };
export const browsOf = (name) => BROWS[name];
export const lidsOf = (name) => LIDS[name];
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
      if (tongue) { const g = c.createLinearGradient(0, deep - tongue, 0, deep); g.addColorStop(0, '#f58a92'); g.addColorStop(1, '#d9535f'); c.fillStyle = g; path(() => c.ellipse(2, deep + 4, w * 0.62, tongue, 0, 0, 7)); c.fill(); }
      const row = (y, h) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#e2dbe0'); g.addColorStop(0.35, '#fffefa'); g.addColorStop(1, '#f1ece9'); c.fillStyle = g; c.beginPath(); c.roundRect(-w * 1.2, y, w * 2.4, h, 7); c.fill(); };
      if (teeth) row(top - 14, teeth + 14); if (low) row(deep - low, low + 14);
      c.restore(); c.strokeStyle = line; c.lineWidth = 4.5; path(() => bow(shape)); c.stroke();
    };
    const nick = (x, y, s) => { c.strokeStyle = soft; c.lineWidth = 4; path(() => { c.moveTo(x, y - 8); c.quadraticCurveTo(x + s * 7, y, x + s * 2, y + 8); }); c.stroke(); };
    if (mood == 'calm') { under(4, 34, 24); c.strokeStyle = line; c.lineWidth = 6; path(() => bow([-36, 6, 6, 18, 44, -6])); c.stroke(); nick(48, -8, 1); }
    if (mood == 'blink' || mood == 'smile') { under(6, 44, 26); open([-42, 0, 6, 8, 60, -18, 58, 30, 14, 32, -26, 32, -42, 0], { top: -8, deep: 32, teeth: 34, w: 60 }); nick(66, -20, 1); }
    if (mood == 'sad') { under(0, 40, 20); c.strokeStyle = line; c.lineWidth = 6; path(() => bow([-36, 22, 0, -10, 36, 22])); c.stroke(); nick(-40, 24, -1); nick(40, 24, 1); }
    if (mood == 'grit') { under(0, 48, 34); open([-60, -2, 0, -20, 60, -4, 74, 30, 44, 34, 0, 26, -44, 36, -74, 30, -60, -2], { top: -14, deep: 36, teeth: 26, low: 22, w: 62 }); c.strokeStyle = '#b9aab6'; c.lineWidth = 2.6; [-40, -20, 0, 20, 40].forEach((x) => { path(() => { c.moveTo(x, -10); c.lineTo(x * 0.96, 28); }); c.stroke(); }); c.strokeStyle = '#7c5a68'; c.lineWidth = 3.4; path(() => bow([-60, 13, 0, 5, 60, 12])); c.stroke(); nick(-72, 14, -1); nick(72, 14, 1); }
    if (mood == 'joy') { under(0, 76, 30); open([-68, -22, 0, -4, 68, -24, 66, 62, 0, 62, -66, 62, -68, -22], { top: -18, deep: 62, teeth: 32, tongue: 30, w: 66 }); nick(-76, -24, -1); nick(76, -26, 1); }
    if (mood == 'shout') { under(0, 74, 28); open([-48, -16, 0, -36, 52, -18, 68, 58, 4, 60, -62, 58, -48, -16], { top: -26, deep: 60, teeth: 28, low: 9, tongue: 26, w: 52 }); }
    if (mood == 'awe') open([-20, 8, -20, -18, 0, -18, 22, -18, 22, 10, 22, 40, 0, 40, -20, 40, -20, 8], { top: -18, deep: 40, teeth: 12, w: 20 });
    c.restore();
  });
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  sheets.set(key, map);
  return map;
}

export const RIM = { value: new T.Color('#bfe0ff').multiplyScalar(0.55) };
export function figureMaterial(shared) {
  const material = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }), make = (value) => ({ value });
  const tones = shared || { uTone: make(Array.from({ length: 16 }, () => new T.Color())), uFace: make(null), uLook: make(0), uShirt: make(null), uKit: make(null), uSleeve: make(new T.Color()), uMood: make(MOODS.map(() => 0)), uWarm: make(new T.Color()), uIris: make(new T.Color()), uShort: make(0), uStubble: make(0), uSoil: make(new T.Color()), uGrime: make(0), uSweat: make(0), uSway: make(0), uLift: make(new T.Vector2()), uFlop: make(new T.Vector3()), uGaze: make(new T.Vector2()), uSeed: make(0), uBrow: make(new T.Vector2()), uFlash: make(0), uLid: make(new T.Vector4(0.66, -1.05, 0, 0)), uEyes: make(new T.Vector3(1, 1, 0)), uFace3: make(new T.Vector3()), uAccent: make(new T.Color()) };
  material.tones = tones;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tones, { uRim: RIM });
    const f = (v) => v.toFixed(4), eye = `vec3(vAux.z * ${f(EYE.x * SKULL)}, ${f(HEAD.y + EYE.y * SKULL)}, ${f(HEAD.z + EYE.z * SKULL)})`, wide = `vec3(${f(EYE.w * SKULL)}, ${f(EYE.h * SKULL)}, ${f(EYE.d * SKULL)})`;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux; uniform vec3 uFlop, uEyes; uniform vec2 uLift, uBrow; varying vec3 vAux, vRest, vEye;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vAux = aux; vRest = position; vEye = vec3(0.0);
        if (aux.x == 1.0) { float loose = smoothstep(4.35, 5.4, position.y) + smoothstep(-0.5, -1.1, position.z) * 0.8; transformed += uFlop * loose * 1.6; }
        if (aux.x == 11.0) { vec2 mid = vec2(aux.z * ${f(0.28 * SKULL)}, ${f(HEAD.y + 0.44 * SKULL)}), far = transformed.xy - mid; float a = -uBrow.x * aux.z, c = cos(a), n = sin(a); transformed.xy = mid + vec2(far.x * c - far.y * n, far.x * n + far.y * c) + vec2(aux.z * uEyes.z, uBrow.y); transformed.z += max(0.0, -uBrow.y) * 0.4; }
        if (aux.x > 12.5 && aux.x < 14.5) { vec3 mid = ${eye}; vEye = (position - mid) / ${wide} / (aux.x > 13.5 ? 1.0 : 1.075); transformed = mid + (position - mid) * vec3(uEyes.xy, 1.0); transformed.x += aux.z * uEyes.z; }
        if (aux.x == 2.0 && abs(position.x) < 0.56) transformed += uFlop * 0.6 * smoothstep(2.4, 1.95, position.y);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAux, vRest, vEye; uniform vec3 uTone[16], uRim, uSleeve, uIris, uFace3, uAccent; uniform vec4 uLid; uniform vec2 uGaze; uniform sampler2D uKit, uFace; uniform float uLook, uFlash, uShort, uSeed;
        float hash3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        float relief = 0.0;`)
      .replace('#include <color_fragment>', `int region = int(vAux.x + 0.5); vec3 tone = uTone[region]; float grain = max(length(dFdx(vRest)), length(dFdy(vRest))), near = smoothstep(0.05, 0.014, grain), side = vRest.x < 0.0 ? -1.0 : 1.0;
        if (region == 2) {
          float across = clamp(0.5 + vRest.x / 1.16, 0.01, 0.99), high = clamp((vRest.y - 1.95) / 1.5, 0.01, 0.99);
          tone = mix(texture2D(uKit, vec2((1.0 - across) * 0.5 + 0.5, high)).rgb, texture2D(uKit, vec2(across * 0.5, high)).rgb, smoothstep(-0.015, 0.015, vRest.z));
          float arm = smoothstep(0.03, 0.05, vAux.z) * step(0.36, abs(vRest.x)) * step(2.42, vRest.y), along = dot(vRest - vec3(side * ${f(J.side)}, ${f(J.top)}, 0.02), vec3(side * ${f(UPPER.x)}, ${f(UPPER.y)}, ${f(UPPER.z)}));
          tone = mix(tone, uSleeve, arm); float w = grain * 0.8 + 0.002;
          tone = mix(tone, uTone[3], arm * smoothstep(0.43 - w, 0.43 + w, along));
          tone = mix(tone, uTone[3], (1.0 - arm) * smoothstep(2.045 + w, 2.045 - w, vRest.y));
          tone *= mix(1.0, 0.4, max(arm * smoothstep(0.528, 0.55, along), smoothstep(1.985, 1.97, vRest.y)));
          vec3 p = vRest * vec3(2.2, 4.6, 2.2) + vec3(uSeed, vRest.x * side * 3.0, 0.0);
          float fold = sin(cloud(p) * 9.0) * 0.5 + 0.5; relief = fold * 0.02 * near * (0.35 + smoothstep(2.75, 2.1, vRest.y) + arm * 0.8);
        }
        if (region == 4) {
          float lean = vRest.y + abs(vRest.x) * 0.16, w = grain * 0.8 + 0.002;
          tone = mix(tone, uTone[5], smoothstep(1.555 + w, 1.555 - w, lean));
          tone = mix(tone, uTone[5], smoothstep(0.055 + w, 0.055 - w, abs(vRest.z + 0.01)) * step(0.3, abs(vRest.x)));
          tone *= mix(1.0, 0.38, smoothstep(1.482, 1.468, lean));
          float flute = sin(cloud(vec3(vRest.x * 4.0, vRest.y * 1.2 + uSeed, vRest.z * 4.0)) * 9.0) * 0.5 + 0.5; relief = flute * 0.022 * near;
        }
        if (region == 6) { float w = grain * 0.8 + 0.002; tone = mix(tone, uTone[3], smoothstep(0.93 - w, 0.93 + w, vRest.y)); tone = mix(tone, uTone[3], smoothstep(0.03 + w, 0.03 - w, abs(vRest.y - 0.815))); float turn = atan(vRest.x - side * ${f(J.out)}, vRest.z); relief = (sin(turn * 34.0) * 0.0022 + sin(vRest.y * 70.0 + turn * 2.0) * 0.012 * smoothstep(0.42, 0.24, vRest.y)) * near; }
        if (region == 7) { float w = grain + 0.003; tone = mix(tone, uAccent, smoothstep(w, -w, vRest.z + 0.13 - vRest.y * 0.12)); tone = mix(tone, uAccent, smoothstep(0.028 + w, 0.028 - w, abs(vRest.z - 0.13 - (0.24 - vRest.y) * 0.9)) * smoothstep(0.36, 0.33, vRest.y)); }
        if (region == 1) {
          vec3 d = vRest - vec3(0.0, ${f(HEAD.y + 0.1)}, ${f(HEAD.z - 0.1)}), pole = normalize(vec3(0.0, 0.9, -0.42)); vec3 flat3 = d - pole * dot(d, pole); float turn = atan(flat3.x, dot(flat3, vec3(0.0, 0.42, 0.9))), reach = length(flat3);
          if (uShort < 0.5) { float comb = cloud(vec3(turn * 9.0, reach * 1.5, uSeed)) * 0.65 + cloud(vec3(turn * 23.0, reach * 2.5, 3.0)) * 0.35; relief = comb * 0.075 * near * smoothstep(0.1, 0.5, reach); tone *= 0.72 + comb * 0.56; }
          else if (uShort < 1.5) { float knot = cloud(vRest * 13.0); relief = knot * 0.05 * near; tone *= 0.8 + knot * 0.4; }
          else { float fuzz = cloud(vRest * 42.0); relief = fuzz * 0.012 * near; tone *= 0.9 + fuzz * 0.2; }
          tone *= 0.82 + 0.36 * smoothstep(3.7, 5.3, vRest.y);
        }
        if (region == 0 && vAux.z > 0.5) {
          vec3 at = (vRest - vec3(0.0, ${f(HEAD.y)}, ${f(HEAD.z)})) / ${f(SKULL)};
          vec2 rose = vec2((abs(at.x) - 0.52) / 0.24, (at.y + 0.24) / 0.17);
          tone = mix(tone, tone * vec3(1.12, 0.62, 0.58), uFace3.x * exp(-dot(rose, rose)) * step(0.0, at.z));
          tone = mix(tone, tone * vec3(1.06, 0.76, 0.72), 0.55 * exp(-dot(at.xy - vec2(0.0, -0.15), at.xy - vec2(0.0, -0.15)) * 60.0) * step(0.8, at.z) + 0.5 * smoothstep(0.86, 0.98, abs(at.x)));
          tone = mix(tone, uTone[1], uFace3.z * 0.34 * smoothstep(-0.18, -0.4, at.y - abs(at.x) * 0.12) * smoothstep(-0.2, 0.2, at.z) * (0.75 + 0.5 * cloud(vRest * 50.0)));
          if (uFace3.y > 0.5 && at.z > 0.0) { vec2 q = vec2(abs(at.x), at.y); float dots = min(min(length(q - vec2(0.42, -0.2)), length(q - vec2(0.52, -0.26))), min(length(q - vec2(0.4, -0.3)), length(q - vec2(0.55, -0.16)))); tone = mix(tone, tone * vec3(0.72, 0.42, 0.3), 0.8 * smoothstep(0.026, 0.014, dots)); }
          vec2 m = vec2(at.x / ${f(MOUTH.w)} + 0.5, (at.y - ${f(MOUTH.y)}) / ${f(MOUTH.h)} + 0.5);
          if (at.z > 0.2 && m.x > 0.01 && m.x < 0.99 && m.y > 0.01 && m.y < 0.99) { float cell = floor(uLook + 0.5); vec4 paint = texture2D(uFace, vec2((mod(cell, 4.0) + m.x) / 4.0, 1.0 - (floor(cell / 4.0) + 1.0 - m.y) / 2.0)); tone = mix(tone, paint.rgb, paint.a); }
        }
        float shine = -1.0;
        if (region == 13 || region == 14) {
          float x = vEye.x * vAux.z, top = uLid.x - 0.22 * x * x + uLid.z * x, low = uLid.y + uLid.w * (1.0 - x * x) + 0.1 * x * x, w = 0.02 + grain * 3.0;
          if (region == 13) {
            if (vEye.y < top && vEye.y > low) discard;
            float lash = max(smoothstep(0.17 + w, 0.17 - w, vEye.y - top) * step(top, vEye.y) * step(low, top), smoothstep(0.1 + w, 0.1 - w, abs(vEye.y - low)) * step(top, low + 0.001));
            lash *= step(0.0, vEye.z); tone = mix(tone, uTone[15], lash); tone *= 1.0 - 0.12 * smoothstep(0.5, 0.2, abs(vEye.y - top - 0.36));
          } else {
            vec2 q = vEye.xy * vec2(${f(EYE.w)}, ${f(EYE.h)}) - vec2(-0.022 * vAux.z, -0.004) - clamp(uGaze, -1.0, 1.0) * vec2(0.075, 0.06); float r = length(q * vec2(1.0, 0.93)), e = grain * 0.9 + 0.003;
            tone = vec3(0.99, 0.985, 0.97) * (1.0 - 0.3 * smoothstep(0.42, 0.0, top - vEye.y)) * (1.0 - 0.12 * smoothstep(0.6, 1.0, length(vEye.xy)));
            vec3 iris = uIris * (0.75 + 1.1 * smoothstep(0.09, -0.12, q.y)) * mix(1.0, 0.45, smoothstep(0.105, 0.135, r));
            tone = mix(tone, iris * (1.0 - 0.35 * smoothstep(0.3, 0.0, top - vEye.y)), smoothstep(0.138 + e, 0.138 - e, r));
            tone = mix(tone, vec3(0.012, 0.008, 0.016), smoothstep(0.074 + e, 0.074 - e, r));
            shine = max(smoothstep(0.036 + e, 0.036 - e, length(q - vec2(0.045, 0.062))), 0.7 * smoothstep(0.018 + e, 0.018 - e, length(q - vec2(-0.05, -0.055))));
          }
        }
        diffuseColor.rgb = tone; float shut = mix(0.42, 1.0, smoothstep(0.0, 0.95, vAux.y)); if (region == 14) shut = 1.0;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 grad = sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2); normal = normalize(abs(det) * normal + clamp(grad * 1.0, -abs(det) * 0.9, abs(det) * 0.9)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = region == 1 ? 0.46 : region == 7 ? 0.3 : region == 14 ? 0.16 : region == 0 || region == 13 ? 0.5 : 0.82;')
      .replace('#include <aomap_fragment>', 'vec3 bleed = region == 0 || region == 13 ? pow(vec3(shut), vec3(0.6, 1.1, 1.2)) : vec3(shut); reflectedLight.indirectDiffuse *= bleed; reflectedLight.directDiffuse *= mix(vec3(1.0), bleed, 0.55); reflectedLight.indirectSpecular *= shut;')
      .replace('#include <opaque_fragment>', `float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        outgoingLight += uRim * (0.35 + diffuseColor.rgb) * pow(edge, 3.0) * smoothstep(-0.3, 0.7, normal.y) * shut * (region == 14 ? 0.0 : 1.0);
        if (region == 0 || region == 13) outgoingLight += diffuseColor.rgb * vec3(0.34, 0.12, 0.07) * pow(edge, 2.0) * 0.7;
        if (shine > 0.0) outgoingLight = mix(outgoingLight, vec3(1.0), shine);
        outgoingLight = mix(outgoingLight, vec3(1.0), uFlash);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'muneco';
  return material;
}
export const glove = (_, side) => kept(`glove${side}`, () => {
  const fingers = [[-0.235, 0.47, -0.13], [-0.08, 0.6, -0.04], [0.08, 0.61, 0.04], [0.235, 0.5, 0.13]].map(([x, y, lean]) => [V(x * 0.92, 0.16, 0), V(x + lean, y, -0.02), x, lean]), thumb = [V(side * 0.2, -0.1, 0), V(side * 0.42, 0.06, -0.02), V(side * 0.5, 0.24, -0.05)];
  const hand = melt(0.035, blob(V(0, -0.02, 0), V(0.345, 0.3, 0.17)), blob(V(side * 0.14, -0.14, -0.04), V(0.2, 0.17, 0.16)), ...fingers.map(([from, to]) => cone(from, to, 0.112, 0.1)), cone(thumb[0], thumb[1], 0.13, 0.115), cone(thumb[1], thumb[2], 0.115, 0.1));
  const pads = fingers.map(([from, to]) => { const mid = from.clone().lerp(to, 0.62); return blob(mid.setZ(0.062), V(0.074, 0.15, 0.068), new T.Matrix4().makeRotationZ(-Math.atan2(to.x - from.x, to.y - from.y))); });
  const plate = slice(slice(blob(V(0, -0.02, 0.075), V(0.285, 0.25, 0.135)), V(0, 0.12, 0), V(0, 1, 0), 0.06), V(0, -0.2, 0), V(0, -1, 0), 0.05), nail = blob(V(side * 0.44, 0.13, 0.055), V(0.07, 0.12, 0.066), new T.Matrix4().makeRotationZ(-side * 0.42));
  const strap = slice(slice(blob(V(0, -0.3, 0), V(0.285, 0.36, 0.225)), V(0, -0.24, 0), V(0, 1, 0), 0.04), V(0, -0.37, 0), V(0, -1, 0), 0.04), tab = blob(V(-side * 0.1, -0.305, 0.215), V(0.1, 0.052, 0.035)), cuff = slice(cone(V(0, -0.36, 0), V(0, -0.7, 0), 0.2, 0.275), V(0, -0.56, 0), V(0, -1, 0), 0.06);
  const parts = [[hand, '#ffffff', 0.036], ...pads.map((pad) => [pad, '#ff4a3d', 0.03]), [plate, '#ff4a3d', 0.034], [nail, '#ff4a3d', 0.03], [strap, '#2b2550', 0.034], [tab, '#ffd23f', 0.024], [cuff, '#ffffff', 0.036]].map(([shape, tint, step]) => {
    const out = carve(shape, step), tone = new T.Color(tint), tones = [];
    for (let n = 0; n < out.attributes.position.count; n++) tone.toArray(tones, n * 3);
    out.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
    return out;
  });
  return mergeGeometries(parts).rotateY(-Math.PI / 2);
}).clone();
export const kindOf = (style) => KIND[style] || 0;
export const skin = { ready: true };
