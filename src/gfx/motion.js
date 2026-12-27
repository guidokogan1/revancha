import { Euler, Matrix4, Vector3 } from 'three';
import { clamp, lerp, calm } from './core.js';
import { saving, solveArm } from './keeper.js';

const aim = new Matrix4(), part = new Matrix4(), angles = new Euler();

export const LEG = { hip: 2.07, out: 0.21, thigh: 0.87, shin: 1, ankle: 0.2, toe: 0.34 };
export const CHANNELS = ['rootY', 'rootP', 'rootR', 'hipX', 'hipY', 'hipZ',
  ...['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'].flatMap((name) => [`${name}x`, `${name}y`, `${name}z`])];
const TAU = Math.PI * 2;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (v) => v - Math.floor(v);
const blank = () => Object.fromEntries(CHANNELS.map((key) => [key, 0]));

export function curve(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t > keys[i][0]) continue;
    const [t0, a] = keys[i - 1], [t1, b] = keys[i], span = t1 - t0, f = (t - t0) / span;
    const before = keys[i - 2], after = keys[i + 1];
    const slope = (p, q, r) => (!p || !r || (q[1] - p[1]) * (r[1] - q[1]) <= 0 ? 0 : (r[1] - p[1]) / (r[0] - p[0]));
    const m0 = slope(before, keys[i - 1], keys[i]) * span, m1 = slope(keys[i - 1], keys[i], after) * span;
    const f2 = f * f, f3 = f2 * f;
    return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * b + (f3 - f2) * m1;
  }
  return keys[keys.length - 1][1];
}

function track(frames) {
  const keys = {};
  frames.forEach(([t, pose]) => Object.entries(pose).forEach(([name, value]) => (keys[name] = keys[name] || []).push([t, value])));
  return (t, out, scale = 1) => { Object.entries(keys).forEach(([name, list]) => { out[name] = curve(list, t) * scale; }); };
}

export function solveLeg(out, side, target, pitch, bend = 0) {
  const s = side > 0 ? 'L' : 'R', { hip, out: apart, thigh, shin } = LEG;
  let x = target[0] - out.hipX, y = target[1] - (hip + out.hipY), z = target[2] - out.hipZ;
  const turn = (a, b, angle) => { const c = Math.cos(angle), n = Math.sin(angle); return [a * c + b * n, b * c - a * n]; };
  [y, z] = turn(y, z, out.hipsx);
  [z, x] = turn(z, x, out.hipsy);
  [x, y] = turn(x, y, out.hipsz);
  x -= side * apart;
  const full = thigh + shin, reach = clamp(Math.hypot(x, y, z), 0.6, full * 0.992), length = Math.max(Math.hypot(x, y, z), 0.95);
  const sway = Math.asin(clamp(x / length, -0.95, 0.95)), swing = Math.atan2(-z, -y);
  const fold = Math.acos(clamp((thigh * thigh + reach * reach - shin * shin) / (2 * thigh * reach), -1, 1));
  const knee = Math.PI - Math.acos(clamp((thigh * thigh + shin * shin - reach * reach) / (2 * thigh * shin), -1, 1));
  aim.makeRotationX(swing).multiply(part.makeRotationZ(sway)).multiply(part.makeRotationY(side * bend)).multiply(part.makeRotationX(-fold));
  angles.setFromRotationMatrix(aim, 'XYZ');
  out[`leg${s}x`] = angles.x;
  out[`leg${s}y`] = angles.y;
  out[`leg${s}z`] = angles.z;
  out[`shin${s}x`] = knee;
  out[`foot${s}x`] = clamp(pitch - (out.hipsx + swing - fold + knee), -0.75, 1.15);
  out[`foot${s}y`] = -out.hipsy * 0.8;
  out[`foot${s}z`] = -sway * 0.7;
}

const knots = (list) => (speed) => curve(list, speed);
export const GAIT = {
  duty: knots([[0, 0.64], [2, 0.6], [3.4, 0.5], [5.5, 0.42], [9, 0.34], [13, 0.27], [20, 0.22]]),
  stride: knots([[0, 1.2], [2, 2.05], [3.4, 2.55], [5.5, 3.4], [9, 4.75], [13, 6.1], [20, 8]]),
  lift: knots([[0, 0.08], [2, 0.12], [3.4, 0.24], [5.5, 0.4], [9, 0.58], [13, 0.68], [20, 0.72]]),
  run: knots([[1.6, 0], [3.8, 0.78], [6, 1]]),
  lean: knots([[0, 0.02], [2, 0.05], [5.5, 0.1], [9, 0.21], [13, 0.34], [20, 0.4]]),
  arm: knots([[0, 0.16], [2, 0.38], [3.4, 0.36], [5.5, 0.46], [9, 0.82], [13, 1.12], [20, 1.2]]),
  elbow: knots([[0, 0.22], [2, 0.36], [3.6, 1.2], [5.5, 1.42], [9, 1.5], [13, 1.62]]),
  twist: knots([[0, 0.04], [2, 0.16], [5.5, 0.24], [9, 0.38], [13, 0.46]]),
  drop: knots([[0, -0.045], [2, -0.07], [5.5, -0.13], [9, -0.17], [13, -0.2], [20, -0.22]]),
  bob: knots([[0, 0], [2, -0.03], [3.4, 0.05], [5.5, 0.085], [9, 0.1], [13, 0.08]]),
};
export const strideOf = GAIT.stride;

const HEEL = 0.1;
const roll = (pitch) => {
  const c = Math.cos(pitch), s = Math.sin(pitch), arm = pitch > 0 ? LEG.toe : -HEEL;
  return [(1 - c) * arm + s * LEG.ankle, c * LEG.ankle + s * arm];
};

function step(u, gait, side) {
  const { duty, cycle, lift, dir, run, dash } = gait, half = (duty * cycle) / 2, centre = -half * 0.14 * run, off = lerp(0.66, 0.98, run), on = lerp(-0.34, lerp(-0.14, 0.12, dash), run);
  let along, height, pitch;
  if (u < duty) {
    const t = u / duty;
    along = half - 2 * half * t;
    pitch = curve([[0, on], [lerp(0.18, 0.12, run), 0], [lerp(0.58, 0.44, run), 0], [1, off]], t);
    const [shift, rise] = roll(pitch);
    along += shift;
    height = rise;
  } else {
    const t = (u - duty) / (1 - duty), t2 = t * t, t3 = t2 * t, pull = -cycle * (1 - duty) * 0.42;
    const [push, start] = roll(off), [reach, end] = roll(on), from = -half + push, to = half + reach;
    along = (2 * t3 - 3 * t2 + 1) * from + (t3 - 2 * t2 + t) * pull + (3 * t2 - 2 * t3) * to + (t3 - t2) * pull;
    height = lerp(start, end, smooth(0, 1, t)) + lift * Math.sin(Math.PI * t ** lerp(0.76, 0.92, dash)) ** 1.25;
    pitch = curve([[0, off], [0.22, lerp(0.75, 1.5, run)], [0.55, lerp(0.05, 0.5, run)], [0.85, lerp(-0.32, -0.16, run)], [1, on]], t);
  }
  along += centre;
  const width = lerp(0.2, 0.12, run);
  return { at: [side * width + dir[0] * along, height, dir[1] * along], pitch: pitch * dir[1] };
}

function locomotion(out, state, idle) {
  const { speed, cycle: turn, local, keeper } = state, at = Object.fromEntries(Object.entries(GAIT).map(([name, read]) => [name, read(speed)]));
  const moving = smooth(0.3, 1.4, speed), { run, duty } = at, dash = smooth(8.5, 13, speed), jog = run * (1 - smooth(4.5, 8, speed));
  const gait = { duty, cycle: at.stride, lift: at.lift, dir: local, run, dash };
  const left = wrap(turn), right = wrap(turn + 0.5), mid = Math.cos(2 * TAU * (left - duty / 2));
  const beat = Math.cos(TAU * (left - 0.93)), forward = Math.max(local[1], 0), back = Math.max(-local[1], 0), crab = Math.abs(local[0]);
  const go = blank();
  go.hipY = at.drop - mid * at.bob - crab * 0.1 - back * 0.08 * run;
  go.hipsx = run * lerp(0.03, 0.12, dash) * local[1];
  go.hipsy = -beat * at.twist * 0.55 * forward;
  go.hipsz = Math.sin(TAU * (left - duty / 2)) * lerp(0.06, 0.045, run);
  go.spinex = at.lean * (0.3 + 0.7 * forward) + mid * 0.03 * run;
  go.spiney = beat * at.twist * forward;
  go.spinez = -go.hipsz * 1.25;
  go.headx = -(go.hipsx + go.spinex) * 0.82;
  go.heady = -(go.hipsy + go.spiney) * 0.92;
  const amp = at.arm * (0.4 + 0.6 * forward);
  [['L', 1, beat], ['R', -1, -beat]].forEach(([s, side, pull]) => {
    go[`arm${s}x`] = pull * amp + lerp(0.02, 0.12, run) - jog * 0.06;
    go[`arm${s}y`] = side * Math.max(-pull, 0) * 0.34 * run;
    go[`arm${s}z`] = side * (lerp(0.12, 0.2, run) + jog * 0.08) + side * crab * 0.35;
    go[`fore${s}x`] = -at.elbow - Math.max(-pull, 0) * lerp(0.12, 0.44, run) + Math.max(pull, 0) * lerp(0.06, 0.34, dash) * run;
    go[`fore${s}z`] = -side * (0.16 + jog * 0.16) * run;
  });
  if (keeper && state.mood != 'sad') { ['armL', 'armR', 'foreL', 'foreR'].forEach((name) => ['x', 'y', 'z'].forEach((axis) => { go[name + axis] = lerp(go[name + axis], idle[name + axis], 0.75 * (1 - dash)); })); }
  CHANNELS.forEach((key) => { out[key] = lerp(idle[key], go[key], moving); });
  const push = clamp(state.push || 0, -1, 1), bank = clamp(state.bank || 0, -1, 1);
  out.hipZ += push * 0.12;
  out.hipsx += push * 0.12;
  out.spinex += Math.min(push, 0) * 0.16;
  out.hipY += Math.min(push, 0) * 0.07 - Math.abs(bank) * 0.05;
  out.hipX += bank * 0.16;
  out.spinez -= bank * 0.24;
  out.headz = bank * 0.16;
  [[1, left], [-1, right]].forEach(([side, u]) => {
    const { at: foot, pitch } = step(u, gait, side), rest = side > 0 ? idle.feet[0] : idle.feet[1];
    solveLeg(out, side, foot.map((v, i) => lerp(rest[i], v, moving)), lerp(rest[3] || 0, pitch, moving), lerp(rest[4] ?? 0.16, 0.03, moving));
  });
}

function standing(state) {
  const { now, seed, keeper, alert = 0, mood } = state, out = blank();
  const breath = calm ? 0 : Math.sin(now * 1.9 + seed), shift = calm ? 0.4 : Math.sin(now * 0.55 + seed * 1.7);
  if (keeper && mood != 'sad') {
    const set = state.brace || 0, bounce = calm ? 0 : Math.max(0, Math.sin(now * 5 + seed)) * 0.05 * alert * (1 - set), sway = calm ? 0 : Math.sin(now * 2.3 + seed) * 0.05 * (1 - set);
    Object.assign(out, { hipY: -0.24 - alert * 0.1 - set * 0.14 + bounce, hipZ: -0.16 - set * 0.06, hipX: shift * 0.05 * (1 - set), hipsx: 0.3 + set * 0.06, spinex: 0.22 + set * 0.1 + breath * 0.02, headx: -0.42 - set * 0.12,
      armLx: -0.42 - set * 0.12 + sway, armLz: 0.5 + set * 0.32, foreLx: -1.05 + set * 0.18, foreLz: 0.1, armRx: -0.42 - set * 0.12 - sway, armRz: -0.5 - set * 0.32, foreRx: -1.05 + set * 0.18, foreRz: -0.1 });
    const wide = 0.5 + set * 0.12;
    out.feet = [[wide, LEG.ankle, 0.02, 0, 0.3], [-wide, LEG.ankle, 0.02, 0, 0.3]];
    return out;
  }
  if (mood == 'sad') {
    const hips = seed % 3 < 1.5;
    Object.assign(out, { hipY: -0.05, hipX: 0.05, spinex: 0.2 + breath * 0.02, headx: 0.42, heady: shift * 0.2 });
    if (hips) Object.assign(out, { armLx: 0.35, armLz: 0.82, foreLx: -1.1, foreLz: -1.25, armRx: 0.35, armRz: -0.82, foreRx: -1.1, foreRz: 1.25 });
    else Object.assign(out, { armLx: -2.35, armLz: 0.75, foreLx: -1.5, foreLz: -0.9, armRx: -2.35, armRz: -0.75, foreRx: -1.5, foreRz: 0.9 });
    out.feet = [[0.3, LEG.ankle, 0.04, 0, 0.2], [-0.28, LEG.ankle, -0.05, 0, 0.2]];
    return out;
  }
  Object.assign(out, {
    hipY: lerp(-0.045, -0.2, alert) + Math.abs(shift) * -0.01, hipX: shift * lerp(0.09, 0.05, alert), hipZ: -alert * 0.1, hipsz: shift * 0.05, hipsx: alert * 0.16, hipsy: 0.08,
    spinex: lerp(0.02, 0.2, alert) + breath * 0.02, spinez: -shift * 0.07, spiney: -0.06, headx: -alert * 0.3 + breath * 0.01, headz: shift * 0.03,
    armLx: lerp(0.06, 0.02, alert), armLz: lerp(0.13, 0.32, alert) + breath * 0.015, foreLx: lerp(-0.28, -0.95, alert), foreLz: -0.08,
    armRx: lerp(0.0, -0.1, alert), armRz: lerp(-0.13, -0.32, alert) - breath * 0.015, foreRx: lerp(-0.34, -1.05, alert), foreRz: 0.08,
  });
  out.feet = [[lerp(0.24, 0.38, alert), LEG.ankle, 0.1, 0, 0.24], [lerp(-0.24, -0.38, alert), LEG.ankle, -0.12, 0, 0.3]];
  if (state.crouch) {
    Object.assign(out, { hipY: -0.46, hipZ: -0.24, hipsx: 0.34, spinex: 0.3, headx: -0.66, armLx: 0.72, armLz: 0.5, foreLx: -0.5, armRx: 0.72, armRz: -0.5, foreRx: -0.5 });
    out.feet = [[0.34, LEG.ankle, 0.14, 0, 0.16], [-0.34, LEG.ankle, -0.2, 0.18, 0.2]];
  }
  if (state.charge != null) {
    const { charge } = state, rock = calm ? 0 : Math.sin(now * 3.1), coil = 0.35 + charge * 0.65;
    Object.assign(out, {
      hipY: -0.16 - coil * 0.12 + rock * 0.018, hipX: -0.05, hipZ: -0.06 - coil * 0.16 + rock * 0.02, hipsx: 0.06, hipsy: -0.12 - coil * 0.16, hipsz: 0.03,
      spinex: 0.2 - charge * 0.16 + breath * 0.02, spiney: -0.1 - coil * 0.26, spinez: 0.04, headx: -0.16, heady: 0.14 + coil * 0.24, headz: 0.02,
      armLx: -0.35 - coil * 0.3, armLz: 0.42 + coil * 0.55, foreLx: -0.6, foreLz: -0.08, armRx: 0.3 + coil * 0.35, armRz: -0.34 - coil * 0.2, foreRx: -0.95, foreRz: 0.08,
    });
    out.feet = [[0.27, LEG.ankle, 0.3, 0, 0.1], [-0.3, LEG.ankle + 0.05, -0.42 - coil * 0.08, 0.32, 0.4]];
  }
  return out;
}

const SHOT = track([
  [-1, { legRx: 0.4, shinRx: 0.7, footRx: 0.3, legRy: 0, legRz: -0.1, hipsx: 0.04, hipsy: -0.15, hipsz: 0, hipX: 0.04, hipY: -0.12, spinex: 0.1, spiney: -0.18, spinez: 0, headx: 0.12, armLx: -0.3, armLz: 0.7, foreLx: -0.6, armRx: 0.35, armRz: -0.4, foreRx: -0.8, rootY: 0 }],
  [-0.42, { legRx: 0.72, shinRx: 1.82, footRx: 0.85, legRz: -0.2, hipsx: 0.2, hipsy: -0.46, hipsz: 0.08, hipX: 0.1, hipY: -0.22, spinex: -0.14, spiney: -0.44, spinez: 0.12, headx: 0.34, armLx: -0.6, armLz: 1.42, foreLx: -0.45, armRx: 0.72, armRz: -0.6, foreRx: -0.7 }],
  [-0.12, { legRx: -0.12, shinRx: 1.5, footRx: 0.95, hipsy: -0.12, spinex: 0.06, spiney: -0.22, hipY: -0.2 }],
  [0, { legRx: -0.52, shinRx: 0.42, footRx: 0.95, legRz: -0.16, hipsx: -0.02, hipsy: 0.12, hipsz: 0.1, hipX: 0.12, hipY: -0.17, spinex: 0.24, spiney: 0.1, spinez: 0.14, headx: 0.36, armLx: 0.05, armLz: 1.2, foreLx: -0.5, armRx: 0.3, armRz: -0.75, foreRx: -0.6, rootY: 0 }],
  [0.3, { legRx: -1.08, shinRx: 0.1, footRx: 0.9, legRz: -0.08, hipsx: -0.12, hipsy: 0.3, spinex: 0.36, spiney: 0.28, headx: 0.12, armLx: 0.5, armLz: 0.85, foreLx: -0.75, armRx: -0.15, armRz: -0.9, hipY: -0.05, rootY: 0.05 }],
  [0.72, { legRx: -1.5, shinRx: 0.16, footRx: 0.6, legRz: 0.04, hipsx: -0.2, hipsy: 0.36, hipX: 0.06, spinex: 0.42, spiney: 0.4, spinez: 0.06, headx: -0.18, armLx: 0.72, armLz: 0.55, foreLx: -1, armRx: -0.6, armRz: -0.8, foreRx: -0.5, hipY: -0.01, rootY: 0.2 }],
  [1.2, { legRx: -1.18, shinRx: 0.62, footRx: 0.35, hipsx: -0.1, hipsy: 0.3, spiney: 0.34, armLx: 0.5, armRx: -0.5, rootY: 0.06 }],
  [1.8, { legRx: -0.8, shinRx: 0.6, footRx: 0.1, legRz: -0.05, hipsx: 0, hipsy: 0.2, hipsz: 0, hipX: 0, spinex: 0.24, spiney: 0.26, spinez: 0, headx: -0.2, armLx: 0.3, armLz: 0.4, foreLx: -1, armRx: -0.4, armRz: -0.5, foreRx: -0.8, hipY: -0.1, rootY: 0 }],
]);
const PLACED = track([
  [-1, { legRx: 0.25, legRy: -0.35, legRz: -0.1, shinRx: 0.6, footRx: 0, hipsx: 0.02, hipsy: -0.2, hipsz: 0, hipX: 0.04, hipY: -0.12, spinex: 0.12, spiney: -0.12, spinez: 0, headx: 0.2, armLx: -0.25, armLz: 0.6, foreLx: -0.6, armRx: 0.25, armRz: -0.4, foreRx: -0.7, rootY: 0 }],
  [-0.4, { legRx: 0.55, legRy: -0.72, legRz: -0.22, shinRx: 1.15, footRx: -0.1, hipsx: 0.1, hipsy: -0.42, hipsz: 0.06, hipX: 0.1, hipY: -0.2, spinex: 0.04, spiney: -0.26, spinez: 0.08, headx: 0.34, armLx: -0.45, armLz: 1.1, foreLx: -0.5, armRx: 0.5, armRz: -0.5, foreRx: -0.75 }],
  [0, { legRx: -0.5, legRy: -0.86, legRz: -0.2, shinRx: 0.4, footRx: -0.15, hipsx: 0, hipsy: -0.06, hipsz: 0.1, hipX: 0.12, hipY: -0.17, spinex: 0.22, spiney: 0.02, spinez: 0.14, headx: 0.34, armLx: 0, armLz: 0.95, foreLx: -0.6, armRx: 0.15, armRz: -0.6, foreRx: -0.7 }],
  [0.6, { legRx: -1.05, legRy: -0.6, legRz: 0.12, shinRx: 0.18, footRx: -0.1, hipsx: -0.1, hipsy: 0.3, hipX: 0.08, hipY: -0.08, spinex: 0.26, spiney: 0.3, spinez: 0.06, headx: 0, armLx: 0.4, armLz: 0.6, foreLx: -0.8, armRx: -0.35, armRz: -0.6, foreRx: -0.6 }],
  [1.8, { legRx: -0.5, legRy: -0.15, legRz: 0, shinRx: 0.55, footRx: 0, hipsx: 0, hipsy: 0.12, hipsz: 0, hipX: 0, hipY: -0.1, spinex: 0.14, spiney: 0.1, spinez: 0, headx: -0.15, armLx: 0.1, armLz: 0.3, foreLx: -0.8, armRx: -0.1, armRz: -0.3, foreRx: -0.7 }],
]);
const PASS = track([
  [-1, { legRx: 0.15, legRy: -0.35, legRz: -0.08, shinRx: 0.5, footRx: 0, hipsx: 0, hipsy: -0.12, hipsz: 0, hipX: 0.04, hipY: -0.1, spinex: 0.12, spiney: -0.06, spinez: 0, headx: 0.2, armLx: -0.15, armLz: 0.35, foreLx: -0.7, armRx: 0.15, armRz: -0.3, foreRx: -0.7, rootY: 0 }],
  [-0.38, { legRx: 0.36, legRy: -0.75, legRz: -0.16, shinRx: 0.8, footRx: -0.12, hipsx: 0.04, hipsy: -0.26, hipsz: 0.05, hipX: 0.09, hipY: -0.17, spinex: 0.12, spiney: -0.14, spinez: 0.06, headx: 0.34, armLx: -0.3, armLz: 0.62, foreLx: -0.65, armRx: 0.32, armRz: -0.4, foreRx: -0.8 }],
  [0, { legRx: -0.46, legRy: -0.9, legRz: -0.18, shinRx: 0.42, footRx: -0.18, hipsx: 0, hipsy: -0.04, hipsz: 0.07, hipX: 0.1, hipY: -0.16, spinex: 0.22, spiney: 0.02, spinez: 0.08, headx: 0.32, armLx: 0, armLz: 0.52, foreLx: -0.7, armRx: 0.1, armRz: -0.42, foreRx: -0.75 }],
  [0.6, { legRx: -0.74, legRy: -0.78, legRz: -0.1, shinRx: 0.24, footRx: -0.12, hipsy: 0.12, hipsz: 0.04, hipX: 0.07, hipY: -0.11, spinex: 0.18, spiney: 0.12, spinez: 0.03, headx: -0.02, armLx: 0.2, armLz: 0.36, foreLx: -0.8, armRx: -0.2, armRz: -0.36, foreRx: -0.7 }],
  [1.8, { legRx: -0.3, legRy: -0.2, legRz: 0, shinRx: 0.45, footRx: 0, hipsy: 0.04, hipsz: 0, hipX: 0, hipY: -0.1, spinex: 0.12, spiney: 0.04, spinez: 0, headx: -0.1, armLx: 0.08, armLz: 0.22, foreLx: -0.8, armRx: 0, armRz: -0.22, foreRx: -0.7 }],
]);
const TAP = track([
  [-1, { legRx: 0.05, legRy: -0.3, legRz: -0.06, shinRx: 0.35, footRx: 0, hipsx: 0, hipsy: -0.05, hipsz: 0, hipX: 0.03, hipY: -0.08, spinex: 0.1, spiney: 0, spinez: 0, headx: 0.24, armLx: 0, armLz: 0.22, foreLx: -0.6, armRx: 0.05, armRz: -0.2, foreRx: -0.6, rootY: 0 }],
  [-0.4, { legRx: 0.12, legRy: -0.62, legRz: -0.1, shinRx: 0.5, footRx: -0.08, hipsy: -0.1, hipsz: 0.03, hipX: 0.06, hipY: -0.11, spinex: 0.12, headx: 0.32, armLz: 0.32, armRz: -0.26 }],
  [0, { legRx: -0.36, legRy: -0.74, legRz: -0.12, shinRx: 0.36, footRx: -0.12, hipsy: 0, hipsz: 0.04, hipX: 0.07, hipY: -0.1, spinex: 0.15, headx: 0.28, armLx: 0.02, armLz: 0.3, armRx: 0.04, armRz: -0.26 }],
  [0.5, { legRx: -0.44, legRy: -0.6, legRz: -0.08, shinRx: 0.26, footRx: -0.08, hipsy: 0.04, hipX: 0.05, hipY: -0.08, spinex: 0.12, headx: 0.04, armLx: 0.06, armRx: -0.04 }],
  [1.8, { legRx: -0.15, legRy: -0.15, legRz: 0, shinRx: 0.3, footRx: 0, hipsy: 0, hipsz: 0, hipX: 0, hipY: -0.08, spinex: 0.1, headx: -0.05, armLx: 0, armLz: 0.18, foreLx: -0.6, armRx: 0, armRz: -0.18, foreRx: -0.6 }],
]);
const CROSS = track([
  [-1, { legRx: 0.35, legRy: -0.2, legRz: -0.2, shinRx: 0.7, footRx: 0.2, hipsx: 0, hipsy: -0.3, hipsz: 0.04, hipX: 0.06, hipY: -0.13, spinex: 0.04, spiney: -0.2, spinez: 0.08, headx: 0.15, armLx: -0.4, armLz: 0.9, foreLx: -0.5, armRx: 0.35, armRz: -0.5, foreRx: -0.7, rootY: 0 }],
  [-0.4, { legRx: 0.55, legRy: -0.45, legRz: -0.52, shinRx: 1.5, footRx: 0.45, hipsx: 0.08, hipsy: -0.66, hipsz: 0.14, hipX: 0.16, hipY: -0.25, spinex: -0.1, spiney: -0.4, spinez: 0.24, headx: 0.3, armLx: -0.5, armLz: 1.55, foreLx: -0.3, armRx: 0.7, armRz: -0.75, foreRx: -0.6 }],
  [0, { legRx: -0.56, legRy: -0.6, legRz: -0.38, shinRx: 0.4, footRx: 0.35, hipsx: -0.1, hipsy: -0.1, hipsz: 0.2, hipX: 0.2, hipY: -0.2, spinex: 0.04, spiney: -0.02, spinez: 0.3, headx: 0.32, armLx: -0.1, armLz: 1.45, foreLx: -0.35, armRx: 0.35, armRz: -0.9, foreRx: -0.5 }],
  [0.55, { legRx: -1.2, legRy: -0.3, legRz: 0.28, shinRx: 0.14, footRx: 0.3, hipsx: -0.16, hipsy: 0.42, hipsz: 0.12, hipX: 0.14, hipY: -0.08, spinex: 0.16, spiney: 0.4, spinez: 0.18, headx: -0.05, heady: -0.2, armLx: 0.35, armLz: 1, foreLx: -0.7, armRx: -0.4, armRz: -1, foreRx: -0.5, rootY: 0.06 }],
  [1.1, { legRx: -0.95, legRy: -0.05, legRz: 0.34, shinRx: 0.4, footRx: 0.15, hipsy: 0.5, spiney: 0.42, armLx: 0.4, armLz: 0.7, armRx: -0.5, armRz: -0.75, rootY: 0.03 }],
  [1.8, { legRx: -0.4, legRy: 0, legRz: 0.05, shinRx: 0.55, footRx: 0, hipsx: 0, hipsy: 0.25, hipsz: 0, hipX: 0, hipY: -0.12, spinex: 0.16, spiney: 0.2, spinez: 0, headx: -0.15, heady: -0.1, armLx: 0.2, armLz: 0.4, foreLx: -0.8, armRx: -0.2, armRz: -0.4, foreRx: -0.7, rootY: 0 }],
]);
const LOB = track([
  [-1, { legRx: 0.25, legRy: -0.1, legRz: -0.1, shinRx: 0.65, footRx: 0.1, hipsx: 0, hipsy: -0.12, hipsz: 0, hipX: 0.04, hipY: -0.14, spinex: 0.06, spiney: -0.1, spinez: 0, headx: 0.2, armLx: -0.3, armLz: 0.7, foreLx: -0.5, armRx: 0.2, armRz: -0.5, foreRx: -0.6, rootY: 0 }],
  [-0.58, { legRx: 0.5, legRy: -0.15, legRz: -0.18, shinRx: 1.3, footRx: 0.3, hipsx: 0.08, hipsy: -0.28, hipsz: 0.05, hipX: 0.1, hipY: -0.28, spinex: -0.04, spiney: -0.2, spinez: 0.1, headx: 0.36, armLx: -0.4, armLz: 1.15, foreLx: -0.4, armRx: 0.4, armRz: -0.7, foreRx: -0.6 }],
  [0, { legRx: -0.62, legRy: -0.15, legRz: -0.14, shinRx: 0.36, footRx: 0.25, hipsx: -0.16, hipsy: 0.02, hipsz: 0.08, hipX: 0.1, hipY: -0.24, spinex: -0.08, spiney: 0, spinez: 0.12, headx: 0.42, armLx: -0.35, armLz: 1.15, foreLx: -0.4, armRx: 0, armRz: -0.95, foreRx: -0.5 }],
  [0.5, { legRx: -1.05, legRz: -0.06, shinRx: 0.3, footRx: -0.25, hipsx: -0.26, hipsy: 0.1, hipY: -0.1, spinex: -0.12, spiney: 0.08, headx: 0.05, armLx: -0.5, armLz: 0.95, foreLx: -0.6, armRx: -0.35, armRz: -0.95, foreRx: -0.6 }],
  [1.8, { legRx: -0.35, legRy: 0, legRz: 0, shinRx: 0.5, footRx: 0, hipsx: 0, hipsy: 0.04, hipsz: 0, hipX: 0, hipY: -0.1, spinex: 0.08, spiney: 0.04, spinez: 0, headx: -0.15, armLx: 0, armLz: 0.35, foreLx: -0.7, armRx: 0, armRz: -0.35, foreRx: -0.7 }],
]);
const TRAP = track([
  [0, { legRx: -0.5, legRy: -0.6, legRz: -0.16, shinRx: 0.5, footRx: -0.2, hipsy: 0.05, hipX: 0.1, hipY: -0.12, spinex: 0.16, spinez: 0.08, headx: 0.3, armLx: -0.1, armLz: 0.5, foreLx: -0.6, armRx: 0.1, armRz: -0.45, foreRx: -0.6 }],
  [0.12, { legRx: -0.22, legRy: -0.7, legRz: -0.16, shinRx: 0.6, footRx: -0.12, hipY: -0.2, spinex: 0.22, headx: 0.34, armLz: 0.6, armRz: -0.55 }],
  [0.3, { legRx: -0.1, legRy: -0.2, legRz: -0.06, shinRx: 0.3, footRx: -0.05, hipsy: 0, hipX: 0, hipY: -0.12, spinex: 0.16, spinez: 0, headx: 0.1, armLx: 0, armLz: 0.3, armRx: 0, armRz: -0.3 }],
]);
const STRIKES = { tap: [TAP, 0.11], pass: [PASS, 0.15], drive: [SHOT, 0.17], cross: [CROSS, 0.2], lob: [LOB, 0.18], shot: [SHOT, 0.21], poke: [TAP, 0.12] };
export const strikeTime = (how, speed) => STRIKES[how][1] * (speed > 3.5 ? 1.25 : 1.8);
function strike(out, at, how, power) {
  STRIKES[how][0](at, out);
  if (how != 'shot' && how != 'drive') return;
  const soft = blank(), hard = how == 'drive' ? 0.6 : lerp(0.15, 1, smooth(0.2, 0.75, power));
  (how == 'drive' ? PASS : PLACED)(at, soft);
  CHANNELS.forEach((key) => { out[key] = lerp(soft[key], out[key], hard); });
}
const HEAD = track([
  [0, { rootY: 0.5, hipY: -0.12, hipsx: -0.05, spinex: -0.28, headx: -0.3, armLx: -0.9, armLz: 0.8, foreLx: -1.1, armRx: -0.9, armRz: -0.8, foreRx: -1.1, legLx: 0.25, shinLx: 0.9, footLx: 0.6, legRx: -0.1, shinRx: 0.5, footRx: 0.6 }],
  [0.1, { rootY: 1.5, hipsx: -0.14, spinex: -0.48, headx: -0.45, armLx: -0.7, armLz: 1.15, armRx: -0.7, armRz: -1.15, legLx: 0.45, shinLx: 1.25, legRx: 0.35, shinRx: 1.05, hipY: 0 }],
  [0.15, { rootY: 1.75, hipsx: 0.02, spinex: 0.02, headx: 0.02, armLx: 0, armRx: 0 }],
  [0.24, { rootY: 1.62, hipsx: 0.2, spinex: 0.55, headx: 0.48, armLx: 0.35, armLz: 0.95, foreLx: -0.8, armRx: 0.35, armRz: -0.95, foreRx: -0.8, legLx: -0.45, shinLx: 0.6, legRx: -0.35, shinRx: 0.5 }],
  [0.42, { rootY: 0.45, hipsx: 0.05, spinex: 0.25, headx: 0, armLx: 0, armLz: 0.9, foreLx: -0.6, armRx: 0, armRz: -0.9, foreRx: -0.6, legLx: -0.25, shinLx: 0.25, footLx: 0.5, legRx: -0.05, shinRx: 0.25, footRx: 0.5, hipY: 0 }],
  [0.5, { rootY: 0, hipY: -0.12, legLx: -0.4, shinLx: 0.7, footLx: -0.2, legRx: -0.3, shinRx: 0.7, footRx: -0.3 }],
  [0.6, { hipY: -0.38, hipsx: 0.25, spinex: 0.3, headx: -0.3, armLx: 0.2, armLz: 0.6, armRx: 0.2, armRz: -0.6, legLx: -1.05, shinLx: 1.35, footLx: -0.55, legRx: -0.95, shinRx: 1.4, footRx: -0.6 }],
  [0.85, { hipY: -0.08, hipsx: 0.05, spinex: 0.1, headx: -0.1, legLx: -0.35, shinLx: 0.5, footLx: -0.2, legRx: -0.2, shinRx: 0.45, footRx: -0.25, armLz: 0.25, armRz: -0.25 }],
]);
const SLIDE = track([
  [0, { hipY: -0.35, hipsx: -0.1, spinex: 0.15, legRx: -0.7, shinRx: 0.3, footRx: -0.1, legLx: 0.1, shinLx: 1.1, footLx: 0.4, armLx: 0.4, armLz: 0.7, foreLx: -0.4, armRx: -0.6, armRz: -0.6, foreRx: -0.8, headx: 0, spinez: 0, legLz: 0.1, legLy: 0, hipZ: 0 }],
  [0.13, { hipY: -1.34, hipsx: -0.72, spinex: 0.12, legRx: -0.86, shinRx: 0.12, footRx: 0.1, legLx: -0.7, shinLx: 1.95, footLx: 0.7, legLy: 1.45, legLz: 0.3, armLx: 0.95, armLz: 0.75, foreLx: -0.15, armRx: -0.75, armRz: -0.95, foreRx: -0.5, headx: 0.45, spinez: 0.16 }],
  [0.46, { hipY: -1.38, hipsx: -0.62, spinex: 0.3, legRx: -0.95, shinRx: 0.08, footRx: 0.25, legLx: -0.75, shinLx: 1.95, footLx: 0.7, legLy: 1.45, legLz: 0.3, armLx: 0.8, armLz: 0.7, foreLx: -0.2, armRx: -0.5, armRz: -0.8, headx: 0.3, spinez: 0.12 }],
  [0.72, { hipY: -0.95, hipsx: 0.1, spinex: 0.45, legRx: -1.55, shinRx: 1.5, footRx: -0.1, legLx: -0.3, shinLx: 1.75, footLx: 0.6, legLy: 0.2, legLz: 0.1, armLx: 0.1, armLz: 0.5, foreLx: -0.5, armRx: -0.9, armRz: -0.3, headx: -0.35, spinez: 0 }],
  [0.95, { hipY: -0.15, hipsx: 0.08, spinex: 0.2, legRx: -0.5, shinRx: 0.6, footRx: -0.15, legLx: 0.1, shinLx: 0.4, footLx: -0.4, legLy: 0, legLz: 0, armLx: 0, armLz: 0.2, foreLx: -0.8, armRx: 0, armRz: -0.2, headx: -0.2 }],
]);
const FALL = track([
  [0, { hipY: -0.15, hipsx: 0.3, spinex: 0.4, headx: -0.4, armLx: -0.9, armLz: 0.6, foreLx: -0.6, armRx: -1.2, armRz: -0.5, foreRx: -0.6, legLx: 0.35, shinLx: 1, footLx: 0.6, legRx: -0.5, shinRx: 0.9, footRx: 0.3, hipZ: 0, spinez: 0 }],
  [0.16, { hipY: -0.95, hipsx: 0.95, spinex: 0.15, headx: -0.55, armLx: -1.9, armLz: 0.45, foreLx: -0.6, armRx: -2, armRz: -0.4, foreRx: -0.6, legLx: 0.1, shinLx: 1.1, legRx: -0.3, shinRx: 1.4, footRx: 0.8 }],
  [0.3, { hipY: -1.42, hipsx: 1.42, spinex: -0.05, headx: -0.45, armLx: -2.5, armLz: 0.7, foreLx: -0.7, armRx: -2.3, armRz: -0.9, foreRx: -1.1, legLx: 0.1, shinLx: 0.7, footLx: 1, legRx: 0.02, shinRx: 0.25, footRx: 1, spinez: 0.1 }],
  [0.4, { hipY: -1.46, hipsx: 1.46, shinLx: 0.35, spinex: -0.08, headx: -0.3 }],
  [1, { hipY: -1.46, hipsx: 1.46, spinex: -0.15, headx: -0.4, armLx: -2.2, foreLx: -1.1, armRx: -2.2, foreRx: -1.1, shinLx: 0.2, shinRx: 0.2, legLx: 0.1, legRx: 0.05, spinez: 0 }],
]);
const RISE = track([
  [0, { hipY: -1.46, hipsx: 1.46, spinex: -0.15, headx: -0.4, armLx: -2.2, armLz: 0.7, foreLx: -1.1, armRx: -2.2, armRz: -0.9, foreRx: -1.1, legLx: 0.1, shinLx: 0.2, footLx: 1, legRx: 0.05, shinRx: 0.2, footRx: 1 }],
  [0.4, { hipY: -0.85, hipsx: 1.15, spinex: 0.2, headx: -0.6, armLx: -1.55, armLz: 0.35, foreLx: -0.1, armRx: -1.55, armRz: -0.35, foreRx: -0.1, legLx: -1.95, shinLx: 2, footLx: 0.1, legRx: -0.75, shinRx: 1.55, footRx: 0.9 }],
  [0.75, { hipY: -0.55, hipsx: 0.45, spinex: 0.4, headx: -0.5, armLx: -0.6, armLz: 0.3, foreLx: -0.6, armRx: -0.2, armRz: -0.35, foreRx: -0.8, legLx: -1.5, shinLx: 1.45, footLx: -0.35, legRx: -0.2, shinRx: 1.1, footRx: 0.3 }],
  [1, { hipY: -0.12, hipsx: 0.08, spinex: 0.15, headx: -0.2, armLx: 0, armLz: 0.2, foreLx: -0.6, armRx: 0, armRz: -0.2, foreRx: -0.6, legLx: -0.4, shinLx: 0.55, footLx: -0.2, legRx: 0, shinRx: 0.4, footRx: -0.35 }],
]);
const THROW = track([
  [-1, { armLx: -2.7, armLz: 0.2, foreLx: -1.1, foreLz: -0.36, armRx: -2.7, armRz: -0.2, foreRx: -1.1, foreRz: 0.36, spinex: -0.1, hipsx: -0.05, headx: 0, hipY: -0.08, hipZ: 0 }],
  [-0.4, { armLx: -3, foreLx: -1.6, foreLz: -0.36, armRx: -3, foreRx: -1.6, foreRz: 0.36, spinex: -0.36, hipsx: -0.12, headx: 0.05, hipY: -0.16, hipZ: -0.08 }],
  [0, { armLx: -2.45, foreLx: -0.45, foreLz: -0.36, armRx: -2.45, foreRx: -0.45, foreRz: 0.36, spinex: 0.12, hipsx: 0.05, hipY: -0.08, hipZ: 0.08 }],
  [0.6, { armLx: -1.35, foreLx: -0.15, foreLz: -0.36, armRx: -1.35, foreRx: -0.15, foreRz: 0.36, spinex: 0.5, hipsx: 0.12, headx: -0.35, hipY: -0.12, hipZ: 0.12 }],
  [1.8, { armLx: -0.4, foreLx: -0.6, foreLz: -0.36, armRx: -0.4, foreRx: -0.6, foreRz: 0.36, spinex: 0.15, hipsx: 0, headx: -0.1, hipY: -0.08, hipZ: 0 }],
]);

export const LENGTH = { trap: 0.3, head: 0.85, slide: 0.95, throw: 0.5, rise: 0.42 };
const THROWN = 0.2;

function planted(out, side, back, state) {
  const z = clamp(0.2 - state.speed * Math.max(back, 0) - Math.min(back, 0) * state.speed * 0.45, -0.8, 0.72);
  const heel = clamp((-z - 0.1) * 1.3, 0, 0.8);
  solveLeg(out, side, [side * 0.36, LEG.ankle + Math.sin(heel) * LEG.toe, z], heel, 0.12);
}

function gallop(out, state, idle) {
  locomotion(out, { ...state, keeper: false }, idle);
  const sway = Math.sin(TAU * state.cycle) * 0.16, glide = calm ? 0 : Math.sin(state.now * 4.2 + state.seed) * 0.36;
  const flair = Math.floor(state.seed) % 3, beat = Math.sin(TAU * state.cycle);
  if (state.lead && flair == 1) Object.assign(out, { armRx: -2.7 + beat * 0.35, armRy: 0, armRz: -0.35, foreRx: -0.35 - beat * 0.3, foreRz: 0, armLx: -0.5 - beat * 0.5, armLz: 0.4, foreLx: -1.7, spinex: 0.1, spiney: beat * 0.16, spinez: 0.12, headx: -0.24, headz: 0.1 });
  else if (state.lead && flair == 2) Object.assign(out, { armLx: -2.5 + beat * 0.3, armLy: 0, armLz: 0.75, foreLx: -0.5, foreLz: 0, armRx: -2.5 - beat * 0.3, armRy: 0, armRz: -0.75, foreRx: -0.5, foreRz: 0, spinex: -0.06, spinez: beat * 0.1, headx: -0.36 });
  else if (state.lead) Object.assign(out, { armLx: -0.2, armLy: 0, armLz: 1.45 + glide, foreLx: -0.3 - glide * 0.4, foreLz: 0, armRx: -0.2, armRy: 0, armRz: -1.45 + glide, foreRx: -0.3 + glide * 0.4, foreRz: 0, spinex: 0.06, spinez: glide * 0.55, headx: -0.26, headz: -glide * 0.4 });
  else Object.assign(out, { armRx: -2.75 + sway, armRy: 0, armRz: -1.3, foreRx: -0.2, foreRz: 0, headx: -0.12 });
}

const JUMP = 0.66, PUMP = 0.74;
function pumping(now, seed) {
  if (calm) return { load: 0, burst: 0.8, twist: 0.6 };
  const beat = now / PUMP + seed * 0.37, t = wrap(beat), hand = Math.floor(beat) % 2 ? -1 : 1, ease = (v) => v * v * (3 - 2 * v);
  const load = t < 0.34 ? Math.sin((t / 0.34) * Math.PI) : 0, rise = clamp((t - 0.24) / 0.16, 0, 1), fall = clamp((t - 0.68) / 0.32, 0, 1);
  const spring = rise < 1 ? ease(rise) : 1 + Math.sin((t - 0.4) * 30) * 0.12 * Math.exp(-(t - 0.4) * 11);
  const burst = spring * (1 - ease(fall));
  return { load, burst, twist: hand * burst };
}
function embraced(out, { now, seed }) {
  const { load, burst, twist } = pumping(now, seed), bounce = Math.max(0, Math.sin(now * 6.2 + seed)) * (calm ? 0 : 1);
  Object.assign(out, { hipY: -0.1 - load * 0.16, spinex: 0.04 + load * 0.12 - burst * 0.16, headx: -0.1 - burst * 0.22, headz: twist * 0.12, heady: twist * 0.18, rootY: bounce * 0.16 });
  [1, -1].forEach((side) => {
    solveArm(out, side, [side * 1.3, 1.26 + twist * side * 0.08, -0.56], [0, 0.5, 0.9]);
    solveLeg(out, side, [side * 0.36, LEG.ankle, side * 0.08], 0, 0.3);
  });
}

function hugging(out, { arm, now, seed }) {
  const { load, burst, twist } = pumping(now, seed), near = arm > 0 ? 1 : -1, bounce = Math.max(0, Math.sin(now * 6.2 + seed)) * (calm ? 0 : 1);
  Object.assign(out, { hipY: -0.12 - load * 0.2, hipX: arm * 0.1, spinez: -arm * 0.2, spiney: -arm * 0.2, spinex: 0.1 + load * 0.16 - burst * 0.1, headx: -0.08 - burst * 0.12, heady: arm * 0.3, headz: -arm * 0.2 + twist * 0.05, rootY: bounce * 0.12 });
  solveArm(out, near, [near * 1.34, 1.22, -0.56], [0, 0.5, 0.9]);
  solveArm(out, -near, burst > 0.35 ? [-near * 0.72, 2.3, 0.35] : [-near * lerp(0.7, 0.72, burst / 0.35), lerp(1.75, 2.3, burst / 0.35), lerp(0.62, 0.35, burst / 0.35)], [near * 0.8, 0.3, 0.5]);
  solveLeg(out, near, [near * 0.3, LEG.ankle, 0.1], 0, 0.3);
  solveLeg(out, -near, [-near * 0.4, LEG.ankle + bounce * 0.16, -0.1], bounce * 0.5, 0.3);
}

function cheering(out, state) {
  if (state.arm) { hugging(out, state); return; }
  if (state.lead && state.held) { embraced(out, state); return; }
  const { now, seed, lead } = state, style = lead ? (state.held ? 3 : 3 + (Math.floor(seed) % 2)) : Math.floor(seed) % 3;
  const t = calm ? 0 : wrap(now / JUMP + seed * 0.37), air = clamp((t - 0.3) / 0.52, 0, 1), up = 4 * air * (1 - air), dip = t < 0.3 ? Math.sin((t / 0.3) * Math.PI) : 0;
  if (style == 4) {
    const { load, burst, twist } = pumping(now, seed);
    Object.assign(out, { hipY: -0.94 - load * 0.05, hipsx: -0.1 + load * 0.12, spinex: -0.3 + load * 0.5 - burst * 0.12, spiney: twist * 0.14, headx: -0.35 + load * 0.45 - burst * 0.1, headz: twist * 0.08, armLx: -0.7 - burst * 0.9, armLz: 0.75 + burst * 0.45, foreLx: -2 + burst * 1.2, armRx: -0.7 - burst * 0.9, armRz: -0.75 - burst * 0.45, foreRx: -2 + burst * 1.2, legLx: -0.25, legLz: 0.14, shinLx: 1.85, footLx: 1.1, legRx: -0.25, legRz: -0.14, shinRx: 1.85, footRx: 1.1 });
    Object.assign(out, { hipsy: 0.7, heady: -0.5 - twist * 0.1, spinex: out.spinex - 0.12, hipsz: 0.06 });
    return;
  }
  if (style > 1) {
    const { load, burst, twist } = pumping(now, seed), left = Math.max(twist, 0) * burst, right = Math.max(-twist, 0) * burst;
    Object.assign(out, { hipY: -0.12 - load * 0.3 + burst * 0.05, hipX: -twist * 0.08, hipsy: twist * 0.12, spinex: load * 0.3 - burst * 0.2, spiney: twist * 0.24, spinez: -twist * 0.1, headx: load * 0.25 - burst * 0.28, headz: twist * 0.1, armLx: -0.5 - left * 2.2, armLz: 0.62 - left * 0.25, foreLx: -1.95 + left * 1.6, armRx: -0.5 - right * 2.2, armRz: -0.62 + right * 0.25, foreRx: -1.95 + right * 1.6 });
    solveLeg(out, 1, [0.42, LEG.ankle, 0.12], 0, 0.3);
    solveLeg(out, -1, [-0.42, LEG.ankle, -0.1], 0, 0.3);
    return;
  }
  out.rootY = up * 1.05;
  out.hipY = -0.06 - dip * 0.3;
  out.hipsx = dip * 0.15;
  out.spinex = dip * 0.2 - up * 0.16;
  out.headx = -0.2 - up * 0.2;
  const one = style == 1;
  Object.assign(out, { armLx: lerp(-1.7, one ? -0.6 : -2.85, up), armLz: lerp(0.85, one ? 0.5 : 0.35, up), foreLx: lerp(-1.5, one ? -1.7 : -0.3, up), armRx: lerp(-1.9, -2.95, up), armRz: lerp(-0.85, -0.3, up), foreRx: lerp(-1.4, -0.25, up) });
  if (air > 0 && air < 1) Object.assign(out, { legLx: 0.1 + up * 0.25, shinLx: 0.3 + up * 1.05, footLx: 0.7, legLz: 0.08, legRx: -0.15 - up * 0.35, shinRx: 0.3 + up * 0.7, footRx: 0.7, legRz: -0.08 });
  else { solveLeg(out, 1, [0.28, LEG.ankle, 0.05], 0, 0.2); solveLeg(out, -1, [-0.28, LEG.ankle, -0.02], 0, 0.2); }
}

const TOUCHES = [[1, 0.7], [-1, 0.74], [1, 0.7], [1, 0.86], [-1, 0.72], [1, 0.78], [-1, 0.92], [-1, 0.8], [1, 0.72], [-1, 0.76]];
const ROUND = TOUCHES.reduce((sum, [, span]) => sum + span, 0), PULL = 25, BALL = 0.5 / 1.2;
const KICK = [0.21, 0.5, 0.94], SWING = [[-0.36, 0], [-0.24, 0.16], [-0.1, 0.62], [0, 1], [0.05, 1.08], [0.14, 0.84], [0.27, 0.22], [0.36, 0]];
const swingAt = (gap) => (gap < -0.36 || gap > 0.36 ? 0 : curve(SWING, gap));
const instep = (side) => [side * KICK[0], KICK[1] + 0.05 + BALL * 0.98, KICK[2] + 0.2 + BALL * 0.16];

export function juggle(now) {
  let left = ((now % ROUND) + ROUND) % ROUND, i = 0;
  while (left >= TOUCHES[i][1]) { left -= TOUCHES[i][1]; i++; }
  const count = TOUCHES.length, [side, span] = TOUCHES[i], [next, after] = TOUCHES[(i + 1) % count], [before, lately] = TOUCHES[(i + count - 1) % count];
  const lift = { 1: 0, '-1': 0 };
  [[before, left + lately], [side, left], [next, left - span], [TOUCHES[(i + 2) % count][0], left - span - after]].forEach(([foot, gap]) => { lift[foot] = Math.max(lift[foot], swingAt(gap)); });
  const from = instep(side), to = instep(next), t = left / span, drop = PULL / 1.2;
  return { lift, at: [lerp(from[0], to[0], t), lerp(from[1], to[1], t) + (drop / 2) * left * (span - left), lerp(from[2], to[2], t) + 0.05 * Math.sin(Math.PI * t)], beat: t, turn: side * 0.4 + 2.6 };
}

function juggling(out, state, breath) {
  const { lift, at } = state.play, tilt = lift[-1] - lift[1], busy = Math.max(lift[1], lift[-1]), rise = clamp((at[1] - 1) / 1.8, 0, 1);
  Object.assign(out, { hipX: tilt * 0.15, hipY: -0.09 - (1 - busy) * 0.05 + busy * 0.03, hipZ: -busy * 0.07, hipsz: tilt * 0.05, hipsx: -busy * 0.06, hipsy: -tilt * 0.08, spinex: 0.1 + busy * 0.1 - rise * 0.05 + breath * 0.012, spinez: -tilt * 0.1, spiney: tilt * 0.16,
    headx: 0.44 - rise * 0.5, heady: clamp(-at[0] * 0.5, -0.2, 0.2), headz: tilt * 0.03,
    armLx: -0.1 - lift[-1] * 0.3 + lift[1] * 0.25, armLz: 0.42 + busy * 0.22, foreLx: -0.75 - lift[-1] * 0.2, foreLz: 0.1, armRx: -0.1 - lift[1] * 0.3 + lift[-1] * 0.25, armRz: -0.42 - busy * 0.22, foreRx: -0.75 - lift[1] * 0.2, foreRz: -0.1 });
  [1, -1].forEach((side) => {
    const k = lift[side], low = Math.min(k, 1), heel = 0.5 * Math.sin(Math.PI * clamp(k / 0.5, 0, 1)) * (k < 0.5 ? 1 : 0);
    solveLeg(out, side, [side * lerp(0.25, KICK[0], low), LEG.ankle + (KICK[1] - LEG.ankle) * k ** 1.25 + Math.sin(heel) * 0.16, lerp(0.02, KICK[2], k ** 0.8)], heel * 0.7 - 0.06 * low, lerp(0.18, 0.02, low));
  });
}

function stance(out, state) {
  const { now, seed } = state, breath = calm ? 0 : Math.sin(now * 1.8 + seed);
  if (state.stance == 'juggle') { juggling(out, state, breath); return; }
  if (state.stance == 'boot') {
    Object.assign(out, { hipX: 0.12, hipY: -0.07, hipsz: 0.05, hipsy: 0.12, spinex: -0.03 + breath * 0.02, spinez: -0.07, spiney: -0.1, headx: -0.04, heady: 0.02, headz: 0.04,
      armLx: 0.32, armLz: 0.78, foreLx: -1.1, foreLz: -1.3, armRx: 0.12, armRz: -0.2, foreRx: -0.35, foreRz: 0.1 });
    solveLeg(out, 1, [0.26, LEG.ankle, -0.02], 0, 0.2);
    solveLeg(out, -1, [-0.3, state.top + LEG.ankle - 0.03, 0.72], 0.06, 0.12);
    return;
  }
  const flip = Math.floor(seed) % 2 ? 1 : -1, sway = calm ? 0 : Math.sin(now * 0.5 + seed) * 0.02;
  Object.assign(out, { hipY: -0.05, hipX: flip * 0.13 + sway, hipsz: flip * 0.07, spinex: -0.05 + breath * 0.018, spinez: -flip * 0.11, spiney: flip * 0.06, headx: 0.02, headz: flip * 0.05, heady: calm ? 0 : Math.sin(now * 0.43 + seed) * 0.16 });
  const bent = flip > 0 ? 'L' : 'R', loose = flip > 0 ? 'R' : 'L';
  Object.assign(out, { [`arm${bent}x`]: 0.34, [`arm${bent}z`]: flip * (0.8 + breath * 0.012), [`fore${bent}x`]: -1.1, [`fore${bent}z`]: -flip * 1.3, [`arm${loose}x`]: 0.04, [`arm${loose}z`]: -flip * (0.24 + breath * 0.012), [`fore${loose}x`]: -0.34, [`fore${loose}z`]: flip * 0.06 });
  solveLeg(out, flip, [flip * 0.27, LEG.ankle, -0.03], 0, 0.16);
  solveLeg(out, -flip, [-flip * 0.4, LEG.ankle, 0.14], 0, 0.42);
}

function mirror(out) {
  ['arm', 'fore', 'leg', 'shin', 'foot'].forEach((part) => ['x', 'y', 'z'].forEach((axis) => {
    const l = `${part}L${axis}`, r = `${part}R${axis}`, flip = axis == 'x' ? 1 : -1;
    [out[l], out[r]] = [out[r] * flip, out[l] * flip];
  }));
  ['rootR', 'hipX', 'hipsy', 'hipsz', 'spiney', 'spinez', 'heady', 'headz'].forEach((key) => { out[key] = -out[key]; });
}

const HUG = { armLx: -0.48, armLy: 0, armLz: 0.04, foreLx: -1.42, foreLz: -0.42, armRx: -0.48, armRy: 0, armRz: -0.04, foreRx: -1.42, foreRz: 0.42 };
export function compose(state) {
  const idle = standing(state.carry || state.hold ? { ...state, keeper: false, alert: 0.12, mood: null } : state), out = blank(), { move } = state;
  if (move && move.k == 'fall') FALL(move.t, out);
  else if (move && move.k == 'rise') RISE(move.t / LENGTH.rise, out);
  else if (state.cheer && state.speed > 1.2) gallop(out, state, idle);
  else if (state.cheer) cheering(out, state);
  else if (state.stance) stance(out, state);
  else if (move && move.k == 'kick') {
    const { w, t, how, power } = move;
    strike(out, t < w ? t / w - 1 : (t - w) / STRIKES[how][1], how, power);
    planted(out, 1, t - w, state);
    if (move.left) mirror(out);
  } else if (move && move.k == 'throw') {
    const { w, t } = move;
    THROW(t < w ? t / w - 1 : (t - w) / THROWN, out);
    solveLeg(out, 1, [0.26, LEG.ankle, 0.34], 0, 0.1);
    solveLeg(out, -1, [-0.26, LEG.ankle + 0.1, -0.36], 0.32, 0.1);
  } else if (move && move.k == 'trap') {
    TRAP(move.t, out);
    solveLeg(out, 1, [0.26, LEG.ankle, -0.02], 0, 0.14);
    if (move.left) mirror(out);
  } else if (move && move.k == 'slide') SLIDE(move.t, out);
  else if (move && move.k == 'head') { HEAD(move.t, out); out.rootY *= move.leap ?? 0.5; }
  else if (move && move.k == 'dive') {
    saving(out, move, !!state.carry);
  } else {
    locomotion(out, state.carry ? { ...state, keeper: false } : state, idle);
    if (state.hold) Object.assign(out, { armLx: -2.7, armLy: 0, armLz: 0.2, foreLx: -1.1, foreLz: -0.36, armRx: -2.7, armRy: 0, armRz: -0.2, foreRx: -1.1, foreRz: 0.36, spinex: -0.05 });
    else if (state.carry) Object.assign(out, HUG);
  }
  if (!move && !state.stance) {
    const turn = clamp(state.gaze || 0, -1.25, 1.25);
    out.spiney += turn * 0.28;
    out.heady += turn * 0.62;
    out.headx += clamp(state.nod || 0, -0.4, 0.35);
  }
  return out;
}

const at3 = new Vector3();
const frame = (out, name) => part.makeRotationFromEuler(angles.set(out[`${name}x`], out[`${name}y`], out[`${name}z`]));
export function footAt(out, s, spot) {
  at3.set(...spot).applyMatrix4(frame(out, `foot${s}`));
  at3.y -= LEG.shin;
  at3.applyMatrix4(frame(out, `shin${s}`));
  at3.y -= LEG.thigh;
  at3.applyMatrix4(frame(out, `leg${s}`));
  at3.x += (s == 'L' ? 1 : -1) * LEG.out;
  at3.applyMatrix4(frame(out, 'hips'));
  at3.x += out.hipX;
  at3.y += LEG.hip + out.hipY;
  at3.z += out.hipZ;
  return at3;
}

const LACES = [0, -0.06, 0.24];
export function meetBall(out, left, ball, weight) {
  if (weight < 0.01) return;
  const s = left ? 'L' : 'R', tilt = clamp(out.hipsx + out[`leg${s}x`] + out[`shin${s}x`] + out[`foot${s}x`], -0.2, 0.9), c = Math.cos(tilt), n = Math.sin(tilt), goal = { ...out };
  const [, up, along] = LACES, rise = up * c - along * n, reach = along * c + up * n;
  solveLeg(goal, left ? 1 : -1, [ball.x, Math.max(ball.y - 0.06 - rise, 0.2 + n * LEG.toe * 0.8), ball.z - ball.r - 0.17 - reach], tilt, 0.05);
  ['leg', 'shin', 'foot'].forEach((name) => ['x', 'y', 'z'].forEach((axis) => { const key = `${name}${s}${axis}`; out[key] = lerp(out[key], goal[key], weight); }));
}

function sole(out, s) {
  let low = 9;
  [LEG.toe, -HEEL].forEach((along) => {
    const { x, y } = footAt(out, s, [0, -LEG.ankle, along]);
    low = Math.min(low, out.rootY + x * Math.sin(out.rootR) + y * Math.cos(out.rootR));
  });
  return low;
}

export function settle(out, last, dt) {
  const upright = (1 - smooth(0.2, 0.6, Math.abs(out.rootR) + Math.max(0, Math.abs(out.hipsz) - 0.3))) * (1 - smooth(0.5, 1, Math.abs(out.hipsx + out.rootP)));
  let under = 0;
  ['L', 'R'].forEach((s) => {
    out[`shin${s}x`] = clamp(out[`shin${s}x`], 0, 2.4);
    out[`fore${s}x`] = clamp(out[`fore${s}x`], -2.5, 0.05);
    out[`leg${s}x`] = clamp(out[`leg${s}x`], -2.1, 1.2);
  });
  ['L', 'R'].forEach((s) => {
    let low = sole(out, s), bent = 0;
    const most = Math.min(1.3, last[s] + (dt > 0 ? dt * 24 : 9));
    for (let i = 0; i < 4 && low < -0.004 && upright > 0; i++) {
      const more = Math.min(clamp(-low / 0.55, 0.01, 0.5) * upright, most - bent, (out[`leg${s}x`] + 2.1) / 0.62, 2.4 - out[`shin${s}x`]);
      if (more < 0.002) break;
      bent += more;
      out[`leg${s}x`] -= more * 0.62;
      out[`shin${s}x`] = Math.min(2.4, out[`shin${s}x`] + more);
      out[`foot${s}x`] -= more * 0.38;
      low = sole(out, s);
    }
    last[s] = bent;
    out[`foot${s}x`] = clamp(out[`foot${s}x`], -0.8, 1.2);
    under = Math.min(under, low);
  });
  out.rootY -= under;
  return out;
}

export class Blend {
  constructor() {
    this.now = null;
    this.off = {};
    this.bent = { L: 0, R: 0 };
    this.age = 9;
    this.rate = 14;
  }

  apply(target, label, dt) {
    if (!this.now) { this.now = { ...target }; this.label = label; CHANNELS.forEach((key) => { this.off[key] = 0; }); return this.now; }
    if (label !== this.label) {
      this.rate = /kick|dive|slide|fall|head/.test(label) ? 26 : 14;
      CHANNELS.forEach((key) => { this.off[key] = this.now[key] - target[key]; });
      this.age = 0;
      this.label = label;
    }
    this.age += dt;
    const x = this.age * this.rate, left = Math.exp(-x) * (1 + x);
    CHANNELS.forEach((key) => { this.now[key] = target[key] + this.off[key] * left; });
    return settle(this.now, this.bent, dt);
  }
}
