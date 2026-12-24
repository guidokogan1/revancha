import * as T from 'three';
import { toon, clamp, lerp, canvasTexture, LIFT } from './core.js';
import { LEG, LENGTH, Blend, compose, strideOf } from './motion.js';

const SIZE = 256;
const SHIRT = [0, 0, 256, 128], FACE = [0, 128, 128, 128];
const CELL = { skin: 0, hair: 1, shorts: 2, socks: 3, boots: 4, glove: 5, sleeve: 6, cuff: 7, sole: 8, trim: 9 };
const cellRect = (name) => [136 + (CELL[name] % 4) * 30 + 6, 132 + Math.floor(CELL[name] / 4) * 30 + 6, 14, 14];

const BONES = [
  ['hips', null, 0, LEG.hip, 0], ['spine', 'hips', 0, 0.15, 0], ['head', 'spine', 0, 1.34, 0],
  ['armL', 'spine', 0.58, 1.02, 0], ['foreL', 'armL', 0.05, -0.6, 0],
  ['armR', 'spine', -0.58, 1.02, 0], ['foreR', 'armR', -0.05, -0.6, 0],
  ['legL', 'hips', LEG.out, 0, 0], ['shinL', 'legL', 0, -LEG.thigh, 0], ['footL', 'shinL', 0, -LEG.shin, 0],
  ['legR', 'hips', -LEG.out, 0, 0], ['shinR', 'legR', 0, -LEG.thigh, 0], ['footR', 'shinR', 0, -LEG.shin, 0],
  ['lids', 'head', 0, 0.53, 0.46],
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
      if (bone == 'lids') out.normal.push(0, 0.4, -0.9);
      else out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      out.uv.push((rect[0] + uv.getX(i) * rect[2]) / SIZE, 1 - (rect[1] + (1 - uv.getY(i)) * rect[3]) / SIZE);
      out.skinIndex.push(boneId[bone], 0, 0, 0);
      out.skinWeight.push(1, 0, 0, 0);
    }
    for (let i = 0; i < geometry.index.count; i++) out.index.push(start + geometry.index.getX(i));
    geometry.dispose();
  };
  const cell = cellRect;
  put(lathe([[0.4, -0.2], [0.44, -0.02], [0.46, 0.3], [0.56, 0.72], [0.6, 0.96], [0.5, 1.12], [0.3, 1.22], [0.18, 1.27]], 24, 0.7), 'spine', [0, 0, 0], SHIRT);
  put(limb(0.17, 0.2, 0.2), 'spine', [0, 1.3, 0.01], cell('skin'));
  put(lathe([[0.02, -0.34], [0.34, -0.3], [0.47, -0.1], [0.46, 0.08], [0.4, 0.2]], 20, 0.78), 'hips', [0, 0.02, 0], cell('shorts'));
  const skull = new T.SphereGeometry(0.62, 28, 20), jaw = skull.attributes.position;
  for (let i = 0; i < jaw.count; i++) {
    const y = jaw.getY(i), low = clamp(-y / 0.62, 0, 1);
    jaw.setXYZ(i, jaw.getX(i) * (1 - low * 0.16), y, jaw.getZ(i) * (1 - low * (jaw.getZ(i) > 0 ? 0.02 : 0.2)));
  }
  skull.computeVertexNormals();
  put(skull, 'head', [0, 0.5, 0], FACE);
  put(blob(0.075, 0.075, 0.09, 9), 'head', [0, 0.385, 0.6], cell('skin'), -0.25);
  [1, -1].forEach((side) => put(blob(0.115, 0.13, 0.05, 8), 'lids', [side * 0.21, 0, 0.115], cell('skin'), 0, 0));
  [1, -1].forEach((side) => {
    const [arm, fore, leg, shin, foot] = ['arm', 'fore', 'leg', 'shin', 'foot'].map((name) => name + (side > 0 ? 'L' : 'R'));
    put(blob(0.07, 0.14, 0.1, 8), 'head', [side * 0.61, 0.45, -0.02], cell('skin'));
    put(limb(0.23, 0.2, 0.42), arm, [side * 0.02, -0.17, 0], cell('sleeve'), 0, side * 0.08);
    put(new T.CylinderGeometry(0.21, 0.225, 0.09, 14), arm, [side * 0.045, -0.4, 0], cell('cuff'), 0, side * 0.08);
    put(limb(0.15, 0.135, 0.34), arm, [side * 0.05, -0.46, 0], cell('skin'));
    put(limb(0.14, 0.1, 0.44), fore, [0, -0.2, 0], cell('skin'));
    if (keeper) put(new T.CylinderGeometry(0.14, 0.13, 0.12, 12), fore, [0, -0.38, 0], cell('cuff'));
    const palm = keeper ? 1.5 : 1;
    put(blob(0.09 * palm, 0.15 * palm, 0.13 * palm, 10), fore, [0, -0.53, 0.01], cell(keeper ? 'glove' : 'skin'));
    put(blob(0.05 * palm, 0.1 * palm, 0.055 * palm, 8), fore, [0, -0.49, 0.13 * palm], cell(keeper ? 'glove' : 'skin'), 0.55);
    put(limb(0.27, 0.3, 0.46), leg, [0, -0.2, 0], cell('shorts'));
    put(new T.CylinderGeometry(0.305, 0.31, 0.06, 16), leg, [0, -0.45, 0], cell('trim'));
    put(limb(0.21, 0.165, 0.5), leg, [0, -0.56, 0], cell('skin'));
    const calf = limb(0.18, 0.115, 0.66), bulk = calf.attributes.position;
    for (let i = 0; i < bulk.count; i++) { const y = bulk.getY(i), back = bulk.getZ(i) < 0 ? 1 : 0.25; bulk.setZ(i, bulk.getZ(i) * (1 + back * 0.4 * Math.exp(-(((y - 0.1) / 0.17) ** 2)))); }
    calf.computeVertexNormals();
    put(calf, shin, [0, -0.38, 0], cell('socks'));
    put(new T.CylinderGeometry(0.185, 0.18, 0.08, 14), shin, [0, -0.1, -0.01], cell('cuff'));
    put(blob(0.135, 0.14, 0.17, 12), foot, [0, -0.03, -0.03], cell('boots'));
    put(blob(0.15, 0.115, 0.27, 12), foot, [0, -0.065, 0.17], cell('boots'));
    put(blob(0.155, 0.045, 0.37, 12), foot, [0, -0.145, 0.1], cell('sole'));
    put(blob(0.06, 0.03, 0.12, 8), foot, [0, 0.035, 0.17], cell('sole'), 0.42);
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
  const texture = canvasTexture(SIZE * 2, SIZE * 2, (ctx) => {
    ctx.scale(2, 2);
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
      const x = mid + side * 9.2;
      ctx.fillStyle = shade(look.skin, 0.8);
      ctx.beginPath();
      ctx.ellipse(x, fy + 61.4, 6.6, 7.6, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, fy + 62, 5.6, 6.8, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = traits.iris;
      ctx.beginPath();
      ctx.ellipse(x - side * 0.9, fy + 62.4, 3.7, 5.2, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#150f18';
      ctx.beginPath();
      ctx.ellipse(x - side * 0.9, fy + 62.8, 2.3, 3.5, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - side * 0.9 + 0.2, fy + 59, 1.7, 2.2);
      ctx.strokeStyle = '#1b1220';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x - 6, fy + 59.5);
      ctx.quadraticCurveTo(x, fy + 52.6, x + 6, fy + 59.5);
      ctx.stroke();
      ctx.strokeStyle = shade(look.hair, 0.8);
      ctx.lineWidth = traits.brow + 0.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - side * 5, fy + 50 + traits.angry * 0.8);
      ctx.lineTo(x + side * 6, fy + 48.4 - traits.angry * 0.3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224,84,66,.2)';
      ctx.beginPath();
      ctx.ellipse(mid + side * 17, fy + 73, 5, 3.6, 0, 0, 7);
      ctx.fill();
    });
    ctx.strokeStyle = shade(look.skin, 0.3);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (traits.smile) {
      ctx.fillStyle = shade(look.skin, 0.22);
      ctx.moveTo(mid - 8, fy + 80);
      ctx.quadraticCurveTo(mid, fy + 92, mid + 8, fy + 80);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mid - 6, fy + 80, 12, 2.6);
    } else { ctx.moveTo(mid - 5.5, fy + 82.5); ctx.quadraticCurveTo(mid + 1, fy + 84.6, mid + 6.5, fy + 81.4); ctx.stroke(); }

    const fill = (name, color) => { const [x, y, w, h] = cellRect(name); ctx.fillStyle = color; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); };
    fill('skin', look.skin);
    fill('hair', look.hair);
    fill('shorts', kit.shorts);
    fill('socks', kit.socks);
    fill('boots', traits.boots);
    fill('glove', '#f4f0e4');
    fill('sleeve', kit.design == 'half' ? kit.stripe : kit.shirt);
    fill('cuff', kit.collar);
    fill('sole', isLight(traits.boots) ? '#23212b' : '#f4f0e4');
    fill('trim', kit.stripe || kit.collar);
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
const traitsOf = (seed) => ({ beard: [0, 0, 1, 2, 0, 1][seed % 6], brow: 2.4 + (seed % 3) * 0.8, angry: [0, 1.5, 3][(seed >> 3) % 3], smile: (seed >> 5) % 2 == 0, iris: ['#4a2c17', '#5b3a1c', '#3d2a20', '#2f5b57', '#4a6a3a'][(seed >> 4) % 5], boots: BOOTS[(seed >> 7) % BOOTS.length] });

const JOINTS = BONES.map(([name]) => name).filter((name) => name != 'lids');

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
    this.keeper = keeper;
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
    this.dress(look, kit, number);
    this.bones.head.scale.setScalar(1.12);
    this.bones.lids.scale.setScalar(0.01);
  }

  dress(look, kit, number) {
    this.body.material.map = skinTexture({ skin: look.skin, hair: look.hair }, kit, number, traitsOf(look.seed));
    this.body.material.needsUpdate = true;
  }

  highlight(on) {
    [this.body, this.ink].forEach((mesh) => (on ? mesh.layers.enable(1) : mesh.layers.disable(1)));
  }

  follow(state, dt) {
    const { act, stun } = state;
    if (stun > 0 && !(this.move && this.move.k == 'fall')) this.move = { k: 'fall', t: 0 };
    else if (act && act !== this.acted) {
      const { k, w = 0.07, shot, t = 0 } = act;
      this.acted = act;
      this.move = { k, t: Math.min(t, 0.06), w: Math.max(w, 0.05), shot: !!shot, left: this.seed % 5 < 1, high: clamp(0.35 + (state.ballZ || 0.6) * 0.5, 0.45, 1.25) };
      if (k == 'dive') this.move.side = Math.sign(Math.cos(this.face) * act.dx - Math.sin(this.face) * act.dy) || 1;
    }
    const { move } = this;
    if (!move) return;
    move.t += dt;
    if (move.k == 'fall') { if (stun < LENGTH.rise * 0.6 || !(stun > 0)) this.move = { k: 'rise', t: 0 }; return; }
    const done = (move.w && move.k != 'slide' && move.k != 'dive' && move.k != 'head' ? move.w : 0) + LENGTH[move.k];
    if (move.t > done) this.move = null;
  }

  pose(state, dt, now) {
    const speed = state.speed / 1.2;
    this.speed = dt > 0 ? lerp(this.speed, speed, 1 - Math.exp(-dt * 12)) : speed;
    this.cycle += (this.speed / strideOf(this.speed)) * dt;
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
    this.gaze = lerp(this.gaze, state.gaze || 0, dt > 0 ? 1 - Math.exp(-dt * 7) : 1);
    const { move } = this;
    const target = compose({ ...state, now, speed: this.speed, cycle: this.cycle, local: this.local, bank: this.bank, push: this.push, gaze: this.gaze, seed: this.seed, keeper: this.keeper, move: state.cock != null ? { k: 'kick', t: 0.12 * lerp(0.2, 0.65, state.cock), w: 0.12, shot: true, left: this.seed % 5 < 1 } : move });
    const label = state.cock != null ? 'cock' : move && !state.cheer ? move.k : state.cheer ? 'cheer' : state.stance ? `${state.stance}${state.stance == 'juggle' ? state.side : ''}` : state.hold ? 'hold' : state.carry ? 'carry' : 'move';
    this.wear(this.blend.apply(target, label, dt), now);
  }

  wear(pose, now) {
    JOINTS.forEach((name) => this.bones[name].rotation.set(pose[`${name}x`], pose[`${name}y`], pose[`${name}z`]));
    this.bones.hips.position.set(pose.hipX, LEG.hip + pose.hipY, pose.hipZ);
    this.tilt.position.y = pose.rootY;
    this.tilt.rotation.set(pose.rootP, 0, pose.rootR);
    const blink = (now * 0.31 + this.seed * 0.173) % 1;
    this.bones.lids.scale.setScalar(blink < 0.035 ? 1 : 0.01);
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
  const skin = new T.Mesh(new T.SphereGeometry(0.5, 20, 14), toon({ map, rimPower: 0.2 }));
  const ink = new T.Mesh(new T.SphereGeometry(0.565, 16, 12), new T.MeshBasicMaterial({ color: '#1b1220', side: T.BackSide }));
  skin.castShadow = true;
  ball.add(skin, ink);
  [skin, ink].forEach((mesh) => mesh.layers.enable(1));
  ball.skin = skin;
  return ball;
}

export const ballHeight = (z) => 0.5 + z * LIFT;
