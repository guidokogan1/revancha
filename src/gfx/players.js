import * as T from 'three';
import { toon, clamp, lerp, canvasTexture, LIFT, calm } from './core.js';

const SIZE = 256;
const SHIRT = [0, 0, 256, 128], FACE = [0, 128, 128, 128];
const CELL = { skin: 0, hair: 1, shorts: 2, socks: 3, boots: 4, glove: 5, sleeve: 6, cuff: 7 };
const cellRect = (name) => [136 + (CELL[name] % 4) * 30 + 6, 136 + Math.floor(CELL[name] / 4) * 30 + 6, 14, 14];

const BONES = [
  ['hips', null, 0, 1.55, 0], ['spine', 'hips', 0, 0.15, 0], ['head', 'spine', 0, 1.3, 0],
  ['armL', 'spine', 0.6, 1.05, 0], ['foreL', 'armL', 0.06, -0.55, 0],
  ['armR', 'spine', -0.6, 1.05, 0], ['foreR', 'armR', -0.06, -0.55, 0],
  ['legL', 'hips', 0.26, 0, 0], ['shinL', 'legL', 0, -0.72, 0],
  ['legR', 'hips', -0.26, 0, 0], ['shinR', 'legR', 0, -0.72, 0],
];
const boneId = Object.fromEntries(BONES.map(([name], i) => [name, i]));
const bonePlace = {};
BONES.forEach(([name, parent, x, y, z]) => {
  const from = parent ? bonePlace[parent] : [0, 0, 0];
  bonePlace[name] = [from[0] + x, from[1] + y, from[2] + z];
});

const lathe = (points, sides, depth) => {
  const geometry = new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides);
  geometry.scale(1, 1, depth);
  geometry.computeVertexNormals();
  return geometry;
};
const blob = (rx, ry, rz, detail = 12) => {
  const geometry = new T.SphereGeometry(1, detail, Math.round(detail * 0.75));
  geometry.scale(rx, ry, rz);
  geometry.computeVertexNormals();
  return geometry;
};
const limb = (top, bottom, length) => {
  const geometry = new T.CapsuleGeometry(1, 1, 4, 10);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), r = lerp(bottom, top, clamp((y + 1.5) / 3, 0, 1));
    position.setXYZ(i, position.getX(i) * r, (y / 3) * (length + (top + bottom) * 0.6), position.getZ(i) * r);
  }
  geometry.computeVertexNormals();
  return geometry;
};

const cap = (r, reach, tilt = -0.42, y = 0.52) => [new T.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, reach), 0, y, 0, tilt];
const HAIR = {
  buzz: () => [cap(0.655, 1.5, -0.3)],
  quiff: () => [cap(0.68, 1.52), [blob(0.46, 0.24, 0.34), 0.06, 1.08, 0.3, -0.35, 0.12], [blob(0.3, 0.2, 0.28, 9), -0.22, 1.12, 0.12]],
  spikes: () => {
    const parts = [cap(0.68, 1.5)];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const a = (i / 4 - 0.5) * 1.7;
      parts.push([new T.ConeGeometry(0.18, 0.5, 6), Math.sin(a) * 0.52, 0.6 + Math.cos(a) * 0.62, 0.3 - row * 0.3, 0.3 - row * 0.32, -a * 0.8]);
    }
    return parts;
  },
  curls: () => {
    const parts = [cap(0.68, 1.55)];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 0.14 + (i / 26) * 0.58;
      parts.push([blob(0.21, 0.2, 0.21, 7), Math.cos(a) * r, 0.68 + Math.sqrt(Math.max(0, 0.52 - r * r)) * 0.82, Math.sin(a) * r - 0.1]);
    }
    return parts;
  },
  afro: () => [cap(0.7, 1.5), [blob(0.95, 0.82, 0.88, 18), 0, 0.98, -0.2]],
  mullet: () => [cap(0.7, 1.6), [blob(0.52, 0.2, 0.26), 0, 1, 0.42, -0.5], [blob(0.5, 0.62, 0.26), 0, 0.02, -0.52, 0.15], [blob(0.2, 0.36, 0.2, 8), 0.3, -0.3, -0.5], [blob(0.2, 0.36, 0.2, 8), -0.3, -0.3, -0.5]],
  long: () => [cap(0.71, 1.62), [blob(0.64, 0.66, 0.32), 0, 0.1, -0.4], [blob(0.17, 0.5, 0.26, 9), 0.6, 0.24, -0.12], [blob(0.17, 0.5, 0.26, 9), -0.6, 0.24, -0.12], [blob(0.3, 0.16, 0.2, 9), 0.2, 1.02, 0.44, -0.6, 0.3], [blob(0.3, 0.16, 0.2, 9), -0.2, 1.02, 0.44, -0.6, -0.3]],
  bun: () => [cap(0.68, 1.55), [blob(0.24, 0.24, 0.24, 9), 0, 1.16, -0.42]],
  bald: () => [],
};
export const HAIRS = ['quiff', 'buzz', 'mullet', 'curls', 'spikes', 'quiff', 'long', 'buzz', 'mullet', 'afro', 'quiff', 'curls', 'bald', 'buzz', 'spikes', 'mullet', 'bun', 'quiff', 'curls'];
export const SKINS = ['#f6cfae', '#efc09a', '#e6ad82', '#f2c6a0', '#d99a6c', '#c98658', '#e9b48a', '#a9693f', '#7f4d30', '#5f3823'];
export const MANES = ['#1d1719', '#2b1d1a', '#3f271d', '#1d1719', '#5a3a26', '#2b1d1a', '#4a2f20', '#1d1719', '#d9a445', '#3f271d', '#8f4a2c', '#2b1d1a', '#f2e2a0', '#1d1719', '#9a9aa2', '#6b4527', '#3f271d'];

const geometries = {};
function bodyGeometry(hair, keeper, band) {
  const key = `${hair}|${keeper}|${band}`;
  if (geometries[key]) return geometries[key];
  const out = { position: [], normal: [], uv: [], skinIndex: [], skinWeight: [], index: [] };
  const put = (geometry, bone, [x, y, z], rect, rotX = 0, rotZ = 0) => {
    if (rotX) geometry.rotateX(rotX);
    if (rotZ) geometry.rotateZ(rotZ);
    const place = bonePlace[bone], start = out.position.length / 3;
    const { position, normal, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      out.position.push(position.getX(i) + place[0] + x, position.getY(i) + place[1] + y, position.getZ(i) + place[2] + z);
      out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      out.uv.push((rect[0] + uv.getX(i) * rect[2]) / SIZE, 1 - (rect[1] + (1 - uv.getY(i)) * rect[3]) / SIZE);
      out.skinIndex.push(boneId[bone], 0, 0, 0);
      out.skinWeight.push(1, 0, 0, 0);
    }
    for (let i = 0; i < geometry.index.count; i++) out.index.push(start + geometry.index.getX(i));
    geometry.dispose();
  };
  const cell = cellRect;
  put(lathe([[0.4, -0.16], [0.47, 0], [0.5, 0.4], [0.6, 0.85], [0.58, 1.02], [0.42, 1.17], [0.2, 1.24]], 20, 0.7), 'spine', [0, 0, 0], SHIRT);
  put(blob(0.2, 0.2, 0.2, 10), 'spine', [0, 1.28, 0], cell('skin'));
  put(blob(0.5, 0.32, 0.38), 'hips', [0, 0.02, 0], cell('shorts'));
  put(new T.SphereGeometry(0.62, 24, 18), 'head', [0, 0.5, 0], FACE);
  put(blob(0.1, 0.09, 0.12, 8), 'head', [0, 0.42, 0.62], cell('skin'));
  [1, -1].forEach((side) => {
    const [arm, fore, leg, shin] = side > 0 ? ['armL', 'foreL', 'legL', 'shinL'] : ['armR', 'foreR', 'legR', 'shinR'];
    put(blob(0.08, 0.14, 0.1, 8), 'head', [side * 0.62, 0.46, 0], cell('skin'));
    put(limb(0.22, 0.21, 0.46), arm, [side * 0.03, -0.2, 0], cell('sleeve'), 0, side * 0.1);
    put(new T.CylinderGeometry(0.225, 0.235, 0.1, 12), arm, [side * 0.06, -0.42, 0], cell('cuff'), 0, side * 0.1);
    put(limb(0.14, 0.13, 0.5), fore, [0, -0.18, 0], cell('skin'));
    put(blob(keeper ? 0.22 : 0.15, keeper ? 0.24 : 0.17, keeper ? 0.18 : 0.14, 9), fore, [0, -0.52, 0], cell(keeper ? 'glove' : 'skin'));
    put(limb(0.3, 0.31, 0.44), leg, [0, -0.2, 0], cell('shorts'));
    put(limb(0.19, 0.17, 0.46), leg, [0, -0.52, 0], cell('skin'));
    put(limb(0.2, 0.15, 0.52), shin, [0, -0.32, 0], cell('socks'));
    put(blob(0.19, 0.16, 0.36, 10), shin, [0, -0.68, 0.12], cell('boots'));
  });
  if (band) put(new T.TorusGeometry(0.66, 0.07, 6, 24), 'head', [0, 0.78, 0], cell('cuff'), Math.PI / 2 - 0.2);
  HAIR[hair]().forEach(([geometry, x, y, z, rotX, rotZ]) => put(geometry, 'head', [x, y, z], cell('hair'), rotX, rotZ));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(out.position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(out.normal, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(out.skinIndex, 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(out.skinWeight, 4));
  geometry.setIndex(out.index);
  return (geometries[key] = geometry);
}

const shade = (hex, amount) => `#${new T.Color(hex).multiplyScalar(amount).getHexString()}`;
const isLight = (hex) => { const c = new T.Color(hex); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.4; };

const skins = new Map();
function skinTexture(look, kit, number, traits) {
  const key = JSON.stringify([look, kit, number, traits]);
  if (skins.has(key)) return skins.get(key);
  const texture = canvasTexture(SIZE, SIZE, (ctx) => {
    ctx.fillStyle = kit.shirt;
    ctx.fillRect(...SHIRT);
    if (kit.stripe) {
      ctx.fillStyle = kit.stripe;
      if (kit.design == 'sash') {
        [0, 256].forEach((x) => { ctx.beginPath(); ctx.moveTo(x - 44, 20); ctx.lineTo(x - 16, 20); ctx.lineTo(x + 44, 128); ctx.lineTo(x + 16, 128); ctx.fill(); });
      } else if (kit.design == 'hoops') [34, 74, 112].forEach((y) => ctx.fillRect(0, y, 256, 17));
      else if (kit.design == 'half') ctx.fillRect(64, 0, 128, 128);
      else [-10, 32, 74, 160, 202, 246].forEach((x) => ctx.fillRect(x, 0, 20, 128));
    }
    if (kit.stripe && kit.design != 'hoops' && kit.design != 'sash') {
      ctx.fillStyle = kit.design == 'half' ? kit.stripe : kit.shirt;
      ctx.fillRect(94, 0, 68, 128);
    }
    const under = kit.design == 'half' && kit.stripe ? kit.stripe : kit.shirt;
    ctx.font = '700 70px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = under;
    if (number != null) ctx.strokeText(number, 128, 86);
    ctx.fillStyle = isLight(under) ? '#15151c' : '#ffffff';
    ctx.fillText(number == null ? '' : number, 128, 86);
    ctx.fillStyle = kit.collar;
    ctx.fillRect(0, 0, 256, 13);
    ctx.fillStyle = kit.badge || kit.collar;
    ctx.beginPath();
    ctx.arc(22, 42, 7, 0, 7);
    ctx.fill();

    const [fx, fy] = FACE, mid = fx + 32;
    ctx.fillStyle = look.skin;
    ctx.fillRect(...FACE);
    if (traits.beard) {
      ctx.fillStyle = look.hair;
      ctx.globalAlpha = traits.beard == 2 ? 0.95 : 0.14;
      ctx.beginPath();
      ctx.moveTo(mid - 26, fy + 66);
      ctx.quadraticCurveTo(mid - 22, fy + 80, mid - 10, fy + 77);
      ctx.lineTo(mid + 10, fy + 77);
      ctx.quadraticCurveTo(mid + 22, fy + 80, mid + 26, fy + 66);
      ctx.lineTo(mid + 26, fy + 112);
      ctx.lineTo(mid - 26, fy + 112);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    [-1, 1].forEach((side) => {
      const x = mid + side * 9;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, fy + 62, 5, 6.4, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#1a1420';
      ctx.beginPath();
      ctx.ellipse(x - side * 0.8, fy + 63, 3.1, 4.6, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - side * 0.8, fy + 59.5, 1.6, 2);
      ctx.strokeStyle = shade(look.hair, 0.8);
      ctx.lineWidth = traits.brow;
      ctx.beginPath();
      ctx.moveTo(x - side * 5.5, fy + 53 + traits.angry);
      ctx.lineTo(x + side * 6, fy + 51 - traits.angry * 0.4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224,84,66,.16)';
      ctx.beginPath();
      ctx.arc(mid + side * 17, fy + 72, 5, 0, 7);
      ctx.fill();
    });
    ctx.fillStyle = shade(look.skin, 0.34);
    ctx.beginPath();
    if (traits.smile) { ctx.moveTo(mid - 7, fy + 80); ctx.quadraticCurveTo(mid, fy + 90, mid + 7, fy + 80); ctx.fill(); } else ctx.fillRect(mid - 5, fy + 82, 10, 2.4);

    const fill = (name, color) => { const [x, y, w, h] = cellRect(name); ctx.fillStyle = color; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); };
    fill('skin', look.skin);
    fill('hair', look.hair);
    fill('shorts', kit.shorts);
    fill('socks', kit.socks);
    fill('boots', traits.boots);
    fill('glove', '#f4f0e4');
    fill('sleeve', kit.design == 'half' ? kit.stripe : kit.shirt);
    fill('cuff', kit.collar);
  });
  texture.generateMipmaps = true;
  skins.set(key, texture);
  if (skins.size > 48) { const [oldest, spare] = skins.entries().next().value; spare.dispose(); skins.delete(oldest); }
  return texture;
}

export const outline = { value: 0.05 };
const inkMaterial = new T.MeshBasicMaterial({ color: '#1b1220', side: T.BackSide });
inkMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uOutline = outline;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uOutline;')
    .replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed += normalize(objectNormal) * uOutline;');
};

const BOOTS = ['#16151b', '#f2f0ea', '#ff5a36', '#17c3b2', '#ffd23f', '#16151b'];
const traitsOf = (seed) => ({ beard: [0, 0, 1, 2, 0, 1][seed % 6], brow: 2.4 + (seed % 3) * 0.8, angry: [0, 1.5, 3][(seed >> 3) % 3], smile: (seed >> 5) % 3 == 0, boots: BOOTS[(seed >> 7) % BOOTS.length] });

const JOINTS = BONES.map(([name]) => name);

export class Player {
  constructor(look, kit, number, keeper) {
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
    const skeleton = new T.Skeleton(list);
    this.body = new T.SkinnedMesh(bodyGeometry(look.style, keeper, look.band), toon({ rimPower: 0.5 }));
    this.ink = new T.SkinnedMesh(this.body.geometry, inkMaterial);
    [this.body, this.ink].forEach((mesh) => {
      mesh.bind(skeleton, new T.Matrix4());
      mesh.frustumCulled = false;
      this.tilt.add(mesh);
    });
    this.body.castShadow = true;
    this.body.receiveShadow = false;
    this.target = Object.fromEntries(JOINTS.map((name) => [name, [0, 0, 0]]));
    this.keeper = keeper;
    this.face = 0;
    this.seed = look.seed;
    this.dress(look, kit, number);
    this.crouch = 0;
    this.lift = 0;
    this.bones.head.scale.setScalar(1.18);
    [this.bones.shinL, this.bones.shinR].forEach((bone) => bone.scale.setScalar(1.08));
  }

  dress(look, kit, number) {
    this.body.material.map = skinTexture({ skin: look.skin, hair: look.hair }, kit, number, traitsOf(look.seed));
    this.body.material.needsUpdate = true;
  }

  highlight(on) {
    [this.body, this.ink].forEach((mesh) => (on ? mesh.layers.enable(1) : mesh.layers.disable(1)));
  }

  set(name, x, y = 0, z = 0) {
    const target = this.target[name];
    target[0] = x;
    target[1] = y;
    target[2] = z;
  }

  pose(state, dt, now) {
    const { speed, phase, act, stun, cheer, hold } = state;
    const breath = Math.sin(now * 2.2 + this.seed);
    JOINTS.forEach((name) => this.set(name, 0));
    let snap = 14, lift = 0, crouch = 0, roll = 0, pitch = 0;
    const run = clamp((speed - 0.6) / 7, 0, 1), swing = Math.sin(phase), other = Math.cos(phase);
    if (run > 0) {
      const reach = lerp(0.35, 1.05, run);
      this.set('legL', -swing * reach - 0.12);
      this.set('legR', swing * reach - 0.12);
      this.set('shinL', 0.25 + clamp(-other, 0, 1) * 1.5 * run + 0.15);
      this.set('shinR', 0.25 + clamp(other, 0, 1) * 1.5 * run + 0.15);
      this.set('armL', swing * reach * 0.95, 0, 0.18);
      this.set('armR', -swing * reach * 0.95, 0, -0.18);
      this.set('foreL', -1.25 * run - 0.2);
      this.set('foreR', -1.25 * run - 0.2);
      this.set('spine', 0.1 + run * 0.2, swing * 0.16, 0);
      this.set('head', -0.1 - run * 0.14, -swing * 0.12, 0);
      lift = Math.abs(other) * 0.13 * run;
      snap = 26;
    } else if (this.keeper) {
      crouch = 0.24 + breath * 0.02;
      this.set('legL', -0.62, 0, 0.22);
      this.set('legR', -0.62, 0, -0.22);
      this.set('shinL', 0.95);
      this.set('shinR', 0.95);
      this.set('armL', -0.5, 0, 0.75);
      this.set('armR', -0.5, 0, -0.75);
      this.set('foreL', -0.8);
      this.set('foreR', -0.8);
      this.set('spine', 0.3);
      this.set('head', -0.25);
    } else {
      crouch = 0.05;
      this.set('legL', -0.16, 0, 0.1);
      this.set('legR', 0.1, 0, -0.1);
      this.set('shinL', 0.24);
      this.set('shinR', 0.2);
      this.set('armL', 0.05, 0, 0.24 + breath * 0.03);
      this.set('armR', 0.05, 0, -0.24 - breath * 0.03);
      this.set('foreL', -0.35);
      this.set('foreR', -0.35);
      this.set('spine', 0.06 + breath * 0.025);
      this.set('head', 0, Math.sin(now * 0.6 + this.seed) * 0.35, 0);
    }
    if (stun > 0) {
      pitch = -1.45;
      lift = 0.42;
      snap = 12;
      this.set('armL', -0.4, 0, 1.3);
      this.set('armR', -0.4, 0, -1.3);
      this.set('legL', -0.3, 0, 0.25);
      this.set('legR', -0.9, 0, -0.1);
      this.set('shinR', 1.2);
    } else if (cheer) {
      const jump = Math.abs(Math.sin(now * 6 + this.seed));
      lift = calm ? 0 : jump * 0.95;
      snap = 18;
      this.set('armL', -2.75 + jump * 0.3, 0, 0.35);
      this.set('armR', -2.75 + jump * 0.3, 0, -0.35);
      this.set('foreL', -0.3);
      this.set('foreR', -0.3);
      this.set('legL', -0.2 - jump * 0.5, 0, 0.12);
      this.set('legR', 0.1 + jump * 0.2, 0, -0.12);
      this.set('shinL', jump);
      this.set('shinR', jump * 0.8);
      this.set('spine', -0.12);
      this.set('head', -0.3);
    } else if (act) {
      const progress = act.t / act.d;
      snap = 30;
      if (act.k == 'kick') {
        const windup = act.w || 0.07;
        if (act.t < windup) {
          this.set('legR', 1.15);
          this.set('shinR', 1.5);
          this.set('legL', -0.2);
          this.set('spine', 0.05, -0.45, 0);
          this.set('armL', -0.9, 0, 0.7);
          this.set('armR', 0.7, 0, -0.5);
          snap = 60;
        } else {
          const follow = clamp(1 - (act.t - windup) / 0.3, 0, 1), power = act.shot ? 1.75 : 1.15;
          this.set('legR', -power * follow);
          this.set('shinR', 0.15);
          this.set('legL', 0.15);
          this.set('spine', -0.22 * follow, 0.5 * follow, 0);
          this.set('armL', 0.7 * follow, 0, 0.9);
          this.set('armR', -0.8 * follow, 0, -0.6);
          lift = act.shot ? 0.3 * follow : 0;
          snap = 45;
        }
      } else if (act.k == 'slide') {
        const down = Math.min(1, progress * 6) * clamp((1 - progress) * 4, 0, 1);
        pitch = -1.05 * down;
        crouch = 0.95 * down;
        this.set('legR', -0.72 * down);
        this.set('shinR', 0.05);
        this.set('legL', -0.5 * down, 0, 0.2);
        this.set('shinL', 1.7 * down);
        this.set('armL', 0.7, 0, 1);
        this.set('armR', -0.6, 0, -1.1);
        this.set('spine', 0.35 * down);
      } else if (act.k == 'head') {
        const up = Math.sin(Math.PI * progress);
        lift = up * 2.1;
        this.set('spine', lerp(-0.4, 0.5, progress));
        this.set('head', lerp(-0.3, 0.55, progress));
        this.set('armL', -0.6, 0, 1.1);
        this.set('armR', -0.6, 0, -1.1);
        this.set('legL', 0.3);
        this.set('legR', 0.1);
        this.set('shinL', 1.2 * up);
        this.set('shinR', 0.9 * up);
      } else if (act.k == 'throw') {
        const thrown = act.t > (act.w || 0.1);
        this.set('armL', thrown ? -1.5 : -2.9, 0, 0.12);
        this.set('armR', thrown ? -1.5 : -2.9, 0, -0.12);
        this.set('foreL', thrown ? -0.1 : -0.9);
        this.set('foreR', thrown ? -0.1 : -0.9);
        this.set('spine', thrown ? 0.35 : -0.25);
      } else if (act.k == 'dive') {
        const fly = act.t < 0.12 ? act.t / 0.12 : act.t < 0.62 ? 1 : clamp(1 - (act.t - 0.62) / 0.25, 0, 1);
        const side = Math.sign(Math.sin(this.face) * act.dy - Math.cos(this.face) * act.dx) || 1;
        const flat = Math.sin(this.face) * -act.dy + Math.cos(this.face) * act.dx;
        roll = (Math.abs(flat) > 0.2 ? -Math.sign(flat) : side) * 1.35 * fly;
        lift = Math.sin(Math.PI * Math.min(1, act.t / 0.45)) * 1.5 + 0.35 * fly;
        this.set('armL', -2.95, 0, 0.15);
        this.set('armR', -2.95, 0, -0.15);
        this.set('legL', -0.2, 0, 0.2);
        this.set('legR', 0.25);
        this.set('shinL', 0.9);
      }
    } else if (state.stance) {
      snap = 16;
      if (state.stance == 'juggle') {
        const kick = state.beat, right = state.side > 0, up = kick < 0.24 ? Math.sin((kick / 0.24) * Math.PI) : 0;
        this.set(right ? 'legR' : 'legL', -0.15 - up * 0.95, 0, right ? -0.08 : 0.08);
        this.set(right ? 'shinR' : 'shinL', 0.25 + (1 - up) * 0.15);
        this.set(right ? 'legL' : 'legR', 0.02, 0, right ? 0.1 : -0.1);
        this.set('armL', -0.25, 0, 0.62 + up * 0.25);
        this.set('armR', -0.25, 0, -0.62 - up * 0.25);
        this.set('spine', 0.08, (right ? -1 : 1) * up * 0.15, 0);
        this.set('head', state.look, 0, 0);
        crouch = 0.05 + up * 0.03;
        snap = 24;
      } else if (state.stance == 'boot') {
        this.set('legR', -0.78, 0, -0.1);
        this.set('shinR', 0.72);
        this.set('legL', 0.04, 0, 0.1);
        this.set('armL', 0.35, 0, 0.75);
        this.set('foreL', -1.5, 0, -1.1);
        this.set('armR', 0.15, 0, -0.3);
        this.set('spine', -0.02 + breath * 0.02, 0.12, 0);
        this.set('head', -0.06, -0.1, 0.04);
      } else {
        this.set('armL', -0.72, 0, 0.12 + breath * 0.02);
        this.set('armR', -0.72, 0, -0.12 - breath * 0.02);
        this.set('foreL', -1.15, 0, -1.25);
        this.set('foreR', -1.25, 0, 1.25);
        this.set('legL', -0.04, 0, 0.16);
        this.set('legR', -0.04, 0, -0.16);
        this.set('spine', -0.05 + breath * 0.02);
        this.set('head', 0.04, Math.sin(now * 0.5 + this.seed) * 0.18, 0);
      }
    } else if (hold) {
      this.set('armL', -2.9, 0, 0.12);
      this.set('armR', -2.9, 0, -0.12);
      this.set('foreL', -0.8);
      this.set('foreR', -0.8);
    } else if (state.carry) {
      this.set('armL', -0.95, 0, -0.25);
      this.set('armR', -0.95, 0, 0.25);
      this.set('foreL', -0.75);
      this.set('foreR', -0.75);
    }
    const ease = dt > 0 ? 1 - Math.exp(-dt * snap) : 1;
    JOINTS.forEach((name) => {
      const { rotation } = this.bones[name], [x, y, z] = this.target[name];
      rotation.x = lerp(rotation.x, x, ease);
      rotation.y = lerp(rotation.y, y, ease);
      rotation.z = lerp(rotation.z, z, ease);
    });
    this.crouch = lerp(this.crouch, crouch, ease);
    this.lift = lerp(this.lift, lift, Math.max(ease, 0.35));
    this.bones.hips.position.y = 1.55 - this.crouch;
    this.tilt.position.y = this.lift;
    this.tilt.rotation.x = lerp(this.tilt.rotation.x, pitch, ease);
    this.tilt.rotation.z = lerp(this.tilt.rotation.z, roll, ease);
  }

  turn(x, y, dt) {
    if (Math.abs(x) + Math.abs(y) < 0.01) return;
    const want = Math.atan2(x, y);
    let gap = want - this.face;
    gap = Math.atan2(Math.sin(gap), Math.cos(gap));
    this.face += gap * (dt > 0 ? 1 - Math.exp(-dt * 13) : 1);
    this.group.rotation.y = this.face;
  }

  remove() {
    this.group.removeFromParent();
    this.body.material.dispose();
    this.body.skeleton.dispose();
  }
}

export function makeBall() {
  const map = canvasTexture(256, 128, (ctx) => {
    ctx.fillStyle = '#fbf9f2';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1b1a22';
    [[20, 40], [84, 40], [148, 40], [212, 40], [52, 88], [116, 88], [180, 88], [244, 88]].forEach(([x, y]) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) ctx.lineTo(x + Math.cos(i * 1.257) * 15, y + Math.sin(i * 1.257) * 13);
      ctx.fill();
    });
    ctx.fillRect(0, 0, 256, 9);
    ctx.fillRect(0, 119, 256, 9);
  });
  const ball = new T.Group();
  const skin = new T.Mesh(new T.SphereGeometry(0.62, 20, 14), toon({ map, rimPower: 0.2 }));
  const ink = new T.Mesh(new T.SphereGeometry(0.69, 16, 12), new T.MeshBasicMaterial({ color: '#1b1220', side: T.BackSide }));
  skin.castShadow = true;
  ball.add(skin, ink);
  [skin, ink].forEach((mesh) => mesh.layers.enable(1));
  ball.skin = skin;
  return ball;
}

export const ballHeight = (z) => 0.62 + z * LIFT;
