import * as T from 'three';
import { cone, blob, melt, slice, carve, mix } from '../mundos/sculpt.js';
import { HAIR as ROWS_OF_HAIR } from '../mundos/gente.js';

const HAIR = { ...ROWS_OF_HAIR, buzz: [[[0, 0.62, -0.1], [0, 0.6, -0.2], 0.4]],
  afro: [[[0, 0.72, -0.2], [0, 0.72, -0.25], 0.86], [[0.55, 0.62, 0.05], [0.58, 0.5, -0.2], 0.56], [[-0.55, 0.62, 0.05], [-0.58, 0.5, -0.2], 0.56], [[0, 0.25, -0.75], [0, 0, -0.75], 0.55]],
  mullet: [[[-0.45, 0.78, 0.4], [0.35, 1.02, 0.55], 0.4, 0.3], [[0.3, 0.85, 0.35], [0.8, 0.72, 0.5], 0.36, 0.16], [[0, 0.5, -0.6], [0, -0.55, -1.0], 0.62, 0.34], [[0.3, 0, -0.8], [0.42, -0.95, -1.08], 0.32, 0.06], [[-0.3, 0, -0.8], [-0.42, -0.95, -1.08], 0.32, 0.06], [[0, 0, -0.85], [0, -1.1, -1.15], 0.34, 0.06]],
  crest: [[[0, 0.75, 0.62], [0, 1.28, 0.86], 0.3, 0.1], [[0, 0.88, 0.3], [0, 1.6, 0.42], 0.32, 0.1], [[0, 0.9, -0.05], [0, 1.68, -0.08], 0.33, 0.1], [[0, 0.8, -0.42], [0, 1.5, -0.62], 0.33, 0.1], [[0, 0.5, -0.75], [0, 0.95, -1.15], 0.3, 0.08]],
  slick: [[[-0.4, 0.72, 0.55], [-0.3, 1.0, -0.4], 0.32, 0.36], [[0, 0.8, 0.62], [0, 1.08, -0.4], 0.34, 0.4], [[0.4, 0.72, 0.55], [0.3, 1.0, -0.4], 0.32, 0.36], [[0, 0.8, -0.5], [0, 0.0, -1.05], 0.5, 0.2]],
  bun: [[[-0.35, 0.72, 0.5], [0, 0.95, -0.5], 0.3, 0.34], [[0.35, 0.72, 0.5], [0, 0.95, -0.5], 0.3, 0.34], [[0, 1.12, -0.72], [0, 1.18, -0.78], 0.38]],
  long: [[[-0.3, 0.78, 0.55], [-0.98, 0.2, 0.45], 0.36, 0.2], [[0.2, 0.8, 0.55], [0.98, 0.2, 0.45], 0.38, 0.2], [[-0.92, 0.3, -0.05], [-1.0, -0.75, -0.2], 0.3, 0.12], [[0.92, 0.3, -0.05], [1.0, -0.75, -0.2], 0.3, 0.12], [[0, 0.4, -0.6], [0, -0.85, -0.95], 0.66, 0.3], [[0.45, 0.2, -0.65], [0.6, -0.9, -0.75], 0.45, 0.14], [[-0.45, 0.2, -0.65], [-0.6, -0.9, -0.75], 0.45, 0.14]],
  pony: [[[0.15, 0.95, 0.35], [-0.66, 0.62, 0.5], 0.36, 0.16], [[0.2, 0.95, 0.35], [0.74, 0.6, 0.46], 0.34, 0.14], [[0, 0.8, -0.4], [0, 1.1, -0.95], 0.42, 0.26], [[0, 1.12, -1.0], [0.1, 0.95, -1.6], 0.27, 0.42], [[0.1, 0.95, -1.6], [0.2, -0.15, -1.95], 0.42, 0.07]] };
const V = (x, y, z) => new T.Vector3(x, y, z), hold = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const J = { hip: 2.07, out: 0.21, thigh: 0.94, shin: 0.93, spine: 2.23, side: 0.45, top: 3.23, upper: 0.66, fore: 0.9, neck: 3.56 }, SKULL = 0.8, HEAD = V(0, J.neck + 0.6, 0.06);
export const BONES = [
  ['hips', null, 0, J.hip, 0], ['spine', 'hips', 0, J.spine - J.hip, 0], ['head', 'spine', 0, J.neck - J.spine, 0],
  ['armL', 'spine', J.side, J.top - J.spine, 0.02], ['foreL', 'armL', 0, -J.upper, 0], ['armR', 'spine', -J.side, J.top - J.spine, 0.02], ['foreR', 'armR', 0, -J.upper, 0],
  ['legL', 'hips', J.out, 0, 0], ['shinL', 'legL', 0, -J.thigh, 0], ['footL', 'shinL', 0, -J.shin, 0], ['legR', 'hips', -J.out, 0, 0], ['shinR', 'legR', 0, -J.thigh, 0], ['footR', 'shinR', 0, -J.shin, 0],
];
const id = Object.fromEntries(BONES.map(([name], i) => [name, i]));
export const REGION = { skin: 0, hair: 1, shirt: 2, trim: 3, shorts: 4, hem: 5, socks: 6, boots: 7, sole: 8, laces: 9, glove: 10, eye: 11, band: 12, lash: 13, teeth: 14, gum: 15 };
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
  const trunk = melt(0.16, blob(V(0, 2.95, 0.02), V(0.52, 0.44, 0.37)), blob(V(0, 2.42, 0.02), V(0.43, 0.5, 0.345)), cone(V(-0.3, 3.18, 0), V(0.3, 3.18, 0), 0.2));
  const cloth = (x, y, z) => { const n = x > 0 ? 'L' : 'R', arm = soft(-0.02, 0.16, trunk(x, y, z)) * soft(0.36, 0.5, Math.abs(x)), hips = 1 - soft(1.95, 2.5, y); return [[id[`arm${n}`], arm], [id.spine, (1 - arm) * (1 - hips)], [id.hips, (1 - arm) * hips]]; };
  const sleeves = sides.map(([, s]) => { const w = flip(UPPER, s), o = shoulder(s); return slice(cone(on(o, w, 0.02), on(o, w, 0.72), 0.215, 0.255), on(o, w, 0.52), w, 0.012); });
  put(REGION.shirt, slice(melt(0.07, trunk, ...sleeves), V(0, 1.99, 0), V(0, -1, 0), 0.012), cloth, 0.05, 'cloth');
  sides.forEach(([n, s]) => { const w = flip(UPPER, s), o = shoulder(s); put(REGION.trim, slice(slice(cone(on(o, w, 0.3), on(o, w, 0.72), 0.25, 0.272), on(o, w, 0.55), w, 0.012), on(o, w, 0.445), w.clone().negate(), 0.012), cloth, 0.032); });
  put(REGION.trim, slice(slice(blob(V(0, 3.38, 0.0), V(0.29, 0.2, 0.27)), V(0, 3.45, 0), V(0, 1, 0), 0.03), V(0, 3.33, 0), V(0, -1, 0), 0.02), () => [[id.spine, 1]], 0.035);
  put(REGION.skin, cone(V(0, 3.2, 0), V(0, 3.72, 0.03), 0.2, 0.19), (x, y) => two('spine', 'head', soft(3.4, 3.65, y)));
  const legSplit = (x, y) => { const left = soft(-0.07, 0.07, x), down = soft(2.12, 1.72, y); return [[id.hips, 1 - down], [id.legL, down * left], [id.legR, down * (1 - left)]]; };
  put(REGION.shorts, melt(0.05, blob(V(0, 2.03, 0), V(0.42, 0.27, 0.33)), ...sides.map(([, s]) => slice(cone(V(s * 0.21, 2.02, 0), V(s * 0.275, 1.36, 0.01), 0.235, 0.262), V(0, 1.45, 0), V(0, -1, 0), 0.012))), legSplit);
  put(REGION.hem, melt(0.001, ...sides.map(([, s]) => slice(slice(cone(V(s * 0.242, 1.7, 0), V(s * 0.275, 1.36, 0.01), 0.262, 0.28), V(0, 1.435, 0), V(0, -1, 0), 0.012), V(0, 1.53, 0), V(0, 1, 0), 0.012))), legSplit, 0.034);
  sides.forEach(([n, s]) => {
    const w = flip(UPPER, s), f = flip(FORE, s), e = elbow(s), o = shoulder(s), bent = w.clone().add(f).normalize(), fold = (x, y, z) => two(`arm${n}`, `fore${n}`, soft(-0.13, 0.13, (x - e.x) * bent.x + (y - e.y) * bent.y + (z - e.z) * bent.z));
    put(REGION.skin, melt(0.05, cone(on(o, w, 0.36), e, 0.165, 0.15), cone(e, on(e, f, 0.3), 0.15, 0.175), cone(on(e, f, 0.3), on(e, f, 0.76), 0.175, 0.13)), fold, 0.04);
    const palm = on(e, f, 0.88), out = V(0, 0, 1).addScaledVector(f, -f.z).normalize(), across = f.clone().cross(out).normalize().multiplyScalar(-s), big = keeper ? 1.6 : 1.32, turn = new T.Matrix4().makeBasis(across, f, out), mitt = [blob(palm, V(0.1, 0.15, 0.14).multiplyScalar(big), turn)];
    [-0.095, -0.032, 0.032, 0.095].forEach((off, i) => { const root = on(on(palm, out, off * big), f, 0.06 * big), tip = on(on(on(root, f, (i % 3 ? 0.16 : 0.13) * big), across, -0.055 * big), out, off * 0.25); mitt.push(cone(root, tip, 0.048 * big, 0.042 * big)); });
    mitt.push(cone(on(on(palm, out, 0.08 * big), f, -0.05), on(on(on(palm, out, 0.2 * big), f, 0.07 * big), across, -0.05 * big), 0.05 * big, 0.044 * big));
    put(keeper ? REGION.glove : REGION.skin, melt(0.035, ...mitt), () => [[id[`fore${n}`], 1]], keeper ? 0.032 : 0.027);
    if (keeper || look.band) put(REGION.trim, cone(on(e, f, 0.64), on(e, f, 0.72), keeper ? 0.175 : 0.158), () => [[id[`fore${n}`], 1]], 0.035);
    const x0 = s * J.out, knee = (x, y) => two(`leg${n}`, `shin${n}`, soft(1.29, 0.97, y)), ankle = (x, y) => two(`shin${n}`, `foot${n}`, soft(0.3, 0.12, y));
    put(REGION.skin, melt(0.05, cone(V(x0, 1.62, 0), V(x0, 1.2, 0.01), 0.2, 0.165), cone(V(x0, 1.16, 0.015), V(x0, 0.86, 0), 0.165, 0.15)), knee, 0.042);
    put(REGION.socks, melt(0.05, cone(V(x0, 0.86, 0), V(x0, 0.68, -0.03), 0.195, 0.21), cone(V(x0, 0.68, -0.03), V(x0, 0.2, 0), 0.21, 0.16)), ankle, 0.04);
    put(REGION.trim, slice(slice(cone(V(x0, 1.05, 0), V(x0, 0.82, -0.01), 0.222), V(0, 1.0, 0), V(0, 1, 0), 0.02), V(0, 0.87, 0), V(0, -1, 0), 0.02), () => [[id[`shin${n}`], 1]], 0.036);
    const boot = (grow, low, high) => slice(slice(melt(0.08, cone(V(x0, 0.17, -0.09), V(x0, 0.28, -0.03), 0.2 + grow, 0.185 + grow), cone(V(x0 + s * 0.01, 0.12, 0), V(x0 + s * 0.04, 0.11, 0.42), 0.2 + grow, 0.19 + grow)), V(0, low, 0), V(0, -1, 0), 0.02), V(0, high, 0), V(0, 1, 0), 0.012);
    put(REGION.boots, boot(0, 0.03, 0.36), () => [[id[`foot${n}`], 1]], 0.036);
    put(REGION.sole, boot(0.02, -0.01, 0.085), () => [[id[`foot${n}`], 1]], 0.034);
    [0.17, 0.26, 0.35].forEach((z, i) => put(REGION.laces, cone(V(x0 + s * 0.03 - 0.075, 0.318 - i * 0.012, z), V(x0 + s * 0.03 + 0.075, 0.318 - i * 0.012, z), 0.021), () => [[id[`foot${n}`], 1]], 0.022));
  });
  list.trunk = trunk;
  return list;
}
function skullOf(look) {
  const list = [], put = (region, shape, weigh, step = 0.045, extra) => list.push({ region, shape, weigh, step: step * (step < 0.034 ? 1.2 : 1.42), extra });
  const top = () => [[id.head, 1]], at = (f) => { const one = (x, y, z) => f((x - HEAD.x) / SKULL, (y - HEAD.y) / SKULL, (z - HEAD.z) / SKULL) * SKULL; one.box = f.box.map((v, i) => v * SKULL + HEAD.getComponent(i % 3)); return one; };
  const { jaw = 0.7, chin = 0.56, nose = [0.13, 0.11, 0.13], thick = 0.085, long = 0.24 } = look.shape || {};
  const skull = melt(0.3, blob(V(0, 0.12, -0.05), V(0.93, 0.9, 0.93)), blob(V(0, -0.36, 0.1), V(jaw + 0.06, chin - 0.04, 0.76)), cone(V(-jaw * 0.42, -0.62, 0.3), V(jaw * 0.42, -0.62, 0.3), 0.27)), brows = [-1, 1].map((s) => cone(V(s * 0.17, 0.4, 0.85), V(s * (0.21 + long), 0.43, 0.76), thick * 1.1, thick * 0.68));
  put(REGION.skin, at(melt(0.09, skull, ...[-1, 1].map((s) => blob(V(s * 0.93, -0.1, -0.08), V(0.13, 0.24, 0.18))), blob(V(0, -0.14, 0.93), V(...nose)))), top, 0.04, 'face');
  brows.forEach((one, k) => put(REGION.eye, at(one), top, 0.026, k ? 'right' : 'left'));
  const cap = slice(slice(blob(V(0, 0.2, -0.14), V(1.02, 0.94, 0.98)), V(0, look.band ? 0.66 : 0.52, 0.45), V(0, -0.62, 0.62).normalize(), 0.1), V(0, -0.42, 0), V(0, -1, 0), 0.1);
  put(REGION.hair, at(melt(look.style == 'spikes' ? 0.08 : 0.12, cap, ...HAIR[look.style].map(([a, b, r1, r2]) => { const up = (p) => (p[2] > 0.3 ? V(p[0], p[1] + (look.band ? 0 : look.style == 'spikes' && p[1] < 0.5 ? 0.3 : 0.08), p[2]) : V(...p)); return cone(up(a), up(b), r1, r2); }))), top, 0.042);
  if (look.band) put(REGION.band, at(slice(slice(blob(V(0, 0.16, -0.08), V(1.06, 1.0, 1.07)), V(0, 0.74, 0), V(0, 1, -0.1).normalize(), 0.03), V(0, 0.52, 0), V(0, -1, 0.1).normalize(), 0.03)), top, 0.036);
  return list;
}

const stock = new Map(), LODS = [1, 2.1];
const kept = (key, make) => { if (!stock.has(key)) stock.set(key, make()); return stock.get(key); };
const carved = (list, around, coarse) => {
  const whole = melt(0.001, ...around), out = { position: [], normal: [], aux: [], bone: [], weight: [], index: [] };
  list.forEach(({ region, shape, weigh, step, extra }) => {
    if (coarse > 1 && region == REGION.laces) return;
    const mesh = carve(shape, region == REGION.eye && coarse > 1 ? step * 1.5 : step * coarse), p = mesh.attributes.position, n = mesh.attributes.normal, start = out.position.length / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i);
      out.position.push(x, y, z); out.normal.push(a, b, c);
      const shade = [0.1, 0.22].reduce((sum, far) => sum + hold(whole(x + a * far, y + b * far, z + c * far) / far, 0, 1), 0) / 2;
      out.aux.push(region, shade, extra == 'face' || extra == 'right' ? 1 : extra == 'left' ? -1 : extra == 'cloth' ? list.trunk(x, y, z) : 0);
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
const headKey = (look) => ['head', look.style, look.band, JSON.stringify(look.shape || 0)].join();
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

const CELL = 384, ROWS = 2, COLS = 4, sheets = new Map();
export const LOOKS = ['calm', 'grit', 'shout', 'joy', 'smile', 'sad', 'blink', 'awe'];
const BROWS = { calm: [0.02, 0], grit: [-0.5, -0.085], shout: [-0.3, 0.01], joy: [0.2, 0.09], smile: [-0.1, 0.03], sad: [0.42, 0.02], blink: [0, -0.02], awe: [0.22, 0.13] };
export const browsOf = (name) => BROWS[name];
export function faceSheet(shape = {}) {
  const key = JSON.stringify(shape);
  if (sheets.has(key)) return sheets.get(key);
  const { iris = '#7a4a22', wide = 47, tall = 56, lid = 0.1, tilt = 0, gap = 62, lash = 0, freckles = 0, mouth = 1, skew = 1, blush = '#ff5a4a2e', line = '#2a1626', beard = 0, mane = '#3a2018' } = shape;
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.width = CELL * COLS; canvas.height = CELL * ROWS;
  const path = (draw) => { c.beginPath(); draw(); }, white = '#fffdf7', dark = '#5c1524', Y = 250;
  LOOKS.forEach((mood, i) => {
    c.save(); c.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL); c.scale(CELL / 512, CELL / 512); c.beginPath(); c.rect(0, 0, 512, 512); c.clip(); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = blush; [128, 384].forEach((x) => { path(() => c.ellipse(x, 322, 36, 22, 0, 0, 7)); c.fill(); });
    if (beard == 2) { c.fillStyle = mane; path(() => { c.moveTo(60, 270); c.quadraticCurveTo(120, 350, 170, 352); c.quadraticCurveTo(256, 318, 342, 352); c.quadraticCurveTo(392, 350, 452, 270); c.lineTo(470, 512); c.lineTo(42, 512); c.closePath(); }); c.fill(); c.fillStyle = shape.lidTone || '#c77f50'; path(() => c.ellipse(258, 398, 62, 40, 0, 0, 7)); c.fill(); }
    if (beard == 3) { c.fillStyle = mane; path(() => c.ellipse(256, 458, 38, 34, 0, 0, 7)); c.fill(); }
    if (beard == 1) { c.fillStyle = mane; path(() => { c.moveTo(256, 350); c.quadraticCurveTo(330, 334, 352, 384); c.quadraticCurveTo(300, 372, 256, 374); c.quadraticCurveTo(212, 372, 160, 384); c.quadraticCurveTo(182, 334, 256, 350); }); c.fill(); }
    if (freckles) { c.fillStyle = '#b4582c9a'; [-1, 1].forEach((s) => [[104, 304], [126, 314], [112, 326]].forEach(([x, y]) => { path(() => c.arc(256 + s * x, y, 5.5, 0, 7)); c.fill(); })); }
    const shut = { calm: lid, grit: lid + 0.2, shout: lid * 0.4, joy: 0, smile: lid + 0.05, sad: lid + 0.16, blink: 0, awe: -0.08 }[mood], slant = { grit: 0.32, shout: 0.12, sad: -0.3, smile: 0.08 }[mood] || 0;
    [-1, 1].forEach((s) => {
      c.save(); c.translate(256 + s * gap * 1.13, Y); c.scale(s * 1.2, 1.2); c.rotate(-tilt);
      if (mood == 'blink' || mood == 'joy') { const up = mood == 'joy'; c.strokeStyle = line; c.lineWidth = 17; path(() => { c.moveTo(-wide * 0.8, up ? 20 : 4); c.quadraticCurveTo(0, up ? -46 : 36, wide * 0.85, up ? 16 : 0); }); c.stroke(); if (lash) { c.lineWidth = 11; path(() => { c.moveTo(wide * 0.8, up ? 12 : 2); c.lineTo(wide * 1.2, up ? -2 : -10); }); c.stroke(); } c.restore(); return; }
      const h = mood == 'awe' ? tall * 1.1 : tall, top = -h + h * 2 * Math.max(shut, 0), edge = (x) => top - x * slant * 0.9, oval = () => c.ellipse(0, 0, wide, h, 0, 0, 7);
      c.save(); path(oval); c.lineWidth = 9; c.strokeStyle = line; c.stroke(); c.clip();
      c.fillStyle = white; c.fillRect(-90, -90, 180, 180);
      const small = mood == 'awe' ? 0.68 : 1, px = -9, py = 5;
      c.fillStyle = iris; path(() => c.ellipse(px, py, 30 * small, 37 * small, 0, 0, 7)); c.fill();
      c.fillStyle = '#160d1c'; path(() => c.ellipse(px, py - 1, 21 * small, 27 * small, 0, 0, 7)); c.fill();
      c.fillStyle = '#ffffff'; path(() => c.ellipse(px + s * 9, py - 15 * small, 10 * small, 12 * small, 0, 0, 7)); c.fill();
      c.fillStyle = '#2b155522'; path(() => { c.moveTo(-90, edge(-90)); c.lineTo(90, edge(90)); c.lineTo(90, edge(90) + 20); c.lineTo(-90, edge(-90) + 20); }); c.fill();
      c.fillStyle = shape.lidTone || '#c77f50'; path(() => { c.moveTo(-90, -120); c.lineTo(90, -120); c.lineTo(90, edge(90)); c.lineTo(-90, edge(-90)); }); c.fill();
      c.lineWidth = 14; c.strokeStyle = line; path(() => { c.moveTo(-90, edge(-90)); c.lineTo(90, edge(90)); }); c.stroke();
      c.restore();
      c.strokeStyle = line; c.lineWidth = 15; path(() => c.ellipse(0, 0, wide, h, 0, Math.PI * 1.08, Math.PI * 1.96)); c.stroke();
      if (lash) { c.lineWidth = 11; [[0.94, -0.3, 22, -18], [0.76, -0.64, 18, -22]].forEach(([x, y, a, b]) => { path(() => { c.moveTo(x * wide, y * h); c.lineTo(x * wide + a, y * h + b); }); c.stroke(); }); }
      c.restore();
    });
    c.translate(256, 384); c.scale(mouth * skew, mouth); c.strokeStyle = line; c.lineWidth = 10 / mouth;
    const grin = (draw, deep, teeth, tongue) => { path(draw); c.fillStyle = dark; c.fill(); c.save(); path(draw); c.clip(); if (tongue) { c.fillStyle = '#ff6f7d'; path(() => c.ellipse(4, deep, 38, deep * 0.45, 0, 0, 7)); c.fill(); } c.fillStyle = white; c.fillRect(-90, -30, 180, teeth); c.restore(); path(draw); c.stroke(); };
    if (mood == 'calm') { path(() => { c.moveTo(-34, 12); c.quadraticCurveTo(14, 24, 46, -4); }); c.stroke(); path(() => { c.moveTo(40, -10); c.quadraticCurveTo(52, -6, 52, 4); }); c.stroke(); }
    if (mood == 'blink' || mood == 'smile') grin(() => { c.moveTo(-40, 8); c.quadraticCurveTo(10, 14, 62, -16); c.quadraticCurveTo(58, 36, 14, 38); c.quadraticCurveTo(-22, 36, -40, 8); }, 40, 90, false);
    if (mood == 'sad') { path(() => { c.moveTo(-40, 24); c.quadraticCurveTo(0, -16, 40, 24); }); c.stroke(); path(() => { c.moveTo(-14, 34); c.quadraticCurveTo(0, 28, 14, 34); }); c.lineWidth = 7; c.stroke(); }
    if (mood == 'grit') { grin(() => { c.moveTo(-58, 4); c.quadraticCurveTo(0, -16, 58, 0); c.quadraticCurveTo(66, 34, 44, 38); c.quadraticCurveTo(0, 28, -44, 40); c.quadraticCurveTo(-66, 34, -58, 4); }, 40, 100, false); c.lineWidth = 5; [-34, -11, 12, 35].forEach((x) => { path(() => { c.moveTo(x, -4); c.lineTo(x * 0.95, 32); }); c.stroke(); }); path(() => { c.moveTo(-54, 17); c.quadraticCurveTo(0, 8, 54, 16); }); c.stroke(); }
    if (mood == 'joy') grin(() => { c.moveTo(-72, -16); c.quadraticCurveTo(0, 0, 72, -18); c.quadraticCurveTo(62, 66, 0, 68); c.quadraticCurveTo(-60, 66, -72, -16); }, 70, 44, true);
    if (mood == 'shout') grin(() => { c.moveTo(-50, -10); c.quadraticCurveTo(0, -30, 54, -12); c.quadraticCurveTo(64, 60, 4, 64); c.quadraticCurveTo(-58, 62, -50, -10); }, 66, 34, true);
    if (mood == 'awe') { path(() => c.ellipse(0, 18, 22, 28, 0, 0, 7)); c.fillStyle = dark; c.fill(); c.stroke(); }
    c.restore();
  });
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  sheets.set(key, map);
  return map;
}

export const RIM = { value: new T.Color('#bfe0ff').multiplyScalar(0.55) };
export function figureMaterial(shared) {
  const material = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }), make = (value) => ({ value });
  const tones = shared || { uTone: make(Array.from({ length: 16 }, () => new T.Color())), uFace: make(null), uLook: make(0), uShirt: make(null), uKit: make(null), uSleeve: make(new T.Color()), uMood: make(MOODS.map(() => 0)), uWarm: make(new T.Color()), uIris: make(new T.Color()), uShort: make(0), uStubble: make(0), uSoil: make(new T.Color()), uGrime: make(0), uSweat: make(0), uSway: make(0), uLift: make(new T.Vector2()), uFlop: make(new T.Vector3()), uGaze: make(new T.Vector2()), uSeed: make(0), uBrow: make(new T.Vector2()), uFlash: make(0) };
  material.tones = tones;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tones, { uRim: RIM });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux; uniform vec3 uFlop; uniform vec2 uLift, uBrow; varying vec3 vAux, vRest;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vAux = aux; vRest = position;
        if (aux.x == 1.0) { float loose = smoothstep(4.35, 5.4, position.y) + smoothstep(-0.5, -1.1, position.z) * 0.8; transformed += uFlop * loose * 1.6; }
        if (aux.x == 11.0) { vec2 mid = vec2(aux.z * ${(0.3 * SKULL).toFixed(3)}, ${(HEAD.y + 0.41 * SKULL).toFixed(3)}), far = transformed.xy - mid; float a = -uBrow.x * aux.z, c = cos(a), n = sin(a); transformed.xy = mid + vec2(far.x * c - far.y * n, far.x * n + far.y * c) + vec2(0.0, uBrow.y); transformed.z += 0.02; }
        if (aux.x == 2.0 && abs(position.x) < 0.52) transformed += uFlop * 0.6 * smoothstep(2.4, 1.95, position.y);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAux, vRest; uniform vec3 uTone[16], uRim, uSleeve; uniform sampler2D uKit, uFace; uniform float uLook, uFlash;')
      .replace('#include <color_fragment>', `int region = int(vAux.x + 0.5); vec3 tone = uTone[region];
        if (region == 2) {
          float across = clamp(0.5 + vRest.x / 1.1, 0.01, 0.99), high = clamp((vRest.y - 1.95) / 1.5, 0.01, 0.99);
          tone = mix(texture2D(uKit, vec2((1.0 - across) * 0.5 + 0.5, high)).rgb, texture2D(uKit, vec2(across * 0.5, high)).rgb, smoothstep(-0.015, 0.015, vRest.z));
          tone = mix(tone, uSleeve, smoothstep(0.005, 0.02, vAux.z) * step(0.36, abs(vRest.x)));
        }
        if (region == 0 && vAux.z > 0.5 && vRest.z > ${(HEAD.z + 0.12).toFixed(3)}) {
          vec2 at = vec2((vRest.x - ${HEAD.x.toFixed(3)}) / ${(SKULL * 2.0).toFixed(4)} + 0.5, (vRest.y - ${HEAD.y.toFixed(3)}) / ${(SKULL * 2.0).toFixed(4)} + 0.5);
          if (at.x > 0.02 && at.x < 0.98 && at.y > 0.02 && at.y < 0.98) { float cell = floor(uLook + 0.5); vec4 paint = texture2D(uFace, vec2((mod(cell, 4.0) + at.x) / 4.0, 1.0 - (floor(cell / 4.0) + 1.0 - at.y) / 2.0)); tone = mix(tone, paint.rgb, paint.a); }
        }
        diffuseColor.rgb = tone; float shut = mix(0.42, 1.0, smoothstep(0.0, 0.95, vAux.y));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = region == 1 ? 0.5 : region == 7 ? 0.34 : region == 0 ? 0.56 : 0.78;')
      .replace('#include <aomap_fragment>', 'vec3 bleed = region == 0 ? pow(vec3(shut), vec3(0.7, 1.05, 1.1)) : vec3(shut); reflectedLight.indirectDiffuse *= bleed; reflectedLight.directDiffuse *= mix(vec3(1.0), bleed, 0.55); reflectedLight.indirectSpecular *= shut;')
      .replace('#include <opaque_fragment>', `float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        outgoingLight += uRim * (0.35 + diffuseColor.rgb) * pow(edge, 3.0) * smoothstep(-0.3, 0.7, normal.y) * shut;
        if (region == 0) outgoingLight += diffuseColor.rgb * vec3(0.3, 0.12, 0.08) * pow(edge, 2.0) * 0.6;
        outgoingLight = mix(outgoingLight, vec3(1.0), uFlash);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'muneco';
  return material;
}
export const glove = (_, side) => kept(`glove${side}`, () => {
  const mitt = [blob(V(0, 0, 0), V(0.34, 0.32, 0.2)), cone(V(0, -0.24, 0), V(0, -0.46, 0), 0.2, 0.23)];
  [-0.24, -0.08, 0.08, 0.24].forEach((x, i) => mitt.push(cone(V(x, 0.2, 0), V(x * 1.25, i % 3 ? 0.56 : 0.48, 0.03), 0.115, 0.11)));
  mitt.push(cone(V(side * 0.24, -0.08, 0), V(side * 0.5, 0.14, 0.05), 0.13, 0.115));
  const out = carve(melt(0.045, ...mitt), 0.04), { position } = out.attributes, cuff = new T.Color('#ff4b4b'), white = new T.Color('#ffffff'), tones = [];
  for (let n = 0; n < position.count; n++) (position.getY(n) < -0.27 ? cuff : white).toArray(tones, n * 3);
  out.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  return out.rotateY(-Math.PI / 2);
}).clone();
export const skin = { ready: true };
