import * as T from 'three';
import { Player } from '../src/gfx/players.js';
import { phaseOf } from '../src/gfx/keeper.js';
import { BONES, REGION, MOODS, LOOKS, faceSheet, browsOf, lidsOf, kindOf, LOOK } from './figura.js';

const shirts = new Map(), DIGIT = { 1: [[[-14, -34], [6, -56], [4, 56]], [[-20, 56], [28, 54]]], 3: [[[-26, -50], [22, -54], [-4, -12], [26, 6], [24, 42], [-2, 56], [-30, 44]]], 4: [[[16, 58], [12, -56], [-32, 20], [34, 16]]], 7: [[[-30, -48], [32, -54], [4, 6], [-6, 58]], [[-18, 4], [24, 0]]], 9: [[[24, -30], [4, -54], [-22, -40], [-24, -14], [0, 0], [24, -14], [24, -34], [22, 20], [6, 56]]] };
function brush(c, number, x, y, size, ink) {
  const list = String(number).split('');
  list.forEach((digit, n) => (DIGIT[digit] || DIGIT[7]).forEach((line, k) => {
    for (let pass = 0; pass < 7; pass++) {
      c.beginPath(); c.strokeStyle = ink; c.globalAlpha = pass ? 0.55 : 1; c.lineCap = c.lineJoin = 'round'; c.lineWidth = (pass ? 5 : 19) * size;
      const off = pass ? Math.sin(pass * 9.1 + k) * 9 : 0, lay = (n - (list.length - 1) / 2) * 74, at = ([a, b], i) => [x + (a + lay + off + Math.sin(i * 7 + pass * 3) * 1.8) * size, y + (b + Math.cos(i * 5 + pass * 4 + digit) * 2.2 + (pass ? off * 0.4 : 0)) * size];
      line.forEach((point, i) => { const [a, b] = at(point, i); if (i) c.lineTo(a, b); else c.moveTo(a, b); }); c.stroke();
    }
  }));
  c.globalAlpha = 1;
}
function mend(c, x, y, w, h, hue, turn) {
  c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = hue; c.beginPath(); [[-w, -h * 0.9], [-w * 0.2, -h], [w * 0.95, -h * 0.85], [w, h * 0.3], [w * 0.9, h], [-w * 0.4, h * 0.9], [-w * 0.95, h]].forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fill();
  c.strokeStyle = '#1d1712'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 18; i++) { const t = i / 18, s = Math.floor(t * 4), u = t * 4 - s, [a, b] = [[-w + 2 * w * u, -h], [w, -h + 2 * h * u], [w - 2 * w * u, h], [-w, h - 2 * h * u]][s], out = s % 2 ? [9, Math.sin(i * 5) * 3] : [Math.sin(i * 5) * 3, 9]; c.beginPath(); c.moveTo(a - out[0], b - out[1]); c.lineTo(a + out[0], b + out[1]); c.stroke(); }
  c.restore();
}
function print(kit, number) {
  const key = JSON.stringify([kit, number, LOOK.pixel]);
  if (shirts.has(key)) return shirts.get(key);
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), { pixel } = LOOK; canvas.width = 1024; canvas.height = 512;
  [0, 512].forEach((x0, back) => {
    c.save(); c.translate(x0, 0); c.beginPath(); c.rect(0, 0, 512, 512); c.clip(); c.fillStyle = kit.shirt; c.fillRect(0, 0, 512, 512); c.fillStyle = kit.stripe;
    if (kit.design == 'stripes') [-2, -1, 0, 1, 2].forEach((i) => c.fillRect(256 + i * 104 - 26, 0, 52, 512));
    if (kit.design == 'half') c.fillRect(back ? 0 : 256, 0, 256, 512);
    if (kit.design == 'sash') { c.save(); c.translate(256, 256); c.rotate(back ? -0.75 : 0.75); c.fillRect(-48, -500, 96, 1000); c.restore(); }
    if (kit.design == 'hoop') c.fillRect(0, 160, 512, 170);
    const mark = pixel ? 1.5 : 2.1; if (back || !pixel) { if (pixel) { c.lineJoin = 'round'; } brush(c, number, 256, back ? 236 : 246, back ? mark * 1.1 : mark * 0.86, kit.ink); }
    if (!pixel && !back) mend(c, 356, 392, 40, 36, kit.patch || '#8a6a3c', 0.2);
    if (!pixel && back) { mend(c, 168, 428, 34, 30, kit.patch || '#8a6a3c', -0.3); }
    if (!pixel) [[180, 420], [330, 120], [120, 200]].forEach(([x, y], i) => { c.fillStyle = '#120d0a'; c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28, r = (i + back) % 3 ? 7 + 9 * Math.abs(Math.sin(k * 3 + i)) : 0; c.lineTo(x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 0.8); } c.fill(); });
    c.restore();
  });
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; shirts.set(key, map);
  return map;
}

export class Muneco extends Player {
  constructor(look, kit, number, keeper = false, fine = true) {
    super({ seed: 11, face: 0, beard: 0, boots: kit.boots, ...look, beard3: (look.face3 || {}).beard || 0 }, kit, number, keeper, fine);
    this.group.scale.setScalar(1.2);
    this.body.material.transparent = false;
    this.lazy = 0;
    this.sunk = 0;
    this.squash = { v: 0, x: 0 };
  }
  dress(look, kit, number) {
    const { tones } = this.body.material, set = (name, hex) => tones.uTone.value[REGION[name]].set(hex);
    Object.entries({ skin: look.skin, hair: look.hair, shirt: kit.shirt, trim: kit.trim, shorts: kit.shorts, hem: kit.hem || kit.trim, socks: kit.socks, boots: look.boots || kit.boots, sole: kit.sole || '#ffffff', laces: kit.laces || '#d8cdb4', glove: '#b98a4a', band: kit.band || '#ffffff', eye: look.brow || look.hair }).forEach(([name, hex]) => set(name, hex));
    tones.uSleeve.value.set(kit.sleeve || kit.shirt);
    tones.uKit.value = print(kit, number);
const { iris = '#7a4a22', wide = 47, tall = 56, gap = 62, lid = 0.1, lash = 0, freckles = 0, blush = 0.8, stubble = 0, mouth, skew } = look.face3 || {}, skin = new T.Color(look.skin);
    tones.uFace.value = faceSheet({ mouth, skew, skin: look.skin });
    tones.uIris.value.set(iris); { const { thick = 0.09, long = 0.25 } = look.shape || {}; tones.uMark.value.set(thick, long); }
    tones.uEyes.value.set(wide / 47, tall / 56, (gap - 62) * 0.004);
    tones.uFace3.value.set(blush, freckles, stubble);
    tones.uAccent.value.set(kit.sole || '#ffffff');
    tones.uShort.value = kindOf(look.style);
    tones.uTone.value[REGION.lid].copy(skin).multiply(new T.Color(0.95, 0.84, 0.82));
    tones.uTone.value[REGION.gum].set(lash ? '#120a12' : '#22141a');
    this.droop = lid;
  }
  pose(state, dt, now) {
    super.pose(state, dt, now);
    this.bones.foreL.position.y = this.bones.foreR.position.y = -0.66;
    this.emote(state.face);
    if (LOOK.pixel) { this.bones.head.scale.setScalar(0.66); this.bones.footL.scale.setScalar(0.8); this.bones.footR.scale.setScalar(0.8); }
    const s = this.squash; s.v += (-s.x * 420 - s.v * 17) * Math.min(dt, 0.03); s.x += s.v * Math.min(dt, 0.03);
    const size = 1.2 * (this.big || 1);
    const slim = LOOK.pixel ? 0.92 : 1, tall = LOOK.pixel ? 1.05 : 1; this.group.scale.set(size * slim * (1 - s.x * 0.5), size * tall * (1 + s.x), size * slim * (1 - s.x * 0.5));
  }
  bump(power) { this.squash.v -= power; }
  settle(face) { for (let i = 0; i < 9; i++) this.emote(face); }
  fade(to, by) { const { material } = this.body; material.opacity += (to - material.opacity) * Math.min(1, by); if (Math.abs(to - material.opacity) < 0.02) material.opacity = to; const clear = material.opacity < 0.98; if (material.transparent !== clear) { material.transparent = clear; material.needsUpdate = true; } this.body.visible = material.opacity > 0.03; this.shell.visible = this.body.visible && clear; this.body.renderOrder = clear ? 2 : 0; this.body.castShadow = material.opacity > 0.3; }
  lowest() {
    const { position, skinIndex } = this.body.geometry.attributes, step = Math.max(1, Math.floor(position.count / 420)), at = new T.Vector3(), ends = [new T.Vector3(0, 9, 0), new T.Vector3(0, 9, 0)];
    this.group.updateMatrixWorld(true);
    for (let i = 0; i < position.count; i += step) {
      const end = ends[+/leg|shin|foot|hips/.test(BONES[skinIndex.getX(i)][0])];
      if (this.body.getVertexPosition(i, at).applyMatrix4(this.body.matrixWorld).y < end.y) end.copy(at);
    }
    return ends;
  }
  ground() {}
  wear(pose, now) {
    const step = Math.min(0.05, Math.max(0, now - (this.then ?? now)));
    super.wear(pose, now);
    this.land(step);
  }
  land(step) {
    const { move } = this, phase = move && move.k == 'dive' && move.save ? phaseOf(move) : 0, part = Math.min(1, Math.max(0, (phase - 1.45) / 0.45)) * Math.min(1, Math.max(0, (5 - phase) / 0.3)), ease = step ? 1 - Math.exp(-step * 26) : 1;
    if (!part) { this.sunk = 0; this.leaned = null; return; }
    const [top, feet] = this.lowest(), up = new T.Vector3(0, 1, 0).transformDirection(this.bones.spine.matrixWorld).y, lying = 1 - T.MathUtils.smoothstep(Math.abs(up), 0.45, 0.85);
    const along = top.clone().sub(feet), lift = along.y, far = Math.hypot(along.x, along.z);
    const turn = far > 0.6 ? Math.min(0.6, Math.max(-0.6, Math.atan2(lift, far))) * lying * part : 0;
    const axis = far > 0.6 ? new T.Vector3(-along.z, 0, along.x).divideScalar(far).multiplyScalar(-turn).applyQuaternion(this.group.quaternion.clone().invert()) : new T.Vector3();
    this.leaned = (this.leaned || new T.Vector3()).lerp(axis, ease);
    const angle = this.leaned.length();
    if (angle > 0.001) this.tilt.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(this.leaned.clone().divideScalar(angle), angle));
    const low = Math.min(1.4, Math.max(-0.4, Math.min(...this.lowest().map((end) => end.y)))) * part;
    this.sunk += (low - this.sunk) * ease;
    this.tilt.position.y -= this.sunk / this.group.scale.y;
  }
  delight() { super.delight(); this.settle('joy'); }
  grip(seat, radius, weight, most = 0.66) {
    const { spine } = this.bones, down = new T.Vector3(0, -1, 0), ball = spine.worldToLocal(seat.clone());
    [['L', 1], ['R', -1]].forEach(([name, side]) => {
      const arm = this.bones[`arm${name}`], fore = this.bones[`fore${name}`], lower = 0.9, away = new T.Vector3(side * 0.86, -0.4, -0.3).normalize().multiplyScalar((radius + 0.13) / this.group.scale.x);
      const to = ball.clone().add(away).sub(arm.position), upper = Math.min(most, Math.max(0.66, to.length() - lower + 0.02)), far = Math.min(to.length(), upper + lower - 0.02), way = to.clone().normalize(), along = (upper * upper - lower * lower + far * far) / (2 * far), out = Math.sqrt(Math.max(0, upper * upper - along * along));
      const pole = new T.Vector3(side, -0.7, -0.35); pole.addScaledVector(way, -pole.dot(way)).normalize();
      const elbow = way.clone().multiplyScalar(along).addScaledVector(pole, out), hand = way.multiplyScalar(far).sub(elbow).normalize();
      const turn = new T.Quaternion().setFromUnitVectors(down, elbow.normalize()), bend = turn.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(down, hand));
      arm.quaternion.slerp(turn, weight);
      fore.quaternion.slerp(bend, weight);
      fore.position.y = -0.66 - (upper - 0.66) * weight;
    });
    this.group.updateMatrixWorld(true);
  }
  meet(ball, radius, weight, ok) {
    const { group, bones } = this;
    group.updateMatrixWorld(true);
    const skull = bones.head.localToWorld(new T.Vector3(0, 0.52, 0)), gap = skull.clone().sub(ball), room = 0.84 + radius;
    if (ok && gap.length() < room) { gap.y = Math.min(gap.y, 0.25); if (gap.lengthSq() < 0.01) gap.set(-Math.sin(this.face), 0, -Math.cos(this.face)); const push = gap.clone().setLength(room - Math.min(room, skull.distanceTo(ball))).multiplyScalar(weight * 1.1); push.y = Math.max(push.y, -0.5); group.position.add(push); group.updateMatrixWorld(true); }
    this.grip(ball, radius, weight, ok ? 1.5 : 0.95);
  }
  glare() { this.settle('grit'); this.bones.head.rotation.x += 0.08; }
  emote(face) {
    const { tones } = this.body.material, m = Object.fromEntries(MOODS.map((name, i) => [name, tones.uMood.value[i]])), pick = face || (m.laugh > 0.25 || m.smile > 0.8 ? 'joy' : m.shout > 0.3 ? 'shout' : m.grit > 0.12 || m.angry > 0.3 ? 'grit' : m.awe > 0.3 ? 'awe' : m.frown > 0.3 || m.sad > 0.4 ? 'sad' : m.grin > 0.12 ? 'smile' : 'calm');
    const [spin, lift] = browsOf(pick), brow = tones.uBrow.value; brow.x += (spin - brow.x) * 0.35; brow.y += (lift - brow.y) * 0.35;
    const blink = m.blink > 0.55 && pick != 'joy', [top, low, slant, arch] = lidsOf(blink ? 'blink' : pick), lid = tones.uLid.value, ease = 0.45, drop = blink || pick == 'joy' || pick == 'awe' ? 0 : this.droop * 1.3;
    lid.x += (top - drop - lid.x) * ease; lid.y += (low - lid.y) * ease; lid.z += (slant - lid.z) * ease; lid.w += (arch - lid.w) * ease;
    tones.uLook.value = LOOKS.indexOf(pick);
  }
}
