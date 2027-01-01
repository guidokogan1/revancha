import * as T from 'three';
import { Player } from '../src/gfx/players.js';
import { phaseOf } from '../src/gfx/keeper.js';
import { BONES, REGION, MOODS, LOOKS, faceSheet, browsOf, lidsOf, mawOf, muzzleOf, kindOf, LOOK } from './figura.js';

import { GESTOS, PART, SHIFT, materia } from './barrio.js';

const shirts = new Map(), DIGIT = { 2: [[[-26, -40], [-6, -56], [20, -46], [22, -18], [-28, 54]], [[-28, 54], [30, 52]]], 5: [[[28, -52], [-22, -52], [-24, -8]], [[-24, -8], [10, -14], [28, 10], [18, 46], [-8, 56], [-30, 44]]], 6: [[[22, -50], [-6, -40], [-26, 6], [-22, 42], [2, 56], [26, 38], [18, 6], [-6, 0], [-24, 16]]], 8: [[[0, -6], [-22, -24], [-14, -50], [14, -50], [22, -24], [0, -6]], [[0, -6], [-28, 18], [-18, 50], [16, 50], [28, 18], [0, -6]]], 1: [[[-14, -34], [6, -56], [4, 56]], [[-20, 56], [28, 54]]], 3: [[[-26, -50], [22, -54], [-4, -12], [26, 6], [24, 42], [-2, 56], [-30, 44]]], 4: [[[16, 58], [12, -56], [-32, 20], [34, 16]]], 7: [[[-30, -48], [32, -54], [4, 6], [-6, 58]], [[-18, 4], [24, 0]]], 9: [[[24, -30], [4, -54], [-22, -40], [-24, -14], [0, 0], [24, -14], [24, -34], [22, 20], [6, 56]]] };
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
    c.restore();
  });
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; shirts.set(key, map);
  return map;
}

const SHOWN = 420;

export class Muneco extends Player {
  constructor(look, kit, number, keeper = false, fine = true) {
    super({ seed: 11, face: 0, beard: 0, boots: kit.boots, dorsal: number, ...look, beard3: (look.face3 || {}).beard || 0 }, kit, number, keeper, fine);
    this.group.scale.setScalar(1.2);
    this.body.material.transparent = false;
    this.lazy = 0;
    this.big = look.alto || 1;
    this.athlete = true;
    this.sunk = 0;
    this.squash = { v: 0, x: 0 };
    if (look.barrio && !LOOK.pixel) this.detail(fine);
  }
  detail(fine) {
    const { geometry } = this.body, { parts } = geometry.userData, at = new T.Vector3();
    this.body.onBeforeRender = this.shell.onBeforeRender = (renderer, _scene, camera) => {
      const tall = (renderer.domElement.height * 5) / (2 * camera.position.distanceTo(this.group.getWorldPosition(at)) * Math.tan((camera.fov * Math.PI) / 360));
      this.close = fine && tall > SHOWN; geometry.setDrawRange(...parts[this.close ? 'full' : 'mid']);
    };
  }
  dress(look, kit, number) {
    if (look.barrio && !LOOK.pixel) { this.model(look); return; }
    const { tones } = this.body.material, set = (name, hex) => tones.uTone.value[REGION[name]].set(hex);
    Object.entries({ skin: look.skin, hair: look.hair, shirt: kit.shirt, trim: kit.trim, shorts: kit.shorts, hem: kit.hem || kit.trim, socks: kit.socks, boots: look.boots || kit.boots, sole: kit.sole || '#ffffff', laces: kit.laces || '#d8cdb4', glove: '#b98a4a', band: kit.band || '#ffffff', eye: look.brow || look.hair }).forEach(([name, hex]) => set(name, hex));
    tones.uSleeve.value.set(kit.sleeve || kit.shirt);
    tones.uKit.value = print(kit, number);
const { iris = '#7a4a22', wide = 47, tall = 56, gap = 62, lid = 0.1, lash = 0, freckles = 0, blush = 0.8, stubble = 0, mouth, skew } = look.face3 || {}, skin = new T.Color(look.skin);
    tones.uFace.value = faceSheet({ mouth, skew, skin: look.skin });
    tones.uIris.value.set(iris); { const { thick = 0.09, long = 0.25 } = look.shape || {}; if (LOOK.pixel) tones.uMark.value.set(thick, long); else tones.uMark.value.set((look.face3 || {}).tilt || 0, (look.face3 || {}).skewBrow || 0); }
    tones.uEyes.value.set(wide / (LOOK.pixel ? 47 : 43), tall / (LOOK.pixel ? 56 : 48), (gap - 62) * 0.004); this.wide = mouth || 1; tones.uLips.value = (look.face3 || {}).lips || 1;
    if (!LOOK.pixel) { tones.uMuzzle.value.fromArray(muzzleOf({ ...look, beard3: (look.face3 || {}).beard || 0 })); tones.uTone.value[REGION.lips].copy(skin).multiply(lash ? new T.Color(0.86, 0.42, 0.42) : new T.Color(0.82, 0.5, 0.47)); }
    tones.uFace3.value.set(blush, freckles, stubble);
    tones.uAccent.value.set(kit.sole || '#ffffff');
    tones.uShort.value = kindOf(look.style);
    tones.uTone.value[REGION.lid].copy(skin).multiply(new T.Color(1, 0.94, 0.92));
    tones.uTone.value[REGION.gum].set(lash ? '#120a12' : '#22141a');
    this.droop = lid;
  }
  pose(state, dt, now) {
    this.party = !LOOK.pixel && !!state.cheer;
    super.pose(state, dt, now);
    this.bones.foreL.position.y = this.bones.foreR.position.y = -0.66;
    this.emote(state.face);
    if (LOOK.pixel) { this.bones.head.scale.setScalar(0.66); this.bones.footL.scale.setScalar(0.8); this.bones.footR.scale.setScalar(0.8); }
    const s = this.squash; s.v += (-s.x * 420 - s.v * 17) * Math.min(dt, 0.03); s.x += s.v * Math.min(dt, 0.03);
    const size = 1.2 * (this.big || 1);
    const slim = LOOK.pixel ? 0.92 : 1, tall = LOOK.pixel ? 1.05 : 1; this.group.scale.set(size * slim * (1 - s.x * 0.5), size * tall * (1 + s.x), size * slim * (1 - s.x * 0.5));
  }
  viste(look, kit, number) { if (this.barrio) this.tinte(look); else this.dress(look, kit, number); }
  tinte(look) {
    const { tones } = this.body.material; Object.entries({ skin: '#d68b59', hair: '#4a3026', knit: '#b8362c', rib: '#f0e0c4', digit: '#f6e8ce', felt: '#262b40', sock: '#ecdcc0', boot: '#4a2c20', sole: '#33201a', stud: '#7a4a30', lace: '#e2cda6', eye: '#120d0c', arc: '#120d0c', brow: '#422b22', maw: '#5e1512', teeth: '#f6ead2', cap: '#e3a72b', glove: '#efe3c8', strap: '#2b2a38', ...look.ropa }).forEach(([name, hex]) => PART[name] != null && tones.uTone.value[PART[name]].set(hex));
    tones.uSecond.value.set((look.ropa || {}).raya || '#b3271f'); tones.uDraw.value = (look.ropa || {}).dibujo || 0; tones.uDye.value.set((look.ropa || {}).tinte || '#ffffff');
  }
  model(look) {
    this.barrio = true; this.body.material.dispose(); this.shell.material.dispose();
    const material = (this.body.material = materia()), { tones } = material, shell = (this.shell.material = materia(tones)); Object.assign(shell, { transparent: true, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6 });
    this.tinte(look); tones.uCheek.value.set((look.ropa || {}).cachete || '#c45f35'); tones.uFreckle.value = look.pecas || 0; this.lips3 = (look.cara || {}).boca || 1; tones.uFit.value = this.body.geometry.userData.fit;
    const { skeleton } = this.body; [['arm', 'arm fore'], ['leg', 'leg shin foot']].forEach(([key, list]) => [['L', 1], ['R', -1]].forEach(([n, s]) => { const [x, y] = SHIFT[key]; this.bones[key + n].position.x += x * s; this.bones[key + n].position.y += y; list.split(' ').forEach((name) => skeleton.boneInverses[skeleton.bones.indexOf(this.bones[name + n])].multiply(new T.Matrix4().makeTranslation(-x * s, -y, 0))); }));
    this.mienNow = null; this.droop = 0;
  }
  gesture(name, m) {
    const { tones } = this.body.material, want = GESTOS[name] || GESTOS.calm, ease = this.mienNow ? 0.35 : 1; this.mienNow = name;
    [['uBrowL', want.left], ['uBrowR', want.right]].forEach(([key, list]) => { const v = tones[key].value; ['x', 'y', 'z'].forEach((k, i) => (v[k] += (list[i] - v[k]) * ease)); });
    const [w, curve, top, low, teeth, slant] = want.mouth, mouth = tones.uMouth.value; [w * (this.lips3 || 1), curve, top, low].forEach((to, i) => { const k = 'xyzw'[i]; mouth[k] += (to - mouth[k]) * ease; });
    const side = tones.uSlant.value; side.x += (teeth - side.x) * ease; side.y += (slant - side.y) * ease;
    const shut = tones.uShut.value; shut.x += (want.shut[0] - shut.x) * 0.5; shut.y += (want.shut[1] - shut.y) * 0.5;
    const blink = name == 'blink' || m.blink > 0.55 ? 0.12 : want.wide, open = tones.uOpen.value; open.x += (blink - open.x) * 0.55; open.y += (blink - open.y) * 0.55;
    this.bow = (this.bow || 0) + ((name == 'sad' ? 0.2 : 0) - (this.bow || 0)) * 0.12; this.bones.head.rotation.x += this.bow;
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
  load(pose, move, state) {
    super.load(pose, move, state);
    const { smoothstep } = T.MathUtils, u = move.t / move.w, high = smoothstep(u, 0.35, 0.68) * (1 - smoothstep(u, 0.76, 0.97)), side = move.left ? 1 : -1, near = move.left ? 'L' : 'R', reach = high * 0.9;
    pose[`arm${near}z`] += (side * 1.75 - pose[`arm${near}z`]) * reach; pose[`arm${near}x`] += (-0.35 - pose[`arm${near}x`]) * reach;
  }
  ground() {}
  wear(pose, now) {
    const step = Math.min(0.05, Math.max(0, now - (this.then ?? now)));
    if (this.party && pose.armLz != null) { pose.armLz = Math.max(pose.armLz, 1.1); pose.armRz = Math.min(pose.armRz, -1.1); if (pose.hipsy == 0.7) { pose.hipsy = 0.2; pose.heady += 0.42; } }
    if (!LOOK.pixel && this.move && this.move.k == 'dive' && this.move.save) { const open = T.MathUtils.smoothstep(phaseOf(this.move), 1.02, 1.4) * 0.95; pose.armLz += open; pose.armRz -= open; }
    if (this.holds) Object.assign(pose, { armRx: -0.25, armRy: 0, armRz: -2.05, foreRx: -0.1, foreRz: -0.35, armLx: -0.3, armLy: 0, armLz: 2.3, foreLx: -0.2, foreLz: 0.2 });
    super.wear(pose, now);
    this.land(step);
  }
  land(step) {
    const { move } = this, phase = move && move.k == 'dive' && move.save ? phaseOf(move) : 0, part = Math.min(1, Math.max(0.001 * (phase > 1.05), (phase - 1.45) / 0.45)) * Math.min(1, Math.max(0, (5 - phase) / 0.3)), ease = step ? 1 - Math.exp(-step * 26) : 1;
    if (!part) { this.sunk = 0; this.leaned = null; return; }
    const [top, feet] = this.lowest(), up = new T.Vector3(0, 1, 0).transformDirection(this.bones.spine.matrixWorld).y, lying = 1 - T.MathUtils.smoothstep(Math.abs(up), 0.45, 0.85);
    const along = top.clone().sub(feet), lift = along.y, far = Math.hypot(along.x, along.z);
    const turn = far > 0.6 ? Math.min(0.6, Math.max(-0.6, Math.atan2(lift, far))) * lying * part : 0;
    const axis = far > 0.6 ? new T.Vector3(-along.z, 0, along.x).divideScalar(far).multiplyScalar(-turn).applyQuaternion(this.group.quaternion.clone().invert()) : new T.Vector3();
    this.leaned = (this.leaned || new T.Vector3()).lerp(axis, ease);
    const angle = this.leaned.length();
    if (angle > 0.001) this.tilt.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(this.leaned.clone().divideScalar(angle), angle));
    let low = Math.min(1.4, Math.max(-2.6, Math.min(...this.lowest().map((end) => end.y)))); low *= low < 0 ? Math.min(1, Math.max(0, (phase - 1.05) / 0.25)) : part;
    if (this.watch && phase > 1) { const { head } = this.bones, base = head.parent.getWorldQuaternion(new T.Quaternion()), at = head.getWorldPosition(new T.Vector3()), up = new T.Vector3(0, 1, 0).applyQuaternion(base), want = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(this.watch, at, up)), local = base.invert().multiply(want), k = Math.min(1, (phase - 1) / 0.35) * part, turn = new T.Quaternion().angleTo(local), most = Math.min(1, 1.25 / Math.max(0.01, turn)); head.quaternion.slerp(new T.Quaternion().slerp(local, most), k); }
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
    const free = LOOK.pixel || !this.move ? 1 : 1 - T.MathUtils.smoothstep(phaseOf(this.move), 1.04, 1.3); this.grip(ball, radius, weight * free, ok ? 1.5 : 0.95);
  }
  glare() { this.settle('grit'); this.bones.head.rotation.x += 0.08; }
  emote(face) {
    const { tones } = this.body.material, m = Object.fromEntries(MOODS.map((name, i) => [name, tones.uMood.value[i]])), pick = face || (m.laugh > 0.25 || m.smile > 0.8 ? 'joy' : m.shout > 0.3 ? 'shout' : m.grit > 0.12 || m.angry > 0.3 ? 'grit' : m.awe > 0.3 ? 'awe' : m.frown > 0.3 || m.sad > 0.4 ? 'sad' : m.grin > 0.12 ? 'smile' : 'calm');
    if (this.barrio) { this.gesture(pick, m); return; }
    const [spin, lift] = browsOf(pick), brow = tones.uBrow.value; brow.x += (spin - brow.x) * 0.35; brow.y += (lift - brow.y) * 0.35;
    const blink = m.blink > 0.55 && pick != 'joy', [top, low, slant, arch] = lidsOf(blink ? 'blink' : pick), lid = tones.uLid.value, ease = 0.45, drop = blink || pick == 'joy' || pick == 'awe' ? 0 : this.droop * (LOOK.pixel ? 1.3 : 0.9);
    lid.x += (top - drop - lid.x) * ease; lid.y += (low - lid.y) * ease; lid.z += (slant - lid.z) * ease; lid.w += (arch - lid.w) * ease;
    const maw = mawOf(pick), { uMouth: { value: shape }, uBite: { value: bite } } = tones; ['x', 'y', 'z', 'w'].forEach((k, i) => { shape[k] += (maw[i] * (i ? 1 : this.wide || 1) - shape[k]) * ease; bite[k] += (maw[i + 4] - bite[k]) * ease; });
    tones.uLook.value = LOOKS.indexOf(pick);
  }
}
