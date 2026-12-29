import * as T from 'three';
import { clamp, lerp, canvasTexture, seeded, calm } from './core.js';
import { LEG, LENGTH, Blend, compose, strideOf, strikeAt, strikeTime, meetBall } from './motion.js';
import { phaseOf, plan, saveOver, solveArm } from './keeper.js';
import { BONES, REGION, MOODS, FACES, bind, bodyGeometry, figureMaterial, glove } from './figure.js';

export const HAIRS = ['quiff', 'crop', 'mullet', 'curls', 'quiff', 'crop', 'long', 'quiff', 'mullet', 'afro', 'crop', 'curls', 'buzz', 'buzz', 'afro', 'slick', 'bun', 'quiff', 'curls'];
export const SKINS = ['#f0cdb4', '#e8bea2', '#dcab8c', '#ecc5a8', '#c99474', '#b57d5e', '#dfb193', '#96634a', '#704a38', '#533529'];
export const MANES = ['#1d1719', '#2b1d1a', '#3f271d', '#5a3a26', '#6b4527', '#d9a445', '#8f4a2c', '#f2e2a0'];
export const maneOf = (skin, seed) => { const tone = SKINS.indexOf(skin), dark = tone > 6, tan = tone == 4 || tone == 5; return dark ? (seed % 11 == 0 ? '#e8cf8a' : MANES[seed % 2]) : tan ? MANES[seed % 4] : MANES[seed % MANES.length]; };

const touch = matchMedia('(pointer: coarse)').matches;
const CLOSE = 42;
const isLight = (hex) => { const c = new T.Color(hex); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.4; };
const FONT = '"Archivo", "Arial Black", sans-serif';

const shirts = new Map();
function shirtTexture(kit, number) {
  const key = JSON.stringify([kit, number]);
  if (shirts.has(key)) return shirts.get(key);
  const texture = canvasTexture(1024, 512, (ctx) => {
    const under = kit.design == 'half' && kit.stripe ? kit.stripe : kit.shirt, ink = isLight(under) ? '#15131c' : '#ffffff';
    [0, 1].forEach((back) => {
      ctx.save();
      ctx.translate(back * 512, 0);
      ctx.beginPath();
      ctx.rect(0, 0, 512, 512);
      ctx.clip();
      ctx.fillStyle = kit.shirt;
      ctx.fillRect(0, 0, 512, 512);
      if (kit.stripe) {
        ctx.fillStyle = kit.stripe;
        if (kit.design == 'sash') { ctx.beginPath(); if (back) { ctx.moveTo(386, 90); ctx.lineTo(306, 90); ctx.lineTo(96, 512); ctx.lineTo(176, 512); } else { ctx.moveTo(126, 90); ctx.lineTo(206, 90); ctx.lineTo(416, 512); ctx.lineTo(336, 512); } ctx.fill(); }
        else if (kit.design == 'hoops') [96, 226, 356, 486].forEach((y) => ctx.fillRect(0, y, 512, 62));
        else if (kit.design == 'half') ctx.fillRect(back ? 0 : 256, 0, 256, 512);
        else for (let i = -4; i < 5; i++) ctx.fillRect(256 + i * 78 - 19.5, 0, 39, 512);
      }
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      const write = (text, x, y, size) => {
        ctx.font = `900 ${size}px ${FONT}`;
        ctx.lineWidth = size * 0.17;
        ctx.strokeStyle = under;
        ctx.strokeText(text, x, y);
        ctx.fillStyle = ink;
        ctx.fillText(text, x, y);
      };
      if (number != null) { if (back) { if (kit.stripe && !['sash', 'half'].includes(kit.design)) { ctx.fillStyle = kit.shirt; ctx.fillRect(166, 150, 180, 190); } write(number, 256, 316, 172); } else write(number, 196, 232, 44); }
      if (!back && number != null) {
        ctx.fillStyle = '#1b1824';
        ctx.strokeStyle = '#f6f1e4';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(300, 188);
        ctx.lineTo(344, 188);
        ctx.quadraticCurveTo(346, 226, 322, 242);
        ctx.quadraticCurveTo(298, 226, 300, 188);
        ctx.fill();
        ctx.save();
        ctx.clip();
        [kit.shirt, kit.stripe || kit.shorts || '#f6f1e4'].forEach((tint, i) => { ctx.fillStyle = tint; ctx.fillRect(298 + i * 24, 186, 24, 60); });
        ctx.fillStyle = '#1b1824';
        ctx.fillRect(298, 203, 48, 13);
        ctx.restore();
        ctx.stroke();
      }
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#000000';
      for (let y = 0; y < 512; y += 5) ctx.fillRect(0, y, 512, 1.6);
      ctx.restore();
    });
  });
  texture.generateMipmaps = true;
  shirts.set(key, texture);
  if (shirts.size > 48) { const [oldest, spare] = shirts.entries().next().value; spare.dispose(); shirts.delete(oldest); }
  return texture;
}

const BOOTS = ['#1a1920', '#f4f2ec', '#ff4e2b', '#12c4b4', '#ffc52e', '#1a1920', '#e23a6e', '#3a7bff'];
const IRIS = ['#5a3216', '#6b4220', '#3f2716', '#4a5a4c', '#5a5334', '#4a2a14', '#3d6078'];
export const traitsOf = (seed) => ({ face: (seed >>> 2) % FACES, beard: [0, 1, 0, 0, 0, 1, 3, 0, 1, 2, 0][(seed >>> 5) % 11], iris: IRIS[(seed >>> 4) % IRIS.length], boots: BOOTS[(seed >>> 7) % BOOTS.length] });

const moodOf = (state, { move, speed, seed }) => {
  if (state.cheer || state.mood == 'joy') return [2, 0, 0, 0.35 + (calm ? 0 : Math.sin(state.now * 7 + seed) * 0.12)];
  if (state.mood == 'sad') return [-1.1, 0, 1, 0];
  if (move && move.k == 'dive' && move.save) return move.t < move.save.at ? [-0.1, 0.9, -0.2, 0.8] : move.won ? [2, 0, 0, 0.1] : [-1, 0.4, 1, 0.7];
  if (state.brace > 0.05 && !move) return [-0.15, 0.3 * state.brace, -0.8, 0.25 * state.brace];
  if (state.stance && !move) return [0.22, 0.1, 0, 0];
  if (move && /fall|rise/.test(move.k)) return [-0.6, 0.3, 0.9, 0.35];
  if (move && /kick|header|dive|slide/.test(move.k)) return [-0.1, -0.3, -0.7, 0.3];
  if (speed > 6) return [0, 0.1, -0.25, 0.28];
  return [[0, 0, 0, 0], [0.16, 0.2, 0, 0], [0, -0.15, -0.25, 0]][seed % 3];
};

const feel = ([smile, open, brow, gape], blink, droop) => {
  if (smile > 1) return MOODS.map((name) => ({ smile: 1.05 - gape, laugh: gape, blink: Math.max(blink, 0.2) })[name] || 0);
  const glad = clamp(smile, 0, 1), low = clamp(-smile, 0, 1.2), cross = clamp(-brow, 0, 1), blue = clamp(brow, 0, 1), wide = clamp(open, 0, 1), loud = clamp(gape, 0, 1), toothy = clamp((glad - 0.7) / 0.3, 0, 1), want = { grin: glad * (1 - loud) * (1 - toothy) * 0.9, smile: glad * (1 - loud) * toothy, laugh: glad * loud, frown: low * 0.7, sad: blue * 0.9, angry: cross, grit: cross * loud * 0.9, awe: wide * (1 - cross) * (1 - glad * 0.75) * 0.8, shout: loud * (1 - glad) * (1 - cross) * 0.8, calm: 0, blink: Math.max(blink, droop) };
  return MOODS.map((name) => want[name] || 0);
};
const JOINTS = BONES.map(([name]) => name).slice(0, 13);

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Player {
  constructor(look, kit, number, keeper, fine = false) {
    look = { ...traitsOf(look.seed), ...look };
    if (SKINS.indexOf(look.skin) > 3) look.iris = IRIS[look.seed % 3];
    this.look = look;
    this.group = new T.Group();
    this.tilt = new T.Group();
    this.group.add(this.tilt);
    this.bones = {};
    const list = BONES.map(([name, parent, x, y, z]) => {
      const bone = new T.Bone();
      bone.position.set(x, y, z);
      this.bones[name] = bone;
      if (parent) this.bones[parent].add(bone);
      return bone;
    });
    this.tilt.add(this.bones.hips);
    this.tilt.updateMatrixWorld(true);
    const skeleton = bind(list);
    this.body = new T.SkinnedMesh(bodyGeometry(look, keeper, fine), figureMaterial());
    this.body.bind(skeleton, new T.Matrix4());
    this.body.frustumCulled = false;
    this.tilt.add(this.body);
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    const { geometry } = this.body, { parts } = geometry.userData;
    this.close = !!fine;
    this.body.onBeforeRender = (_renderer, _scene, camera) => {
      this.close = !!fine || camera.position.distanceTo(this.group.position) < CLOSE;
      geometry.setDrawRange(...parts[this.close ? 'full' : 'mid']);
    };
    this.body.onBeforeShadow = () => geometry.setDrawRange(...parts[this.close ? 'mid' : 'low']);
    this.keeper = keeper;
    this.body.material.transparent = true;
    this.shell = new T.SkinnedMesh(geometry, figureMaterial(this.body.material.tones));
    this.shell.bind(skeleton, new T.Matrix4());
    this.shell.material.transparent = true;
    this.shell.material.colorWrite = false;
    Object.assign(this.shell.material, { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6 });
    this.shell.receiveShadow = true;
    this.shell.renderOrder = 1;
    this.shell.frustumCulled = this.shell.visible = false;
    this.shell.onBeforeRender = this.body.onBeforeRender;
    this.tilt.add(this.shell);
    this.lazy = ((look.seed >>> 3) % 5) * 0.075;
    this.face = 0;
    this.seed = look.seed % 97;
    this.blend = new Blend();
    this.cycle = (this.seed * 0.137) % 1;
    this.speed = 0;
    this.local = [0, 1];
    this.bank = 0;
    this.push = 0;
    this.gaze = 0;
    this.move = null;
    this.moves = 0;
    this.dress(look, kit, number);
    this.body.material.tones.uSeed.value = this.seed * 0.71;
    this.look3 = [0, 0];
    this.mien = [0, 0, 0, 0];
    this.stretch = 0;
    this.bounce = 0;
    this.high = 0;
    this.want = this.mien;
    this.flop = [0, 0, 0];
    this.rush = [0, 0, 0];
  }

  dress(look, kit, number) {
    const { tones } = this.body.material, set = (name, hex) => tones.uTone.value[REGION[name]].set(hex);
    set('hair', look.hair);
    set('trim', kit.collar);
    set('shorts', kit.shorts);
    set('hem', kit.stripe || kit.collar);
    set('socks', kit.socks);
    set('boots', look.boots);
    set('sole', isLight(look.boots) ? '#2a2833' : '#efe9dc');
    set('laces', isLight(look.boots) ? '#2a2833' : '#f7f3ea');
    set('glove', '#f2efe6');
    set('teeth', '#f4efe6');
    set('gum', '#8e2f36');
    set('band', kit.collar);
    const skin = new T.Color(look.skin), deep = 1 - clamp((skin.r * 0.3 + skin.g * 0.6 + skin.b * 0.1) * 2.2, 0, 1);
    skin.lerp(new T.Color('#a8704a'), deep * deep * 0.25);
    { const grey = skin.r * 0.3 + skin.g * 0.59 + skin.b * 0.11; skin.lerp(new T.Color(grey, grey, grey), 0.22); }
    tones.uTone.value[REGION.skin].copy(skin);
    tones.uWarm.value.copy(skin).lerp(new T.Color('#d8452e'), lerp(0.6, 0.22, deep));
    tones.uIris.value.set(look.iris);
    tones.uShort.value = look.style == 'bald' ? 0.12 : look.style == 'buzz' ? 0.9 : 0.96;
    tones.uStubble.value = [0.05, 0.42, 0.7, 0.2][look.beard];
    tones.uShirt.value = shirtTexture(kit, number);
  }

  highlight(on) { if (on) this.body.layers.enable(1); else this.body.layers.disable(1); }

  follow(state, dt) {
    const { act, stun } = state;
    if (state.leap != null && !this.move && !act && this.leapt !== state.leapId) { this.leapt = state.leapId; this.move = { id: this.moves++, k: 'head', t: 0, leap: state.leap }; }
    if (stun > LENGTH.rise * 0.6 && !(this.move && this.move.k == 'fall')) this.move = { k: 'fall', t: 0, id: this.moves++ };
    else if (act && act !== this.acted) {
      const { k, w = 0.07, t = 0, how = 'poke', power = 0.5 } = act, planted = this.cycle - Math.floor(this.cycle) < 0.5;
      this.acted = act;
      if (k == 'head' && this.move && this.move.k == 'head') { this.move.t = clamp(this.move.t, 0.09, 0.19); return; }
      this.move = { id: this.moves++, k, t: k == 'head' ? 0.09 : state.punt ? 0 : Math.min(t, 0.06), leap: state.leapNow ?? 0.4, w: state.punt && k == 'kick' ? 0.15 : Math.max(w, 0.05), how, power, speed: this.speed, left: act.left ?? (this.speed > 3 ? !planted : this.seed % 5 < 1), tee: act.tee ? { ball: act.tee, from: null } : null, after: 0 };
      if (state.punt && k == 'kick') this.move.how = 'punt';
      if (k == 'kick' && !act.tee && state.ballAt) { const { x, z } = this.group.position, aside = (state.ballAt.x - x) * Math.cos(this.face) - (state.ballAt.z - z) * Math.sin(this.face); if (Math.abs(aside) > 0.45) this.move.left = aside > 0; }
      if (k == 'dive') this.dive(act);
    }
    const { move } = this;
    if (!move) return;
    if (move.k == 'kick' && move.t < move.w && act && act === this.acted && act.t > move.t + dt) move.t = Math.min(act.t, move.w);
    else if (move.k == 'kick' && act && act === this.acted && act.hold != null && move.t < move.w) move.t = Math.max(move.t, Math.min(move.t + dt, act.hold));
    else if (move.k != 'kick' || move.t < move.w) move.t += dt;
    else { const real = dt > 0 ? Math.max(dt, (state.real || dt) * 0.92) : 0; move.after += real; move.t += real; }
    if (move.k == 'dive') { this.lunge(act, state, dt); return; }
    if (move.k == 'fall') { if (stun < LENGTH.rise * 0.6 || !(stun > 0)) this.move = { k: 'rise', t: 0, id: this.moves++ }; return; }
    const done = move.k == 'kick' ? move.w + strikeTime(move.how) * (move.tee || this.speed < 3 ? 1 : 0.6) : (move.k == 'throw' ? move.w : 0) + LENGTH[move.k];
    if (move.t <= done) return;
    if (move.k == 'kick') this.cycle = Math.floor(this.cycle) + (move.left ? 0.92 : 0.42);
    this.move = null;
  }

  dive({ dx = 0, dy = 0, at = 0.3, y1, ok = true, past, face = Math.round(this.face / (Math.PI / 2)) * (Math.PI / 2), hit = [this.group.position.x + dx * 3, 1.4, this.group.position.z + dy * 3] }) {
    const { x, z } = this.group.position;
    this.move.home = [x, y1 ?? z];
    this.move.start = [x, z];
    this.move.won = ok;
    this.move.spot = hit;
    this.move.face = face;
    this.move.after = 0;
    this.move.hit = this.near(hit, this.move.start, face);
    this.move.gap = this.move.hit[0];
    this.move.past = past && !ok ? past : null;
    this.move.away = past && !ok ? this.near(past, this.move.start, face) : null;
    this.move.side = Math.sign(this.move.hit[0]) || 1;
    this.move.save = plan(this.move.gap, this.move.hit[1], Math.max(at, 0.06), ok, !!this.move.away);
    if (this.move.away && this.move.save.kind != 'dive') this.move.side = Math.sign(this.move.away[0]) || 1;
  }

  near([x, height, z], [px, pz], face = this.face) {
    const dx = (x - px) / 1.2, dz = (z - pz) / 1.2, c = Math.cos(face), s = Math.sin(face);
    return [dx * c - dz * s, height / 1.2, clamp(dx * s + dz * c, 0.3, 1)];
  }

  lunge(act, state, dt) {
    const { move } = this;
    if (act && act === this.acted && act.k == 'dive' && act.t != null) move.t = act.t;
    if (move.t > move.save.at) move.after += dt > 0 ? Math.max(dt, (state.real || dt) * 0.95) : 0;
    move.held = move.held || !!state.carry;
    if (move.t <= move.save.at) { move.hit = this.near(act && act.hit || move.spot, move.start, move.face); move.gap = move.hit[0]; }
    const loose = !act && !state.carry && state.speed > 1.8 && phaseOf(move) > 3.7;
    if (loose || saveOver(move)) this.move = null;
  }

  dirt(more) { const { uGrime } = this.body.material.tones; uGrime.value = Math.min(1, uGrime.value + more); }

  weather(soil, grime, sweat) {
    const { tones } = this.body.material;
    tones.uSoil.value.set(soil);
    tones.uGrime.value = Math.max(tones.uGrime.value, grime);
    tones.uSweat.value = sweat;
  }

  stand() {
    this.move = null;
    this.acted = null;
    this.blend.now = null;
    this.speed = this.bank = this.push = 0;
    this.posed = false;
  }

  receive() { if (!this.move && this.speed < 3) this.move = { id: this.moves++, k: 'trap', t: 0, left: this.seed % 2 > 0 }; }

  pose(state, dt, now) {
    const speed = state.speed / 1.2;
    this.speed = dt > 0 ? lerp(this.speed, speed, 1 - Math.exp(-dt * 12)) : speed;
    const before = this.cycle;
    this.cycle += (this.speed / strideOf(this.speed, this.athlete)) * dt;
    if (this.onStep && this.speed > 1 && !this.move) [[1, 0], [-1, 0.5]].forEach(([side, phase]) => { if (Math.floor(this.cycle + phase) > Math.floor(before + phase)) this.onStep(side, clamp(this.speed / 8, 0.15, 1)); });
    if (state.velocity && speed > 0.3) {
      const { x, y } = state.velocity, c = Math.cos(this.face), s = Math.sin(this.face), size = Math.hypot(x, y) || 1;
      const side = (x * c - y * s) / size, ahead = (x * s + y * c) / size, ease = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
      this.local = [lerp(this.local[0], side, ease), lerp(this.local[1], ahead, ease)];
      if (dt > 0) {
        const last = this.heading || state.velocity, turned = (last.x * y - last.y * x) / (size * (Math.hypot(last.x, last.y) || 1));
        this.bank = lerp(this.bank, clamp((-turned / dt) * speed * 0.035, -1, 1), 1 - Math.exp(-dt * 7));
        this.push = lerp(this.push, clamp((size - Math.hypot(last.x, last.y)) / dt / 14, -1, 1), 1 - Math.exp(-dt * 8));
        this.heading = { x, y };
      }
    } else { this.bank *= Math.exp(-dt * 6); this.push *= Math.exp(-dt * 6); }
    this.follow(state, dt);
    this.gazing = state.watch != null ? [0, state.watch] : state.gaze || state.nod ? [clamp((state.gaze || 0) * 0.35, -0.42, 0.42), -(state.nod || 0) * 0.8] : null;
    this.droop = state.mood == 'sad' ? 0.24 : state.stance == 'arms' ? 0.16 : 0.05;
    this.want = moodOf({ ...state, now }, this);
    this.gaze = lerp(this.gaze, state.gaze || 0, dt > 0 ? 1 - Math.exp(-dt * 7) : 1);
    const { move } = this;
    const target = compose({ ...state, now, speed: this.speed, cycle: this.cycle, local: this.local, bank: this.bank, push: this.push, gaze: this.gaze, seed: this.seed, keeper: this.keeper, athlete: this.athlete, move: state.cock != null ? { k: 'kick', t: 0.12 * lerp(0.2, 0.62, state.cock), w: 0.12, how: 'shot', power: lerp(0.3, 1, state.cock), left: this.seed % 5 < 1 } : move });
    const label = state.cock != null ? 'cock' : move && !state.cheer ? move.k + (move.how || '') + move.id : state.cheer ? `cheer${state.arm || ''}` : state.stance ? `${state.stance}` : state.hold ? 'hold' : state.carry ? 'carry' : `move${state.mood || ''}${state.alert > 0.5 ? 'on' : ''}`;
    const { tones } = this.body.material, lively = clamp(this.speed / 9, 0, 1);
    tones.uSway.value = Math.sin(this.cycle * Math.PI * 2) * lively + now * 0.02;
    tones.uLift.value.set(clamp(-this.bones.legL.rotation.x, 0, 1.3) / 1.3, clamp(-this.bones.legR.rotation.x, 0, 1.3) / 1.3);
    if (move && (move.k == 'slide' || move.k == 'fall' || move.k == 'dive') && dt > 0) this.dirt(dt * 0.55);
    if (dt > 0) this.dirt(dt * lively * 0.004);
    const pose = this.blend.apply(target, label, dt);
    if (move && move.k == 'kick' && state.coil != null) this.load(pose, move, state);
    if (move && move.k == 'kick' && state.ballAt && state.cock == null) this.strike(pose, move, state);
    if (this.move && this.move.k == 'dive' && this.move.path) this.fly(this.move);
    this.wear(pose, now);
  }

  grip(seat, radius, weight) {
    const spine = this.bones.spine, ball = spine.worldToLocal(seat.clone()), out = {}, size = (radius + 0.12) / 1.2;
    [1, -1].forEach((side) => {
      const s = side > 0 ? 'L' : 'R', arm = this.bones[`arm${s}`], fore = this.bones[`fore${s}`], was = [arm.quaternion.clone(), fore.quaternion.clone()];
      solveArm(out, side, [ball.x + side * size * 0.89, ball.y - size * 0.34, ball.z - size * 0.29], [-side * 0.8, 0.6, 0.3]);
      arm.rotation.set(out[`arm${s}x`], out[`arm${s}y`], out[`arm${s}z`]);
      fore.rotation.set(out[`fore${s}x`], out[`fore${s}y`], out[`fore${s}z`]);
      if (weight < 1) { arm.quaternion.slerpQuaternions(was[0], arm.quaternion.clone(), weight); fore.quaternion.slerpQuaternions(was[1], fore.quaternion.clone(), weight); }
    });
    this.group.updateMatrixWorld(true);
  }

  ground(step) {
    const { move } = this, down = move && move.k == 'dive' && move.save && phaseOf(move) > 1.9 && phaseOf(move) < 4;
    if (!down) { this.sunk = 0; return; }
    this.group.updateMatrixWorld(true);
    const at = new T.Vector3(), low = Math.min(...[['footL', 0.22], ['footR', 0.22], ['shinL', 0.2], ['shinR', 0.2], ['hips', 0.52]].map(([name, thick]) => at.setFromMatrixPosition(this.bones[name].matrixWorld).y - thick));
    this.sunk = lerp(this.sunk || 0, clamp(low, -0.3, 1.2), step ? 1 - Math.exp(-step * 20) : 1);
    this.tilt.position.y -= this.sunk / 1.2;
  }

  local2(x, z, face) { const c = Math.cos(face), s = Math.sin(face); return [(x * c + z * s) * 1.2, (z * c - x * s) * 1.2]; }

  fly(move) {
    const { position } = this.group, [x, z] = this.local2(...move.path, move.face), home = smooth(2.6, 4.7, phaseOf(move));
    position.x = lerp(move.start[0] + x, position.x, home);
    position.z = lerp(move.start[1] + z, position.z, home);
  }

  runUp([x, z], face, w, left = false) {
    const { from, spot } = strikeAt({ t: 0, w, how: 'shot', left, power: 1 }), seat = this.local2(spot[0], spot[2], face), begin = this.local2(...from, face);
    return [x - seat[0] + begin[0], z - seat[1] + begin[1]];
  }

  load(pose, move, state) {
    const u = move.t / move.w, k = smooth(0.35, 0.68, u) * (1 - smooth(0.76, 0.97, u)), pull = k * lerp(0.6, 1, state.coil), side = move.left ? 1 : -1, near = move.left ? 'L' : 'R', far = move.left ? 'R' : 'L';
    pose[`shin${near}x`] += pull * 0.55;
    pose[`leg${near}x`] += pull * 0.2;
    pose[`foot${near}x`] += pull * 0.3;
    pose.spinex -= pull * 0.24;
    pose.headx += pull * 0.14;
    pose.spiney += side * pull * 0.22 + (state.open || 0) * k * 0.2;
    pose.heady += (state.open || 0) * k * 0.3 - side * pull * 0.2;
    pose[`arm${far}z`] -= side * pull * 0.55;
    pose[`arm${near}x`] += pull * 0.35;
  }

  strike(pose, move, state) {
    const { position } = this.group, { t, w, strike, tee, after } = move, person = [position.x, position.z], u = clamp(t / w, 0, 1), struck = t >= w;
    if (!struck || !move.face) move.face = this.face || 0.0001;
    const seat = tee ? [tee.ball.x, tee.ball.y] : [state.ballAt.x, state.ballAt.z], spot = this.local2(strike.spot[0], strike.spot[2], move.face), root = this.local2(...strike.path, move.face);
    if (!struck || !move.anchor) move.anchor = [seat[0] - spot[0], seat[1] - spot[1]];
    let to;
    if (tee) {
      const begin = this.local2(...strike.from, move.face);
      tee.from = tee.from || person;
      const off = [0, 1].map((i) => tee.from[i] - move.anchor[i] - begin[i]), keep = 1 - smooth(0, 0.86, u), home = smooth(0.34, 0.8, after);
      to = [0, 1].map((i) => lerp(move.anchor[i] + root[i] + off[i] * keep, person[i], home));
      const lead = this.local2(1, 0, move.face), aside = (off[0] * lead[0] + off[1] * lead[1]) / 1.2;
      this.group.rotation.y = move.face - Math.atan2(aside, 4.2) * (1 - smooth(0.25, 0.9, u));
    } else to = person;
    [position.x, position.z] = to;
    if (!struck || !move.ball) {
      const dx = (seat[0] - to[0]) / 1.2, dz = (seat[1] - to[1]) / 1.2, c = Math.cos(move.face), s = Math.sin(move.face), { y, r } = state.ballAt;
      move.ball = { x: clamp(dx * c - dz * s, -0.9, 0.9), y: clamp(y / 1.2, 0.2, 1.4), z: clamp(dx * s + dz * c, 0.3, 1.5), r: r / 1.2 };
    }
    meetBall(pose, move.left, move.ball, struck ? 1 - smooth(0, 0.07, after) : smooth(this.athlete ? 0.74 : 0.4, this.athlete ? 1 : 0.92, u));
  }

  wear(pose, now) {
    const steady = 0;
    JOINTS.forEach((name) => {
      const bone = this.bones[name], was = steady ? bone.quaternion.clone() : null;
      bone.rotation.set(pose[`${name}x`], pose[`${name}y`], pose[`${name}z`]);
      if (was) bone.quaternion.copy(was.rotateTowards(bone.quaternion, steady));
    });
    this.bones.hips.position.set(pose.hipX, LEG.hip + pose.hipY, pose.hipZ);
    this.tilt.position.y = pose.rootY;
    const first = this.then == null, step = clamp(now - (this.then ?? now), 0, 0.05), climb = step ? (pose.rootY - this.high) / step : 0;
    this.then = now;
    this.high = pose.rootY;
    if (!calm) this.trail(pose, step);
    this.ground(step);
    if (step && !calm) {
      const springy = this.move && /slide|dive|fall/.test(this.move.k) ? 0 : 0.016;
      this.bounce += ((clamp(climb, -6, 6) * springy - this.stretch) * 430 - this.bounce * 13) * step;
      this.stretch = clamp(this.stretch + this.bounce * step, -0.1, 0.1);
      this.tilt.scale.set(1 - this.stretch * 0.6, 1 + this.stretch, 1 - this.stretch * 0.6);
    }
    this.tilt.rotation.set(pose.rootP, 0, pose.rootR);
    const beat = now * 0.29 + this.seed * 0.173, phase = (beat % 1) / 0.055, blink = phase < 1 ? Math.sin(phase * Math.PI) ** 0.6 : 0;
    const dart = seeded(Math.floor(now * 0.7 + this.seed) * 7919 + this.seed), [side, up] = this.gazing || [(dart() - 0.5) * 0.36, (dart() - 0.5) * 0.12];
    const settle = (k) => (step ? 1 - (1 - k) ** (step * 60) : k), glance = settle(0.3), shift = settle(0.16);
    this.look3 = [lerp(this.look3[0], side, glance), lerp(this.look3[1], up, glance)];
    this.mien = first ? [...this.want] : this.mien.map((v, k) => lerp(v, this.want[k], shift));
    const droop = (this.droop || 0.06) + this.lazy;
    const { uGaze, uMood } = this.body.material.tones;
    uGaze.value.set(this.look3[0], this.look3[1]);
    uMood.value = feel(this.mien, blink, droop * 0.04);
  }

  trail(pose, step) {
    const { x, z } = this.group.position, spot = [x, pose.rootY + pose.hipY, z], last = this.spot3, c = Math.cos(this.face), s = Math.sin(this.face);
    this.spot3 = spot;
    if (!step) return;
    if (!last || Math.hypot(x - last[0], z - last[2]) > 1.5) { this.flop = [0, 0, 0]; this.rush = [0, 0, 0]; return; }
    const [dx, dy, dz] = spot.map((v, k) => (v - last[k]) / step), pulled = [-(dx * c - dz * s) * 0.011, clamp(-dy, -6, 6) * 0.022, -(dx * s + dz * c) * 0.011].map((v) => clamp(v, -0.13, 0.13));
    this.rush = this.rush.map((v, k) => v + ((pulled[k] - this.flop[k]) * 190 - v * 9.5) * step);
    this.flop = this.flop.map((v, k) => clamp(v + this.rush[k] * step, -0.2, 0.2));
    this.body.material.tones.uFlop.value.fromArray(this.flop);
    if (this.move && this.move.k == 'dive') return;
    const late = this.flop.map((v, k) => v - pulled[k]);
    this.bones.head.rotation.x += clamp(late[1] * 1.3 - late[2] * 1.5, -0.2, 0.2);
    this.bones.spine.rotation.x += clamp(late[1] * 0.5 - late[2] * 0.5, -0.08, 0.08);
  }

  turn(x, y, dt) {
    if (Math.abs(x) + Math.abs(y) < 0.01) return;
    const want = Math.atan2(x, y);
    let gap = want - this.face;
    gap = Math.atan2(Math.sin(gap), Math.cos(gap));
    this.face += gap * (dt > 0 ? 1 - Math.exp(-dt * 13) : 1);
    this.group.rotation.y = this.face;
  }

  delight() {
    this.body.material.tones.uMood.value = feel([2, 0, 0, 0.35], 0, 0);
    this.bones.head.rotation.z += 0.16;
    this.bones.head.rotation.x -= 0.1;
  }

  mittSkin() {
    const tone = this.body.material.tones.uTone.value[REGION.glove];
    return new T.MeshStandardMaterial({ color: tone, roughness: 1, envMapIntensity: 0.3, emissive: tone, emissiveIntensity: 0.62, side: T.DoubleSide });
  }

  mitts() {
    const group = new T.Group(), skin = this.mittSkin();
    group.hands = [1, -1].map((side) => { const hand = new T.Mesh(glove(this.body.geometry, side), skin); hand.side = side; hand.scale.setScalar(1.9); hand.castShadow = false; group.add(hand); return hand; });
    group.drop = () => { group.removeFromParent(); group.hands.forEach((hand) => hand.geometry.dispose()); skin.dispose(); };
    return group;
  }

  crown() {
    this.group.updateMatrixWorld(true);
    return this.bones.head.getWorldPosition(new T.Vector3());
  }

  fade(to, by) { const { material } = this.body; material.opacity += (to - material.opacity) * Math.min(1, by); this.body.visible = material.opacity > 0.03; this.shell.visible = this.body.visible && material.opacity < 0.97; this.body.renderOrder = this.shell.visible ? 2 : 0; }

  remove() {
    this.group.removeFromParent();
    this.body.material.dispose();
    this.shell.material.dispose();
    this.body.skeleton.dispose();
  }
}

