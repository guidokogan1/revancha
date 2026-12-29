import { Euler, Quaternion } from 'three';
import { clamp, lerp } from './core.js';
import { CLIPS, CLIP_DATA } from './moves.js';
import { SPRINT } from './sprint.js';

export const JOINTS = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
const LEGS = 2.07, SWAP = JOINTS.map((name) => JOINTS.indexOf(name.replace(/([LR])$/, (side) => (side == 'L' ? 'R' : 'L')))), angles = new Euler(), a = new Quaternion(), b = new Quaternion();

let bytes;
const opened = {};
function open(name) {
  if (!bytes) { const text = atob(CLIP_DATA); bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i); }
  if (!opened[name]) {
    const [count, at] = CLIPS[name], whole = new Int16Array(bytes.buffer), split = at + count * 52;
    opened[name] = { count, turns: Float32Array.from(whole.subarray(at, split), (v) => v / 32767), places: Float32Array.from(whole.subarray(split, split + count * 3), (v) => v / 3000) };
  }
  return opened[name];
}

export function sample(name, frame, flip = false) {
  const { count, turns, places } = open(name), f = clamp(frame, 0, count - 1), i = Math.min(Math.floor(f), count - 2), k = f - i, sign = flip ? -1 : 1;
  const place = [0, 1, 2].map((axis) => lerp(places[i * 3 + axis], places[i * 3 + 3 + axis], k));
  place[0] *= sign;
  return { place, turns: JOINTS.map((_, j) => {
    const at = (i * 13 + (flip ? SWAP[j] : j)) * 4;
    a.fromArray(turns, at).slerp(b.fromArray(turns, at + 52), k);
    return new Quaternion(a.x, a.y * sign, a.z * sign, a.w);
  }) };
}

export function mix(one, two, k) {
  if (k <= 0) return one;
  if (k >= 1) return two;
  return { place: one.place.map((v, i) => lerp(v, two.place[i], k)), turns: one.turns.map((turn, i) => turn.clone().slerp(two.turns[i], k)) };
}

export function readTurn(out, name, turn) {
  angles.setFromQuaternion(turn, 'XYZ');
  const { x, y, z } = angles, half = (v) => v - Math.sign(v || 1) * Math.PI, over = Math.abs(half(x)) + Math.PI - Math.abs(y) + Math.abs(half(z)) < Math.abs(x) + Math.abs(y) + Math.abs(z);
  out[`${name}x`] = over ? half(x) : x;
  out[`${name}y`] = over ? Math.sign(y || 1) * Math.PI - y : y;
  out[`${name}z`] = over ? half(z) : z;
}

export function wearClip(out, { place, turns }) {
  JOINTS.forEach((name, i) => readTurn(out, name, turns[i]));
  out.hipX = place[0];
  out.hipY = place[1] - LEGS;
  out.hipZ = place[2];
  return out;
}

export function turnOf(out, name, into = new Quaternion()) { return into.setFromEuler(angles.set(out[`${name}x`], out[`${name}y`], out[`${name}z`], 'XYZ')); }

let laps;
export const SPRINT_STRIDE = SPRINT.stride;
export function sprintAt(turn) {
  const { steps } = SPRINT;
  if (!laps) { const text = atob(SPRINT.data), raw = Uint8Array.from(text, (c) => c.charCodeAt(0)), whole = new Int16Array(raw.buffer), split = steps * 52; laps = { turns: Float32Array.from(whole.subarray(0, split), (v) => v / 32767), places: Float32Array.from(whole.subarray(split), (v) => v / 3000) }; }
  const f = (turn - Math.floor(turn)) * steps, i = Math.floor(f) % steps, j = (i + 1) % steps, k = f - Math.floor(f);
  return {
    place: [0, 1, 2].map((axis) => lerp(laps.places[i * 3 + axis], laps.places[j * 3 + axis], k)),
    turns: JOINTS.map((_, n) => new Quaternion().fromArray(laps.turns, (i * 13 + n) * 4).slerp(b.fromArray(laps.turns, (j * 13 + n) * 4), k)),
  };
}
