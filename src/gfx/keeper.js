import { Matrix4, Quaternion, Vector3, Euler } from 'three';
import { ROUND, clamp, lerp } from './core.js';
import { LEG } from './motion.js';
import { mix, readTurn, sample, turnOf, wearClip } from './clips.js';

const LIMB = { upper: 0.66, fore: 0.9 }, SOCKET = [0.45, 1], BALL = ROUND / 1.2;
const body = new Matrix4(), part = new Matrix4(), turned = new Matrix4(), angles = new Euler(), way = new Vector3(), x = new Vector3(), y = new Vector3(), z = new Vector3();
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const spineOf = (out) => {
  body.makeRotationFromEuler(angles.set(out.hipsx, out.hipsy, out.hipsz, 'XYZ')).setPosition(out.hipX, LEG.hip + out.hipY, out.hipZ);
  part.makeRotationFromEuler(angles.set(out.spinex, out.spiney, out.spinez, 'XYZ')).setPosition(0, 0.15, 0);
  return body.multiply(part);
};

export function solveArm(out, side, hand, pole = [-side * 0.8, 0.6, 0.3]) {
  const s = side > 0 ? 'L' : 'R', { upper, fore } = LIMB;
  way.set(hand[0] - side * SOCKET[0], hand[1] - SOCKET[1], hand[2]);
  const far = clamp(way.length(), 0.5, (upper + fore) * 0.985);
  if (way.lengthSq() < 0.0001) way.set(0, -1, 0);
  way.normalize();
  const fold = Math.PI - Math.acos(clamp((upper * upper + fore * fore - far * far) / (2 * upper * fore), -1, 1)), lead = Math.atan2(fore * Math.sin(fold), upper + fore * Math.cos(fold));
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

const TAKES = {
  dive: { frames: [6, 24, 37, 48, 70, 89], spans: [0.42, 0.3, 0.5, 0.42] },
  block: { frames: [3, 20, 25, 36, 50, 70], spans: [0.2, 0.26, 0.42, 0.45] },
  above: { frames: [3, 19, 31, 38, 48, 56], spans: [0.38, 0.2, 0.3, 0.2] },
  chest: { frames: [0, 10, 14, 20, 28, 38], spans: [0.12, 0.18, 0.26, 0.28] },
  scoop: { frames: [5, 19, 24, 30, 40, 52], spans: [0.16, 0.2, 0.32, 0.3] },
  tip: { frames: [3, 15, 28, 40, 66, 80], spans: [0.4, 0.35, 0.7, 0.4] },
};
const FLIGHT = { root: 3.17, arm: 2.68, height: 2.92 }, SMOTHER = { root: 1.53, arm: 1.44, height: 0.58 };

export function plan(gap, height, at, ok, passed) {
  const kind = Math.abs(gap) > 1.35 ? 'dive' : !ok && passed ? 'beaten' : height < 1.6 ? 'low' : height < 3.4 ? 'chest' : 'high';
  return { kind, at, ok };
}

const takeOf = ({ save, hit, away }) => {
  if (save.kind == 'dive') return ['dive', 'block', 1 - smooth(0.5, 2.7, hit[1])];
  if (save.kind == 'beaten') return [(away || hit)[1] < 2 ? 'block' : 'tip', null, 0];
  return [{ low: 'scoop', chest: 'chest', high: 'above' }[save.kind], null, 0];
};
const spansOf = (move) => {
  const [one, two, k] = takeOf(move), rest = move.save.ok ? 0 : 0.35;
  return TAKES[one].spans.map((v, i) => (two ? lerp(v, TAKES[two].spans[i], k) : v) + (i == 1 ? rest : 0));
};

export function phaseOf(move) {
  const { t, save, after = 0 } = move;
  if (t < save.at) return t / save.at;
  let left = after, phase = 1;
  for (const span of spansOf(move)) { if (left < span) return phase + left / span; left -= span; phase++; }
  return phase;
}
export const saveOver = (move) => phaseOf(move) >= 5;

const frameAt = (name, phase, at) => {
  const { frames } = TAKES[name], i = Math.min(Math.floor(phase), 4), from = i ? frames[i] : Math.max(frames[0], Math.min(frames[1] - 9, frames[1] - at * 58));
  return lerp(from, frames[i + 1], phase - i);
};

const upper = new Vector3(), lower = new Vector3(), bend = new Vector3(), goal = new Vector3(), twist = new Quaternion();
export function bringHand(out, side, spot, weight) {
  if (weight < 0.01) return;
  const s = side > 0 ? 'L' : 'R', arm = turnOf(out, `arm${s}`), fore = turnOf(out, `fore${s}`);
  upper.set(0, -LIMB.upper, 0);
  lower.set(0, -LIMB.fore, 0).applyQuaternion(fore);
  goal.set(spot[0] - side * SOCKET[0], spot[1] - SOCKET[1], spot[2]).sub(bend.copy(upper).add(lower).applyQuaternion(arm)).multiplyScalar(weight).add(bend);
  const far = clamp(goal.length(), 0.5, (LIMB.upper + LIMB.fore) * 0.985), fold = Math.PI - Math.acos(clamp((LIMB.upper ** 2 + LIMB.fore ** 2 - far * far) / (2 * LIMB.upper * LIMB.fore), -1, 1));
  bend.crossVectors(upper, lower);
  if (bend.lengthSq() < 0.0004) bend.set(-1, 0, 0);
  twist.setFromAxisAngle(bend.normalize(), fold - upper.angleTo(lower));
  fore.premultiply(twist);
  lower.applyQuaternion(twist).add(upper).applyQuaternion(arm).normalize();
  arm.premultiply(twist.setFromUnitVectors(lower, goal.normalize()));
  readTurn(out, `arm${s}`, arm);
  readTurn(out, `fore${s}`, fore);
}

const JOINED = [[0, 1.55, 0], [0, 0, 0]];
function ashore(out) {
  const frame = spineOf(out);
  let low = 9;
  JOINED.forEach((spot, i) => { low = Math.min(low, x.set(...spot).applyMatrix4(frame).y - (i ? 0.38 : 0.45)); });
  [1, -1].forEach((side) => {
    const s = side > 0 ? 'L' : 'R', elbow = x.set(0, -LIMB.upper, 0).applyQuaternion(turnOf(out, `arm${s}`)).clone().add(new Vector3(side * SOCKET[0], SOCKET[1], 0)), hand = new Vector3(0, -LIMB.fore, 0).applyQuaternion(turnOf(out, `fore${s}`)).applyQuaternion(turnOf(out, `arm${s}`)).add(elbow);
    low = Math.min(low, elbow.applyMatrix4(frame).y - 0.12, hand.applyMatrix4(frame).y - 0.1);
  });
  if (low < 0) out.hipY -= low;
  return out;
}

export function saving(out, move, held) {
  const { save, hit, side, away, gap = hit[0] } = move, phase = phaseOf(move), [one, two, low] = takeOf(move), dive = save.kind == 'dive', flip = side > 0;
  const lead = sample(one, frameAt(one, phase, save.at), flip), pose = two ? mix(lead, sample(two, frameAt(two, phase, save.at), flip), low) : lead;
  wearClip(out, pose);
  const flying = smooth(0.25, 1, phase) * (1 - smooth(1, 2, phase)), go = smooth(0.05, 1, phase), reach = Math.abs(gap);
  let across, ahead = pose.place[2] * 0.32;
  if (dive) {
    const root = lerp(FLIGHT.root, SMOTHER.root, low), arm = lerp(FLIGHT.arm, SMOTHER.arm, low), stretch = clamp((reach - arm) / root, 0.16, 1.7), extra = clamp(reach - arm - stretch * root, -0.9, 0.7);
    const gone = Math.abs(pose.place[0]), past = Math.max(0, gone - root);
    across = side * (stretch * (Math.min(gone, root) + past * 0.5) + extra * go);
    out.hipY += clamp(hit[1] - lerp(FLIGHT.height, SMOTHER.height, low), -0.35, 1.5) * flying;
  } else if (save.kind == 'beaten') across = pose.place[0] * (one == 'block' ? 0.7 : 1);
  else {
    const rest = { low: -0.45, chest: -0.2, high: -1.05 }[save.kind];
    across = pose.place[0] + (gap - (flip ? -rest : rest)) * go;
    if (save.kind == 'high' && out.hipY > -0.12) out.hipY = -0.12 + (out.hipY + 0.12) * clamp((hit[1] - 3.9) / 1.15, 0.05, 1.25);
  }
  move.path = [across, ahead];
  out.hipX = out.hipZ = 0;
  out.hipY = Math.max(out.hipY, 0.44 - LEG.hip);
  if (save.kind == 'beaten') return ashore(out);
  const reachIn = smooth(0.12, 0.97, phase), letGo = held ? 1 - smooth(1.6, 2.4, phase) : 1 - smooth(1.05, 1.7, phase), weight = reachIn * letGo;
  if (weight < 0.01) return ashore(out);
  const inside = spineOf(out).clone().invert(), target = way.set(gap - across, hit[1], Math.max(hit[2] - ahead, 0.35)).applyMatrix4(inside).clone();
  const aim = new Vector3(0, 1.05, 0).sub(target).normalize(), beside = Math.abs(aim.x) > 0.75 ? [0, 1, 0] : [1, 0, 0], short = save.ok ? BALL * 0.75 : 0.2;
  [1, -1].forEach((s) => {
    const sign = beside[0] ? s : s * side;
    bringHand(out, s, [target.x + aim.x * short + beside[0] * sign * BALL * 0.85, target.y + aim.y * short + beside[1] * sign * BALL * 0.85, target.z + aim.z * short], weight);
  });
  return ashore(out);
}
