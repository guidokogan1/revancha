import * as T from 'three';
import { clamp, lerp, canvasTexture, seeded, rim, glow, calm, underSky } from './core.js';
import { LEG, LENGTH, Blend, compose, strideOf, strikeTime, meetBall } from './motion.js';
import { plan, saveTime } from './keeper.js';
import { TABLE, DATA } from './bodies.js';

import { FACE } from './eyes.js';
const BONES = [
  ['hips', null, 0, LEG.hip, 0], ['spine', 'hips', 0, 0.15, 0], ['head', 'spine', 0, 1.34, 0],
  ['armL', 'spine', 0.58, 1.02, 0], ['foreL', 'armL', 0.05, -0.6, 0],
  ['armR', 'spine', -0.58, 1.02, 0], ['foreR', 'armR', -0.05, -0.6, 0],
  ['legL', 'hips', LEG.out, 0, 0], ['shinL', 'legL', 0, -LEG.thigh, 0], ['footL', 'shinL', 0, -LEG.shin, 0],
  ['legR', 'hips', -LEG.out, 0, 0], ['shinR', 'legR', 0, -LEG.thigh, 0], ['footR', 'shinR', 0, -LEG.shin, 0],
];
const boneId = Object.fromEntries(BONES.map(([name], i) => [name, i]));
const REGION = { skin: 0, hair: 1, shirt: 2, trim: 3, shorts: 4, hem: 5, socks: 6, boots: 7, sole: 8, laces: 9, glove: 10, eye: 11, band: 12, lash: 13 };
const PART = { shirt: 'shirt', sleeve: 'shirt', collar: 'trim', cuff: 'trim', shorts: 'shorts', hem: 'hem', arm: 'skin', glove: 'glove', thigh: 'skin', sock: 'socks', band: 'trim', boot: 'boots', sole: 'sole', laces: 'laces' };

let bytes;
const view = (Type, at, length) => {
  if (!bytes) { const text = atob(DATA); bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i); }
  return new Type(bytes.buffer, at, length);
};

export const HAIRS = ['quiff', 'crop', 'mullet', 'curls', 'spikes', 'crop', 'long', 'quiff', 'mullet', 'afro', 'crop', 'curls', 'bald', 'buzz', 'spikes', 'mullet', 'bun', 'quiff', 'curls'];
export const SKINS = ['#f6cfae', '#efc09a', '#e6ad82', '#f2c6a0', '#d99a6c', '#c98658', '#e9b48a', '#a9693f', '#7f4d30', '#5f3823'];
export const MANES = ['#1d1719', '#2b1d1a', '#3f271d', '#5a3a26', '#6b4527', '#d9a445', '#8f4a2c', '#f2e2a0'];
export const maneOf = (skin, seed) => { const tone = SKINS.indexOf(skin), dark = tone > 6, tan = tone == 4 || tone == 5; return dark ? (seed % 11 == 0 ? '#e8cf8a' : MANES[seed % 2]) : tan ? MANES[seed % 4] : MANES[seed % MANES.length]; };

function lighter({ position, normal, aux, skinIndex, index }, cell, bend) {
  const cells = new Map(), to = [], out = [], seen = new Set(), many = position.length / 3;
  for (let i = 0; i < many; i++) {
    let key = aux[i * 4] * 64 + skinIndex[i * 4];
    for (let k = 0; k < 3; k++) key = (key * 256 + Math.round(position[i * 3 + k] / cell) + 128) * 3 + Math.round(normal[i * 3 + k] * bend) + 1;
    const same = cells.get(key);
    if (same === undefined) cells.set(key, i);
    to.push(same === undefined ? i : same);
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = to[index[i]], b = to[index[i + 1]], c = to[index[i + 2]];
    if (a === b || b === c || a === c) continue;
    const id = a < b && a < c ? (a * many + b) * many + c : b < a && b < c ? (b * many + c) * many + a : (c * many + a) * many + b;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(a, b, c);
  }
  return out;
}

const touch = matchMedia('(pointer: coarse)').matches;
const CLOSE = 42;
const geometries = new Map();
function bodyGeometry(look, keeper, fine) {
  const key = [look.face, look.style, look.beard, keeper, look.band, fine].join();
  if (geometries.has(key)) return geometries.get(key);
  const out = { position: [], normal: [], skinIndex: [], skinWeight: [], aux: [], index: [] };
  const wide = TABLE.faces[look.face];
  const add = ([count, triangles, atPlace, atNormal, atExtra, atBones, atIndex], region, onHead, flip = 1, tag = 0) => {
    const start = out.position.length / 3, place = view(Int16Array, atPlace, count * 3), normal = view(Int8Array, atNormal, count * 4), extra = view(Uint8Array, atExtra, count * 4), bones = atBones < 0 ? null : view(Uint8Array, atBones, count * 4), index = view(Uint16Array, atIndex, triangles);
    const swap = (id) => { if (flip > 0) return id; const name = TABLE.bones[id], end = name.slice(-1); return end == 'L' || end == 'R' ? TABLE.bones.indexOf(name.slice(0, -1) + (end == 'L' ? 'R' : 'L')) : id; };
    for (let i = 0; i < count; i++) {
      out.position.push((place[i * 3] / TABLE.scale) * flip * (onHead ? wide : 1), place[i * 3 + 1] / TABLE.scale + (onHead ? TABLE.head : 0), place[i * 3 + 2] / TABLE.scale);
      out.normal.push((normal[i * 4] / 127) * flip, normal[i * 4 + 1] / 127, normal[i * 4 + 2] / 127);
      out.aux.push(region, extra[i * 4] / 255, extra[i * 4 + 1] / 255, tag || extra[i * 4 + 2] / 255);
      if (bones) {
        const one = bones[i * 4 + 2] / 255, two = extra[i * 4 + 3] / 255, third = bones[i * 4 + 3];
        out.skinIndex.push(swap(bones[i * 4]), swap(bones[i * 4 + 1]), third ? swap(third - 1) : 0, 0);
        out.skinWeight.push(one, third ? two : 1 - one, third ? Math.max(0, 1 - one - two) : 0, 0);
      } else { out.skinIndex.push(boneId.head, 0, 0, 0); out.skinWeight.push(1, 0, 0, 0); }
    }
    for (let i = 0; i < triangles; i += 3) out.index.push(start + index[i], start + index[i + (flip > 0 ? 1 : 2)], start + index[i + (flip > 0 ? 2 : 1)]);
  };
  const shape = (geometry, bone, region, [x, y, z], light = 1) => {
    const start = out.position.length / 3, { position, normal } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      out.position.push(position.getX(i) + x, position.getY(i) + y, position.getZ(i) + z);
      out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      out.aux.push(region, light, 0, 0);
      out.skinIndex.push(boneId[bone], 0, 0, 0);
      out.skinWeight.push(1, 0, 0, 0);
    }
    for (let i = 0; i < geometry.index.count; i++) out.index.push(start + geometry.index.getX(i));
    geometry.dispose();
  };
  const level = fine ? 0 : 1, head = TABLE.heads[look.face];
  add(head.head[level], REGION.skin, true);
  add(head.brow[level], REGION.hair, true, 1, 1);
  if (look.beard > 1) add(head[look.beard == 2 ? 'beard' : 'tache'][level], REGION.hair, true);
  if (TABLE.hair[look.style]) add(TABLE.hair[look.style][level], REGION.hair, true);
  Object.entries(TABLE.parts).forEach(([name, levels]) => {
    if (name == 'glove' && !keeper) return;
    add(levels[level], REGION[PART[name]], false);
    if (TABLE.pairs.includes(name)) add(levels[level], REGION[PART[name]], false, -1);
  });
  const puff = { curls: 1.08, mullet: 1.09, crop: 1.07 }[look.style] || 1;
  if (look.band) shape(new T.TorusGeometry(1, 0.075, 8, fine ? 48 : 20).rotateX(Math.PI / 2).scale(0.468 * wide * puff, 0.6, 0.525 * puff).rotateX(-0.2), 'head', REGION.band, [0, TABLE.head + 0.86, -0.045]);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(out.position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(out.normal, 3));
  geometry.setAttribute('aux', new T.Float32BufferAttribute(out.aux, 4));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(out.skinIndex, 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(out.skinWeight, 4));
  const mid = fine ? out.index : lighter(out, 0.09, 0.8), low = lighter(out, 0.19, 0);
  geometry.setIndex([...out.index, ...mid, ...low]);
  geometry.userData.parts = { full: [0, out.index.length], mid: [out.index.length, mid.length], low: [out.index.length + mid.length, low.length] };
  geometry.setDrawRange(0, out.index.length);
  geometries.set(key, geometry);
  if (geometries.size > 40) { const [oldest, spare] = geometries.entries().next().value; spare.dispose(); geometries.delete(oldest); }
  return geometry;
}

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

const CLOTH = `
  float dice(vec3 p){ p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  float mist(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dice(i), dice(i + vec3(1, 0, 0)), f.x), mix(dice(i + vec3(0, 1, 0)), dice(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dice(i + vec3(0, 0, 1)), dice(i + vec3(1, 0, 1)), f.x), mix(dice(i + vec3(0, 1, 1)), dice(i + 1.0), f.x), f.y), f.z); }
  float crease(float v){ return 1.0 - abs(v * 2.0 - 1.0); }
  float near(float v, float at, float wide){ return smoothstep(wide, wide * 0.25, abs(v - at)); }
  float folds(vec3 p, int region){
    if (region == 2) {
      float side = abs(p.x), arm = smoothstep(0.44, 0.6, side) * smoothstep(2.1, 2.4, p.y), low = smoothstep(2.25, 1.68, p.y);
      vec2 pit = vec2(side - 0.5, p.y - 2.52); float away = length(pit);
      float fan = crease(mist(vec3(atan(pit.y, pit.x) * 2.6 + uSway * 0.4, away * 1.2, p.z * 1.6 + uSeed))) * exp(-away * 2.4);
      float hang = crease(mist(vec3(p.x * 4.2 + uSway * 0.5, p.y * 1.1 + uSeed, p.z * 4.2)));
      float bunch = crease(mist(vec3(p.x * 1.7 + uSeed, p.y * 7.5 - side * 2.0 + uSway * 0.6, p.z * 2.0)));
      return (fan * 0.05 + hang * 0.016 * (1.0 - arm) + bunch * 0.032 * low + crease(mist(vec3(p.x * 5.5, p.y * 6.0 + uSeed, p.z * 3.0))) * 0.022 * arm);
    }
    if (region == 4) return crease(mist(vec3(p.x * 5.5 + uSway * 0.7, p.y * 1.6 + uSeed, p.z * 5.0))) * 0.026 + crease(mist(vec3(p.x * 2.0, p.y * 8.0 - abs(p.x) * 5.0, p.z * 2.0 + uSeed))) * 0.022 * smoothstep(1.5, 1.85, p.y);
    if (region == 6) return crease(mist(vec3(p.x * 3.0, p.y * 11.0, p.z * 3.0 + uSeed))) * 0.012 * smoothstep(0.42, 0.18, p.y);
    return 0.0;
  }`;

const SHORN = `
  vec2 shorn(vec3 h){
    float t = abs(atan(h.x, h.z + 0.05)), line = 0.925;
    line = mix(line, 0.905, smoothstep(0.35, 0.72, t)); line = mix(line, 0.74, smoothstep(0.72, 1.0, t)); line = mix(line, 0.62, smoothstep(0.96, 1.1, t)); line = mix(line, 0.36, smoothstep(1.12, 1.4, t)); line = mix(line, 0.5, smoothstep(1.55, 1.8, t)); line = mix(line, 0.22, smoothstep(1.85, 2.3, t)); line = mix(line, 0.14, smoothstep(2.3, 3.1, t));
    float over = h.y - line, side = smoothstep(0.9, 1.3, t);
    return vec2(smoothstep(-0.012, 0.016, over), mix(1.0, smoothstep(-0.05, 0.42, over), side));
  }`;

const ROUGH = [0.52, 0.5, 0.82, 0.8, 0.84, 0.8, 0.9, 0.28, 0.4, 0.8, 0.6, 0.08, 0.85, 0.6];
function figureMaterial(shared) {
  const material = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const uniforms = shared || { uTone: { value: ROUGH.map(() => new T.Color()) }, uRough: { value: ROUGH }, uShirt: { value: null }, uLip: { value: new T.Color() }, uWarm: { value: new T.Color() }, uIris: { value: new T.Color() }, uShort: { value: 0 }, uStubble: { value: 0 }, uRim: rim, uHead: { value: TABLE.head }, uLift: { value: new T.Vector2() }, uFlop: { value: new T.Vector3() }, uSway: { value: 0 }, uSeed: { value: 0 }, uGrime: { value: 0 }, uSweat: { value: 0 }, uSoil: { value: new T.Color('#7a5532') }, uFace: { value: new T.Vector4() }, uWide: { value: 1 }, uGlow: glow, uLid: { value: new T.Vector3() }, uMouth: { value: new T.Vector3(1, 1, 1) }, uGaze: { value: new T.Vector2() } };
  material.tones = uniforms;
  material.onBeforeCompile = (shader) => {
    underSky(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aux; uniform float uShort; ' + SHORN + ' uniform vec2 uLift; uniform vec3 uFlop; uniform vec4 uFace; uniform float uHead; varying vec4 vAux; varying vec3 vRest; varying vec3 vRestNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux = aux; vRest = position; vRestNormal = normal;\nif (aux.x > 0.5 && aux.x < 1.5 && aux.w < 0.99) { float loose = smoothstep(uHead + 0.62, uHead + 1.2, position.y) + smoothstep(-0.1, -0.5, position.z) * smoothstep(uHead + 0.5, uHead, position.y) * 0.8; vec3 out3 = normalize(position - vec3(0.0, uHead + 0.4, -0.05)), slide = uFlop * loose * (0.8 + 0.4 * sin(position.x * 9.0 + position.z * 7.0)); transformed += slide - out3 * min(dot(slide, out3), 0.0) + out3 * length(slide) * 0.12; }\nif (aux.x > 1.5 && aux.x < 2.5) transformed += uFlop * vec3(0.7, 0.45, 0.7) * smoothstep(2.15, 1.68, position.y) * smoothstep(0.75, 0.5, abs(position.x));\nif (uShort > 0.5 && aux.x < 0.5 && position.y > uHead) transformed += normal * 0.026 * shorn(position - vec3(0.0, uHead, 0.0)).x;\nif (aux.x > 3.5 && aux.x < 5.5) { float lift = position.x > 0.0 ? uLift.x : uLift.y, loose = smoothstep(1.75, 1.2, position.y); transformed.x += (sign(position.x) * 0.24 - position.x) * 0.4 * lift * loose; transformed.z -= max(0.0, position.z) * 0.34 * lift * loose; transformed.z -= max(0.0, -position.z) * 0.25 * lift * loose; }\nif (aux.x > 0.5 && aux.x < 1.5 && aux.w > 0.99) { float inner = 1.0 - smoothstep(0.06, 0.24, abs(position.x)); transformed.y += uFace.y * 0.045 + uFace.z * 0.075 * (inner - 0.4); }\nif (aux.x < 0.5) { vec3 q = position - vec3(0.0, uHead, 0.0); float corner = exp(-(pow((abs(q.x) - 0.1) / 0.05, 2.0) + pow((q.y - 0.207) / 0.05, 2.0))) * step(0.15, q.z), puff = exp(-(pow((abs(q.x) - 0.22) / 0.09, 2.0) + pow((q.y - 0.285) / 0.08, 2.0))) * step(0.1, q.z), chin = smoothstep(0.19, 0.06, q.y) * smoothstep(0.0, 0.25, q.z) * smoothstep(-0.1, 0.05, q.y); transformed.y += uFace.x * (corner * 0.012 + puff * 0.02) - uFace.w * chin * 0.045; transformed.z += max(uFace.x, 0.0) * puff * 0.016; }');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vAux; varying vec3 vRest; varying vec3 vRestNormal;
        uniform vec3 uTone[14]; uniform float uRough[14]; uniform sampler2D uShirt; uniform vec3 uLip, uWarm, uIris, uRim; uniform float uShort, uStubble, uHead, uSway, uSeed, uGrime, uSweat; uniform vec3 uSoil; uniform vec4 uFace; uniform float uWide, uGlow; uniform vec3 uLid, uMouth; uniform vec2 uGaze;
        ${SHORN}
        ${CLOTH}
        ${FACE}`)
      .replace('#include <color_fragment>', `
        int region = int(vAux.x + 0.5);
        vec3 tone = uTone[region];
        vec3 restN = normalize(vRestNormal);
        float wet = 0.0, crop = 0.0, nap = 0.0;
        if (region == 0) {
          tone = mix(tone, uWarm, vAux.w * 0.62);
          vec3 h = vRest - vec3(0.0, uHead, 0.0);
          if (abs(h.x) > 0.45 && h.y < -0.42 && h.y > -0.76) discard;
          float side = smoothstep(0.16, 0.4, abs(h.x));
          float jaw = smoothstep(0.03, -0.05, h.y - mix(0.23, 0.38, side)) * smoothstep(-0.1, 0.02, h.y + max(0.0, 0.2 - h.z) * 0.3) * smoothstep(-0.12, 0.02, h.z);
          tone = mix(tone, uTone[1], jaw * uStubble );
          if (uShort > 0.5) {
            vec2 cut = shorn(h); float dots = mist(h * 70.0) * 0.55 + mist(h * 130.0) * 0.45, tiny = 1.0 - smoothstep(0.003, 0.012, fwidth(h.y) + fwidth(h.x));
            crop = cut.x * mix(1.0, smoothstep(0.2, 0.62, cut.y + (dots - 0.5) * 0.55 * tiny), 0.94);
            nap = (dots - 0.5) * tiny * crop;
            tone = mix(tone, uTone[1] * 1.12 * (1.0 + nap * 1.1), crop * 0.95);
          }
          paintMouth(tone, h);
          wet = paintEyes(tone, h);
        } else if (region == 2) {
          float high = clamp((vRest.y - 1.6) / 1.65, 0.004, 0.996), across = vRest.x / 1.9;
          vec3 front = texture2D(uShirt, vec2(clamp(0.5 + across, 0.004, 0.996) * 0.5, high)).rgb, back = texture2D(uShirt, vec2(clamp(0.5 - across, 0.004, 0.996) * 0.5 + 0.5, high)).rgb;
          tone = mix(back, front, smoothstep(-0.02, 0.02, vRest.z));
        } else if (region == 1) tone *= 0.86 + 0.3 * smoothstep(-0.4, 0.9, restN.y);
        float fold = folds(vRest, region), grainy = 1.0 - smoothstep(0.004, 0.02, fwidth(vRest.y)), strand = 0.0, damp = 0.0;
        if ((region == 4 || region == 5) && vRest.y < 1.7 && dot(restN.xz, vRest.xz - vec2(sign(vRest.x) * 0.24, 0.0)) < -0.02) tone *= 0.74;
        if (region == 2 || region == 4) {
          float hemline = region == 2 ? near(vRest.y, 1.7, 0.012) + near(abs(vRest.z), 0.0, 0.012) * step(vRest.y, 2.42) * step(0.8, abs(restN.x)) : near(vRest.y, 1.84, 0.012);
          tone *= 1.0 - 0.28 * hemline * grainy;
          tone *= 0.97 + fold * 1.6;
          if (region == 4) tone = mix(tone, uTone[5], step(0.93, abs(restN.x)) * step(abs(vRest.z), 0.085) * step(vRest.y, 1.8));
          damp = uSweat * smoothstep(0.52, 0.7, mist(vec3(vRest.x * 3.0, vRest.y * 2.2, uSeed)) * (region == 2 ? smoothstep(1.9, 2.9, vRest.y) + 0.35 : 0.5));
          tone *= 1.0 - damp * 0.2;
        } else if (region == 3 || region == 5) {
          tone *= 1.0 - 0.16 * grainy * smoothstep(0.2, 0.9, sin(atan(vRest.x - (region == 5 || vRest.y < 2.7 ? sign(vRest.x) * (region == 5 ? 0.277 : 0.68) : 0.0), vRest.z + (vRest.y > 2.7 ? 0.055 : 0.0)) * (vRest.y > 2.7 ? 84.0 : 64.0)));
        } else if (region == 6) {
          strand = sin(atan(vRest.x - sign(vRest.x) * 0.24, vRest.z) * 24.0) * smoothstep(0.24, 0.34, vRest.y);
          tone *= 0.95 + 0.06 * strand * grainy;
          tone = mix(tone, uTone[3], near(vRest.y, 0.74, 0.02) + near(vRest.y, 0.665, 0.02));
        } else if (region == 1) {
          vec3 crown = normalize(vRest - vec3(0.0, uHead + 0.55, -0.12)); float turn = atan(crown.x, crown.z);
          strand = smoothstep(0.98, 0.8, crown.y) * (mist(vec3(turn * 8.0, crown.y * 2.0, uSeed)) * 0.45 + mist(vec3(turn * 22.0, crown.y * 2.4, uSeed)) * 0.33 + mist(vec3(turn * 44.0, crown.y * 2.6, uSeed)) * 0.22 * smoothstep(0.7, 0.2, fwidth(turn) * 44.0));
          if (vAux.w > 0.99) strand = 0.5;
          tone *= mix(1.0, 0.8 + strand * 0.42, 0.35 + grainy * 0.65);
        } else if (region == 0) {
          float blot = mist(vRest * 5.0 + uSeed);
          tone *= 0.985 + blot * 0.03;
          tone = mix(tone, uWarm, 0.05 * smoothstep(0.55, 0.9, blot) + 0.22 * near(vRest.y, 0.93, 0.12) * step(vRest.y, 1.2));
          damp = uSweat * smoothstep(0.35, 0.75, mist(vRest * 7.0 + 3.0));
        } else if (region == 7) tone *= 1.0 - 0.35 * grainy * (near(vRest.z, 0.2 + vRest.y * 0.3, 0.008) + near(vRest.z, -0.04, 0.008));
        if (region != 11 && vRest.y < 2.6) {
          float low = smoothstep(1.7, 0.1, vRest.y) + (region == 0 ? near(vRest.y, 0.94, 0.16) * step(vRest.y, 1.2) * 0.4 : 0.0) + (region == 4 ? smoothstep(0.0, -0.25, vRest.z) * 0.5 : 0.0);
          float smudge = mist(vRest * vec3(6.0, 4.0, 6.0) + uSeed * 3.0) * 0.65 + mist(vRest * 21.0) * 0.35;
          tone = mix(tone, uSoil * (0.8 + smudge * 0.4), smoothstep(1.02, 1.32, smudge + uGrime * low * 0.8) * (region == 7 ? 0.25 : 0.5));
        }
        diffuseColor.rgb = tone;
        float occlusion = mix(region == 4 ? mix(0.78, 1.0, min(vAux.y, 1.0)) : min(vAux.y, 1.0), 1.0, wet);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(uRough[region], region == 0 ? 0.26 : 0.6, damp);
        roughnessFactor = mix(mix(roughnessFactor, 0.72, crop), 0.34, wet);
        if (region == 1) roughnessFactor += (strand - 0.5) * 0.3;`)
      .replace('#include <normal_fragment_maps>', `
        float relief = fold * 0.45;
        if (grainy > 0.0) {
          if (region == 2) relief += 0.0007 * grainy * sin(vRest.x * 190.0) * sin(vRest.y * 190.0);
          else if (region == 4) relief += 0.0008 * grainy * sin((vRest.x + vRest.y) * 230.0);
          else if (region == 6) relief += 0.006 * grainy * strand;
        }
        if (region == 1) relief += 0.017 * strand;
        relief += 0.006 * nap;
        vec3 acrossX = dFdx(-vViewPosition), acrossY = dFdy(-vViewPosition), sideX = cross(acrossY, normal), sideY = cross(normal, acrossX);
        float area = dot(acrossX, sideX) * faceDirection;
        normal = normalize(abs(area) * normal - sign(area) * (dFdx(relief) * sideX + dFdy(relief) * sideY) * 1.2);`)
      .replace('#include <aomap_fragment>', `
        float shut = mix(0.32, 1.0, occlusion);
        vec3 bleed = region == 0 ? pow(vec3(shut), vec3(0.62, 1.15, 1.3)) : vec3(shut);
        reflectedLight.indirectDiffuse *= bleed; reflectedLight.directDiffuse *= mix(vec3(1.0), bleed, 0.55); reflectedLight.indirectSpecular *= shut * shut; reflectedLight.directSpecular *= 1.0 - wet * 0.85;`)
      .replace('#include <opaque_fragment>', `
        float edge = clamp(1.0 - dot(normalize(vViewPosition), normal), 0.0001, 0.9999);
        float lit = smoothstep(-0.25, 0.75, normal.y) * occlusion;
        outgoingLight += diffuseColor.rgb * (region == 0 ? vec3(1.12, 0.96, 0.88) : vec3(1.0)) * uGlow * pow(1.0 - edge, 1.4) * mix(0.35, 1.0, occlusion);
        if (region == 0) outgoingLight += diffuseColor.rgb * vec3(0.5, 0.16, 0.08) * pow(edge, 2.0) * 0.55 * (1.0 - wet);
        else if (region != 1) outgoingLight += diffuseColor.rgb * pow(edge, 3.0) * 0.5 * occlusion;
        if (region == 0) { float shade = dot(outgoingLight, vec3(0.33)) / max(dot(diffuseColor.rgb, vec3(0.33)), 0.02); outgoingLight *= mix(mix(vec3(1.1, 0.95, 0.88), vec3(1.0, 1.0, 1.0), smoothstep(0.25, 1.0, shade)), vec3(1.0), wet); }
        outgoingLight += uRim * pow(edge, 4.0) * lit * (1.0 - wet) * (region == 1 ? 0.12 : 0.32);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'figure';
  return material;
}

const BOOTS = ['#1a1920', '#f4f2ec', '#ff4e2b', '#12c4b4', '#ffc52e', '#1a1920', '#e23a6e', '#3a7bff'];
const IRIS = ['#5a3216', '#6b4220', '#3f2716', '#35564c', '#55602f', '#4a2a14', '#3d6078'];
export const traitsOf = (seed) => ({ face: (seed >>> 2) % TABLE.heads.length, beard: [0, 1, 0, 0, 0, 1, 3, 0, 1, 2, 0][(seed >>> 5) % 11], iris: IRIS[(seed >>> 4) % IRIS.length], boots: BOOTS[(seed >>> 7) % BOOTS.length] });

const moodOf = (state, { move, speed, seed }) => {
  if (state.cheer) return [1, 1, 0, 1];
  if (state.mood == 'sad') return [-1.1, 0, 1, 0];
  if (move && move.k == 'dive' && move.save) return move.t < move.save.at ? [-0.1, 0.9, -0.2, 0.8] : move.won ? [0.8, 0.6, 0, 0.8] : [-1, 0.4, 1, 0.7];
  if (state.brace > 0.05 && !move) return [-0.15, 0.3 * state.brace, -0.8, 0.25 * state.brace];
  if (state.stance && !move) return [0.62, 0.22, 0, 0];
  if (move && /fall|rise/.test(move.k)) return [-0.6, 0.3, 0.9, 0.35];
  if (move && /kick|header|dive|slide/.test(move.k)) return [-0.1, -0.3, -0.7, 0.3];
  if (speed > 6) return [0, 0.1, -0.25, 0.28];
  return [[0.15, 0, 0, 0], [0.5, 0.35, 0, 0], [0.1, -0.15, -0.3, 0]][seed % 3];
};

const BIG = 1.36;
const JOINTS = BONES.map(([name]) => name).slice(0, 13);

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
    const skeleton = new T.Skeleton(list);
    this.tilt.updateMatrixWorld(true);
    skeleton.calculateInverses();
    this.bones.head.scale.setScalar(BIG);
    this.bones.head.position.y -= 0.05;
    ['footL', 'footR'].forEach((name) => this.bones[name].scale.set(1.16, 1, 1.04));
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
      geometry.setDrawRange(...parts[touch && !this.close ? 'mid' : 'full']);
    };
    this.body.onBeforeShadow = () => geometry.setDrawRange(...parts[this.close ? 'full' : 'low']);
    this.keeper = keeper;
    this.body.material.transparent = true;
    this.shell = new T.SkinnedMesh(geometry, figureMaterial(this.body.material.tones));
    this.shell.bind(skeleton, new T.Matrix4());
    this.shell.material.transparent = true;
    this.shell.material.colorWrite = false;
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
    set('lash', '#1d1214');
    set('band', kit.collar);
    const skin = new T.Color(look.skin), deep = 1 - clamp((skin.r * 0.3 + skin.g * 0.6 + skin.b * 0.1) * 2.2, 0, 1);
    skin.lerp(new T.Color('#b8703f'), deep * deep * 0.3).lerp(new T.Color('#f0a878'), (1 - deep) * 0.1);
    tones.uTone.value[REGION.skin].copy(skin);
    tones.uLip.value.copy(skin).lerp(new T.Color('#8f2f2f'), lerp(0.42, 0.3, deep));
    tones.uWarm.value.copy(skin).lerp(new T.Color('#d8452e'), lerp(0.6, 0.22, deep));
    tones.uMouth.value.fromArray(TABLE.mouths[look.face]);
    tones.uWide.value = TABLE.faces[look.face];
    tones.uIris.value.set(look.iris);
    tones.uShort.value = look.style == 'buzz' ? 1 : 0;
    tones.uStubble.value = look.beard == 1 ? 0.34 : look.beard == 3 ? 0.2 : look.beard == 2 ? 0.5 : 0;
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
      this.move = { id: this.moves++, k, t: k == 'head' ? 0.09 : state.punt ? 0 : Math.min(t, 0.06), leap: state.leapNow ?? 0.4, w: state.punt && k == 'kick' ? 0.15 : Math.max(w, 0.05), how, power, speed: this.speed, left: this.speed > 3 ? !planted : this.seed % 5 < 1 };
      if (k == 'dive') this.dive(act);
    }
    const { move } = this;
    if (!move) return;
    move.t += dt;
    if (move.k == 'dive') { this.lunge(act, state); return; }
    if (move.k == 'fall') { if (stun < LENGTH.rise * 0.6 || !(stun > 0)) this.move = { k: 'rise', t: 0, id: this.moves++ }; return; }
    const done = move.k == 'kick' ? move.w + strikeTime(move.how, this.speed) : (move.k == 'throw' ? move.w : 0) + LENGTH[move.k];
    if (move.t <= done) return;
    if (move.k == 'kick') this.cycle = Math.floor(this.cycle) + (move.left ? 0.92 : 0.42);
    this.move = null;
  }

  dive({ dx = 0, dy = 0, at = 0.3, y1, ok = true, face = Math.round(this.face / (Math.PI / 2)) * (Math.PI / 2), hit = [this.group.position.x + dx * 3, 1.4, this.group.position.z + dy * 3] }) {
    const { x, z } = this.group.position;
    this.move.home = [x, y1 ?? z];
    this.move.start = [x, z];
    this.move.moved = 0;
    this.move.won = ok;
    this.move.spot = hit;
    this.move.hit = this.near(hit, this.move.home);
    this.move.side = Math.sign(this.move.hit[0]) || 1;
    this.move.save = plan(this.near(hit, this.move.home, face)[0], this.move.hit[1], Math.max(at, 0.06), ok);
  }

  near([x, height, z], [px, pz], face = this.face) {
    const dx = (x - px) / 1.2, dz = (z - pz) / 1.2, c = Math.cos(face), s = Math.sin(face);
    return [dx * c - dz * s, height / 1.2, clamp(dx * s + dz * c, 0.3, 1)];
  }

  lunge(act, state) {
    const { move } = this, { x, z } = this.group.position, c = Math.cos(this.face), s = Math.sin(this.face);
    if (act && act === this.acted && act.k == 'dive' && act.t != null) move.t = act.t;
    move.held = move.held || !!state.carry;
    if (move.t <= move.save.at) { move.hit = this.near(act && act.hit || move.spot, [x, z]); move.moved = ((x - move.start[0]) * c - (z - move.start[1]) * s) / 1.2; }
    const loose = !act && !state.carry && state.speed > 1.8 && move.t > move.save.at + move.save.fall + 0.2;
    if (loose || move.t > saveTime(move.save, !!state.carry)) this.move = null;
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
    this.cycle += (this.speed / strideOf(this.speed)) * dt;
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
    this.want = moodOf(state, this);
    this.gaze = lerp(this.gaze, state.gaze || 0, dt > 0 ? 1 - Math.exp(-dt * 7) : 1);
    const { move } = this;
    const target = compose({ ...state, now, speed: this.speed, cycle: this.cycle, local: this.local, bank: this.bank, push: this.push, gaze: this.gaze, seed: this.seed, keeper: this.keeper, move: state.cock != null ? { k: 'kick', t: 0.12 * lerp(0.2, 0.62, state.cock), w: 0.12, how: 'shot', power: lerp(0.3, 1, state.cock), left: this.seed % 5 < 1 } : move });
    const label = state.cock != null ? 'cock' : move && !state.cheer ? move.k + (move.how || '') + move.id : state.cheer ? 'cheer' : state.stance ? `${state.stance}` : state.hold ? 'hold' : state.carry ? 'carry' : `move${state.mood || ''}${state.alert > 0.5 ? 'on' : ''}`;
    const { tones } = this.body.material, lively = clamp(this.speed / 9, 0, 1);
    tones.uSway.value = Math.sin(this.cycle * Math.PI * 2) * lively + now * 0.02;
    tones.uLift.value.set(clamp(-this.bones.legL.rotation.x, 0, 1.3) / 1.3, clamp(-this.bones.legR.rotation.x, 0, 1.3) / 1.3);
    if (move && (move.k == 'slide' || move.k == 'fall' || move.k == 'dive') && dt > 0) this.dirt(dt * 0.55);
    if (dt > 0) this.dirt(dt * lively * 0.004);
    const pose = this.blend.apply(target, label, dt);
    if (move && move.k == 'kick' && state.ballAt && state.cock == null) this.strike(pose, move, state);
    ['L', 'R'].forEach((side) => {
      const scale = this.bones[`arm${side}`].scale;
      scale.y = move && move.k == 'dive' && move.grow ? move.grow[side] : lerp(scale.y, 1, 1 - Math.exp(-dt * 12));
    });
    this.wear(pose, now);
  }

  strike(pose, move, state) {
    if (move.t < move.w || !move.ball) {
      const { x, y, z, r } = state.ballAt, dx = (x - this.group.position.x) / 1.2, dz = (z - this.group.position.z) / 1.2, c = Math.cos(this.face), s = Math.sin(this.face);
      move.ball = { x: clamp(dx * c - dz * s, -0.6, 0.6), y: clamp(y / 1.2, 0.3, 1.2), z: clamp(dx * s + dz * c, 0.6, 1.7), r: r / 1.2 };
    }
    const { t, w } = move, ease = (v) => v * v * (3 - 2 * v);
    meetBall(pose, move.left, move.ball, t < w ? ease(clamp((t - w * 0.3) / (w * 0.6), 0, 1)) : 1 - ease(clamp((t - w - 0.012) / 0.09, 0, 1)));
  }

  wear(pose, now) {
    const steady = this.move && this.move.k == 'dive' && this.then != null && now > this.then ? Math.max(0.12, (now - this.then) * 46) : 0;
    JOINTS.forEach((name) => {
      const bone = this.bones[name], was = steady ? bone.quaternion.clone() : null;
      bone.rotation.set(pose[`${name}x`], pose[`${name}y`], pose[`${name}z`]);
      if (was) bone.quaternion.copy(was.rotateTowards(bone.quaternion, steady));
    });
    this.bones.hips.position.set(pose.hipX, LEG.hip + pose.hipY, pose.hipZ);
    this.tilt.position.y = pose.rootY;
    const step = clamp(now - (this.then ?? now), 0, 0.05), climb = step ? (pose.rootY - this.high) / step : 0;
    this.then = now;
    this.high = pose.rootY;
    if (!calm) this.trail(pose, step);
    if (step && !calm) {
      const springy = this.move && /slide|dive|fall/.test(this.move.k) ? 0 : 0.016;
      this.bounce += ((clamp(climb, -6, 6) * springy - this.stretch) * 430 - this.bounce * 13) * step;
      this.stretch = clamp(this.stretch + this.bounce * step, -0.1, 0.1);
      const { save } = this.move && this.move.k == 'dive' ? this.move : {}, landed = save && save.kind == 'dive' ? (this.move.t - save.at - save.fall) / 0.2 : -1;
      if (landed > 0 && landed < 1) this.stretch = -0.15 * Math.sin(Math.PI * Math.sqrt(landed));
      this.tilt.scale.set(1 - this.stretch * 0.6, 1 + this.stretch, 1 - this.stretch * 0.6);
    }
    this.tilt.rotation.set(pose.rootP, 0, pose.rootR);
    const beat = now * 0.29 + this.seed * 0.173, phase = (beat % 1) / 0.055, blink = phase < 1 ? Math.sin(phase * Math.PI) ** 0.6 : 0;
    const dart = seeded(Math.floor(now * 0.7 + this.seed) * 7919 + this.seed), [side, up] = this.gazing || [(dart() - 0.5) * 0.36, (dart() - 0.5) * 0.12];
    const settle = (k) => (step ? 1 - (1 - k) ** (step * 60) : k), glance = settle(0.3), shift = settle(0.16);
    this.look3 = [lerp(this.look3[0], side, glance), lerp(this.look3[1], up, glance)];
    this.mien = this.mien.map((v, k) => lerp(v, this.want[k], shift));
    this.body.material.tones.uFace.value.fromArray(this.mien);
    const droop = (this.droop || 0.06) + this.lazy;
    const { uGaze, uLid } = this.body.material.tones;
    uGaze.value.set(this.look3[0], this.look3[1]);
    uLid.value.set(blink, clamp(this.mien[0], 0, 1) * 0.9, droop * 1.6);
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
    const { uFace, uLid } = this.body.material.tones;
    uFace.value.set(1, 1, 0, 1);
    uLid.value.set(0, 0.55, 0.1);
    this.bones.head.rotation.z += 0.16;
    this.bones.head.rotation.x -= 0.1;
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

