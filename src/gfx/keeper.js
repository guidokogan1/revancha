import { Euler, Matrix4, Vector3 } from 'three';
import { clamp, lerp } from './core.js';
import { LEG, curve, solveLeg } from './motion.js';

const LIMB = { upper: 0.63, fore: 0.9 }, BALL = 0.42, FLOOR = 0.46, UP = 0.55;
const READY = [0.74, 1.72, 0.72], HUG = [0.4, 0.69, 0.84];
const body = new Matrix4(), part = new Matrix4(), turned = new Matrix4(), angles = new Euler(), from = new Vector3(), way = new Vector3(), x = new Vector3(), y = new Vector3(), z = new Vector3();
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

const spineOf = (out) => {
  body.makeRotationFromEuler(angles.set(out.hipsx, out.hipsy, out.hipsz, 'XYZ')).setPosition(out.hipX, LEG.hip + out.hipY, out.hipZ);
  part.makeRotationFromEuler(angles.set(out.spinex, out.spiney, out.spinez, 'XYZ')).setPosition(0, 0.15, 0);
  return body.multiply(part);
};

export function solveArm(out, side, hand, pole = [-side * 0.8, 0.6, 0.3], grow = 1) {
  const s = side > 0 ? 'L' : 'R', UPPER = LIMB.upper * grow, FORE = LIMB.fore * grow;
  way.set(hand[0] - side * 0.48, hand[1] - 1.11, hand[2]);
  const far = clamp(way.length(), 0.5, (UPPER + FORE) * 0.985);
  if (way.lengthSq() < 0.0001) way.set(0, -1, 0);
  way.normalize();
  const fold = Math.PI - Math.acos(clamp((UPPER * UPPER + FORE * FORE - far * far) / (2 * UPPER * FORE), -1, 1)), lead = Math.atan2(FORE * Math.sin(fold), UPPER + FORE * Math.cos(fold));
  z.set(...pole).addScaledVector(way, -z.dot(way));
  if (z.lengthSq() < 0.001) z.set(0, 0, 1);
  z.normalize();
  y.copy(way).negate();
  x.crossVectors(y, z);
  turned.makeBasis(x, y, z).multiply(part.makeRotationX(lead));
  angles.setFromRotationMatrix(turned, 'XYZ');
  out[`arm${s}x`] = angles.x > 1.7 ? angles.x - Math.PI * 2 : angles.x;
  out[`arm${s}y`] = angles.y;
  out[`arm${s}z`] = angles.z;
  out[`fore${s}x`] = -fold;
  out[`fore${s}y`] = out[`fore${s}z`] = 0;
}

export function plan(gap, height, at, ok) {
  const far = Math.abs(gap), kind = far > 1.35 ? 'dive' : !ok ? 'beaten' : height < 1.95 ? 'low' : height < 3 ? 'chest' : 'high';
  const fall = kind == 'dive' ? (0.13 + clamp(height, 0, 4) * 0.055) * (ok ? 1 : 0.8) : kind == 'high' ? 0.24 : 0.12;
  return { kind, at, fall, ok };
}

const restOf = ({ kind, ok }, held) => (kind == 'beaten' ? 0.9 : kind != 'dive' ? (held ? 0.24 : 0.1) : held ? 0.36 : ok ? 0.1 : 0.62);
export const saveTime = (save, held) => save.at + save.fall + restOf(save, held) + (save.kind == 'dive' ? UP : 0.34);

export function growOf({ t, save }, held) {
  if (save.kind != 'dive') return 1;
  const landed = save.at + save.fall, back = held ? smooth(save.at + 0.05, landed + 0.2, t) : save.ok ? smooth(landed + 0.12, landed + 0.5, t) : smooth(save.at - 0.02, save.at + 0.22, t);
  return 1 + 0.6 * smooth(0.25, 0.85, t / save.at) * (1 - back);
}

const LYING = { legLx: -0.95, legLz: 0.1, shinLx: 1.25, footLx: 0.6, legRx: -0.2, legRz: -0.05, shinRx: 0.5, footRx: 0.7 };
const FLYING = { legLx: -0.8, legLz: 0.22, shinLx: 1.35, footLx: 0.6, legRx: 0.2, legRz: -0.04, shinRx: 0.22, footRx: 0.95 };
const CURLED = { legLx: -1.5, legLz: 0.1, shinLx: 1.75, footLx: 0.4, legRx: -1.15, legRz: -0.05, shinRx: 1.5, footRx: 0.5 };
const swap = (name, side) => (side > 0 ? name : name.replace(/L(?=[xyz]$)|R(?=[xyz]$)/, (c) => (c == 'L' ? 'R' : 'L')));

function legs(out, pose, side, weight) {
  Object.entries(pose).forEach(([name, value]) => { const key = swap(name, side); out[key] = lerp(out[key], name.endsWith('z') ? value * side : value, weight); });
}

function stand(out, near, far, side) {
  solveLeg(out, side, [side * near[0], LEG.ankle + (near[1] || 0), near[2]], near[3] || 0, 0.3);
  solveLeg(out, -side, [-side * far[0], LEG.ankle + (far[1] || 0), far[2]], far[3] || 0, 0.3);
}

function stretch(out, move, held) {
  const { t, save, hit, side, moved } = move, { at, fall, ok } = save, u = clamp(t / at, 0, 1), reach = Math.max(side * hit[0], 0.2), tall = hit[1];
  const long = lerp(2.75, 3.3, smooth(1.2, 2.2, reach)), high = clamp(0.42 + tall * 0.54, FLOOR, 2.5), lean = clamp(Math.acos(clamp((tall - high) / long, -0.1, 0.9)), 0.4, 1.56), across = reach - long * Math.sin(lean);
  const landed = at + fall, up = landed + restOf(save, held), k = clamp((t - up) / UP, 0, 1), down = smooth(at, landed, t), after = Math.max(t - at, 0);
  const load = smooth(0, 0.3, u) * (1 - smooth(0.36, 0.7, u)), go = smooth(0.24, 1, u), spring = Math.pow(go, 0.8), slide = 0.3 * (1 - Math.exp(-after * 5));
  const thud = Math.sin(clamp((t - landed) / 0.16, 0, 1) * Math.PI) * 0.05;
  const hipY = lerp(lerp(1.5 - load * 0.4, high, spring), FLOOR, Math.pow(clamp((t - at) / fall, 0, 1), 1.7)) + thud;
  const rising = curve([[0, FLOOR], [0.36, 0.84], [0.68, 1.12], [1, 1.5]], k), tip = curve([[0, 1.46], [0.36, 0.72], [0.7, 0.16], [1, 0]], k);
  out.hipX = side * lerp(lerp(load * 0.32, across, go) + slide, 0, smooth(0.1, 1, k));
  out.hipY = (k > 0 ? rising : hipY) - LEG.hip;
  out.hipZ = lerp(-0.1, 0.24, go) * (1 - smooth(0.4, 1, k)) - 0.12 * smooth(0.4, 1, k);
  out.hipsz = -side * (k > 0 ? tip : lerp(lerp(0.05 + load * 0.2, lean, go), 1.46, down));
  out.hipsx = 0.22 * (1 - go) + curve([[0, 0], [0.4, 0.55], [0.75, 0.42], [1, 0.26]], k);
  out.spinex = lerp(0.24, -0.06, go) + (held ? 0.35 : 0.05) * down * (1 - k) + curve([[0, 0], [0.45, 0.42], [1, 0.26]], k);
  out.spinez = -side * lerp(0, 0.16, go) * (1 - down);
  out.spiney = side * (held ? -0.25 : ok ? -0.1 : -0.3) * down * (1 - smooth(0, 0.6, k));
  out.headx = lerp(-0.42, -0.3, go) + (held ? 0.04 : 0) * down * (1 - k) + (!ok ? 0.55 * smooth(landed + 0.08, landed + 0.3, t) * (1 - smooth(0.2, 0.7, k)) : 0) - 0.3 * smooth(0.3, 0.8, k);
  out.headz = side * 0.3 * go * (1 - smooth(0, 0.6, k)) * (ok ? 1 : 1 - down * 0.6);
  const drag = side * moved;
  stand(out, [lerp(0.5, 0.78, load) - drag, 0, 0.12, smooth(0.34, 0.62, u) * 0.8], [0.5 + drag, 0, -0.02, smooth(0.2, 0.45, u) * 0.6], side);
  const off = smooth(0.28, 0.8, u);
  legs(out, FLYING, side, off);
  legs(out, held ? CURLED : LYING, side, smooth(at, landed + (held ? 0.18 : 0), t));
  if (k > 0) {
    const flat = Object.fromEntries(['leg', 'shin', 'foot'].flatMap((name) => ['L', 'R'].flatMap((s) => ['x', 'y', 'z'].map((axis) => [name + s + axis, out[name + s + axis]]))));
    stand(out, [lerp(0.2, 0.5, k), lerp(0.1, 0, k), lerp(-0.5, 0.04, smooth(0.3, 1, k)), lerp(0.9, 0, smooth(0.45, 0.9, k))], [lerp(0.35, 0.5, k), 0, lerp(0.35, 0.02, smooth(0.5, 1, k))], side);
    const kept = 1 - smooth(0.1, 0.72, k);
    Object.entries(flat).forEach(([name, value]) => { out[name] = lerp(out[name], value, kept); });
  }
  const slap = ok ? 0 : Math.sin(clamp((t - landed - 0.2) / 0.3, 0, 1) * Math.PI);
  return { k, down: Math.max(down, smooth(0.4, 0.9, go) * (1 - smooth(0.8, 1.7, tall))) * (1 - k), open: smooth(0.16, 0.86, u), gather: held ? smooth(at + 0.04, landed + 0.12, t) : 0, loose: held ? 0 : ok ? smooth(at + 0.14, landed + 0.16, t) : smooth(at - 0.02, at + 0.14, t), slap, ready: smooth(0.35, 1, k) };
}

function near(out, move, held) {
  const { t, save, hit, side } = move, { at, fall, kind } = save, u = clamp(t / at, 0, 1), go = smooth(0.1, 1, u), up = at + fall + restOf(save, held), k = clamp((t - up) / 0.34, 0, 1), stay = go * (1 - smooth(0, 1, k));
  const lean = clamp(hit[0], -1.2, 1.2);
  if (kind == 'beaten') {
    const tall = move.away ? move.away[1] : hit[1], turn = smooth(at + 0.12, at + 0.6, t), throwOut = go * (1 - turn), sag = smooth(at + 0.3, at + 0.75, t) * (1 - smooth(0, 1, k));
    Object.assign(out, { hipX: side * 0.42 * throwOut, hipY: lerp(-0.28, lerp(-0.42, 0.12, smooth(2.6, 3.6, tall)), throwOut) + turn * 0.12 - sag * 0.12, hipZ: -0.12, hipsx: 0.24 - throwOut * 0.1 + sag * 0.2, hipsz: -side * 0.3 * throwOut, spinex: 0.22 - throwOut * 0.1 + sag * 0.3, spinez: -side * 0.34 * throwOut, headx: lerp(-0.4, -0.2, throwOut) + sag * 0.35, heady: side * (0.55 * throwOut + 0.5 * turn * (1 - sag)) });
    stand(out, [lerp(0.5, 0.86, throwOut), 0, 0.1], [0.5, 0.1 * throwOut, -0.06, throwOut * 0.7], side);
    return { k, open: go, gather: 0, loose: turn, slap: 0, ready: smooth(0, 1, k) };
  } else if (kind == 'low') {
    const drop = stay;
    Object.assign(out, { hipX: lean * 0.45 * drop, hipY: lerp(-0.28, -0.98, drop), hipZ: lerp(-0.14, -0.05, drop), hipsx: lerp(0.26, 0.36, drop), hipsz: -lean * 0.12 * drop, spinex: lerp(0.26, held ? 0.38 : 0.52, drop), headx: lerp(-0.42, -0.78, drop) });
    stand(out, [0.5, 0, lerp(0.02, 0.42, drop)], [lerp(0.5, 0.36, drop), 0.16 * drop, lerp(0.02, -0.72, drop), drop * 1.05], side);
  } else if (kind == 'chest') {
    const give = Math.sin(clamp((t - at) / 0.3, 0, 1) * Math.PI);
    Object.assign(out, { hipX: lean * 0.6 * stay, hipY: lerp(-0.28, -0.2, go) - give * 0.14, hipZ: -0.12 - give * 0.16, hipsx: lerp(0.26, 0.1, stay), hipsz: -lean * 0.14 * stay, spinex: 0.26 - stay * 0.1 + give * 0.16, spinez: -lean * 0.12 * stay, headx: -0.36 });
    stand(out, [0.5, 0, 0.12 + give * 0.05], [0.5, 0, -0.1], side);
  } else {
    const leave = Math.max(0.36, 1 - 0.24 / at), rise = u < leave ? 0 : t < at ? Math.sin(((u - leave) / (1 - leave)) * Math.PI / 2) : 1 - clamp((t - at) / fall, 0, 1) ** 2, lift = clamp(hit[1] - 3.35, 0.22, 1.25) * rise, dip = smooth(0, leave * 0.8, u) * (1 - smooth(leave * 0.8, leave * 1.2, u)) + Math.sin(clamp((t - at - fall) / 0.22, 0, 1) * Math.PI) * 0.7;
    Object.assign(out, { hipX: lean * 0.55 * stay, hipY: lerp(-0.26, -0.03, stay) - dip * 0.32 + lift, hipZ: -0.1 * (1 - rise), hipsx: 0.22 * (1 - rise) + dip * 0.12, hipsz: -lean * 0.2 * rise, spinex: 0.2 - rise * 0.3 + dip * 0.1, spinez: -lean * 0.16 * rise, headx: -0.45 });
    stand(out, [0.46, 0, 0.06], [0.46, 0, -0.06], side);
    legs(out, { legLx: -1.25, legLz: 0.1, shinLx: 1.6, footLx: 0.5, legRx: 0.1, legRz: -0.05, shinRx: 0.3, footRx: 0.95 }, side, smooth(0.02, 0.5, rise));
  }
  return { k, open: smooth(0.05, 0.85, u), gather: held ? smooth(at + 0.05, at + 0.3, t) : 0, loose: held ? 0 : smooth(at + 0.2, at + 0.5, t), slap: 0, ready: held ? 0 : smooth(0, 1, k) };
}

export function saving(out, move, held) {
  const { save, hit, side, t } = move, act = (save.kind == 'dive' ? stretch : near)(out, move, held), spine = spineOf(out).clone(), back = spine.clone().invert();
  const inside = (spot) => from.set(...spot).applyMatrix4(back).toArray(), chest = [0, 0.95, 0], target = inside(hit), aim = way.set(...mix(target, chest, 1)).sub(from.set(...target)).normalize().toArray();
  const past = save.at > 0 ? smooth(save.at, save.at + 0.14, t) * (save.ok && !held ? 0.3 : 0) : 0;
  [1, -1].forEach((s) => {
    const wide = Math.abs(target[1] - 1.11) > Math.abs(target[2]) ? [s * (0.24 + 0.2 * smooth(1.9, 2.5, target[1])), 0, -0.1] : [s * 0.27, 0, 0], grip = target.map((v, i) => v + aim[i] * (!save.ok ? 0.15 : BALL - 0.1) + wide[i]);
    grip[0] += side * past * 0.4;
    grip[1] += past * 0.5;
    if (save.kind == 'beaten' && move.away) {
      const high = clamp(move.away[1], 0.5, 3.7), reachTo = s == side ? [side * 2.6, 2.7 + (high - 2.1) * 1.5, 0.42] : [side * 0.9, clamp(high * 0.7 + 0.8, 1.2, 3.1), 0.8];
      grip.splice(0, 3, ...inside(reachTo));
    }
    let hand = mix(inside([s * READY[0], READY[1] + out.hipY + 0.28, READY[2] + out.hipZ]), grip, act.open);
    const flop = save.kind == 'dive' && !save.ok ? (s == side ? [side * 0.95, 2.3, 0.05] : [side * 0.42, 1.38, 0.92 + act.slap * 0.25]) : save.kind == 'dive' ? [s * 0.8, 1.42 + (s == side ? 0.2 : 0), 0.62 + (s == side ? 0 : act.slap * 0.4)] : save.kind == 'beaten' ? inside([s * 0.44 + out.hipX, 1.02 + out.hipY * 0.5, 0.42]) : [s * 0.72, 0.35, 0.72];
    hand = mix(hand, flop, act.loose);
    hand = mix(hand, [s * HUG[0], HUG[1], HUG[2]], act.gather);
    if (!held && act.k > 0) hand = mix(hand, inside([s * READY[0], READY[1] - 0.28 + out.hipY + 0.56, READY[2]]), act.ready);
    if (save.kind == 'dive' && act.k > 0 && !(held && s != side)) {
      const prop = Math.sin(clamp(act.k / 0.7, 0, 1) * Math.PI);
      hand = mix(hand, inside([side * 0.85 + (s == side ? 0 : -side * 0.7), 0.1, 0.55]), held ? prop * 0.35 : prop * 0.85);
    }
    const reach = Math.hypot(hand[0] - s * 0.48, hand[1] - 1.11, hand[2]) / ((LIMB.upper + LIMB.fore) * 0.985), grow = clamp(reach, 1, growOf(move, held));
    move.grow = { ...move.grow, [s > 0 ? 'L' : 'R']: grow };
    solveArm(out, s, hand, save.kind != 'dive' ? undefined : s == side ? mix([-s * 0.8, 0.6, 0.3], [s * 0.3, 0.6, -0.35], act.down) : [s * 0.5, 0.85, 0], grow);
    const leg = `leg${s > 0 ? 'L' : 'R'}x`;
    out[leg] = clamp(out[leg], -2.2, 1.2);
  });
  return out;
}
